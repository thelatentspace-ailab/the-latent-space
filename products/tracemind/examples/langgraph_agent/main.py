"""LangGraph agent example for TraceMind integration."""

from __future__ import annotations

from typing import Any

from tracemind_integrations import LangChainCallbackHandler, LangGraphIntegration
from tracemind_sdk import TraceMindClient


def main() -> None:
    """Demonstrate LangChain/LangGraph integration with TraceMind."""
    client = TraceMindClient()

    # Create integrations
    langchain_handler = LangChainCallbackHandler(client)
    langgraph = LangGraphIntegration(client)

    print("TraceMind integrations initialized")
    print("  - LangChainCallbackHandler: ready")
    print("  - LangGraphIntegration: ready")
    print("\nTo use with LangChain:")
    print("  chain = LLMChain(llm=llm, callbacks=[langchain_handler])")
    print("\nTo use with LangGraph:")
    print("  node = langgraph.trace_node('my_node', my_function)")

    client.close()


if __name__ == "__main__":
    main()
