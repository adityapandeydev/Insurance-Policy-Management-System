import { useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Check, KeyRound } from 'lucide-react';
import { api } from '../../api/axiosInstance';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../ui/Button';
import { ErrorState } from '../ui/Feedback';
export function PasswordEditor() {
  const ref = useRef<HTMLFormElement>(null);
  const [error, setError] = useState('');
  const mutation = useMutation({ mutationFn: async (body: { currentPassword: string; newPassword: string }) => (await api.post('/auth/password', body)).data.data, onSuccess: data => { useAuthStore.getState().setToken(data.accessToken); ref.current?.reset(); } });
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setError(''); const form = new FormData(event.currentTarget); const newPassword = String(form.get('newPassword')); if (newPassword !== form.get('confirmPassword')) { setError('The new passwords do not match.'); return; } if (new TextEncoder().encode(newPassword).length > 72) { setError('Use a password with at most 72 UTF-8 bytes.'); return; } mutation.mutate({ currentPassword: String(form.get('currentPassword')), newPassword }); };
  return <form ref={ref} onSubmit={submit} className="panel"><div className="panel-header"><div><h2>A password that stays yours</h2><p>Changing your password signs out your other sessions</p></div><KeyRound size={19} className="text-primary-600" /></div><div className="panel-body form-grid"><div className="field span-full"><label htmlFor="current-password">Current password</label><input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required /></div><div className="field"><label htmlFor="new-password">New password</label><input id="new-password" name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></div><div className="field"><label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></div>{error && <p role="alert" className="field-error span-full">{error}</p>}{mutation.error && <div className="span-full"><ErrorState error={mutation.error} /></div>}{mutation.isSuccess && <div role="status" className="feedback success-feedback span-full"><Check size={17} />Password updated. Your other sessions have been signed out.</div>}<div className="span-full flex justify-end"><Button isLoading={mutation.isPending} type="submit">Update password</Button></div></div></form>;
}
