"""Benchmark suite runner script."""

from __future__ import annotations

import sys
from pathlib import Path

_ROOT = Path(__file__).resolve().parents[1]
for _src in (
    _ROOT / "packages" / "core" / "src",
    _ROOT / "packages" / "ingestion" / "src",
    _ROOT / "packages" / "storage" / "src",
    _ROOT / "packages" / "trace_engine" / "src",
    _ROOT / "packages" / "diagnostics" / "src",
    _ROOT / "packages" / "analytics" / "src",
    _ROOT / "packages" / "comparison" / "src",
    _ROOT / "packages" / "evaluation" / "src",
):
    if str(_src) not in sys.path:
        sys.path.insert(0, str(_src))

from tracemind_evaluation import BenchmarkRunner  # noqa: E402


def main() -> int:
    """Run the full benchmark suite and print results."""
    runner = BenchmarkRunner()
    results = runner.run_all()
    summary = runner.summary(results)

    print("=" * 60)
    print("TraceMind Benchmark Suite Results")
    print("=" * 60)
    print()

    for r in results:
        status = "PASS" if r.passed else "FAIL"
        print(f"[{status}] {r.scenario_id} - {r.scenario_title}")
        print(f"    Expected: {r.expected_findings}")
        print(f"    Detected: {r.detected_findings}")
        if r.false_positives:
            print(f"    False Positives: {r.false_positives}")
        if r.false_negatives:
            print(f"    False Negatives: {r.false_negatives}")
        print(f"    Severity: expected={r.expected_severity}, detected={r.detected_severity}")
        print(f"    Time: {r.processing_time_ms}ms")
        print()

    print("-" * 60)
    print(f"Total scenarios: {summary['total_scenarios']}")
    print(f"Passed: {summary['passed']}")
    print(f"Failed: {summary['failed']}")
    print(f"Pass rate: {summary['pass_rate']}%")
    print(f"Precision: {summary['precision']}%")
    print(f"Recall: {summary['recall']}%")
    print(f"F1: {summary['f1']}%")
    print(f"False positives: {summary['false_positives']}")
    print(f"False negatives: {summary['false_negatives']}")
    print(f"Avg processing time: {summary['avg_processing_time_ms']}ms")
    print(f"Total processing time: {summary['total_processing_time_ms']}ms")
    print("-" * 60)

    # Exit with failure if any scenario failed
    if summary["failed"] > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
