"""Local HarnessLab workbench. Run with: streamlit run harnesslab/streamlit_app.py"""

from __future__ import annotations

import hashlib
from typing import Any

import streamlit as st

from harnesslab.core import HarnessConfig, HarnessRunner, ModuleSettings
from harnesslab.demo import DemoResearchAgent, build_demo_tools
from harnesslab.huggingface_agent import DEFAULT_MODEL_ID, HuggingFaceLocalAgent
from harnesslab.profiles import MODULES, make_profile, profile_names

st.set_page_config(
    page_title="HarnessLab · Agent workbench",
    page_icon="🧰",
    layout="wide",
    initial_sidebar_state="auto",
)

MODULE_KEYS = {module.key for module in MODULES}
MODULE_WIDGET_KEYS = {key: f"module_{key}" for key in MODULE_KEYS}


def apply_profile(profile_name: str) -> None:
    config = make_profile(profile_name)
    for name, module in config.modules.items():
        st.session_state[MODULE_WIDGET_KEYS[name]] = module.enabled
    st.session_state["max_steps"] = config.max_steps
    st.session_state["timeout_seconds"] = config.timeout_seconds
    st.session_state["retry_limit"] = config.retry_limit
    st.session_state["context_char_budget"] = config.context_char_budget
    st.session_state["allowed_tools"] = list(config.allowed_tools)


def on_profile_change() -> None:
    invalidate_comparison()
    selected = st.session_state["profile"]
    if selected != "custom":
        apply_profile(selected)


def invalidate_comparison() -> None:
    """Avoid presenting an old replay as if it used newly selected inputs."""
    st.session_state.pop("comparison", None)
    st.session_state.pop("comparison_task", None)


def config_from_controls() -> HarnessConfig:
    modules = {
        module.key: ModuleSettings(enabled=bool(st.session_state.get(MODULE_WIDGET_KEYS[module.key], module.default)))
        for module in MODULES
    }
    allowed_tools = tuple(st.session_state.get("allowed_tools", ["search_web", "send_email"]))
    return HarnessConfig(
        profile=st.session_state.get("profile", "custom"),
        max_steps=int(st.session_state.get("max_steps", 8)),
        timeout_seconds=float(st.session_state.get("timeout_seconds", 60)),
        retry_limit=int(st.session_state.get("retry_limit", 1)),
        context_char_budget=int(st.session_state.get("context_char_budget", 4_000)),
        allowed_tools=allowed_tools,
        approval_required_for=("write",),
        modules=modules,
    )


def run_configured(task: str, config: HarnessConfig, *, approve_writes: bool, simulate_timeout: bool) -> Any:
    return HarnessRunner(config).run(
        task,
        DemoResearchAgent(),
        build_demo_tools(fail_first_search=simulate_timeout),
        approve=lambda _tool, _arguments: approve_writes,
    )


@st.cache_resource(show_spinner=False)
def load_local_agent(model_id: str) -> HuggingFaceLocalAgent:
    agent = HuggingFaceLocalAgent(model_id)
    agent._load()
    return agent


def run_selected(task: str, config: HarnessConfig, *, approve_writes: bool, simulate_timeout: bool, model_id: str) -> Any:
    agent = load_local_agent(model_id) if st.session_state.get("agent_mode") == "Hugging Face · local model" else DemoResearchAgent()
    return HarnessRunner(config).run(
        task,
        agent,
        build_demo_tools(fail_first_search=simulate_timeout),
        approve=lambda _tool, _arguments: approve_writes,
    )


