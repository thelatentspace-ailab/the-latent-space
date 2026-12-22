# TraceMind Architecture

## Overview

TraceMind is a modular monolith. The system follows a strict layered architecture:

```
AI APPLICATION
    |
    v
OPENTELEMETRY TRACE INGESTION
    |
    v
TRACE NORMALIZATION
    |
    v
VALIDATION AND REDACTION
    |
    v
PERSISTENT TRACE STORAGE (SQLite)
    |
    v
EXECUTION GRAPH RECONSTRUCTION
    |
    +-----------------------+
    |                       |
    v                       v
ANALYTICS ENGINE       DIAGNOSTIC ENGINE
    |                       |
    |                       v
    |                 HYPOTHESIS ENGINE
    |                       |
    |                       v
    |                 EVIDENCE ENGINE
    |                       |
    +-----------+-----------+
                |
                v
       INVESTIGATION RESULTS
                |
                v
          FASTAPI BACKEND
                |
                v
          REACT FRONTEND
```

## Layer responsibilities

### Ingestion layer
- Accepts OTLP over HTTP (JSON and protobuf)
- Interprets OpenInference-compatible AI spans
- Normalizes trace/span representations
- Validates and redacts sensitive data

### Storage layer
- SQLite via SQLAlchemy 2.x
- Alembic versioned migrations
- Repository pattern (interface + implementation)
- JSON columns for variable attributes
- WAL mode for concurrent reads

### Graph engine
- Reconstructs parent-child span hierarchies
- Detects orphans, missing parents, cycles
- Computes critical paths and timelines
- Independent of frontend and API

### Diagnostic engine
- Pluggable detector registry
- Each detector is independently testable
- Structured findings with evidence, severity, limitations
- Deterministic (no LLM required)

### Hypothesis engine
- Combines related findings into ranked hypotheses
- Distinguishes facts, correlations, and inferred causality
- Documented, deterministic confidence calculation

### Evidence engine
- Links every finding to supporting span references
- Enables frontend navigation from finding → span

### API layer
- FastAPI, no business logic in handlers
- Typed API contracts via Pydantic v2
- Repository interfaces for persistence abstraction

### Frontend layer
- React + TypeScript + Vite
- TanStack Query for server state
- React Flow for execution graph visualization
- shadcn/ui components

## Dependency boundaries

- Domain models (`packages/core`) depend on nothing
- Ingestion (`packages/ingestion`) depends on core
- Storage (`packages/storage`) depends on core
- Graph engine (`packages/trace_engine`) depends on core, storage
- Diagnostics/analytics depend on core, trace_engine
- API (`apps/api`) depends on all packages
- Frontend (`apps/web`) depends on API only via HTTP

## Optional local AI

- Ollama integration disabled by default
- Receives only redacted evidence
- Never modifies deterministic results
- Clearly labeled AI-generated explanations

## ADRs

See `docs/decisions/` for architectural decision records.