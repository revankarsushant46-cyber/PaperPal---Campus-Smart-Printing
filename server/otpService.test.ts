import test from 'node:test';
import assert from 'node:assert/strict';
import { createOtpService, normalizeOtpTarget } from './otpService.ts';
import {
  resolveAppMode,
  buildGoogleMapsSearchUrl,
  buildGoogleMapsDirectionsUrl,
} from '../src/utils/envConfig.ts';

test('normalizeOtpTarget validates email and phone strictly', () => {
  assert.equal(normalizeOtpTarget('email', '  Student@Campus.EDU '), 'student@campus.edu');
  assert.equal(normalizeOtpTarget('email', 'bad-email'), null);
  assert.equal(normalizeOtpTarget('phone', '+91 98765 43210'), '919876543210');
  assert.equal(normalizeOtpTarget('phone', '12345'), null);
});

test('OTP service issues dev preview code, enforces cooldown, verifies & issues signed receipt', () => {
  let clock = 1_000_000;
  const svc = createOtpService({
    secret: 'unit-test-ephemeral-secret',
    isProduction: false,
    hasEmailProvider: false,
    hasSmsProvider: false,
    now: () => clock,
  });

  const sent = svc.sendOtp({ channel: 'email', target: 'riya@campus.edu', role: 'student' });
  assert.equal(sent.ok, true);
  assert.equal(sent.deliveryMode, 'dev_preview');
  assert.match(sent.previewCode || '', /^[0-9]{6}$/);

  // Immediate resend blocked by 30s cooldown
  const throttled = svc.sendOtp({ channel: 'email', target: 'riya@campus.edu', role: 'student' });
  assert.equal(throttled.ok, false);
  assert.equal(throttled.status, 429);

  // Wrong code rejected
  const wrong = svc.verifyOtp({
    channel: 'email',
    target: 'riya@campus.edu',
    role: 'student',
    code: '000000' === sent.previewCode ? '111111' : '000000',
  });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.status, 400);

  // Valid code succeeds and returns verifiable receipt token
  const ok = svc.verifyOtp({
    channel: 'email',
    target: 'riya@campus.edu',
    role: 'student',
    code: sent.previewCode!,
  });
  assert.equal(ok.ok, true);
  assert.ok(ok.verificationToken);

  const decoded = svc.verifyReceiptToken(ok.verificationToken!);
  assert.deepEqual(decoded, {
    channel: 'email',
    role: 'student',
    target: 'riya@campus.edu',
  });

  // Tampered receipt rejected
  assert.equal(svc.verifyReceiptToken(`${ok.verificationToken}x`), null);
});

test('OTP service never leaks previewCode in production without provider', () => {
  const prodSvc = createOtpService({
    secret: 'unit-test-prod-secret',
    isProduction: true,
    hasEmailProvider: false,
    hasSmsProvider: false,
  });

  const res = prodSvc.sendOtp({ channel: 'phone', target: '+91 9876543210', role: 'shop_owner' });
  assert.equal(res.ok, false);
  assert.equal(res.status, 503);
  assert.equal(res.previewCode, undefined);
});

test('OTP service expires codes after 5 minutes', () => {
  let clock = 2_000_000;
  const svc = createOtpService({
    secret: 'unit-test-ttl-secret',
    isProduction: false,
    now: () => clock,
  });
  const sent = svc.sendOtp({ channel: 'phone', target: '+91 9876543210', role: 'student' });
  assert.equal(sent.ok, true);
  clock += 5 * 60 * 1000 + 1;

  const expired = svc.verifyOtp({
    channel: 'phone',
    target: '+91 9876543210',
    role: 'student',
    code: sent.previewCode!,
  });
  assert.equal(expired.ok, false);
  assert.equal(expired.status, 410);
});

