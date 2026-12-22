"""Diagnostic routes."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from tracemind_api.dependencies import AppState, get_app_state

router = APIRouter()


@router.post("/{trace_id}/run")
async def run_diagnostics(
    trace_id: str, app_state: AppState = Depends(get_app_state)
) -> dict[str, Any]:
    """Run diagnostic detection on a trace."""
    result = app_state.repository.get_trace(trace_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {trace_id} not found"
        )

    trace, spans = result

    # Reconstruct execution graph
    graph = app_state.graph_reconstructor.reconstruct(trace_id, spans)

    # Run diagnostics
    findings = app_state.diagnostic_engine.diagnose(trace, spans, graph)

    return {
        "trace_id": trace_id,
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
        "finding_count": len(findings),
        "warnings": graph.warnings,
    }
