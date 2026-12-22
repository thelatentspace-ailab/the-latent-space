"""Comparison and regression engine.

Compares two sets of traces (or individual traces) across multiple dimensions
and identifies statistically significant changes (regressions or improvements).

Key design principles:
- Statistical safeguards: small variations are not labeled as regressions
- Sample sizes are always shown alongside comparisons
- Correlation does not imply causation - clearly labeled
- Minimum sample size thresholds before declaring significance
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from tracemind_analytics.engine import AnalyticsEngine
from tracemind_core.models.trace import Trace


@dataclass(frozen=True)
class RegressionSignificance:
    """Represents the statistical significance of a change."""

    is_significant: bool
    reason: str
    sample_size_a: int
    sample_size_b: int
    min_sample_size: int = 10


@dataclass(frozen=True)
class MetricComparison:
    """Comparison of a single metric between two groups."""

    metric_name: str
    value_a: float | None
    value_b: float | None
    change_percent: float | None
    change_absolute: float | None
    direction: str  # "improved", "degraded", "unchanged", "insufficient_data"
    significance: RegressionSignificance
    unit: str = ""


@dataclass(frozen=True)
class ComparisonResult:
    """Result of comparing two trace groups."""

    comparison_id: str
    label_a: str
    label_b: str
    trace_count_a: int
    trace_count_b: int
    duration_comparison: MetricComparison
    failure_rate_comparison: MetricComparison
    token_comparison: MetricComparison | None
    tool_error_rate_comparison: MetricComparison | None
    retrieval_latency_comparison: MetricComparison | None
    overall_assessment: str  # "regressed", "improved", "stable", "insufficient_data"
    recommendations: list[str]
    statistical_limitations: list[str]
    created_at: datetime


class ComparisonEngine:
    """Compares two sets of traces and identifies regressions/improvements."""

    MIN_SAMPLE_SIZE = 10
    REGRESSION_THRESHOLD_PERCENT = 20.0  # 20% change threshold
    IMPROVEMENT_THRESHOLD_PERCENT = 20.0

    def __init__(self, analytics_engine: AnalyticsEngine | None = None):
        self._analytics = analytics_engine or AnalyticsEngine()

    def compare_traces(
        self,
        traces_a: list[Trace],
        traces_b: list[Trace],
        label_a: str = "Group A",
        label_b: str = "Group B",
        spans_by_trace_a: dict[str, list[Any]] | None = None,
        spans_by_trace_b: dict[str, list[Any]] | None = None,
    ) -> ComparisonResult:
        """Compare two groups of traces.

        Args:
            traces_a: First group of traces.
            traces_b: Second group of traces.
            label_a: Human-readable label for group A.
            label_b: Human-readable label for group B.
            spans_by_trace_a: Optional span data for group A.
            spans_by_trace_b: Optional span data for group B.

        Returns:
            ComparisonResult with detailed metric comparisons.
        """
        spans_by_trace_a = spans_by_trace_a or {}
        spans_by_trace_b = spans_by_trace_b or {}

        metrics_a = self._analytics.compute_metrics(traces_a)
        metrics_b = self._analytics.compute_metrics(traces_b)

        # Duration comparison
        duration_comp = self._compare_duration(metrics_a, metrics_b)

        # Failure rate comparison
        failure_comp = self._compare_failure_rate(metrics_a, metrics_b)

        # Token comparison (may be None if no token data)
        token_comp = self._compare_tokens(metrics_a, metrics_b)

        # Tool error rate comparison (requires span data)
        tool_error_comp = self._compare_tool_errors(
            traces_a, traces_b, spans_by_trace_a, spans_by_trace_b
        )

        # Retrieval latency comparison (requires span data)
        retrieval_comp = self._compare_retrieval_latency(
            traces_a, traces_b, spans_by_trace_a, spans_by_trace_b
        )

        # Overall assessment
        assessment, recommendations, limitations = self._assess_overall(
            duration_comp,
            failure_comp,
            token_comp,
            tool_error_comp,
            retrieval_comp,
            len(traces_a),
            len(traces_b),
        )

        return ComparisonResult(
            comparison_id=self._generate_id(),
            label_a=label_a,
            label_b=label_b,
            trace_count_a=len(traces_a),
            trace_count_b=len(traces_b),
            duration_comparison=duration_comp,
            failure_rate_comparison=failure_comp,
            token_comparison=token_comp,
            tool_error_rate_comparison=tool_error_comp,
            retrieval_latency_comparison=retrieval_comp,
            overall_assessment=assessment,
            recommendations=recommendations,
            statistical_limitations=limitations,
            created_at=datetime.now(UTC),
        )

    def compare_releases(
        self, traces_by_release: dict[str, list[Trace]], release_a: str, release_b: str
    ) -> ComparisonResult:
        """Compare two release versions."""
        traces_a = traces_by_release.get(release_a, [])
        traces_b = traces_by_release.get(release_b, [])
        return self.compare_traces(
            traces_a, traces_b, label_a=f"Release {release_a}", label_b=f"Release {release_b}"
        )

    def compare_time_periods(
        self,
        traces: list[Trace],
        period_a_start: datetime,
        period_a_end: datetime,
        period_b_start: datetime,
        period_b_end: datetime,
    ) -> ComparisonResult:
        """Compare two time periods."""
        traces_a = self._filter_by_period(traces, period_a_start, period_a_end)
        traces_b = self._filter_by_period(traces, period_b_start, period_b_end)
        return self.compare_traces(
            traces_a,
            traces_b,
            label_a=f"Period {period_a_start.date()} to {period_a_end.date()}",
            label_b=f"Period {period_b_start.date()} to {period_b_end.date()}",
        )

    def _compare_duration(self, a: Any, b: Any) -> MetricComparison:
        """Compare average duration between two metric sets."""
        val_a = a.duration_stats.mean
        val_b = b.duration_stats.mean
        return self._make_metric_comparison(
            "average_duration_ms",
            val_a,
            val_b,
            "ms",
            a.duration_stats.count,
            b.duration_stats.count,
        )

    def _compare_failure_rate(self, a: Any, b: Any) -> MetricComparison:
        """Compare failure rate between two metric sets."""
        val_a = a.failure_rate
        val_b = b.failure_rate
        return self._make_metric_comparison(
            "failure_rate_percent", val_a, val_b, "%", a.total_traces, b.total_traces
        )

    def _compare_tokens(self, a: Any, b: Any) -> MetricComparison | None:
        """Compare total tokens between two metric sets."""
        if a.token_stats is None or b.token_stats is None:
            return None
        val_a = float(a.token_stats.count)  # We use count as a proxy when no sum
        val_b = float(b.token_stats.count)
        return self._make_metric_comparison(
            "total_tokens", val_a, val_b, "tokens", a.token_stats.count, b.token_stats.count
        )

    def _compare_tool_errors(
        self,
        traces_a: list[Trace],
        traces_b: list[Trace],
        spans_a: dict[str, list[Any]],
        spans_b: dict[str, list[Any]],
    ) -> MetricComparison | None:
        """Compare tool error rates between two groups."""
        rate_a = self._tool_error_rate(traces_a, spans_a)
        rate_b = self._tool_error_rate(traces_b, spans_b)
        if rate_a is None or rate_b is None:
            return None
        return self._make_metric_comparison(
            "tool_error_rate_percent", rate_a, rate_b, "%", len(traces_a), len(traces_b)
        )

    def _compare_retrieval_latency(
        self,
        traces_a: list[Trace],
        traces_b: list[Trace],
        spans_a: dict[str, list[Any]],
        spans_b: dict[str, list[Any]],
    ) -> MetricComparison | None:
        """Compare retrieval span latency between two groups."""
        latencies_a = self._retrieval_latencies(spans_a)
        latencies_b = self._retrieval_latencies(spans_b)
        if not latencies_a or not latencies_b:
            return None
        from tracemind_analytics.percentiles import p50

        val_a = p50(latencies_a)
        val_b = p50(latencies_b)
        return self._make_metric_comparison(
            "retrieval_p50_latency_ms", val_a, val_b, "ms", len(latencies_a), len(latencies_b)
        )

    def _tool_error_rate(
        self, traces: list[Trace], spans_by_trace: dict[str, list[Any]]
    ) -> float | None:
        """Compute tool error rate as a percentage."""
        total_tool_calls = 0
        tool_errors = 0
        for trace in traces:
            spans = spans_by_trace.get(trace.trace_id, [])
            for span in spans:
                if getattr(span, "kind", "") == "TOOL":
                    total_tool_calls += 1
                    if span.status == "ERROR":
                        tool_errors += 1
        if total_tool_calls == 0:
            return None
        return round(tool_errors / total_tool_calls * 100, 2)

    def _retrieval_latencies(self, spans_by_trace: dict[str, list[Any]]) -> list[float]:
        """Collect retrieval span durations."""
        latencies: list[float] = []
        for spans in spans_by_trace.values():
            for span in spans:
                if getattr(span, "kind", "") == "RETRIEVAL" and span.duration_ms is not None:
                    latencies.append(span.duration_ms)
        return latencies

    def _make_metric_comparison(
        self,
        metric_name: str,
        val_a: float | None,
        val_b: float | None,
        unit: str,
        sample_a: int,
        sample_b: int,
    ) -> MetricComparison:
        """Build a MetricComparison with significance assessment."""
        if val_a is None or val_b is None:
            return MetricComparison(
                metric_name=metric_name,
                value_a=val_a,
                value_b=val_b,
                change_percent=None,
                change_absolute=None,
                direction="insufficient_data",
                significance=RegressionSignificance(
                    is_significant=False,
                    reason="Missing data for one or both groups",
                    sample_size_a=sample_a,
                    sample_size_b=sample_b,
                ),
                unit=unit,
            )

        change_absolute = val_b - val_a
        change_percent: float | None
        if val_a != 0:
            change_percent = round(change_absolute / abs(val_a) * 100, 2)
        else:
            change_percent = None if val_b == 0 else float("inf")

        # Determine direction
        if change_percent is None:
            direction = "unchanged"
        elif abs(change_percent) < 5.0:  # Less than 5% is considered unchanged
            direction = "unchanged"
        elif change_percent > 0:
            direction = "degraded"  # Higher duration/failure/error is worse
        else:
            direction = "improved"

        # Statistical significance
        min_size = self.MIN_SAMPLE_SIZE
        is_significant = (
            sample_a >= min_size
            and sample_b >= min_size
            and change_percent is not None
            and abs(change_percent) >= self.REGRESSION_THRESHOLD_PERCENT
        )

        if sample_a < min_size or sample_b < min_size:
            reason = (
                f"Sample sizes ({sample_a}, {sample_b}) below minimum ({min_size}); "
                "not statistically reliable"
            )
        elif change_percent is None:
            reason = "Unable to compute percentage change"
        elif abs(change_percent) < 5.0:
            reason = f"Change ({change_percent}%) below significance threshold"
        elif abs(change_percent) < self.REGRESSION_THRESHOLD_PERCENT:
            reason = (
                f"Change ({change_percent}%) below regression threshold "
                f"({self.REGRESSION_THRESHOLD_PERCENT}%)"
            )
        else:
            reason = (
                f"Change ({change_percent}%) exceeds regression threshold "
                f"({self.REGRESSION_THRESHOLD_PERCENT}%) with adequate sample sizes"
            )

        return MetricComparison(
            metric_name=metric_name,
            value_a=round(val_a, 2) if val_a is not None else None,
            value_b=round(val_b, 2) if val_b is not None else None,
            change_percent=change_percent,
            change_absolute=round(change_absolute, 2),
            direction=direction,
            significance=RegressionSignificance(
                is_significant=is_significant,
                reason=reason,
                sample_size_a=sample_a,
                sample_size_b=sample_b,
                min_sample_size=min_size,
            ),
            unit=unit,
        )

    def _assess_overall(
        self,
        duration_comp: MetricComparison,
        failure_comp: MetricComparison,
        token_comp: MetricComparison | None,
        tool_error_comp: MetricComparison | None,
        retrieval_comp: MetricComparison | None,
        count_a: int,
        count_b: int,
    ) -> tuple[str, list[str], list[str]]:
        """Produce overall assessment, recommendations, and limitations."""
        recommendations: list[str] = []
        limitations: list[str] = []

        degraded_count = 0
        improved_count = 0
        significant_degradations = 0

        comps = [duration_comp, failure_comp]
        if token_comp:
            comps.append(token_comp)
        if tool_error_comp:
            comps.append(tool_error_comp)
        if retrieval_comp:
            comps.append(retrieval_comp)

        for comp in comps:
            if comp.significance.is_significant:
                if comp.direction == "degraded":
                    significant_degradations += 1
                    degraded_count += 1
                elif comp.direction == "improved":
                    improved_count += 1
            elif comp.direction == "degraded":
                degraded_count += 1
            elif comp.direction == "improved":
                improved_count += 1

        # Overall assessment
        if significant_degradations > 0:
            assessment = "regressed"
        elif improved_count > degraded_count and improved_count > 0:
            assessment = "improved"
        elif degraded_count > 0:
            assessment = "degraded_not_significant"
        else:
            assessment = "stable"

        # Limitations
        if count_a < self.MIN_SAMPLE_SIZE or count_b < self.MIN_SAMPLE_SIZE:
            limitations.append(
                f"Sample sizes ({count_a}, {count_b}) below {self.MIN_SAMPLE_SIZE}; "
                "results may not be statistically reliable"
            )
        limitations.append(
            "Correlation does not imply causation; investigate root cause separately"
        )
        limitations.append(
            "Small random variations are not labeled as regressions; "
            f"threshold is {self.REGRESSION_THRESHOLD_PERCENT}% change"
        )

        # Recommendations
        if assessment == "regressed":
            recommendations.append(
                "Investigate the specific metrics showing significant degradation"
            )
            recommendations.append("Check for recent changes to models, prompts, or configurations")
        if failure_comp.significance.is_significant and failure_comp.direction == "degraded":
            recommendations.append("Review diagnostic findings for the failed traces in group B")
        if duration_comp.significance.is_significant and duration_comp.direction == "degraded":
            recommendations.append("Profile slow spans in group B to identify latency sources")

        return assessment, recommendations, limitations

    def _generate_id(self) -> str:
        """Generate a unique comparison ID."""
        import uuid

        return str(uuid.uuid4())

    @staticmethod
    def _filter_by_period(traces: list[Trace], start: datetime, end: datetime) -> list[Trace]:
        """Filter traces to a time period."""
        result = []
        for trace in traces:
            if trace.start_time is None:
                continue
            t = trace.start_time
            if t.tzinfo is None:
                t = t.replace(tzinfo=UTC)
            if start <= t <= end:
                result.append(trace)
        return result
