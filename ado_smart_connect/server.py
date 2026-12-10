"""Ingress-only configuration UI and supervised official FRPC process."""
import base64
import copy
from collections import deque
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import logging
from logging.handlers import RotatingFileHandler
import re
import os
from pathlib import Path
import secrets
import shutil
import signal
import socket
import ssl
import subprocess
import tempfile
import threading
import time
from urllib.request import Request, urlopen, build_opener, ProxyHandler
from urllib.error import URLError

from connect_config import ValidationError, VERSION, defaults, make_config, merge_secrets, public_config

INGRESS_IP = '172.30.32.2'
WEB = Path(__file__).parent / 'web'


def atomic_json(path, value):
    temporary = path.with_suffix('.new')
    with temporary.open('w', encoding='utf-8') as stream:
        json.dump(value, stream, ensure_ascii=False)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)

def free_loopback_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def ingress_port():
    token = os.environ.get('SUPERVISOR_TOKEN')
    if not token:
        raise RuntimeError('Supervisor token is required for host-mode Ingress.')
    request = Request('http://supervisor/addons/self/info',
                      headers={'Authorization': 'Bearer ' + token})
    with build_opener(ProxyHandler({})).open(request, timeout=15) as response:
        data = json.load(response)
    value = data.get('data', {}).get('ingress_port')
    if data.get('result') != 'ok' or type(value) is not int or not 62000 <= value <= 65500:
        raise RuntimeError('Supervisor did not allocate a valid Ingress port.')
    return value


def migrate_host_options(options):
    result = copy.deepcopy(options)
    if result.get('network_mode') == 'host':
        return result
    for service in result.get('services', []):
        if isinstance(service, dict) and isinstance(service.get('local_host'), str) and service['local_host'].strip().lower() == 'homeassistant':
            service['local_host'] = '127.0.0.1'
    result['network_mode'] = 'host'
    return result


