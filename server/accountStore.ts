import crypto from 'node:crypto';
import type { OtpRole } from './otpService.ts';
import { normalizeOtpTarget } from './otpService.ts';

export interface AccountRecord {
  id: string;
  role: OtpRole;
  name: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  shopId?: string;
  shopName?: string;
  deliveryAddress?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountAuthResult {
  ok: boolean;
  status: number;
  message: string;
  account?: AccountRecord;
  sessionToken?: string;
  deletedShopId?: string;
}

export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days (2 weeks)

export function createAccountStore(options?: { secret?: string; now?: () => number }) {
  const secret = options?.secret || crypto.randomBytes(32).toString('hex');
  const nowFn = options?.now ?? (() => Date.now());

  const accountsById = new Map<string, AccountRecord>();
  const idByEmail = new Map<string, string>(); // key: `${role}:${email}`
  const idByPhone = new Map<string, string>(); // key: `${role}:${phoneDigits}`
  const revokedTokens = new Set<string>();

  const canonicalPhone = (raw?: string): string | null => {
    const digits = raw ? normalizeOtpTarget('phone', raw) : null;
    if (!digits) return null;
    return digits.length > 10 ? digits.slice(-10) : digits;
  };

  const makeKey = (role: OtpRole, identifier: string) => `${role}:${identifier}`;

  const signSession = (account: AccountRecord): string => {
    const now = nowFn();
    const jti = crypto.randomBytes(8).toString('hex');
    const payload = Buffer.from(
      JSON.stringify({
        sub: account.id,
        role: account.role,
        jti,
        iat: now,
        exp: now + SESSION_TTL_MS,
      }),
      'utf8'
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  };

  function verifySessionWithMeta(
    token: string | undefined | null
  ): { account: AccountRecord; expiresAt: number } | null {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    if (revokedTokens.has(token)) return null;
    const [payloadB64, sigB64] = token.split('.');
    if (!payloadB64 || !sigB64) return null;
    const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
    const a = Buffer.from(sigB64);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      if (typeof parsed.exp !== 'number' || nowFn() > parsed.exp) return null;
      if (typeof parsed.sub !== 'string') return null;
      const account = accountsById.get(parsed.sub);
      return account ? { account: { ...account }, expiresAt: parsed.exp } : null;
    } catch {
      return null;
    }
  }

  function verifySession(token: string | undefined | null): AccountRecord | null {
    return verifySessionWithMeta(token)?.account ?? null;
  }

  function findAccount(role: OtpRole, emailRaw?: string, phoneRaw?: string): AccountRecord | null {
    const email = emailRaw ? normalizeOtpTarget('email', emailRaw) : null;
    const phone = canonicalPhone(phoneRaw);
    if (email) {
      const id = idByEmail.get(makeKey(role, email));
      if (id && accountsById.has(id)) return accountsById.get(id)!;
    }
    if (phone) {
      const id = idByPhone.get(makeKey(role, phone));
      if (id && accountsById.has(id)) return accountsById.get(id)!;
    }
    return null;
  }

  function checkExists(input: { role: OtpRole; email?: string; phone?: string }): {
    exists: boolean;
    role: OtpRole;
    name?: string;
  } {
    const role: OtpRole = input.role === 'shop_owner' ? 'shop_owner' : 'student';
    const found = findAccount(role, input.email, input.phone);
    if (!found) return { exists: false, role };
    return { exists: true, role };
  }

  function register(input: {
    role: OtpRole;
    name: string;
    email?: string;
    phone?: string;
    emailVerified?: boolean;
    phoneVerified?: boolean;
    shopId?: string;
    shopName?: string;
    deliveryAddress?: string;
  }): AccountAuthResult {
    const role: OtpRole = input.role === 'shop_owner' ? 'shop_owner' : 'student';
    const name = typeof input.name === 'string' ? input.name.trim().slice(0, 120) : '';
    const email = input.email ? normalizeOtpTarget('email', input.email) : null;
    const phone = canonicalPhone(input.phone);
    const emailVerified = Boolean(input.emailVerified && email);
    const phoneVerified = Boolean(input.phoneVerified && phone);

    if (name.length < 2) {
      return { ok: false, status: 400, message: 'Enter your full name to create an account.' };
    }
    if (!email && !phone) {
      return {
        ok: false,
        status: 400,
        message: 'Provide either a valid email address or a 10-digit mobile number.',
      };
    }
    if (!emailVerified && !phoneVerified) {
      return {
        ok: false,
        status: 400,
        message: 'Verify at least one contact method (email or mobile number) to continue.',
      };
    }

    const existing = findAccount(role, email ?? undefined, phone ?? undefined);
    if (existing) {
      return {
        ok: false,
        status: 409,
        message:
          role === 'shop_owner'
            ? 'A shop account already exists with this email or mobile number. Switch to Log In.'
            : 'An account already exists with this email or mobile number. Switch to Log In.',
      };
    }

    const id = `acct-${role === 'shop_owner' ? 'shop' : 'stu'}-${crypto.randomBytes(8).toString('hex')}`;
    const nowIso = new Date(nowFn()).toISOString();
    const record: AccountRecord = {
      id,
      role,
      name,
      email: email || '',
      phone: phone ? input.phone!.trim() : '',
      emailVerified,
      phoneVerified,
      ...(input.shopId ? { shopId: input.shopId } : {}),
      ...(input.shopName ? { shopName: input.shopName.trim().slice(0, 120) } : {}),
      ...(input.deliveryAddress ? { deliveryAddress: input.deliveryAddress.trim().slice(0, 240) } : {}),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    accountsById.set(id, record);
    if (email) idByEmail.set(makeKey(role, email), id);
    if (phone) idByPhone.set(makeKey(role, phone), id);

    return {
      ok: true,
      status: 201,
      message: role === 'shop_owner' ? 'Shop owner account created.' : 'Student account created.',
      account: { ...record },
      sessionToken: signSession(record),
    };
  }

  function login(input: {
    role: OtpRole;
    email?: string;
    phone?: string;
    emailVerified?: boolean;
    phoneVerified?: boolean;
  }): AccountAuthResult {
    const role: OtpRole = input.role === 'shop_owner' ? 'shop_owner' : 'student';
    const email = input.email ? normalizeOtpTarget('email', input.email) : null;
    const phone = canonicalPhone(input.phone);

    if (!email && !phone) {
      return {
        ok: false,
        status: 400,
        message: 'Enter your registered email address or mobile number to log in.',
      };
    }

    const existing = findAccount(role, email ?? undefined, phone ?? undefined);
    if (!existing) {
      return {
        ok: false,
        status: 404,
        message:
          role === 'shop_owner'
            ? 'No shop owner account found for this email or phone. Switch to Register New Shop.'
            : 'No student account found for this email or phone. Switch to Create Account.',
      };
    }

    const verifiedThisAttempt = Boolean(
      (email && input.emailVerified) || (phone && input.phoneVerified)
    );
    if (!verifiedThisAttempt) {
      return {
        ok: false,
        status: 403,
        message: 'Verify your email or mobile code before logging in.',
      };
    }

    return {
      ok: true,
      status: 200,
      message: 'Signed in successfully.',
      account: { ...existing },
      sessionToken: signSession(existing),
    };
  }

  function updateAccountShop(accountId: string, shopId: string, shopName: string): AccountRecord | null {
    const existing = accountsById.get(accountId);
    if (!existing) return null;
    existing.shopId = shopId;
    existing.shopName = shopName.trim().slice(0, 120);
    existing.updatedAt = new Date(nowFn()).toISOString();
    accountsById.set(accountId, existing);
    return { ...existing };
  }

  function logout(token: string | undefined | null): void {
    if (token && typeof token === 'string') {
      revokedTokens.add(token);
    }
  }

  function deleteAccount(token: string | undefined | null): AccountAuthResult {
    const account = verifySession(token);
    if (!account) {
      return {
        ok: false,
        status: 401,
        message: 'Your session is missing or expired. Please sign in again to delete your account.',
      };
    }

    const deletedShopId = account.shopId;
    accountsById.delete(account.id);
    if (account.email) {
      const emailNorm = normalizeOtpTarget('email', account.email);
      if (emailNorm) idByEmail.delete(makeKey(account.role, emailNorm));
    }
    if (account.phone) {
      const phoneNorm = canonicalPhone(account.phone);
      if (phoneNorm) idByPhone.delete(makeKey(account.role, phoneNorm));
    }
    if (token) revokedTokens.add(token);

    return {
      ok: true,
      status: 200,
      message: 'Account permanently deleted.',
      deletedShopId,
    };
  }

  return {
    register,
    login,
    checkExists,
    verifySession,
    verifySessionWithMeta,
    updateAccountShop,
    logout,
    deleteAccount,
  };
}
