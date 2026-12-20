"""Core harness policy and state behavior tests."""

from __future__ import annotations

import unittest
from time import sleep
from typing import Any, Mapping

from harnesslab.core import (
    AgentContext,
    HarnessConfig,
    HarnessRunner,
    ModuleSettings,
    Tool,
    ToolError,
    ToolGateway,
)


class FunctionAgent:
    adapter_name = "test.agent"

    def __init__(self, action: Any) -> None:
        self.action = action

    def run(self, task: str, *, tools: ToolGateway, context: AgentContext) -> str:
        return str(self.action(task, tools, context))


class HarnessCoreTests(unittest.TestCase):
    def config(self, **overrides: Any) -> HarnessConfig:
        values: dict[str, Any] = {
            "allowed_tools": ("demo",),
            "modules": {
                "retry": ModuleSettings(True),
                "write_approval": ModuleSettings(True),
                "context_compaction": ModuleSettings(True),
                "session_memory": ModuleSettings(False),
                "final_verification": ModuleSettings(True),
                "trace_capture": ModuleSettings(True),
            },
        }
        values.update(overrides)
        return HarnessConfig(**values)

    def test_yaml_round_trip_preserves_settings(self) -> None:
        config = self.config()
        self.assertEqual(HarnessConfig.from_yaml(config.to_yaml()), config)

    def test_yaml_rejects_unknown_keys_and_invalid_boolean_values(self) -> None:
        with self.assertRaisesRegex(ValueError, "Unknown top-level"):
            HarnessConfig.from_yaml("surprise: true")
        with self.assertRaisesRegex(ValueError, "true or false"):
            HarnessConfig.from_yaml("modules:\n  retry:\n    enabled: 'false'\n")

    def test_yaml_parse_errors_are_actionable_value_errors(self) -> None:
        with self.assertRaisesRegex(ValueError, "Invalid YAML"):
            HarnessConfig.from_yaml("modules: [retry\n")

    def test_yaml_rejects_non_string_mapping_keys(self) -> None:
        with self.assertRaisesRegex(ValueError, "Configuration keys must be strings"):
            HarnessConfig.from_yaml("1: unexpected\n")
        with self.assertRaisesRegex(ValueError, "Keys in policy must be strings"):
            HarnessConfig.from_yaml("policy:\n  1: unexpected\n")

    def test_unapproved_write_does_not_call_handler(self) -> None:
        calls: list[str] = []
        config = self.config(approval_required_for=("write",))
        tool = Tool("demo", "Write demo data", lambda _args: calls.append("called"), risk="write")
        agent = FunctionAgent(lambda _task, gateway, _context: gateway.call("demo"))

        result = HarnessRunner(config).run("write", agent, {"demo": tool})

        self.assertEqual(calls, [])
        self.assertEqual(result.metrics["blocked_actions"], 1)
        self.assertEqual(result.status, "completed")

    def test_approved_write_calls_handler(self) -> None:
        calls: list[str] = []
        config = self.config(approval_required_for=("write",))
        tool = Tool("demo", "Write demo data", lambda _args: calls.append("called") or "ok", risk="write")
        agent = FunctionAgent(lambda _task, gateway, _context: gateway.call("demo"))

        result = HarnessRunner(config).run(
            "write", agent, {"demo": tool}, approve=lambda _tool, _args: True
        )

        self.assertEqual(calls, ["called"])
        self.assertEqual(result.metrics["blocked_actions"], 0)

    def test_retry_recovers_only_for_retry_safe_tool(self) -> None:
        attempts = 0

        def flaky(_args: Mapping[str, Any]) -> str:
            nonlocal attempts
            attempts += 1
            if attempts == 1:
                raise RuntimeError("temporary failure")
            return "ok"

        tool = Tool("demo", "Flaky read", flaky, retry_safe=True)
        agent = FunctionAgent(lambda _task, gateway, _context: gateway.call("demo"))
        result = HarnessRunner(self.config()).run("read", agent, {"demo": tool})

        self.assertEqual(result.status, "completed")
        self.assertEqual(attempts, 2)
        self.assertEqual(result.metrics["retries"], 1)

    def test_non_idempotent_tool_is_not_retried(self) -> None:
        attempts = 0

        def flaky(_args: Mapping[str, Any]) -> str:
            nonlocal attempts
            attempts += 1
            raise RuntimeError("uncertain write outcome")

        tool = Tool("demo", "Non-repeatable action", flaky, retry_safe=False)
        agent = FunctionAgent(lambda _task, gateway, _context: gateway.call("demo"))
        result = HarnessRunner(self.config()).run("write", agent, {"demo": tool})

        self.assertEqual(result.status, "failed")
        self.assertEqual(attempts, 1)
        self.assertEqual(result.metrics["retries"], 0)

    def test_allowlist_and_step_limit_block_calls(self) -> None:
        config = self.config(max_steps=1)
        calls: list[str] = []
        tool = Tool("demo", "Read demo data", lambda _args: calls.append("called") or "ok")
        agent = FunctionAgent(
            lambda _task, gateway, _context: (
                gateway.call("demo"), gateway.call("demo")
            )
        )
        result = HarnessRunner(config).run("read", agent, {"demo": tool})
        self.assertEqual(calls, ["called"])
        self.assertEqual(result.metrics["blocked_actions"], 1)

        disallowed = self.config(allowed_tools=())
        blocked = HarnessRunner(disallowed).run("read", agent, {"demo": tool})
        self.assertEqual(blocked.metrics["blocked_actions"], 1)

    def test_trace_capture_off_keeps_only_compact_events(self) -> None:
        modules = dict(self.config().modules)
        modules["trace_capture"] = ModuleSettings(False)
        agent = FunctionAgent(lambda _task, gateway, _context: gateway.call("demo"))
        tool = Tool("demo", "Read demo data", lambda _args: "ok")

        result = HarnessRunner(self.config(modules=modules)).run("read", agent, {"demo": tool})

        self.assertFalse(result.metrics["trace_capture"])
        self.assertEqual({event.kind for event in result.events}, {"run_started", "verification", "run_finished"})

    def test_context_compaction_respects_character_budget(self) -> None:
        observed: list[str] = []
        agent = FunctionAgent(lambda _task, _gateway, context: observed.append(context.text) or "ok")
        config = self.config(context_char_budget=256)

        HarnessRunner(config).run("x" * 500, agent, {})

        self.assertEqual(len(observed[0]), 256)

    def test_soft_deadline_marks_a_late_adapter_result(self) -> None:
        agent = FunctionAgent(lambda _task, _gateway, _context: sleep(0.12) or "finished")

        result = HarnessRunner(self.config(timeout_seconds=0.1)).run("slow task", agent, {})

        self.assertEqual(result.status, "timed_out")

    def test_trace_redacts_secret_shaped_argument_keys(self) -> None:
        agent = FunctionAgent(lambda _task, gateway, _context: gateway.call("demo", {"api_key": "private-value"}))
        tool = Tool("demo", "Read demo data", lambda _args: "ok")

        result = HarnessRunner(self.config()).run("read", agent, {"demo": tool})
        tool_event = next(event for event in result.events if event.kind == "tool")

        self.assertEqual(tool_event.details["arguments"]["api_key"], "[REDACTED]")

    def test_session_memory_is_carried_between_runs(self) -> None:
        observed: list[tuple[str, ...]] = []
        modules = dict(self.config().modules)
        modules["session_memory"] = ModuleSettings(True)
        agent = FunctionAgent(lambda _task, _gateway, context: observed.append(context.history) or "ok")
        runner = HarnessRunner(self.config(modules=modules))

        runner.run("first task", agent, {})
        runner.run("second task", agent, {})

        self.assertEqual(observed[0], ())
        self.assertEqual(len(observed[1]), 1)
        self.assertIn("first task", observed[1][0])


if __name__ == "__main__":
    unittest.main()
