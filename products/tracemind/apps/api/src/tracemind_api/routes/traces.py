"""Trace ingestion and retrieval routes."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from tracemind_core.models.span import Span as DomainSpan
from tracemind_core.models.trace import Trace as DomainTrace

from tracemind_api.dependencies import AppState, get_app_state

router = APIRouter()


@router.post("/ingest")
async def ingest_trace(
    payload: dict[str, Any], app_state: AppState = Depends(get_app_state)
) -> dict[str, Any]:
    """Ingest an OpenTelemetry-compatible trace payload.

    Expected payload shape:
    {
        "trace_id": "...",
        "service_name": "...",
        "spans": [ { "span_id": "...", "name": "...", ... } ]
    }
    """
    trace_id = payload.get("trace_id", "")
    raw_spans = payload.get("spans", [])
    service_name = payload.get("service_name", "unknown")

    # Validate
    result = app_state.validator.validate(trace_id, raw_spans, service_name)
    if not result.is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"errors": result.errors, "warnings": result.warnings},
        )

    # Normalize
    normalized = app_state.normalizer.normalize(trace_id, raw_spans, service_name)

    # Redact and build domain spans
    domain_spans: list[DomainSpan] = []
    total_redacted = 0
    for span in normalized.spans:
        redacted_attrs = app_state.redactor.redact_attributes(span.attributes)
        redacted_events = app_state.redactor.redact_events(span.events)
        total_redacted += redacted_attrs.redacted_count
        domain_spans.append(
            DomainSpan(
                span_id=span.span_id,
                trace_id=span.trace_id,
                parent_span_id=span.parent_span_id,
                name=span.name,
                kind=span.kind,
                start_time=span.start_time,
                end_time=span.end_time,
                duration_ms=span.duration_ms,
                status=span.status,
                attributes=redacted_attrs.redacted_attributes,
                events=redacted_events,
                resource_attributes=span.resource_attributes,
            )
        )

    # Persist
    domain_trace = DomainTrace(
        trace_id=normalized.trace.trace_id,
        root_span_id=normalized.trace.root_span_id,
        start_time=normalized.trace.start_time,
        end_time=normalized.trace.end_time,
        duration_ms=normalized.trace.duration_ms,
        status=normalized.trace.status,
        service_name=normalized.trace.service_name,
        environment=normalized.trace.environment,
        release=normalized.trace.release,
        metadata=normalized.trace.metadata,
    )

    db_id = app_state.repository.save_trace(domain_trace, domain_spans)

    return {
        "trace_id": trace_id,
        "db_id": db_id,
        "span_count": len(domain_spans),
        "warnings": normalized.warnings,
        "redaction_count": total_redacted,
    }


@router.get("/{trace_id}")
async def get_trace(trace_id: str, app_state: AppState = Depends(get_app_state)) -> dict[str, Any]:
    """Retrieve a trace and its spans by trace ID."""
    result = app_state.repository.get_trace(trace_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {trace_id} not found"
        )

    trace, spans = result
    return {
        "trace": {
            "trace_id": trace.trace_id,
            "root_span_id": trace.root_span_id,
            "start_time": trace.start_time.isoformat() if trace.start_time else None,
            "end_time": trace.end_time.isoformat() if trace.end_time else None,
            "duration_ms": trace.duration_ms,
            "status": trace.status,
            "service_name": trace.service_name,
            "environment": trace.environment,
            "release": trace.release,
            "metadata": trace.metadata,
        },
        "spans": [
            {
                "span_id": s.span_id,
                "trace_id": s.trace_id,
                "parent_span_id": s.parent_span_id,
                "name": s.name,
                "kind": s.kind,
                "start_time": s.start_time.isoformat() if s.start_time else None,
                "end_time": s.end_time.isoformat() if s.end_time else None,
                "duration_ms": s.duration_ms,
                "status": s.status,
                "attributes": s.attributes,
                "events": s.events,
                "resource_attributes": s.resource_attributes,
                "has_error": s.has_error,
                "is_ai_span": s.is_ai_span(),
            }
            for s in spans
        ],
    }


@router.get("")
async def list_traces(
    limit: int = 50,
    offset: int = 0,
    service_name: str | None = None,
    status: str | None = None,
    app_state: AppState = Depends(get_app_state),
) -> dict[str, Any]:
    """List traces with optional filtering."""
    traces = app_state.repository.list_traces(
        limit=limit, offset=offset, service_name=service_name, status=status
    )
    return {
        "traces": [
            {
                "trace_id": t.trace_id,
                "root_span_id": t.root_span_id,
                "start_time": t.start_time.isoformat() if t.start_time else None,
                "end_time": t.end_time.isoformat() if t.end_time else None,
                "duration_ms": t.duration_ms,
                "status": t.status,
                "service_name": t.service_name,
                "environment": t.environment,
                "release": t.release,
            }
            for t in traces
        ],
        "limit": limit,
        "offset": offset,
    }


@router.delete("/{trace_id}")
async def delete_trace(
    trace_id: str, app_state: AppState = Depends(get_app_state)
) -> dict[str, str]:
    """Delete a trace and all its spans."""
    deleted = app_state.repository.delete_trace(trace_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {trace_id} not found"
        )
    return {"status": "deleted", "trace_id": trace_id}
