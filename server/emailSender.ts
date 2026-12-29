import nodemailer from 'nodemailer';

export type EmailProviderName = 'encharge' | 'resend' | 'gmail_smtp' | 'brevo_smtp' | 'none';

export interface EmailSendResult {
  sent: boolean;
  provider: EmailProviderName;
  fallbackUsed?: boolean;
  attemptedProviders?: EmailProviderName[];
  error?: string;
}

export interface EmailPayload {
  to: string;
  from: string;
  fromName: string;
  subject: string;
  text: string;
  html: string;
  role: 'student' | 'shop_owner';
}

const DEFAULT_FROM_EMAIL = 'paperpalzerowaitprints@gmail.com';
const DEFAULT_FROM_NAME = 'PaperPal Campus Printing';
const DEFAULT_BREVO_HOST = 'smtp-relay.brevo.com';
const DEFAULT_BREVO_PORT = 587;

// Fail fast on Gmail/Brevo hangs so automatic fallback triggers cleanly instead of stalling requests
const SMTP_TIMEOUT_OPTIONS = {
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 10000,
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getConfiguredEmailProviders(
  env: NodeJS.ProcessEnv = process.env
): EmailProviderName[] {
  const list: EmailProviderName[] = [];
  if (env.ENCHARGE_API_KEY?.trim()) list.push('encharge');
  if (env.OTP_EMAIL_API_KEY?.trim()) list.push('resend');
  if (env.GMAIL_APP_PASSWORD?.trim()) list.push('gmail_smtp');
  if (env.BREVO_SMTP_USER?.trim() && env.BREVO_SMTP_KEY?.trim()) list.push('brevo_smtp');
  return list;
}

export function getActiveEmailProvider(
  env: NodeJS.ProcessEnv = process.env
): EmailProviderName {
  return getConfiguredEmailProviders(env)[0] || 'none';
}

export function getFallbackEmailProvider(
  env: NodeJS.ProcessEnv = process.env
): EmailProviderName | null {
  const configured = getConfiguredEmailProviders(env);
  return configured.length > 1 ? configured[1] : null;
}

const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function getConfiguredFromEmail(env: NodeJS.ProcessEnv = process.env): string {
  const candidates = [
    env.OTP_FROM_EMAIL?.trim(),
    env.GMAIL_USER?.trim(),
    env.BREVO_FROM_EMAIL?.trim(),
  ];
  for (const candidate of candidates) {
    if (candidate && EMAIL_FORMAT_RE.test(candidate)) {
      return candidate;
    }
  }
  return DEFAULT_FROM_EMAIL;
}

function buildOtpHtml(code: string, roleLabel: string): string {
  const safeCode = escapeHtml(code);
  const safeRole = escapeHtml(roleLabel);
  return `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 28px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">
    <div style="font-size: 20px; font-weight: 800; color: #0f172a; margin-bottom: 6px;">
      Paper<span style="color: #0d9488;">Pal</span>
    </div>
    <p style="font-size: 13px; color: #475569; margin: 0 0 20px;">
      ${safeRole} verification code
    </p>
    <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 20px; text-align: center; margin-bottom: 20px;">
      <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #64748b; margin-bottom: 8px;">
        One-Time Verification Code
      </div>
      <div style="font-size: 32px; font-weight: 800; letter-spacing: 0.24em; color: #0f766e; font-family: monospace;">
        ${safeCode}
      </div>
    </div>
    <p style="font-size: 12px; color: #64748b; margin: 0; line-height: 1.6;">
      This code expires in <strong>5 minutes</strong>. If you did not request this code, you can safely ignore this email.
    </p>
  </div>
  `.trim();
}

export type ProviderDispatchFn = (
  provider: Exclude<EmailProviderName, 'none'>,
  payload: EmailPayload
) => Promise<{ sent: boolean; error?: string }>;

const defaultDispatchProvider: ProviderDispatchFn = async (provider, payload) => {
  if (provider === 'encharge') {
    const apiKey = process.env.ENCHARGE_API_KEY?.trim();
    if (!apiKey) return { sent: false, error: 'Encharge API key not configured' };
    try {
      const response = await fetch('https://api.encharge.io/v1/emails/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Encharge-Token': apiKey,
        },
        body: JSON.stringify({
          to: payload.to,
          from: payload.from,
          fromName: payload.fromName,
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
          tags: ['paperpal-otp', payload.role],
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        return {
          sent: false,
          error: `Encharge API returned HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`,
        };
      }
      return { sent: true };
    } catch (err) {
      return { sent: false, error: err instanceof Error ? err.message : 'Encharge request failed' };
    }
  }

  if (provider === 'resend') {
    const apiKey = process.env.OTP_EMAIL_API_KEY?.trim();
    if (!apiKey) return { sent: false, error: 'Resend API key not configured' };
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from: `${payload.fromName} <${payload.from}>`,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        return {
          sent: false,
          error: `Resend API returned HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`,
        };
      }
      return { sent: true };
    } catch (err) {
      return { sent: false, error: err instanceof Error ? err.message : 'Resend request failed' };
    }
  }

  if (provider === 'gmail_smtp') {
    const gmailUser = process.env.GMAIL_USER?.trim() || DEFAULT_FROM_EMAIL;
    const gmailPass = process.env.GMAIL_APP_PASSWORD?.trim().replace(/\s+/g, '');
    if (!gmailPass) return { sent: false, error: 'Gmail App Password not configured' };
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        ...SMTP_TIMEOUT_OPTIONS,
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });
      await transporter.sendMail({
        from: `"${payload.fromName}" <${gmailUser}>`,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
      return { sent: true };
    } catch (err) {
      return {
        sent: false,
        error: err instanceof Error ? err.message : 'Gmail SMTP send failed',
      };
    }
  }

  if (provider === 'brevo_smtp') {
    const brevoUser = process.env.BREVO_SMTP_USER?.trim();
    const brevoKey = process.env.BREVO_SMTP_KEY?.trim();
    if (!brevoUser || !brevoKey) {
      return { sent: false, error: 'Brevo SMTP credentials not configured' };
    }
    const host = process.env.BREVO_SMTP_HOST?.trim() || DEFAULT_BREVO_HOST;
    const parsedPort = parseInt(process.env.BREVO_SMTP_PORT || '', 10);
    const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_BREVO_PORT;
    const rawBrevoFrom = process.env.BREVO_FROM_EMAIL?.trim();
    const fromEmail =
      rawBrevoFrom && EMAIL_FORMAT_RE.test(rawBrevoFrom) ? rawBrevoFrom : payload.from;
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        ...SMTP_TIMEOUT_OPTIONS,
        auth: {
          user: brevoUser,
          pass: brevoKey,
        },
      });
      await transporter.sendMail({
        from: `"${payload.fromName}" <${fromEmail}>`,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
      return { sent: true };
    } catch (err) {
      return {
        sent: false,
        error: err instanceof Error ? err.message : 'Brevo SMTP send failed',
      };
    }
  }

  return { sent: false, error: 'Unsupported email provider' };
};

