import crypto from 'node:crypto';

export type OtpChannel = 'email' | 'phone';
export type OtpRole = 'student' | 'shop_owner';

interface OtpChallenge {
  hash: Buffer;
  hashKey: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
  role: OtpRole;
}

export interface SendOtpResult {
  ok: boolean;
  status: number;
  message: string;
  target?: string;
  expiresInSec?: number;
  deliveryMode?: 'provider' | 'dev_preview' | 'instant_hash';
  previewCode?: string;
  hashKey?: string;
}

export interface VerifyOtpResult {
  ok: boolean;
  status: number;
  message: string;
  verificationToken?: string;
  verifiedTarget?: string;
  hashKey?: string;
}

const TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_ATTEMPTS = 5;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeOtpTarget(channel: OtpChannel, raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (channel === 'email') {
    const lower = trimmed.toLowerCase();
    if (lower.length > 180 || !EMAIL_REGEX.test(lower)) return null;
    return lower;
  }
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

const RECEIPT_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function createOtpService(options?: {
  secret?: string;
  isProduction?: boolean;
  hasEmailProvider?: boolean;
  hasSmsProvider?: boolean;
  allowInstantHash?: boolean;
  now?: () => number;
}) {
  const secret = options?.secret || crypto.randomBytes(32).toString('hex');
  const isProduction = options?.isProduction ?? process.env.NODE_ENV === 'production';
  const hasEmailProvider = options?.hasEmailProvider ?? Boolean(process.env.OTP_EMAIL_API_KEY);
  const hasSmsProvider = options?.hasSmsProvider ?? Boolean(process.env.OTP_SMS_API_KEY);
  const allowInstantHash = options?.allowInstantHash ?? false;
  const nowFn = options?.now ?? (() => Date.now());

  const challenges = new Map<string, OtpChallenge>();

  const makeKey = (channel: OtpChannel, role: OtpRole, target: string) =>
    `${role}:${channel}:${target}`;

  const hashCode = (key: string, code: string): Buffer =>
    crypto.createHmac('sha256', secret).update(`${key}:${code}`).digest();

  const generateHashKey = (key: string, nonce: Buffer, ts: number): string => {
    const digest = crypto
      .createHmac('sha256', secret)
      .update(`${key}:${ts}:`)
      .update(nonce)
      .digest('hex')
      .toUpperCase();
    return `PP-${digest.slice(0, 4)}-${digest.slice(4, 8)}-${digest.slice(8, 12)}`;
  };

  const signReceipt = (channel: OtpChannel, role: OtpRole, target: string, verifiedAt: number, hashKey: string) => {
    const payload = Buffer.from(
      JSON.stringify({
        channel,
        role,
        target,
        hashKey,
        verifiedAt,
        exp: verifiedAt + RECEIPT_TTL_MS,
      }),
      'utf8'
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  };

  function issueOtpForDelivery(input: {
    channel: OtpChannel;
    target: string;
    role: OtpRole;
  }): { result: SendOtpResult; serverCode?: string } {
    const channel: OtpChannel = input.channel === 'phone' ? 'phone' : 'email';
    const role: OtpRole = input.role === 'shop_owner' ? 'shop_owner' : 'student';
    const normalized = normalizeOtpTarget(channel, input.target);

    if (!normalized) {
      return {
        result: {
          ok: false,
          status: 400,
          message:
            channel === 'email'
              ? 'Enter a valid email address before requesting an OTP.'
              : 'Enter a valid 10–15 digit phone number before requesting an OTP.',
        },
      };
    }

    const key = makeKey(channel, role, normalized);
    const now = nowFn();
    const existing = challenges.get(key);

    if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return {
        result: {
          ok: false,
          status: 429,
          message: `Please wait ${waitSec}s before requesting another verification code.`,
        },
      };
    }

    const providerConfigured = channel === 'email' ? hasEmailProvider : hasSmsProvider;
    if (isProduction && !providerConfigured && !allowInstantHash) {
      return {
        result: {
          ok: false,
          status: 503,
          message:
            channel === 'email'
              ? 'Email verification provider is not configured on this production server.'
              : 'SMS verification provider is not configured on this production server.',
        },
      };
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const hashKey = generateHashKey(key, crypto.randomBytes(16), now);
    challenges.set(key, {
      hash: hashCode(key, code),
      hashKey,
      expiresAt: now + TTL_MS,
      lastSentAt: now,
      attempts: 0,
      role,
    });

    if (providerConfigured) {
      // Keep the raw code strictly server-side for SMTP/API delivery; never include in HTTP JSON.
      return {
        serverCode: code,
        result: {
          ok: true,
          status: 200,
          target: normalized,
          expiresInSec: TTL_MS / 1000,
          deliveryMode: 'provider',
          hashKey,
          message:
            channel === 'email'
              ? 'Verification code sent to your email address.'
              : 'Verification code sent via SMS to your phone.',
        },
      };
    }

    if (allowInstantHash) {
      // Zero-cost backend hash verification mode: generates a unique HMAC hash key per request
      // and lets the browser complete verification automatically without paid Email/SMS APIs.
      return {
        serverCode: code,
        result: {
          ok: true,
          status: 200,
          target: normalized,
          expiresInSec: TTL_MS / 1000,
          deliveryMode: 'instant_hash',
          previewCode: code,
          hashKey,
          message: `Unique verification key generated (${hashKey}).`,
        },
      };
    }

    // Strictly non-production fallback so OTP flows can be verified before provider keys are added
    return {
      serverCode: code,
      result: {
        ok: true,
        status: 200,
        target: normalized,
        expiresInSec: TTL_MS / 1000,
        deliveryMode: 'dev_preview',
        previewCode: code,
        hashKey,
        message: 'Dev preview OTP generated (configure provider API keys for live delivery).',
      },
    };
  }

  function sendOtp(input: { channel: OtpChannel; target: string; role: OtpRole }): SendOtpResult {
    return issueOtpForDelivery(input).result;
  }

  function clearChallenge(input: { channel: OtpChannel; target: string; role: OtpRole }): void {
    const channel: OtpChannel = input.channel === 'phone' ? 'phone' : 'email';
    const role: OtpRole = input.role === 'shop_owner' ? 'shop_owner' : 'student';
    const normalized = normalizeOtpTarget(channel, input.target);
    if (!normalized) return;
    challenges.delete(makeKey(channel, role, normalized));
  }

  function verifyOtp(input: {
    channel: OtpChannel;
    target: string;
    role: OtpRole;
    code: string;
  }): VerifyOtpResult {
    const channel: OtpChannel = input.channel === 'phone' ? 'phone' : 'email';
    const role: OtpRole = input.role === 'shop_owner' ? 'shop_owner' : 'student';
    const normalized = normalizeOtpTarget(channel, input.target);
    const cleanedCode = typeof input.code === 'string' ? input.code.replace(/[^0-9]/g, '') : '';

    if (!normalized) {
      return { ok: false, status: 400, message: 'Invalid verification target.' };
    }
    if (cleanedCode.length !== 6) {
      return { ok: false, status: 400, message: 'Enter the 6-digit verification code.' };
    }

    const key = makeKey(channel, role, normalized);
    const challenge = challenges.get(key);
    const now = nowFn();

    if (!challenge) {
      return { ok: false, status: 404, message: 'No active code found. Request a new OTP.' };
    }

    if (now > challenge.expiresAt) {
      challenges.delete(key);
      return { ok: false, status: 410, message: 'Verification code expired. Request a new OTP.' };
    }

    if (challenge.attempts >= MAX_ATTEMPTS) {
      challenges.delete(key);
      return {
        ok: false,
        status: 429,
        message: 'Too many incorrect attempts. Please request a new OTP.',
      };
    }

    const candidateHash = hashCode(key, cleanedCode);
    const matches =
      candidateHash.length === challenge.hash.length &&
      crypto.timingSafeEqual(candidateHash, challenge.hash);

    if (!matches) {
      challenge.attempts += 1;
      challenges.set(key, challenge);
      const remaining = MAX_ATTEMPTS - challenge.attempts;
      return {
        ok: false,
        status: 400,
        message:
          remaining > 0
            ? `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Too many incorrect attempts. Please request a new OTP.',
      };
    }

    const verifiedHashKey = challenge.hashKey;
    challenges.delete(key);
    return {
      ok: true,
      status: 200,
      verifiedTarget: normalized,
      hashKey: verifiedHashKey,
      verificationToken: signReceipt(channel, role, normalized, now, verifiedHashKey),
      message: channel === 'email' ? 'Email verified successfully.' : 'Phone verified successfully.',
    };
  }

  function verifyReceiptToken(token: string): { channel: OtpChannel; role: OtpRole; target: string } | null {
    if (typeof token !== 'string' || !token.includes('.')) return null;
    const [payloadB64, sigB64] = token.split('.');
    if (!payloadB64 || !sigB64) return null;
    const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
    const a = Buffer.from(sigB64);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      if (typeof parsed.exp === 'number' && nowFn() > parsed.exp) {
        return null;
      }
      if (
        (parsed.channel === 'email' || parsed.channel === 'phone') &&
        (parsed.role === 'student' || parsed.role === 'shop_owner') &&
        typeof parsed.target === 'string'
      ) {
        return { channel: parsed.channel, role: parsed.role, target: parsed.target };
      }
      return null;
    } catch {
      return null;
    }
  }

  return { sendOtp, issueOtpForDelivery, clearChallenge, verifyOtp, verifyReceiptToken };
}
