"""Security tests for trace normalization edge cases."""

from __future__ import annotations

from tracemind_ingestion import TraceNormalizer


def test_normalizer_handles_empty_spans():
    """Empty span list should produce empty result."""
    normalizer = TraceNormalizer()
    result = normalizer.normalize("trace_id", [], "svc")
    assert result.trace.trace_id == "trace_id"
    assert result.spans == []


def test_normalizer_handles_missing_span_id():
    """Spans without span_id should be skipped gracefully."""
    normalizer = TraceNormalizer()
    result = normalizer.normalize(
        "trace_id", [{"name": "no_id_span"}, {"span_id": "valid", "name": "valid_span"}], "svc"
    )
    assert len(result.spans) == 1
    assert result.spans[0].span_id == "valid"


def test_normalizer_handles_deeply_nested_attributes():
    """Excessively nested attributes should be redacted."""
    normalizer = TraceNormalizer()
    deep = {"a": {"b": {"c": {"d": {"e": {"f": "deep"}}}}}}
    result = normalizer.normalize(
        "trace_id", [{"span_id": "s1", "name": "deep", "attributes": deep}], "svc"
    )
    # Attributes should be redacted due to nesting depth
    assert "_redacted" in result.spans[0].attributes


def test_normalizer_handles_malformed_timestamps():
    """Malformed timestamps should not crash normalization."""
    normalizer = TraceNormalizer()
    result = normalizer.normalize(
        "trace_id",
        [
            {
                "span_id": "s1",
                "name": "bad_time",
                "start_time": "not-a-timestamp",
                "end_time": "also-bad",
            }
        ],
        "svc",
    )
    assert len(result.spans) == 1
    # Should not crash; uses default time


def test_normalizer_preserves_parent_child():
    """Parent-child relationships should be preserved."""
    normalizer = TraceNormalizer()
    result = normalizer.normalize(
        "trace_id",
        [
            {"span_id": "root", "name": "root", "parent_span_id": None},
            {"span_id": "child", "name": "child", "parent_span_id": "root"},
        ],
        "svc",
    )
    root = result.spans[0]
    child = result.spans[1]
    assert root.parent_span_id is None
    assert child.parent_span_id == "root"
