export default function SettingsPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-slate-900 mb-6">
        Settings
      </h1>
      <div className="card">
        <h2 className="card-title">Configuration</h2>
        <p className="text-slate-600">
          TraceMind is configured via environment variables and the API.
        </p>
        <div className="mt-4 space-y-3">
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-sm">API Endpoint</span>
            <span className="text-xs font-mono text-slate-500">
              http://localhost:8000
            </span>
          </div>
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-sm">Storage</span>
            <span className="text-xs font-mono text-slate-500">
              SQLite (local)
            </span>
          </div>
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded border border-slate-100">
            <span className="text-sm">Telemetry</span>
            <span className="text-xs font-mono text-slate-500">
              Disabled
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
