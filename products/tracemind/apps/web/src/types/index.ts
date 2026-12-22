export type TraceSpan = {
  span_id: string
  trace_id: string
  parent_span_id: string | null
  name: string
  kind: string
  start_time: string | null
  end_time: string | null
  duration_ms: number | null
  status: string
  attributes: Record<string, any>
  events: any[]
  resource_attributes: Record<string, any>
  has_error: boolean
  is_ai_span: boolean
}

export type Trace = {
  trace_id: string
  root_span_id: string | null
  start_time: string | null
  end_time: string | null
  duration_ms: number | null
  status: string
  service_name: string
  environment: string
  release: string | null
  metadata: Record<string, any>
}

export type TraceMetrics = {
  total_traces: number
  successful_traces: number
  failed_traces: number
  cancelled_traces: number
  unknown_status_traces: number
  failure_rate: number
  success_rate: number
  duration_stats: any
  token_stats: any | null
  by_status: Record<string, number>
  by_service: Record<string, number>
  by_environment: Record<string, number>
  by_release: Record<string, number>
  by_hour: Record<string, number>
  sample_size_warning: string | null
  model_statistics: any[]
  failure_categories: any[]
}

export type Finding = {
  finding_id: string
  detector_name: string
  title: string
  description: string
  severity: string
  confidence: string
  category: string
  span_ids: string[]
  evidence: Record<string, any>
  limitations: string
  recommended_actions: string[]
  is_actionable: boolean
  has_evidence: boolean
}

export type FindingEvidence = {
  finding_id: string
  title: string
  description: string
  severity: string
  confidence: string
  evidence: Record<string, any>
  limitations: string
  span_references: any[]
  recommended_actions: string[]
}

export type HealthResponse = { status: string }
