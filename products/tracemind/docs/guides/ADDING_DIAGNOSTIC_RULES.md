# Adding Diagnostic Rules

TraceMind's diagnostic engine uses a pluggable detector architecture. You can add custom detectors to identify failure patterns specific to your application.

## Step 1: Create a Detector

Create a new file in `packages/diagnostics/src/tracemind_diagnostics/detectors/`:

```python
"""Detector for custom failure pattern."""

from __future__ import annotations

from tracemind_core.models.finding import Finding, Severity
from tracemind_core.models.span import Span, SpanKind
from tracemind_diagnostics.detector import Detector, DetectionContext


class MyCustomDetector(Detector):
    """Detects my custom failure pattern."""

    @property
    def name(self) -> str:
        return "my_custom_detector"

    @property
    def category(self) -> str:
        return "custom_failure"

    def detect(self, context: DetectionContext) -> list[Finding]:
        findings: list[Finding] = []
        for span in context.spans:
            if span.kind == SpanKind.LLM and span.has_error:
                findings.append(
                    Finding(
                        detector_name=self.name,
                        title="Custom failure detected",
                        description="Description of the issue.",
                        severity=Severity.HIGH,
                        span_ids=[span.span_id],
                        evidence={"span_name": span.name},
                        confidence="HIGH",
                        limitations="Limitation description.",
                        recommended_actions=["Action 1", "Action 2"],
                        category=self.category,
                    )
                )
        return findings
```

## Step 2: Export the Detector

Add the export to `packages/diagnostics/src/tracemind_diagnostics/detectors/__init__.py`:

```python
from tracemind_diagnostics.detectors.my_custom import MyCustomDetector

__all__ = [
    # ... existing exports ...
    "MyCustomDetector",
]
```

## Step 3: Register the Detector

In `apps/api/src/tracemind_api/dependencies.py`, register your detector:

```python
from tracemind_diagnostics.detectors import MyCustomDetector

# In AppState.__init__:
registry.register(MyCustomDetector())
```

## Step 4: Write Tests

Add tests in `tests/integration/test_diagnostics.py`:

```python
def test_my_custom_detector():
    engine = DiagnosticEngine()
    engine.register_detector(MyCustomDetector())

    # ... create spans ...
    findings = engine.diagnose(trace, spans, graph)
    custom_findings = [f for f in findings if f.detector_name == "my_custom_detector"]
    assert len(custom_findings) == 1
```

## Detector Contract

Each detector must:

- Have a unique `name`
- Define a `category` for grouping
- Implement `detect(context)` returning `list[Finding]`
- Be deterministic (same input → same output)
- Include supporting evidence in each finding
- Declare limitations and recommended actions
- Never crash — wrap internal logic in try/except

## Finding Fields

| Field | Description |
|---|---|
| `finding_id` | Unique identifier (auto-generated) |
| `title` | Short human-readable title |
| `description` | Detailed explanation |
| `severity` | INFO, LOW, MEDIUM, HIGH, CRITICAL |
| `confidence` | LOW, MEDIUM, HIGH |
| `span_ids` | Span IDs involved |
| `evidence` | Supporting evidence data |
| `limitations` | Known limitations |
| `recommended_actions` | Suggested next steps |
| `category` | Finding category |
