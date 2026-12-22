import { useParams } from "react-router-dom"
import { useFindingEvidence } from "@/lib/hooks"
import { Link } from "react-router-dom"

export default function InvestigationsPage() {
  const { finding } = useParams<{ finding: string }>()
  const { data: evidence, isLoading, error } = useFindingEvidence(
    "current",
    finding ?? ""
  )

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Investigation</h1>
        <div className="mt-4 animate-pulse">Loading evidence...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 text-red-600">
        <h1 className="text-2xl font-semibold">Investigation</h1>
        <p>Error: {error.message}</p>
        <Link to="/traces" className="mt-4 inline-block text-blue-600 hover:underline">
          ← Back to traces
        </Link>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-start mb-6">
        <Link
          to="/traces"
          className="text-sm text-blue-600 hover:underline mb-2 block"
        >
          ← Back to traces
        </Link>
        <h1 className="text-2xl font-semibold text-slate-900">
          Investigation{finding ? ` · ${finding.slice(0, 8)}…` : ""}
        </h1>
      </div>

      {evidence ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="card">
              <h2 className="card-title">{evidence.title}</h2>
              <p className="text-slate-600 mb-4">{evidence.description}</p>
              <div className="flex items-center gap-2 mb-4">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    evidence.severity === "HIGH" || evidence.severity === "CRITICAL"
                      ? "bg-red-100 text-red-700"
                      : evidence.severity === "MEDIUM"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {evidence.severity}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  Confidence: {evidence.confidence}
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded border border-slate-100">
                <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">
                  Evidence Summary
                </h3>
                <pre className="text-xs font-mono overflow-x-auto">
                  {JSON.stringify(evidence.evidence, null, 2)}
                </pre>
              </div>
              {evidence.limitations && (
                <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded text-xs text-amber-800">
                  <h4 className="font-semibold mb-1">Limitations</h4>
                  <p>{evidence.limitations}</p>
                </div>
              )}
            </div>

            <div className="card">
              <h2 className="card-title">Span References</h2>
              {evidence.span_references.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-sm">
                  No span references available
                </div>
              ) : (
                <div className="space-y-3">
                  {evidence.span_references.map((ref) => (
                    <div
                      key={ref.span_id}
                      className="p-3 rounded border border-slate-100 bg-slate-50"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-semibold text-sm">{ref.span_name}</span>
                        <span className="text-xs font-mono text-slate-500">
                          {ref.span_id.slice(0, 16)}…
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-xs px-2 py-0.5 rounded border">
                          {ref.span_kind}
                        </span>
                        <span className="text-xs font-mono text-right flex-1">
                          {ref.duration_ms ? Math.round(ref.duration_ms) + " ms" : "—"}
                        </span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded ${
                            ref.status === "ERROR"
                              ? "bg-red-100 text-red-700 border border-red-200"
                              : "bg-green-100 text-green-700 border border-green-200"
                          }`}
                        >
                          {ref.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="card">
              <h2 className="card-title">Recommended Actions</h2>
              {evidence.recommended_actions.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-sm">
                  No specific actions recommended
                </div>
              ) : (
                <ul className="space-y-2">
                  {evidence.recommended_actions.map((action, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="text-blue-600 mt-0.5">→</span>
                      {action}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <h2 className="card-title">Confidence</h2>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono">{evidence.confidence}</span>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      evidence.confidence === "HIGH"
                        ? "bg-green-500"
                        : evidence.confidence === "MEDIUM"
                          ? "bg-amber-500"
                          : "bg-slate-500"
                    }`}
                    style={{
                      width:
                        evidence.confidence === "HIGH"
                          ? "80%"
                          : evidence.confidence === "MEDIUM"
                            ? "50%"
                            : "20%",
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 text-slate-500">
          <p>No investigation data available.</p>
          {finding && (
            <p className="text-sm mt-2">
              Select a finding from the trace details page to investigate.
            </p>
          )}
          <Link
            to="/traces"
            className="mt-4 inline-block text-blue-600 hover:underline"
          >
            ← Back to traces
          </Link>
        </div>
      )}
    </div>
  )
}
