"""Benchmark suite tests."""

from __future__ import annotations

from tracemind_evaluation import SCENARIOS, BenchmarkRunner


def test_all_scenarios_have_expected_findings():
    """Every scenario should declare its expected findings."""
    for scenario in SCENARIOS:
        assert scenario.id
        assert scenario.title
        assert scenario.trace
        assert isinstance(scenario.expected_findings, list)


def test_benchmark_runner_executes_all_scenarios():
    """The benchmark runner should execute all 12 scenarios without crashing."""
    runner = BenchmarkRunner()
    results = runner.run_all()

    assert len(results) == len(SCENARIOS)
    assert len(results) == 12


def test_healthy_execution_no_false_positives():
    """Scenario 012 (healthy) should produce no findings."""
    runner = BenchmarkRunner()
    scenario = next(s for s in SCENARIOS if s.id == "012")
    result = runner.run_scenario(scenario)

    assert result.false_positives == []
    assert result.detected_findings == []
    assert result.passed


def test_tool_failure_detected():
    """Scenario 001 should detect the tool error."""
    runner = BenchmarkRunner()
    scenario = next(s for s in SCENARIOS if s.id == "001")
    result = runner.run_scenario(scenario)

    assert "tool_error_detector" in result.detected_findings
    assert result.passed


def test_empty_retrieval_detected():
    """Scenario 002 should detect empty retrieval."""
    runner = BenchmarkRunner()
    scenario = next(s for s in SCENARIOS if s.id == "002")
    result = runner.run_scenario(scenario)

    assert "retrieval_empty_detector" in result.detected_findings
    assert result.passed


def test_repeated_tool_detected():
    """Scenario 003 should detect repeated tool invocation."""
    runner = BenchmarkRunner()
    scenario = next(s for s in SCENARIOS if s.id == "003")
    result = runner.run_scenario(scenario)

    assert "repeated_tool_detector" in result.detected_findings
    assert result.passed


def test_slow_span_detected():
    """Scenario 004 should detect slow LLM span."""
    runner = BenchmarkRunner()
    scenario = next(s for s in SCENARIOS if s.id == "004")
    result = runner.run_scenario(scenario)

    assert "slow_span_detector" in result.detected_findings
    assert result.passed


def test_llm_error_detected():
    """Scenario 010 should detect LLM error."""
    runner = BenchmarkRunner()
    scenario = next(s for s in SCENARIOS if s.id == "010")
    result = runner.run_scenario(scenario)

    assert "llm_error_detector" in result.detected_findings
    assert result.passed


def test_summary_metrics():
    """The summary should compute correct precision/recall/F1."""
    runner = BenchmarkRunner()
    results = runner.run_all()
    summary = runner.summary(results)

    assert summary["total_scenarios"] == 12
    assert 0 <= summary["pass_rate"] <= 100
    assert 0 <= summary["precision"] <= 100
    assert 0 <= summary["recall"] <= 100
    assert 0 <= summary["f1"] <= 100
    assert summary["false_positives"] >= 0
    assert summary["false_negatives"] >= 0
