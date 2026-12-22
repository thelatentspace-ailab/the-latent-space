"""Tool failure example for TraceMind diagnostics."""

from __future__ import annotations

import time
from typing import Any

from tracemind_sdk import TraceMindClient


def create_tool_failure_trace() -> dict[str, Any]:
    """Create a trace with a tool failure for diagnostic testing."""
    now = time.time()
    return {
        "trace_id": "trace_tool_failure_001",
        "service_name": "agent-app",
        "environment": "production",
        "release": "v1.5.0",
        "spans": [
            {
                "span_id": "agent_root",
                "trace_id": "trace_tool_failure_001",
                "parent_span_id": None,
                "name": "run_agent",
                "kind": "AGENT",
                "start_time": int((now - 2.0) * 1000),
                "end_time": int(now * 1000),
                "status": "ERROR",
                "attributes": {"agent_type": "react"},
            },
            {
                "span_id": "tool_search",
                "trace_id": "trace_tool_failure_001",
                "parent_span_id": "agent_root",
                "name": "web_search",
                "kind": "TOOL",
                "start_time": int((now - 1.5) * 1000),
                "end_time": int((now - 1.0) * 1000),
                "status": "ERROR",
                "attributes": {
                    "tool_name": "web_search",
                    "error": "Connection timeout",
                    "error.type": "timeout",
                },
            },
            {
                "span_id": "tool_retry",
                "trace_id": "trace_tool_failure_001",
                "parent_span_id": "agent_root",
                "name": "web_search",
                "kind": "TOOL",
                "start_time": int((now - 0.8) * 1000),
                "end_time": int((now - 0.5) * 1000),
                "status": "ERROR",
                "attributes": {
                    "tool_name": "web_search",
                    "error": "Connection timeout",
                    "error.type": "timeout",
                    "retry_attempt": 2,
                },
            },
            {
                "span_id": "llm_fallback",
                "trace_id": "trace_tool_failure_001",
                "parent_span_id": "agent_root",
                "name": "generate_fallback",
                "kind": "LLM",
                "start_time": int((now - 0.3) * 1000),
                "end_time": int(now * 1000),
                "status": "OK",
                "attributes": {
                    "model": "gpt-4",
                    "fallback_reason": "tool_failure",
                },
            },
        ],
    }


def main() -> None:
    """Run the tool failure example."""
    client = TraceMindClient()

    trace = create_tool_failure_trace()
    result = client.submit_trace(trace)
    print(f"Ingested tool failure trace: {result['trace_id']}")

    detail = client.get_trace_detail(result["trace_id"])
    print(f"Findings: {detail['finding_count']}")
    for f in detail["findings"]:
        print(f"  - [{f['severity']}] {f['title']}")
        print(f"    {f['description'][:100]}...")

    client.close()


if __name__ == "__main__":
    main()
