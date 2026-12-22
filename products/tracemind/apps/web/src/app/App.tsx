import { Routes, Route } from "react-router-dom"
import OverviewPage from "@/features/overview/OverviewPage"
import TracesPage from "@/features/traces/TracesPage"
import TraceDetailPage from "@/features/traces/TraceDetailPage"
import InvestigationsPage from "@/features/investigations/InvestigationsPage"
import AnalyticsPage from "@/features/analytics/AnalyticsPage"
import SettingsPage from "@/features/settings/SettingsPage"
import Nav from "@/components/Nav"

export default function App() {
  return (
    <div className="tracemind-app">
      <Nav />
      <main className="tracemind-main">
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/traces" element={<TracesPage />} />
          <Route path="/traces/:traceId" element={<TraceDetailPage />} />
          <Route path="/investigations" element={<InvestigationsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  )
}