export async function sendVerificationEmailWithProviders(params: {
  to: string;
  code: string;
  role: 'student' | 'shop_owner';
  providers: EmailProviderName[];
  fromEmail: string;
  dispatch?: ProviderDispatchFn;
}): Promise<EmailSendResult> {
  const usableProviders = params.providers.filter(
    (p): p is Exclude<EmailProviderName, 'none'> => p !== 'none'
  );
  if (usableProviders.length === 0) {
    return { sent: false, provider: 'none', attemptedProviders: [] };
  }

  const dispatch = params.dispatch ?? defaultDispatchProvider;
  const roleLabel = params.role === 'shop_owner' ? 'Shop Owner OS' : 'Student Portal';
  const payload: EmailPayload = {
    to: params.to,
    from: params.fromEmail,
    fromName: DEFAULT_FROM_NAME,
    subject: `${params.code} is your PaperPal verification code`,
    text: `Your PaperPal (${roleLabel}) verification code is: ${params.code}\n\nThis code expires in 5 minutes. If you did not request it, ignore this email.`,
    html: buildOtpHtml(params.code, roleLabel),
    role: params.role,
  };

  const attemptedProviders: EmailProviderName[] = [];
  const errors: string[] = [];

  for (let i = 0; i < usableProviders.length; i += 1) {
    const provider = usableProviders[i];
    attemptedProviders.push(provider);
    const result = await dispatch(provider, payload);
    if (result.sent) {
      return {
        sent: true,
        provider,
        fallbackUsed: i > 0,
        attemptedProviders,
      };
    }
    errors.push(`${provider}: ${result.error || 'send failed'}`);
  }

  return {
    sent: false,
    provider: usableProviders[usableProviders.length - 1],
    fallbackUsed: usableProviders.length > 1,
    attemptedProviders,
    error: errors.join(' | '),
  };
}

