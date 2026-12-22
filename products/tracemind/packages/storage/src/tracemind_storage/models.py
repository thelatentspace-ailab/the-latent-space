"""SQLAlchemy ORM models for trace storage."""

from __future__ import annotations

from datetime import datetime
from typing import Any
from uuid import uuid4

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Index, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy models."""


class TraceORM(Base):
    """ORM model for persisted traces."""

    __tablename__ = "traces"
    __table_args__ = (
        Index("ix_traces_trace_id", "trace_id", unique=True),
        Index("ix_traces_service_name", "service_name"),
        Index("ix_traces_status", "status"),
        Index("ix_traces_start_time", "start_time"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    trace_id: Mapped[str] = mapped_column(String(256), nullable=False, index=True)
    root_span_id: Mapped[str | None] = mapped_column(String(256), nullable=True)
    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="UNKNOWN")
    service_name: Mapped[str] = mapped_column(String(256), nullable=False, default="unknown")
    environment: Mapped[str] = mapped_column(String(64), nullable=False, default="development")
    release: Mapped[str | None] = mapped_column(String(128), nullable=True)
    metadata_json: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)

    spans: Mapped[list[SpanORM]] = relationship(
        "SpanORM", back_populates="trace", cascade="all, delete-orphan"
    )


class SpanORM(Base):
    """ORM model for persisted spans."""

    __tablename__ = "spans"
    __table_args__ = (
        Index("ix_spans_span_id", "span_id", unique=True),
        Index("ix_spans_trace_id", "trace_id"),
        Index("ix_spans_parent_span_id", "parent_span_id"),
        Index("ix_spans_kind", "kind"),
        Index("ix_spans_status", "status"),
        Index("ix_spans_start_time", "start_time"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    span_id: Mapped[str] = mapped_column(String(256), nullable=False, index=True)
    trace_id: Mapped[str] = mapped_column(
        String(256), ForeignKey("traces.trace_id"), nullable=False, index=True
    )
    parent_span_id: Mapped[str | None] = mapped_column(String(256), nullable=True)
    name: Mapped[str] = mapped_column(String(512), nullable=False)
    kind: Mapped[str] = mapped_column(String(64), nullable=False, default="INTERNAL")
    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="UNSET")
    attributes_json: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    events_json: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    resource_attributes_json: Mapped[dict[str, Any]] = mapped_column(
        JSON, nullable=False, default=dict
    )

    trace: Mapped[TraceORM] = relationship("TraceORM", back_populates="spans")
