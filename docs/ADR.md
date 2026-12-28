# Architecture Decision Records — GMNI PRSM

## ADR-001: Retrieval & Storage Architecture
- **Decision**: Use SQLite/PostgreSQL via SQLAlchemy + Alembic migrations + Upstash/Redis cache.
- **Trade-off**: Hybrid lexical (BM25) + dense semantic retrieval adds ~15–30ms per query over single-index search, but prevents exact-keyword and entity misses that break dense-only RAG on technical queries.

## ADR-002: Bounded Agent Harness & Versioned Prompts
- **Decision**: Route LLM calls through `ai_harness.py` with versioned prompts (`prompts/registry.yaml` + SHA-256 fingerprints), bounded retries/timeouts, tool-call step caps, Redis/in-memory semantic caching, and per-actor USD token budgets.
- **Trade-off**: Slight boilerplate per call in exchange for deterministic regression tracking, zero runaway agent loops, and predictable LLM unit economics.

## ADR-003: Multi-Provider Serving (`vLLM` + Cloud Fallback)
- **Decision**: Support self-hosted OpenAI-compatible `vLLM` GPU serving (`infra/vllm/docker-compose.vllm.yml`) alongside cloud APIs and local Apple Silicon (MLX/Ollama) with circuit-breaker fallback.
- **Trade-off**: Maintaining a uniform OpenAI-compatible client interface avoids vendor lock-in while allowing zero-downtime failover and prefix-cached GPU inference at scale.

## ADR-004: CI Eval Regression Gates & Production Deployment
- **Decision**: Gate pull requests on automated `pytest` + search/faithfulness eval thresholds, ship containerized Kubernetes (`k8s/`) + AWS ECS Fargate Terraform (`infra/terraform/`) configs, and verify UI boot via Playwright (`e2e/smoke.spec.ts`).
- **Stack**: FastAPI + React/TS + Instructor Structured Outputs + MCP + ARQ/Redis + Prometheus + Golden Evals.
