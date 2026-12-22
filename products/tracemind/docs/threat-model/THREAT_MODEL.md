# TraceMind Threat Model

## Scope

TraceMind is a local-first developer tool that ingests, stores, and analyzes AI execution traces. It handles potentially sensitive data including prompts, retrieved documents, tool arguments, and model outputs.

## Assets

1. Execution traces (span data, attributes, events)
2. Prompt and response text
3. Retrieved document contents
4. Tool arguments (may contain secrets)
5. User configuration (redaction rules, retention, local AI settings)
6. SQLite database files

## Threats

| ID | Threat | Severity | Mitigation |
|---|---|---|---|
| T1 | Sensitive information (PII, secrets) captured in prompts/responses | High | Configurable redaction before persistence; secret pattern detection |
| T2 | Malicious trace payloads (oversized, malformed JSON, deep nesting) | High | Payload size limits; input validation; safe deserialization |
| T3 | HTML/script injection through trace content rendered in frontend | Medium | Safe frontend rendering; Content-Security-Policy; output encoding |
| T4 | Database corruption or unauthorized local access | Medium | Parameterized queries; SQLite WAL mode; file permissions |
| T5 | Accidental external data transmission | Critical | No telemetry by default; no external AI calls; local-only by default |
| T6 | Malicious imported trace files executing code | High | No execution of imported tool calls; import is read-only analysis |
| T7 | Secrets in tool arguments persisted to disk | High | Secret pattern detection; configurable redaction rules |

## Security controls

- Input validation on all ingestion endpoints
- Payload size limits (configurable, default 10MB per trace)
- Safe JSON deserialization (no `eval`, no `pickle`)
- Configurable redaction before persistence
- Secret pattern detection (API keys, tokens, passwords)
- Parameterized database queries (SQLAlchemy ORM)
- Safe frontend rendering (React default escaping)
- No telemetry or external network communication by default
- Local AI (Ollama) disabled by default; explicit user activation required

## Limitations

- Local binding alone does not provide complete authentication or isolation
- Physical access to the machine grants access to SQLite files
- Redaction is pattern-based and may not catch all secret formats

## Security policy

See [SECURITY.md](SECURITY.md) for reporting and disclosure process.