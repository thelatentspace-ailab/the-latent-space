# TraceMind

**From AI execution traces to evidence-backed engineering diagnoses.**

TraceMind is an open-source, local-first AI execution forensics and reliability engineering toolkit. It helps engineers understand, investigate, diagnose, and improve the reliability of LLM applications and autonomous AI agents by transforming execution traces into actionable, evidence-backed diagnoses.

## Why TraceMind

Modern LLM applications involve many interacting components — LLM invocations, prompts, retrieval pipelines, tool executions, agent planning, memory operations, and external API calls. When something goes wrong, developers spend hours manually sifting through logs.

TraceMind automates the investigation:
- **What happened** during an AI execution?
- **Which component** caused the failure?
- **What evidence** supports the suspected cause?
- Were there repeated tool invocations or unnecessary agent iterations?
- Was retrieval unsuccessful?
- Did latency or token consumption increase unexpectedly?
- Did a new model, prompt, or configuration introduce a regression?

## Core principles

- **Local-first** — runs entirely on your machine; no cloud required
- **No mandatory API keys** — no paid model dependencies
- **No telemetry** — no external network communication by default
- **Deterministic diagnostics** — works without an LLM
- **Evidence-backed** — every diagnosis links to traceable supporting spans
- **Open source** — Apache License 2.0

## Architecture

TraceMind is a modular monolith with clean separation between:

1. **Trace ingestion** — OTLP over HTTP, OpenInference-compatible AI span interpretation
2. **Trace storage** — SQLite + SQLAlchemy 2.x with Alembic migrations
3. **Execution graph engine** — reconstructs parent-child span hierarchies
4. **Diagnostic engine** — deterministic detectors with structured findings
5. **Hypothesis engine** — ranked diagnostic hypotheses with confidence levels
6. **Evidence engine** — traceable evidence for every finding
7. **Analytics engine** — latency percentiles, failure rates, token stats
8. **Comparison engine** — trace-to-trace and release-to-release regression detection
9. **FastAPI API** — typed REST endpoints
10. **React frontend** — dashboard, trace explorer, investigations, analytics

## Quick start

```bash
# Clone the repository
git clone https://github.com/your-org/tracemind.git
cd tracemind

# Install dependencies
make install

# Start the API server
uv run apps/api/src/tracemind_api/main.py

# In a separate terminal, start the frontend
cd apps/web && npm run dev
```

Then open `http://localhost:5173` (frontend) and `http://localhost:8000/docs` (API docs).

## Example workflow

```python
from tracemind_sdk import TraceMindClient

client = TraceMindClient(endpoint="http://localhost:8000")

# Submit an execution trace
client.submit_trace(trace_data)

# Retrieve diagnostics
findings = client.get_diagnostics(trace_id="...")
```

## Project structure

```
tracemind/
├── apps/          # API (FastAPI) and Web (React Vite) applications
├── packages/      # Core Python libraries (core, ingestion, storage, etc.)
├── sdk/           # Python client SDK
├── examples/      # Example applications and traces
├── benchmarks/    # Synthetic benchmark suite
├── tests/         # Integration, contract, and security tests
├── docs/          # Architecture, product, and API documentation
└── scripts/       # Dev and benchmark scripts
```

## License

Apache License 2.0

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Security

See [SECURITY.md](SECURITY.md) for our security policy and threat model.