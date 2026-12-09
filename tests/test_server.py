import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch
from urllib.request import Request, urlopen
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).parents[1] / 'ado_smart_connect'))
import server


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        with patch.object(server.subprocess, 'run', side_effect=OSError):
            self.manager = server.Manager(Path(self.tmp.name))
        self.http = server.Server(('127.0.0.1', 0), server.Handler)
        self.http.manager = self.manager
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.shutdown)
        self.base = 'http://127.0.0.1:' + str(self.http.server_port)

    def shutdown(self):
        self.http.shutdown()
        self.http.server_close()
        self.thread.join(timeout=3)
        self.manager.close()

    def request(self, path, data=None, token=None):
        headers = {'Content-Type': 'application/json'}
        if token is not None:
            headers['X-ADO-CSRF'] = token
        req = Request(self.base + path, data=None if data is None else json.dumps(data).encode(),
                      headers=headers)
        return urlopen(req, timeout=5)

    def test_trace_output_redacted_in_memory_and_export(self):
        import io
        from types import SimpleNamespace
        secret = 'test-secret-never-export'
        child = SimpleNamespace(stdout=io.StringIO(
            '2026-12-09 12:00:00.123 [I] login success\n'
            '2026-12-09 12:00:01.123 [T] detail ' + secret + '\n'))
        self.manager.read_output(child, [secret])
        exported = self.manager.export_logs().decode()
        self.assertIn('[I] login success', exported)
        self.assertIn('[T] detail [REDACTED]', exported)
        self.assertNotIn(secret, exported)
        self.assertFalse(self.manager.logs[0].startswith('2026-12-09 12:00:00 2026'))
        self.assertEqual(len(self.manager.logs), 2)

    def test_log_export_requires_ingress_and_serves_retained_history(self):
        self.manager.log('[I] connected')
        with self.assertRaises(HTTPError) as context:
            self.request('/api/logs/export')
        self.assertEqual(context.exception.code, 403)
        context.exception.close()
        with patch.object(server, 'INGRESS_IP', '127.0.0.1'):
            with self.request('/api/logs/export') as response:
                self.assertIn(b'[I] connected', response.read())
                self.assertIn('text/plain', response.headers['Content-Type'])
            with self.request('/brand.jpg') as response:
                self.assertEqual(response.headers['Content-Type'], 'image/jpeg')
                self.assertTrue(response.read().startswith(b'\xff\xd8'))

    def test_disk_log_rotation_is_bounded_and_export_chronological(self):
        self.manager.log_handler.maxBytes = 200
        for i in range(30):
            self.manager.log('[D] line-%02d abcdefghijklmnopqrstuvwxyz' % i)
        files = list(self.manager.data.glob('frpc.log*'))
        self.assertLessEqual(len(files), 3)
        output = self.manager.export_logs().decode()
        self.assertIn('line-29', output)
        numbers = [int(line.split('line-')[1][:2]) for line in output.splitlines()]
        self.assertEqual(numbers, sorted(numbers))
        self.assertLessEqual(sum(file.stat().st_size for file in files), 600)

    def test_direct_access_rejected(self):
        with self.assertRaises(HTTPError) as context:
            self.request('/api/config')
        self.assertEqual(context.exception.code, 403)
        context.exception.close()

    def test_get_config_is_masked(self):
        self.manager.options['token'] = 'private-secret'
        with patch.object(server, 'INGRESS_IP', '127.0.0.1'):
            with self.request('/api/config') as response:
                data = json.load(response)
        self.assertEqual(data['config']['token'], '')
        self.assertTrue(data['config']['token_saved'])
        self.assertEqual(data['csrf'], self.manager.csrf)

    def test_post_requires_csrf(self):
        with patch.object(server, 'INGRESS_IP', '127.0.0.1'):
            with self.assertRaises(HTTPError) as context:
                self.request('/api/config', {})
        self.assertEqual(context.exception.code, 403)
        context.exception.close()

    def test_invalid_save_keeps_previous_file(self):
        server.atomic_json(self.manager.path, {'original': True})
        with patch.object(server, 'INGRESS_IP', '127.0.0.1'):
            with self.assertRaises(HTTPError) as context:
                self.request('/api/config', {'services': []}, self.manager.csrf)
        self.assertEqual(context.exception.code, 400)
        context.exception.close()
        self.assertEqual(json.loads(self.manager.path.read_text()), {'original': True})

    def test_no_path_traversal(self):
        with patch.object(server, 'INGRESS_IP', '127.0.0.1'):
            with self.assertRaises(HTTPError) as context:
                self.request('/../server.py')
        self.assertEqual(context.exception.code, 404)
        context.exception.close()

    def test_unconfigured_ui_loads_and_no_inline_scripts(self):
        with patch.object(server, 'INGRESS_IP', '127.0.0.1'):
            with self.request('/') as response:
                html = response.read().decode()
                self.assertIn('app.js', html)
                self.assertNotIn('<script>', html)
                self.assertIn("script-src 'self'", response.headers['Content-Security-Policy'])

    def test_corrupt_saved_options_leave_ui_usable(self):
        server.atomic_json(self.manager.path, {'server_addr': 'example.com', 'services': ['bad']})
        with patch.object(server.subprocess, 'run', side_effect=OSError):
            restored = server.Manager(Path(self.tmp.name))
        self.addCleanup(restored.close)
        self.assertEqual(restored.options['server_addr'], '')
        self.assertIsInstance(restored.options['services'][0], dict)
        self.assertTrue(restored.problem)

    def test_malformed_disabled_service_password_rejected(self):
        with self.assertRaises(ValueError):
            self.manager.save(dict(services=[dict(id='x', name='x', enabled=False,
                                                  http_password=['invalid'])]))

    def test_invalid_ca_does_not_replace_runtime(self):
        old = self.manager.runtime
        with self.assertRaises(ValueError):
            self.manager.save(dict(services=[], tls_ca_pem='not a certificate'))
        self.assertEqual(self.manager.runtime, old)


if __name__ == '__main__':
    unittest.main()
