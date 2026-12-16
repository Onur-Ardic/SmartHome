"""Expo gateway delivery after a committed reading; a delivery failure cannot undo it."""
import logging
import os
import json
import time
from urllib.request import Request, urlopen
from urllib.error import URLError
from sqlalchemy import select, update
from .storage import Home, Login, Reading, Session, User
from ml.energy import high_usage_alert

log=logging.getLogger(__name__)


def check_reading(home_id, reading_id):
    with Session() as db:
        h = db.get(Home, home_id)
        if not h or not db.get(User, h.user_id).alerts:
            return
        devices = list(db.scalars(select(Login.device).where(Login.user_id == h.user_id, Login.device.is_not(None), Login.expires > int(time.time()))))
        if not devices:
            return
        r = db.get(Reading, reading_id)
        if not r or r.home_id != home_id:
            return
        history = list(db.scalars(select(Reading).where(Reading.home_id == h.id, Reading.kind == r.kind).order_by(Reading.period)))
        if history[-1].id != r.id:
            return
        alert = high_usage_alert([float(v.quantity) for v in history])
        if not alert:
            return
        for token in devices:
            packet = {'to': token, 'title': 'Kritik tüketim uyarısı', 'body': alert, 'channelId': 'critical', 'sound': 'default', 'data': {'home_id': home_id, 'reading_id': reading_id}}
            try:
                ticket = deliver(packet)
                if ticket.get('details', {}).get('error') == 'DeviceNotRegistered':
                    db.execute(update(Login).where(Login.device == token).values(device=None))
                    db.commit()
                elif ticket.get('status') != 'ok':
                    log.warning('Expo rejected a critical notification')
            except (OSError, URLError, ValueError):
                log.warning('Expo gateway unavailable for critical notification')


def deliver(packet):
    headers = {'Content-Type': 'application/json', 'Accept': 'application/json'}
    if os.getenv('EXPO_ACCESS_TOKEN'):
        headers['Authorization'] = 'Bearer ' + os.environ['EXPO_ACCESS_TOKEN']
    req = Request('https://exp.host/--/api/v2/push/send', data=json.dumps(packet).encode(), headers=headers, method='POST')
    with urlopen(req, timeout=5) as resp:
        ticket = json.load(resp)['data']
        return ticket[0] if isinstance(ticket, list) else ticket
