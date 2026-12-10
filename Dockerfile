FROM node:24-bookworm-slim AS frontend
WORKDIR /frontend
COPY web-scraper/package*.json ./
RUN npm ci
COPY web-scraper/ ./
RUN npm run build

FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend.py public_pages.py ./
COPY --from=frontend /frontend/dist ./web-scraper/dist
ENV PUBLIC_DEPLOYMENT=1
USER 10001
CMD ["sh", "-c", "exec uvicorn backend:app --host 0.0.0.0 --port ${PORT:-10000}"]
