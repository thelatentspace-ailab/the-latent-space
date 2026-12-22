"""Tests for analytics engine."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from tracemind_analytics import AnalyticsEngine
from tracemind_core.models.trace import Trace


def make_trace(
    trace_id: str,
    status: str = "OK",
    duration_ms: float | None = 100.0,
    service_name: str = "svc",
    environment: str = "prod",
    release: str | None = "v1.0",
    tokens: int | None = None,
    metadata: dict | None = None,
) -> Trace:
    if metadata is None:
        metadata = {}
    if tokens is not None:
        metadata["token_count"] = tokens
    return Trace(
        trace_id=trace_id,
        start_time=datetime.now(UTC),
        end_time=datetime.now(UTC),
        duration_ms=duration_ms,
        status=status,
        service_name=service_name,
        environment=environment,
        release=release,
        metadata=metadata,
    )


def test_compute_metrics_basic():
    engine = AnalyticsEngine()
    traces = [
        make_trace("t1", "OK", 100.0),
        make_trace("t2", "ERROR", 200.0),
        make_trace("t3", "OK", 150.0),
    ]
    metrics = engine.compute_metrics(traces)

    assert metrics.total_traces == 3
    assert metrics.successful_traces == 2
    assert metrics.failed_traces == 1
    assert metrics.failure_rate == 33.33
    assert metrics.success_rate == 66.67
    assert metrics.duration_stats.count == 3
    assert metrics.duration_stats.mean == 150.0


def test_compute_metrics_empty():
    engine = AnalyticsEngine()
    metrics = engine.compute_metrics([])

    assert metrics.total_traces == 0
    assert metrics.failure_rate == 0.0
    assert metrics.duration_stats.count == 0
    assert metrics.duration_stats.mean is None


def test_compute_metrics_with_time_filter():
    engine = AnalyticsEngine()
    now = datetime.now(UTC)
    traces = [make_trace("t1", "OK", 100.0), make_trace("t2", "OK", 200.0)]
    # Filter to future - should be empty
    future = now + timedelta(days=1)
    metrics = engine.compute_metrics(traces, start_after=future)
    assert metrics.total_traces == 0


def test_model_statistics():
    engine = AnalyticsEngine()
    traces = [
        make_trace("t1", "OK", 100.0, metadata={"model": "gpt-4", "token_count": 1000}),
        make_trace("t2", "ERROR", 200.0, metadata={"model": "gpt-4", "token_count": 500}),
        make_trace("t3", "OK", 150.0, metadata={"model": "claude-3", "token_count": 300}),
    ]
    stats = engine.model_statistics(traces)

    gpt4 = [s for s in stats if s.model == "gpt-4"][0]
    assert gpt4.invocation_count == 2
    assert gpt4.error_count == 1
    assert gpt4.error_rate == 50.0
    assert gpt4.total_tokens == 1500

    claude = [s for s in stats if s.model == "claude-3"][0]
    assert claude.invocation_count == 1
    assert claude.error_count == 0


def test_failure_category_distribution():
    engine = AnalyticsEngine()
    traces = [
        make_trace("t1", "ERROR", 100.0, metadata={"failure_category": "tool_error"}),
        make_trace("t2", "ERROR", 200.0, metadata={"failure_category": "tool_error"}),
        make_trace("t3", "ERROR", 150.0, metadata={"failure_category": "llm_error"}),
        make_trace("t4", "OK", 50.0),
    ]
    cats = engine.failure_category_distribution(traces)

    tool_err = [c for c in cats if c.category == "tool_error"][0]
    assert tool_err.count == 2
    assert tool_err.percentage == 66.67

    llm_err = [c for c in cats if c.category == "llm_error"][0]
    assert llm_err.count == 1
    assert llm_err.percentage == 33.33


def test_sample_size_warning():
    engine = AnalyticsEngine()
    traces = [make_trace(f"t{i}", "OK", 100.0) for i in range(5)]
    metrics = engine.compute_metrics(traces)
    assert metrics.sample_size_warning is not None
    assert "below 10" in metrics.sample_size_warning


def test_sample_size_warning_large():
    engine = AnalyticsEngine()
    traces = [make_trace(f"t{i}", "OK", 100.0) for i in range(15)]
    metrics = engine.compute_metrics(traces)
    assert metrics.sample_size_warning is None
