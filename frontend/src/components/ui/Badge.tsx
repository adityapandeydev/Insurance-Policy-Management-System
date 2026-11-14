import type { ReactNode } from 'react';
type BadgeVariant = 'success' | 'warning' | 'danger' | 'destructive' | 'info' | 'default';
export function Badge({ children, variant = 'default', className = '' }: { children: ReactNode; variant?: BadgeVariant; className?: string }) {
  return <span className={`status-badge status-${variant} ${className}`}><span className="status-dot" />{children}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const variant = ['ACTIVE', 'APPROVED', 'LOW'].includes(status) ? 'success' : ['PENDING', 'UNDER_REVIEW', 'MEDIUM'].includes(status) ? 'warning' : ['REJECTED', 'HIGH'].includes(status) ? 'danger' : 'default';
  return <Badge variant={variant}>{status.toLowerCase().replaceAll('_', ' ')}</Badge>;
}
