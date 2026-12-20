"""Starter profiles and module metadata shown in the workbench."""

from __future__ import annotations

from dataclasses import dataclass
from .core import HarnessConfig, ModuleSettings


@dataclass(frozen=True)
class ModuleInfo:
    key: str
    title: str
    description: str
    default: bool
    maturity: str = "Stable prototype"


MODULES = (
    ModuleInfo("write_approval", "Human approval for writes", "Pause side-effecting tool calls until a person approves them.", True),
    ModuleInfo("retry", "Retry transient tool failures", "Retry failed tools up to the configured limit.", True),
    ModuleInfo("context_compaction", "Bound context size", "Trim accumulated history to the configured character budget.", True),
    ModuleInfo("final_verification", "Check the final output", "Flag empty or failed runs instead of calling them complete.", True),
    ModuleInfo("trace_capture", "Detailed run trace", "Keep tool arguments, results, approvals, retries, and run events for inspection.", True),
    ModuleInfo("session_memory", "Remember earlier runs", "Add prior successful tasks from this runner session to the next task context.", False),
)


def profile_names() -> tuple[str, ...]:
    return ("safe-default", "research", "coding", "minimal")


def make_profile(name: str) -> HarnessConfig:
    modules = {module.key: ModuleSettings(module.default) for module in MODULES}
    settings: dict[str, object] = {
        "profile": name,
        "max_steps": 8,
        "retry_limit": 1,
        "context_char_budget": 4_000,
        "allowed_tools": ("search_web", "send_email"),
    }
    if name == "research":
        settings.update(max_steps=10, allowed_tools=("search_web",))
        modules["write_approval"] = ModuleSettings(True)
    elif name == "coding":
        settings.update(max_steps=16, retry_limit=2, allowed_tools=("search_web", "send_email"))
        modules["session_memory"] = ModuleSettings(True)
    elif name == "minimal":
        settings.update(max_steps=4, retry_limit=0, context_char_budget=2_000)
        modules = {key: ModuleSettings(False) for key in modules}
    elif name != "safe-default":
        raise ValueError(f"Unknown profile: {name}")
    return HarnessConfig(modules=modules, **settings)
