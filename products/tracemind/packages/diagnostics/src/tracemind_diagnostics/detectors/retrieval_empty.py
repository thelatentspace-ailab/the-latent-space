"""Detector for empty retrieval results."""

from __future__ import annotations

from tracemind_core.models.finding import Finding, Severity
from tracemind_core.models.span import SpanKind

from tracemind_diagnostics.detector import DetectionContext, Detector


class RetrievalEmptyDetector(Detector):
    """Detects retrieval spans that returned no results."""

    @property
    def name(self) -> str:
        return "retrieval_empty_detector"

    @property
    def category(self) -> str:
        return "retrieval_empty"

    def detect(self, context: DetectionContext) -> list[Finding]:
        findings: list[Finding] = []
        for span in context.spans:
            if span.kind == SpanKind.RETRIEVAL:
                result_count = span.attributes.get("retrieval_count", 0)
                if result_count == 0 or result_count is None:
                    findings.append(
                        Finding(
                            detector_name=self.name,
                            title="Empty retrieval results",
                            description=(
                                f"Retrieval span '{span.name}' returned no results. "
                                "The agent may be operating without relevant context."
                            ),
                            severity=Severity.MEDIUM,
                            span_ids=[span.span_id],
                            evidence={
                                "span_name": span.name,
                                "retrieval_count": result_count,
                                "query": span.attributes.get("query", "unknown"),
                                "duration_ms": span.duration_ms,
                            },
                            confidence="HIGH",
                            limitations=(
                                "Empty retrieval may be intentional if no relevant documents exist."
                            ),
                            recommended_actions=[
                                "Verify the retrieval query is well-formed",
                                "Check the vector database for relevant documents",
                                "Consider expanding the search query or threshold",
                            ],
                            category=self.category,
                        )
                    )
        return findings
