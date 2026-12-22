"""Trace normalization: converts raw OTLP/OpenInference data into canonical domain models."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from tracemind_core.models.span import Span, SpanKind, SpanStatus
from tracemind_core.models.trace import Trace, TraceStatus


class NormalizedTrace:
    """Result of trace normalization."""

    def __init__(self, trace: Trace, spans: list[Span], warnings: list[str] | None = None):
        self.trace = trace
        self.spans = spans
        self.warnings = warnings or []


class TraceNormalizer:
    """Normalizes raw trace data into canonical Trace and Span domain models."""

    # OpenInference span kind mappings
    _OPENINFERENCE_KINDS = {
        "llm": SpanKind.LLM,
        "agent": SpanKind.AGENT,
        "tool": SpanKind.TOOL,
        "retriever": SpanKind.RETRIEVAL,
        "retrieval": SpanKind.RETRIEVAL,
        "embedding": SpanKind.EMBEDDING,
        "chain": SpanKind.CHAIN,
        "reranker": SpanKind.RETRIEVAL,
    }

    _OTEL_KINDS = {
        "internal": SpanKind.INTERNAL,
        "server": SpanKind.SERVER,
        "client": SpanKind.CLIENT,
        "producer": SpanKind.PRODUCER,
        "consumer": SpanKind.CONSUMER,
    }

    def normalize(
        self, trace_id: str, spans: list[dict[str, Any]], service_name: str = "unknown"
    ) -> NormalizedTrace:
        """Normalize a list of raw span dicts into canonical Span objects.

        Args:
            trace_id: The trace identifier.
            spans: Raw span dictionaries from OTLP or other sources.
            service_name: Name of the service producing the trace.

        Returns:
            NormalizedTrace containing the canonical Trace and Span list.
        """
        warnings: list[str] = []
        result_spans: list[Span] = []

        # Build span lookup by ID for parent resolution
        span_ids = {s.get("span_id", "") for s in spans if s.get("span_id")}

        for raw in spans:
            try:
                span = self._normalize_span(raw, trace_id, span_ids)
                if span is not None:
                    result_spans.append(span)
            except Exception as exc:  # noqa: BLE001 - graceful fallback per span
                warnings.append(f"Failed to normalize span {raw.get('span_id', 'unknown')}: {exc}")

        # Determine root span
        root_span_id = None
        for span in result_spans:
            if span.parent_span_id is None:
                root_span_id = span.span_id
                break

        if root_span_id is None and result_spans:
            warnings.append("No root span found (all spans have parents or missing parent IDs)")

        # Detect orphans
        for span in result_spans:
            if span.parent_span_id is not None and span.parent_span_id not in span_ids:
                warnings.append(
                    f"Span {span.span_id_short} has missing parent {span.parent_span_id[:16] if span.parent_span_id else 'unknown'}"
                )

        trace = Trace(
            trace_id=trace_id,
            root_span_id=root_span_id,
            service_name=service_name,
            status=TraceStatus.UNKNOWN,
        )

        return NormalizedTrace(trace=trace, spans=result_spans, warnings=warnings)

    def _normalize_span(
        self, raw: dict[str, Any], trace_id: str, all_span_ids: set[str]
    ) -> Span | None:
        """Normalize a single raw span dict into a Span domain model."""
        span_id = raw.get("span_id")
        if not span_id:
            return None

        name = raw.get("name", "unnamed_span")
        kind_raw = str(raw.get("kind", "INTERNAL")).upper()
        kind = self._OTEL_KINDS.get(
            kind_raw.lower(), self._OPENINFERENCE_KINDS.get(kind_raw.lower(), SpanKind.INTERNAL)
        )

        parent_id = raw.get("parent_span_id")

        start_time = self._parse_timestamp(raw.get("start_time"))
        end_time = raw.get("end_time")
        end_time_parsed = self._parse_timestamp(end_time) if end_time else None

        status_raw = str(raw.get("status", "UNSET")).upper()
        if status_raw not in {SpanStatus.OK, SpanStatus.ERROR, SpanStatus.UNSET}:
            status_raw = SpanStatus.UNSET

        attributes = raw.get("attributes", {}) or {}
        events = raw.get("events", []) or []
        resource_attributes = raw.get("resource_attributes", {}) or {}

        # Validate attributes are not excessively nested
        if self._has_excessive_nesting(attributes):
            attributes = {"_redacted": "attributes_exceeded_nesting_limit"}

        duration_ms = None
        if start_time and end_time_parsed:
            duration_ms = (end_time_parsed - start_time).total_seconds() * 1000

        return Span(
            span_id=str(span_id),
            trace_id=trace_id,
            parent_span_id=str(parent_id) if parent_id else None,
            name=str(name),
            kind=kind,
            start_time=start_time or datetime.now(UTC),
            end_time=end_time_parsed,
            duration_ms=duration_ms,
            status=status_raw,
            attributes=attributes,
            events=events,
            resource_attributes=resource_attributes,
        )

    @staticmethod
    def _parse_timestamp(value: Any) -> datetime | None:
        """Parse a timestamp value into a timezone-aware datetime."""
        if value is None:
            return None
        if isinstance(value, datetime):
            if value.tzinfo is None:
                return value.replace(tzinfo=UTC)
            return value
        if isinstance(value, (int, float)):
            # Assume milliseconds since epoch
            return datetime.fromtimestamp(value / 1000, tz=UTC)
        if isinstance(value, str):
            try:
                dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
                if dt.tzinfo is None:
                    return dt.replace(tzinfo=UTC)
                return dt
            except ValueError:
                return None
        return None

    @staticmethod
    def _has_excessive_nesting(obj: Any, max_depth: int = 5, current_depth: int = 0) -> bool:
        """Check if a nested object exceeds maximum allowed depth."""
        if current_depth > max_depth:
            return True
        if isinstance(obj, dict):
            return any(
                TraceNormalizer._has_excessive_nesting(v, max_depth, current_depth + 1)
                for v in obj.values()
            )
        if isinstance(obj, list):
            return any(
                TraceNormalizer._has_excessive_nesting(item, max_depth, current_depth + 1)
                for item in obj
            )
        return False
