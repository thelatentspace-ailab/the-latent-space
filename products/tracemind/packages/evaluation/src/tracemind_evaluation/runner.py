"""Benchmark evaluation runner."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from tracemind_core.models.trace import Trace
from tracemind_diagnostics import DetectorRegistry, DiagnosticEngine
from tracemind_diagnostics.detectors import (
    LLMErrorDetector,
    RepeatedToolDetector,
    RetrievalEmptyDetector,
    SlowSpanDetector,
    ToolErrorDetector,
)
from tracemind_ingestion import TraceNormalizer
from tracemind_trace_engine import GraphReconstructor

from tracemind_evaluation.scenarios import SCENARIOS, BenchmarkScenario


@dataclass(frozen=True)
class BenchmarkResult:
    """Result of running a single benchmark scenario."""

    scenario_id: str
    scenario_title: str
    passed: bool
    expected_findings: list[str]
    detected_findings: list[str]
    false_positives: list[str]
    false_negatives: list[str]
    expected_severity: str
    detected_severity: str | None
    processing_time_ms: float
    details: dict[str, Any]


class BenchmarkRunner:
    """Runs the TraceMind benchmark suite against synthetic traces."""

    def __init__(self) -> None:
        self._normalizer = TraceNormalizer()
        self._graph_reconstructor = GraphReconstructor()

        self._registry = DetectorRegistry()
        self._registry.register(LLMErrorDetector())
        self._registry.register(ToolErrorDetector())
        self._registry.register(RepeatedToolDetector(threshold=3))
        self._registry.register(RetrievalEmptyDetector())
        self._registry.register(SlowSpanDetector(threshold_ms=5000.0))

        self._engine = DiagnosticEngine(self._registry)

    def run_scenario(self, scenario: BenchmarkScenario) -> BenchmarkResult:
        """Run a single benchmark scenario.

        Returns:
            BenchmarkResult with pass/fail and detailed metrics.
        """
        import time

        start = time.perf_counter()

        # Normalize the synthetic trace
        normalized = self._normalizer.normalize(
            trace_id=scenario.trace["trace_id"],
            spans=scenario.trace["spans"],
            service_name=scenario.trace.get("service_name", "bench"),
        )

        # Reconstruct execution graph
        graph = self._graph_reconstructor.reconstruct(scenario.trace["trace_id"], normalized.spans)

        # Build domain trace
        trace = Trace(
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

        # Run diagnostics
        findings = self._engine.diagnose(trace, normalized.spans, graph)

        elapsed_ms = (time.perf_counter() - start) * 1000

        detected_detectors = [f.detector_name for f in findings]
        expected = set(scenario.expected_findings)
        detected = set(detected_detectors)

        false_positives = sorted(detected - expected)
        false_negatives = sorted(expected - detected)

        # Determine highest detected severity
        detected_severity = None
        if findings:
            severity_order = {"CRITICAL": 5, "HIGH": 4, "MEDIUM": 3, "LOW": 2, "INFO": 1}
            max_sev = max(findings, key=lambda f: severity_order.get(f.severity, 0))
            detected_severity = max_sev.severity

        passed = (
            not false_positives
            and not false_negatives
            and (
                detected_severity == scenario.expected_severity or scenario.expected_findings == []
            )
        )

        return BenchmarkResult(
            scenario_id=scenario.id,
            scenario_title=scenario.title,
            passed=passed,
            expected_findings=sorted(expected),
            detected_findings=sorted(detected_detectors),
            false_positives=false_positives,
            false_negatives=false_negatives,
            expected_severity=scenario.expected_severity,
            detected_severity=detected_severity,
            processing_time_ms=round(elapsed_ms, 2),
            details={
                "span_count": len(normalized.spans),
                "finding_count": len(findings),
                "graph_warnings": graph.warnings,
            },
        )

    def run_all(self) -> list[BenchmarkResult]:
        """Run all benchmark scenarios.

        Returns:
            List of BenchmarkResult for each scenario.
        """
        return [self.run_scenario(s) for s in SCENARIOS]

    def summary(self, results: list[BenchmarkResult]) -> dict[str, Any]:
        """Compute summary statistics from benchmark results."""
        total = len(results)
        passed = sum(1 for r in results if r.passed)
        failed = total - passed

        total_processing_ms = sum(r.processing_time_ms for r in results)
        avg_processing_ms = round(total_processing_ms / total, 2) if total else 0

        false_positive_total = sum(len(r.false_positives) for r in results)
        false_negative_total = sum(len(r.false_negatives) for r in results)

        # Precision/Recall across all scenarios
        total_expected = sum(len(r.expected_findings) for r in results)
        total_detected = sum(len(r.detected_findings) for r in results)
        total_correct = sum(
            len(set(r.expected_findings) & set(r.detected_findings)) for r in results
        )

        precision = round(total_correct / total_detected * 100, 2) if total_detected else 100.0
        recall = round(total_correct / total_expected * 100, 2) if total_expected else 100.0
        f1 = (
            round(2 * precision * recall / (precision + recall), 2)
            if (precision + recall) > 0
            else 0.0
        )

        return {
            "total_scenarios": total,
            "passed": passed,
            "failed": failed,
            "pass_rate": round(passed / total * 100, 2) if total else 0,
            "precision": precision,
            "recall": recall,
            "f1": f1,
            "false_positives": false_positive_total,
            "false_negatives": false_negative_total,
            "avg_processing_time_ms": avg_processing_ms,
            "total_processing_time_ms": round(total_processing_ms, 2),
        }
