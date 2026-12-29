import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getConfiguredEmailProviders,
  getActiveEmailProvider,
  getFallbackEmailProvider,
  sendVerificationEmailWithProviders,
} from './emailSender.ts';

test('getConfiguredEmailProviders orders Gmail primary and Brevo SMTP fallback', () => {
  const env = {
    GMAIL_USER: 'paperpalzerowaitprints@gmail.com',
    GMAIL_APP_PASSWORD: 'test-app-password-placeholder',
    BREVO_SMTP_USER: 'user@smtp-brevo.com',
    BREVO_SMTP_KEY: 'xsmtpsib-placeholder',
  } as NodeJS.ProcessEnv;

  assert.deepEqual(getConfiguredEmailProviders(env), ['gmail_smtp', 'brevo_smtp']);
  assert.equal(getActiveEmailProvider(env), 'gmail_smtp');
  assert.equal(getFallbackEmailProvider(env), 'brevo_smtp');
});

test('sendVerificationEmailWithProviders falls back to Brevo SMTP when Gmail times out', async () => {
  const attempts: string[] = [];
  const res = await sendVerificationEmailWithProviders({
    to: 'student@rvce.edu.in',
    code: '123456',
    role: 'student',
    providers: ['gmail_smtp', 'brevo_smtp'],
    fromEmail: 'paperpalzerowaitprints@gmail.com',
    dispatch: async (provider) => {
      attempts.push(provider);
      if (provider === 'gmail_smtp') {
        return { sent: false, error: 'Connection timeout' };
      }
      return { sent: true };
    },
  });

  assert.deepEqual(attempts, ['gmail_smtp', 'brevo_smtp']);
  assert.equal(res.sent, true);
  assert.equal(res.provider, 'brevo_smtp');
  assert.equal(res.fallbackUsed, true);
  assert.deepEqual(res.attemptedProviders, ['gmail_smtp', 'brevo_smtp']);
});

test('sendVerificationEmailWithProviders does not hit fallback when primary succeeds', async () => {
  const attempts: string[] = [];
  const res = await sendVerificationEmailWithProviders({
    to: 'student@rvce.edu.in',
    code: '654321',
    role: 'student',
    providers: ['gmail_smtp', 'brevo_smtp'],
    fromEmail: 'paperpalzerowaitprints@gmail.com',
    dispatch: async (provider) => {
      attempts.push(provider);
      return { sent: true };
    },
  });

  assert.deepEqual(attempts, ['gmail_smtp']);
  assert.equal(res.sent, true);
  assert.equal(res.provider, 'gmail_smtp');
  assert.equal(res.fallbackUsed, false);
});

test('sendVerificationEmailWithProviders aggregates errors when all providers fail', async () => {
  const res = await sendVerificationEmailWithProviders({
    to: 'student@rvce.edu.in',
    code: '999999',
    role: 'shop_owner',
    providers: ['gmail_smtp', 'brevo_smtp'],
    fromEmail: 'paperpalzerowaitprints@gmail.com',
    dispatch: async (provider) => ({
      sent: false,
      error: `${provider} timeout`,
    }),
  });

  assert.equal(res.sent, false);
  assert.equal(res.fallbackUsed, true);
  assert.match(res.error || '', /gmail_smtp: gmail_smtp timeout/);
  assert.match(res.error || '', /brevo_smtp: brevo_smtp timeout/);
});
