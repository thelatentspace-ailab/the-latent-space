"""Basic LLM example for TraceMind."""

from __future__ import annotations

import json
import time
from typing import Any

from tracemind_sdk import TraceMindClient


def create_sample_trace() -> dict[str, Any]:
    """Create a sample AI execution trace for demonstration."""
    now = time.time()
    return {
        "trace_id": "trace_basic_llm_001",
        "service_name": "my-app",
        "environment": "development",
        "release": "v1.0.0",
        "spans": [
            {
                "span_id": "span_root_001",
                "trace_id": "trace_basic_llm_001",
                "parent_span_id": None,
                "name": "handle_user_request",
                "kind": "SERVER",
                "start_time": int((now - 0.5) * 1000),
                "end_time": int(now * 1000),
                "status": "OK",
                "attributes": {
                    "http.method": "POST",
                    "http.route": "/chat",
                    "user.id": "user_123",
                },
            },
            {
                "span_id": "span_llm_001",
                "trace_id": "trace_basic_llm_001",
                "parent_span_id": "span_root_001",
                "name": "chat_completion",
                "kind": "LLM",
                "start_time": int((now - 0.4) * 1000),
                "end_time": int((now - 0.2) * 1000),
                "status": "OK",
                "attributes": {
                    "model": "gpt-4",
                    "model.provider": "openai",
                    "llm.prompt_tokens": 150,
                    "llm.completion_tokens": 80,
                    "llm.total_tokens": 230,
                    "llm.temperature": 0.7,
                },
            },
            {
                "span_id": "span_tool_001",
                "trace_id": "trace_basic_llm_001",
                "parent_span_id": "span_root_001",
                "name": "web_search",
                "kind": "TOOL",
                "start_time": int((now - 0.3) * 1000),
                "end_time": int((now - 0.1) * 1000),
                "status": "OK",
                "attributes": {
                    "tool_name": "web_search",
                    "tool.query": "TraceMind AI forensics",
                    "tool.result_count": 5,
                },
            },
        ],
    }


def main() -> None:
    """Run the basic LLM example."""
    client = TraceMindClient()

    trace = create_sample_trace()
    result = client.submit_trace(trace)
    print(f"Ingested trace: {result['trace_id']} ({result['span_count']} spans)")

    # Retrieve and run diagnostics
    detail = client.get_trace_detail(result["trace_id"])
    print(f"Findings: {detail['finding_count']}")
    for f in detail["findings"]:
        print(f"  - {f['title']} ({f['severity']})")

    # Get analytics
    overview = client.get_analytics_overview()
    print(f"\nAnalytics: {overview['total_traces']} traces, {overview['failure_rate']}% failure rate")

    client.close()


if __name__ == "__main__":
    main()
