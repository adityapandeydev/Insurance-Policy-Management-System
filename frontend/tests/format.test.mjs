import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import { money, date, label, today, errorMessage } from '../src/lib/format.ts';
test('financial formatting preserves paise and uses Indian digit grouping', () => {
  assert.equal(money(100000.75), '₹1,00,000.75');
  assert.equal(money(125.5), '₹125.5');
  assert.equal(money(0), '₹0');
});
test('a date-only insurance period does not shift into the previous day', () => {
  assert.match(date('2026-11-15'), /15 Nov 2026/);
  assert.equal(date(), '—');
  assert.match(today(), /^\d{4}-\d{2}-\d{2}$/);
});
test('server validation errors expose useful field messages', () => {
  const error = new AxiosError('Bad request');
  error.response = { data: { message: 'Validation failed. Please check the provided data.', data: { phone: 'Invalid phone number', amount: 'Coverage is too low' } } };
  assert.equal(errorMessage(error), 'Invalid phone number Coverage is too low');
});
test('network errors explain recovery without exposing implementation details', () => {
  assert.match(errorMessage(new AxiosError('Failed', 'ERR_NETWORK')), /Check your connection/);
  assert.equal(label('UNDER_REVIEW'), 'Under review');
});
