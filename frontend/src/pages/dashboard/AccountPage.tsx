import { PageHeader } from '../../components/ui/Feedback';
import { PasswordEditor } from '../../components/customers/PasswordEditor';
import { useAuthStore } from '../../store/authStore';
export function AccountPage() {
  const { username, role } = useAuthStore();
  return <div className="page-stack max-w-3xl mx-auto"><PageHeader eyebrow="Your account" title="Keep your workspace secure." description={`Signed in as ${username} · ${role?.replace('ROLE_', '').toLowerCase()}. Use a unique password to protect your account.`} /><PasswordEditor /></div>;
}
