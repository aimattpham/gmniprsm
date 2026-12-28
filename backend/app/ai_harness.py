"""Production AI Engineering Harness: Versioned Prompt Registry, Semantic Cache,
Token/Cost Budget Guardrail, and Bounded Agent Execution Harness.
"""
from __future__ import annotations

import asyncio
import hashlib
import math
import re
import time
from collections import OrderedDict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Awaitable, Callable, Dict, List, Optional, Tuple


# ---------------------------------------------------------------------------
# 1. Versioned Prompt Engineering Registry
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class PromptTemplate:
    name: str
    version: str
    system: str
    user_template: str
    sha256: str

    def render(self, **kwargs: Any) -> Tuple[str, str]:
        """Render system + user messages with injection-boundary framing."""
        safe_kwargs = {
            k: str(v).replace("</user_input>", "[/user_input]")
            for k, v in kwargs.items()
        }
        user_msg = self.user_template.format(**safe_kwargs)
        return self.system, f"<user_input>\n{user_msg}\n</user_input>"


class PromptRegistry:
    """Loads versioned prompt templates with deterministic SHA-256 fingerprints."""

    def __init__(self) -> None:
        self._templates: Dict[str, PromptTemplate] = {}

    def register(self, name: str, version: str, system: str, user_template: str) -> PromptTemplate:
        digest = hashlib.sha256(f"{name}:{version}:{system}:{user_template}".encode("utf-8")).hexdigest()[:16]
        tpl = PromptTemplate(
            name=name,
            version=version,
            system=system.strip(),
            user_template=user_template.strip(),
            sha256=digest,
        )
        self._templates[f"{name}@{version}"] = tpl
        self._templates[name] = tpl  # latest pointer
        return tpl

    def load_yaml_file(self, path: Path) -> int:
        """Minimal dependency-free parser for prompts/registry.yaml."""
        if not path.exists():
            return 0
        count = 0
        cur: Dict[str, str] = {}
        for raw in path.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or line == "prompts:":
                continue
            if line.startswith("- name:"):
                if cur.get("name"):
                    self.register(cur["name"], cur.get("version", "1.0.0"), cur.get("system", ""), cur.get("user_template", "{input}"))
                    count += 1
                cur = {"name": line.split(":", 1)[1].strip().strip('"\'')}
            elif ":" in line:
                k, v = line.split(":", 1)
                cur[k.strip()] = v.strip().strip('"\'').replace("\\n", "\n")
        if cur.get("name"):
            self.register(cur["name"], cur.get("version", "1.0.0"), cur.get("system", ""), cur.get("user_template", "{input}"))
            count += 1
        return count

    def get(self, name: str, version: Optional[str] = None) -> PromptTemplate:
        key = f"{name}@{version}" if version else name
        if key not in self._templates:
            raise KeyError(f"Prompt template not found: {key}")
        return self._templates[key]


# ---------------------------------------------------------------------------
# 2. Semantic Cache (Cosine Similarity over Deterministic Bag-of-Char-Ngram / Vector)
# ---------------------------------------------------------------------------
def _embed_text(text: str, dims: int = 128) -> List[float]:
    """Lightweight deterministic vectorization (swap with OpenAI/BGE embeddings in prod)."""
    vec = [0.0] * dims
    tokens = re.findall(r"[a-z0-9]+", text.lower())
    if not tokens:
        return vec
    for tok in tokens:
        h = int(hashlib.blake2b(tok.encode("utf-8"), digest_size=8).hexdigest(), 16)
        vec[h % dims] += 1.0
        if len(tok) >= 3:
            for i in range(len(tok) - 2):
                tri = tok[i : i + 3]
                h3 = int(hashlib.blake2b(tri.encode("utf-8"), digest_size=8).hexdigest(), 16)
                vec[h3 % dims] += 0.35
    norm = math.sqrt(sum(x * x for x in vec)) or 1.0
    return [x / norm for x in vec]