class Manager:
    def __init__(self, data=Path('/data'), binary='frpc', admin_port=None):
        self.data = Path(data)
        self.data.mkdir(parents=True, exist_ok=True)
        self.path = self.data / 'connect.json'
        self.binary = binary
        self.dynamic_admin_port = admin_port is None
        self.admin_port = free_loopback_port() if admin_port is None else admin_port
        self.lock = threading.RLock()
        self.stop_event = threading.Event()
        self.thread = None
        self.readers = set()
        self.logging_closed = False
        self.child = None
        self.runtime = None
        self.options = defaults()
        self.logs = deque(maxlen=2000)
        self.log_path = self.data / 'frpc.log'
        self.log_handler = RotatingFileHandler(self.log_path, maxBytes=2 * 1024 * 1024,
                                              backupCount=2, encoding='utf-8', delay=True)
        self.log_handler.setFormatter(logging.Formatter('%(message)s'))
        self.problem = ''
        self.next_start = 0
        self.backoff = 1
        self.admin_password = secrets.token_urlsafe(32)
        self.csrf = secrets.token_urlsafe(32)
        self.frp_version = 'unknown'
        try:
            result = subprocess.run([binary, '--version'], capture_output=True, text=True, timeout=10)
            if result.returncode == 0:
                self.frp_version = result.stdout.strip()[:80]
        except (OSError, subprocess.SubprocessError):
            self.problem = '无法启动 FRPC，请查看应用安装日志。'
        source = self.path if self.path.exists() else self.data / 'options.json'
        if source.exists():
            try:
                loaded = json.loads(source.read_text(encoding='utf-8'))
                if isinstance(loaded, dict) and loaded.get('server_addr'):
                    candidate_options = defaults()
                    candidate_options.update(migrate_host_options(loaded))
                    # 0.2.0 always verified the server: never silently downgrade it.
                    candidate_options['tls_verify'] = loaded.get('tls_verify', True)
                    candidate_runtime = self.prepare(candidate_options)
                    self.options = candidate_options
                    self.runtime = candidate_runtime
                    if loaded.get('network_mode') != 'host':
                        backup = self.data / 'connect.pre-host.json'
                        if not backup.exists():
                            atomic_json(backup, loaded)
                    if source != self.path or loaded.get('network_mode') != 'host':
                        atomic_json(self.path, self.options)
            except (ValueError, OSError, subprocess.SubprocessError):
                self.problem = '已有配置无法加载。请在界面重新填写并保存，原文件保留。'

    def log(self, message):
        # Keep FRPC's original timestamp; app messages receive one here.
        line = message[:8000]
        if not re.match(r'^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}', line):
            line = time.strftime('%Y-%m-%d %H:%M:%S ') + line
        with self.lock:
            self.logs.append(line)
            if self.logging_closed:
                return
            self.log_handler.handle(logging.LogRecord('frpc', logging.INFO, '', 0, line, (), None))

    def export_logs(self):
        with self.lock:
            self.log_handler.flush()
            return b''.join(path.read_bytes() for path in
                            [Path(str(self.log_path) + '.2'), Path(str(self.log_path) + '.1'), self.log_path]
                            if path.exists())

    def prepare(self, options):
        folder = Path(tempfile.mkdtemp(prefix='ado-frpc-'))
        try:
            ca_override = None
            pem = options.get('tls_ca_pem', '')
            if not isinstance(pem, str) or len(pem) > 100000:
                raise ValidationError('ca_pem', 'tls_ca_pem')
            if 'PRIVATE KEY' in pem:
                raise ValidationError('private_key', 'tls_ca_pem')
            if options.get('tls_verify', True) and pem.strip():
                try:
                    ssl.create_default_context(cadata=pem)
                except (ssl.SSLError, ValueError):
                    raise ValidationError('ca_pem', 'tls_ca_pem') from None
                ca_override = str(folder / 'ca.pem')
                Path(ca_override).write_text(pem, encoding='utf-8')
            config = make_config(options, ca_override=ca_override)
            config['webServer'] = dict(addr='127.0.0.1', port=self.admin_port,
                                       user='ado', password=self.admin_password)
            atomic_json(folder / 'frpc.json', config)
            result = subprocess.run([self.binary, 'verify', '-c', str(folder / 'frpc.json')],
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
            if result.returncode:
                raise ValidationError('frpc_check')
            return folder
        except BaseException:
            shutil.rmtree(folder)
            raise

    def save(self, incoming):
        with self.lock:
            options = merge_secrets(incoming, self.options)
            options['network_mode'] = 'host'
            candidate = self.prepare(options)
            try:
                atomic_json(self.path, options)
            except BaseException:
                shutil.rmtree(candidate)
                raise
            # Persist first; a failed write must not disrupt the current tunnel.
            self.stop_child()
            old = self.runtime
            self.options = options
            self.runtime = candidate
            self.problem = ''
            self.next_start = 0
            self.backoff = 1
            if old:
                shutil.rmtree(old, ignore_errors=True)
            self.log('配置已保存，正在重新连接。')

    def stop_child(self):
        child = self.child
        self.child = None
        if child and child.poll() is None:
            child.terminate()
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)

    def read_output(self, child, protected):
        try:
            for line in child.stdout:
                for secret in protected:
                    line = line.replace(secret, '[REDACTED]')
                with self.lock:
                    self.log(line.rstrip())
        finally:
            child.stdout.close()
            with self.lock:
                self.readers.discard(threading.current_thread())

    def loop(self):
        while not self.stop_event.wait(0.5):
            with self.lock:
                if not self.runtime:
                    continue
                if self.child and self.child.poll() is None:
                    continue
                if self.child:
                    self.log('FRPC 进程已退出，正在重试。')
                    self.child = None
                    self.next_start = time.monotonic() + self.backoff
                    self.backoff = min(self.backoff * 2, 30)
                if time.monotonic() < self.next_start:
                    continue
                try:
                    if self.dynamic_admin_port:
                        self.admin_port = free_loopback_port()
                        path = self.runtime / 'frpc.json'
                        config = json.loads(path.read_text(encoding='utf-8'))
                        config['webServer']['port'] = self.admin_port
                        atomic_json(path, config)
                    self.child = subprocess.Popen(
                        [self.binary, '-c', str(self.runtime / 'frpc.json')],
                        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                        text=True, encoding='utf-8', errors='replace')
                    protected = [self.options['token'], self.admin_password]
                    protected += [s.get('http_password', '') for s in self.options['services']]
                    protected = sorted(set(filter(None, protected)), key=len, reverse=True)
                    reader = threading.Thread(target=self.read_output, args=(self.child, protected), daemon=True)
                    self.readers.add(reader)
                    reader.start()
                    self.log('FRPC 进程已启动，等待服务注册。')
                except OSError:
                    self.problem = '无法启动 FRPC。'
                    self.next_start = time.monotonic() + 30

    def start(self):
        self.thread = threading.Thread(target=self.loop, daemon=True)
        self.thread.start()

    def close(self):
        self.stop_event.set()
        if self.thread:
            self.thread.join(timeout=3)
        with self.lock:
            self.stop_child()
            if self.runtime:
                shutil.rmtree(self.runtime, ignore_errors=True)
            readers = list(self.readers)
        for reader in readers:
            reader.join(timeout=3)
        with self.lock:
            self.logging_closed = True
            self.log_handler.close()

    def status(self):
        with self.lock:
            alive = self.child is not None and self.child.poll() is None
            result = dict(app_version=VERSION, frp_version=self.frp_version,
                          configured=self.runtime is not None, process_running=alive,
                          problem=self.problem, proxies=[], logs=list(self.logs))
            password = self.admin_password
        if alive:
            auth = base64.b64encode(('ado:' + password).encode()).decode()
            request = Request(f'http://127.0.0.1:{self.admin_port}/api/status',
                              headers={'Authorization': 'Basic ' + auth})
            try:
                with urlopen(request, timeout=2) as response:
                    statuses = json.loads(response.read(100000))
                # Do not pass through the FRPC config/admin API or raw error strings.
                result['proxies'] = [
                    {key: row.get(key, '') for key in ('name', 'status', 'local_addr', 'remote_addr')}
                    for kind in ('http', 'tcp', 'udp')
                    for row in statuses.get(kind, []) if isinstance(row, dict)]
            except (URLError, OSError, ValueError, TypeError, AttributeError):
                pass
        return result


