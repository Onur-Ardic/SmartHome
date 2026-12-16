import time
import unittest
from apps.api import security


class SecurityTests(unittest.TestCase):
    def test_passwords_use_independent_salts(self):
        first = security.digest('test-password')
        self.assertNotEqual(first, security.digest('test-password'))
        self.assertTrue(security.matches('test-password', first))
        self.assertFalse(security.matches('other-password', first))

    def test_signed_session_and_expiration(self):
        now = int(time.time())
        self.assertEqual(security.decode(security.issue(7, 'active', now + 60))['sub'], '7')
        with self.assertRaises(security.InvalidSession):
            security.decode(security.issue(7, 'expired', now - 1))
        with self.assertRaises(security.InvalidSession):
            security.decode('invalid-session')
