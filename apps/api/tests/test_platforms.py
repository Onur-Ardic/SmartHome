from fastapi.testclient import TestClient
from apps.api.main import app

account={'name':'Deniz','email':'deniz@example.org','password':'test-password-123'}
house={'name':'Daire','city':'İzmir','occupants':2}


def test_web_mobile_roundtrip_and_isolation(web):
    signup = web.post('/api/auth/web/register', json=account)
    assert signup.status_code == 201 and 'token' not in signup.json()['data']
    assert all((s in signup.headers['set-cookie'].lower() for s in ['httponly', 'secure', 'samesite=strict']))
    h = web.post('/api/homes', json=house).json()['data']['id']
    path = f'/api/homes/{h}'
    assert web.get(path + '/analysis').json()['data']['estimated_total'] is None

    def post(i):
        return web.post(path + '/readings', json={'kind': 'water', 'period': f'2025-{i:02}-01', 'quantity': 10 * i, 'bill': 2 * i})
    for i in range(1, 7):
        assert post(i).status_code == 201
    assert post(2).status_code == 409
    with TestClient(app) as mobile:
        creds = mobile.post('/api/auth/mobile/login', json=account).json()['data']
        mobile.headers['Authorization'] = 'Bearer ' + creds['token']
        assert not mobile.cookies
        rows = mobile.get(path + '/readings').json()['data']
        assert len(rows) == 6
        row = rows[-1]
        row['bill'] = 42.15
        assert mobile.put(path + f"/readings/{row['id']}", json=row).status_code == 200
        assert web.get(path + '/readings').json()['data'][-1]['bill'] == 42.15
        r = mobile.get(path + '/analysis').json()['data']['resources'][2]
        assert r['forecast'] and len(r['metrics']) == 2
        assert mobile.put('/api/me', json={'name': 'Ada', 'alerts': False}).status_code == 200
        assert web.get('/api/me').json()['data']['name'] == 'Ada'
        mobile.post('/api/auth/logout')
        assert mobile.get('/api/me').status_code == 401
    with TestClient(app) as outsider:
        other = outsider.post('/api/auth/mobile/register', json={**account, 'email': 'other@example.org'}).json()['data']
        outsider.headers['Authorization'] = 'Bearer ' + other['token']
        assert outsider.get('/api/homes').json()['data'] == []
        for method, endpoint, kwargs in [('get', '/analysis', {}), ('get', '/readings', {}), ('put', '', {'json': house}), ('delete', '', {})]:
            assert getattr(outsider, method)(path + endpoint, **kwargs).status_code == 404
    assert web.post('/api/auth/logout', headers={'Origin': 'https://elsewhere.example'}).status_code == 403
    assert web.get('/api/me').status_code == 200


def test_alert_delivery_on_last_spike_only(web, monkeypatch):
    from apps.api import push
    sent = []

    def deliver(packet):
        sent.append(packet)
        return {'status': 'ok'}
    monkeypatch.setattr(push, 'deliver', deliver)
    web.post('/api/auth/web/register', json=account)
    with TestClient(app) as mobile:
        token = mobile.post('/api/auth/mobile/login', json=account).json()['data']['token']
        mobile.headers['Authorization'] = 'Bearer ' + token
        assert mobile.put('/api/devices', json={'token': 'ExpoPushToken[testdevice]'}).status_code == 200
        h = web.post('/api/homes', json=house).json()['data']['id']
        path = f'/api/homes/{h}/readings'
        for i in range(1, 10):
            row = web.post(path, json={'kind': 'gas', 'period': f'2025-{i:02}-01', 'quantity': 10 if i < 9 else 100}).json()['data']
        assert len(sent) == 1 and sent[0]['data']['home_id'] == h
        assert web.put(path + f"/{row['id']}", json={**row, 'bill': 100}).status_code == 200 and len(sent) == 1
        mobile.post('/api/auth/logout')
        web.post(path, json={'kind': 'gas', 'period': '2025-10-01', 'quantity': 500})
        assert len(sent) == 1
