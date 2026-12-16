import { HashRouter, Navigate, Routes, Route } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { ROUTES } from './constants/routes'
import { DashboardView } from './views/DashboardView'
import { TimepointView } from './views/TimepointView'
import { SummaryView } from './views/SummaryView'

export default function App(): React.JSX.Element {
  return (
    <SWRConfig value={{ shouldRetryOnError: false, revalidateOnFocus: false, dedupingInterval: 0 }}>
      <HashRouter>
        <div className="flex h-screen bg-surface-page text-text-primary">
          <div className="flex-1 overflow-auto">
            <Routes>
              <Route path={ROUTES.dashboard} element={<DashboardView />} />
              <Route path={ROUTES.timepoint} element={<TimepointView />} />
              <Route path={ROUTES.timepointSummary} element={<SummaryView />} />
              <Route path="*" element={<Navigate to={ROUTES.dashboard} replace />} />
            </Routes>
          </div>
        </div>
      </HashRouter>
    </SWRConfig>
  )
}
