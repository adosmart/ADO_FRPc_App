"""Validate configuration. Client validation is not a server-side tenant ACL."""
import copy
import os
import re

VERSION = '1.0.9'


def defaults():
    return dict(server_addr='', server_port=7000, customer_id='', token='',
                tls_verify=False, tls_server_name='', tls_ca_file='', tls_ca_pem='',
                services=[dict(id='service-1', name='', enabled=True, local_host='',
                               local_port=None, domain='',
                               auth_mode='basic', http_user='', http_password='')])


class ValidationError(ValueError):
    def __init__(self, code, field='', service_index=None):
        super().__init__(code)
        self.code, self.field, self.service_index = code, field, service_index


LABEL_FIELDS = {'客户端标识': 'customer_id', 'CA 文件路径': 'tls_ca_file',
                'TLS 服务器名称': 'tls_server_name', 'FRPS 地址': 'server_addr',
                'Token': 'token', '服务名称': 'name', '服务域名': 'domain',
                '本地地址': 'local_host', '访问用户名': 'http_user', '访问密码': 'http_password'}


def required(value, label):
    if not isinstance(value, str) or not value.strip() or any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValidationError('required', LABEL_FIELDS.get(label, ''))
    return value


def port(value, field='server_port'):
    if type(value) is not int or not 1 <= value <= 65535:
        raise ValidationError('port', field)
    return value


def host(value, label):
    value = required(value, label)
    field = LABEL_FIELDS.get(label, '')
    if len(value) > 253 or re.search(r'[\s/@?#]', value) or '://' in value:
        raise ValidationError('host', field)
    if ':' in value:
        import ipaddress
        try:
            ipaddress.IPv6Address(value)
        except ValueError:
            raise ValidationError('host_port', field) from None
    return value


