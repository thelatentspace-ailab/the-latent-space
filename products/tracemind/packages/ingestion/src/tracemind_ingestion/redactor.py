"""Trace redaction: removes sensitive data before persistence."""

from __future__ import annotations

import re
from typing import Any

# Common secret patterns
_SECRET_PATTERNS = [
    re.compile(r"(?i)(api[_-]?key|apikey)\s*[:=]\s*[^\s,}]+", re.IGNORECASE),
    re.compile(r"(?i)(secret|token|password|passwd|pwd)\s*[:=]\s*[^\s,}]+", re.IGNORECASE),
    re.compile(r"(?i)(authorization|bearer)\s+[^\s,}]+", re.IGNORECASE),
    re.compile(r"(?i)(sk-[a-zA-Z0-9]{20,})", re.IGNORECASE),  # OpenAI-style keys
    re.compile(r"(?i)(ghp_[a-zA-Z0-9]{36,})", re.IGNORECASE),  # GitHub tokens
    re.compile(r"(?i)(xoxb-[a-zA-Z0-9-]+)", re.IGNORECASE),  # Slack tokens
]

# Sensitive key names whose values should always be redacted
_SENSITIVE_KEYS = {
    "api_key",
    "apikey",
    "secret",
    "token",
    "password",
    "passwd",
    "pwd",
    "authorization",
    "bearer",
    "api_secret",
    "private_key",
    "access_token",
    "refresh_token",
    "client_secret",
}


class RedactionResult:
    """Result of trace redaction."""

    def __init__(
        self, redacted_attributes: dict[str, Any], redacted_count: int, patterns_matched: list[str]
    ):
        self.redacted_attributes = redacted_attributes
        self.redacted_count = redacted_count
        self.patterns_matched = patterns_matched


class TraceRedactor:
    """Redacts sensitive values from trace attributes and events."""

    def __init__(self, custom_patterns: list[re.Pattern[str]] | None = None, enabled: bool = True):
        self._patterns = list(_SECRET_PATTERNS)
        if custom_patterns:
            self._patterns.extend(custom_patterns)
        self._enabled = enabled

    def redact_attributes(self, attributes: dict[str, Any]) -> RedactionResult:
        """Redact sensitive values in a dictionary of attributes.

        Returns a new dict with sensitive string values replaced by [REDACTED].
        """
        if not self._enabled:
            return RedactionResult(
                redacted_attributes=dict(attributes), redacted_count=0, patterns_matched=[]
            )

        redacted: dict[str, Any] = {}
        redacted_count = 0
        patterns_matched: set[str] = set()

        for key, value in attributes.items():
            new_value, count, matched = self._redact_value(key, value)
            redacted[key] = new_value
            redacted_count += count
            patterns_matched.update(matched)

        return RedactionResult(
            redacted_attributes=redacted,
            redacted_count=redacted_count,
            patterns_matched=sorted(patterns_matched),
        )

    def redact_events(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Redact sensitive values in a list of span events."""
        if not self._enabled:
            return [dict(e) for e in events]

        redacted_events: list[dict[str, Any]] = []
        for event in events:
            new_event: dict[str, Any] = {}
            for key, value in event.items():
                new_value, _, _ = self._redact_value(key, value)
                new_event[key] = new_value
            redacted_events.append(new_event)
        return redacted_events

    def _redact_value(self, key: str, value: Any) -> tuple[Any, int, list[str]]:
        """Redact a single value, returning (redacted_value, count, patterns_matched)."""
        count = 0
        matched: list[str] = []

        if isinstance(value, str):
            new_value = value
            # Redact if the key itself is (or contains) a sensitive field name.
            # Substring matching catches prefixed keys such as "openai_api_key"
            # or "db_password". Over-redaction is acceptable for a security tool.
            lowered_key = key.lower()
            if any(sensitive in lowered_key for sensitive in _SENSITIVE_KEYS):
                new_value = "[REDACTED]"
                count += 1
                matched.append(f"sensitive_key:{key}")
            for pattern in self._patterns:
                if pattern.search(new_value):
                    pattern_name = pattern.pattern[:40]
                    if pattern_name not in matched:
                        matched.append(pattern_name)
                    new_value = pattern.sub("[REDACTED]", new_value)
                    count += 1
            return new_value, count, matched

        if isinstance(value, dict):
            new_dict: dict[str, Any] = {}
            for k, v in value.items():
                new_v, c, m = self._redact_value(k, v)
                new_dict[k] = new_v
                count += c
                matched.extend(m)
            return new_dict, count, matched

        if isinstance(value, list):
            new_list: list[Any] = []
            for item in value:
                new_item, c, m = self._redact_value("", item)
                new_list.append(new_item)
                count += c
                matched.extend(m)
            return new_list, count, matched

        return value, count, matched
