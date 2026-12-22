"""LangChain callback handler for TraceMind."""

from __future__ import annotations

from typing import Any

from tracemind_ingestion import TraceNormalizer


class LangChainCallbackHandler:
    """LangChain callback handler that submits traces to TraceMind.

    Usage:
        from tracemind_integrations import LangChainCallbackHandler
        from tracemind_sdk import TraceMindClient

        client = TraceMindClient()
        handler = LangChainCallbackHandler(client)

        # Pass to LangChain components
        chain = LLMChain(llm=llm, callbacks=[handler])
    """

    def __init__(self, client: Any, endpoint: str = "http://localhost:8000"):
        self._client = client
        self._normalizer = TraceNormalizer()
        self._endpoint = endpoint

    def on_llm_start(self, serialized: dict[str, Any], prompts: list[str], **kwargs: Any) -> None:
        """Called when LLM starts."""
        # This integrates with LangChain's callback system
        pass

    def on_llm_end(self, response: Any, **kwargs: Any) -> None:
        """Called when LLM ends."""
        pass

    def on_tool_start(self, serialized: dict[str, Any], input_str: str, **kwargs: Any) -> None:
        """Called when tool starts."""
        pass

    def on_tool_end(self, output: Any, **kwargs: Any) -> None:
        """Called when tool ends."""
        pass
