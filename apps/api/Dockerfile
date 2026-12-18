FROM python:3.12-slim AS base
WORKDIR /srv
COPY apps/api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY apps/__init__.py apps/__init__.py
COPY apps/api apps/api
COPY ml ml
RUN useradd --create-home --uid 10001 app

FROM base AS test
RUN pip install --no-cache-dir -r apps/api/requirements-test.txt
USER app
CMD ["python", "-m", "pytest", "-q", "apps/api/tests", "ml", "apps/api/test_storage.py", "apps/api/test_reports.py", "apps/api/test_security.py"]

FROM base AS runtime
USER app
CMD ["uvicorn", "apps.api.main:app", "--host", "0.0.0.0", "--port", "8000"]