def make_config(o, ca_override=None):
    if not isinstance(o, dict):
        raise ValueError('配置格式错误。')
    customer = required(o.get('customer_id'), '客户端标识')
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9 _-]{0,39}', customer):
        raise ValidationError('identifier', 'customer_id')
    verify = o.get('tls_verify', True)
    if type(verify) is not bool:
        raise ValueError('TLS 证书校验选项格式错误。')
    tls = {'enable': True}
    if verify:
        if ca_override:
            ca = ca_override
        else:
            ca = required(o.get('tls_ca_file'), 'CA 文件路径')
            normalized = os.path.realpath(ca).replace('\\', '/')
            if not normalized.startswith('/ssl/') or not os.path.isfile(ca):
                raise ValidationError('ca', 'tls_ca_file')
        tls.update(trustedCaFile=ca, serverName=host(o.get('tls_server_name'), 'TLS 服务器名称'))
    config = {
        'serverAddr': host(o.get('server_addr'), 'FRPS 地址'),
        'serverPort': port(o.get('server_port')),
        'user': customer, 'loginFailExit': False,
        'auth': {'method': 'token', 'token': required(o.get('token'), 'Token')},
        'transport': {'tls': tls},
        'log': {'to': 'console', 'level': 'trace', 'disablePrintColor': True},
        'proxies': [],
    }
    services = o.get('services')
    if not isinstance(services, list) or len(services) > 50:
        raise ValueError('服务列表格式错误，最多 50 条。')
    names, domains, ids, endpoints = set(), set(), set(), set()
    for service_index, s in enumerate(services):
        try:
            if not isinstance(s, dict) or type(s.get('enabled')) is not bool:
                raise ValueError('服务格式错误。')
            identity = required(s.get('id', s.get('name')), '服务 ID')
            if identity in ids:
                raise ValueError('服务 ID 重复。')
            ids.add(identity)
            if not s['enabled']:
                continue
            name = required(s.get('name'), '服务名称')
            if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9 _-]{0,39}', name):
                raise ValidationError('identifier', 'name')
            kind = s.get('proxy_type', 'http')
            if kind not in ('http', 'tcp', 'udp', 'tcp_udp'):
                raise ValidationError('proxy_type', 'proxy_type')
            if kind != 'http':
                rules = ((name, kind),)
                if kind == 'tcp_udp':
                    rules = ((name + '-tcp', 'tcp'), (name + '-udp', 'udp'))
                if name in names or any(proxy_name in names for proxy_name, _ in rules):
                    raise ValidationError('duplicate_name', 'name')
                remote = port(s.get('remote_port'), 'remote_port')
                if any((protocol, remote) in endpoints for _, protocol in rules):
                    raise ValidationError('duplicate_remote_port', 'remote_port')
                local = dict(localIP=host(s.get('local_host'), '本地地址'),
                             localPort=port(s.get('local_port'), 'local_port'), remotePort=remote)
                names.add(name)
                for proxy_name, protocol in rules:
                    config['proxies'].append(dict(name=proxy_name, type=protocol, **local))
                    names.add(proxy_name)
                    endpoints.add((protocol, remote))
                continue
            domain = required(s.get('domain'), '服务域名').lower()
            if len(domain) > 253 or len(domain.split('.')) < 2 or any(
                not re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?', x)
                for x in domain.split('.')
            ):
                raise ValidationError('domain', 'domain')
            if name in names or domain in domains:
                raise ValidationError('duplicate_name' if name in names else 'duplicate_domain', 'name' if name in names else 'domain')
            names.add(name)
            domains.add(domain)
            mode = s.get('auth_mode', 'service_login' if name == 'ha' else 'basic')
            user, password = s.get('http_user', ''), s.get('http_password', '')
            proxy = dict(name=name, type='http', localIP=host(s.get('local_host'), '本地地址'),
                         localPort=port(s.get('local_port'), 'local_port'), customDomains=[domain])
            if mode == 'basic':
                proxy.update(httpUser=required(user, '访问用户名'),
                             httpPassword=required(password, '访问密码'))
            elif mode != 'service_login':
                raise ValidationError('auth', 'auth_mode')
            config['proxies'].append(proxy)
        except ValidationError as error:
            error.service_index = service_index
            raise
    if not config['proxies']:
        raise ValidationError('enabled', 'services')
    return config


def merge_secrets(incoming, previous):
    """Blank secrets keep saved values, matched by stable IDs, not list positions."""
    merged = copy.deepcopy(incoming)
    if not isinstance(merged, dict) or not isinstance(merged.get('services'), list):
        raise ValueError('配置格式错误。')
    for key in ('server_addr', 'customer_id', 'token', 'tls_server_name', 'tls_ca_file', 'tls_ca_pem'):
        if not isinstance(merged.get(key, ''), str):
            raise ValueError('文字字段的格式错误。')
    if 'tls_verify' not in merged:
        merged['tls_verify'] = previous.get('tls_verify', True)
    if not merged.get('token'):
        merged['token'] = previous.get('token', '')
    old = {s.get('id', s.get('name')): s for s in previous.get('services', [])}
    for s in merged['services']:
        if not isinstance(s, dict):
            raise ValueError('服务格式错误。')
        identity = required(s.get('id', s.get('name')), '服务 ID')
        for key in ('name', 'local_host', 'domain', 'auth_mode', 'http_user', 'http_password'):
            if not isinstance(s.get(key, ''), str):
                raise ValueError('服务文字字段的格式错误。')
        if not s.get('http_password'):
            s['http_password'] = old.get(identity, {}).get('http_password', '')
        s.pop('password_saved', None)
    merged.pop('token_saved', None)
    return merged


def public_config(options):
    result = copy.deepcopy(options)
    result['token_saved'] = bool(result.get('token'))
    result['token'] = ''
    for s in result.get('services', []):
        s['id'] = s.get('id', s.get('name'))
        s['password_saved'] = bool(s.get('http_password'))
        s['http_password'] = ''
    return result