export async function sendVerificationEmail(params: {
  to: string;
  code: string;
  role: 'student' | 'shop_owner';
}): Promise<EmailSendResult> {
  return sendVerificationEmailWithProviders({
    ...params,
    providers: getConfiguredEmailProviders(),
    fromEmail: getConfiguredFromEmail(),
  });
}

export async function sendSupportTicketEmail(params: {
  ticketId: string;
  name: string;
  email: string;
  role: 'student' | 'shop_owner' | 'guest';
  category: string;
  orderId?: string;
  subject: string;
  message: string;
}): Promise<EmailSendResult> {
  const providers = getConfiguredEmailProviders().filter(
    (p): p is Exclude<EmailProviderName, 'none'> => p !== 'none'
  );
  if (providers.length === 0) {
    return { sent: false, provider: 'none', attemptedProviders: [] };
  }

  const fromEmail = getConfiguredFromEmail();
  const safeTicket = escapeHtml(params.ticketId);
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safeRole = escapeHtml(params.role);
  const safeCategory = escapeHtml(params.category);
  const safeOrderId = params.orderId ? escapeHtml(params.orderId) : 'Not provided';
  const safeSubject = escapeHtml(params.subject);
  const safeMessage = escapeHtml(params.message).replace(/\n/g, '<br/>');

  const emailSubject = `[PaperPal Support ${params.ticketId}] ${params.category}: ${params.subject}`;
  const text = [
    `PaperPal Support Ticket ${params.ticketId}`,
    `Name: ${params.name}`,
    `Email: ${params.email}`,
    `Role: ${params.role}`,
    `Category: ${params.category}`,
    `Order ID: ${params.orderId || 'Not provided'}`,
    `Subject: ${params.subject}`,
    '',
    params.message,
  ].join('\n');

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px;">
    <div style="font-size: 18px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">
      Paper<span style="color: #0d9488;">Pal</span> IT Support Desk
    </div>
    <div style="font-size: 12px; color: #64748b; margin-bottom: 18px;">
      Ticket <strong>${safeTicket}</strong> · ${safeCategory}
    </div>
    <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 16px;">
      <tr><td style="padding: 8px 12px; color: #64748b; width: 120px;">From</td><td style="padding: 8px 12px; color: #0f172a; font-weight: 600;">${safeName} (${safeEmail})</td></tr>
      <tr><td style="padding: 8px 12px; color: #64748b; border-top: 1px solid #f1f5f9;">Account Role</td><td style="padding: 8px 12px; color: #0f172a; border-top: 1px solid #f1f5f9;">${safeRole}</td></tr>
      <tr><td style="padding: 8px 12px; color: #64748b; border-top: 1px solid #f1f5f9;">Order ID</td><td style="padding: 8px 12px; color: #0f172a; border-top: 1px solid #f1f5f9;">${safeOrderId}</td></tr>
      <tr><td style="padding: 8px 12px; color: #64748b; border-top: 1px solid #f1f5f9;">Subject</td><td style="padding: 8px 12px; color: #0f172a; font-weight: 600; border-top: 1px solid #f1f5f9;">${safeSubject}</td></tr>
    </table>
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; font-size: 13px; color: #1e293b; line-height: 1.65;">
      ${safeMessage}
    </div>
  </div>
  `.trim();

  const payload: EmailPayload = {
    to: DEFAULT_FROM_EMAIL,
    from: fromEmail,
    fromName: DEFAULT_FROM_NAME,
    subject: emailSubject,
    text,
    html,
    role: params.role === 'shop_owner' ? 'shop_owner' : 'student',
  };

  const attemptedProviders: EmailProviderName[] = [];
  const errors: string[] = [];

  for (let i = 0; i < providers.length; i += 1) {
    const provider = providers[i];
    attemptedProviders.push(provider);
    const result = await defaultDispatchProvider(provider, payload);
    if (result.sent) {
      return {
        sent: true,
        provider,
        fallbackUsed: i > 0,
        attemptedProviders,
      };
    }
    errors.push(`${provider}: ${result.error || 'send failed'}`);
  }

  return {
    sent: false,
    provider: providers[providers.length - 1],
    fallbackUsed: providers.length > 1,
    attemptedProviders,
    error: errors.join(' | '),
  };
}

