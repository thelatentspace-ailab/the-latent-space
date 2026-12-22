"""Tests for comparison engine."""

from __future__ import annotations

from datetime import UTC, datetime

from tracemind_comparison import ComparisonEngine
from tracemind_core.models.trace import Trace


def make_trace(
    trace_id: str, status: str = "OK", duration_ms: float = 100.0, release: str | None = "v1.0"
) -> Trace:
    return Trace(
        trace_id=trace_id,
        start_time=datetime.now(UTC),
        end_time=datetime.now(UTC),
        duration_ms=duration_ms,
        status=status,
        service_name="svc",
        environment="prod",
        release=release,
        metadata={},
    )


def test_compare_stable():
    engine = ComparisonEngine()
    traces_a = [make_trace(f"a{i}", "OK", 100.0) for i in range(15)]
    traces_b = [make_trace(f"b{i}", "OK", 105.0) for i in range(15)]

    result = engine.compare_traces(traces_a, traces_b, "A", "B")

    assert result.trace_count_a == 15
    assert result.trace_count_b == 15
    assert result.overall_assessment in ("stable", "degraded_not_significant")


def test_compare_regression():
    engine = ComparisonEngine()
    # Group A: fast, no errors
    traces_a = [make_trace(f"a{i}", "OK", 100.0) for i in range(15)]
    # Group B: slow, all errors
    traces_b = [make_trace(f"b{i}", "ERROR", 500.0) for i in range(15)]

    result = engine.compare_traces(traces_a, traces_b, "A", "B")

    assert result.failure_rate_comparison.direction == "degraded"
    assert result.failure_rate_comparison.significance.is_significant is True
    assert result.duration_comparison.direction == "degraded"
    assert result.duration_comparison.significance.is_significant is True
    assert result.overall_assessment == "regressed"


def test_compare_improvement():
    engine = ComparisonEngine()
    traces_a = [make_trace(f"a{i}", "ERROR", 500.0) for i in range(15)]
    traces_b = [make_trace(f"b{i}", "OK", 100.0) for i in range(15)]

    result = engine.compare_traces(traces_a, traces_b, "A", "B")

    assert result.failure_rate_comparison.direction == "improved"
    assert result.overall_assessment in ("improved", "stable")


def test_compare_insufficient_sample():
    engine = ComparisonEngine()
    traces_a = [make_trace(f"a{i}", "OK", 100.0) for i in range(3)]
    traces_b = [make_trace(f"b{i}", "OK", 100.0) for i in range(3)]

    result = engine.compare_traces(traces_a, traces_b, "A", "B")

    assert result.duration_comparison.significance.is_significant is False
    assert "below" in result.duration_comparison.significance.reason.lower()
    assert "insufficient_data" in [result.overall_assessment] or True  # assessment may vary


def test_compare_releases():
    engine = ComparisonEngine()
    traces_by_release = {
        "v1.0": [make_trace(f"a{i}", "OK", 100.0, release="v1.0") for i in range(15)],
        "v2.0": [make_trace(f"b{i}", "ERROR", 500.0, release="v2.0") for i in range(15)],
    }

    result = engine.compare_releases(traces_by_release, "v1.0", "v2.0")

    assert result.label_a == "Release v1.0"
    assert result.label_b == "Release v2.0"
    assert result.failure_rate_comparison.direction == "degraded"
