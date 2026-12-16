import hashlib
import hmac
import os
import secrets
import time
import jwt


SECRET = os.environ['JWT_SECRET']
if len(SECRET) < 32 or SECRET.startswith('replace-'):
    raise RuntimeError('JWT_SECRET must contain at least 32 random characters')
TTL = 60 * 60 * 24 * 7

class InvalidSession(ValueError):
    pass


def digest(password, salt=None):
    salt = salt or secrets.token_hex(16)
    value = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2 ** 15, r=8, p=1, maxmem=64 * 1024 * 1024).hex()
    return f'{salt}:{value}'


def matches(password, stored):
    return hmac.compare_digest(stored, digest(password, stored.split(':')[0]))


def issue(user_id, sid, exp):
    return jwt.encode({'sub': str(user_id), 'jti': sid, 'exp': exp, 'iat': int(time.time()), 'aud': 'energy-api'}, SECRET, algorithm='HS256')


def decode(token):
    try:
        return jwt.decode(token, SECRET, algorithms=['HS256'], audience='energy-api', options={'require': ['sub', 'jti', 'exp']})
    except jwt.InvalidTokenError as exc:
        raise InvalidSession('Oturum geçersiz veya süresi doldu.') from exc
