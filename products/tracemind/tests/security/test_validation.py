"""Security tests for trace ingestion validation."""

from __future__ import annotations

from tracemind_ingestion import TraceValidator


def test_validator_rejects_oversized_span_count():
    """Too many spans should be rejected."""
    validator = TraceValidator()
    too_many = [{"span_id": f"s{i}", "name": f"span_{i}"} for i in range(20000)]
    result = validator.validate("trace_id", too_many, None)
    assert result.is_valid is False
    assert any("exceeds maximum" in e for e in result.errors)


def test_validator_rejects_missing_span_id():
    """Spans without span_id should produce errors."""
    validator = TraceValidator()
    result = validator.validate("trace_id", [{"name": "no_id"}], None)
    assert result.is_valid is False
    assert any("span_id" in e for e in result.errors)


def test_validator_rejects_invalid_trace_id():
    """Empty or missing trace_id should be rejected."""
    validator = TraceValidator()
    result = validator.validate("", [], None)
    assert result.is_valid is False
    assert any("trace_id" in e for e in result.errors)

    result = validator.validate(None, [], None)
    assert result.is_valid is False


def test_validator_warns_on_missing_span_name():
    """Spans without names should warn but not fail."""
    validator = TraceValidator()
    result = validator.validate("trace_id", [{"span_id": "s1"}], None)
    assert result.is_valid is True
    assert any("missing a name" in w for w in result.warnings)


def test_validator_rejects_non_list_spans():
    """Spans must be a list."""
    validator = TraceValidator()
    result = validator.validate("trace_id", "not_a_list", None)
    assert result.is_valid is False
    assert any("spans must be a list" in e for e in result.errors)
