"""Analytics routes."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from tracemind_analytics import AnalyticsEngine
from tracemind_analytics.percentiles import p50, p95, p99

from tracemind_api.dependencies import AppState, get_app_state

router = APIRouter()


@router.get("/overview")
async def get_overview(
    start_after: str | None = Query(None, description="ISO 8601 start time filter"),
    start_before: str | None = Query(None, description="ISO 8601 end time filter"),
    app_state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    """Return high-level analytics overview for all traces."""
    traces = app_state.repository.list_traces(limit=10000)
    engine = AnalyticsEngine()

    sa = _parse_datetime(start_after) if start_after else None
    sb = _parse_datetime(start_before) if start_before else None

    metrics = engine.compute_metrics(traces, start_after=sa, start_before=sb)

    model_stats = engine.model_statistics(traces)
    failure_categories = engine.failure_category_distribution(traces)

    return {
        "total_traces": metrics.total_traces,
        "successful_traces": metrics.successful_traces,
        "failed_traces": metrics.failed_traces,
        "cancelled_traces": metrics.cancelled_traces,
        "unknown_status_traces": metrics.unknown_status_traces,
        "failure_rate": metrics.failure_rate,
        "success_rate": metrics.success_rate,
        "duration_stats": {
            "count": metrics.duration_stats.count,
            "min": metrics.duration_stats.min,
            "max": metrics.duration_stats.max,
            "mean": metrics.duration_stats.mean,
            "p50": metrics.duration_stats.p50,
            "p95": metrics.duration_stats.p95,
            "p99": metrics.duration_stats.p99,
        },
        "token_stats": (
            {
                "count": metrics.token_stats.count,
                "min": metrics.token_stats.min,
                "max": metrics.token_stats.max,
                "mean": metrics.token_stats.mean,
                "p50": metrics.token_stats.p50,
                "p95": metrics.token_stats.p95,
                "p99": metrics.token_stats.p99,
            }
            if metrics.token_stats
            else None
        ),
        "by_status": metrics.by_status,
        "by_service": metrics.by_service,
        "by_environment": metrics.by_environment,
        "by_release": metrics.by_release,
        "by_hour": metrics.by_hour,
        "sample_size_warning": metrics.sample_size_warning,
        "model_statistics": [
            {
                "model": m.model,
                "invocation_count": m.invocation_count,
                "error_count": m.error_count,
                "error_rate": m.error_rate,
                "avg_duration_ms": m.avg_duration_ms,
                "p95_duration_ms": m.p95_duration_ms,
                "total_tokens": m.total_tokens,
                "avg_tokens": m.avg_tokens,
            }
            for m in model_stats
        ],
        "failure_categories": [
            {"category": f.category, "count": f.count, "percentage": f.percentage}
            for f in failure_categories
        ],
    }


@router.get("/percentiles")
async def get_percentiles(
    start_after: str | None = Query(None),
    start_before: str | None = Query(None),
    app_state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    """Return latency percentiles across all traces."""
    traces = app_state.repository.list_traces(limit=10000)

    durations = [t.duration_ms for t in traces if t.duration_ms is not None]

    return {
        "count": len(durations),
        "p50": p50(durations),
        "p95": p95(durations),
        "p99": p99(durations),
        "min": min(durations) if durations else None,
        "max": max(durations) if durations else None,
        "mean": round(sum(durations) / len(durations), 2) if durations else None,
    }


def _parse_datetime(value: str) -> datetime:
    """Parse an ISO 8601 datetime string."""
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=UTC)
        return dt
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid datetime format: {value}"
        ) from exc
