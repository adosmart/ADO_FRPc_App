import copy
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).parents[1] / 'ado_smart_connect'))
import connect_config as module


class ConfigTests(unittest.TestCase):
    def setUp(self):
        self.o = dict(server_addr='frps.example.com', server_port=7000,
                      customer_id='site01', token='secret',
                      tls_server_name='frps.example.com', tls_ca_file='/ssl/ca.crt',
                      services=[dict(id='ha', name='ha', enabled=True, local_host='homeassistant',
                                     local_port=8123, domain='site01.example.com')])
        self.file_patch = patch.object(module.os.path, 'isfile', return_value=True)
        self.file_patch.start()
        self.addCleanup(self.file_patch.stop)
        self.real_patch = patch.object(module.os.path, 'realpath', side_effect=lambda x: x)
        self.real_patch.start()
        self.addCleanup(self.real_patch.stop)

    def test_verified_tls_and_multi_service(self):
        self.o['services'].append(dict(id='z2m', name='z2m', enabled=True, local_host='192.168.1.2',
                                       local_port=8099, domain='site01-z2m.example.com',
                                       http_user='ops', http_password='password'))
        c = module.make_config(self.o)
        self.assertTrue(c['transport']['tls']['enable'])
        self.assertEqual(c['log']['level'], 'trace')
        self.assertEqual(c['transport']['tls']['serverName'], 'frps.example.com')
        self.assertEqual(len(c['proxies']), 2)
        self.assertEqual(c['proxies'][1]['httpPassword'], 'password')

    def test_uppercase_and_spaces_preserved_in_proxy_names(self):
        self.o['customer_id'] = 'HK Office'
        self.o['services'][0].update(name='HKOffice HA', auth_mode='service_login')
        config = module.make_config(self.o)
        self.assertEqual(config['user'], 'HK Office')
        self.assertEqual(config['proxies'][0]['name'], 'HKOffice HA')

    def test_invalid_service_reports_exact_field_and_index(self):
        self.o['services'][0]['local_port'] = 0
        with self.assertRaises(module.ValidationError) as raised:
            module.make_config(self.o)
        self.assertEqual((raised.exception.code, raised.exception.field,
                          raised.exception.service_index), ('port', 'local_port', 0))

    def test_invalid_identifier_and_name_rejected(self):
        for value in ['bad/name', 'bad\\name', 'bad.name', 'A' * 41, ' A']:
            self.o['customer_id'] = value
            with self.assertRaises(module.ValidationError):
                module.make_config(self.o)
        self.o['customer_id'] = 'HK Office'
        self.o['services'][0]['name'] = 'bad.name'
        with self.assertRaises(module.ValidationError) as raised:
            module.make_config(self.o)
        self.assertEqual(raised.exception.field, 'name')

    def test_duplicate_domain_rejected(self):
        other = copy.deepcopy(self.o['services'][0])
        other.update(id='other', name='extra', http_user='ops', http_password='password')
        self.o['services'].append(other)
        with self.assertRaises(ValueError):
            module.make_config(self.o)

    def test_unauthenticated_extra_service_rejected(self):
        self.o['services'][0]['name'] = 'z2m'
        with self.assertRaises(ValueError):
            module.make_config(self.o)

    def test_explicit_existing_service_auth_supported(self):
        self.o['services'][0].update(name='nodered', auth_mode='service_login')
        self.assertNotIn('httpPassword', module.make_config(self.o)['proxies'][0])

    def test_invalid_ports_rejected(self):
        for invalid in [0, 65536, True, '8123']:
            self.o['services'][0]['local_port'] = invalid
            with self.assertRaises(ValueError):
                module.make_config(self.o)

    def test_ca_outside_ssl_rejected(self):
        self.o['tls_ca_file'] = '/data/ca.crt'
        with self.assertRaises(ValueError):
            module.make_config(self.o)

    def test_ca_symlink_escape_rejected(self):
        self.real_patch.stop()
        with patch.object(module.os.path, 'realpath', return_value='/data/private'):
            with self.assertRaises(ValueError):
                module.make_config(self.o)

    def test_disabled_service_not_forwarded(self):
        self.o['services'].append(dict(id='other', enabled=False))
        self.assertEqual(len(module.make_config(self.o)['proxies']), 1)

    def test_no_enabled_service_rejected(self):
        self.o['services'][0]['enabled'] = False
        with self.assertRaises(ValueError):
            module.make_config(self.o)

    def test_host_cannot_contain_url_or_port(self):
        for host in ['https://example.com', 'example.com:7000', 'example.com/path']:
            self.o['server_addr'] = host
            with self.assertRaises(ValueError):
                module.make_config(self.o)

    def test_public_response_does_not_contain_secrets(self):
        self.o['services'][0]['http_password'] = 'hidden-password'
        public = module.public_config(self.o)
        self.assertEqual(public['token'], '')
        self.assertTrue(public['token_saved'])
        self.assertEqual(public['services'][0]['http_password'], '')
        self.assertEqual(self.o['token'], 'secret')

    def test_passwords_follow_id_after_reordering(self):
        self.o['services'][0]['http_password'] = 'ha-secret'
        self.o['services'].append(dict(id='z2m', name='z2m', http_password='z2m-secret'))
        incoming = module.public_config(self.o)
        incoming['services'].reverse()
        merged = module.merge_secrets(incoming, self.o)
        self.assertEqual(merged['token'], 'secret')
        self.assertEqual(merged['services'][0]['http_password'], 'z2m-secret')
        self.assertEqual(merged['services'][1]['http_password'], 'ha-secret')

    def test_new_defaults_have_no_sample_names_domains_or_ports(self):
        d = module.defaults()
        self.assertEqual(d['server_addr'], '')
        self.assertEqual(d['customer_id'], '')
        self.assertFalse(d['tls_verify'])
        for key in ('name', 'domain', 'local_host'):
            self.assertEqual(d['services'][0][key], '')
        self.assertIsNone(d['services'][0]['local_port'])

    def test_encrypted_mode_needs_no_ca_or_server_name(self):
        self.o.update(tls_verify=False, tls_ca_file='', tls_server_name='')
        c = module.make_config(self.o)
        self.assertEqual(c['transport']['tls'], {'enable': True})

    def test_invalid_tls_mode_rejected(self):
        self.o['tls_verify'] = 'false'
        with self.assertRaises(ValueError):
            module.make_config(self.o)

    def test_missing_tls_mode_preserves_existing_verification(self):
        previous = dict(self.o, tls_verify=True)
        incoming = module.public_config(previous)
        del incoming['tls_verify']
        self.assertTrue(module.merge_secrets(incoming, previous)['tls_verify'])

    def test_combined_mode_expands_into_two_proxies_and_preserves_existing_http(self):
        existing = module.make_config(self.o)['proxies'][0]
        self.o['services'].append(dict(
            id='combined', name='local service', enabled=True, proxy_type='tcp_udp',
            local_host='127.0.0.1', local_port=9000, remote_port=9100))
        proxies = module.make_config(self.o)['proxies']
        self.assertEqual(proxies[0], existing)
        self.assertEqual(proxies[1:], [
            dict(name='local service-' + protocol, type=protocol, localIP='127.0.0.1',
                 localPort=9000, remotePort=9100)
            for protocol in ('tcp', 'udp')
        ])

    def test_combined_mode_checks_name_and_port_collisions_in_both_orders(self):
        combo = dict(id='combined', name='combo', enabled=True, proxy_type='tcp_udp',
                     local_host='127.0.0.1', local_port=9000, remote_port=9100)
        for protocol in ('tcp', 'udp'):
            for conflicting_fields, expected in (
                (dict(name='standalone', remote_port=9100), 'duplicate_remote_port'),
                (dict(name='combo-' + protocol, remote_port=9200), 'duplicate_name'),
            ):
                standalone = dict(combo, id='standalone', proxy_type=protocol, **conflicting_fields)
                for services in ([combo, standalone], [standalone, combo]):
                    with self.subTest(protocol=protocol, error=expected, order=services[0]['id']):
                        with self.assertRaises(module.ValidationError) as raised:
                            module.make_config(dict(self.o, services=services))
                        self.assertEqual((raised.exception.code, raised.exception.service_index),
                                         (expected, 1))

    def test_duplicate_ids_rejected(self):
        self.o['services'].append(dict(id='ha', enabled=False))
        with self.assertRaises(ValueError):
            module.make_config(self.o)


if __name__ == '__main__':
    unittest.main()