def _cosine(a: List[float], b: List[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


class SemanticCache:
    """LRU Semantic Cache with cosine-similarity threshold and hit-rate metrics."""

    def __init__(self, similarity_threshold: float = 0.90, max_entries: int = 512, ttl_sec: float = 3600.0) -> None:
        self.similarity_threshold = similarity_threshold
        self.max_entries = max_entries
        self.ttl_sec = ttl_sec
        self._store: OrderedDict[str, Tuple[List[float], Any, float]] = OrderedDict()
        self.hits = 0
        self.misses = 0
        self.estimated_usd_saved = 0.0

    def get(self, query: str, avg_call_cost_usd: float = 0.004) -> Optional[Any]:
        now = time.time()
        q_vec = _embed_text(query)
        best_key: Optional[str] = None
        best_sim = 0.0
        expired: List[str] = []
        for key, (vec, _val, ts) in self._store.items():
            if now - ts > self.ttl_sec:
                expired.append(key)
                continue
            sim = _cosine(q_vec, vec)
            if sim >= self.similarity_threshold and sim > best_sim:
                best_sim = sim
                best_key = key
        for k in expired:
            self._store.pop(k, None)
        if best_key is not None:
            self._store.move_to_end(best_key)
            self.hits += 1
            self.estimated_usd_saved += avg_call_cost_usd
            return self._store[best_key][1]
        self.misses += 1
        return None

    def set(self, query: str, value: Any) -> None:
        key = hashlib.sha256(query.strip().lower().encode("utf-8")).hexdigest()[:24]
        self._store[key] = (_embed_text(query), value, time.time())
        self._store.move_to_end(key)
        while len(self._store) > self.max_entries:
            self._store.popitem(last=False)

    def stats(self) -> Dict[str, Any]:
        total = self.hits + self.misses
        return {
            "entries": len(self._store),
            "hits": self.hits,
            "misses": self.misses,
            "hit_rate": round(self.hits / total, 4) if total else 0.0,
            "estimated_usd_saved": round(self.estimated_usd_saved, 6),
        }


# ---------------------------------------------------------------------------
# 3. Token & Dollar Cost Budget Guardrail
# ---------------------------------------------------------------------------
MODEL_COST_PER_1M_TOKENS: Dict[str, Tuple[float, float]] = {
    "gpt-4o-mini": (0.15, 0.60),
    "gpt-4o": (2.50, 10.00),
    "claude-3-5-sonnet": (3.00, 15.00),
    "vllm-local": (0.05, 0.05),
    "mlx-local": (0.0, 0.0),
    "ollama-local": (0.0, 0.0),
}


class BudgetExceededError(RuntimeError):
    pass


class TokenBudgetGuardrail:
    """Enforces per-user/session USD spend caps and records token unit economics."""

    def __init__(self, max_usd_per_actor: float = 1.00) -> None:
        self.max_usd_per_actor = max_usd_per_actor
        self._spend: Dict[str, float] = {}
        self._tokens: Dict[str, int] = {}

    def estimate_cost(self, model: str, input_tokens: int, output_tokens: int) -> float:
        in_rate, out_rate = MODEL_COST_PER_1M_TOKENS.get(model, (0.50, 1.50))
        return (input_tokens * in_rate + output_tokens * out_rate) / 1_000_000.0

    def check_and_record(self, actor_id: str, model: str, input_tokens: int, output_tokens: int) -> float:
        cost = self.estimate_cost(model, input_tokens, output_tokens)
        projected = self._spend.get(actor_id, 0.0) + cost
        if projected > self.max_usd_per_actor:
            raise BudgetExceededError(
                f"Actor {actor_id} exceeded USD budget ({projected:.4f} > {self.max_usd_per_actor:.4f})"
            )
        self._spend[actor_id] = projected
        self._tokens[actor_id] = self._tokens.get(actor_id, 0) + input_tokens + output_tokens
        return cost

    def summary(self, actor_id: str) -> Dict[str, Any]:
        return {
            "actor_id": actor_id,
            "usd_spent": round(self._spend.get(actor_id, 0.0), 6),
            "usd_remaining": round(max(0.0, self.max_usd_per_actor - self._spend.get(actor_id, 0.0)), 6),
            "total_tokens": self._tokens.get(actor_id, 0),
        }


# ---------------------------------------------------------------------------
# 4. Bounded Agent Execution Harness (Retries + Timeouts + Tool-Call Budget)
# ---------------------------------------------------------------------------
@dataclass
class HarnessTrace:
    prompt_name: str
    prompt_sha256: str
    attempts: int = 0
    tool_calls_used: int = 0
    cache_hit: bool = False
    latency_ms: float = 0.0
    cost_usd: float = 0.0
    error: Optional[str] = None
    events: List[str] = field(default_factory=list)


class AgentExecutionHarness:
    """Wraps LLM / tool invocations with retries, timeouts, tool-call budgets, semantic cache, and cost caps."""

    def __init__(
        self,
        *,
        max_retries: int = 2,
        step_timeout_sec: float = 15.0,
        max_tool_calls: int = 6,
        cache: Optional[SemanticCache] = None,
        budget: Optional[TokenBudgetGuardrail] = None,
    ) -> None:
        self.max_retries = max_retries
        self.step_timeout_sec = step_timeout_sec
        self.max_tool_calls = max_tool_calls
        self.cache = cache or SemanticCache()
        self.budget = budget or TokenBudgetGuardrail()

    async def run_step(
        self,
        *,
        actor_id: str,
        model: str,
        cache_key: str,
        prompt_name: str,
        prompt_sha256: str,
        fn: Callable[[], Awaitable[Tuple[Any, int, int]]],
        use_cache: bool = True,
    ) -> Tuple[Any, HarnessTrace]:
        t0 = time.perf_counter()
        trace = HarnessTrace(prompt_name=prompt_name, prompt_sha256=prompt_sha256)

        if use_cache:
            cached = self.cache.get(cache_key)
            if cached is not None:
                trace.cache_hit = True
                trace.latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
                trace.events.append("semantic_cache_hit")
                return cached, trace

        last_exc: Optional[Exception] = None
        for attempt in range(1, self.max_retries + 2):
            trace.attempts = attempt
            if trace.tool_calls_used >= self.max_tool_calls:
                raise RuntimeError(f"Tool-call budget exceeded ({self.max_tool_calls})")
            try:
                trace.tool_calls_used += 1
                result, in_tok, out_tok = await asyncio.wait_for(fn(), timeout=self.step_timeout_sec)
                trace.cost_usd = self.budget.check_and_record(actor_id, model, in_tok, out_tok)
                if use_cache:
                    self.cache.set(cache_key, result)
                trace.latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
                trace.events.append(f"ok_attempt_{attempt}")
                return result, trace
            except BudgetExceededError:
                raise
            except Exception as exc:
                last_exc = exc
                trace.events.append(f"retry_{attempt}:{type(exc).__name__}")
                if attempt <= self.max_retries:
                    await asyncio.sleep(0.02 * (2 ** (attempt - 1)))

        trace.error = str(last_exc)
        trace.latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        raise RuntimeError(f"Harness exhausted {trace.attempts} attempts: {last_exc}") from last_exc