class Handler(BaseHTTPRequestHandler):
    server_version = 'ADO'
    protocol_version = 'HTTP/1.0'

    def log_message(self, format, *args):
        pass  # Never log ingress session paths or submitted credentials.

    @property
    def manager(self):
        return self.server.manager

    def send_bytes(self, status, content, mime='application/json; charset=utf-8'):
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy',
                         "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; "
                         "img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'")
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def reply(self, status, obj):
        self.send_bytes(status, json.dumps(obj, ensure_ascii=False).encode())

    def allowed(self):
        if self.client_address[0] != INGRESS_IP:
            self.reply(403, {'error': 'Only Home Assistant Ingress is allowed.'})
            return False
        return True

    def do_GET(self):
        route = self.path.split('?', 1)[0]
        if route == '/healthz':
            # Liveness only, not a claim that the remote FRPS is connected.
            healthy = bool(self.manager.thread and self.manager.thread.is_alive())
            self.reply(200 if healthy else 503, {'healthy': healthy})
            return
        if not self.allowed():
            return
        if route == '/api/config':
            with self.manager.lock:
                self.reply(200, dict(config=public_config(self.manager.options),
                                     csrf=self.manager.csrf))
        elif route == '/api/status':
            self.reply(200, self.manager.status())
        elif route == '/api/logs/export':
            self.send_bytes(200, self.manager.export_logs(), 'text/plain; charset=utf-8')
        elif route in ('/', '/index.html', '/app.js', '/style.css', '/brand.jpg', '/brand.png'):
            name = 'index.html' if route == '/' else route.lstrip('/')
            mime = {'index.html': 'text/html; charset=utf-8',
                    'app.js': 'text/javascript; charset=utf-8',
                    'style.css': 'text/css; charset=utf-8', 'brand.jpg': 'image/jpeg', 'brand.png': 'image/png'}[name]
            self.send_bytes(200, (WEB / name).read_bytes(), mime)
        else:
            self.reply(404, {'error': 'Not found'})

    def do_POST(self):
        if not self.allowed():
            return
        if self.path != '/api/config':
            self.reply(404, {'error': 'Not found'})
            return
        token = self.headers.get('X-ADO-CSRF', '')
        if not hmac.compare_digest(token, self.manager.csrf):
            self.reply(403, {'error': '请刷新页面后重试。'})
            return
        if self.headers.get_content_type() != 'application/json':
            self.reply(415, {'error': '需要 JSON 请求。'})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 200000:
                self.reply(413, {'error': '配置过大或为空。'})
                return
            incoming = json.loads(self.rfile.read(length))
            with self.manager.lock:
                self.manager.save(incoming)
                self.reply(200, {'ok': True, 'config': public_config(self.manager.options)})
        except ValueError as error:
            # Validation errors contain static field names, not submitted values.
            message = str(error) if not isinstance(error, json.JSONDecodeError) else 'JSON 格式错误。'
            self.reply(400, {'error': message, 'code': getattr(error, 'code', 'invalid'),
                             'field': getattr(error, 'field', ''),
                             'service_index': getattr(error, 'service_index', None)})
        except (OSError, subprocess.SubprocessError):
            self.reply(500, {'error': '保存或配置检查失败，请查看应用日志。'})


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def get_request(self):
        connection, address = super().get_request()
        connection.settimeout(20)
        return connection, address


def main():
    os.umask(0o077)
    port = ingress_port()
    manager = Manager()
    server = Server(('0.0.0.0', port), Handler)
    server.manager = manager
    manager.start()
    stop = threading.Event()

    def shutdown(signum, frame):
        if not stop.is_set():
            stop.set()
            threading.Thread(target=server.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, shutdown)
    signal.signal(signal.SIGINT, shutdown)
    print(f'ADO Smart Connect {VERSION}: open the Home Assistant web UI.', flush=True)
    try:
        server.serve_forever(poll_interval=0.5)
    finally:
        server.server_close()
        manager.close()
