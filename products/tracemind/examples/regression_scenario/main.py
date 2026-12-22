"""Regression scenario example for TraceMind comparison."""

from __future__ import annotations

import time
from typing import Any

from tracemind_sdk import TraceMindClient


def create_trace(
    trace_id: str,
    status: str = "OK",
    duration_ms: float = 100.0,
    release: str = "v1.0",
    error_count: int = 0,
) -> dict[str, Any]:
    """Create a single trace."""
    now = time.time()
    spans = [
        {
            "span_id": f"{trace_id}_span1",
            "trace_id": trace_id,
            "parent_span_id": None,
            "name": "process_request",
            "kind": "SERVER",
            "start_time": int((now - duration_ms / 1000) * 1000),
            "end_time": int(now * 1000),
            "status": status,
            "attributes": {},
        }
    ]
    if error_count > 0:
        spans.append({
            "span_id": f"{trace_id}_span2",
            "trace_id": trace_id,
            "parent_span_id": f"{trace_id}_span1",
            "name": "failing_tool",
            "kind": "TOOL",
            "start_time": int((now - duration_ms / 2000) * 1000),
            "end_time": int((now - duration_ms / 4000) * 1000),
            "status": "ERROR",
            "attributes": {"tool_name": "failing_tool", "error": "simulated failure"},
        })
    return {
        "trace_id": trace_id,
        "service_name": "my-app",
        "environment": "production",
        "release": release,
        "spans": spans,
    }


def main() -> None:
    """Run the regression scenario example."""
    client = TraceMindClient()

    # Create v1.0 traces (baseline - healthy)
    for i in range(15):
        trace = create_trace(f"trace_v1_{i}", "OK", 100.0, "v1.0")
        client.submit_trace(trace)

    # Create v2.0 traces (regression - slow and errors)
    for i in range(15):
        trace = create_trace(f"trace_v2_{i}", "ERROR", 500.0, "v2.0", error_count=1)
        client.submit_trace(trace)

    print("Ingested 30 traces (15 v1.0 baseline, 15 v2.0 regression)")

    # Compare releases
    result = client.compare_releases("v1.0", "v2.0")
    print(f"\nComparison: {result['label_a']} vs {result['label_b']}")
    print(f"Overall assessment: {result['overall_assessment']}")
    print(f"Duration change: {result['duration_comparison']['change_percent']}%")
    print(f"Failure rate change: {result['failure_rate_comparison']['change_percent']}%")
    print(f"Significant: {result['duration_comparison']['significance']['is_significant']}")

    client.close()


if __name__ == "__main__":
    main()
