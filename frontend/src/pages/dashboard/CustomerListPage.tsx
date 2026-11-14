import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone, Plus, Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui/Feedback';
import { Pagination } from '../../components/ui/Pagination';
import { customerService } from '../../api/services/customerService';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { AddCustomerModal } from './AddCustomerModal';
export function CustomerListPage() {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ['customers', page, term], queryFn: () => customerService.getAllCustomers(page, 9, term) });
  return <div className="page-stack"><PageHeader eyebrow="People, before policies" title="Your customer workspace" description="A little context makes a better relationship. Keep profiles, coverage, and next steps close." actions={<Button onClick={() => setOpen(true)}><Plus size={15} />Add customer</Button>} /><div className="flex items-center justify-between gap-4"><div className="search-field w-full"><Search size={15} /><input aria-label="Search customers" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Search name, email, or phone…" /></div><p className="text-[11px] text-foreground/60">{query.data?.totalElements ?? '—'} customers</p></div>{query.isPending ? <LoadingState /> : query.error ? <ErrorState error={query.error} retry={() => void query.refetch()} /> : !query.data?.content.length ? <section className="panel"><EmptyState title={term ? 'No matching customers' : 'Meet your next customer'} description={term ? 'Try a different name, email address, or phone number.' : 'Add your first customer to start building their protection portfolio.'} action={!term && <Button onClick={() => setOpen(true)}>Add customer</Button>} /></section> : <><div className="customer-grid">{query.data.content.map(c => <article className="panel customer-card" key={c.id}><div className="flex items-start justify-between gap-2"><div className="flex items-center gap-3"><span className="avatar" style={{ width: 39, height: 39 }}>{c.firstName.charAt(0)}{c.lastName.charAt(0)}</span><div><h3>{c.firstName} {c.lastName}</h3><p>Customer #{c.id}</p></div></div><Badge variant={c.enabled ? 'success' : 'default'}>{c.enabled ? 'Active' : 'Disabled'}</Badge></div><div className="customer-contact"><span><Mail size={14} /><span title={c.email}>{c.email}</span></span><span><Phone size={14} /><span>{c.phoneNumber || 'No phone number'}</span></span><span><MapPin size={14} /><span title={c.address}>{c.address || 'Address not provided'}</span></span></div><div className="customer-card-footer"><span>{c.totalPolicies} policies · {c.totalClaims} claims</span><button className="text-link" onClick={() => navigate(`/customers/${c.id}`)}>View profile<ArrowUpRight size={14} /></button></div></article>)}</div><Pagination page={page} totalPages={query.data.totalPages} total={query.data.totalElements} onChange={setPage} /></>}<AddCustomerModal isOpen={open} onClose={() => setOpen(false)} /></div>;
}
