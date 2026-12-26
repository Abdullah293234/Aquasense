import type { ReactElement } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './app/auth';
import { SimulationProvider } from './sim/engine';
import Layout from './components/Layout';
import { Login, Register } from './pages/Auth';
import Home from './pages/Home';
import TestWater from './pages/TestWater';
import Results from './pages/Results';
import Report from './pages/Report';
import TankMonitor from './pages/TankMonitor';
import History from './pages/History';
import Assistant from './pages/Assistant';
import Alerts from './pages/Alerts';
import Maintenance from './pages/Maintenance';
import Settings from './pages/Settings';

function Protected({ children }: { children: ReactElement }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <SimulationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              element={
                <Protected>
                  <Layout />
                </Protected>
              }
            >
              <Route path="/" element={<Home />} />
              <Route path="/test" element={<TestWater />} />
              <Route path="/results" element={<Results />} />
              <Route path="/report" element={<Report />} />
              <Route path="/tank" element={<TankMonitor />} />
              <Route path="/history" element={<History />} />
              <Route path="/assistant" element={<Assistant />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/maintenance" element={<Maintenance />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SimulationProvider>
    </AuthProvider>
  );
}
