"""Detector for LLM invocation errors."""

from __future__ import annotations

from tracemind_core.models.finding import Finding, Severity
from tracemind_core.models.span import SpanKind

from tracemind_diagnostics.detector import DetectionContext, Detector


class LLMErrorDetector(Detector):
    """Detects LLM spans that ended in error."""

    @property
    def name(self) -> str:
        return "llm_error_detector"

    @property
    def category(self) -> str:
        return "llm_error"

    def detect(self, context: DetectionContext) -> list[Finding]:
        findings: list[Finding] = []
        for span in context.spans:
            if span.kind == SpanKind.LLM and span.has_error:
                findings.append(
                    Finding(
                        detector_name=self.name,
                        title="LLM invocation error",
                        description=(
                            f"LLM span '{span.name}' (kind: {span.kind}) ended with error status. "
                            f"This may indicate model failure, invalid input, or provider issues."
                        ),
                        severity=Severity.HIGH,
                        span_ids=[span.span_id],
                        evidence={
                            "span_name": span.name,
                            "span_kind": span.kind,
                            "span_status": span.status,
                            "duration_ms": span.duration_ms,
                            "attributes": span.attributes,
                        },
                        confidence="HIGH",
                        limitations=(
                            "Does not identify root cause of the error; only reports that the LLM span failed."
                        ),
                        recommended_actions=[
                            "Inspect the LLM span attributes for error messages",
                            "Check model provider logs for the corresponding request",
                            "Verify input prompt validity and token limits",
                        ],
                        category=self.category,
                    )
                )
        return findings
