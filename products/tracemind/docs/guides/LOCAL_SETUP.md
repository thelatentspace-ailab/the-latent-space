# TraceMind Local Setup

## Backend Setup

### Option 1: Using uv (Recommended)

```bash
cd /path/to/tracemind
uv sync --all-extras
```

This creates a `.venv` with all dependencies including dev tools.

### Option 2: Using pip

```bash
cd /path/to/tracemind
pip install -e packages/core
pip install -e packages/ingestion
pip install -e packages/storage
pip install -e packages/trace_engine
pip install -e packages/diagnostics
pip install -e packages/analytics
pip install -e packages/comparison
pip install -e packages/integrations
pip install -e packages/evaluation
pip install -e apps/api
pip install -e sdk/python
```

## Frontend Setup

```bash
cd apps/web
npm install
npm run dev
```

## Database

TraceMind uses SQLite by default. The database file `tracemind.db` is created in the project root on first run. No database server is required.

To use a different database path, set the `TRACEMIND_DATABASE_URL` environment variable:

```bash
export TRACEMIND_DATABASE_URL="sqlite:///./data/tracemind.db"
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `TRACEMIND_DATABASE_URL` | `sqlite:///./tracemind.db` | SQLite database connection string |
| `TRACEMIND_API_BASE` | `http://localhost:8000` | API base URL for frontend |
| `TRACEMIND_MAX_SPANS` | `10000` | Maximum spans per trace |
| `TRACEMIND_REDACTION_ENABLED` | `true` | Enable secret redaction |

## Running in Development

```bash
# Terminal 1: Start API
make dev

# Terminal 2: Start frontend
cd apps/web && npm run dev
```

## Running Tests

```bash
# All tests
make test

# Backend only
uv run pytest tests/ packages/ apps/api/tests

# Frontend only
cd apps/web && npm test

# Security tests
uv run pytest tests/security/
```

## Code Quality

```bash
# Lint
make lint

# Format
make format

# Type check
make typecheck

# All checks
uv run ruff check packages/ apps/ sdk/ tests/ scripts/
uv run ruff format --check packages/ apps/ sdk/ tests/ scripts/
uv run mypy packages/ apps/ sdk/
```
