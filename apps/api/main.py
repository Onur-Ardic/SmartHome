import os
import secrets
import time
from datetime import date
from contextlib import asynccontextmanager
from typing import Literal
from fastapi import APIRouter, BackgroundTasks, Depends, FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import select, delete, update
from sqlalchemy.exc import IntegrityError
from starlette.exceptions import HTTPException as StarletteError
from .contracts import Data, UserOut, AuthOut, HomeOut, ReadingOut, AnalysisOut, BillMonth, Comparison
from . import security
from .schemas import Device, Kind, Credentials, Entry, House, Profile, Registration
from .storage import Base, Home, Login, Reading, Session, User, engine


@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    yield

app = FastAPI(title='SmartHome Energy AI', version='1.0', lifespan=lifespan)
api = APIRouter(prefix='/api')
COOKIE = 'energy_session'


def ok(value):
    return {'data': value}


def fail(code, msg):
    return JSONResponse({'error': {'message': msg}}, status_code=code)


@app.exception_handler(StarletteError)
async def http_error(req, exc):
    return fail(exc.status_code, exc.detail)


@app.exception_handler(Exception)
async def internal_error(req, exc):
    return fail(500, 'Sunucu işlemi tamamlayamadı.')


@app.exception_handler(RequestValidationError)
async def validation_error(req, exc):
    field = str(exc.errors()[0]['loc'][-1])
    return fail(422, f'Geçersiz alan: {field}.')


@app.middleware('http')
async def browser_guard(req: Request, call_next):
    origin = req.headers.get('origin')
    if req.method not in ('GET', 'HEAD', 'OPTIONS') and (origin and origin != os.getenv('WEB_ORIGIN', 'http://localhost:3000') or req.headers.get('sec-fetch-site') == 'cross-site'):
        return fail(403, 'İsteğin kaynağına izin verilmiyor.')
    response = await call_next(req)
    response.headers['Cache-Control'] = 'no-store'
    return response


def database():
    with Session() as db:
        yield db


def commit(db, msg):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, msg)


def session(req: Request, db=Depends(database)):
    auth = req.headers.get('authorization', '')
    try:
        claims = security.decode(auth[7:] if auth.startswith('Bearer ') else req.cookies.get(COOKIE, ''))
    except security.InvalidSession as exc:
        raise HTTPException(401, str(exc)) from exc
    login = db.get(Login, claims['jti'])
    if not login or str(login.user_id) != claims['sub']:
        raise HTTPException(401, 'Oturum kapalı.')
    return login


def user(login=Depends(session), db=Depends(database)):
    return db.get(User, login.user_id)


def home(home_id: int, u=Depends(user), db=Depends(database)):
    h = db.scalar(select(Home).where(Home.id == home_id, Home.user_id == u.id))
    if not h:
        raise HTTPException(404, 'Ev bulunamadı.')
    return h


def profile(u):
    return dict(id=u.id, email=u.email, name=u.name, alerts=u.alerts)


def house(h):
    return dict(id=h.id, name=h.name, city=h.city, occupants=h.occupants)


def entry(r):
    return dict(id=r.id, kind=r.kind, period=r.period.isoformat(), quantity=float(r.quantity), bill=float(r.bill) if r.bill is not None else None)


def create_session(db, u, response, channel):
    sid = secrets.token_hex(24)
    exp = int(time.time()) + security.TTL
    db.execute(delete(Login).where(Login.expires <= int(time.time())))
    db.add(Login(id=sid, user_id=u.id, expires=exp))
    db.commit()
    token = security.issue(u.id, sid, exp)
    data = {'user': profile(u)}
    if channel == 'mobile':
        data['token'] = token
    else:
        response.set_cookie(COOKIE, token, max_age=security.TTL, httponly=True, secure=os.getenv('COOKIE_SECURE', 'true').lower() == 'true', samesite='strict', path='/api')
    return ok(data)

Channel=Literal['web','mobile']


@api.post('/auth/{channel}/register', status_code=201, response_model=Data[AuthOut], response_model_exclude_none=True)
def register(channel: Channel, form: Registration, response: Response, db=Depends(database)):
    u = User(name=form.name, email=str(form.email).lower(), password=security.digest(form.password))
    db.add(u)
    commit(db, 'E-posta adresi kullanımda.')
    return create_session(db, u, response, channel)


@api.post('/auth/{channel}/login', response_model=Data[AuthOut], response_model_exclude_none=True)
def login(channel: Channel, form: Credentials, response: Response, db=Depends(database)):
    u = db.scalar(select(User).where(User.email == str(form.email).lower()))
    if not u or not security.matches(form.password, u.password):
        raise HTTPException(401, 'E-posta veya parola hatalı.')
    return create_session(db, u, response, channel)


