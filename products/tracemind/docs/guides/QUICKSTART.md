# TraceMind Quickstart

## Prerequisites

- Python 3.12+
- Node.js 20+ (for frontend)
- `uv` (Python package manager)

## Installation

```bash
# Clone the repository
git clone https://github.com/your-org/tracemind.git
cd tracemind

# Install Python dependencies
uv sync --all-extras

# Install frontend dependencies
cd apps/web && npm install
cd ..
```

## Start the API Server

```bash
uv run apps/api/src/tracemind_api/main.py
```

The API will be available at `http://localhost:8000` with docs at `/docs`.

## Start the Frontend

```bash
cd apps/web
npm run dev
```

The dashboard will be available at `http://localhost:5173`.

## Ingest Your First Trace

Using the Python SDK:

```python
from tracemind_sdk import TraceMindClient

client = TraceMindClient(endpoint="http://localhost:8000")

trace = {
    "trace_id": "my_first_trace",
    "service_name": "my-app",
    "spans": [
        {
            "span_id": "span_1",
            "trace_id": "my_first_trace",
            "parent_span_id": None,
            "name": "process_request",
            "kind": "SERVER",
            "start_time": 1000,
            "end_time": 1500,
            "status": "OK",
            "attributes": {},
        }
    ],
}

result = client.submit_trace(trace)
print(f"Ingested: {result['trace_id']}")

# Run diagnostics
detail = client.get_trace_detail("my_first_trace")
print(f"Findings: {detail['finding_count']}")

client.close()
```

## Run the Benchmark Suite

```bash
uv run python scripts/benchmark.py
```

Expected output: `Benchmark suite: 12/12 passed`

## Next Steps

- Explore the API at `http://localhost:8000/docs`
- View the dashboard at `http://localhost:5173`
- Read `docs/architecture/ARCHITECTURE.md` for design details
- Read `docs/guides/ADDING_DIAGNOSTIC_RULES.md` to add custom detectors
