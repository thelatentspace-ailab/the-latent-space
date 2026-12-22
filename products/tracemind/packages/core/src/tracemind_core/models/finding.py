"""Diagnostic finding domain model."""

from __future__ import annotations

from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


class Severity(str):
    """Finding severity levels."""

    INFO = "INFO"
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class Finding(BaseModel):
    """A structured diagnostic finding with supporting evidence.

    Each finding represents a single observation about a trace that may
    indicate a problem or noteworthy behavior. Findings are deterministic
    and must always reference supporting evidence.
    """

    model_config = ConfigDict(frozen=True, extra="forbid")

    finding_id: str = Field(
        default_factory=lambda: str(uuid4()), description="Unique finding identifier"
    )
    detector_name: str = Field(description="Name of the detector that produced this finding")
    title: str = Field(description="Short human-readable title")
    description: str = Field(description="Detailed description of the finding")
    severity: str = Field(default=Severity.MEDIUM, description="Severity level")
    span_ids: list[str] = Field(
        default_factory=list, description="Span IDs involved in this finding"
    )
    evidence: dict[str, Any] = Field(default_factory=dict, description="Supporting evidence data")
    confidence: str = Field(default="MEDIUM", description="Confidence level (LOW/MEDIUM/HIGH)")
    limitations: str = Field(default="", description="Known limitations of this finding")
    recommended_actions: list[str] = Field(default_factory=list, description="Suggested next steps")
    category: str = Field(
        default="general", description="Finding category (e.g., tool_error, retrieval_empty)"
    )

    def is_actionable(self) -> bool:
        """Return True if the finding severity warrants investigation."""
        return self.severity in {Severity.HIGH, Severity.CRITICAL}

    def has_evidence(self) -> bool:
        """Return True if the finding references at least one span."""
        return len(self.span_ids) > 0 or bool(self.evidence)
