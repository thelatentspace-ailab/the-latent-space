"""Security tests for diagnostic engine isolation."""

from __future__ import annotations

from datetime import UTC, datetime

from tracemind_core.models.span import Span, SpanKind, SpanStatus
from tracemind_core.models.trace import Trace
from tracemind_diagnostics import DiagnosticEngine
from tracemind_diagnostics.detectors import LLMErrorDetector, ToolErrorDetector


def test_detector_isolation():
    """One detector failing should not crash others."""
    engine = DiagnosticEngine()
    engine.register_detector(LLMErrorDetector())
    engine.register_detector(ToolErrorDetector())

    spans = [
        Span(
            span_id="s1",
            trace_id="t1",
            parent_span_id=None,
            name="llm_call",
            kind=SpanKind.LLM,
            start_time=datetime.now(UTC),
            status=SpanStatus.ERROR,
        ),
        Span(
            span_id="s2",
            trace_id="t1",
            parent_span_id="s1",
            name="tool_call",
            kind=SpanKind.TOOL,
            start_time=datetime.now(UTC),
            status=SpanStatus.ERROR,
        ),
    ]
    trace = Trace(trace_id="t1")
    from tracemind_trace_engine import GraphReconstructor

    graph = GraphReconstructor().reconstruct("t1", spans)

    findings = engine.diagnose(trace, spans, graph)
    # Both detectors should fire independently
    detector_names = {f.detector_name for f in findings}
    assert "llm_error_detector" in detector_names
    assert "tool_error_detector" in detector_names


def test_findings_have_evidence():
    """Every finding should reference at least one span."""
    engine = DiagnosticEngine()
    engine.register_detector(ToolErrorDetector())

    spans = [
        Span(
            span_id="s1",
            trace_id="t1",
            parent_span_id=None,
            name="failing_tool",
            kind=SpanKind.TOOL,
            start_time=datetime.now(UTC),
            status=SpanStatus.ERROR,
            attributes={"tool_name": "failing"},
        )
    ]
    trace = Trace(trace_id="t1")
    from tracemind_trace_engine import GraphReconstructor

    graph = GraphReconstructor().reconstruct("t1", spans)

    findings = engine.diagnose(trace, spans, graph)
    assert len(findings) == 1
    assert findings[0].has_evidence()
    assert findings[0].span_ids == ["s1"]


def test_no_spans_no_findings():
    """Empty trace should produce no findings."""
    engine = DiagnosticEngine()
    engine.register_detector(LLMErrorDetector())

    trace = Trace(trace_id="empty")
    from tracemind_trace_engine import GraphReconstructor

    graph = GraphReconstructor().reconstruct("empty", [])

    findings = engine.diagnose(trace, [], graph)
    assert findings == []
