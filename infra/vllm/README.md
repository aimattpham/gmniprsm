# Production vLLM GPU Serving (GMNI PRSM)

Self-host open-weight models behind an OpenAI-compatible `/v1/chat/completions` endpoint with automatic prefix caching (`--enable-prefix-caching`) for low-latency, predictable-cost inference.

```bash
docker compose -f infra/vllm/docker-compose.vllm.yml up -d
export OPENAI_BASE_URL="http://localhost:8001/v1"
export OPENAI_API_KEY="local-vllm-key"
```
