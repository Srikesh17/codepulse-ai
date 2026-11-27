import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import SignupPage from './pages/SignupPage';
import LoginPage from './pages/LoginPage';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { ToastProvider } from './context/ToastContext';
import { Loader2 } from 'lucide-react';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProblemsPage = lazy(() => import('./pages/ProblemsPage'));
const PracticePage = lazy(() => import('./pages/PracticePage'));
const Analytics = lazy(() => import('./pages/Analytics'));
const RevisionCenter = lazy(() => import('./pages/RevisionCenter'));
const WeeklyReport = lazy(() => import('./pages/WeeklyReport'));
const ExperimentDashboard = lazy(() => import('./pages/ExperimentDashboard'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-slate-400">
      <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
      <span className="text-xs font-mono">Loading workspace...</span>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/problems" element={<ProblemsPage />} />
              <Route path="/practice/:problemId" element={<PracticePage />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/revision" element={<RevisionCenter />} />
              <Route path="/weekly-report" element={<WeeklyReport />} />
              <Route path="/admin/experiments" element={<ExperimentDashboard />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ToastProvider>
  );
}
