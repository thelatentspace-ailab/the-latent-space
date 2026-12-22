"""Detector for repeated tool invocations."""

from __future__ import annotations

from collections import Counter

from tracemind_core.models.finding import Finding, Severity
from tracemind_core.models.span import SpanKind

from tracemind_diagnostics.detector import DetectionContext, Detector


class RepeatedToolDetector(Detector):
    """Detects tool names invoked more than a threshold number of times."""

    def __init__(self, threshold: int = 3):
        self._threshold = threshold

    @property
    def name(self) -> str:
        return "repeated_tool_detector"

    @property
    def category(self) -> str:
        return "repeated_tool"

    def detect(self, context: DetectionContext) -> list[Finding]:
        findings: list[Finding] = []
        tool_spans = [s for s in context.spans if s.kind == SpanKind.TOOL]
        tool_name_counts = Counter(s.attributes.get("tool_name", s.name) for s in tool_spans)

        for tool_name, count in tool_name_counts.items():
            if count > self._threshold:
                related_spans = [
                    s.span_id
                    for s in tool_spans
                    if s.attributes.get("tool_name", s.name) == tool_name
                ]
                findings.append(
                    Finding(
                        detector_name=self.name,
                        title=f"Repeated tool invocation: {tool_name}",
                        description=(
                            f"Tool '{tool_name}' was invoked {count} times (threshold: {self._threshold}). "
                            "This may indicate a retry loop, agent oscillation, or ineffective tool usage."
                        ),
                        severity=Severity.MEDIUM if count <= self._threshold * 2 else Severity.HIGH,
                        span_ids=related_spans,
                        evidence={
                            "tool_name": tool_name,
                            "invocation_count": count,
                            "threshold": self._threshold,
                            "span_ids": related_spans,
                        },
                        confidence="HIGH",
                        limitations=(
                            "Repeated invocations may be legitimate (e.g., pagination, retries). "
                            "Correlation with errors is needed to confirm a problem."
                        ),
                        recommended_actions=[
                            "Review agent reasoning between repeated invocations",
                            "Check if each invocation returns different results",
                            "Consider adding deduplication or circuit-breaking logic",
                        ],
                        category=self.category,
                    )
                )
        return findings
