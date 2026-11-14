import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { jwtDecode } from 'jwt-decode';
import { SidebarLayout } from './components/layout/SidebarLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { useAuthStore } from './store/authStore';
import { LoadingState } from './components/ui/Feedback';
const LoginPage = lazy(() => import('./pages/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then(m => ({ default: m.RegisterPage })));
const CustomerDashboard = lazy(() => import('./pages/dashboard/CustomerDashboard').then(m => ({ default: m.CustomerDashboard })));
const AgentDashboard = lazy(() => import('./pages/dashboard/AgentDashboard').then(m => ({ default: m.AgentDashboard })));
const CustomerSettings = lazy(() => import('./pages/dashboard/CustomerSettings').then(m => ({ default: m.CustomerSettings })));
const CustomerListPage = lazy(() => import('./pages/dashboard/CustomerListPage').then(m => ({ default: m.CustomerListPage })));
const CustomerDetailPage = lazy(() => import('./pages/dashboard/CustomerDetailPage').then(m => ({ default: m.CustomerDetailPage })));
const PolicyListPage = lazy(() => import('./pages/dashboard/PolicyListPage').then(m => ({ default: m.PolicyListPage })));
const ClaimListPage = lazy(() => import('./pages/dashboard/ClaimListPage').then(m => ({ default: m.ClaimListPage })));
const BuyPolicyPage = lazy(() => import('./pages/dashboard/BuyPolicyPage').then(m => ({ default: m.BuyPolicyPage })));
const SubmitClaimPage = lazy(() => import('./pages/dashboard/SubmitClaimPage').then(m => ({ default: m.SubmitClaimPage })));
const RiskPage = lazy(() => import('./pages/dashboard/RiskPage').then(m => ({ default: m.RiskPage })));
const AccountPage = lazy(() => import('./pages/dashboard/AccountPage').then(m => ({ default: m.AccountPage })));
const TeamPage = lazy(() => import('./pages/dashboard/TeamPage').then(m => ({ default: m.TeamPage })));
function DashboardRouter() { return <Navigate replace to={useAuthStore(s => s.role) === 'ROLE_CUSTOMER' ? '/dashboard/customer' : '/dashboard/agent'} />; }
function SessionExpiry() {
  const token = useAuthStore(s => s.token);
  useEffect(() => {
    if (!token) return;
    let timer: number;
    const check = () => {
      try {
        const remaining = jwtDecode<{ exp: number }>(token).exp * 1000 - Date.now();
        if (remaining <= 0) useAuthStore.getState().logout();
        else timer = window.setTimeout(check, Math.min(remaining, 2147483647));
      } catch { useAuthStore.getState().logout(); }
    };
    check();
    return () => window.clearTimeout(timer);
  }, [token]);
  return null;
}
export default function App() {
  return <MotionConfig reducedMotion="user"><BrowserRouter><SessionExpiry /><Suspense fallback={<div className="p-8"><LoadingState /></div>}><Routes>
    <Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} />
    <Route path="/unauthorized" element={<div className="empty-state min-h-screen justify-center"><h1 className="text-3xl">This workspace is restricted.</h1><p>Your account doesn’t have access to this page.</p><Link className="text-link" to="/">Return to your workspace →</Link></div>} />
    <Route element={<ProtectedRoute />}><Route element={<SidebarLayout />}><Route index element={<DashboardRouter />} /><Route path="dashboard" element={<Navigate to="/" replace />} />
      <Route path="account" element={<AccountPage />} /><Route element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']} />}><Route path="team" element={<TeamPage />} /></Route><Route path="dashboard/policies/new" element={<BuyPolicyPage />} />
      <Route element={<ProtectedRoute allowedRoles={['ROLE_CUSTOMER']} />}><Route path="dashboard/customer" element={<CustomerDashboard />} /><Route path="dashboard/settings" element={<CustomerSettings />} /><Route path="policies" element={<PolicyListPage />} /><Route path="claims" element={<ClaimListPage />} /><Route path="dashboard/claims/new" element={<SubmitClaimPage />} /></Route>
      <Route element={<ProtectedRoute allowedRoles={['ROLE_AGENT', 'ROLE_ADMIN']} />}><Route path="dashboard/agent" element={<AgentDashboard />} /><Route path="customers" element={<CustomerListPage />} /><Route path="customers/:id" element={<CustomerDetailPage />} /><Route path="policies/all" element={<PolicyListPage />} /><Route path="claims/queue" element={<ClaimListPage />} /><Route path="risk" element={<RiskPage />} /></Route>
    </Route></Route><Route path="*" element={<div className="empty-state min-h-screen justify-center"><p className="eyebrow">404 / A small detour</p><h1 className="text-3xl">Let’s get you back on track.</h1><p>This page isn’t part of your workspace.</p><Link className="text-link" to="/">Return home →</Link></div>} />
  </Routes></Suspense></BrowserRouter></MotionConfig>;
}
