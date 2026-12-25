# Multi-stage Dockerfile for GMNI PRSM ($0 24/7 Cloud Hosting)
# Primary target: Hugging Face Spaces (Docker SDK, 2 vCPU / 16 GB RAM free, UID 1000, port 7860)
# Compatible with: Render Free Web Service (set PORT=10000 & GMNI_DISABLE_LOCAL_POCKET_TTS=1)

# --- Stage 1: Build React/Vite frontend ---
FROM node:20-slim AS frontend-builder
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# --- Stage 2: FastAPI + CPU-only TTS backend ---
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

# Hugging Face Spaces requires non-root UID 1000
RUN useradd -m -u 1000 user
WORKDIR /app

# Install Python dependencies with CPU-only PyTorch wheels (zero CUDA bloat)
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r /app/backend/requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu

# Copy backend code and built frontend (bundled_tts dir created empty for cloud/Render builds)
COPY backend/app /app/backend/app
COPY backend/server_standalone.py /app/backend/server_standalone.py
RUN mkdir -p /app/backend/bundled_tts
COPY --from=frontend-builder /build/frontend/dist /app/frontend/dist

RUN mkdir -p /app/data /app/cache/tts /app/cache/huggingface /app/uploads \
    && chown -R user:user /app

USER user
WORKDIR /app/backend
EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
