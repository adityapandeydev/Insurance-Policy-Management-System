import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { api } from '../../api/axiosInstance';
import type { ApiResponse, PolicyRequest, PolicyResponse } from '../../types/api';
import { today, label } from '../../lib/format';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { ErrorState } from '../ui/Feedback';

export function PolicyEditorDialog({ policy, onClose, onSaved }: {
  policy: PolicyResponse | null;
  onClose: () => void;
  onSaved: (policy: PolicyResponse) => void;
}) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (body: PolicyRequest) => (await api.put<ApiResponse<PolicyResponse>>(`/policies/${policy?.id}`, body)).data.data,
    onSuccess: data => { void client.invalidateQueries(); onSaved(data); },
  });
  const close = () => { if (!mutation.isPending) { mutation.reset(); onClose(); } };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!policy) return;
    const data = new FormData(event.currentTarget);
    mutation.mutate({
      customerId: policy.customerId,
      policyType: policy.policyType,
      policyName: String(data.get('name')).trim(),
      description: String(data.get('description')).trim(),
      coverageAmount: Number(data.get('coverage')),
      premiumFrequency: String(data.get('frequency')) as PolicyRequest['premiumFrequency'],
      startDate: String(data.get('start')),
      endDate: String(data.get('end')),
    });
  };
  return <Dialog open={!!policy} onClose={close} title="Refine this application." description="Only pending policies can be edited. The premium is recalculated when you save.">
    {policy && <form onSubmit={submit} key={policy.id}>
      <div className="form-grid">
        <div className="field span-full"><label htmlFor="edit-policy-name">Policy name</label><input id="edit-policy-name" name="name" defaultValue={policy.policyName} required maxLength={200} /></div>
        <div className="field"><label htmlFor="edit-policy-coverage">Coverage (INR)</label><input id="edit-policy-coverage" name="coverage" type="number" min={1000} max={100000000} step="0.01" required defaultValue={policy.coverageAmount} /></div>
        <div className="field"><label htmlFor="edit-policy-frequency">Premium frequency</label><select id="edit-policy-frequency" name="frequency" defaultValue={policy.premiumFrequency}>{['MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL'].map(f => <option value={f} key={f}>{label(f)}</option>)}</select></div>
        <div className="field"><label htmlFor="edit-policy-start">Start date</label><input id="edit-policy-start" name="start" type="date" min={today()} defaultValue={policy.startDate} required /></div>
        <div className="field"><label htmlFor="edit-policy-end">End date</label><input id="edit-policy-end" name="end" type="date" min={today()} defaultValue={policy.endDate} required /></div>
        <div className="field span-full"><label htmlFor="edit-policy-description">Details</label><textarea id="edit-policy-description" name="description" defaultValue={policy.description || ''} rows={3} maxLength={3000} /></div>
      </div>
      {mutation.error && <div className="mt-5"><ErrorState error={mutation.error} /></div>}
      <div className="dialog-actions"><Button variant="outline" onClick={close} disabled={mutation.isPending}>Cancel</Button><Button type="submit" isLoading={mutation.isPending}>Save application</Button></div>
    </form>}
  </Dialog>;
}
