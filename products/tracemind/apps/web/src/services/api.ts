"""TraceMind API client service."""

const API_BASE = import.meta.env.VITE_API_BASE || "/api";

type TraceSpan = {
  span_id: string;
  trace_id: string;
  parent_span_id: string | null;
  name: string;
  kind: string;
  start_time: string | null;
  end_time: string | null;
  duration_ms: number | null;
  status: string;
  attributes: Record<string, any>;
  events: any[];
  resource_attributes: Record<string, any>;
  has_error: boolean;
  is_ai_span: boolean;
};

type Trace = {
  trace_id: string;
  root_span_id: string | null;
  start_time: string | null;
  end_time: string | null;
  duration_ms: number | null;
  status: string;
  service_name: string;
  environment: string;
  release: string | null;
  metadata: Record<string, any>;
};

type TraceDetail = {
  trace: Trace;
  spans: TraceSpan[];
  graph: any;
  findings: any[];
  graph_warnings: string[];
  finding_count: number;
};

type TraceListItem = {
  trace_id: string;
  root_span_id: string | null;
  start_time: string | null;
  end_time: string | null;
  duration_ms: number | null;
  status: string;
  service_name: string;
  environment: string;
  release: string | null;
};

type IngestResponse = {
  trace_id: string;
  db_id: string;
  span_count: number;
  warnings: string[];
  redaction_count: number;
};

type AnalyticsOverview = {
  total_traces: number;
  successful_traces: number;
  failed_traces: number;
  cancelled_traces: number;
  unknown_status_traces: number;
  failure_rate: number;
  success_rate: number;
  duration_stats: any;
  token_stats: any | null;
  by_status: Record<string, number>;
  by_service: Record<string, number>;
  by_environment: Record<string, number>;
  by_release: Record<string, number>;
  by_hour: Record<string, number>;
  sample_size_warning: string | null;
  model_statistics: any[];
  failure_categories: any[];
};

type Percentiles = {
  count: number;
  p50: number | null;
  p95: number | null;
  p99: number | null;
  min: number | null;
  max: number | null;
  mean: number | null;
};

type Finding = {
  finding_id: string;
  detector_name: string;
  title: string;
  description: string;
  severity: string;
  confidence: string;
  category: string;
  span_ids: string[];
  evidence: Record<string, any>;
  limitations: string;
  recommended_actions: string[];
  is_actionable: boolean;
  has_evidence: boolean;
};

type FindingEvidence = {
  finding_id: string;
  title: string;
  description: string;
  severity: string;
  confidence: string;
  evidence: Record<string, any>;
  limitations: string;
  span_references: any[];
  recommended_actions: string[];
};

type HealthResponse = { status: string };

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const traceMindApi = {
  health: (): Promise<HealthResponse> => request("/health"),

  ingestTrace: (payload: any): Promise<IngestResponse> =>
    request("/api/v1/traces/ingest", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listTraces: (
    params?: { limit?: number; offset?: number; service_name?: string; status?: string },
  ): Promise<{ traces: TraceListItem[]; limit: number; offset: number }> => {
    const search = new URLSearchParams();
    if (params?.limit) search.set("limit", String(params.limit));
    if (params?.offset) search.set("offset", String(params.offset));
    if (params?.service_name) search.set("service_name", params.service_name);
    if (params?.status) search.set("status", params.status);
    return request(`/api/v1/traces?${search}`);
  },

  getTrace: (traceId: string): Promise<{ trace: Trace; spans: TraceSpan[] }> =>
    request(`/api/v1/traces/${traceId}`),

  getTraceDetail: (traceId: string): Promise<TraceDetail> =>
    request(`/api/v1/traces/${traceId}/details`),

  getTraceGraph: (traceId: string): Promise<any> =>
    request(`/api/v1/traces/${traceId}/graph`),

  deleteTrace: (traceId: string): Promise<{ status: string; trace_id: string }> =>
    request(`/api/v1/traces/${traceId}`, { method: "DELETE" }),

  runDiagnostics: (traceId: string): Promise<any> =>
    request(`/api/v1/diagnostics/${traceId}/run`, { method: "POST" }),

  getFindings: (traceId: string): Promise<{ trace_id: string; findings: Finding[]; finding_count: number }> =>
    request(`/api/v1/findings/${traceId}/findings`),

  getFindingEvidence: (traceId: string, findingId: string): Promise<FindingEvidence> =>
    request(`/api/v1/findings/${traceId}/findings/${findingId}/evidence`),

  getAnalyticsOverview: (
    params?: { start_after?: string; start_before?: string },
  ): Promise<AnalyticsOverview> => {
    const search = new URLSearchParams();
    if (params?.start_after) search.set("start_after", params.start_after);
    if (params?.start_before) search.set("start_before", params.start_before);
    return request(`/api/v1/analytics/overview?${search}`);
  },

  getPercentiles: (
    params?: { start_after?: string; start_before?: string },
  ): Promise<Percentiles> => {
    const search = new URLSearchParams();
    if (params?.start_after) search.set("start_after", params.start_after);
    if (params?.start_before) search.set("start_before", params.start_before);
    return request(`/api/v1/analytics/percentiles?${search}`);
  },

  compareTraces: (
    groupA: string[],
    groupB: string[],
    labelA?: string,
    labelB?: string,
  ): Promise<any> =>
    request("/api/v1/compare/traces", {
      method: "POST",
      body: JSON.stringify({ group_a_ids: groupA, group_b_ids: groupB, label_a: labelA, label_b: labelB }),
    }),

  compareReleases: (
    releaseA: string,
    releaseB: string,
  ): Promise<any> =>
    request("/api/v1/compare/releases", {
      method: "POST",
      body: JSON.stringify({ release_a: releaseA, release_b: releaseB }),
    }),
};
