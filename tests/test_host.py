import copy
import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).parents[1]/'ado_smart_connect'))
import server

class HostTests(unittest.TestCase):
    def test_migration_is_narrow_and_preserves_ports(self):
        old={'token':'private-test','services':[{'local_host':'homeassistant','local_port':80},
             {'local_host':'192.0.2.1','local_port':8099}]}
        new=server.migrate_host_options(old)
        self.assertEqual(new['services'][0]['local_host'],'127.0.0.1')
        self.assertEqual(new['services'][0]['local_port'],80)
        self.assertEqual(new['services'][1],old['services'][1])
        self.assertEqual(old['services'][0]['local_host'],'homeassistant')
        self.assertEqual(new['token'],old['token'])
        self.assertEqual(server.migrate_host_options(new),new)

    def test_dynamic_ingress_port_and_token(self):
        class Response(io.BytesIO):
            def __enter__(self): return self
            def __exit__(self,*args): self.close()
        with patch.dict(server.os.environ,{'SUPERVISOR_TOKEN':'test-only'}):
            with patch.object(server,'build_opener') as opener:
                opener.return_value.open.return_value=Response(json.dumps(
                    {'result':'ok','data':{'ingress_port':63001}}).encode())
                self.assertEqual(server.ingress_port(),63001)
                req=opener.return_value.open.call_args.args[0]
                self.assertEqual(req.get_header('Authorization'),'Bearer test-only')

    def test_invalid_ingress_allocation_fails_closed(self):
        with patch.dict(server.os.environ,{'SUPERVISOR_TOKEN':'test-only'}):
            with patch.object(server,'build_opener') as opener:
                opener.return_value.open.return_value.__enter__.return_value=io.BytesIO(
                    b'{"result":"ok","data":{"ingress_port":80}}')
                with self.assertRaises(RuntimeError):server.ingress_port()

    def test_new_port_avoids_occupied_loopback_port(self):
        import socket
        with socket.socket() as occupied:
            occupied.bind(('127.0.0.1',0));occupied.listen()
            self.assertNotEqual(server.free_loopback_port(),occupied.getsockname()[1])
