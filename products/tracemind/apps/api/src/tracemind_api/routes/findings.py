"""Hypothesis and evidence routes."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from tracemind_api.dependencies import AppState, get_app_state

router = APIRouter()


@router.get("/{trace_id}/findings")
async def get_trace_findings(
    trace_id: str, app_state: AppState = Depends(get_app_state)
) -> dict[str, Any]:
    """Get all diagnostic findings for a trace."""
    result = app_state.repository.get_trace(trace_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {trace_id} not found"
        )

    trace, spans = result
    graph = app_state.graph_reconstructor.reconstruct(trace_id, spans)
    findings = app_state.diagnostic_engine.diagnose(trace, spans, graph)

    return {
        "trace_id": trace_id,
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
    }


@router.get("/{trace_id}/findings/{finding_id}/evidence")
async def get_finding_evidence(
    trace_id: str, finding_id: str, app_state: AppState = Depends(get_app_state)
) -> dict[str, Any]:
    """Get detailed evidence for a specific finding."""
    result = app_state.repository.get_trace(trace_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Trace {trace_id} not found"
        )

    trace, spans = result
    graph = app_state.graph_reconstructor.reconstruct(trace_id, spans)
    findings = app_state.diagnostic_engine.diagnose(trace, spans, graph)

    finding = next((f for f in findings if f.finding_id == finding_id), None)
    if finding is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Finding {finding_id} not found"
        )

    # Build evidence references from span IDs
    span_map = {s.span_id: s for s in spans}
    evidence_refs = []
    for sid in finding.span_ids:
        span = span_map.get(sid)
        if span:
            evidence_refs.append({
                "span_id": sid,
                "span_name": span.name,
                "span_kind": span.kind,
                "duration_ms": span.duration_ms,
                "status": span.status,
                "attributes": span.attributes,
                "events": span.events,
            })

    return {
        "finding_id": finding_id,
        "title": finding.title,
        "description": finding.description,
        "severity": finding.severity,
        "confidence": finding.confidence,
        "evidence": finding.evidence,
        "limitations": finding.limitations,
        "span_references": evidence_refs,
        "recommended_actions": finding.recommended_actions,
    }
