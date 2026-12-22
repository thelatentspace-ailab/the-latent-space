"""Tests for percentile calculations."""

from __future__ import annotations

from tracemind_analytics.percentiles import p50, p95, p99, percentile


def test_percentile_empty():
    assert percentile([], 50) is None


def test_percentile_single():
    assert percentile([42], 50) == 42


def test_percentile_median_odd():
    assert percentile([1, 2, 3, 4, 5], 50) == 3


def test_percentile_median_even():
    # Nearest-rank: ceil(0.5 * 4) = 2 -> sorted[1] = 2
    assert percentile([1, 2, 3, 4], 50) == 2


def test_percentile_p95():
    values = list(range(1, 101))  # 1..100
    # ceil(0.95 * 100) = 95 -> sorted[94] = 95
    assert p95(values) == 95


def test_percentile_p99():
    values = list(range(1, 101))
    # ceil(0.99 * 100) = 99 -> sorted[98] = 99
    assert p99(values) == 99


def test_percentile_p0():
    assert percentile([1, 2, 3], 0) == 1


def test_percentile_p100():
    assert percentile([1, 2, 3], 100) == 3


def test_percentile_invalid():
    import pytest

    with pytest.raises(ValueError):
        percentile([1, 2, 3], 101)

    with pytest.raises(ValueError):
        percentile([1, 2, 3], -1)


def test_p50_p95_p99_aliases():
    values = [10, 20, 30, 40, 50]
    assert p50(values) == percentile(values, 50)
    assert p95(values) == percentile(values, 95)
    assert p99(values) == percentile(values, 99)
