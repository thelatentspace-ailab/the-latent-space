"""RAG pipeline example for TraceMind."""

from __future__ import annotations

import time
from typing import Any

from tracemind_sdk import TraceMindClient


def create_rag_trace() -> dict[str, Any]:
    """Create a RAG pipeline trace with retrieval and generation."""
    now = time.time()
    return {
        "trace_id": "trace_rag_001",
        "service_name": "rag-app",
        "environment": "production",
        "release": "v2.1.0",
        "spans": [
            {
                "span_id": "rag_root",
                "trace_id": "trace_rag_001",
                "parent_span_id": None,
                "name": "rag_query",
                "kind": "CHAIN",
                "start_time": int((now - 1.0) * 1000),
                "end_time": int(now * 1000),
                "status": "OK",
                "attributes": {"query": "How does TraceMind work?"},
            },
            {
                "span_id": "rag_retrieve",
                "trace_id": "trace_rag_001",
                "parent_span_id": "rag_root",
                "name": "vector_search",
                "kind": "RETRIEVAL",
                "start_time": int((now - 0.8) * 1000),
                "end_time": int((now - 0.5) * 1000),
                "status": "OK",
                "attributes": {
                    "retrieval_count": 3,
                    "query": "How does TraceMind work?",
                    "vector_store": "chroma",
                },
            },
            {
                "span_id": "rag_embed",
                "trace_id": "trace_rag_001",
                "parent_span_id": "rag_root",
                "name": "embed_query",
                "kind": "EMBEDDING",
                "start_time": int((now - 0.9) * 1000),
                "end_time": int((now - 0.7) * 1000),
                "status": "OK",
                "attributes": {
                    "model": "text-embedding-3-small",
                    "dimensions": 1536,
                },
            },
            {
                "span_id": "rag_llm",
                "trace_id": "trace_rag_001",
                "parent_span_id": "rag_root",
                "name": "synthesize_answer",
                "kind": "LLM",
                "start_time": int((now - 0.4) * 1000),
                "end_time": int((now - 0.1) * 1000),
                "status": "OK",
                "attributes": {
                    "model": "gpt-4",
                    "llm.prompt_tokens": 400,
                    "llm.completion_tokens": 120,
                },
            },
        ],
    }


def main() -> None:
    """Run the RAG pipeline example."""
    client = TraceMindClient()

    trace = create_rag_trace()
    result = client.submit_trace(trace)
    print(f"Ingested RAG trace: {result['trace_id']}")

    detail = client.get_trace_detail(result["trace_id"])
    print(f"Spans: {len(detail['spans'])}, Findings: {detail['finding_count']}")

    client.close()


if __name__ == "__main__":
    main()
