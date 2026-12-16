FROM python:3.12-slim
WORKDIR /srv
COPY apps/api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY apps/__init__.py apps/__init__.py
COPY apps/api apps/api
COPY ml ml
CMD ["uvicorn", "apps.api.main:app", "--host", "0.0.0.0", "--port", "8000"]
