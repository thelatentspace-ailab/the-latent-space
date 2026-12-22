# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.1.0   | Yes       |

## Reporting a Vulnerability

Please report security vulnerabilities to hello@thelatentspace.dev.

## Security Practices

- No telemetry or external network communication by default
- Configurable redaction of sensitive data before persistence
- Secret pattern detection for API keys, tokens, and passwords
- Safe JSON deserialization (no pickle/eval)
- Parameterized database queries
- Local AI (Ollama) disabled by default

## Limitations

Local binding alone does not provide complete authentication or isolation. Physical access to the machine grants access to SQLite database files.