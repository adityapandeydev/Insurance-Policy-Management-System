import { useQuery } from '@tanstack/react-query';
import { customerService } from '../../api/services/customerService';
import { ProfileEditor } from '../../components/customers/ProfileEditor';
import { ErrorState, LoadingState, PageHeader } from '../../components/ui/Feedback';
export function CustomerSettings() {
  const query = useQuery({ queryKey: ['profile'], queryFn: customerService.getMyProfile });
  if (query.isPending) return <LoadingState />;
  if (query.error) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  return <div className="page-stack max-w-4xl mx-auto"><PageHeader eyebrow="A profile that keeps up" title="Your details, up to date." description="Make it easier for us to reach you and understand what matters. Your name and sign-in email are managed by your account administrator." /><ProfileEditor customer={query.data} /></div>;
}
