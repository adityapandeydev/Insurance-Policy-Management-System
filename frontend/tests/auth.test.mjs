import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
}, configurable: true });
globalThis.window = { localStorage: globalThis.localStorage };
const { useAuthStore } = await import('../src/store/authStore.ts');
function token(overrides = {}) {
  const payload = { sub: 'customer@example.com', userId: 7, fullName: 'Example Customer', role: 'ROLE_CUSTOMER', exp: Math.floor(Date.now() / 1000) + 3600, ...overrides };
  return `${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.test-signature`;
}
beforeEach(() => { useAuthStore.getState().logout(); });
test('accepts a non-expired supported session and displays the full name', () => {
  useAuthStore.getState().setToken(token());
  assert.equal(useAuthStore.getState().isAuthenticated(), true);
  assert.equal(useAuthStore.getState().username, 'Example Customer');
  assert.equal(useAuthStore.getState().role, 'ROLE_CUSTOMER');
  assert.equal(useAuthStore.getState().userId, 7);
});
test('rejects expired tokens and clears a previous session', () => {
  useAuthStore.getState().setToken(token());
  assert.throws(() => useAuthStore.getState().setToken(token({ exp: 1 })));
  assert.equal(useAuthStore.getState().token, null);
  assert.equal(useAuthStore.getState().isAuthenticated(), false);
});
test('rejects malformed, missing-expiry, unsupported-role, and invalid-user sessions', () => {
  for (const invalid of ['broken', token({ exp: undefined }), token({ role: 'SUPERUSER' }), token({ userId: -1 }), token({ userId: '7' }), token({ sub: '' })]) {
    assert.throws(() => useAuthStore.getState().setToken(invalid));
    assert.equal(useAuthStore.getState().isAuthenticated(), false);
  }
});
test('restores only token-derived identity rather than trusting persisted role fields', async () => {
  storage.set('insurance-auth-storage', JSON.stringify({ state: { token: token(), role: 'ROLE_ADMIN', username: 'Other User', userId: 999 }, version: 0 }));
  await useAuthStore.persist.rehydrate();
  assert.equal(useAuthStore.getState().role, 'ROLE_CUSTOMER');
  assert.equal(useAuthStore.getState().userId, 7);
});
test('logout removes token and all identity fields', () => {
  useAuthStore.getState().setToken(token()); useAuthStore.getState().logout();
  const state = useAuthStore.getState();
  for (const field of ['token', 'role', 'userId', 'username']) assert.equal(state[field], null);
});
test('an expired persisted session does not hydrate into an authenticated account', async () => {
  storage.set('insurance-auth-storage', JSON.stringify({ state: { token: token({ exp: 1 }) }, version: 0 }));
  await useAuthStore.persist.rehydrate();
  assert.equal(useAuthStore.getState().token, null);
});
