"""Attribute domain model for trace span attributes."""

from __future__ import annotations

from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


class Attribute(BaseModel):
    """A single key-value attribute on a span or event."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    attribute_id: str = Field(
        default_factory=lambda: str(uuid4()), description="Unique attribute identifier"
    )
    key: str = Field(description="Attribute key")
    value: Any = Field(description="Attribute value")
    value_type: str = Field(
        default="string", description="Type of the value (string, number, boolean, etc.)"
    )
    redacted: bool = Field(default=False, description="Whether the value has been redacted")
