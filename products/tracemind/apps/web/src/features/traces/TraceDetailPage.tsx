import { useParams } from "react-router-dom"
import { useTraceDetail, useFindings, useFindingEvidence } from "@/lib/hooks"
import { Finding } from "@/services/api"
import { Link } from "react-router-dom"

type Span = {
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

type Graph = {
  trace_id: string
  root_span_ids: string[]
  orphan_span_ids: string[]
  warnings: string[]
  node_count: number
  edge_count: number
  nodes: Record<string, any>
}

type TraceDetail = {
  trace: {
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
  spans: Span[]
  graph: Graph
  findings: Finding[]
  graph_warnings: string[]
  finding_count: number
}

export default function TraceDetailPage() {
  const { traceId } = useParams<{ traceId: string }>()
  const { data: detail, isLoading, error } = useTraceDetail(traceId)
  const { data: findingsData } = useFindings(traceId)

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Trace Details</h1>
        <div className="mt-4 animate-pulse">Loading trace...</div>
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="p-6 text-red-600">
        <h1 className="text-2xl font-semibold">Trace Details</h1>
        <p>
          Error loading trace{" "}
          {traceId ? `: ${error.message}` : "— trace ID not provided"}
        </p>
        <Link to="/traces" className="mt-4 inline-block text-blue-600 hover:underline">
          ← Back to traces
        </Link>
      </div>
    )
  }

  const findings = findingsData?.findings ?? []

  return (
    <div className="p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <Link
            to="/traces"
            className="text-sm text-blue-600 hover:underline mb-2 block"
          >
            ← Back to traces
          </Link>
          <h1 className="text-2xl font-semibold text-slate-900">
            Trace {detail.trace.trace_id.slice(0, 16)}…
          </h1>
          <p className="text-slate-600">
            {detail.trace.service_name} · {detail.trace.environment}
          </p>
        </div>
        <div className="text-right">
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              detail.trace.status === "OK"
                ? "bg-green-100 text-green-700"
                : detail.trace.status === "ERROR"
                  ? "bg-red-100 text-red-700"
                  : "bg-slate-100 text-slate-700"
            }`}
          >
            {detail.trace.status}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <div className="card">
            <h2 className="card-title">Execution Graph</h2>
            <div className="overflow-x-auto">
              <div className="text-slate-400 text-sm p-4">
                {detail.graph.node_count} nodes ·
                {detail.graph.edge_count} edges ·
                Root: {detail.graph.root_span_ids.join(", ") || "none"}
              </div>
              {detail.graph_warnings.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                  {detail.graph_warnings.map((w, i) => (
                    <div key={i}>⚠ {w}</div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Spans ({detail.spans.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-slate-500">
                    <th className="pb-2">Name</th>
                    <th className="pb-2">Kind</th>
                    <th className="pb-2 text-right">Duration</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.spans.map((s) => (
                    <tr
                      key={s.span_id}
                      className="border-b last:border-0 hover:bg-slate-50/50"
                    >
                      <td className="py-2">
                        <span className="font-mono">{s.name}</span>
                      </td>
                      <td className="py-2">
                        <span className="px-2 py-0.5 rounded text-xs border">
                          {s.kind}
                        </span>
                      </td>
                      <td className="py-2 text-right font-mono">
                        {s.duration_ms ? Math.round(s.duration_ms) + " ms" : "—"}
                      </td>
                      <td className="py-2">
                        <span
                          className={`px-2 py-0.5 rounded text-xs ${
                            s.has_error
                              ? "bg-red-100 text-red-700 border border-red-200"
                              : "bg-green-100 text-green-700 border border-green-200"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1 space-y-6">
          <div className="card">
            <h2 className="card-title">Findings</h2>
            <p className="text-xs text-slate-500 mb-3">
              {findings.length} finding(s) detected
            </p>
            {findings.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                No issues detected
              </div>
            ) : (
              <div className="space-y-3">
                {findings.map((f) => (
                  <div
                    key={f.finding_id}
                    className={`p-3 rounded border ${
                      f.severity === "HIGH" || f.severity === "CRITICAL"
                        ? "bg-red-50 border-red-100"
                        : f.severity === "MEDIUM"
                          ? "bg-amber-50 border-amber-100"
                          : "bg-slate-50 border-slate-100"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-sm">{f.title}</div>
                        <div className="text-xs text-slate-600 mt-1">
                          {f.description}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          f.severity === "HIGH" || f.severity === "CRITICAL"
                            ? "bg-red-100 text-red-700"
                            : f.severity === "MEDIUM"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {f.severity}
                      </span>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button
                        className="text-xs text-blue-600 hover:underline px-2 py-1"
                        onClick={() => {
                          window.location.href = `/investigations?finding=${f.finding_id}`
                        }}
                      >
                        View Evidence
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
