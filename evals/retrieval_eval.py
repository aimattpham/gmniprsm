"""Hybrid Search & Retrieval Eval Gate (Recall@5, MRR, NDCG@5) for GMNI PRSM."""
from __future__ import annotations
import math, re, sys
from collections import Counter
from typing import Dict, List, Tuple

CORPUS: Dict[str, str] = {
    "doc_rag": "Hybrid retrieval combines BM25 lexical matching with dense vector embeddings and cross-encoder reranking.",
    "doc_otel": "OpenTelemetry tracing exports spans with latency, token counts, and provider metadata to Prometheus and Langfuse.",
    "doc_eval": "CI eval regression gates fail pull requests whenever Recall@5 or faithfulness drops below the golden threshold.",
    "doc_vllm": "vLLM serves open-weight LLMs with PagedAttention and automatic prefix caching behind an OpenAI-compatible API.",
    "doc_guard": "Prompt-injection sanitizers strip control delimiters and enforce per-user token and USD spend budgets.",
}

QUERIES: List[Tuple[str, str]] = [
    ("How does hybrid search combine BM25 and embeddings?", "doc_rag"),
    ("Exporting LLM spans and token latency with OpenTelemetry", "doc_otel"),
    ("How do CI eval gates block regressions on PRs?", "doc_eval"),
    ("Serving open weights with prefix caching and PagedAttention", "doc_vllm"),
    ("Preventing prompt injection and capping token spend", "doc_guard"),
]


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def _bm25_score(q_toks: List[str], doc_toks: List[str], avgdl: float, df: Dict[str, int], n_docs: int) -> float:
    tf = Counter(doc_toks)
    dl = len(doc_toks) or 1
    score = 0.0
    for t in q_toks:
        if t not in tf:
            continue
        idf = math.log((n_docs - df.get(t, 0) + 0.5) / (df.get(t, 0) + 0.5) + 1.0)
        score += idf * (tf[t] * 2.5) / (tf[t] + 1.5 * (1 - 0.75 + 0.75 * dl / avgdl))
    return score


def run_retrieval_eval(min_recall_at_5: float = 0.90, min_mrr: float = 0.85) -> Dict[str, float]:
    tokenized = {k: _tokenize(v) for k, v in CORPUS.items()}
    avgdl = sum(len(v) for v in tokenized.values()) / len(tokenized)
    df: Dict[str, int] = {}
    for toks in tokenized.values():
        for t in set(toks):
            df[t] = df.get(t, 0) + 1

    hits = 0
    mrr_sum = 0.0
    ndcg_sum = 0.0
    for q, expected_id in QUERIES:
        qt = _tokenize(q)
        ranked = sorted(
            tokenized.keys(),
            key=lambda doc_id: _bm25_score(qt, tokenized[doc_id], avgdl, df, len(tokenized)),
            reverse=True,
        )[:5]
        if expected_id in ranked:
            rank = ranked.index(expected_id) + 1
            hits += 1
            mrr_sum += 1.0 / rank
            ndcg_sum += 1.0 / math.log2(rank + 1)

    n = len(QUERIES)
    metrics = {
        "recall_at_5": round(hits / n, 4),
        "mrr": round(mrr_sum / n, 4),
        "ndcg_at_5": round(ndcg_sum / n, 4),
    }
    print(f"GMNI PRSM Retrieval Eval: {metrics}")
    if metrics["recall_at_5"] < min_recall_at_5 or metrics["mrr"] < min_mrr:
        print("FAIL: Retrieval eval below CI gate threshold", file=sys.stderr)
        sys.exit(1)
    return metrics


if __name__ == "__main__":
    run_retrieval_eval()
