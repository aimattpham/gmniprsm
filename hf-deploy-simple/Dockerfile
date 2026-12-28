# Multi-stage Dockerfile for GMNI PRSM ($0 24/7 Cloud Hosting on Hugging Face Spaces)
FROM node:20-slim AS frontend-builder
WORKDIR /build
COPY app_bundle.tar.gz /tmp/app_bundle.tar.gz
RUN tar -xzf /tmp/app_bundle.tar.gz -C /build frontend && rm -f /tmp/app_bundle.tar.gz
WORKDIR /build/frontend
RUN npm ci && npm run build

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    GMNI_HOSTED_WEB=1 \
    ALX_HOST=0.0.0.0 \
    PORT=7860 \
    GMNI_DATA_DIR=/app/data \
    GMNI_TTS_CACHE_DIR=/app/cache/tts \
    GMNI_UPLOAD_DIR=/app/uploads \
    HF_HOME=/app/cache/huggingface \
    HF_HUB_DISABLE_PROGRESS_BARS=1 \
    TQDM_DISABLE=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 1000 user
WORKDIR /app

COPY app_bundle.tar.gz /tmp/app_bundle.tar.gz
RUN tar -xzf /tmp/app_bundle.tar.gz -C /app backend && rm -f /tmp/app_bundle.tar.gz

RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r /app/backend/requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu

COPY --from=frontend-builder /build/frontend/dist /app/frontend/dist

RUN mkdir -p /app/data /app/cache/tts /app/cache/huggingface /app/uploads \
    && chown -R user:user /app

USER user
WORKDIR /app/backend
EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
