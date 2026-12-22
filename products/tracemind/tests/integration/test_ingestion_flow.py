"""Integration tests for trace ingestion flow."""

from __future__ import annotations

from tracemind_ingestion import TraceNormalizer, TraceRedactor, TraceValidator


def test_validator_accepts_valid_payload():
    validator = TraceValidator()
    result = validator.validate(
        trace_id="trace_123",
        spans=[{"span_id": "span_1", "name": "test_span"}],
        service_name="test_service",
    )
    assert result.is_valid is True
    assert result.errors == []


def test_validator_rejects_missing_trace_id():
    validator = TraceValidator()
    result = validator.validate(trace_id="", spans=[], service_name=None)
    assert result.is_valid is False
    assert any("trace_id" in e for e in result.errors)


def test_normalizer_creates_spans():
    normalizer = TraceNormalizer()
    result = normalizer.normalize(
        trace_id="trace_123",
        spans=[
            {"span_id": "span_root", "name": "root_span", "kind": "INTERNAL", "status": "OK"},
            {
                "span_id": "span_child",
                "name": "child_span",
                "parent_span_id": "span_root",
                "kind": "LLM",
                "status": "OK",
            },
        ],
        service_name="test_service",
    )
    assert result.trace.trace_id == "trace_123"
    assert len(result.spans) == 2
    assert result.trace.root_span_id == "span_root"
    root = result.spans[0]
    child = result.spans[1]
    assert root.parent_span_id is None
    assert child.parent_span_id == "span_root"


def test_redactor_hides_secrets():
    redactor = TraceRedactor()
    result = redactor.redact_attributes({
        "api_key": "sk-1234567890abcdefghijkl",
        "normal_key": "normal_value",
        "password": "supersecret",  # noqa: S105 - test fixture for redaction
    })
    assert result.redacted_attributes["api_key"] == "[REDACTED]"
    assert result.redacted_attributes["password"] == "[REDACTED]"  # noqa: S105 - test assertion
    assert result.redacted_attributes["normal_key"] == "normal_value"
    assert result.redacted_count >= 2
