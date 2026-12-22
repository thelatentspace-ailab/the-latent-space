"""Detector for tool execution errors."""

from __future__ import annotations

from tracemind_core.models.finding import Finding, Severity
from tracemind_core.models.span import SpanKind

from tracemind_diagnostics.detector import DetectionContext, Detector


class ToolErrorDetector(Detector):
    """Detects tool spans that ended in error."""

    @property
    def name(self) -> str:
        return "tool_error_detector"

    @property
    def category(self) -> str:
        return "tool_error"

    def detect(self, context: DetectionContext) -> list[Finding]:
        findings: list[Finding] = []
        for span in context.spans:
            if span.kind == SpanKind.TOOL and span.has_error:
                findings.append(
                    Finding(
                        detector_name=self.name,
                        title="Tool execution error",
                        description=(
                            f"Tool span '{span.name}' ended with error status. "
                            "This may indicate a downstream service failure, invalid arguments, or timeout."
                        ),
                        severity=Severity.HIGH,
                        span_ids=[span.span_id],
                        evidence={
                            "span_name": span.name,
                            "tool_name": span.attributes.get("tool_name", "unknown"),
                            "span_status": span.status,
                            "duration_ms": span.duration_ms,
                            "attributes": span.attributes,
                        },
                        confidence="HIGH",
                        limitations=(
                            "Does not identify root cause of the tool failure; only reports that the tool span failed."
                        ),
                        recommended_actions=[
                            "Inspect tool span attributes for error details",
                            "Check the downstream service health",
                            "Verify tool input arguments match the expected schema",
                        ],
                        category=self.category,
                    )
                )
        return findings
