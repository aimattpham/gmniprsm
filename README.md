# GMNI PRSM Design/Developer Mastery Accelerator

Cross-platform desktop AI career accelerator (macOS & Windows) engineered to take self-taught designers and developers to portfolio-ready, hireable output across two structured tracks:

1. **Motion & Paid-Ad Designer** (6 phases, ground-up lessons, Figma-to-After-Effects pipelines, Rive/Lottie state machines, 6 flagship portfolio deliverables, strict 0-100 rubric grading)
2. **Creative Developer** (6 phases, modern CSS/TypeScript/React, GSAP ScrollTrigger, Framer Motion springs, Three.js/GLSL shaders, Lighthouse 90+ & accessibility, 5 flagship portfolio deliverables)

## Core Architecture

- **Single-Process Hybrid App (`backend/app/main.py`):** FastAPI serves both the REST/streaming AI APIs (`/api/*`) and the compiled React + TypeScript frontend (`frontend/dist`) mounted on `/`, wrapped in an Electron desktop shell (`desktop/main.js`).
- **Multimodal Vision Portfolio Grader (`backend/app/ai_engine.py`):** Evaluates uploaded portfolio screenshots and project proofs against strict Pydantic v2 rubric schemas (`GradeReport`), tracking v1 -> v2 -> v3 score progression in SQLite (`backend/app/database.py`).
- **Live Voice Interviewer & Offline CPU Neural TTS (`backend/app/interview_engine.py`, `backend/app/ai_arsenal_engine.py`):** Pairs Whisper speech-to-text transcription and multi-turn interview grading with streaming neural TTS (`/api/ai/tts/stream`) and offline CPU-only Kyutai Pocket TTS voice cloning via `.safetensors` weights.
- **30 Structured-JSON AI Copilot Tools (`backend/app/ai_arsenal_engine.py`):** Purpose-built creative and engineering copilots (hook/storyboard generators, easing/physics translators, ATS resume scanner, timed take-home test simulator, 1-click HTML case study exporter).
- **Cross-Platform Packaging (`desktop/`):** Signed macOS `.app` bundle (`desktop/package-mac.sh`) and zero-prerequisite 1-click Windows installer (`desktop/package-windows.sh`) with OS-aware sequential progression gating.

## Local Setup

### 1. Backend (FastAPI)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env   # Add your GEMINI_API_KEY / OPENAI_API_KEY
python3 server_standalone.py
```

### 2. Frontend (React + TypeScript + Vite)
```bash
cd frontend
npm install
npm run build
```

### 3. Desktop Packaging
- **macOS:** `cd desktop && bash package-mac.sh`
- **Windows Installer Zip:** `cd desktop && bash package-windows.sh`

## Architecture & Quality

The FastAPI backend exposes the coaching, portfolio grading and interview engines to the React UI. SQLite stores local progress. The quality pipeline exercises the API and engines offline and builds the frontend on each push and pull request.

### Backend checks

From the repository root, create a lightweight environment for the offline checks.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements-test.txt
python -m pytest -q backend
python -m pytest -q evals
python3 evals/run.py --offline --ci-gate
```

The test environment omits optional neural audio models. The evaluation runs the actual built-in coaching and grading fallbacks with provider calls disabled. It checks response structure, rubric totals, score bounds and case-specific expectations across 25 scenarios. CI requires a 95% case pass rate. The [offline report](docs/eval-report.md) records the measured results.

To regenerate the report, run `python3 evals/run.py --offline --ci-gate --report docs/eval-report.md`.

For an explicitly requested provider evaluation, run `python3 evals/run.py --live --ci-gate` with your provider configuration. This can make external requests and incur charges. Live results depend on the configured provider and the case-specific checks. The offline score does not measure live model quality.

### Operations and CI

- `/healthz` provides liveness, `/readyz` reports readiness, and `/metrics` exposes Prometheus-format application metrics.
- Structured JSON request logs and per-IP limits support operation of AI generation and interview routes.
- GitHub Actions runs backend tests, evaluator tests, the offline evaluation gate, the frontend production build and the lesson video briefing tests.

### Frontend checks

```bash
cd frontend
npm ci
npm run build
node --test tests/lessonVideoBriefings.test.mjs
```
## Production AI Engineering & Architecture

- **AI Execution Harness (`backend/app/ai_harness.py`, `prompts/registry.yaml`)**: Versioned prompt registry with SHA-256 fingerprints and XML injection boundaries, LRU cosine semantic cache, per-actor USD token budget guardrails, and bounded retry/timeout/tool-call execution (`backend/tests/test_ai_harness.py`).
- **Search & Golden Evaluation Gates (`evals/run.py`, `evals/retrieval_eval.py`, `.github/workflows/ci.yml`)**: Automated offline golden evals and BM25 retrieval regression gate (`Recall@5`, `MRR`, `NDCG@5`) enforced in CI.
- **Infrastructure & GPU Serving (`infra/terraform/`, `k8s/`, `infra/vllm/`)**: AWS ECS Fargate Terraform IaC, Kubernetes Deployment/Service/HPA manifests, and vLLM OpenAI-compatible GPU serving with prefix caching.
- **Database, E2E & Architecture (`backend/alembic/`, `e2e/`, `docs/ADR.md`)**: Alembic database migrations, Playwright smoke tests, and Architecture Decision Records.
