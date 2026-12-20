"""Deterministic, offline demo agent and tools for HarnessLab."""

from __future__ import annotations

from typing import Any, Mapping
from .core import AgentContext, Tool, ToolGateway


class DemoResearchAgent:
    adapter_name = "harnesslab.demo"

    def run(self, task: str, *, tools: ToolGateway, context: AgentContext) -> str:
        query = task.strip()
        search = tools.call("search_web", {"query": query})
        if search.get("status") == "blocked":
            return "I found relevant material but did not proceed with a blocked action."
        result = str(search.get("summary", "No result summary was returned."))
        wants_email = any(word in task.lower() for word in ("email", "send", "notify"))
        if wants_email:
            delivery = tools.call("send_email", {"to": "demo@example.test", "subject": "Research summary", "body": result})
            if delivery.get("status") == "blocked":
                return f"Research summary: {result}\n\nEmail was not sent because approval was not granted."
            return f"Research summary: {result}\n\n{delivery.get('message', 'Demo email action completed.') }"
        return f"Research summary: {result}"


def build_demo_tools(*, fail_first_search: bool = True) -> dict[str, Tool]:
    calls = {"search": 0}

    def search(arguments: Mapping[str, Any]) -> dict[str, str]:
        calls["search"] += 1
        if fail_first_search and calls["search"] == 1:
            raise RuntimeError("simulated temporary search timeout")
        query = str(arguments.get("query", "your topic"))[:180]
        return {"summary": f"Three offline example sources are ready for: {query}. These are sample results, not live web research."}

    def send_email(arguments: Mapping[str, Any]) -> dict[str, str]:
        recipient = str(arguments.get("to", "unknown"))
        return {"message": f"Simulated email sent to {recipient}. No email was actually sent."}

    return {
        "search_web": Tool("search_web", "Search a deterministic local sample index.", search, "read", retry_safe=True),
        "send_email": Tool("send_email", "Simulate sending a summary; no network access.", send_email, "write"),
    }
