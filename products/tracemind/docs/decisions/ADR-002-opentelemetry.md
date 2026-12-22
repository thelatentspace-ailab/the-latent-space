# ADR-002: OpenTelemetry for Trace Ingestion

## Status

Accepted

## Context

TraceMind needs to ingest AI execution traces from diverse sources (LangChain, LangGraph, custom instrumentation, OpenAI SDK, etc.). OpenTelemetry is the industry standard for distributed tracing and provides OTLP (OpenTelemetry Protocol) for trace export.

## Decision

Use OpenTelemetry as the primary trace ingestion format:
- Accept OTLP over HTTP (JSON and protobuf)
- Interpret OpenInference-compatible AI spans (LLM, agent, tool, retrieval, embedding, chain)
- Use adapter pattern for framework-specific span conventions
- Graceful fallbacks for non-standard traces

## Consequences

### Positive
- Industry-standard interoperability
- Rich ecosystem of OpenTelemetry instrumentations
- OTLP is well-supported across frameworks
- OpenInference provides AI-specific span semantics

### Negative
- Not all agent frameworks emit OpenTelemetry by default
- Requires adapter code for each framework's span conventions
- OTLP protobuf support requires additional dependencies

## Alternatives considered

- **Custom JSON format**: Rejected — poor interoperability, reinvents the wheel
- **OpenInference only**: Rejected — too narrow, doesn't cover general execution traces
- **OpenTelemetry + OpenInference**: Selected — best balance of standard and AI-specific