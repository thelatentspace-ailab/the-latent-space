import { useAnalyticsOverview, usePercentiles } from "@/lib/hooks"

export default function AnalyticsPage() {
  const { data: overview, isLoading: loadingOverview } =
    useAnalyticsOverview()
  const { data: percentiles, isLoading: loadingPercentiles } = usePercentiles()

  const loading = loadingOverview || loadingPercentiles

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <div className="mt-4 animate-pulse">Loading analytics...</div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">
        Analytics
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <h2 className="card-title">P50 Latency</h2>
          <div className="text-2xl font-mono text-slate-900">
            {percentiles?.p50 ? Math.round(percentiles.p50) + " ms" : "—"}
          </div>
        </div>
        <div className="card">
          <h2 className="card-title">P95 Latency</h2>
          <div className="text-2xl font-mono text-slate-900">
            {percentiles?.p95 ? Math.round(percentiles.p95) + " ms" : "—"}
          </div>
        </div>
        <div className="card">
          <h2 className="card-title">P99 Latency</h2>
          <div className="text-2xl font-mono text-slate-900">
            {percentiles?.p99 ? Math.round(percentiles.p99) + " ms" : "—"}
          </div>
        </div>
      </div>

      {overview && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h2 className="card-title">Traces by Hour</h2>
            <div className="space-y-3">
              {Object.entries(overview.by_hour || {}).map(([hour, count]) => (
                <div key={hour} className="flex justify-between items-center">
                  <span className="text-sm">{new Date(hour).toLocaleString()}</span>
                  <span className="font-mono text-sm">{count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h2 className="card-title">Failure Categories</h2>
            <div className="space-y-3">
              {overview.failure_categories?.map((f: any) => (
                <div key={f.category} className="flex justify-between items-center">
                  <span className="text-sm">{f.category}</span>
                  <span className="font-mono text-sm">
                    {f.count} ({f.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
