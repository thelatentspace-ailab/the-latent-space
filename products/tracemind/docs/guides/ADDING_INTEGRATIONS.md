# Adding Integrations

TraceMind supports optional framework integrations. Integrations live in `packages/integrations/` and remain optional extras.

## Adding a New Integration

### Step 1: Create the Integration Module

Create a file in `packages/integrations/src/tracemind_integrations/`:

```python
"""MyFramework integration for TraceMind."""

from __future__ import annotations

from typing import Any


class MyFrameworkIntegration:
    """Integrates MyFramework with TraceMind."""

    def __init__(self, client: Any, endpoint: str = "http://localhost:8000"):
        self._client = client
        self._endpoint = endpoint

    def trace_operation(self, name: str, func: Any) -> Any:
        """Wrap an operation with tracing."""

        def traced(*args: Any, **kwargs: Any) -> Any:
            result = func(*args, **kwargs)
            return result

        return traced
```

### Step 2: Export from Package

Update `packages/integrations/src/tracemind_integrations/__init__.py`:

```python
from tracemind_integrations.my_framework import MyFrameworkIntegration

__all__ = [
    # ... existing exports ...
    "MyFrameworkIntegration",
]
```

### Step 3: Update Package Dependencies

Add framework-specific dependencies to `packages/integrations/pyproject.toml`:

```toml
[project.optional-dependencies]
myframework = ["myframework>=1.0,<2"]
```

### Step 4: Add Examples

Create an example in `examples/my_framework_example/main.py` demonstrating usage.

### Step 5: Write Tests

Add tests in `tests/integration/test_integrations.py`.

## Integration Guidelines

- Integrations must be optional — never required for core functionality
- No mandatory framework dependencies in `packages/core`
- Integrations should use the TraceMind Python SDK (`tracemind_sdk`)
- All integrations must be independently testable
- Document usage in the example directory

## Existing Integrations

| Integration | File | Status |
|---|---|---|
| LangChain | `langchain.py` | Implemented |
| LangGraph | `langgraph.py` | Implemented |
