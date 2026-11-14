import { useAuthStore } from '../../store/authStore';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
export function CommandMenu({ open, onClose, customer }: { open: boolean; onClose: () => void; customer: boolean }) {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const admin = useAuthStore(state => state.role === 'ROLE_ADMIN');
  const pages = customer ? [ ['Overview', '/'], ['My policies', '/policies'], ['My claims', '/claims'], ['Explore coverage', '/dashboard/policies/new'], ['File a claim', '/dashboard/claims/new'], ['Profile settings', '/dashboard/settings'] ] : [['Overview', '/'], ['Customers', '/customers'], ['Policies', '/policies/all'], ['Claims queue', '/claims/queue'], ['Risk assessments', '/risk'], ['Create policy', '/dashboard/policies/new']];
  pages.push(['Account & security', '/account']);
  if (admin) pages.push(['Team & access', '/team']);
  const results = pages.filter(([name]) => name.toLowerCase().includes(search.toLowerCase()));
  return <Dialog open={open} onClose={onClose} title="Where would you like to go?"><div className="command-search"><Search size={19} /><input autoFocus aria-label="Search pages and actions" placeholder="Search pages and actions…" value={search} onChange={e => setSearch(e.target.value)} /></div><div className="command-results">{results.map(([name, path]) => <button key={path} onClick={() => { navigate(path); onClose(); setSearch(''); }}>{name}<ArrowUpRight size={16} /></button>)}{!results.length && <p className="p-6 text-foreground/60">No matching pages. Try “policies” or “claims”.</p>}</div></Dialog>;
}
