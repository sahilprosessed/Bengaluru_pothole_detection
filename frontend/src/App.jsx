import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import MapView from './pages/MapView'
import Reports from './pages/Reports'
import ReportDetail from './pages/ReportDetail'
import Repairs from './pages/Repairs'
import ModelAnalysis from './pages/ModelAnalysis'
import Login from './pages/Login'

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="map" element={<MapView />} />
            <Route path="reports" element={<Reports />} />
            <Route path="reports/:id" element={<ReportDetail />} />
            <Route path="repairs" element={<Repairs />} />
            <Route path="model-analysis" element={<ModelAnalysis />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
