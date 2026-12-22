# TraceMind Benchmark Scenarios

| ID | Title | Expected Finding | Expected Severity |
|----|-------|-----------------|-------------------|
| 001 | Tool Execution Exception | tool_error_detector | HIGH |
| 002 | Empty Retrieval Results | retrieval_empty_detector | MEDIUM |
| 003 | Repeated Tool Invocation | repeated_tool_detector | MEDIUM |
| 004 | LLM Timeout | slow_span_detector | MEDIUM |
| 005 | High Token Consumption | — | INFO |
| 006 | Latency Regression | slow_span_detector | HIGH |
| 007 | Missing Parent Span | — | INFO |
| 008 | Invalid Tool Arguments | tool_error_detector | HIGH |
| 009 | Excessive Agent Iterations | repeated_tool_detector | MEDIUM |
| 010 | Invalid Model Output | llm_error_detector | HIGH |
| 011 | Multiple Simultaneous Failures | tool_error_detector, retrieval_empty_detector | HIGH |
| 012 | Healthy Execution | — | INFO |

## Methodology

Each scenario uses a synthetic OpenTelemetry-compatible trace with known failure conditions. The benchmark runner:

1. Ingests the synthetic trace through the normal OpenTelemetry ingestion pipeline
2. Normalizes spans into canonical domain models
3. Reconstructs the execution graph
4. Runs all diagnostic detectors
5. Compares detected findings against expected ground truth

## Metrics

- **Precision**: % of detected findings that are correct
- **Recall**: % of expected findings that were detected
- **F1**: Harmonic mean of precision and recall
- **False Positives**: Detected findings not in expected set
- **False Negatives**: Expected findings not detected

## Running the Benchmark

```bash
# From the tracemind root
uv run python scripts/benchmark.py

# Or directly
uv run python -m tracemind_evaluation.runner_entry
```

All scenarios must pass (100% pass rate) before a release.
