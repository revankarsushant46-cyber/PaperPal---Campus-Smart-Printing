import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createAccountStore } from './accountStore.ts';

describe('accountStore', () => {
  it('allows creating a student account with email OR phone only', () => {
    const store = createAccountStore({ secret: 'test-secret' });

    const emailOnly = store.register({
      role: 'student',
      name: 'Rohan Kulkarni',
      email: 'rohan@rvce.edu.in',
      emailVerified: true,
    });
    assert.equal(emailOnly.ok, true);
    assert.equal(emailOnly.status, 201);
    assert.ok(emailOnly.sessionToken);

    const phoneOnly = store.register({
      role: 'student',
      name: 'Ananya Rao',
      phone: '+91 98450 12345',
      phoneVerified: true,
    });
    assert.equal(phoneOnly.ok, true);
    assert.equal(phoneOnly.status, 201);
    assert.ok(phoneOnly.sessionToken);
  });

  it('rejects duplicate registrations and unverified accounts', () => {
    const store = createAccountStore({ secret: 'test-secret' });

    const unverified = store.register({
      role: 'student',
      name: 'No Verify',
      email: 'noverify@rvce.edu.in',
      emailVerified: false,
    });
    assert.equal(unverified.ok, false);
    assert.equal(unverified.status, 400);

    const first = store.register({
      role: 'student',
      name: 'First',
      email: 'dup@rvce.edu.in',
      emailVerified: true,
    });
    assert.equal(first.ok, true);

    const dup = store.register({
      role: 'student',
      name: 'Second',
      email: 'dup@rvce.edu.in',
      emailVerified: true,
    });
    assert.equal(dup.ok, false);
    assert.equal(dup.status, 409);
  });

  it('allows login strictly for existing accounts and blocks unknown accounts', () => {
    const store = createAccountStore({ secret: 'test-secret' });

    const missing = store.login({
      role: 'student',
      email: 'ghost@rvce.edu.in',
      emailVerified: true,
    });
    assert.equal(missing.ok, false);
    assert.equal(missing.status, 404);

    store.register({
      role: 'shop_owner',
      name: 'Jumbo Xerox',
      phone: '+91 98457 50734',
      phoneVerified: true,
    });

    // Wrong role cannot log in
    const wrongRole = store.login({
      role: 'student',
      phone: '+91 98457 50734',
      phoneVerified: true,
    });
    assert.equal(wrongRole.ok, false);
    assert.equal(wrongRole.status, 404);

    // Correct role succeeds
    const okLogin = store.login({
      role: 'shop_owner',
      phone: '9845750734',
      phoneVerified: true,
    });
    assert.equal(okLogin.ok, true);
    assert.equal(okLogin.account?.name, 'Jumbo Xerox');
  });

  it('permanently erases account on delete and blocks future logins', () => {
    const store = createAccountStore({ secret: 'test-secret' });

    const created = store.register({
      role: 'shop_owner',
      name: 'Temp Print Shop',
      email: 'temp@shop.in',
      emailVerified: true,
      shopId: 'shop-temp-1',
    });
    assert.ok(created.sessionToken);

    const deleted = store.deleteAccount(created.sessionToken);
    assert.equal(deleted.ok, true);
    assert.equal(deleted.deletedShopId, 'shop-temp-1');

    // Token is invalidated
    assert.equal(store.verifySession(created.sessionToken), null);

    // Login fails with 404
    const retryLogin = store.login({
      role: 'shop_owner',
      email: 'temp@shop.in',
      emailVerified: true,
    });
    assert.equal(retryLogin.ok, false);
    assert.equal(retryLogin.status, 404);
  });
});
