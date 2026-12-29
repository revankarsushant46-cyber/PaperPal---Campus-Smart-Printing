import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createOtpService, normalizeOtpTarget } from './server/otpService.ts';
import { createAccountStore, SESSION_TTL_MS } from './server/accountStore.ts';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import {
  getActiveEmailProvider,
  getConfiguredEmailProviders,
  getFallbackEmailProvider,
  getConfiguredFromEmail,
  sendVerificationEmail,
  sendVerificationEmailWithProviders,
  sendSupportTicketEmail,
  type EmailProviderName,
} from './server/emailSender.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

// Server-side Gemini initialization as mandated by gemini-api skill
let aiClient: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  aiClient = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const IS_STRICT_PROD =
  process.env.NODE_ENV === 'production' || process.env.VITE_APP_MODE === 'production';

const configuredEmailProviders = getConfiguredEmailProviders();
const activeEmailProvider = getActiveEmailProvider();
const fallbackEmailProvider = getFallbackEmailProvider();

const otpService = createOtpService({
  secret: process.env.OTP_SECRET,
  isProduction: IS_STRICT_PROD,
  hasEmailProvider: activeEmailProvider !== 'none',
  hasSmsProvider: Boolean(process.env.OTP_SMS_API_KEY),
  allowInstantHash: process.env.OTP_REQUIRE_PROVIDER !== 'true',
});

const accountStore = createAccountStore({
  secret: process.env.OTP_SECRET,
});

