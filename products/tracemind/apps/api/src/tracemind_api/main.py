"""TraceMind FastAPI application entry point."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from tracemind_api.routes import analytics, comparison, diagnostics, findings, trace_details, traces

app = FastAPI(
    title="TraceMind API",
    description="AI Execution Forensics and Root-Cause Analysis Platform",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(traces.router, prefix="/api/v1/traces", tags=["traces"])
app.include_router(diagnostics.router, prefix="/api/v1/diagnostics", tags=["diagnostics"])
app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["analytics"])
app.include_router(comparison.router, prefix="/api/v1/compare", tags=["comparison"])
app.include_router(findings.router, prefix="/api/v1/findings", tags=["findings"])
app.include_router(trace_details.router, prefix="/api/v1/traces", tags=["trace-details"])


@app.get("/health")
async def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "healthy"}
