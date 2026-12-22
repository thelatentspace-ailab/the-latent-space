"""Application dependencies (repository, engine, etc.)."""

from __future__ import annotations

from tracemind_diagnostics import DetectorRegistry, DiagnosticEngine
from tracemind_diagnostics.detectors import (
    LLMErrorDetector,
    RepeatedToolDetector,
    RetrievalEmptyDetector,
    SlowSpanDetector,
    ToolErrorDetector,
)
from tracemind_ingestion import TraceNormalizer, TraceRedactor, TraceValidator
from tracemind_storage import Database, TraceRepository
from tracemind_trace_engine import GraphReconstructor


class AppState:
    """Holds shared application state (repositories, engines, etc.)."""

    def __init__(self) -> None:
        self.database = Database()
        self.database.create_tables()
        self.repository = TraceRepository(self.database)
        self.normalizer = TraceNormalizer()
        self.validator = TraceValidator()
        self.redactor = TraceRedactor()
        self.graph_reconstructor = GraphReconstructor()

        # Set up diagnostic engine with default detectors
        registry = DetectorRegistry()
        registry.register(LLMErrorDetector())
        registry.register(ToolErrorDetector())
        registry.register(RepeatedToolDetector())
        registry.register(RetrievalEmptyDetector())
        registry.register(SlowSpanDetector())
        self.diagnostic_engine = DiagnosticEngine(registry)

    def get_repository(self) -> TraceRepository:
        return self.repository

    def get_diagnostic_engine(self) -> DiagnosticEngine:
        return self.diagnostic_engine


_app_state: AppState | None = None


def get_app_state() -> AppState:
    """Get or create the application state singleton."""
    global _app_state
    if _app_state is None:
        _app_state = AppState()
    return _app_state
