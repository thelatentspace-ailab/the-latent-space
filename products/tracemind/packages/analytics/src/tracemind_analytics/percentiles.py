"""Mathematically correct percentile calculations.

Implements the nearest-rank method (also known as the inclusive method) for
computing percentiles, which is the standard for latency reporting in
observability systems.
"""

from __future__ import annotations

from collections.abc import Sequence


def percentile(values: Sequence[float], p: float) -> float | None:
    """Compute the p-th percentile using the nearest-rank method.

    Args:
        values: Sequence of numeric values. Must be non-empty.
        p: Percentile in range [0, 100].

    Returns:
        The percentile value, or None if the input is empty.

    Raises:
        ValueError: If p is outside [0, 100].
    """
    if not values:
        return None

    if not 0 <= p <= 100:
        raise ValueError(f"Percentile must be in [0, 100], got {p}")

    sorted_values = sorted(values)
    n = len(sorted_values)

    # Nearest-rank method: rank = ceil(p/100 * n), 1-indexed
    import math

    rank = math.ceil(p / 100.0 * n)
    # Clamp to valid range
    rank = max(1, min(rank, n))

    return sorted_values[rank - 1]


def p50(values: Sequence[float]) -> float | None:
    """Compute the 50th percentile (median)."""
    return percentile(values, 50)


def p95(values: Sequence[float]) -> float | None:
    """Compute the 95th percentile."""
    return percentile(values, 95)


def p99(values: Sequence[float]) -> float | None:
    """Compute the 99th percentile."""
    return percentile(values, 99)
