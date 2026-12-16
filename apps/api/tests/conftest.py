import os
import tempfile
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

# Never clean the application database. Supply only a disposable TEST_DATABASE_URL.
folder=tempfile.TemporaryDirectory()
os.environ['DATABASE_URL']=os.environ.get('TEST_DATABASE_URL',f'sqlite:///{Path(folder.name)/"test.sqlite"}')
os.environ['JWT_SECRET']='unit-test-only-secret-32-characters-long'
os.environ['COOKIE_SECURE']='true'
from apps.api.main import app
from apps.api.storage import Base, engine

@pytest.fixture
def web():
    Base.metadata.drop_all(engine)
    with TestClient(app,base_url='https://testserver') as c: yield c
