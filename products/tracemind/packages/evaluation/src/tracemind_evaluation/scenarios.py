"""Benchmark scenario definitions with ground-truth labels."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class BenchmarkScenario:
    """A synthetic benchmark scenario with known failure conditions."""

    id: str
    title: str
    description: str
    trace: dict[str, Any]
    expected_findings: list[str]  # detector names expected to fire
    ground_truth: dict[str, Any]  # expected severity, evidence, etc.
    expected_severity: str
    expected_evidence_spans: list[str]


# Scenario 001: Tool execution exception
SCENARIO_001 = BenchmarkScenario(
    id="001",
    title="Tool Execution Exception",
    description="A tool span raises an exception that should be detected.",
    trace={
        "trace_id": "bench_001",
        "service_name": "bench-app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_001_root",
                "trace_id": "bench_001",
                "parent_span_id": None,
                "name": "process",
                "kind": "SERVER",
                "start_time": 1000,
                "end_time": 2000,
                "status": "ERROR",
                "attributes": {},
            },
            {
                "span_id": "bench_001_tool",
                "trace_id": "bench_001",
                "parent_span_id": "bench_001_root",
                "name": "external_api",
                "kind": "TOOL",
                "start_time": 1200,
                "end_time": 1800,
                "status": "ERROR",
                "attributes": {
                    "tool_name": "external_api",
                    "error": "Connection refused",
                    "error.type": "connection_error",
                },
            },
        ],
    },
    expected_findings=["tool_error_detector"],
    ground_truth={"tool_name": "external_api"},
    expected_severity="HIGH",
    expected_evidence_spans=["bench_001_tool"],
)

# Scenario 002: Empty retrieval
SCENARIO_002 = BenchmarkScenario(
    id="002",
    title="Empty Retrieval Results",
    description="A retrieval span returns zero results.",
    trace={
        "trace_id": "bench_002",
        "service_name": "rag-app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_002_root",
                "trace_id": "bench_002",
                "parent_span_id": None,
                "name": "query",
                "kind": "CHAIN",
                "start_time": 1000,
                "end_time": 2000,
                "status": "OK",
                "attributes": {},
            },
            {
                "span_id": "bench_002_retrieval",
                "trace_id": "bench_002",
                "parent_span_id": "bench_002_root",
                "name": "vector_search",
                "kind": "RETRIEVAL",
                "start_time": 1200,
                "end_time": 1600,
                "status": "OK",
                "attributes": {"retrieval_count": 0, "query": "nonexistent topic"},
            },
        ],
    },
    expected_findings=["retrieval_empty_detector"],
    ground_truth={"retrieval_count": 0},
    expected_severity="MEDIUM",
    expected_evidence_spans=["bench_002_retrieval"],
)

# Scenario 003: Repeated tool invocation
SCENARIO_003 = BenchmarkScenario(
    id="003",
    title="Repeated Tool Invocation",
    description="A tool is invoked more times than the threshold.",
    trace={
        "trace_id": "bench_003",
        "service_name": "agent-app",
        "environment": "test",
        "spans": [
            {
                "span_id": f"bench_003_tool_{i}",
                "trace_id": "bench_003",
                "parent_span_id": None,
                "name": "cache_lookup",
                "kind": "TOOL",
                "start_time": 1000 + i * 100,
                "end_time": 1100 + i * 100,
                "status": "OK",
                "attributes": {"tool_name": "cache_lookup", "attempt": i + 1},
            }
            for i in range(5)
        ],
    },
    expected_findings=["repeated_tool_detector"],
    ground_truth={"tool_name": "cache_lookup", "invocation_count": 5},
    expected_severity="MEDIUM",
    expected_evidence_spans=[f"bench_003_tool_{i}" for i in range(5)],
)

# Scenario 004: LLM timeout
SCENARIO_004 = BenchmarkScenario(
    id="004",
    title="LLM Timeout",
    description="An LLM span exceeds the slow span threshold.",
    trace={
        "trace_id": "bench_004",
        "service_name": "chat-app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_004_llm",
                "trace_id": "bench_004",
                "parent_span_id": None,
                "name": "generate_response",
                "kind": "LLM",
                "start_time": 1000,
                "end_time": 7000,  # 6 seconds - exceeds 5s threshold
                "status": "OK",
                "attributes": {"model": "gpt-4", "llm.prompt_tokens": 200},
            }
        ],
    },
    expected_findings=["slow_span_detector"],
    ground_truth={"duration_ms": 6000},
    expected_severity="MEDIUM",
    expected_evidence_spans=["bench_004_llm"],
)

# Scenario 005: High token consumption
SCENARIO_005 = BenchmarkScenario(
    id="005",
    title="High Token Consumption",
    description="A trace with unusually high token usage.",
    trace={
        "trace_id": "bench_005",
        "service_name": "chat-app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_005_root",
                "trace_id": "bench_005",
                "parent_span_id": None,
                "name": "process",
                "kind": "SERVER",
                "start_time": 1000,
                "end_time": 2000,
                "status": "OK",
                "attributes": {},
            }
        ],
    },
    expected_findings=[],
    ground_truth={"token_count": 50000},
    expected_severity="INFO",
    expected_evidence_spans=[],
)

# Scenario 006: Latency regression
SCENARIO_006 = BenchmarkScenario(
    id="006",
    title="Latency Regression",
    description="A trace with elevated latency indicating regression.",
    trace={
        "trace_id": "bench_006",
        "service_name": "api-app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_006_span",
                "trace_id": "bench_006",
                "parent_span_id": None,
                "name": "endpoint",
                "kind": "SERVER",
                "start_time": 1000,
                "end_time": 15000,  # 14 seconds - very slow
                "status": "OK",
                "attributes": {},
            }
        ],
    },
    expected_findings=["slow_span_detector"],
    ground_truth={"duration_ms": 14000},
    expected_severity="MEDIUM",
    expected_evidence_spans=["bench_006_span"],
)

# Scenario 007: Missing parent span
SCENARIO_007 = BenchmarkScenario(
    id="007",
    title="Missing Parent Span",
    description="A span references a parent that does not exist.",
    trace={
        "trace_id": "bench_007",
        "service_name": "app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_007_orphan",
                "trace_id": "bench_007",
                "parent_span_id": "nonexistent_parent",
                "name": "orphan_span",
                "kind": "INTERNAL",
                "start_time": 1000,
                "end_time": 1500,
                "status": "OK",
                "attributes": {},
            }
        ],
    },
    expected_findings=[],
    ground_truth={"orphan": True},
    expected_severity="INFO",
    expected_evidence_spans=["bench_007_orphan"],
)

# Scenario 008: Invalid tool arguments
SCENARIO_008 = BenchmarkScenario(
    id="008",
    title="Invalid Tool Arguments",
    description="A tool span with malformed arguments.",
    trace={
        "trace_id": "bench_008",
        "service_name": "app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_008_tool",
                "trace_id": "bench_008",
                "parent_span_id": None,
                "name": "process_data",
                "kind": "TOOL",
                "start_time": 1000,
                "end_time": 1500,
                "status": "ERROR",
                "attributes": {
                    "tool_name": "process_data",
                    "error": "Invalid argument: missing required field",
                    "error.type": "validation_error",
                },
            }
        ],
    },
    expected_findings=["tool_error_detector"],
    ground_truth={"error.type": "validation_error"},
    expected_severity="HIGH",
    expected_evidence_spans=["bench_008_tool"],
)

# Scenario 009: Excessive agent iterations
SCENARIO_009 = BenchmarkScenario(
    id="009",
    title="Excessive Agent Iterations",
    description="An agent with too many reasoning steps.",
    trace={
        "trace_id": "bench_009",
        "service_name": "agent-app",
        "environment": "test",
        "spans": [
            {
                "span_id": f"bench_009_agent_{i}",
                "trace_id": "bench_009",
                "parent_span_id": None,
                "name": "reasoning_step",
                "kind": "TOOL",
                "start_time": 1000 + i * 200,
                "end_time": 1200 + i * 200,
                "status": "OK",
                "attributes": {"iteration": i + 1, "tool_name": "reasoning_step"},
            }
            for i in range(8)
        ],
    },
    expected_findings=["repeated_tool_detector"],
    ground_truth={"iteration_count": 8},
    expected_severity="HIGH",
    expected_evidence_spans=[f"bench_009_agent_{i}" for i in range(8)],
)

# Scenario 010: Invalid model output
SCENARIO_010 = BenchmarkScenario(
    id="010",
    title="Invalid Model Output",
    description="An LLM span with empty or invalid output.",
    trace={
        "trace_id": "bench_010",
        "service_name": "chat-app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_010_llm",
                "trace_id": "bench_010",
                "parent_span_id": None,
                "name": "generate",
                "kind": "LLM",
                "start_time": 1000,
                "end_time": 1500,
                "status": "ERROR",
                "attributes": {
                    "model": "gpt-4",
                    "error": "Empty response from model",
                    "error.type": "empty_output",
                },
            }
        ],
    },
    expected_findings=["llm_error_detector"],
    ground_truth={"error.type": "empty_output"},
    expected_severity="HIGH",
    expected_evidence_spans=["bench_010_llm"],
)

# Scenario 011: Multiple simultaneous failures
SCENARIO_011 = BenchmarkScenario(
    id="011",
    title="Multiple Simultaneous Failures",
    description="A trace with multiple concurrent failures.",
    trace={
        "trace_id": "bench_011",
        "service_name": "app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_011_root",
                "trace_id": "bench_011",
                "parent_span_id": None,
                "name": "orchestrate",
                "kind": "SERVER",
                "start_time": 1000,
                "end_time": 5000,
                "status": "ERROR",
                "attributes": {},
            },
            {
                "span_id": "bench_011_tool",
                "trace_id": "bench_011",
                "parent_span_id": "bench_011_root",
                "name": "api_call",
                "kind": "TOOL",
                "start_time": 1200,
                "end_time": 2000,
                "status": "ERROR",
                "attributes": {"tool_name": "api_call", "error": "Service unavailable"},
            },
            {
                "span_id": "bench_011_retrieval",
                "trace_id": "bench_011",
                "parent_span_id": "bench_011_root",
                "name": "vector_search",
                "kind": "RETRIEVAL",
                "start_time": 2200,
                "end_time": 3000,
                "status": "OK",
                "attributes": {"retrieval_count": 0, "query": "test"},
            },
        ],
    },
    expected_findings=["tool_error_detector", "retrieval_empty_detector"],
    ground_truth={"failure_count": 2},
    expected_severity="HIGH",
    expected_evidence_spans=["bench_011_tool", "bench_011_retrieval"],
)

# Scenario 012: Healthy execution
SCENARIO_012 = BenchmarkScenario(
    id="012",
    title="Healthy Execution",
    description="A clean trace with no failures.",
    trace={
        "trace_id": "bench_012",
        "service_name": "app",
        "environment": "test",
        "spans": [
            {
                "span_id": "bench_012_root",
                "trace_id": "bench_012",
                "parent_span_id": None,
                "name": "process",
                "kind": "SERVER",
                "start_time": 1000,
                "end_time": 1500,
                "status": "OK",
                "attributes": {},
            },
            {
                "span_id": "bench_012_tool",
                "trace_id": "bench_012",
                "parent_span_id": "bench_012_root",
                "name": "lookup",
                "kind": "TOOL",
                "start_time": 1100,
                "end_time": 1400,
                "status": "OK",
                "attributes": {"tool_name": "lookup", "result_count": 3},
            },
        ],
    },
    expected_findings=[],
    ground_truth={"healthy": True},
    expected_severity="INFO",
    expected_evidence_spans=[],
)

SCENARIOS = [
    SCENARIO_001,
    SCENARIO_002,
    SCENARIO_003,
    SCENARIO_004,
    SCENARIO_005,
    SCENARIO_006,
    SCENARIO_007,
    SCENARIO_008,
    SCENARIO_009,
    SCENARIO_010,
    SCENARIO_011,
    SCENARIO_012,
]
