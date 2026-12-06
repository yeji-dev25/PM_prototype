import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AdminLayout } from './layouts/AdminLayout'
import { SectionLayout } from './layouts/SectionLayout'
import { DashboardPage } from './pages/admin/DashboardPage'
import { DevicesPage } from './pages/admin/DevicesPage'
import { HomePage } from './pages/HomePage'
import { CompletePage } from './pages/user/CompletePage'
import { MapPage } from './pages/user/MapPage'
import { RidePage } from './pages/user/RidePage'
import { subscribeToPrototypeStorage } from './stores/usePrototypeStore'

function App() {
  useEffect(subscribeToPrototypeStorage, [])

  return (
    <main>
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="user" element={<SectionLayout />}>
          <Route index element={<Navigate to="map" replace />} />
          <Route path="map" element={<MapPage />} />
          <Route path="ride" element={<RidePage />} />
          <Route path="complete" element={<CompletePage />} />
        </Route>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="devices" element={<DevicesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}

export default App
