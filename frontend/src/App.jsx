import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { FunctionProvider } from './context/FunctionContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { DashboardLayout } from './components/layout/DashboardLayout.jsx';
import { Landing } from './pages/Landing.jsx';
import { Login } from './pages/Login.jsx';
import { Register } from './pages/Register.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Functions } from './pages/Functions.jsx';
import { FunctionEditor } from './pages/FunctionEditor.jsx';
import { Deployments } from './pages/Deployments.jsx';
import { Monitoring } from './pages/Monitoring.jsx';
import { Logs } from './pages/Logs.jsx';
import { StressTest } from './pages/StressTest.jsx';
import { KVStorage } from './pages/KVStorage.jsx';
import { Secrets } from './pages/Secrets.jsx';
import { Settings } from './pages/Settings.jsx';
import { NotFound } from './pages/NotFound.jsx';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/functions" element={<Functions />} />
          <Route path="/functions/:id" element={<FunctionEditor />} />
          <Route path="/deployments" element={<Deployments />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/stress-test" element={<StressTest />} />
          <Route path="/kv" element={<KVStorage />} />
          <Route path="/secrets" element={<Secrets />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <FunctionProvider>
            <AppRoutes />
            <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
          </FunctionProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