def result_card(title: str, result: Any) -> None:
    st.subheader(title)
    st.caption(f"Profile: {result.profile} · Run: `{result.run_id[:8]}`")
    metrics = st.columns(4)
    metrics[0].metric("Status", result.status.replace("_", " ").title())
    metrics[1].metric("Tool calls", result.metrics["tool_calls"])
    metrics[2].metric("Retries", result.metrics["retries"])
    metrics[3].metric("Blocked actions", result.metrics["blocked_actions"])
    st.markdown("**Agent output**")
    st.info(result.output)
    st.markdown("**Run trace**")
    if not result.metrics["trace_capture"]:
        st.caption("Detailed trace capture is off. Only minimal policy and run events are retained.")
    with st.container(border=True):
        for event in result.events:
            icon = {
                "run_started": "▶️", "tool": "🔧", "tool_result": "📥", "retry": "🔁",
                "approval": "🛂", "policy": "🧱", "verification": "✅", "error": "⚠️",
                "run_finished": "🏁", "context": "🧠",
            }.get(event.kind, "•")
            st.markdown(f"{icon} **{event.kind.replace('_', ' ').title()}** — {event.message}")
            if result.metrics["trace_capture"] and event.details and event.kind in {"tool", "tool_result", "approval", "policy", "error"}:
                with st.expander("Inspect event details", expanded=False):
                    st.json(dict(event.details))


# The first page load is deliberately runnable without model keys or network access.
if "profile" not in st.session_state:
    apply_profile("safe-default")
if "task_text" not in st.session_state:
    st.session_state["task_text"] = "Research HarnessLab patterns"
if "loaded_config_fingerprint" not in st.session_state:
    st.session_state["loaded_config_fingerprint"] = None

st.title("🧰 HarnessLab")
st.markdown("### Configure the system around your agent.")
st.write("Choose a profile, switch harness modules on or off, then replay the same task to compare the results.")
st.caption("Local demo · no model key · no web or email calls · simulated tools only")

with st.sidebar:
    st.header("0 · Choose an agent")
    st.selectbox(
        "Agent runtime",
        ["Offline demo agent", "Hugging Face · local model"],
        key="agent_mode",
        on_change=invalidate_comparison,
        help="The offline demo is instant. Local model mode downloads open weights from Hugging Face once and runs them on this computer.",
    )
    if st.session_state.get("agent_mode") == "Hugging Face · local model":
        model_id = st.text_input("Hugging Face model ID", value=DEFAULT_MODEL_ID, key="hf_model_id", on_change=invalidate_comparison)
        st.caption("Apache 2.0 · 1.5B parameters · first run needs an internet connection and several GB of disk space. Inference is local.")
        st.caption("HF_TOKEN is optional for this public model. Set it in your shell if your account needs authenticated downloads; never commit it.")
        st.warning("The model can take time to download and may respond slowly on CPU. Demo tools remain simulated: no live web search or email.")
    else:
        model_id = DEFAULT_MODEL_ID
    st.header("1 · Choose a starting point")
    uploaded = st.file_uploader("Load a YAML config", type=["yaml", "yml"], help="Import an existing HarnessLab config. Your file stays in this local app session.")
    if uploaded is not None:
        fingerprint = hashlib.sha256(uploaded.getvalue()).hexdigest()
        if fingerprint != st.session_state["loaded_config_fingerprint"]:
            try:
                imported = HarnessConfig.from_yaml(uploaded.getvalue().decode("utf-8"))
                st.session_state["profile"] = imported.profile if imported.profile in (*profile_names(), "custom") else "custom"
                st.session_state["max_steps"] = imported.max_steps
                st.session_state["timeout_seconds"] = imported.timeout_seconds
                st.session_state["retry_limit"] = imported.retry_limit
                st.session_state["context_char_budget"] = imported.context_char_budget
                st.session_state["allowed_tools"] = list(imported.allowed_tools)
                for module in MODULES:
                    st.session_state[MODULE_WIDGET_KEYS[module.key]] = imported.module_on(module.key)
                st.session_state["loaded_config_fingerprint"] = fingerprint
                invalidate_comparison()
                st.success(f"Loaded {uploaded.name}")
            except (UnicodeDecodeError, ValueError, TypeError) as error:
                st.error(f"Config could not be loaded: {error}")

    st.selectbox(
        "Profile",
        options=(*profile_names(), "custom"),
        key="profile",
        help="Profiles set sensible starting values. You can still adjust every module below.",
        on_change=on_profile_change,
    )
    st.caption("A profile is a starter recipe, not a different model.")

    st.header("2 · Adjust the run")
    st.slider(
        "Maximum tool steps", min_value=1, max_value=30, key="max_steps",
        help="A hard cap on tool calls in this harness run.", on_change=invalidate_comparison,
    )
    st.slider(
        "Soft run time limit (seconds)", min_value=1.0, max_value=300.0, step=1.0,
        key="timeout_seconds",
        help="Checked between tool calls and when an adapter returns. A wrapped agent must set its own model or network timeout to stop an in-flight call.",
        on_change=invalidate_comparison,
    )
    st.slider(
        "Retries for safe tools", min_value=0, max_value=3, key="retry_limit",
        help="Retries apply only to tools explicitly marked safe to retry. This avoids repeating a write after an uncertain timeout.",
        on_change=invalidate_comparison,
    )
    st.slider(
        "Context character budget", min_value=256, max_value=20_000, step=256,
        key="context_char_budget", on_change=invalidate_comparison,
    )
    allowed_tool_names = list(st.session_state.get("allowed_tools", ["search_web", "send_email"]))
    tool_options = list(dict.fromkeys(["search_web", "send_email", *allowed_tool_names]))
    st.multiselect(
        "Tool allowlist",
        options=tool_options,
        key="allowed_tools",
        help="Only search_web and send_email are registered in this offline demo. Other names are kept in exported configs for your own adapter.",
        on_change=invalidate_comparison,
    )
    unregistered_tools = set(st.session_state["allowed_tools"]) - {"search_web", "send_email"}
    if unregistered_tools:
        st.caption(f"Not registered in this demo: {', '.join(sorted(unregistered_tools))}")

    st.header("3 · Toggle modules")
    for module in MODULES:
        st.toggle(
            module.title,
            key=MODULE_WIDGET_KEYS[module.key],
            help=module.description,
            on_change=invalidate_comparison,
        )
    if st.session_state[MODULE_WIDGET_KEYS["session_memory"]]:
        st.caption("Session memory is useful across sequential tasks on one retained runner. Each comparison replay starts fresh, so it has no earlier task to recall.")
    if not st.session_state[MODULE_WIDGET_KEYS["write_approval"]]:
        st.warning("Write approval is off. The demo email tool is simulated, but keep approval on for real side effects.")
    st.caption("The tool registry, allowlist, and step cap remain active as core controls.")

