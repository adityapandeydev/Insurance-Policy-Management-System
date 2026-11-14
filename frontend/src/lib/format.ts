import axios from 'axios';
export const money = (amount = 0) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
export const date = (value?: string) => value ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value.length === 10 ? `${value}T00:00:00` : value)) : '—';
export const label = (value: string) => value.toLowerCase().replaceAll('_', ' ').replace(/^./, s => s.toUpperCase());
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data;
    if (body?.data && body?.message?.startsWith('Validation failed')) return Object.values(body.data).join(' ');
    return body?.message || (error.code === 'ERR_NETWORK' ? 'We could not reach the server. Check your connection and try again.' : 'The request failed. Please try again.');
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
