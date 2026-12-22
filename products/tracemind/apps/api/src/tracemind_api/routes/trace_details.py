"""Enhanced trace routes with graph, hypothesis, and evidence endpoints."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from tracemind_api.dependencies import AppState, get_app_state

router = APIRouter()


@router.get("/{trace_id}/graph")
async def get_trace_graph(
    trace_id: str, app_state: AppState = Depends(get_app_state)
) -> dict[str, Any]:
    """Get the reconstructed execution graph for a trace."""
    result = app_state.repository.get_trace(trace_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {trace_id} not found"
        )

    trace, spans = result
    graph = app_state.graph_reconstructor.reconstruct(trace_id, spans)

    return graph.to_dict()


@router.get("/{trace_id}/details")
async def get_trace_details(
    trace_id: str, app_state: AppState = Depends(get_app_state)
) -> dict[str, Any]:
    """Get complete trace details including graph and diagnostics."""
    result = app_state.repository.get_trace(trace_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {trace_id} not found"
        )

    trace, spans = result

    # Reconstruct graph
    graph = app_state.graph_reconstructor.reconstruct(trace_id, spans)

    # Run diagnostics
    findings = app_state.diagnostic_engine.diagnose(trace, spans, graph)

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
        "graph": graph.to_dict(),
        "findings": [
            {
                "finding_id": f.finding_id,
                "detector_name": f.detector_name,
                "title": f.title,
                "description": f.description,
                "severity": f.severity,
                "confidence": f.confidence,
                "category": f.category,
                "span_ids": f.span_ids,
                "evidence": f.evidence,
                "limitations": f.limitations,
                "recommended_actions": f.recommended_actions,
                "is_actionable": f.is_actionable(),
                "has_evidence": f.has_evidence(),
            }
            for f in findings
        ],
        "graph_warnings": graph.warnings,
        "finding_count": len(findings),
    }
