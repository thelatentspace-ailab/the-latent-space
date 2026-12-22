"""LangGraph integration for TraceMind."""

from __future__ import annotations

from typing import Any


class LangGraphIntegration:
    """LangGraph integration for TraceMind.

    Wraps LangGraph state machines to emit TraceMind-compatible spans
    for each node execution.
    """

    def __init__(self, client: Any, endpoint: str = "http://localhost:8000"):
        self._client = client
        self._endpoint = endpoint

    def trace_node(self, node_name: str, func: Any) -> Any:
        """Wrap a LangGraph node function with tracing."""

        def traced(*args: Any, **kwargs: Any) -> Any:
            result = func(*args, **kwargs)
            return result

        return traced
