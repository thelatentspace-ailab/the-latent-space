import { useTraces } from "@/lib/hooks"
import { TraceListItem } from "@/services/api"
import { Link } from "react-router-dom"

export default function TracesPage() {
  const { data, isLoading, error } = useTraces({ limit: 50 })

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Traces</h1>
        <div className="mt-4 animate-pulse">Loading traces...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 text-red-600">
        <h1 className="text-2xl font-semibold">Traces</h1>
        <p>Error loading traces: {error.message}</p>
      </div>
    )
  }

  const traces = data?.traces ?? []

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Traces</h1>
          <p className="text-slate-600">
            Browse and search execution traces
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">
            Showing {traces.length} traces
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b text-xs text-slate-500 uppercase">
              <th className="pb-2">Trace ID</th>
              <th className="pb-2">Service</th>
              <th className="pb-2">Status</th>
              <th className="pb-2 text-right">Duration</th>
              <th className="pb-2 text-right">Start Time</th>
              <th className="pb-2">Environment</th>
            </tr>
          </thead>
          <tbody>
            {traces.map((t) => (
              <tr
                key={t.trace_id}
                className="border-b last:border-0 hover:bg-slate-50/50 cursor-pointer group"
                onClick={() => {
                  window.location.href = `/traces/${t.trace_id}`
                }}
              >
                <td className="py-3">
                  <span className="font-mono text-sm">{t.trace_id}</span>
                </td>
                <td className="py-3 text-sm">{t.service_name}</td>
                <td className="py-3 text-sm">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                      t.status === "OK"
                        ? "bg-green-100 text-green-700"
                        : t.status === "ERROR"
                          ? "bg-red-100 text-red-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {t.status}
                  </span>
                </td>
                <td className="py-3 text-sm text-right font-mono">
                  {t.duration_ms ? Math.round(t.duration_ms) + " ms" : "—"}
                </td>
                <td className="py-3 text-sm">
                  {t.start_time ? new Date(t.start_time).toLocaleTimeString() : "—"}
                </td>
                <td className="py-3 text-sm">{t.environment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {traces.length === 0 && (
        <div className="mt-8 text-center p-8 text-slate-500">
          <p>No traces found.</p>
          <p className="text-sm mt-2">
            Ingest a trace using the API or SDK to get started.
          </p>
        </div>
      )}
    </div>
  )
}
