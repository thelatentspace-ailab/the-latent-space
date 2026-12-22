"""Diagnostic engine: coordinates detectors and produces findings."""

from __future__ import annotations

from typing import Any

from tracemind_core.models.span import Span
from tracemind_core.models.trace import Trace

from tracemind_diagnostics.detector import DetectionContext, DetectorRegistry, Finding


class DiagnosticEngine:
    """Orchestrates diagnostic detection across a trace."""

    def __init__(self, registry: DetectorRegistry | None = None):
        self._registry = registry or DetectorRegistry()

    def register_detector(self, detector: Any) -> None:
        """Register a detector with the engine."""
        self._registry.register(detector)

    def diagnose(self, trace: Trace, spans: list[Span], execution_graph: Any) -> list[Finding]:
        """Run all detectors against a trace and return findings.

        Args:
            trace: The trace domain model.
            spans: List of spans in the trace.
            execution_graph: Reconstructed execution graph.

        Returns:
            List of findings from all detectors.
        """
        context = DetectionContext(
            trace_id=trace.trace_id, spans=spans, execution_graph=execution_graph, attributes={}
        )
        return self._registry.run_all(context)
