"""TraceMind Python SDK."""

from __future__ import annotations

from typing import Any, cast

import httpx


def _json(response: httpx.Response) -> dict[str, Any]:
    """Return the response body as a typed JSON dictionary."""
    return cast("dict[str, Any]", response.json())


class TraceMindError(Exception):
    """Base exception for TraceMind SDK errors."""


class TraceMindClient:
    """Lightweight Python client for the TraceMind API.

    Example:
        from tracemind_sdk import TraceMindClient

        client = TraceMindClient(endpoint="http://localhost:8000")
        client.submit_trace(trace_data)
        findings = client.get_findings(trace_id="...")
    """

    def __init__(self, endpoint: str = "http://localhost:8000", *, timeout: float = 30.0) -> None:
        self._base_url = endpoint.rstrip("/")
        self._client = httpx.Client(base_url=self._base_url, timeout=timeout)

    def submit_trace(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Ingest an OpenTelemetry-compatible trace payload."""
        response = self._client.post("/api/v1/traces/ingest", json=payload)
        response.raise_for_status()
        return _json(response)

    def get_trace(self, trace_id: str) -> dict[str, Any]:
        """Retrieve a trace and its spans by trace ID."""
        response = self._client.get(f"/api/v1/traces/{trace_id}")
        response.raise_for_status()
        return _json(response)

    def get_trace_detail(self, trace_id: str) -> dict[str, Any]:
        """Get complete trace details including graph and diagnostics."""
        response = self._client.get(f"/api/v1/traces/{trace_id}/details")
        response.raise_for_status()
        return _json(response)

    def get_trace_graph(self, trace_id: str) -> dict[str, Any]:
        """Get the reconstructed execution graph for a trace."""
        response = self._client.get(f"/api/v1/traces/{trace_id}/graph")
        response.raise_for_status()
        return _json(response)

    def list_traces(
        self,
        *,
        limit: int = 50,
        offset: int = 0,
        service_name: str | None = None,
        status: str | None = None,
    ) -> dict[str, Any]:
        """List traces with optional filtering."""
        params: dict[str, Any] = {"limit": limit, "offset": offset}
        if service_name:
            params["service_name"] = service_name
        if status:
            params["status"] = status
        response = self._client.get("/api/v1/traces", params=params)
        response.raise_for_status()
        return _json(response)

    def delete_trace(self, trace_id: str) -> dict[str, Any]:
        """Delete a trace and all its spans."""
        response = self._client.delete(f"/api/v1/traces/{trace_id}")
        response.raise_for_status()
        return _json(response)

    def run_diagnostics(self, trace_id: str) -> dict[str, Any]:
        """Run diagnostic detection on a trace."""
        response = self._client.post(f"/api/v1/diagnostics/{trace_id}/run")
        response.raise_for_status()
        return _json(response)

    def get_findings(self, trace_id: str) -> dict[str, Any]:
        """Get all diagnostic findings for a trace."""
        response = self._client.get(f"/api/v1/findings/{trace_id}/findings")
        response.raise_for_status()
        return _json(response)

    def get_finding_evidence(self, trace_id: str, finding_id: str) -> dict[str, Any]:
        """Get detailed evidence for a specific finding."""
        response = self._client.get(f"/api/v1/findings/{trace_id}/findings/{finding_id}/evidence")
        response.raise_for_status()
        return _json(response)

    def get_analytics_overview(
        self, *, start_after: str | None = None, start_before: str | None = None
    ) -> dict[str, Any]:
        """Return high-level analytics overview."""
        params: dict[str, Any] = {}
        if start_after:
            params["start_after"] = start_after
        if start_before:
            params["start_before"] = start_before
        response = self._client.get("/api/v1/analytics/overview", params=params)
        response.raise_for_status()
        return _json(response)

    def get_percentiles(
        self, *, start_after: str | None = None, start_before: str | None = None
    ) -> dict[str, Any]:
        """Return latency percentiles across all traces."""
        params: dict[str, Any] = {}
        if start_after:
            params["start_after"] = start_after
        if start_before:
            params["start_before"] = start_before
        response = self._client.get("/api/v1/analytics/percentiles", params=params)
        response.raise_for_status()
        return _json(response)

    def compare_traces(
        self,
        group_a: list[str],
        group_b: list[str],
        *,
        label_a: str = "Group A",
        label_b: str = "Group B",
    ) -> dict[str, Any]:
        """Compare two groups of traces."""
        payload = {
            "group_a_ids": group_a,
            "group_b_ids": group_b,
            "label_a": label_a,
            "label_b": label_b,
        }
        response = self._client.post("/api/v1/compare/traces", json=payload)
        response.raise_for_status()
        return _json(response)

    def compare_releases(self, release_a: str, release_b: str) -> dict[str, Any]:
        """Compare two release versions."""
        payload = {"release_a": release_a, "release_b": release_b}
        response = self._client.post("/api/v1/compare/releases", json=payload)
        response.raise_for_status()
        return _json(response)

    def health(self) -> dict[str, Any]:
        """Check API health."""
        response = self._client.get("/health")
        response.raise_for_status()
        return _json(response)

    def close(self) -> None:
        """Close the HTTP client."""
        self._client.close()

    def __enter__(self) -> TraceMindClient:
        return self

    def __exit__(self, *args: Any) -> None:
        self.close()
