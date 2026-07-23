import { Routes, Route, Navigate } from 'react-router-dom'
import ClientIntake from './pages/ClientIntake'
import ClientMissionView from './pages/ClientMissionView'
import Dashboard from './pages/Dashboard'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ClientIntake />} />
      <Route path="/mission/:id" element={<ClientMissionView />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
