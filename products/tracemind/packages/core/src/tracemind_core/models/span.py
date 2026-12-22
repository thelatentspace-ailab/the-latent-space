"""Canonical span domain model."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


class SpanKind(str):
    """Span kind values per OpenTelemetry/OpenInference."""

    INTERNAL = "INTERNAL"
    SERVER = "SERVER"
    CLIENT = "CLIENT"
    PRODUCER = "PRODUCER"
    CONSUMER = "CONSUMER"
    LLM = "LLM"
    AGENT = "AGENT"
    TOOL = "TOOL"
    RETRIEVAL = "RETRIEVAL"
    EMBEDDING = "EMBEDDING"
    CHAIN = "CHAIN"


class SpanStatus(str):
    """Span status values."""

    UNSET = "UNSET"
    OK = "OK"
    ERROR = "ERROR"


class Span(BaseModel):
    """Canonical span representation.

    A span represents a single operation within a trace, with a name,
    kind, start/end times, status, attributes, events, and parent-child
    relationship to other spans.
    """

    model_config = ConfigDict(frozen=True, extra="forbid")

    span_id: str = Field(default_factory=lambda: str(uuid4()), description="Unique span identifier")
    trace_id: str = Field(description="ID of the parent trace")
    parent_span_id: str | None = Field(default=None, description="ID of the parent span, if any")
    name: str = Field(description="Human-readable span name")
    kind: str = Field(default=SpanKind.INTERNAL, description="Span kind")
    start_time: datetime = Field(default_factory=lambda: datetime.now(UTC))
    end_time: datetime | None = Field(default=None, description="When the span completed")
    duration_ms: float | None = Field(default=None, description="Duration in milliseconds")
    status: str = Field(default=SpanStatus.UNSET, description="Span execution status")
    attributes: dict[str, Any] = Field(default_factory=dict, description="Span attributes")
    events: list[dict[str, Any]] = Field(default_factory=list, description="Span events")
    resource_attributes: dict[str, Any] = Field(
        default_factory=dict, description="Resource attributes"
    )

    @property
    def is_root(self) -> bool:
        """Return True if this span has no parent."""
        return self.parent_span_id is None

    @property
    def duration_ms_computed(self) -> float | None:
        """Compute duration from start/end times if both are present."""
        if self.start_time is None or self.end_time is None:
            return None
        return (self.end_time - self.start_time).total_seconds() * 1000

    @property
    def has_error(self) -> bool:
        """Return True if the span status indicates an error."""
        return self.status == SpanStatus.ERROR

    @property
    def span_id_short(self) -> str:
        """Return a shortened span ID for display."""
        return self.span_id[:16] if self.span_id else ""

    def is_ai_span(self) -> bool:
        """Return True if this span is an AI-specific span kind."""
        return self.kind in {
            SpanKind.LLM,
            SpanKind.AGENT,
            SpanKind.TOOL,
            SpanKind.RETRIEVAL,
            SpanKind.EMBEDDING,
            SpanKind.CHAIN,
        }
