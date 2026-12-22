"""Canonical trace domain model."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


class TraceStatus(str):
    """Trace execution status values."""

    UNKNOWN = "UNKNOWN"
    OK = "OK"
    ERROR = "ERROR"
    TIMEOUT = "TIMEOUT"
    CANCELLED = "CANCELLED"


class Trace(BaseModel):
    """Canonical trace representation.

    A trace is a collection of spans that share a trace_id and represent
    a single logical execution (e.g., one user request handled by an AI agent).
    """

    model_config = ConfigDict(frozen=True, extra="forbid")

    trace_id: str = Field(
        default_factory=lambda: str(uuid4()), description="Unique trace identifier"
    )
    root_span_id: str | None = Field(default=None, description="ID of the root span")
    start_time: datetime = Field(default_factory=lambda: datetime.now(UTC))
    end_time: datetime | None = Field(default=None, description="When the trace completed")
    duration_ms: float | None = Field(default=None, description="Total duration in milliseconds")
    status: str = Field(default=TraceStatus.UNKNOWN, description="Overall trace status")
    service_name: str = Field(default="unknown", description="Service that produced the trace")
    environment: str = Field(default="development", description="Deployment environment")
    release: str | None = Field(default=None, description="Release version")
    metadata: dict[str, Any] = Field(default_factory=dict, description="Trace-level metadata")

    def mark_completed(self, status: str = TraceStatus.OK) -> Trace:
        """Return a copy of this trace with completion status set."""
        end = datetime.now(UTC)
        duration = (end - self.start_time).total_seconds() * 1000
        return Trace(
            trace_id=self.trace_id,
            root_span_id=self.root_span_id,
            start_time=self.start_time,
            end_time=end,
            duration_ms=duration,
            status=status,
            service_name=self.service_name,
            environment=self.environment,
            release=self.release,
            metadata=self.metadata,
        )

    def is_terminal(self) -> bool:
        """Return True if the trace has reached a terminal status."""
        return self.status in {
            TraceStatus.OK,
            TraceStatus.ERROR,
            TraceStatus.TIMEOUT,
            TraceStatus.CANCELLED,
        }

    @property
    def trace_id_short(self) -> str:
        """Return a shortened trace ID for display."""
        return self.trace_id[:16] if self.trace_id else ""
