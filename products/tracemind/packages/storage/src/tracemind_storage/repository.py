"""Trace repository: persistence layer for traces and spans."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import selectinload
from tracemind_core.models.span import Span
from tracemind_core.models.trace import Trace

from tracemind_storage.database import Database
from tracemind_storage.models import SpanORM, TraceORM


class TraceRepository:
    """Repository for persisting and retrieving traces and spans."""

    def __init__(self, database: Database):
        self._db = database

    def save_trace(self, trace: Trace, spans: list[Span]) -> str:
        """Persist a trace and its spans. Returns the internal database ID."""
        with self._db.get_session() as session:
            trace_orm = TraceORM(
                trace_id=trace.trace_id,
                root_span_id=trace.root_span_id,
                start_time=trace.start_time,
                end_time=trace.end_time,
                duration_ms=trace.duration_ms,
                status=trace.status,
                service_name=trace.service_name,
                environment=trace.environment,
                release=trace.release,
                metadata_json=trace.metadata,
            )
            session.add(trace_orm)
            session.flush()

            for span in spans:
                span_orm = SpanORM(
                    span_id=span.span_id,
                    trace_id=trace.trace_id,
                    parent_span_id=span.parent_span_id,
                    name=span.name,
                    kind=span.kind,
                    start_time=span.start_time,
                    end_time=span.end_time,
                    duration_ms=span.duration_ms,
                    status=span.status,
                    attributes_json=span.attributes,
                    events_json=span.events,
                    resource_attributes_json=span.resource_attributes,
                )
                session.add(span_orm)

            session.commit()
            return trace_orm.id

    def get_trace(self, trace_id: str) -> tuple[Trace, list[Span]] | None:
        """Retrieve a trace and its spans by trace_id."""
        with self._db.get_session() as session:
            stmt = (
                select(TraceORM)
                .where(TraceORM.trace_id == trace_id)
                .options(selectinload(TraceORM.spans))
            )
            result = session.execute(stmt)
            trace_orm = result.scalar_one_or_none()
            if trace_orm is None:
                return None

            return self._to_domain(trace_orm)

    def list_traces(
        self,
        *,
        limit: int = 50,
        offset: int = 0,
        service_name: str | None = None,
        status: str | None = None,
        start_after: datetime | None = None,
        start_before: datetime | None = None,
    ) -> list[Trace]:
        """List traces with optional filtering and pagination."""
        with self._db.get_session() as session:
            stmt = select(TraceORM)
            if service_name:
                stmt = stmt.where(TraceORM.service_name == service_name)
            if status:
                stmt = stmt.where(TraceORM.status == status)
            if start_after:
                stmt = stmt.where(TraceORM.start_time >= start_after)
            if start_before:
                stmt = stmt.where(TraceORM.start_time <= start_before)
            stmt = stmt.order_by(TraceORM.start_time.desc()).offset(offset).limit(limit)
            result = session.execute(stmt)
            traces_orm = result.scalars().all()
            return [self._trace_orm_to_domain(t) for t in traces_orm]

    def delete_trace(self, trace_id: str) -> bool:
        """Delete a trace and all its spans. Returns True if deleted."""
        with self._db.get_session() as session:
            stmt = select(TraceORM).where(TraceORM.trace_id == trace_id)
            result = session.execute(stmt)
            trace_orm = result.scalar_one_or_none()
            if trace_orm is None:
                return False
            session.delete(trace_orm)
            session.commit()
            return True

    def count_traces(self) -> int:
        """Return total trace count."""
        with self._db.get_session() as session:
            stmt = select(TraceORM)
            result = session.execute(stmt)
            return len(result.scalars().all())

    def _to_domain(self, trace_orm: TraceORM) -> tuple[Trace, list[Span]]:
        """Convert ORM objects to domain models."""
        trace = Trace(
            trace_id=trace_orm.trace_id,
            root_span_id=trace_orm.root_span_id,
            start_time=trace_orm.start_time,
            end_time=trace_orm.end_time,
            duration_ms=trace_orm.duration_ms,
            status=trace_orm.status,
            service_name=trace_orm.service_name,
            environment=trace_orm.environment,
            release=trace_orm.release,
            metadata=trace_orm.metadata_json,
        )
        spans = [
            Span(
                span_id=s.span_id,
                trace_id=s.trace_id,
                parent_span_id=s.parent_span_id,
                name=s.name,
                kind=s.kind,
                start_time=s.start_time,
                end_time=s.end_time,
                duration_ms=s.duration_ms,
                status=s.status,
                attributes=s.attributes_json or {},
                events=s.events_json or [],
                resource_attributes=s.resource_attributes_json or {},
            )
            for s in trace_orm.spans
        ]
        return trace, spans

    def _trace_orm_to_domain(self, trace_orm: TraceORM) -> Trace:
        """Convert a TraceORM (without spans) to a Trace domain model."""
        return Trace(
            trace_id=trace_orm.trace_id,
            root_span_id=trace_orm.root_span_id,
            start_time=trace_orm.start_time,
            end_time=trace_orm.end_time,
            duration_ms=trace_orm.duration_ms,
            status=trace_orm.status,
            service_name=trace_orm.service_name,
            environment=trace_orm.environment,
            release=trace_orm.release,
            metadata=trace_orm.metadata_json,
        )
