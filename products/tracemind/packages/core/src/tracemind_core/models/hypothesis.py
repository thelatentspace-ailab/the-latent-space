"""Diagnostic hypothesis domain model."""

from __future__ import annotations

from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


class ConfidenceLevel(str):
    """Hypothesis confidence levels."""

    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class Hypothesis(BaseModel):
    """A ranked diagnostic hypothesis combining related findings.

    A hypothesis represents a proposed explanation for observed behavior,
    distinguishing between directly observed facts, correlated observations,
    and inferred causal relationships.
    """

    model_config = ConfigDict(frozen=True, extra="forbid")

    hypothesis_id: str = Field(
        default_factory=lambda: str(uuid4()), description="Unique hypothesis identifier"
    )
    title: str = Field(description="Short human-readable title")
    description: str = Field(description="Detailed hypothesis description")
    category: str = Field(description="Hypothesis category (e.g., tool_failure, retrieval_issue)")
    severity: str = Field(default="MEDIUM", description="Overall severity")
    confidence: str = Field(default=ConfidenceLevel.MEDIUM, description="Confidence level")
    supporting_findings: list[str] = Field(
        default_factory=list, description="Finding IDs that support this hypothesis"
    )
    evidence_span_ids: list[str] = Field(
        default_factory=list, description="Span IDs providing evidence"
    )
    alternative_hypotheses: list[str] = Field(
        default_factory=list, description="Alternative hypothesis IDs"
    )
    recommended_actions: list[str] = Field(
        default_factory=list, description="Suggested investigation steps"
    )
    limitations: str = Field(default="", description="Known limitations of this hypothesis")
    is_causal: bool = Field(
        default=False, description="Whether causality is directly observed or inferred"
    )

    def is_high_confidence(self) -> bool:
        """Return True if confidence is HIGH."""
        return self.confidence == ConfidenceLevel.HIGH
