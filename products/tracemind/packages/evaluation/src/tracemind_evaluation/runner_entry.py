"""Benchmark runner entry point."""

from tracemind_evaluation.runner import BenchmarkRunner

if __name__ == "__main__":
    runner = BenchmarkRunner()
    results = runner.run_all()
    summary = runner.summary(results)

    print(f"Benchmark suite: {summary['passed']}/{summary['total_scenarios']} passed")
    print(f"Precision: {summary['precision']}%, Recall: {summary['recall']}%, F1: {summary['f1']}%")
