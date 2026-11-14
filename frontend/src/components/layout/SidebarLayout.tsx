import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Activity, ArrowUpRight, CircleHelp, FileText, LayoutDashboard, LogOut, Menu, Search, Settings2, Shield, Users, X, ClipboardCheck, Plus, KeyRound, UserRoundCog } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { ThemeToggle } from '../common/ThemeToggle';
import { CommandMenu } from './CommandMenu';

export function SidebarLayout() {
  const { role, username, logout } = useAuthStore();
  const [mobile, setMobile] = useState(false);
  const [command, setCommand] = useState(false);
  const [help, setHelp] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const outlet = useOutlet();
  const location = useLocation();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [location.pathname]);
  const customer = role === 'ROLE_CUSTOMER';
  const links = customer ? [ { title: 'Overview', path: '/dashboard/customer', icon: LayoutDashboard }, { title: 'My policies', path: '/policies', icon: Shield }, { title: 'My claims', path: '/claims', icon: ClipboardCheck } ] : [ { title: 'Overview', path: '/dashboard/agent', icon: LayoutDashboard }, { title: 'Customers', path: '/customers', icon: Users }, { title: 'Policies', path: '/policies/all', icon: Shield }, { title: 'Claims queue', path: '/claims/queue', icon: ClipboardCheck }, { title: 'Risk assessments', path: '/risk', icon: Activity } ];
  if (role === 'ROLE_ADMIN') links.push({ title: 'Team & access', path: '/team', icon: UserRoundCog });
  const current = links.find(l => location.pathname === l.path)?.title || (location.pathname.includes('new') ? 'New application' : location.pathname.includes('settings') ? 'Profile settings' : location.pathname === '/account' ? 'Account & security' : 'Customer details');
  useEffect(() => {
    document.title = `${current} · SecureInsure`;
    return () => { document.title = 'SecureInsure — Your protection workspace'; };
  }, [current]);
  useEffect(() => { const handler = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCommand(v => !v); } if (e.key === 'Escape') setMobile(false); }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler); }, []);
  useEffect(() => {
    if (!mobile) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => sidebarRef.current?.querySelector<HTMLButtonElement>('.sidebar-mobile-close')?.focus());
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const elements = Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') || []).filter(el => el.getClientRects().length);
      const first = elements[0]; const last = elements.at(-1);
      if (!sidebarRef.current?.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
      else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', trap);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', trap); window.cancelAnimationFrame(frame); previous?.focus(); };
  }, [mobile]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const close = () => { if (media.matches) setMobile(false); };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);
  return <div className="app-shell"><a href="#main-content" className="skip-link">Skip to content</a>{mobile && <button className="sidebar-overlay" aria-label="Close navigation" onClick={() => setMobile(false)} />}
    <aside ref={sidebarRef} role={mobile ? 'dialog' : undefined} aria-modal={mobile || undefined} aria-label="Workspace navigation" onTransitionEnd={event => { if (mobile && event.target === event.currentTarget && event.propertyName === 'transform' && !sidebarRef.current?.contains(document.activeElement)) sidebarRef.current?.querySelector<HTMLButtonElement>('.sidebar-mobile-close')?.focus(); }} className={`workspace-sidebar ${mobile ? 'is-open' : ''}`}>
      <NavLink className="brand" to="/" aria-label="SecureInsure home"><span className="brand-mark"><Shield size={22} strokeWidth={2.2} /></span><span>Secure<span className="brand-light">Insure</span><small>Protection, connected.</small></span></NavLink>
      <button className="sidebar-mobile-close icon-button" aria-label="Close navigation" onClick={() => setMobile(false)}><X size={20} /></button>
      <div className="workspace-switch"><div className="workspace-icon">{role === 'ROLE_ADMIN' ? 'A' : customer ? 'P' : 'S'}</div><div><strong>{customer ? 'Personal workspace' : role === 'ROLE_ADMIN' ? 'Administration' : 'Agent workspace'}</strong><small>{customer ? 'Your protection hub' : 'Insurance operations'}</small></div></div>
      <p className="nav-label">Workspace</p><nav aria-label="Main navigation">{links.map(({ title, path, icon: Icon }) => <NavLink key={path} to={path} end onClick={() => setMobile(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><Icon size={18} />{title}{location.pathname === path && <motion.span layoutId="nav-dot" className="nav-active-dot" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><div className="flex justify-between"><Shield size={19} /><span className="mini-tag">Made for you</span></div><strong>A little more peace of mind.</strong><p>Coverage that keeps up with life.</p><button onClick={() => { navigate('/dashboard/policies/new'); setMobile(false); }}>Explore coverage<ArrowUpRight size={15} /></button></div>
      {customer && <NavLink to="/dashboard/settings" className="nav-item" onClick={() => setMobile(false)}><Settings2 size={18} />Profile & settings</NavLink>}
      <NavLink to="/account" className="nav-item" onClick={() => setMobile(false)}><KeyRound size={18} />Account & security</NavLink>
      <button className="nav-item w-full" onClick={() => setHelp(v => !v)}><CircleHelp size={18} />Workspace guide</button>{help && <div className="help-note">{customer ? 'Complete your profile, apply for coverage, then track policies and claims here. An agent activates your policy.' : 'Create a customer, issue and activate a policy, then review claims. Run a risk assessment before quoting new coverage.'}</div>}
      <div className="sidebar-user"><span className="avatar">{username?.charAt(0).toUpperCase()}</span><div><strong>{username?.split('@')[0].replaceAll('.', ' ')}</strong><small>{role?.replace('ROLE_', '').toLowerCase()}</small></div><button className="icon-button" aria-label="Sign out" title="Sign out" onClick={() => { logout(); navigate('/login'); }}><LogOut size={17} /></button></div></div>
    </aside>
    <div className="workspace-body" inert={mobile || undefined}><header className="topbar"><div className="topbar-breadcrumb"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu size={20} /></button><span className="breadcrumb-home">Workspace</span><span className="breadcrumb-slash">/</span><strong>{current}</strong></div><div className="topbar-actions"><button aria-label="Open page navigator" className="search-trigger" onClick={() => setCommand(true)}><Search size={16} /><span>Jump to…</span><kbd>Ctrl K</kbd></button><ThemeToggle /><span className="topbar-divider" /><button className="icon-button" aria-label="Create a policy" onClick={() => navigate('/dashboard/policies/new')}><Plus size={19} /></button><span className="avatar avatar-small">{username?.charAt(0).toUpperCase()}</span></div></header>
      <main id="main-content" className="workspace-main" tabIndex={-1}><AnimatePresence mode="wait" initial={false}><motion.div key={location.pathname} initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -5 }} transition={{ duration: reduce ? 0 : 0.2 }} className="page-content">{outlet}</motion.div></AnimatePresence><footer className="workspace-footer"><span><Shield size={12} />SecureInsure · Built around your peace of mind</span><span><FileText size={12} />All amounts in INR</span></footer></main>
    </div><CommandMenu open={command} onClose={() => setCommand(false)} customer={customer} /></div>;
}
