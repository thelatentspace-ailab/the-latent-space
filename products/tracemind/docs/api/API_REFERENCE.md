# TraceMind API Reference

## Base URL

```
http://localhost:8000
```

## Authentication

No authentication is required by default. TraceMind is designed for local-first use.

## Endpoints

### Health

**GET** `/health`

Returns service health status.

```json
{ "status": "healthy" }
```

### Trace Ingestion

**POST** `/api/v1/traces/ingest`

Ingest an OpenTelemetry-compatible trace.

Request body:
```json
{
  "trace_id": "string",
  "service_name": "string",
  "environment": "string",
  "release": "string",
  "spans": [
    {
      "span_id": "string",
      "trace_id": "string",
      "parent_span_id": "string",
      "name": "string",
      "kind": "string",
      "start_time": "ISO 8601",
      "end_time": "ISO 8601",
      "status": "string",
      "attributes": {},
      "events": [],
      "resource_attributes": {}
    }
  ]
}
```

Response:
```json
{
  "trace_id": "string",
  "db_id": "string",
  "span_count": 0,
  "warnings": [],
  "redaction_count": 0
}
```

### Get Trace

**GET** `/api/v1/traces/{trace_id}`

Returns a trace and its spans.

### Get Trace Details

**GET** `/api/v1/traces/{trace_id}/details`

Returns trace, spans, execution graph, and diagnostic findings in one response.

### Get Execution Graph

**GET** `/api/v1/traces/{trace_id}/graph`

Returns the reconstructed execution graph with nodes, edges, and root spans.

### List Traces

**GET** `/api/v1/traces`

Query parameters: `limit`, `offset`, `service_name`, `status`

### Delete Trace

**DELETE** `/api/v1/traces/{trace_id}`

### Run Diagnostics

**POST** `/api/v1/diagnostics/{trace_id}/run`

Runs all diagnostic detectors on a trace.

Response:
```json
{
  "trace_id": "string",
  "graph": { ... },
  "findings": [ { ... } ],
  "finding_count": 0,
  "warnings": []
}
```

### Get Findings

**GET** `/api/v1/findings/{trace_id}/findings`

Returns all diagnostic findings for a trace.

### Get Finding Evidence

**GET** `/api/v1/findings/{trace_id}/findings/{finding_id}/evidence`

Returns detailed evidence for a specific finding, including span references.

### Analytics Overview

**GET** `/api/v1/analytics/overview`

Query parameters: `start_after`, `start_before`

Returns aggregate metrics: counts, rates, duration distributions, model statistics, failure categories.

### Latency Percentiles

**GET** `/api/v1/analytics/percentiles`

Returns P50, P95, P99 latency across all traces.

### Compare Traces

**POST** `/api/v1/compare/traces`

Body: `{ "group_a_ids": [...], "group_b_ids": [...], "label_a": "string", "label_b": "string" }`

### Compare Releases

**POST** `/api/v1/compare/releases`

Body: `{ "release_a": "string", "release_b": "string" }`

### Compare Time Periods

**POST** `/api/v1/compare/time-periods`

Body: `{ "period_a_start": "ISO 8601", "period_a_end": "ISO 8601", "period_b_start": "ISO 8601", "period_b_end": "ISO 8601" }`

## Python SDK

```python
from tracemind_sdk import TraceMindClient

client = TraceMindClient(endpoint="http://localhost:8000")
client.submit_trace(trace_data)
client.get_trace(trace_id)
client.get_trace_detail(trace_id)
client.get_findings(trace_id)
client.get_finding_evidence(trace_id, finding_id)
client.get_analytics_overview()
client.get_percentiles()
client.compare_traces(group_a, group_b)
client.compare_releases(release_a, release_b)
client.health()
client.close()
```

## Error Responses

All errors return JSON with a `detail` field:

```json
{ "detail": "Error message" }
```

HTTP status codes:
- 200: Success
- 400: Bad request (validation error)
- 404: Not found
- 500: Internal server error

## Rate Limiting

No rate limiting is implemented by default. TraceMind is designed for single-user local use.

## CORS

CORS is enabled for all origins by default. Configure `CORSMiddleware` in `apps/api/src/tracemind_api/main.py` for production.
