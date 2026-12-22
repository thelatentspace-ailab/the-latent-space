"""Analytics engine: computes execution metrics and distributions."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from tracemind_core.models.trace import Trace

from tracemind_analytics.percentiles import p50, p95, p99


@dataclass(frozen=True)
class DistributionStats:
    """Statistical distribution for a set of numeric values."""

    count: int
    min: float | None
    max: float | None
    mean: float | None
    p50: float | None
    p95: float | None
    p99: float | None

    @classmethod
    def from_values(cls, values: Sequence[float]) -> DistributionStats:
        """Build stats from a sequence of values."""
        if not values:
            return cls(count=0, min=None, max=None, mean=None, p50=None, p95=None, p99=None)
        return cls(
            count=len(values),
            min=min(values),
            max=max(values),
            mean=sum(values) / len(values),
            p50=p50(values),
            p95=p95(values),
            p99=p99(values),
        )


@dataclass(frozen=True)
class TraceMetrics:
    """Aggregate metrics for a set of traces."""

    total_traces: int
    successful_traces: int
    failed_traces: int
    cancelled_traces: int
    unknown_status_traces: int
    failure_rate: float
    success_rate: float
    duration_stats: DistributionStats
    token_stats: DistributionStats | None
    by_status: dict[str, int]
    by_service: dict[str, int]
    by_environment: dict[str, int]
    by_release: dict[str, int]
    by_hour: dict[str, int]  # ISO hour -> count
    sample_size_warning: str | None


@dataclass(frozen=True)
class ModelStats:
    """Per-model statistics."""

    model: str
    invocation_count: int
    error_count: int
    error_rate: float
    avg_duration_ms: float | None
    p95_duration_ms: float | None
    total_tokens: int | None
    avg_tokens: float | None


@dataclass(frozen=True)
class ToolStats:
    """Per-tool statistics."""

    tool: str
    invocation_count: int
    error_count: int
    error_rate: float
    avg_duration_ms: float | None


@dataclass(frozen=True)
class FailureCategoryStats:
    """Failure category distribution."""

    category: str
    count: int
    percentage: float


class AnalyticsEngine:
    """Computes analytics metrics from traces."""

    MIN_SAMPLE_SIZE_WARNING = 10

    def compute_metrics(
        self,
        traces: list[Trace],
        *,
        start_after: datetime | None = None,
        start_before: datetime | None = None,
    ) -> TraceMetrics:
        """Compute aggregate metrics for the given traces.

        Args:
            traces: List of traces to analyze.
            start_after: Filter traces starting after this time (inclusive).
            start_before: Filter traces starting before this time (inclusive).

        Returns:
            TraceMetrics with computed aggregates.
        """
        filtered = self._filter_by_time(traces, start_after, start_before)

        total = len(filtered)
        status_counts: dict[str, int] = defaultdict(int)
        service_counts: dict[str, int] = defaultdict(int)
        environment_counts: dict[str, int] = defaultdict(int)
        release_counts: dict[str, int] = defaultdict(int)
        hour_counts: dict[str, int] = defaultdict(int)

        durations: list[float] = []
        tokens: list[int] = []

        successful = 0
        failed = 0
        cancelled = 0
        unknown = 0

        for trace in filtered:
            status = trace.status
            status_counts[status] += 1

            if status == "OK":
                successful += 1
            elif status == "ERROR":
                failed += 1
            elif status == "CANCELLED":
                cancelled += 1
            else:
                unknown += 1

            service_counts[trace.service_name] += 1
            environment_counts[trace.environment] += 1
            if trace.release:
                release_counts[trace.release] += 1

            if trace.start_time:
                hour_key = trace.start_time.astimezone(UTC).strftime("%Y-%m-%dT%H:00")
                hour_counts[hour_key] += 1

            if trace.duration_ms is not None:
                durations.append(trace.duration_ms)

            # Token consumption from metadata if available
            token_val = trace.metadata.get("token_count") or trace.metadata.get("total_tokens")
            if isinstance(token_val, (int, float)):
                tokens.append(int(token_val))

        duration_stats = DistributionStats.from_values(durations)
        token_stats = DistributionStats.from_values(tokens) if tokens else None

        failure_rate = (failed / total * 100) if total else 0.0
        success_rate = (successful / total * 100) if total else 0.0

        sample_warning = None
        if total < self.MIN_SAMPLE_SIZE_WARNING and total > 0:
            sample_warning = (
                f"Sample size ({total}) is below {self.MIN_SAMPLE_SIZE_WARNING}; "
                "metrics may not be statistically reliable."
            )

        return TraceMetrics(
            total_traces=total,
            successful_traces=successful,
            failed_traces=failed,
            cancelled_traces=cancelled,
            unknown_status_traces=unknown,
            failure_rate=round(failure_rate, 2),
            success_rate=round(success_rate, 2),
            duration_stats=duration_stats,
            token_stats=token_stats,
            by_status=dict(status_counts),
            by_service=dict(service_counts),
            by_environment=dict(environment_counts),
            by_release=dict(release_counts),
            by_hour=dict(sorted(hour_counts.items())),
            sample_size_warning=sample_warning,
        )

    def model_statistics(self, traces: list[Trace]) -> list[ModelStats]:
        """Compute per-model statistics from trace metadata.

        Looks for model information in trace metadata under keys:
        - model
        - model_id
        - llm_model
        """
        model_data: dict[str, dict[str, Any]] = defaultdict(
            lambda: {"invocation_count": 0, "error_count": 0, "durations": [], "tokens": []}
        )

        for trace in traces:
            model = (
                trace.metadata.get("model")
                or trace.metadata.get("model_id")
                or trace.metadata.get("llm_model")
                or "unknown"
            )
            entry = model_data[model]
            entry["invocation_count"] += 1

            if trace.status == "ERROR":
                entry["error_count"] += 1

            if trace.duration_ms is not None:
                entry["durations"].append(trace.duration_ms)

            token_val = trace.metadata.get("token_count") or trace.metadata.get("total_tokens")
            if isinstance(token_val, (int, float)):
                entry["tokens"].append(int(token_val))

        results: list[ModelStats] = []
        for model, data in sorted(model_data.items()):
            invocations = data["invocation_count"]
            errors = data["error_count"]
            durations = data["durations"]
            tokens = data["tokens"]
            p95_duration = p95(durations) if durations else None

            results.append(
                ModelStats(
                    model=model,
                    invocation_count=invocations,
                    error_count=errors,
                    error_rate=round(errors / invocations * 100, 2) if invocations else 0.0,
                    avg_duration_ms=round(sum(durations) / len(durations), 2)
                    if durations
                    else None,
                    p95_duration_ms=round(p95_duration, 2) if p95_duration is not None else None,
                    total_tokens=sum(tokens) if tokens else None,
                    avg_tokens=round(sum(tokens) / len(tokens), 2) if tokens else None,
                )
            )

        return results

    def tool_statistics(
        self, traces: list[Trace], spans_by_trace: dict[str, list[Any]]
    ) -> list[ToolStats]:
        """Compute per-tool statistics from spans.

        Args:
            traces: List of traces (used for context).
            spans_by_trace: Mapping from trace_id to list of span objects.

        Returns:
            List of ToolStats sorted by invocation count descending.
        """
        tool_data: dict[str, dict[str, Any]] = defaultdict(
            lambda: {"invocation_count": 0, "error_count": 0, "durations": []}
        )

        for trace in traces:
            spans = spans_by_trace.get(trace.trace_id, [])
            for span in spans:
                # Only count tool-kind spans
                tool_name = span.attributes.get("tool_name") or span.name
                if not self._is_tool_span(span):
                    continue
                entry = tool_data[tool_name]
                entry["invocation_count"] += 1
                if span.status == "ERROR":
                    entry["error_count"] += 1
                if span.duration_ms is not None:
                    entry["durations"].append(span.duration_ms)

        results: list[ToolStats] = []
        for tool, data in sorted(
            tool_data.items(), key=lambda x: x[1]["invocation_count"], reverse=True
        ):
            invocations = data["invocation_count"]
            errors = data["error_count"]
            durations = data["durations"]

            results.append(
                ToolStats(
                    tool=tool,
                    invocation_count=invocations,
                    error_count=errors,
                    error_rate=round(errors / invocations * 100, 2) if invocations else 0.0,
                    avg_duration_ms=round(sum(durations) / len(durations), 2)
                    if durations
                    else None,
                )
            )

        return results

    def failure_category_distribution(self, traces: list[Trace]) -> list[FailureCategoryStats]:
        """Compute failure category distribution from trace metadata.

        Looks for failure_category in trace metadata or derives from status.
        """
        category_counts: dict[str, int] = defaultdict(int)
        total_failed = 0

        for trace in traces:
            if trace.status == "ERROR":
                total_failed += 1
                category = trace.metadata.get("failure_category", "unknown_error")
                category_counts[str(category)] += 1

        results: list[FailureCategoryStats] = []
        for category, count in sorted(category_counts.items(), key=lambda x: x[1], reverse=True):
            results.append(
                FailureCategoryStats(
                    category=category,
                    count=count,
                    percentage=round(count / total_failed * 100, 2) if total_failed else 0.0,
                )
            )

        return results

    @staticmethod
    def _is_tool_span(span: Any) -> bool:
        """Return True if the span represents a tool execution."""
        return getattr(span, "kind", "") == "TOOL"

    @staticmethod
    def _filter_by_time(
        traces: list[Trace], start_after: datetime | None, start_before: datetime | None
    ) -> list[Trace]:
        """Filter traces by start time range."""
        result = []
        for trace in traces:
            if trace.start_time is None:
                continue
            trace_time = trace.start_time
            if trace_time.tzinfo is None:
                trace_time = trace_time.replace(tzinfo=UTC)
            if start_after is not None and trace_time < start_after:
                continue
            if start_before is not None and trace_time > start_before:
                continue
            result.append(trace)
        return result