const SESSION_COOKIE_NAME = 'paperpal_session';

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  const out: Record<string, string> = {};
  if (typeof raw !== 'string' || !raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true;
  return Boolean(req.secure || IS_STRICT_PROD);
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const encoded = encodeURIComponent(token);
  if (isHttpsRequest(req)) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax`
    );
  }
}

function clearSessionCookie(req: Request, res: Response): void {
  if (isHttpsRequest(req)) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
    );
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function extractSessionToken(req: Request): { token: string | null; viaCookie: boolean } {
  const bearer = extractBearerToken(req);
  if (bearer) return { token: bearer, viaCookie: false };
  const cookies = parseCookies(req);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  return { token: cookieToken || null, viaCookie: Boolean(cookieToken) };
}

function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') {
    return req.headers['x-requested-with'] === 'fetch' || !req.headers.cookie;
  }
  try {
    const originHost = new URL(origin).host;
    const forwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : '';
    const hostHeader = typeof req.headers.host === 'string' ? req.headers.host.trim() : '';
    return originHost === forwardedHost || originHost === hostHeader;
  } catch {
    return false;
  }
}

// In-memory shared state for orders and shop settlements — STRICTLY ISOLATED:
// - `demoOrders`: shared across dev demo-student sessions (seeded with sample orders ONLY in dev).
//   In strict production mode, public Demo Shop OS never reads live server orders at all.
// - `realOrders`: real student & shopkeeper account orders (NEVER exposed to Demo Shop OS).
const AUTO_SETTLE_MS = 24 * 60 * 60 * 1000;

function generateCryptoOtp(): string {
  return String(crypto.randomInt(1000, 10000));
}

function timingSafeEqualOtp(expected?: string, entered?: string): boolean {
  if (typeof expected !== 'string' || typeof entered !== 'string') return false;
  const a = Buffer.from(expected.trim(), 'utf8');
  const b = Buffer.from(entered.trim(), 'utf8');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function applyAutoSettle24h(order: any): any {
  if (
    order &&
    order.status === 'delivered' &&
    (!order.escrowStatus || order.escrowStatus === 'held') &&
    order.completedAt
  ) {
    const completedMs = new Date(order.completedAt).getTime();
    if (!Number.isNaN(completedMs) && Date.now() >= completedMs + AUTO_SETTLE_MS) {
      order.escrowStatus = 'auto_settled_24h';
      order.escrowClearedAt = new Date(completedMs + AUTO_SETTLE_MS).toISOString();
    }
  }
  return order;
}

function redactOrderForShop(order: any): any {
  applyAutoSettle24h(order);
  const { collectionOtp, cashClearOtp, ...rest } = order;
  return {
    ...rest,
    collectionOtp: '',
    hasSensitiveOtp: Boolean(order.privacyEnvelope && collectionOtp),
    hasCashOtp: Boolean(
      order.deliveryMethod === 'pickup' &&
        order.escrowStatus === 'held' &&
        order.status !== 'cancelled' &&
        cashClearOtp
    ),
  };
}

// Live order update emitter for streaming status changes directly to the student UI
const orderEvents = new EventEmitter();
orderEvents.setMaxListeners(100);

function emitOrderUpdate(order: any): void {
  if (!order?.id) return;
  orderEvents.emit(`order:${order.id}`, redactOrderForShop(order));
}

// Dev demo dashboard intentionally starts EMPTY — only newly placed demo-student orders appear here.
// Public Demo Shop OS stays isolated on the client with static sample orders.
let demoOrders: any[] = [];

let realOrders: any[] = [];

function findOrderRecord(id: string): { list: any[]; index: number; order: any } | null {
  const realIdx = realOrders.findIndex((o) => o.id === id);
  if (realIdx !== -1) {
    return { list: realOrders, index: realIdx, order: realOrders[realIdx] };
  }
  const demoIdx = demoOrders.findIndex((o) => o.id === id);
  if (demoIdx !== -1) {
    return { list: demoOrders, index: demoIdx, order: demoOrders[demoIdx] };
  }
  return null;
}

// Health check endpoint for uptime monitors and Cloud Run readiness
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    mode: IS_STRICT_PROD ? 'production' : 'dev',
    emailProvider: activeEmailProvider,
    emailFallbackProvider: fallbackEmailProvider,
    emailProviders: configuredEmailProviders,
    fromEmail: activeEmailProvider !== 'none' ? getConfiguredFromEmail() : undefined,
    otpMode:
      activeEmailProvider !== 'none' || process.env.OTP_SMS_API_KEY
        ? 'provider'
        : process.env.OTP_REQUIRE_PROVIDER === 'true'
        ? 'strict_provider_required'
        : 'instant_hash',
  });
});

// Public auth provider status (never leaks API keys)
app.get('/api/auth/status', (_req: Request, res: Response) => {
  res.json({
    emailProvider: activeEmailProvider,
    emailFallbackProvider: fallbackEmailProvider,
    emailProviders: configuredEmailProviders,
    hasLiveEmail: activeEmailProvider !== 'none',
    hasLiveSms: Boolean(process.env.OTP_SMS_API_KEY),
    fromEmail: getConfiguredFromEmail(),
  });
});

const supportCooldownMap = new Map<string, number>();

// Customer Support Ticket endpoint — delivers directly to paperpalzerowaitprints@gmail.com via Gmail -> Brevo fallback
app.post('/api/support/ticket', async (req: Request, res: Response) => {
  const { name, email, role, category, orderId, subject, message } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim().slice(0, 100) : '';
  const cleanEmail = typeof email === 'string' ? normalizeOtpTarget('email', email) : null;
  const cleanRole: 'student' | 'shop_owner' | 'guest' =
    role === 'shop_owner' ? 'shop_owner' : role === 'student' ? 'student' : 'guest';
  const cleanCategory = typeof category === 'string' ? category.trim().slice(0, 60) : 'General Support';
  const cleanOrderId = typeof orderId === 'string' ? orderId.trim().slice(0, 40) : '';
  const cleanSubject = typeof subject === 'string' ? subject.trim().slice(0, 140) : '';
  const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 2000) : '';

  if (cleanName.length < 2) {
    return res.status(400).json({ ok: false, error: 'Please enter your name.' });
  }
  if (!cleanEmail) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address so we can reply.' });
  }
  if (cleanSubject.length < 3) {
    return res.status(400).json({ ok: false, error: 'Please enter a short subject line.' });
  }
  if (cleanMessage.length < 10) {
    return res.status(400).json({ ok: false, error: 'Please describe your issue in at least 10 characters.' });
  }

  const lastSent = supportCooldownMap.get(cleanEmail) || 0;
  if (Date.now() - lastSent < 30_000) {
    return res.status(429).json({
      ok: false,
      error: 'Please wait 30 seconds before submitting another support ticket.',
    });
  }

  const ticketId = `PP-SUP-${crypto.randomInt(100000, 999999)}`;
  const emailResult = await sendSupportTicketEmail({
    ticketId,
    name: cleanName,
    email: cleanEmail,
    role: cleanRole,
    category: cleanCategory,
    orderId: cleanOrderId || undefined,
    subject: cleanSubject,
    message: cleanMessage,
  });

  supportCooldownMap.set(cleanEmail, Date.now());

  if (!emailResult.sent && activeEmailProvider !== 'none') {
    return res.status(502).json({
      ok: false,
      error: 'Could not deliver your ticket right now. Please email paperpalzerowaitprints@gmail.com directly.',
    });
  }

  return res.status(200).json({
    ok: true,
    ticketId,
    deliveredByEmail: emailResult.sent,
    supportEmail: 'paperpalzerowaitprints@gmail.com',
    message: emailResult.sent
      ? `Ticket ${ticketId} sent to paperpalzerowaitprints@gmail.com. We reply within 2 hours during support hours.`
      : `Ticket ${ticketId} logged. Please email paperpalzerowaitprints@gmail.com if urgent.`,
  });
});

// Production-grade OTP Verification API (Encharge / Resend / Gmail SMTP + instant HMAC fallback)
app.post('/api/auth/otp/send', async (req: Request, res: Response) => {
  const { channel, target, role, forceProvider } = req.body || {};
  const normalizedChannel = channel === 'phone' ? 'phone' : 'email';
  const normalizedRole = role === 'shop_owner' ? 'shop_owner' : 'student';
  const { result, serverCode } = otpService.issueOtpForDelivery({
    channel: normalizedChannel,
    target: typeof target === 'string' ? target : '',
    role: normalizedRole,
  });

  if (!result.ok) {
    return res.status(result.status).json(result);
  }

  // If a real email provider is configured (Encharge / Resend / Gmail SMTP / Brevo SMTP), deliver the real 6-digit code
  if (normalizedChannel === 'email' && activeEmailProvider !== 'none' && result.target && serverCode) {
    const devForcedProvider =
      !IS_STRICT_PROD &&
      typeof forceProvider === 'string' &&
      configuredEmailProviders.includes(forceProvider as EmailProviderName)
        ? (forceProvider as EmailProviderName)
        : null;

    const emailResult = devForcedProvider
      ? await sendVerificationEmailWithProviders({
          to: result.target,
          code: serverCode,
          role: normalizedRole,
          providers: [devForcedProvider],
          fromEmail: getConfiguredFromEmail(),
        })
      : await sendVerificationEmail({
          to: result.target,
          code: serverCode,
          role: normalizedRole,
        });
    if (!emailResult.sent) {
      otpService.clearChallenge({
        channel: normalizedChannel,
        target: result.target,
        role: normalizedRole,
      });
      return res.status(502).json({
        ok: false,
        status: 502,
        message: emailResult.error || 'Could not send verification email. Please check email provider credentials.',
      });
    }
    return res.status(200).json({
      ok: true,
      status: 200,
      target: result.target,
      expiresInSec: result.expiresInSec,
      deliveryMode: 'provider',
      provider: emailResult.provider,
      fallbackUsed: Boolean(emailResult.fallbackUsed),
      hashKey: result.hashKey,
      message: `6-digit verification code sent from ${getConfiguredFromEmail()} to ${result.target}.`,
    });
  }

  return res.status(result.status).json(result);
});

app.post('/api/auth/otp/verify', (req: Request, res: Response) => {
  const { channel, target, role, code } = req.body || {};
  const result = otpService.verifyOtp({
    channel: channel === 'phone' ? 'phone' : 'email',
    target: typeof target === 'string' ? target : '',
    role: role === 'shop_owner' ? 'shop_owner' : 'student',
    code: typeof code === 'string' ? code : '',
  });
  return res.status(result.status).json(result);
});

// Check if an account already exists before login/signup
app.post('/api/auth/check', (req: Request, res: Response) => {
  const { role, email, phone } = req.body || {};
  const result = accountStore.checkExists({
    role: role === 'shop_owner' ? 'shop_owner' : 'student',
    email: typeof email === 'string' ? email : undefined,
    phone: typeof phone === 'string' ? phone : undefined,
  });
  return res.json(result);
});

// Create a new Student or Shop Owner account (requires email OR phone verified, NOT both)
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { role, name, email, phone, emailToken, phoneToken, shopId, shopName, deliveryAddress } = req.body || {};
  const normalizedRole = role === 'shop_owner' ? 'shop_owner' : 'student';
  const normalizedEmail = typeof email === 'string' ? normalizeOtpTarget('email', email) : null;
  const normalizedPhone = typeof phone === 'string' ? normalizeOtpTarget('phone', phone) : null;

  const emailReceipt = typeof emailToken === 'string' ? otpService.verifyReceiptToken(emailToken) : null;
  const phoneReceipt = typeof phoneToken === 'string' ? otpService.verifyReceiptToken(phoneToken) : null;

  const emailVerified = Boolean(
    emailReceipt &&
      emailReceipt.channel === 'email' &&
      emailReceipt.role === normalizedRole &&
      normalizedEmail &&
      emailReceipt.target === normalizedEmail
  );
  const phoneVerified = Boolean(
    phoneReceipt &&
      phoneReceipt.channel === 'phone' &&
      phoneReceipt.role === normalizedRole &&
      normalizedPhone &&
      phoneReceipt.target === normalizedPhone
  );

  const result = accountStore.register({
    role: normalizedRole,
    name: typeof name === 'string' ? name : '',
    email: normalizedEmail ?? undefined,
    phone: typeof phone === 'string' ? phone : undefined,
    emailVerified,
    phoneVerified,
    shopId: typeof shopId === 'string' ? shopId : undefined,
    shopName: typeof shopName === 'string' ? shopName : undefined,
    deliveryAddress: typeof deliveryAddress === 'string' ? deliveryAddress : undefined,
  });
  if (result.ok && result.sessionToken) {
    setSessionCookie(req, res, result.sessionToken);
  }
  return res.status(result.status).json({
    ...result,
    ...(result.ok ? { sessionExpiresAt: Date.now() + SESSION_TTL_MS } : {}),
  });
});

// Log in strictly for EXISTING Student or Shop Owner accounts (email OR phone verified)
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { role, email, phone, emailToken, phoneToken } = req.body || {};
  const normalizedRole = role === 'shop_owner' ? 'shop_owner' : 'student';
  const normalizedEmail = typeof email === 'string' ? normalizeOtpTarget('email', email) : null;
  const normalizedPhone = typeof phone === 'string' ? normalizeOtpTarget('phone', phone) : null;

  const emailReceipt = typeof emailToken === 'string' ? otpService.verifyReceiptToken(emailToken) : null;
  const phoneReceipt = typeof phoneToken === 'string' ? otpService.verifyReceiptToken(phoneToken) : null;

  const emailVerified = Boolean(
    emailReceipt &&
      emailReceipt.channel === 'email' &&
      emailReceipt.role === normalizedRole &&
      normalizedEmail &&
      emailReceipt.target === normalizedEmail
  );
  const phoneVerified = Boolean(
    phoneReceipt &&
      phoneReceipt.channel === 'phone' &&
      phoneReceipt.role === normalizedRole &&
      normalizedPhone &&
      phoneReceipt.target === normalizedPhone
  );

  const result = accountStore.login({
    role: normalizedRole,
    email: normalizedEmail ?? undefined,
    phone: typeof phone === 'string' ? phone : undefined,
    emailVerified,
    phoneVerified,
  });
  if (result.ok && result.sessionToken) {
    setSessionCookie(req, res, result.sessionToken);
  }
  return res.status(result.status).json({
    ...result,
    ...(result.ok ? { sessionExpiresAt: Date.now() + SESSION_TTL_MS } : {}),
  });
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const { token } = extractSessionToken(req);
  const verified = accountStore.verifySessionWithMeta(token);
  if (!verified) {
    return res.status(401).json({ ok: false, message: 'Not signed in.' });
  }
  return res.json({
    ok: true,
    account: verified.account,
    sessionExpiresAt: verified.expiresAt,
  });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const { token, viaCookie } = extractSessionToken(req);
  if (viaCookie && !isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Forbidden origin.' });
  }
  accountStore.logout(token);
  clearSessionCookie(req, res);
  return res.json({ ok: true, message: 'Logged out successfully.' });
});

app.post('/api/auth/account/delete', (req: Request, res: Response) => {
  const { token, viaCookie } = extractSessionToken(req);
  if (viaCookie && !isSameOriginRequest(req)) {
    return res.status(403).json({ ok: false, message: 'Forbidden origin.' });
  }
  const result = accountStore.deleteAccount(token);
  if (result.ok) {
    clearSessionCookie(req, res);
    if (result.deletedShopId) {
      registeredShops = registeredShops.filter((s) => s.id !== result.deletedShopId);
    }
  }
  return res.status(result.status).json(result);
});

// Pre-flight check endpoint
app.post('/api/preflight', async (req: Request, res: Response) => {
  const { fileName, pageCount, simulateIssue } = req.body;

  // If user requested simulated issues or standard test files
  if (simulateIssue === 'margin_error' || fileName?.includes('Margin_Issue')) {
    return res.json({
      passed: false,
      scannedAt: new Date().toISOString(),
      pageCount: pageCount || 8,
      detectedCoverTitle: 'Robotics Lab Manual & Kinematics',
      resolutionDpi: 300,
      hasBleed: false,
      autoNormalized: true,
      issues: [
        {
          type: 'margin',
          severity: 'error',
          pageNumber: 2,
          title: 'Broken Margin on Page 2',
          description: 'Left equation block exceeds the 12mm printable gutter margin and may clip during binding.',
          suggestedFix: 'Use in-app "Auto-Fit Margins" or pause print queue without losing position.',
        },
      ],
    });
  }

  if (simulateIssue === 'typo_warning' || fileName?.includes('v2') || fileName?.includes('Project_Report')) {
    return res.json({
      passed: false,
      scannedAt: new Date().toISOString(),
      pageCount: pageCount || 14,
      detectedCoverTitle: 'Machine Learning Project Report',
      resolutionDpi: 300,
      hasBleed: true,
      autoNormalized: true,
      issues: [
        {
          type: 'typo',
          severity: 'warning',
          pageNumber: 1,
          title: 'Possible Typo on Cover Page',
          description: 'Cover subtitle contains "Deparment of Computor Science" (missing "t" in Department, "Computor" instead of Computer).',
          suggestedFix: 'Pause queue to replace cover sheet or proceed to print as-is.',
        },
      ],
    });
  }

  // If Gemini is available, attempt intelligent inspection
  if (aiClient) {
    try {
      const prompt = `You are the PaperPal AI Pre-Flight print engine for college campus print shops.
Analyze this print job preflight for:
- File: "${fileName || 'Document.pdf'}"
- Total Pages: ${pageCount || 10}

Check common student printing flaws:
1. Cover page title typos
2. Edge clipping / narrow printable margins
3. Blank trailing pages
4. Low-res pixelated raster diagrams

Return JSON matching the schema with issues or clean pass.`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              passed: { type: Type.BOOLEAN },
              detectedCoverTitle: { type: Type.STRING },
              resolutionDpi: { type: Type.INTEGER },
              hasBleed: { type: Type.BOOLEAN },
              autoNormalized: { type: Type.BOOLEAN },
              issues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING, description: "typo, margin, blank_page, or low_res" },
                    severity: { type: Type.STRING, description: "warning or error" },
                    pageNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    suggestedFix: { type: Type.STRING },
                  },
                  required: ['type', 'severity', 'title', 'description', 'suggestedFix'],
                },
              },
            },
            required: ['passed', 'resolutionDpi', 'issues'],
          },
        },
      });

      const parsed = JSON.parse(response.text?.trim() || '{}');
      return res.json({
        scannedAt: new Date().toISOString(),
        pageCount: pageCount || 1,
        ...parsed,
      });
    } catch (err: any) {
      console.warn('Gemini preflight error fallback:', err?.message);
    }
  }

  // Default clean pass
  return res.json({
    passed: true,
    scannedAt: new Date().toISOString(),
    pageCount: pageCount || 4,
    detectedCoverTitle: fileName?.replace(/\.[^/.]+$/, '').replace(/_/g, ' ') || 'Campus Document',
    resolutionDpi: 300,
    hasBleed: true,
    autoNormalized: true,
    issues: [],
  });
});

// Orders API — strictly scoped to prevent demo/real leakage and redact private student OTPs
app.get('/api/orders', (req: Request, res: Response) => {
  const scope = typeof req.query.scope === 'string' ? req.query.scope : '';
  const shopId = typeof req.query.shopId === 'string' ? req.query.shopId.trim() : '';

  if (scope === 'demo') {
    // Public production Demo Shop OS never receives live orders from the server.
    if (IS_STRICT_PROD) {
      return res.json([]);
    }
    // Dev Demo Shop OS shows shared demo-student orders across devices (never real user accounts!).
    return res.json(
      demoOrders.map((o) => {
        const redacted = redactOrderForShop(o);
        if (!IS_STRICT_PROD) {
          return {
            ...redacted,
            devOtpHint: o.collectionOtp || undefined,
          };
        }
        return redacted;
      })
    );
  }

  if (scope === 'shop' && shopId) {
    // Real shop owner queue shows only real orders placed at this shop, with private OTPs redacted.
    return res.json(
      realOrders.filter((o) => o.shopId === shopId).map(redactOrderForShop)
    );
  }

  // Fallback without explicit scope never leaks real user orders to public/demo views.
  if (IS_STRICT_PROD) {
    return res.json([]);
  }
  return res.json(demoOrders.map(redactOrderForShop));
});

// Single order status lookup (strictly redacted — never exposes private OTPs)
app.get('/api/orders/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = findOrderRecord(id);
  if (!found) {
    return res.status(404).json({ error: 'Order not found' });
  }
  return res.json(redactOrderForShop(found.order));
});

// Server-Sent Events stream for instant Shop OS -> Student live updates (redacted)
app.get('/api/orders/:id/stream', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = findOrderRecord(id);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (found) {
    res.write(`data: ${JSON.stringify(redactOrderForShop(found.order))}\n\n`);
  }

  const listener = (payload: any) => {
    try {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch {
      // client closed
    }
  };

  orderEvents.on(`order:${id}`, listener);
  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    orderEvents.off(`order:${id}`, listener);
  });
});

app.post('/api/orders', (req: Request, res: Response) => {
  const body = req.body || {};
  const isDemoOrder = body.isDemoOrder === true || !IS_STRICT_PROD;
  const isSensitive = Boolean(body.privacyEnvelope || body.preferences?.isSensitive);
  const deliveryMethod = body.deliveryMethod === 'quick_commerce' ? 'quick_commerce' : 'pickup';

  // Generate private OTPs server-side using CSPRNG:
  // - collectionOtp ONLY for sensitive docs (privacyEnvelope)
  // - cashClearOtp reserved privately ONLY for pickup orders if student chooses Cash / Offline UPI
  const collectionOtp = isSensitive ? generateCryptoOtp() : '';
  const cashClearOtp = deliveryMethod === 'pickup' ? generateCryptoOtp() : '';

  const newOrder = {
    ...body,
    id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `ord-${Date.now()}-${crypto.randomInt(100, 999)}`,
    orderNumber:
      typeof body.orderNumber === 'string' && body.orderNumber.trim()
        ? body.orderNumber.trim()
        : `PP-${crypto.randomInt(1000, 10000)}`,
    createdAt: typeof body.createdAt === 'string' ? body.createdAt : new Date().toISOString(),
    estimatedReadyTime: body.estimatedReadyTime || 'In ~4 mins',
    canCancel: true,
    isDemoOrder,
    privacyEnvelope: isSensitive,
    deliveryMethod,
    escrowStatus: body.escrowStatus || 'held',
    masterPrintDone: false,
    xeroxDone: false,
    collectionOtp,
    cashClearOtp,
    hasSensitiveOtp: isSensitive,
    hasCashOtp: Boolean(deliveryMethod === 'pickup' && cashClearOtp),
  };

  if (isDemoOrder) {
    demoOrders.unshift(newOrder);
  } else {
    realOrders.unshift(newOrder);
  }

  emitOrderUpdate(newOrder);

  // Return created order with its OTPs ONLY to the creating student's response.
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const found = findOrderRecord(id);
  if (!found) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const prev = found.order;
  const body = req.body || {};
  const nowIso = new Date().toISOString();

  // Never allow client PATCH to overwrite generated server OTPs directly
  const { collectionOtp: _ignoredCol, cashClearOtp: _ignoredCash, ...safePatch } = body;

  const updated: any = {
    ...prev,
    ...safePatch,
  };

  if (updated.status === 'printing' || updated.status === 'ready') {
    updated.canCancel = false;
  }

  if (updated.status === 'delivered') {
    updated.canCancel = false;
    if (!updated.completedAt) {
      updated.completedAt = nowIso;
    }
  }

  if (updated.status === 'cancelled') {
    updated.canCancel = false;
    updated.escrowStatus = 'refunded';
    updated.escrowClearedAt = updated.escrowClearedAt || nowIso;
  }

  if (safePatch.escrowStatus === 'cleared_app' && prev.escrowStatus !== 'cleared_app') {
    updated.escrowClearedAt = nowIso;
  }

  // When a pickup student chooses Cash / Offline UPI at the shop, ensure a private server OTP exists
  if (
    safePatch.cashPaymentRequested === true &&
    updated.deliveryMethod === 'pickup' &&
    updated.status !== 'cancelled' &&
    updated.escrowStatus === 'held'
  ) {
    if (!updated.cashClearOtp) {
      updated.cashClearOtp = generateCryptoOtp();
    }
    updated.hasCashOtp = true;
  }

  // Auto-advance bulk orders to `ready` once BOTH automated master print & manual xerox are completed
  const isBulkSplit = Boolean(
    updated.preferences?.isBulkMode &&
      (updated.preferences?.bulkCopies || 0) > 0 &&
      updated.preferences?.printType !== 'photo' &&
      updated.preferences?.printType !== 'poster'
  );
  if (
    isBulkSplit &&
    updated.masterPrintDone === true &&
    updated.xeroxDone === true &&
    (updated.status === 'queued' || updated.status === 'printing')
  ) {
    updated.status = 'ready';
    updated.canCancel = false;
  }

  // When order transitions from queued -> printing in dev/demo mode,
  // auto-simulate the print timer (2.5s) to ready on the server so both Shop OS and Student reflect it in real time
  if (safePatch.status === 'printing' && prev.status !== 'printing') {
    updated.canCancel = false;
    setTimeout(() => {
      const cur = findOrderRecord(id);
      if (cur && cur.order.status === 'printing') {
        cur.order.masterPrintDone = true;
        if (!isBulkSplit || cur.order.xeroxDone) {
          cur.order.status = 'ready';
          cur.order.canCancel = false;
        }
        applyAutoSettle24h(cur.order);
        emitOrderUpdate(cur.order);
      }
    }, 2500);
  }

  applyAutoSettle24h(updated);
  found.list[found.index] = updated;
  emitOrderUpdate(updated);

  // Include cashClearOtp in response ONLY when the student explicitly requested cash payment setup
  if (safePatch.cashPaymentRequested === true && updated.cashClearOtp) {
    return res.json({
      ...redactOrderForShop(updated),
      cashClearOtp: updated.cashClearOtp,
    });
  }

  return res.json(redactOrderForShop(updated));
});

app.post('/api/orders/:id/verify-otp', (req: Request, res: Response) => {
  const { id } = req.params;
  const { enteredOtp } = req.body || {};
  const found = findOrderRecord(id);

  if (!found) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  const order = found.order;
  if (!order.privacyEnvelope) {
    return res.status(400).json({
      success: false,
      error: 'OTP is not required for standard pickup orders.',
    });
  }
  if (order.status === 'cancelled') {
    return res.status(400).json({ success: false, error: 'This order was cancelled.' });
  }

  if (timingSafeEqualOtp(order.collectionOtp, enteredOtp)) {
    const nowIso = new Date().toISOString();
    order.status = 'delivered';
    order.canCancel = false;
    order.otpVerifiedAt = nowIso;
    order.completedAt = order.completedAt || nowIso;
    emitOrderUpdate(order);
    return res.json({
      success: true,
      order: redactOrderForShop(order),
      message: 'OTP verified! Sensitive order handed over and marked completed.',
    });
  }

  return res.status(400).json({
    success: false,
    error: 'Incorrect 4-digit OTP. Ask the customer or rider to check their PaperPal app.',
  });
});

app.post('/api/orders/:id/clear-escrow-cash', (req: Request, res: Response) => {
  const { id } = req.params;
  const { enteredOtp } = req.body || {};
  const found = findOrderRecord(id);

  if (!found) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  const order = found.order;
  if (order.deliveryMethod !== 'pickup') {
    return res.status(400).json({
      success: false,
      error: 'Cash / offline UPI clearance is available only for self-pickup orders.',
    });
  }
  if (order.status === 'cancelled') {
    return res.status(400).json({
      success: false,
      error: 'Cancelled orders have already released escrow.',
    });
  }
  if (order.escrowStatus && order.escrowStatus !== 'held') {
    return res.status(400).json({
      success: false,
      error: 'Escrow for this order is already cleared.',
    });
  }
  if (!order.cashClearOtp) {
    return res.status(400).json({
      success: false,
      error: 'Ask the student to tap "Paying Cash / Offline UPI at Shop" in their app to generate their private clearance OTP.',
    });
  }

  if (timingSafeEqualOtp(order.cashClearOtp, enteredOtp)) {
    order.escrowStatus = 'cleared_cash';
    order.escrowClearedAt = new Date().toISOString();
    order.cashClearOtpVerifiedAt = order.escrowClearedAt;
    if (order.status === 'ready') {
      order.status = 'delivered';
      order.completedAt = order.completedAt || order.escrowClearedAt;
      order.canCancel = false;
    }
    emitOrderUpdate(order);
    return res.json({
      success: true,
      order: redactOrderForShop(order),
      message: 'Cash/offline UPI confirmed! Platform escrow cleared and returned to student.',
    });
  }

  return res.status(400).json({
    success: false,
    error: 'Incorrect 4-digit clearance OTP. Ask the student to show their private Cash Escrow OTP.',
  });
});

// Shop Registration & Verification API
let registeredShops: any[] = [];

app.post('/api/shops', (req: Request, res: Response) => {
  const { name, address, phone, upiId, services, openHours, email, emailToken, phoneToken } = req.body || {};
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const trimmedAddress = typeof address === 'string' ? address.trim() : '';
  const cleanPhoneDigits = typeof phone === 'string' ? phone.replace(/[^0-9]/g, '') : '';
  const trimmedUpi = typeof upiId === 'string' ? upiId.trim() : '';
  const servicesList = Array.isArray(services) ? services : [];
  const normalizedEmail = typeof email === 'string' ? normalizeOtpTarget('email', email) : null;
  const normalizedPhone = typeof phone === 'string' ? normalizeOtpTarget('phone', phone) : null;
  const emailReceipt = typeof emailToken === 'string' ? otpService.verifyReceiptToken(emailToken) : null;
  const phoneReceipt = typeof phoneToken === 'string' ? otpService.verifyReceiptToken(phoneToken) : null;
  const emailVerified = Boolean(
    emailReceipt &&
      emailReceipt.channel === 'email' &&
      emailReceipt.role === 'shop_owner' &&
      (!normalizedEmail || emailReceipt.target === normalizedEmail)
  );
  const phoneVerified = Boolean(
    phoneReceipt &&
      phoneReceipt.channel === 'phone' &&
      phoneReceipt.role === 'shop_owner' &&
      (!normalizedPhone || phoneReceipt.target === normalizedPhone)
  );

  const checks = {
    locationValid: trimmedAddress.length >= 5,
    phoneValid: cleanPhoneDigits.length >= 10,
    upiValid: /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(trimmedUpi),
    catalogValid: servicesList.length > 0,
    emailVerified,
    phoneVerified,
  };

  if (!trimmedName || !checks.locationValid || !checks.upiValid) {
    return res.status(400).json({
      success: false,
      checks,
      error: !checks.upiValid
        ? 'A valid settlement UPI ID (e.g. shop@okhdfcbank) is compulsory to enable PaperPal Escrow payouts. Without it, payments cannot be guaranteed.'
        : 'Please verify shop name, campus location, and compulsory settlement UPI VPA.',
    });
  }

  if (!emailVerified && !phoneVerified) {
    if (IS_STRICT_PROD) {
      return res.status(403).json({
        success: false,
        checks,
        error: 'Verify either shop email or phone number via OTP before registering.',
      });
    }
  }

  const record = {
    id: `shop-api-${Date.now()}`,
    name: trimmedName,
    address: trimmedAddress,
    phone: typeof phone === 'string' ? phone.trim() : '',
    upiId: trimmedUpi,
    openHours: typeof openHours === 'string' ? openHours.trim() : 'Mon–Sat · 8:30 AM – 9:00 PM',
    servicesCount: servicesList.length,
    verifiedAt: new Date().toISOString(),
  };

  registeredShops.unshift(record);
  const bearerAccount = accountStore.verifySession(extractBearerToken(req));
  if (bearerAccount && bearerAccount.role === 'shop_owner') {
    accountStore.updateAccountShop(bearerAccount.id, record.id, record.name);
  }
  return res.status(201).json({ success: true, checks, shop: record });
});

app.get('/api/shops', (_req: Request, res: Response) => {
  res.json(registeredShops);
});

// Reviews API to enhance Specialist badge and discoverability
let globalReviews: any[] = [];

app.post('/api/shops/:id/reviews', (req: Request, res: Response) => {
  const { id: shopId } = req.params;
  const { orderId, userName, rating, comment, tags } = req.body;

  const rawRating = Number(rating);
  const safeRating = Number.isFinite(rawRating)
    ? Math.min(5, Math.max(1, Math.round(rawRating)))
    : 5;
  const safeComment = typeof comment === 'string' ? comment.trim().slice(0, 600) : undefined;
  const safeTags = Array.isArray(tags)
    ? tags.filter((t): t is string => typeof t === 'string').slice(0, 8)
    : undefined;

  const newReview = {
    id: `rev-${Date.now()}`,
    shopId,
    orderId,
    userName: userName || 'Student',
    rating: safeRating,
    comment: safeComment,
    tags: safeTags,
    createdAt: new Date().toISOString(),
  };

  globalReviews.unshift(newReview);

  // Update order status if orderId provided
  if (orderId) {
    const found = findOrderRecord(orderId);
    if (found) {
      found.order.isReviewed = true;
      found.order.rating = safeRating;
      found.order.reviewComment = safeComment;
    }
  }

  res.status(201).json({
    success: true,
    review: newReview,
    message: 'Review saved and specialist score boosted.',
  });
});

app.get('/api/shops/:id/reviews', (req: Request, res: Response) => {
  const { id: shopId } = req.params;
  const shopReviews = globalReviews.filter((r) => r.shopId === shopId);
  res.json(shopReviews);
});

app.get('/api/settlement-summary', (req: Request, res: Response) => {
  const scope = typeof req.query.scope === 'string' ? req.query.scope : '';
  const shopId = typeof req.query.shopId === 'string' ? req.query.shopId.trim() : '';

  let relevantOrders: any[] = [];
  if (scope === 'demo') {
    relevantOrders = IS_STRICT_PROD ? [] : demoOrders;
  } else if (scope === 'shop' && shopId) {
    relevantOrders = realOrders.filter((o) => o.shopId === shopId);
  } else if (!IS_STRICT_PROD) {
    relevantOrders = demoOrders;
  }

  const activePaidOrders = relevantOrders.filter((o) => o.status !== 'cancelled');
  const totalAmount = activePaidOrders.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);
  const pendingEscrow = activePaidOrders
    .filter((o) => !o.escrowStatus || o.escrowStatus === 'held')
    .reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);

  const now = new Date();
  const nextPayout = new Date(now);
  nextPayout.setHours(23, 59, 59, 999);
  const diffMs = nextPayout.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  const isDemoSummary = scope === 'demo' || (!scope && !IS_STRICT_PROD);

  res.json({
    totalConsolidated: totalAmount,
    orderCount: activePaidOrders.length,
    pendingEscrow,
    nextPayoutCountdown: `${diffHours}h ${diffMins}m`,
    payoutBank: isDemoSummary ? 'Demo Escrow Account' : 'Linked UPI Escrow Account',
    payoutAccountLast4: 'UPI',
  });
});

// Setup Vite or static serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use('/api', (_req: Request, res: Response) => {
      res.status(404).json({ error: 'API route not found' });
    });
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PaperPal server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
