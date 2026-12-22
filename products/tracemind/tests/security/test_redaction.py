"""Security tests for TraceMind."""

from __future__ import annotations

from tracemind_ingestion import TraceRedactor


def test_redactor_hides_api_keys():
    """API keys in attributes should be redacted."""
    redactor = TraceRedactor()
    result = redactor.redact_attributes({
        "api_key": "sk-1234567890abcdefghijkl",
        "openai_api_key": "sk-proj-abc123def456",
        "normal_key": "safe_value",
    })
    assert result.redacted_attributes["api_key"] == "[REDACTED]"
    assert result.redacted_attributes["openai_api_key"] == "[REDACTED]"
    assert result.redacted_attributes["normal_key"] == "safe_value"
    assert result.redacted_count >= 2


def test_redactor_hides_passwords():
    """Password fields should be redacted by sensitive key name."""
    redactor = TraceRedactor()
    result = redactor.redact_attributes({
        "password": "supersecret123",
        "db_password": "db_secret",
        "safe_field": "visible",
    })
    assert result.redacted_attributes["password"] == "[REDACTED]"  # noqa: S105
    assert result.redacted_attributes["db_password"] == "[REDACTED]"  # noqa: S105
    assert result.redacted_attributes["safe_field"] == "visible"


def test_redactor_hides_tokens():
    """Token patterns should be redacted."""
    redactor = TraceRedactor()
    result = redactor.redact_attributes({
        "authorization": "Bearer ghp_1234567890abcdefghijklmnopqrstuvwxyz",
        "xoxb_token": "xoxb-1234-5678-9012",
    })
    assert "[REDACTED]" in result.redacted_attributes["authorization"]
    assert "[REDACTED]" in result.redacted_attributes["xoxb_token"]


def test_redactor_nested_dict():
    """Nested dict attributes should be recursively redacted."""
    redactor = TraceRedactor()
    result = redactor.redact_attributes({
        "config": {"api_key": "sk-nested1234567890abcdef", "host": "localhost"}
    })
    assert result.redacted_attributes["config"]["api_key"] == "[REDACTED]"
    assert result.redacted_attributes["config"]["host"] == "localhost"


def test_redactor_list_values():
    """List attribute values should be redacted."""
    redactor = TraceRedactor()
    result = redactor.redact_attributes({"keys": ["sk-list1234567890abcdef", "safe_key"]})
    assert result.redacted_attributes["keys"][0] == "[REDACTED]"
    assert result.redacted_attributes["keys"][1] == "safe_key"


def test_redactor_preserves_non_sensitive():
    """Non-sensitive attributes should pass through unchanged."""
    redactor = TraceRedactor()
    attrs = {"span.name": "my_span", "duration_ms": 100.5, "status": "OK", "http.status_code": 200}
    result = redactor.redact_attributes(attrs)
    assert result.redacted_attributes == attrs
    assert result.redacted_count == 0


def test_redactor_events():
    """Span events should also be redacted."""
    redactor = TraceRedactor()
    events = [
        {"name": "login", "password": "secret123"},
        {"name": "request", "api_key": "sk-event1234567890abcdef"},
        {"name": "safe", "message": "hello"},
    ]
    redacted = redactor.redact_events(events)
    assert redacted[0]["password"] == "[REDACTED]"  # noqa: S105
    assert redacted[1]["api_key"] == "[REDACTED]"
    assert redacted[2]["message"] == "hello"
