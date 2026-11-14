import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
export function Pagination({ page, totalPages, total, onChange }: { page: number; totalPages: number; total: number; onChange: (page: number) => void }) {
  return <div className="pagination"><span>{total} {total === 1 ? 'record' : 'records'} · Page {totalPages ? page + 1 : 0} of {totalPages}</span><div><Button variant="outline" size="sm" onClick={() => onChange(page - 1)} disabled={page <= 0}><ChevronLeft size={13} />Previous</Button><Button variant="outline" size="sm" onClick={() => onChange(page + 1)} disabled={page + 1 >= totalPages}>Next<ChevronRight size={13} /></Button></div></div>;
}
