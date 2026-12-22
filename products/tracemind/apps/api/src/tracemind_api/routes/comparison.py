"""Comparison and regression routes."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from tracemind_comparison import ComparisonEngine

from tracemind_api.dependencies import AppState, get_app_state

router = APIRouter()


@router.post("/compare/traces")
async def compare_trace_groups(
    group_a_ids: list[str],
    group_b_ids: list[str],
    label_a: str = "Group A",
    label_b: str = "Group B",
    app_state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    """Compare two groups of traces identified by trace IDs."""
    traces_a: list[Any] = []
    traces_b: list[Any] = []

    for tid in group_a_ids:
        trace_result = app_state.repository.get_trace(tid)
        if trace_result is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {tid} not found in group A"
            )
        traces_a.append(trace_result[0])

    for tid in group_b_ids:
        trace_result = app_state.repository.get_trace(tid)
        if trace_result is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {tid} not found in group B"
            )
        traces_b.append(trace_result[0])

    engine = ComparisonEngine()
    result = engine.compare_traces(traces_a, traces_b, label_a=label_a, label_b=label_b)

    return _serialize_comparison(result)


@router.post("/compare/releases")
async def compare_releases(
    release_a: str, release_b: str, app_state: AppState = Depends(get_app_state)
) -> dict[str, Any]:
    """Compare two release versions."""
    all_traces = app_state.repository.list_traces(limit=10000)
    traces_by_release: dict[str, list[Any]] = {}
    for trace in all_traces:
        key = trace.release or "unreleased"
        traces_by_release.setdefault(key, []).append(trace)

    if release_a not in traces_by_release:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Release {release_a} not found"
        )
    if release_b not in traces_by_release:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Release {release_b} not found"
        )

    engine = ComparisonEngine()
    result = engine.compare_releases(traces_by_release, release_a, release_b)

    return _serialize_comparison(result)


@router.post("/compare/time-periods")
async def compare_time_periods(
    period_a_start: str,
    period_a_end: str,
    period_b_start: str,
    period_b_end: str,
    app_state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    """Compare two time periods."""

    def parse_dt(value: str) -> datetime:
        try:
            dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=UTC)
            return dt
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid datetime format: {value}"
            ) from exc

    all_traces = app_state.repository.list_traces(limit=10000)
    engine = ComparisonEngine()
    result = engine.compare_time_periods(
        all_traces,
        parse_dt(period_a_start),
        parse_dt(period_a_end),
        parse_dt(period_b_start),
        parse_dt(period_b_end),
    )

    return _serialize_comparison(result)


def _serialize_comparison(result: Any) -> dict[str, Any]:
    """Serialize a ComparisonResult to a dictionary."""

    def serialize_metric(comp: Any) -> dict[str, Any]:
        return {
            "metric_name": comp.metric_name,
            "value_a": comp.value_a,
            "value_b": comp.value_b,
            "change_percent": comp.change_percent,
            "change_absolute": comp.change_absolute,
            "direction": comp.direction,
            "unit": comp.unit,
            "significance": {
                "is_significant": comp.significance.is_significant,
                "reason": comp.significance.reason,
                "sample_size_a": comp.significance.sample_size_a,
                "sample_size_b": comp.significance.sample_size_b,
                "min_sample_size": comp.significance.min_sample_size,
            },
        }

    return {
        "comparison_id": result.comparison_id,
        "label_a": result.label_a,
        "label_b": result.label_b,
        "trace_count_a": result.trace_count_a,
        "trace_count_b": result.trace_count_b,
        "duration_comparison": serialize_metric(result.duration_comparison),
        "failure_rate_comparison": serialize_metric(result.failure_rate_comparison),
        "token_comparison": (
            serialize_metric(result.token_comparison) if result.token_comparison else None
        ),
        "tool_error_rate_comparison": (
            serialize_metric(result.tool_error_rate_comparison)
            if result.tool_error_rate_comparison
            else None
        ),
        "retrieval_latency_comparison": (
            serialize_metric(result.retrieval_latency_comparison)
            if result.retrieval_latency_comparison
            else None
        ),
        "overall_assessment": result.overall_assessment,
        "recommendations": result.recommendations,
        "statistical_limitations": result.statistical_limitations,
        "created_at": result.created_at.isoformat(),
    }
