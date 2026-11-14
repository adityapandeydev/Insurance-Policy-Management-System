import type { ReactNode } from 'react';
import { AlertCircle, ArrowRight, Inbox, RotateCw } from 'lucide-react';
import { Button } from './Button';
import { errorMessage } from '../../lib/format';
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div role="alert" className="feedback error-feedback"><AlertCircle size={20} /><div><strong>We couldn’t complete that request</strong><p>{errorMessage(error)}</p></div>{retry && <Button variant="outline" size="sm" onClick={retry}><RotateCw size={14} />Retry</Button>}</div>;
}
export function EmptyState({ title = 'Nothing here yet', description, action }: { title?: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Inbox size={26} /></div><h3>{title}</h3><p>{description}</p>{action}</div>;
}
export function LoadingState() {
  return <div className="loading-grid" role="status" aria-label="Loading workspace"><span className="sr-only">Loading…</span>{Array.from({ length: 6 }, (_, i) => <div className="skeleton" key={i} />)}</div>;
}
export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description: string; actions?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p className="page-description">{description}</p></div>{actions && <div className="page-actions">{actions}</div>}</div>;
}
export function TextLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button className="text-link" onClick={onClick}>{children}<ArrowRight size={15} /></button>;
}
