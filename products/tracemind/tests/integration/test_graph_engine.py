"""Integration tests for execution graph engine."""

from __future__ import annotations

from datetime import UTC

from tracemind_core.models.span import Span, SpanKind, SpanStatus
from tracemind_trace_engine import GraphReconstructor


def make_span(
    span_id: str, name: str, parent: str | None = None, kind: str = SpanKind.INTERNAL
) -> Span:
    from datetime import datetime

    return Span(
        span_id=span_id,
        trace_id="trace_1",
        parent_span_id=parent,
        name=name,
        kind=kind,
        start_time=datetime.now(UTC),
        status=SpanStatus.OK,
    )


def test_graph_detects_root_and_children():
    reconstructor = GraphReconstructor()
    spans = [
        make_span("root", "root", None),
        make_span("child1", "child1", "root"),
        make_span("child2", "child2", "root"),
        make_span("grandchild", "grandchild", "child1"),
    ]
    graph = reconstructor.reconstruct("trace_1", spans)

    assert "root" in graph.root_span_ids
    assert len(graph.orphan_span_ids) == 0
    root_node = graph.get_span("root")
    assert root_node is not None
    assert "child1" in root_node.children
    assert "child2" in root_node.children

    grandchild = graph.get_span("grandchild")
    assert grandchild is not None
    assert grandchild.depth == 2


def test_graph_detects_orphan():
    reconstructor = GraphReconstructor()
    spans = [make_span("orphan", "orphan", "missing_parent")]
    graph = reconstructor.reconstruct("trace_1", spans)

    assert len(graph.orphan_span_ids) == 1
    assert graph.orphan_span_ids[0] == "orphan"
    assert len(graph.warnings) > 0


def test_graph_timeline_sorted_by_time():
    from datetime import datetime, timedelta

    reconstructor = GraphReconstructor()
    base = datetime.now(UTC)
    spans = [
        Span(
            span_id="s3",
            trace_id="t1",
            parent_span_id=None,
            name="s3",
            kind=SpanKind.INTERNAL,
            start_time=base + timedelta(seconds=3),
            status=SpanStatus.OK,
        ),
        Span(
            span_id="s1",
            trace_id="t1",
            parent_span_id=None,
            name="s1",
            kind=SpanKind.INTERNAL,
            start_time=base + timedelta(seconds=1),
            status=SpanStatus.OK,
        ),
        Span(
            span_id="s2",
            trace_id="t1",
            parent_span_id=None,
            name="s2",
            kind=SpanKind.INTERNAL,
            start_time=base + timedelta(seconds=2),
            status=SpanStatus.OK,
        ),
    ]
    graph = reconstructor.reconstruct("t1", spans)
    timeline = graph.get_timeline()
    assert [n.span.span_id for n in timeline] == ["s1", "s2", "s3"]
