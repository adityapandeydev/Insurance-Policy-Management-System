import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../api/axiosInstance';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/Feedback';
export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const { setToken, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  if (isAuthenticated()) return <Navigate to="/" replace />;
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(null); setLoading(true);
    try { const response = await api.post('/auth/login', { email: email.trim(), password }); setToken(response.data.data.accessToken); navigate('/', { replace: true }); }
    catch (err) { setError(err); } finally { setLoading(false); }
  };
  return <AuthLayout><p className="eyebrow">Your protection workspace</p><h2>Good to have you back.</h2><p className="auth-intro">A little peace of mind is just a sign-in away.</p>{!!error && <ErrorState error={error} />}<form onSubmit={submit} className="auth-form"><div className="field"><label htmlFor="email">Email address</label><input id="email" autoComplete="username" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required maxLength={255} autoFocus /></div><div className="field"><label htmlFor="password">Password</label><div className="password-field"><input id="password" autoComplete="current-password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required /><button type="button" className="icon-button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div><Button type="submit" className="w-full" size="lg" isLoading={loading}>Sign in to your workspace<ArrowRight size={16} /></Button></form><p className="auth-switch">New to SecureInsure? <Link to="/register">Create an account <ArrowUpRightIcon /></Link></p><div className="auth-note"><span className="status-dot" /><p>Customers, agents, and administrators share one sign-in. Your workspace opens automatically.</p></div></AuthLayout>;
}
function ArrowUpRightIcon() { return <ArrowRight size={12} />; }
