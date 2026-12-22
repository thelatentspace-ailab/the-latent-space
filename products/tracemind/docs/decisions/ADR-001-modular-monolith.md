# ADR-001: Modular Monolith Architecture

## Status

Accepted

## Context

TraceMind needs to be a credible open-source developer tool that is easy to install, understand, and extend. Distributed architectures (microservices, Kubernetes, Kafka, Redis) introduce operational complexity that is unjustified for a local-first forensic tool.

## Decision

Implement TraceMind as a modular monolith with clean package boundaries:
- `packages/core` — domain models
- `packages/ingestion` — OTLP ingestion and normalization
- `packages/storage` — SQLite persistence via SQLAlchemy
- `packages/trace_engine` — execution graph reconstruction
- `packages/analytics` — metrics and statistics
- `packages/diagnostics` — diagnostic detectors and hypothesis engine
- `packages/integrations` — framework integrations (LangChain, LangGraph)
- `packages/evaluation` — benchmark suite
- `apps/api` — FastAPI backend
- `apps/web` — React frontend
- `sdk/python` — Python client SDK

## Consequences

### Positive
- Simple deployment (single Python process + SQLite file)
- Easy to understand and extend
- No distributed systems complexity
- All tests run locally without infrastructure
- Clear package boundaries prevent accidental coupling

### Negative
- Requires discipline to maintain package boundaries
- Future horizontal scaling would require refactoring to services
- Single process can become a bottleneck under very high ingestion volume (mitigated by local-first design)

## Alternatives considered

- **Microservices**: Rejected — excessive complexity for a local-first tool
- **Serverless**: Rejected — vendor lock-in, cold starts, not local-first
- **Modular monolith**: Selected — optimal balance of simplicity and extensibility