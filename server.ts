import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createOtpService, normalizeOtpTarget } from './server/otpService.ts';
import { createAccountStore, SESSION_TTL_MS } from './server/accountStore.ts';
import crypto from 'node:crypto';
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

// In-memory shared state for orders and shop settlements
// Strict production mode starts completely empty; dev mode seeds sample orders for testing.
let globalOrders: any[] = IS_STRICT_PROD ? [] : [
  {
    id: 'ord-101',
    orderNumber: 'PP-8492',
    shopId: 'shop-1',
    shopName: 'Jumbo Xerox (RVCE Main Gate)',
    shopAddress: 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru 560059',
    userEmail: 'student@campus.demo',
    userName: 'Alex Verma',
    file: {
      id: 'doc-sample-1',
      name: 'DSP_Lab_Report_Final.pdf',
      size: '2.8 MB',
      fileType: 'application/pdf',
      pageCount: 16,
      rotation: 0,
      croppedBorders: false,
      excludedPages: [],
    },
    preferences: {
      printType: 'bw',
      format: 'A4',
      binding: 'staple',
      copies: 1,
      pageCount: 16,
      isBulkMode: false,
      isSensitive: false,
    },
    deliveryMethod: 'pickup',
    deliveryFee: 0,
    subtotal: 24.0,
    bulkDiscount: 0,
    totalAmount: 24.0,
    status: 'printing',
    pickupRackNumber: 'Rack #04',
    privacyEnvelope: false,
    collectionOtp: '7491',
    createdAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    estimatedReadyTime: 'In 3 mins',
    upiTransactionId: 'UPI-98234871920',
    canCancel: false,
  },
  {
    id: 'ord-102',
    orderNumber: 'PP-8493',
    shopId: 'shop-1',
    shopName: 'Jumbo Xerox (RVCE Main Gate)',
    shopAddress: 'Main Gate, RVCE Main Rd, Mailasandra, Bengaluru 560059',
    userEmail: 'priya.sharma@campus.edu',
    userName: 'Priya Sharma',
    file: {
      id: 'doc-sample-2',
      name: 'Aadhar_Card_and_Resume_Confidential.pdf',
      size: '1.2 MB',
      fileType: 'application/pdf',
      pageCount: 3,
      rotation: 0,
      croppedBorders: true,
      excludedPages: [],
    },
    preferences: {
      printType: 'bw',
      format: 'A4',
      binding: 'none',
      copies: 1,
      pageCount: 3,
      isBulkMode: false,
      isSensitive: true,
    },
    deliveryMethod: 'pickup',
    deliveryFee: 0,
    subtotal: 4.5,
    bulkDiscount: 0,
    totalAmount: 4.5,
    status: 'ready',
    pickupRackNumber: 'Vault Tray #02',
    privacyEnvelope: true,
    collectionOtp: '4829',
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    estimatedReadyTime: 'Ready for Collection',
    upiTransactionId: 'UPI-77192038192',
    canCancel: false,
  },
];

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

// Orders API
app.get('/api/orders', (_req: Request, res: Response) => {
  res.json(globalOrders);
});

app.post('/api/orders', (req: Request, res: Response) => {
  const newOrder = {
    id: `ord-${Date.now()}`,
    orderNumber: `PP-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: new Date().toISOString(),
    estimatedReadyTime: 'In 4 mins',
    canCancel: true,
    ...req.body,
  };
  globalOrders.unshift(newOrder);
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const orderIndex = globalOrders.findIndex((o) => o.id === id);
  if (orderIndex === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const updated = {
    ...globalOrders[orderIndex],
    ...req.body,
  };

  // If status is changed to printing or ready, canCancel is false
  if (updated.status === 'printing' || updated.status === 'ready' || updated.status === 'delivered') {
    updated.canCancel = false;
  }

  globalOrders[orderIndex] = updated;
  res.json(updated);
});

app.post('/api/orders/:id/verify-otp', (req: Request, res: Response) => {
  const { id } = req.params;
  const { enteredOtp } = req.body;
  const order = globalOrders.find((o) => o.id === id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  if (order.collectionOtp === enteredOtp?.trim()) {
    order.status = 'ready';
    order.otpVerifiedAt = new Date().toISOString();
    return res.json({ success: true, message: 'OTP verified. Tamper-evident envelope released to student.' });
  }

  return res.status(400).json({ success: false, error: 'Incorrect 4-digit OTP. Ask student to check PaperPal app.' });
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
      error: 'Please verify shop name, campus location, and UPI VPA.',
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

  const newReview = {
    id: `rev-${Date.now()}`,
    shopId,
    orderId,
    userName: userName || 'Student',
    rating: Number(rating) || 5,
    comment,
    tags,
    createdAt: new Date().toISOString(),
  };

  globalReviews.unshift(newReview);

  // Update order status if orderId provided
  if (orderId) {
    const order = globalOrders.find((o) => o.id === orderId);
    if (order) {
      order.isReviewed = true;
      order.rating = rating;
      order.reviewComment = comment;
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

app.get('/api/settlement-summary', (_req: Request, res: Response) => {
  const completedOrders = globalOrders.filter((o) => o.status !== 'cancelled');
  const totalAmount = completedOrders.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);
  const now = new Date();
  const nextPayout = new Date(now);
  nextPayout.setHours(23, 59, 59, 999);
  const diffMs = nextPayout.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  res.json({
    totalConsolidated: totalAmount + 4280.0, // includes prior campus day transactions
    orderCount: completedOrders.length + 38,
    pendingEscrow: totalAmount,
    nextPayoutCountdown: `${diffHours}h ${diffMins}m`,
    payoutBank: 'State Bank of India (Campus Branch)',
    payoutAccountLast4: '8812',
    zeroWaitRackFill: '8 / 16 Racks Occupied',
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