config = config_from_controls()

workbench_tab, config_tab, compatibility_tab = st.tabs(["▶ Run & compare", "⚙ Config file", "🔌 Compatibility"])

with workbench_tab:
    st.subheader("Replay one task against two setups")
    st.write("The baseline turns off optional modules. Your selected setup uses the switches in the sidebar. Both runs use the same simulated tools; choose a local Hugging Face model if you want model-generated actions.")
    scenario = st.radio(
        "Choose one behavior to inspect",
        options=["Side-effect approval", "Transient tool failure", "Ordinary research"],
        horizontal=True,
        help="Both runs receive the same simulated tool behavior. No network call or email is made.",
        key="scenario",
        on_change=invalidate_comparison,
    )
    simulate_timeout = scenario == "Transient tool failure"
    task = st.text_area(
        "What should the demo agent do?",
        key="task_text",
        height=90,
        help="The approval scenario adds a simulated email action. Your task text remains a research goal.",
        on_change=invalidate_comparison,
    )
    approve_writes = st.checkbox(
        "Approve the simulated email action for the selected run",
        value=False,
        help="This only approves the offline demo tool. No email is sent.",
        on_change=invalidate_comparison,
    )
    if st.button("Replay baseline and selected setup", type="primary", use_container_width=True, disabled=not task.strip()):
        baseline = make_profile("minimal")
        demo_task = f"{task.strip()} and email me a short summary" if scenario == "Side-effect approval" else task.strip()
        baseline_result = run_configured(demo_task, baseline, approve_writes=False, simulate_timeout=simulate_timeout)
        try:
            selected_result = run_selected(demo_task, config, approve_writes=approve_writes, simulate_timeout=simulate_timeout, model_id=model_id)
        except Exception as error:
            st.error(f"Could not start the selected agent: {error}")
            st.stop()
        st.session_state["comparison"] = (baseline_result, selected_result)
        st.session_state["comparison_task"] = demo_task
    if "comparison" in st.session_state:
        baseline_result, selected_result = st.session_state["comparison"]
        st.caption(f"Demo instruction used: {st.session_state.get('comparison_task', task)}")
        left, right = st.columns(2, gap="large")
        with left:
            result_card("Baseline · minimal controls", baseline_result)
        with right:
            result_card("Selected harness", selected_result)
        st.divider()
        st.markdown("#### What changed?")
        if scenario == "Side-effect approval":
            approval_events = [event for event in selected_result.events if event.kind == "approval"]
            if any("denied" in event.message.lower() for event in approval_events):
                st.info("The selected setup stopped the simulated email until you approve it. Turn on the approval checkbox and replay to see the approved path.")
            elif any("approved" in event.message.lower() for event in approval_events):
                st.success("The selected setup recorded your approval before running the simulated email. The baseline has no approval gate.")
            elif selected_result.status != "completed":
                st.warning("The selected setup could not complete the demo task. Check its tool allowlist and run trace.")
            elif not config.module_on("write_approval"):
                st.warning("Write approval is off, so the simulated email action ran without an approval gate.")
            else:
                st.info("The selected setup completed the task. Review the trace to see how its tool policy handled the write.")
        elif scenario == "Transient tool failure":
            if selected_result.metrics["retries"] > baseline_result.metrics["retries"]:
                st.success("The selected setup recovered from the simulated search timeout using a retry-safe read tool.")
            elif selected_result.status == baseline_result.status:
                st.info("Both runs ended with the same status. Turn on retries for safe tools to let the selected setup recover from this simulated timeout.")
        else:
            st.info("Both setups completed this read-only example. Choose a transient failure or side-effect approval scenario to see the controls change behavior.")
    else:
        st.info("Choose a behavior, adjust modules in the left panel, then replay the same task against both setups. The write and search tools are simulated locally.")