@api.post('/auth/logout', response_model=Data[None])
def logout(response: Response, s=Depends(session), db=Depends(database)):
    db.delete(s)
    db.commit()
    response.delete_cookie(COOKIE, path='/api')
    return ok(None)


@api.get('/me', response_model=Data[UserOut])
def get_me(u=Depends(user)):
    return ok(profile(u))


@api.put('/me', response_model=Data[UserOut])
def edit_me(form: Profile, u=Depends(user), db=Depends(database)):
    u.name = form.name
    u.alerts = form.alerts
    db.commit()
    return ok(profile(u))


@api.get('/homes', response_model=Data[list[HomeOut]])
def homes(u=Depends(user), db=Depends(database)):
    return ok([house(h) for h in db.scalars(select(Home).where(Home.user_id == u.id).order_by(Home.id))])


@api.post('/homes', status_code=201, response_model=Data[HomeOut])
def add_home(form: House, u=Depends(user), db=Depends(database)):
    h = Home(user_id=u.id, **form.model_dump())
    db.add(h)
    db.commit()
    return ok(house(h))


@api.put('/homes/{home_id}', response_model=Data[HomeOut])
def edit_home(form: House, h=Depends(home), db=Depends(database)):
    for k, v in form.model_dump().items():
        setattr(h, k, v)
    db.commit()
    return ok(house(h))


@api.delete('/homes/{home_id}', response_model=Data[None])
def remove_home(h=Depends(home), db=Depends(database)):
    db.execute(delete(Reading).where(Reading.home_id == h.id))
    db.delete(h)
    db.commit()
    return ok(None)


def history(db, h):
    return [entry(r) for r in db.scalars(select(Reading).where(Reading.home_id == h.id).order_by(Reading.period, Reading.kind))]


@api.get('/homes/{home_id}/readings', response_model=Data[list[ReadingOut]])
def readings(h=Depends(home), db=Depends(database)):
    return ok(history(db, h))


@api.post('/homes/{home_id}/readings', status_code=201, response_model=Data[ReadingOut])
def add_reading(form: Entry, tasks: BackgroundTasks, h=Depends(home), db=Depends(database)):
    from .push import check_reading
    r = Reading(home_id=h.id, **form.model_dump())
    db.add(r)
    commit(db, 'Bu kaynak ve ay için zaten kayıt var.')
    tasks.add_task(check_reading, h.id, r.id)
    return ok(entry(r))


@api.put('/homes/{home_id}/readings/{reading_id}', response_model=Data[ReadingOut])
def edit_reading(reading_id: int, form: Entry, tasks: BackgroundTasks, h=Depends(home), db=Depends(database)):
    from .push import check_reading
    r = db.scalar(select(Reading).where(Reading.id == reading_id, Reading.home_id == h.id))
    if not r:
        raise HTTPException(404, 'Kayıt bulunamadı.')
    changed = (r.quantity, r.period, r.kind) != (form.quantity, form.period, form.kind)
    for k, v in form.model_dump().items():
        setattr(r, k, v)
    commit(db, 'Bu kaynak ve ay için zaten kayıt var.')
    if changed:
        tasks.add_task(check_reading, h.id, r.id)
    return ok(entry(r))


@api.get('/homes/{home_id}/comparison', response_model=Data[Comparison])
def comparison(kind: Kind, before: date, after: date, h=Depends(home), db=Depends(database)):
    from .reports import compare
    if before >= after or before.day != 1 or after.day != 1:
        raise HTTPException(422, 'İki farklı ayı kronolojik sırayla seçin.')
    return ok(compare(history(db, h), kind, before.isoformat(), after.isoformat()))


@api.get('/homes/{home_id}/bills', response_model=Data[list[BillMonth]])
def bills(h=Depends(home), db=Depends(database)):
    from .reports import billing_report
    return ok(billing_report(history(db, h)))


@api.get('/homes/{home_id}/analysis', response_model=Data[AnalysisOut])
def analysis(h=Depends(home), db=Depends(database)):
    from ml.energy import analyze
    return ok(analyze(history(db, h)))


@api.put('/devices', response_model=Data[None])
def device(form: Device, s=Depends(session), db=Depends(database)):
    db.execute(update(Login).where(Login.device == form.token).values(device=None))
    s.device = form.token
    commit(db, 'Cihaz kaydedilemedi.')
    return ok(None)

app.include_router(api)
