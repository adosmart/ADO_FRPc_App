"""Optional real FRPC/FRPS test. Set ADO_FRP_TEST_DIR to binaries + ca.pem/key.pem."""
import copy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import socket
import socketserver
import ssl
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).parents[1] / 'ado_smart_connect'))
from connect_config import defaults
from server import Manager

TEST_DIR = os.environ.get('ADO_FRP_TEST_DIR', '')


def free_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


class Backend(BaseHTTPRequestHandler):
    def do_GET(self):
        body = getattr(self.server, 'payload', b'ado-forwarding-ok')
        self.send_response(200)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


@unittest.skipUnless(TEST_DIR, 'Set ADO_FRP_TEST_DIR to run official FRPC/FRPS integration')
class FrpcIntegration(unittest.TestCase):
    def test_tls_forwarding_auth_updates_and_restore(self):
        directory = Path(TEST_DIR)
        suffix = '.exe' if os.name == 'nt' else ''
        frpc, frps = directory / ('frpc' + suffix), directory / ('frps' + suffix)
        with tempfile.TemporaryDirectory() as temporary:
            temporary = Path(temporary)
            server_port, vhost_port = free_port(), free_port()
            backend = ThreadingHTTPServer(('127.0.0.1', 0), Backend)
            threading.Thread(target=backend.serve_forever, daemon=True).start()
            self.addCleanup(backend.server_close)
            self.addCleanup(backend.shutdown)
            second_backend = ThreadingHTTPServer(('127.0.0.1', 0), Backend)
            second_backend.payload = b'ado-second-port-ok'
            threading.Thread(target=second_backend.serve_forever, daemon=True).start()
            self.addCleanup(second_backend.server_close)
            self.addCleanup(second_backend.shutdown)
            server_config = dict(bindAddr='127.0.0.1', bindPort=server_port,
                                 vhostHTTPPort=vhost_port,
                                 auth=dict(method='token', token='integration-secret'),
                                 transport=dict(tls=dict(force=True,
                                     certFile=str(directory / 'ca.pem'),
                                     keyFile=str(directory / 'key.pem'))))
            config_path = temporary / 'frps.json'
            config_path.write_text(json.dumps(server_config))
            host = subprocess.Popen([str(frps), '-c', str(config_path)],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            self.addCleanup(lambda: host.wait(timeout=5))
            self.addCleanup(host.terminate)
            manager = Manager(temporary / 'data', binary=str(frpc), admin_port=free_port())
            manager.start()
            self.addCleanup(manager.close)
            options = defaults()
            options.update(customer_id='HK Office', tls_verify=True, server_addr='127.0.0.1', server_port=server_port,
                           tls_server_name='localhost', token='integration-secret',
                           tls_ca_pem=(directory / 'ca.pem').read_text())
            options['services'][0].update(name='HKOffice HA', auth_mode='service_login', local_host='127.0.0.1',
                                          local_port=backend.server_port, domain='ha.example.test')
            options['services'].append(dict(id='other', name='other', enabled=True,
                local_host='127.0.0.1', local_port=second_backend.server_port,
                domain='other.example.test', auth_mode='basic',
                http_user='ops', http_password='integration-password'))
            manager.save(options)
            def wait_online():
                deadline = time.monotonic() + 20
                while time.monotonic() < deadline:
                    status = manager.status()
                    if len([p for p in status['proxies'] if p['status'] == 'running']) == 2:
                        return
                    time.sleep(0.3)
                self.fail('Two proxies did not register: ' + str(manager.status()))
            wait_online()
            request = Request(f'http://127.0.0.1:{vhost_port}/', headers={'Host':'ha.example.test'})
            with urlopen(request, timeout=5) as response:
                self.assertEqual(response.read(), b'ado-forwarding-ok')
            from urllib.error import HTTPError
            other = Request(f'http://127.0.0.1:{vhost_port}/', headers={'Host':'other.example.test'})
            with self.assertRaises(HTTPError) as context:
                urlopen(other, timeout=5)
            self.assertEqual(context.exception.code, 401)
            context.exception.close()
            import base64
            other.add_header('Authorization', 'Basic ' + base64.b64encode(b'ops:integration-password').decode())
            with urlopen(other, timeout=5) as response:
                self.assertEqual(response.read(), b'ado-second-port-ok')
            # Wrong hostname must fail despite TLS encryption being enabled.
            wrong = copy.deepcopy(options)
            wrong['tls_server_name'] = 'wrong.example.test'
            manager.save(wrong)
            time.sleep(2)
            self.assertFalse(any(p['status'] == 'running' for p in manager.status()['proxies']))
            manager.save(options)
            wait_online()
            # A child crash must recover without stopping the web application.
            with manager.lock:
                manager.child.kill()
                manager.child.wait(timeout=5)
            wait_online()
            manager.close()
            # Legacy 0.2.0 settings had no TLS flag and must remain verified.
            legacy_path = temporary / 'data' / 'connect.json'
            legacy = json.loads(legacy_path.read_text())
            legacy.pop('tls_verify')
            legacy_path.write_text(json.dumps(legacy))
            restored = Manager(temporary / 'data', binary=str(frpc), admin_port=free_port())
            self.addCleanup(restored.close)
            self.assertTrue(restored.options['tls_verify'])
            self.assertEqual(restored.options['customer_id'], 'HK Office')
            self.assertEqual(restored.options['token'], 'integration-secret')
            self.assertEqual(len(restored.options['services']), 2)
            self.assertIsNotNone(restored.runtime)
            self.assertNotIn('integration-secret', '\n'.join(restored.logs))


    def test_tls_with_generated_server_certificate_and_no_client_ca(self):
        directory = Path(TEST_DIR)
        suffix = '.exe' if os.name == 'nt' else ''
        with tempfile.TemporaryDirectory() as temporary:
            temporary = Path(temporary)
            server_port, vhost_port = free_port(), free_port()
            backend = ThreadingHTTPServer(('127.0.0.1', 0), Backend)
            threading.Thread(target=backend.serve_forever, daemon=True).start()
            self.addCleanup(backend.server_close)
            self.addCleanup(backend.shutdown)
            config = dict(bindAddr='127.0.0.1', bindPort=server_port, vhostHTTPPort=vhost_port,
                          auth=dict(method='token', token='test-generated-cert'),
                          transport=dict(tls=dict(force=True)))
            config_path = temporary / 'frps.json'
            config_path.write_text(json.dumps(config))
            host = subprocess.Popen([str(directory / ('frps' + suffix)), '-c', str(config_path)],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            self.addCleanup(lambda: host.wait(timeout=5))
            self.addCleanup(host.terminate)
            manager = Manager(temporary / 'data', binary=str(directory / ('frpc' + suffix)),
                              admin_port=free_port())
            manager.start()
            self.addCleanup(manager.close)
            options = defaults()
            options.update(customer_id='client01', server_addr='127.0.0.1',
                           server_port=server_port, token='test-generated-cert', tls_verify=False)
            options['services'][0].update(name='web', local_host='127.0.0.1',
                local_port=backend.server_port, domain='web.example.test', auth_mode='service_login')
            https = ThreadingHTTPServer(('127.0.0.1', 0), Backend)
            tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            tls.load_cert_chain(directory / 'ca.pem', directory / 'key.pem')
            https.socket = tls.wrap_socket(https.socket, server_side=True)
            threading.Thread(target=https.serve_forever, daemon=True).start()
            self.addCleanup(https.server_close)
            self.addCleanup(https.shutdown)
            tcp_port = free_port()
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as udp_socket:
                udp_socket.bind(('127.0.0.1', 0))
                udp_port = udp_socket.getsockname()[1]

            class Echo(socketserver.BaseRequestHandler):
                def handle(self):
                    data, sock = self.request
                    sock.sendto(data, self.client_address)

            udp = socketserver.UDPServer(('127.0.0.1', 0), Echo)
            threading.Thread(target=udp.serve_forever, daemon=True).start()
            self.addCleanup(udp.server_close)
            self.addCleanup(udp.shutdown)
            options['services'] += [
                dict(id='raw', name='Raw TCP', enabled=True, proxy_type='tcp',
                     local_host='127.0.0.1', local_port=https.server_port, remote_port=tcp_port),
                dict(id='datagram', name='UDP Echo', enabled=True, proxy_type='udp',
                     local_host='127.0.0.1', local_port=udp.server_address[1], remote_port=udp_port),
            ]
            manager.save(options)
            deadline = time.monotonic() + 20
            while time.monotonic() < deadline:
                if sum(p['status'] == 'running' for p in manager.status()['proxies']) == 3:
                    break
                time.sleep(0.3)
            else:
                self.fail('Encrypted-only TLS did not register: ' + str(manager.status()))
            request = Request(f'http://127.0.0.1:{vhost_port}/', headers={'Host': 'web.example.test'})
            with urlopen(request, timeout=5) as response:
                self.assertEqual(response.read(), b'ado-forwarding-ok')
            context = ssl.create_default_context(cafile=str(directory / 'ca.pem'))
            with urlopen(f'https://localhost:{tcp_port}/', context=context, timeout=5) as response:
                self.assertEqual(response.read(), b'ado-forwarding-ok')
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as client:
                client.settimeout(5)
                client.sendto(b'ado-udp', ('127.0.0.1', udp_port))
                self.assertEqual(client.recv(1024), b'ado-udp')
            generated = json.loads((manager.runtime / 'frpc.json').read_text())
            self.assertEqual(generated['transport']['tls'], {'enable': True})
            manager.close()


if __name__ == '__main__':
    unittest.main()
