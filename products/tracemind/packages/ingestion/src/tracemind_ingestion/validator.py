"""Trace validation: checks incoming trace payloads for structural integrity."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class ValidationResult:
    """Result of trace validation."""

    is_valid: bool
    errors: list[str]
    warnings: list[str]


class TraceValidator:
    """Validates raw trace payloads before normalization."""

    MAX_SPAN_COUNT = 10_000
    MAX_ATTRIBUTE_COUNT = 500
    MAX_TRACE_ID_LENGTH = 256

    def validate(
        self, trace_id: str | None, spans: list[dict[str, Any]] | None, service_name: str | None
    ) -> ValidationResult:
        """Validate a raw trace payload.

        Returns:
            ValidationResult indicating whether the payload is valid,
            along with any errors or warnings.
        """
        errors: list[str] = []
        warnings: list[str] = []

        if not trace_id or not isinstance(trace_id, str):
            errors.append("trace_id is required and must be a non-empty string")
        elif len(trace_id) > self.MAX_TRACE_ID_LENGTH:
            errors.append(f"trace_id exceeds {self.MAX_TRACE_ID_LENGTH} characters")

        if spans is None:
            errors.append("spans are required")
        elif not isinstance(spans, list):
            errors.append("spans must be a list")
        elif len(spans) > self.MAX_SPAN_COUNT:
            errors.append(f"spans count ({len(spans)}) exceeds maximum ({self.MAX_SPAN_COUNT})")
        else:
            for i, span in enumerate(spans):
                if not isinstance(span, dict):
                    errors.append(f"span[{i}] must be an object")
                    continue
                if not span.get("span_id"):
                    errors.append(f"span[{i}] is missing span_id")
                if not span.get("name"):
                    warnings.append(f"span[{i}] is missing a name")

        if service_name is not None and not isinstance(service_name, str):
            errors.append("service_name must be a string if provided")

        return ValidationResult(is_valid=len(errors) == 0, errors=errors, warnings=warnings)
