"""Detector for unusually slow spans."""

from __future__ import annotations

from tracemind_core.models.finding import Finding, Severity

from tracemind_diagnostics.detector import DetectionContext, Detector


class SlowSpanDetector(Detector):
    """Detects spans exceeding a duration threshold."""

    def __init__(self, threshold_ms: float = 5000.0):
        self._threshold_ms = threshold_ms

    @property
    def name(self) -> str:
        return "slow_span_detector"

    @property
    def category(self) -> str:
        return "slow_span"

    def detect(self, context: DetectionContext) -> list[Finding]:
        findings: list[Finding] = []
        for span in context.spans:
            duration = span.duration_ms or 0
            if duration > self._threshold_ms:
                severity = Severity.HIGH if duration > self._threshold_ms * 5 else Severity.MEDIUM
                findings.append(
                    Finding(
                        detector_name=self.name,
                        title=f"Slow span: {span.name}",
                        description=(
                            f"Span '{span.name}' took {duration:.0f}ms (threshold: {self._threshold_ms:.0f}ms). "
                            "This may indicate a performance bottleneck or hanging dependency."
                        ),
                        severity=severity,
                        span_ids=[span.span_id],
                        evidence={
                            "span_name": span.name,
                            "span_kind": span.kind,
                            "duration_ms": duration,
                            "threshold_ms": self._threshold_ms,
                        },
                        confidence="HIGH",
                        limitations=(
                            "Duration alone does not indicate a problem; some operations are legitimately slow."
                        ),
                        recommended_actions=[
                            "Check downstream service latency",
                            "Review span attributes for timeout configuration",
                            "Consider adding timeouts or retries",
                        ],
                        category=self.category,
                    )
                )
        return findings