test('resolveAppMode & Google Maps redirect URL helpers behave accurately', () => {
  assert.equal(resolveAppMode('production', false), 'production');
  assert.equal(resolveAppMode('dev', true), 'dev');
  assert.equal(resolveAppMode('', true), 'production');
  assert.equal(resolveAppMode('', false), 'dev');
  assert.equal(resolveAppMode('dev', false, 'ais-pre-abc123.run.app'), 'production');
  assert.equal(resolveAppMode('', true, 'ais-dev-abc123.run.app'), 'dev');
  assert.equal(resolveAppMode('', false, 'paperpal.app'), 'dev');
  assert.equal(resolveAppMode('', true, 'paperpal.app'), 'production');

  assert.equal(
    buildGoogleMapsSearchUrl('MG Road, Bengaluru'),
    'https://www.google.com/maps/search/?api=1&query=MG%20Road%2C%20Bengaluru'
  );
  assert.equal(
    buildGoogleMapsDirectionsUrl('Campus Xerox', 'Hostel Quad 4'),
    'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=Campus+Xerox&destination=Hostel+Quad+4'
  );
});

test('instant_hash mode generates unique keys each time, verifies once, and expires receipts', () => {
  let clock = 5_000_000;
  const svc = createOtpService({
    secret: 'unit-test-hash-secret',
    isProduction: true,
    hasEmailProvider: false,
    hasSmsProvider: false,
    allowInstantHash: true,
    now: () => clock,
  });

  const first = svc.sendOtp({ channel: 'email', target: 'a@campus.edu', role: 'student' });
  assert.equal(first.ok, true);
  assert.equal(first.deliveryMode, 'instant_hash');
  assert.match(first.hashKey || '', /^PP-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);

  const verified1 = svc.verifyOtp({
    channel: 'email',
    target: 'a@campus.edu',
    role: 'student',
    code: first.previewCode!,
  });
  assert.equal(verified1.ok, true);
  assert.equal(verified1.hashKey, first.hashKey);
  assert.ok(svc.verifyReceiptToken(verified1.verificationToken!));

  // Challenge is single-use: replaying the same code fails
  const replay = svc.verifyOtp({
    channel: 'email',
    target: 'a@campus.edu',
    role: 'student',
    code: first.previewCode!,
  });
  assert.equal(replay.ok, false);

  // Next request after cooldown gets a brand-new unique hash key
  clock += 31 * 1000;
  const second = svc.sendOtp({ channel: 'email', target: 'a@campus.edu', role: 'student' });
  assert.equal(second.ok, true);
  assert.notEqual(second.hashKey, first.hashKey);

  // Receipt expires after 30 minutes
  clock += 31 * 60 * 1000;
  assert.equal(svc.verifyReceiptToken(verified1.verificationToken!), null);
});

test('provider mode keeps OTP code server-side via issueOtpForDelivery and allows clearChallenge rollback', () => {
  const svc = createOtpService({
    secret: 'unit-test-provider-secret',
    isProduction: true,
    hasEmailProvider: true,
    hasSmsProvider: false,
  });

  const { result, serverCode } = svc.issueOtpForDelivery({
    channel: 'email',
    target: 'student@rvce.edu.in',
    role: 'student',
  });

  assert.equal(result.ok, true);
  assert.equal(result.deliveryMode, 'provider');
  assert.equal(result.previewCode, undefined);
  assert.match(serverCode || '', /^[0-9]{6}$/);

  // Verifying with the server-delivered code succeeds
  const verified = svc.verifyOtp({
    channel: 'email',
    target: 'student@rvce.edu.in',
    role: 'student',
    code: serverCode!,
  });
  assert.equal(verified.ok, true);

  // clearChallenge removes pending challenge so failed SMTP send can retry immediately
  svc.issueOtpForDelivery({
    channel: 'email',
    target: 'retry@rvce.edu.in',
    role: 'student',
  });
  svc.clearChallenge({
    channel: 'email',
    target: 'retry@rvce.edu.in',
    role: 'student',
  });
  const retry = svc.issueOtpForDelivery({
    channel: 'email',
    target: 'retry@rvce.edu.in',
    role: 'student',
  });
  assert.equal(retry.result.ok, true);
});

