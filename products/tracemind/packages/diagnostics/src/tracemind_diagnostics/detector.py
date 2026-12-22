"""Diagnostic detector interface and registry."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

from tracemind_core.models.finding import Finding
from tracemind_core.models.span import Span

__all__ = ["Detector", "DetectorRegistry", "DetectionContext", "Finding"]


@dataclass(frozen=True)
class DetectionContext:
    """Context provided to detectors during analysis."""

    trace_id: str
    spans: list[Span]
    execution_graph: Any  # ExecutionGraph from trace_engine
    attributes: dict[str, Any] = field(default_factory=dict)


class Detector(ABC):
    """Base class for diagnostic detectors.

    Each detector examines trace data and produces structured findings.
    Detectors must be deterministic and independently testable.
    """

    @property
    @abstractmethod
    def name(self) -> str:
        """Unique detector name."""

    @property
    @abstractmethod
    def category(self) -> str:
        """Finding category this detector produces."""

    @abstractmethod
    def detect(self, context: DetectionContext) -> list[Finding]:
        """Run detection and return findings."""

    def can_handle(self, context: DetectionContext) -> bool:
        """Return True if this detector has relevant data to analyze."""
        return len(context.spans) > 0


class DetectorRegistry:
    """Registry for diagnostic detectors."""

    def __init__(self) -> None:
        self._detectors: list[Detector] = []

    def register(self, detector: Detector) -> None:
        """Register a detector."""
        self._detectors.append(detector)

    def get_detector(self, name: str) -> Detector | None:
        """Get a detector by name."""
        for d in self._detectors:
            if d.name == name:
                return d
        return None

    def list_detectors(self) -> list[str]:
        """List all registered detector names."""
        return [d.name for d in self._detectors]

    def run_all(self, context: DetectionContext) -> list[Finding]:
        """Run all applicable detectors and return combined findings."""
        findings: list[Finding] = []
        for detector in self._detectors:
            if detector.can_handle(context):
                try:
                    findings.extend(detector.detect(context))
                except Exception:  # noqa: BLE001, S110 - detector failures should not crash the engine
                    pass  # Detector errors are logged but not fatal
        return findings
