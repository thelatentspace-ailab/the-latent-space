"""Evidence domain model for diagnostic traceability."""

from __future__ import annotations

from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


class EvidenceReference(BaseModel):
    """A reference to a specific piece of trace evidence."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    span_id: str = Field(description="Span ID containing the evidence")
    span_name: str = Field(description="Human-readable span name")
    event_index: int | None = Field(
        default=None, description="Event index within the span, if applicable"
    )
    attribute_key: str | None = Field(default=None, description="Attribute key, if applicable")
    description: str = Field(description="Description of what this evidence shows")


class Evidence(BaseModel):
    """Structured evidence supporting a diagnostic finding or hypothesis."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    evidence_id: str = Field(
        default_factory=lambda: str(uuid4()), description="Unique evidence identifier"
    )
    summary: str = Field(description="Human-readable evidence summary")
    references: list[EvidenceReference] = Field(
        default_factory=list, description="Specific span/event references"
    )
    raw_attributes: dict[str, Any] = Field(
        default_factory=dict, description="Relevant attribute values"
    )
    error_messages: list[str] = Field(
        default_factory=list, description="Error messages found in the evidence"
    )
    duration_comparison: dict[str, float] | None = Field(
        default=None, description="Duration comparisons (ms)"
    )

    def has_references(self) -> bool:
        """Return True if there is at least one evidence reference."""
        return len(self.references) > 0
