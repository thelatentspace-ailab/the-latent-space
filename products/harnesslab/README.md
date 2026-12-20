# HarnessLab

**Compose the system around your agent. Compare the results.**

HarnessLab is an open-source, local-first workbench for configuring harness behavior around an agent. It gives you a small Python runtime, a YAML format, a CLI, and a Streamlit UI for toggling modules and replaying the same task against two configurations.

This is an early developer preview. It includes a framework-neutral adapter contract and a deterministic demo adapter. It does **not** yet ship adapters for LangGraph, CrewAI, OpenAI Agents, Google ADK, or MCP. An integration can only enforce controls when it routes the relevant actions through HarnessLab or exposes suitable hooks. The Compatibility page in the workbench makes this boundary explicit.

## Try it locally

Python 3.10 or newer is required.

If you cloned the TLS repository, run the commands below from its root. If you downloaded the source ZIP, unzip it and replace the first command with `cd harnesslab`.

```bash
cd products/harnesslab
python -m venv .venv
source .venv/bin/activate
python -m pip install .
python -m streamlit run harnesslab/streamlit_app.py
```

On Windows PowerShell, activate the environment with `.venv\Scripts\Activate.ps1`, then run the same install and launch commands.

The workbench opens in your browser. No API key, model download, or network service is needed for the demo.

### Run the local Hugging Face agent

HarnessLab also has an optional agent powered by `Qwen/Qwen2.5-1.5B-Instruct` (Apache 2.0). It downloads the public model weights from Hugging Face and runs inference on your computer, so there is no per-request hosted inference charge. The model is about 1.5B parameters; allow several GB for the download and expect slower responses on CPU. The demo tools stay simulated, even in model mode.

Install the optional dependencies from `products/harnesslab`:

```bash
python -m pip install '.[local-model]'
```

Then launch HarnessLab and choose **Hugging Face · local model** in the sidebar. The first run downloads the model and later runs use the local Hugging Face cache.

This model is public, so a token is normally not needed. If you want to use your Hugging Face token for authenticated downloads, set `HF_TOKEN` in the terminal before launching Streamlit:

```bash
export HF_TOKEN="hf_your_token"
python -m streamlit run harnesslab/streamlit_app.py
```

On Windows PowerShell, use `$env:HF_TOKEN="hf_your_token"`. Do not paste your token into source code, commit it, or share it in chat. Hosted Hugging Face inference is a separate service and may require paid credits; this local mode does not use it.

The model proposes JSON tool actions, but every action still goes through HarnessLab's allowlist, step cap, approval, retry, and trace controls. The model cannot make this demo's search or email tools access the internet.

1. Choose **Side-effect approval** to compare an unapproved demo email with the selected harness.
2. Choose **Transient tool failure** to see retry behavior on a simulated, retry-safe search tool.
3. Toggle modules in the sidebar and replay the same task.
4. Use **Config file** to download a portable `harness.yaml`.
5. Use **Compatibility** to see what each adapter style can control.

All demo tools are local simulations. The email tool never sends email and the search tool never accesses the web.

## CLI

```bash
harnesslab validate examples/harness.yaml
harnesslab demo --config examples/harness.yaml --task "Research agent harness patterns"
```

## Use your own adapter

Implement the small `AgentProtocol` contract and route every tool call through the provided `ToolGateway`:

```python
from harnesslab import AgentContext, HarnessConfig, HarnessRunner, Tool
from harnesslab.core import ToolGateway

class MyAgent:
    adapter_name = "my-framework"

    def run(self, task: str, *, tools: ToolGateway, context: AgentContext) -> str:
        result = tools.call("lookup", {"query": task})
        return f"Result: {result}"

from pathlib import Path

config = HarnessConfig.from_yaml(Path("harness.yaml").read_text(encoding="utf-8"))
tools = {
    "lookup": Tool(
        name="lookup",
        description="Look up approved reference data.",
        handler=lambda args: {"query": args["query"], "matches": []},
        risk="read",
        retry_safe=True,
    )
}
result = HarnessRunner(config).run("Find a reference", MyAgent(), tools)
```

A real framework adapter should use native middleware or tool hooks where available. Wrapping a black-box agent cannot intercept internal tool calls. Do not nest retry, memory, or approval loops without checking what the framework already does.

## Included modules

| Module | Current behavior | Notes |
|---|---|---|
| Write approval | Requires an approval callback for tools whose risk is configured. | Denies by default when no callback approves. |
| Retry | Retries exceptions from tools marked `retry_safe`. | Never retries non-idempotent tools by default. |
| Context bound | Trims accumulated session context to a configured character budget. | It is truncation, not a semantic summarizer. |
| Session memory | Carries successful task summaries in one `HarnessRunner` instance. | In-memory only; not durable across process restarts. |
| Final verification | Checks that output is non-empty and the run completed. | A starter check, not proof of factual correctness. |
| Trace capture | Records run, tool, retry, approval, policy and verification events. | Local; common secret-shaped fields are redacted before storage. |

The registered-tool set, tool allowlist, per-run step limit, and policy check remain part of the runtime kernel. Switches control optional modules; they do not magically add behavior to an agent that bypasses the adapter.

## Run the core test suite

The tests use Python's standard library and do not require an extra test dependency:

```bash
python -m unittest discover -s tests -v
```

## Design decisions

- **Local-first:** no demo prompt or trace leaves the machine.
- **Fail closed for approval:** an unapproved write returns a blocked result.
- **Retry only when marked safe:** a timed-out email or payment must not be sent twice just because a request may have succeeded without returning.
- **Soft timeout:** the runtime checks elapsed time between tool calls and after an adapter returns. The framework adapter must also configure provider and network timeouts to stop in-flight calls.
- **Typed integration boundary:** custom adapters receive `AgentContext`, `ToolGateway`, and registered `Tool` objects.
- **Honest observability:** trace payloads can contain sensitive data. The demo is local and applies basic key-based redaction; production deployments should add retention, access controls, broader redaction, and secure exporters.
- **No universal compatibility claim:** control, observe-only, or unsupported capabilities depend on each framework's exposed hooks.

## Roadmap

1. Adapter conformance examples and capability manifests.
2. A LangGraph adapter with explicit hook coverage.
3. MCP tool adapter with per-tool consent and identity boundaries.
4. Importable traces and deterministic tool-response replay.
5. Evaluation suites for completion, policy violations, recovery, latency, and cost.
6. Optional durable state and multi-agent delegation profiles.

## References

- OpenAI, [Harness engineering: leveraging Codex in an agent-first world](https://openai.com/index/harness-engineering/).
- Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents).
- Australian Signals Directorate / ACSC, [Agentic AI harnesses](https://www.cyber.gov.au/sites/default/files/2026-10/Agentic%20AI%20harnesses%20%28September%202026%29.pdf).
- Model Context Protocol, [Tools specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).
- OpenTelemetry, [GenAI agent semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md).

## License

MIT. See [LICENSE](LICENSE).