with config_tab:
    st.subheader("Your harness config")
    st.write("This YAML is the portable configuration you can commit with your agent. Secrets and model keys do not belong in this file.")
    yaml_text = config.to_yaml()
    st.code(yaml_text, language="yaml")
    st.download_button(
        "Download harness.yaml",
        data=yaml_text,
        file_name="harness.yaml",
        mime="text/yaml",
        type="primary",
    )
    st.markdown("**Use it from Python or the CLI**")
    st.code(
        "from harnesslab import HarnessConfig, HarnessRunner\n"
        "from harnesslab.demo import DemoResearchAgent, build_demo_tools\n\n"
        "from pathlib import Path\n\n"
        "config = HarnessConfig.from_yaml(Path('harness.yaml').read_text(encoding='utf-8'))\n"
        "result = HarnessRunner(config).run(\n"
        "    'Research agent harnesses', DemoResearchAgent(), build_demo_tools()\n"
        ")\n"
        "print(result.status, result.output)",
        language="python",
    )

with compatibility_tab:
    st.subheader("Know what the adapter can really control")
    st.write("HarnessLab modules can only enforce behavior that an adapter routes through the harness. A black-box wrapper cannot intercept hidden tool calls.")
    rows = [
        ("HarnessLab protocol adapter", "Control", "Tools called through ToolGateway; allowlist, step cap, retries, write approvals, trace."),
        ("Framework with tool middleware", "Control / observe", "Control the hooks exposed by the framework. Capability depends on the adapter implementation."),
        ("Black-box agent API", "Observe / outer limits", "Can record request/response and enforce caller timeouts, but cannot govern internal tools."),
        ("MCP tool server", "Tool integration", "MCP exposes tools; the host harness still owns local approval, identity, and policy decisions."),
    ]
    for name, level, detail in rows:
        with st.container(border=True):
            cols = st.columns([1.1, 0.8, 3])
            cols[0].markdown(f"**{name}**")
            cols[1].markdown(f"`{level}`")
            cols[2].write(detail)
    st.warning("The current release includes a demo adapter and a documented adapter protocol. Framework-specific adapters are not bundled yet.")
    st.markdown("**Coming next:** LangGraph adapter → MCP server adapter → trace replay from real runs → more profiles.")

with st.sidebar:
    st.divider()
    st.caption("HarnessLab 0.1 · local-first · no LLM calls in this demo")
