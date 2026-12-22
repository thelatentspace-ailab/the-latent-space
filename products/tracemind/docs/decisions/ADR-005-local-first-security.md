# ADR-005: Local-First Security and Privacy

## Status

Accepted

## Context

TraceMind processes potentially sensitive AI execution data including prompts, PII, retrieved documents, and tool arguments that may contain secrets. Security and privacy must be first-class concerns.

## Decision

Local-first security model:
- No telemetry or external network communication by default
- No mandatory API keys
- Configurable redaction before persistence
- Secret pattern detection (API keys, tokens, passwords)
- No automatic uploading or external AI calls
- Local AI (Ollama) disabled by default; explicit user activation
- Safe serialization (no pickle/eval)
- Parameterized database queries
- Safe frontend rendering

## Consequences

### Positive
- Data never leaves the user's machine by default
- No compliance burden for cloud data processing
- Works in air-gapped environments
- Transparent data handling

### Negative
- Local device compromise exposes all trace data
- No centralized security monitoring
- Users are responsible for their own data backup and encryption

## Alternatives considered

- **Cloud-first with encryption**: Rejected — violates local-first principle, adds compliance burden
- **End-to-end encrypted cloud**: Rejected — complexity not justified for initial release
- **Local-first with opt-in cloud**: Selected — aligns with product vision and security principles