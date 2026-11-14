import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../api/axiosInstance';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/Feedback';
import { today } from '../../lib/format';
export function RegisterPage() {
  const [show, setShow] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const { setToken, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  if (isAuthenticated()) return <Navigate to="/" replace />;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(null); setLoading(true);
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form.entries());
    if (new TextEncoder().encode(String(values.password)).length > 72) { setError(new Error('Use a password of at most 72 UTF-8 bytes.')); setLoading(false); return; }
    try { const { data } = await api.post('/auth/register', values); setToken(data.data.accessToken); navigate('/', { replace: true }); }
    catch (err) { setError(err); } finally { setLoading(false); }
  };
  return <AuthLayout><p className="eyebrow">The start of something secure</p><h2>Make room for peace of mind.</h2><p className="auth-intro">Create your personal insurance workspace. It takes a minute.</p>{!!error && <ErrorState error={error} />}<form onSubmit={submit} className="auth-form"><div className="form-grid"><div className="field"><label htmlFor="firstName">First name</label><input id="firstName" name="firstName" autoComplete="given-name" placeholder="First name" required minLength={2} maxLength={100} /></div><div className="field"><label htmlFor="lastName">Last name</label><input id="lastName" name="lastName" autoComplete="family-name" placeholder="Last name" required minLength={2} maxLength={100} /></div><div className="field span-full"><label htmlFor="registerEmail">Email address</label><input id="registerEmail" name="email" type="email" autoComplete="username" placeholder="you@example.com" required maxLength={255} /></div><div className="field span-full"><label htmlFor="registerPassword">Create a password</label><div className="password-field"><input id="registerPassword" name="password" autoComplete="new-password" type={show ? 'text' : 'password'} placeholder="At least 8 characters" minLength={8} maxLength={72} required /><button type="button" className="icon-button" onClick={() => setShow(v => !v)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div><p className="field-hint">Use a unique password you don’t use elsewhere.</p></div><div className="field"><label htmlFor="phoneNumber">Phone number</label><input id="phoneNumber" name="phoneNumber" type="tel" autoComplete="tel" placeholder="9876543210" pattern="[+]?[0-9]{10,15}" required /></div><div className="field"><label htmlFor="dateOfBirth">Date of birth</label><input id="dateOfBirth" name="dateOfBirth" type="date" autoComplete="bday" max={today()} required /></div><div className="field span-full"><label htmlFor="address">Address</label><input id="address" name="address" autoComplete="street-address" placeholder="Your residential address" required maxLength={500} /></div></div><Button type="submit" size="lg" className="w-full" isLoading={loading}>Create your workspace<ArrowRight size={16} /></Button></form><p className="auth-switch">Already have an account? <Link to="/login">Sign in<ArrowRight size={12} /></Link></p></AuthLayout>;
}
