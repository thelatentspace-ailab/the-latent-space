import { TraceMetrics } from "@/types"
import { useAnalyticsOverview } from "@/lib/hooks"

type MetricCardProps = {
  title: string
  value: string | number
  subtitle?: string
  trend?: string
  trendUp?: boolean
}

function MetricCard({
  title,
  value,
  subtitle,
  trend,
  trendUp,
}: MetricCardProps) {
  return (
    <div className="metric-card">
      <div className="metric-title">{title}</div>
      <div className="metric-value">{value}</div>
      {subtitle && <div className="metric-subtitle">{subtitle}</div>}
      {trend !== undefined && (
        <div className={`metric-trend ${trendUp ? "trend-up" : "trend-down"}`}>
          {trend}
        </div>
      )}
    </div>
  )
}

export default function OverviewPage() {
  const { data, isLoading, error } = useAnalyticsOverview()

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <div className="mt-4 animate-pulse">Loading metrics...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 text-red-600">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p>Error loading metrics: {error.message}</p>
      </div>
    )
  }

  const metrics = data as TraceMetrics

  return (
    <div className="p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Overview</h1>
          <p className="text-slate-600">
            AI execution forensics at a glance
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">
            Last updated
          </p>
          <p className="text-sm font-mono">{new Date().toLocaleTimeString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <MetricCard
          title="Total Traces"
          value={metrics.total_traces}
          subtitle="Executions analyzed"
        />
        <MetricCard
          title="Success Rate"
          value={`${metrics.success_rate}%`}
          trend={`${100 - metrics.failure_rate}%`}
          trendUp={metrics.failure_rate < 10}
        />
        <MetricCard
          title="Failed"
          value={metrics.failed_traces}
          trend={`${metrics.failure_rate.toFixed(1)}% failure rate`}
          trendUp={metrics.failure_rate === 0}
        />
        <MetricCard
          title="Avg Duration"
          value={
            metrics.duration_stats?.mean
              ? Math.round(metrics.duration_stats.mean) + " ms"
              : "—"
          }
        />
      </div>

      {metrics.sample_size_warning && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded">
          <p className="text-sm text-amber-800">
            {metrics.sample_size_warning}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="card-title">Failure Rate by Status</h2>
          <div className="space-y-3">
            {Object.entries(metrics.by_status).map(([status, count]) => (
              <div key={status} className="flex justify-between items-center">
                <span className="text-sm text-slate-600">{status}</span>
                <span className="font-mono text-sm">{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2 className="card-title">Traces by Service</h2>
          <div className="space-y-3">
            {Object.entries(metrics.by_service).map(([service, count]) => (
              <div key={service} className="flex justify-between items-center">
                <span className="text-sm text-slate-600">{service}</span>
                <span className="font-mono text-sm">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {metrics.model_statistics && metrics.model_statistics.length > 0 && (
        <div className="mt-8 card">
          <h2 className="card-title">Model Performance</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-xs text-slate-500">
                  <th>Model</th>
                  <th className="text-right">Invocations</th>
                  <th className="text-right">Error Rate</th>
                  <th className="text-right">Avg Duration</th>
                  <th className="text-right">P95 Duration</th>
                </tr>
              </thead>
              <tbody>
                {metrics.model_statistics.map((m) => (
                  <tr key={m.model} className="border-b last:border-0">
                    <td className="text-sm">{m.model}</td>
                    <td className="text-sm text-right font-mono">
                      {m.invocation_count}
                    </td>
                    <td className="text-sm text-right font-mono">
                      {m.error_rate}%
                    </td>
                    <td className="text-sm text-right font-mono">
                      {m.avg_duration_ms ?? "—"} ms
                    </td>
                    <td className="text-sm text-right font-mono">
                      {m.p95_duration_ms ?? "—"} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {metrics.failure_categories && metrics.failure_categories.length > 0 && (
        <div className="mt-6 card">
          <h2 className="card-title">Failure Categories</h2>
          <div className="space-y-3">
            {metrics.failure_categories.map((f) => (
              <div key={f.category} className="flex justify-between items-center">
                <span className="text-sm">{f.category}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono">{f.count}</span>
                  <span className="text-xs text-slate-500">{f.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
