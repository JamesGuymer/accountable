import { Link, Route, Routes } from 'react-router'
import { EmptyState } from './components/EmptyState'
import { Shell } from './components/Shell'
import { useToday } from './lib/useToday'
import { ContactPage } from './pages/contacts/ContactPage'
import { ContactsPage } from './pages/contacts/ContactsPage'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { DealPage } from './pages/deals/DealPage'
import { DealsPage } from './pages/deals/DealsPage'
import { OrganizationPage } from './pages/organizations/OrganizationPage'
import { OrganizationsPage } from './pages/organizations/OrganizationsPage'
import { PipelinePage } from './pages/pipeline/PipelinePage'

const NoPage = () => (
  <EmptyState text="There is no page at this address">
    <Link to="/" className="btn-main">
      Go to the dashboard
    </Link>
  </EmptyState>
)

/** Every page. They are all drawn again when the day changes, so nothing goes stale overnight. */
export function App() {
  useToday()
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<DashboardPage />} />
        <Route path="organizations" element={<OrganizationsPage />} />
        <Route path="organizations/:id" element={<OrganizationPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="contacts/:id" element={<ContactPage />} />
        <Route path="deals" element={<DealsPage />} />
        <Route path="deals/:id" element={<DealPage />} />
        <Route path="pipeline" element={<PipelinePage />} />
        <Route path="*" element={<NoPage />} />
      </Route>
    </Routes>
  )
}
