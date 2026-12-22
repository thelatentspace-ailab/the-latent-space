"""Integration tests for diagnostic engine."""

from __future__ import annotations

from datetime import UTC, datetime

from tracemind_core.models.span import Span, SpanKind, SpanStatus
from tracemind_core.models.trace import Trace
from tracemind_diagnostics import DiagnosticEngine
from tracemind_diagnostics.detectors import (
    LLMErrorDetector,
    RepeatedToolDetector,
    RetrievalEmptyDetector,
    ToolErrorDetector,
)
from tracemind_trace_engine import GraphReconstructor


def make_span(
    span_id: str,
    name: str,
    kind: str,
    status: str = SpanStatus.OK,
    parent: str | None = None,
    attributes: dict | None = None,
) -> Span:
    return Span(
        span_id=span_id,
        trace_id="trace_1",
        parent_span_id=parent,
        name=name,
        kind=kind,
        start_time=datetime.now(UTC),
        status=status,
        attributes=attributes or {},
    )


def test_llm_error_detection():
    engine = DiagnosticEngine()
    engine.register_detector(LLMErrorDetector())

    spans = [
        make_span("llm1", "chat_completion", SpanKind.LLM, SpanStatus.ERROR),
        make_span("llm2", "chat_completion_2", SpanKind.LLM, SpanStatus.OK),
    ]
    trace = Trace(trace_id="trace_1")
    graph = GraphReconstructor().reconstruct("trace_1", spans)

    findings = engine.diagnose(trace, spans, graph)
    llm_findings = [f for f in findings if f.detector_name == "llm_error_detector"]
    assert len(llm_findings) == 1
    assert llm_findings[0].span_ids == ["llm1"]
    assert llm_findings[0].severity == "HIGH"


def test_tool_error_detection():
    engine = DiagnosticEngine()
    engine.register_detector(ToolErrorDetector())

    spans = [make_span("tool1", "web_search", SpanKind.TOOL, SpanStatus.ERROR)]
    trace = Trace(trace_id="trace_1")
    graph = GraphReconstructor().reconstruct("trace_1", spans)

    findings = engine.diagnose(trace, spans, graph)
    tool_findings = [f for f in findings if f.detector_name == "tool_error_detector"]
    assert len(tool_findings) == 1


def test_repeated_tool_detection():
    engine = DiagnosticEngine()
    engine.register_detector(RepeatedToolDetector(threshold=2))

    spans = [
        make_span("t1", "search", SpanKind.TOOL, attributes={"tool_name": "search"}),
        make_span("t2", "search", SpanKind.TOOL, attributes={"tool_name": "search"}),
        make_span("t3", "search", SpanKind.TOOL, attributes={"tool_name": "search"}),
        make_span("t4", "other", SpanKind.TOOL, attributes={"tool_name": "other"}),
    ]
    trace = Trace(trace_id="trace_1")
    graph = GraphReconstructor().reconstruct("trace_1", spans)

    findings = engine.diagnose(trace, spans, graph)
    repeated = [f for f in findings if f.detector_name == "repeated_tool_detector"]
    assert len(repeated) == 1
    assert repeated[0].evidence["invocation_count"] == 3


def test_retrieval_empty_detection():
    engine = DiagnosticEngine()
    engine.register_detector(RetrievalEmptyDetector())

    spans = [
        make_span(
            "r1",
            "vector_search",
            SpanKind.RETRIEVAL,
            attributes={"retrieval_count": 0, "query": "test"},
        ),
        make_span(
            "r2",
            "vector_search_2",
            SpanKind.RETRIEVAL,
            attributes={"retrieval_count": 5, "query": "test2"},
        ),
    ]
    trace = Trace(trace_id="trace_1")
    graph = GraphReconstructor().reconstruct("trace_1", spans)

    findings = engine.diagnose(trace, spans, graph)
    empty = [f for f in findings if f.detector_name == "retrieval_empty_detector"]
    assert len(empty) == 1
    assert empty[0].span_ids == ["r1"]
