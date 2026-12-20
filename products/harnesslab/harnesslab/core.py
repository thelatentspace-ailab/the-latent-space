"""Small, framework-neutral harness kernel with explicit safety boundaries."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from math import isfinite
from time import perf_counter
from typing import Any, Callable, Mapping, Protocol
from uuid import uuid4

import yaml

KNOWN_MODULES = {
    "retry",
    "context_compaction",
    "write_approval",
    "session_memory",
    "final_verification",
    "trace_capture",
}


@dataclass(frozen=True)
class ModuleSettings:
    enabled: bool = False
    options: Mapping[str, Any] = field(default_factory=dict)

    def __post_init__(self) -> None:
        if not isinstance(self.enabled, bool):
            raise ValueError("Module enabled must be true or false")
        if not isinstance(self.options, Mapping):
            raise ValueError("Module options must be a mapping")


@dataclass(frozen=True)
class HarnessConfig:
    profile: str = "safe-default"
    max_steps: int = 8
    timeout_seconds: float = 60.0
    retry_limit: int = 1
    context_char_budget: int = 4_000
    allowed_tools: tuple[str, ...] = ("search_web", "send_email")
    approval_required_for: tuple[str, ...] = ("write",)
    modules: Mapping[str, ModuleSettings] = field(default_factory=lambda: {
        "retry": ModuleSettings(True),
        "context_compaction": ModuleSettings(True),
        "write_approval": ModuleSettings(True),
        "session_memory": ModuleSettings(False),
        "final_verification": ModuleSettings(True),
        "trace_capture": ModuleSettings(True),
    })

    def __post_init__(self) -> None:
        if not isinstance(self.profile, str) or not self.profile.strip():
            raise ValueError("profile must be a non-empty string")
        if isinstance(self.max_steps, bool) or not isinstance(self.max_steps, int):
            raise ValueError("max_steps must be an integer")
        if not 1 <= self.max_steps <= 100:
            raise ValueError("max_steps must be between 1 and 100")
        if isinstance(self.timeout_seconds, bool) or not isinstance(self.timeout_seconds, (int, float)) or not isfinite(self.timeout_seconds):
            raise ValueError("timeout_seconds must be a finite number")
        if not 0.1 <= self.timeout_seconds <= 3_600:
            raise ValueError("timeout_seconds must be between 0.1 and 3600")
        if isinstance(self.retry_limit, bool) or not isinstance(self.retry_limit, int):
            raise ValueError("retry_limit must be an integer")
        if not 0 <= self.retry_limit <= 5:
            raise ValueError("retry_limit must be between 0 and 5")
        if isinstance(self.context_char_budget, bool) or not isinstance(self.context_char_budget, int):
            raise ValueError("context_char_budget must be an integer")
        if not 256 <= self.context_char_budget <= 100_000:
            raise ValueError("context_char_budget must be between 256 and 100000")
        if not isinstance(self.allowed_tools, tuple) or not all(isinstance(name, str) and name.strip() for name in self.allowed_tools):
            raise ValueError("allowed_tools must be a tuple of non-empty tool names")
        if len(set(self.allowed_tools)) != len(self.allowed_tools):
            raise ValueError("allowed_tools cannot contain duplicates")
        if not isinstance(self.approval_required_for, tuple) or not all(isinstance(risk, str) for risk in self.approval_required_for):
            raise ValueError("approval_required_for must be a tuple of risk names")
        if not isinstance(self.modules, Mapping):
            raise ValueError("modules must be a mapping")
        if not all(isinstance(module, ModuleSettings) for module in self.modules.values()):
            raise ValueError("Each module value must be ModuleSettings")
        unknown = set(self.modules) - KNOWN_MODULES
        if unknown:
            raise ValueError(f"Unknown module(s): {', '.join(sorted(unknown))}")
        invalid_risks = set(self.approval_required_for) - {"read", "write", "external"}
        if invalid_risks:
            raise ValueError(f"Unknown approval risk(s): {', '.join(sorted(invalid_risks))}")

    def module_on(self, name: str) -> bool:
        return self.modules.get(name, ModuleSettings()).enabled

    def to_dict(self) -> dict[str, Any]:
        return {
            "profile": self.profile,
            "execution": {
                "max_steps": self.max_steps,
                "timeout_seconds": self.timeout_seconds,
                "retry_limit": self.retry_limit,
            },
            "context": {"char_budget": self.context_char_budget},
            "policy": {
                "allowed_tools": list(self.allowed_tools),
                "approval_required_for": list(self.approval_required_for),
            },
            "modules": {
                name: {"enabled": module.enabled, "options": dict(module.options)}
                for name, module in self.modules.items()
            },
        }

    def to_yaml(self) -> str:
        return yaml.safe_dump(self.to_dict(), sort_keys=False, allow_unicode=True)

    @classmethod
    def from_yaml(cls, content: str) -> "HarnessConfig":
        try:
            raw = yaml.safe_load(content)
        except yaml.YAMLError as error:
            raise ValueError(f"Invalid YAML: {error}") from error
        if not isinstance(raw, dict):
            raise ValueError("The configuration must be a YAML mapping")
        if not all(isinstance(key, str) for key in raw):
            raise ValueError("Configuration keys must be strings")
        allowed_top_level = {"profile", "execution", "context", "policy", "modules"}
        extra_top_level = set(raw) - allowed_top_level
        if extra_top_level:
            raise ValueError(f"Unknown top-level key(s): {', '.join(sorted(extra_top_level))}")
        execution = raw.get("execution", {})
        context = raw.get("context", {})
        policy = raw.get("policy", {})
        raw_modules = raw.get("modules", {})
        if not all(isinstance(value, dict) for value in (execution, context, policy, raw_modules)):
            raise ValueError("execution, context, policy, and modules must be mappings")
        sections = (
            ("execution", execution),
            ("context", context),
            ("policy", policy),
            ("modules", raw_modules),
        )
        for label, value in sections:
            if not all(isinstance(key, str) for key in value):
                raise ValueError(f"Keys in {label} must be strings")
        for label, value, allowed in (
            ("execution", execution, {"max_steps", "timeout_seconds", "retry_limit"}),
            ("context", context, {"char_budget"}),
            ("policy", policy, {"allowed_tools", "approval_required_for"}),
        ):
            extra = set(value) - allowed
            if extra:
                raise ValueError(f"Unknown {label} key(s): {', '.join(sorted(extra))}")
        modules: dict[str, ModuleSettings] = {}
        for name, value in raw_modules.items():
            if not isinstance(name, str):
                raise ValueError("Module names must be strings")
            if not isinstance(value, dict):
                raise ValueError(f"Module '{name}' must be a mapping")
            if not all(isinstance(key, str) for key in value):
                raise ValueError(f"Keys for module '{name}' must be strings")
            extra = set(value) - {"enabled", "options"}
            if extra:
                raise ValueError(f"Unknown key(s) for module '{name}': {', '.join(sorted(extra))}")
            options = value.get("options", {})
            if not isinstance(options, dict):
                raise ValueError(f"Options for module '{name}' must be a mapping")
            if not all(isinstance(key, str) for key in options):
                raise ValueError(f"Option names for module '{name}' must be strings")
            modules[name] = ModuleSettings(enabled=value.get("enabled", False), options=options)
        allowed_tools = policy.get("allowed_tools", ["search_web", "send_email"])
        approval_risks = policy.get("approval_required_for", ["write"])
        if not isinstance(allowed_tools, list) or not all(isinstance(item, str) for item in allowed_tools):
            raise ValueError("policy.allowed_tools must be a list of tool names")
        if not isinstance(approval_risks, list) or not all(isinstance(item, str) for item in approval_risks):
            raise ValueError("policy.approval_required_for must be a list of risk levels")
        return cls(
            profile=raw.get("profile", "custom"),
            max_steps=execution.get("max_steps", 8),
            timeout_seconds=execution.get("timeout_seconds", 60),
            retry_limit=execution.get("retry_limit", 1),
            context_char_budget=context.get("char_budget", 4_000),
            allowed_tools=tuple(allowed_tools),
            approval_required_for=tuple(approval_risks),
            modules=modules,
        )


@dataclass(frozen=True)
class AgentContext:
    task: str
    history: tuple[str, ...] = ()
    text: str = ""


@dataclass(frozen=True)
class Tool:
    name: str
    description: str
    handler: Callable[[Mapping[str, Any]], Any]
    risk: str = "read"
    retry_safe: bool = False

    def __post_init__(self) -> None:
        if self.risk not in {"read", "write", "external"}:
            raise ValueError("Tool risk must be read, write, or external")


class AgentProtocol(Protocol):
    """Implement this small contract to connect a framework-native agent."""

    adapter_name: str

    def run(self, task: str, *, tools: "ToolGateway", context: AgentContext) -> str:
        """Run one task and use ToolGateway for every tool call the adapter exposes."""
        ...


@dataclass(frozen=True)
class TraceEvent:
    timestamp: str
    kind: str
    message: str
    details: Mapping[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class RunResult:
    run_id: str
    profile: str
    status: str
    output: str
    events: tuple[TraceEvent, ...]
    metrics: Mapping[str, Any]


class ToolError(RuntimeError):
    """A tool call was rejected or failed."""


class ToolGateway:
    """The only route from an adapter to registered tools."""

    def __init__(
        self,
        *,
        config: HarnessConfig,
        tools: Mapping[str, Tool],
        approve: Callable[[Tool, Mapping[str, Any]], bool] | None,
        emit: Callable[[str, str, Mapping[str, Any]], None],
        deadline: float,
    ) -> None:
        self._config = config
        self._tools = tools
        self._approve = approve
        self._emit = emit
        self._deadline = deadline
        self._steps = 0
        self._tool_calls = 0
        self._retries = 0
        self._blocked = 0

    @property
    def metrics(self) -> dict[str, int]:
        return {
            "steps": self._steps,
            "tool_calls": self._tool_calls,
            "retries": self._retries,
            "blocked_actions": self._blocked,
        }

    @property
    def registered_tools(self) -> Mapping[str, Tool]:
        """Tools registered by the host; adapters should still call via this gateway."""
        return self._tools

    @property
    def allowed_tools(self) -> tuple[str, ...]:
        """Configured tool names, including names not registered in this runtime."""
        return self._config.allowed_tools

    def call(self, name: str, arguments: Mapping[str, Any] | None = None) -> Any:
        args = dict(arguments or {})
        if perf_counter() >= self._deadline:
            self._blocked += 1
            self._emit("policy", "Soft task deadline reached between tool calls.", {"tool": name})
            raise ToolError("Soft task deadline reached")
        self._steps += 1
        if self._steps > self._config.max_steps:
            self._blocked += 1
            self._emit("policy", "Step limit reached; call stopped.", {"tool": name})
            raise ToolError(f"Step limit ({self._config.max_steps}) reached")
        if name not in self._config.allowed_tools:
            self._blocked += 1
            self._emit("policy", "Tool is not in the configured allowlist.", {"tool": name})
            raise ToolError(f"Tool '{name}' is not allowed by this profile")
        tool = self._tools.get(name)
        if tool is None:
            self._blocked += 1
            self._emit("policy", "Tool is not registered in this runtime.", {"tool": name})
            raise ToolError(f"Tool '{name}' is not registered")
        if tool.risk in self._config.approval_required_for and self._config.module_on("write_approval"):
            approved = bool(self._approve and self._approve(tool, args))
            if not approved:
                self._blocked += 1
                self._emit("approval", "Side-effecting tool call denied or left unapproved.", {"tool": name, "risk": tool.risk})
                return {"status": "blocked", "reason": "Human approval required"}
            self._emit("approval", "Side-effecting tool call approved.", {"tool": name})

        retry_limit = self._config.retry_limit if self._config.module_on("retry") and tool.retry_safe else 0
        max_attempts = 1 + retry_limit
        for attempt in range(1, max_attempts + 1):
            if perf_counter() >= self._deadline:
                self._blocked += 1
                self._emit("policy", "Soft task deadline reached before a tool attempt.", {"tool": name})
                raise ToolError("Soft task deadline reached")
            self._tool_calls += 1
            self._emit("tool", f"Calling {name} (attempt {attempt}).", {"tool": name, "arguments": args})
            try:
                result = tool.handler(args)
                self._emit("tool_result", f"{name} returned successfully.", {"tool": name, "result": result})
                return result
            except Exception as error:
                if attempt >= max_attempts:
                    self._emit("error", f"{name} failed after {attempt} attempt(s).", {"tool": name, "error": str(error)})
                    raise ToolError(f"{name} failed: {error}") from error
                self._retries += 1
                self._emit("retry", f"{name} failed; retrying (attempt {attempt + 1} of {max_attempts}).", {"tool": name, "error": str(error)})
        raise ToolError(f"{name} failed unexpectedly")


class HarnessRunner:
    """Runs an adapter through bounded context, tool policy, memory and verification."""

    def __init__(self, config: HarnessConfig) -> None:
        self.config = config
        self._history: list[str] = []

    def run(
        self,
        task: str,
        agent: AgentProtocol,
        tools: Mapping[str, Tool],
        *,
        approve: Callable[[Tool, Mapping[str, Any]], bool] | None = None,
    ) -> RunResult:
        if not task.strip():
            raise ValueError("Task cannot be empty")
        started = perf_counter()
        run_id = str(uuid4())
        events: list[TraceEvent] = []

        def emit(kind: str, message: str, details: Mapping[str, Any] | None = None) -> None:
            events.append(TraceEvent(
                timestamp=datetime.now(timezone.utc).isoformat(),
                kind=kind,
                message=message,
                details=_redact(details or {}),
            ))

        emit("run_started", "Harness run started.", {"adapter": getattr(agent, "adapter_name", agent.__class__.__name__), "profile": self.config.profile})
        history = tuple(self._history) if self.config.module_on("session_memory") else ()
        context_text = "\n".join(history + (task,))
        if self.config.module_on("context_compaction") and len(context_text) > self.config.context_char_budget:
            context_text = context_text[-self.config.context_char_budget:]
            emit("context", "Context was trimmed to the configured character budget.", {"char_budget": self.config.context_char_budget})
        context = AgentContext(task=task, history=history, text=context_text)
        deadline = started + self.config.timeout_seconds
        gateway = ToolGateway(config=self.config, tools=tools, approve=approve, emit=emit, deadline=deadline)
        status = "completed"
        output = ""
        try:
            output = str(agent.run(task, tools=gateway, context=context) or "")
        except Exception as error:
            status = "timed_out" if "deadline" in str(error).lower() else "failed"
            output = f"Run stopped: {error}"
            emit("error", "Agent run stopped.", {"error": str(error), "status": status})
        if status == "completed" and perf_counter() > deadline:
            status = "timed_out"
            emit("policy", "Soft task deadline elapsed; the adapter returned after the configured limit.", {"timeout_seconds": self.config.timeout_seconds})

        verified = None
        if self.config.module_on("final_verification"):
            verified = bool(output.strip()) and status == "completed"
            emit("verification", "Output passed basic non-empty completion check." if verified else "Output did not pass the completion check.", {"passed": verified})
            if status == "completed" and not verified:
                status = "needs_review"
        if status == "completed" and self.config.module_on("session_memory"):
            self._history.append(f"Task: {task}\nResult: {output}")
        elapsed_ms = round((perf_counter() - started) * 1000, 2)
        emit("run_finished", f"Run {status}.", {"status": status, "elapsed_ms": elapsed_ms})
        metrics: dict[str, Any] = {
            **gateway.metrics,
            "elapsed_ms": elapsed_ms,
            "output_characters": len(output),
            "verified": verified,
            "events": len(events),
            "trace_capture": self.config.module_on("trace_capture"),
        }
        if not self.config.module_on("trace_capture"):
            # Preserve the compact policy/run summary while dropping verbose tool payloads.
            events = [event for event in events if event.kind in {"run_started", "policy", "approval", "error", "verification", "run_finished"}]
        return RunResult(run_id=run_id, profile=self.config.profile, status=status, output=output, events=tuple(events), metrics=metrics)


def _redact(value: Any, *, key: str = "") -> Any:
    """Redact common credential fields before keeping local trace events."""
    if any(marker in key.lower() for marker in ("password", "secret", "token", "api_key", "authorization", "credential")):
        return "[REDACTED]"
    if isinstance(value, Mapping):
        return {str(child_key): _redact(child_value, key=str(child_key)) for child_key, child_value in value.items()}
    if isinstance(value, (list, tuple)):
        return [_redact(item) for item in value]
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    return str(value)
