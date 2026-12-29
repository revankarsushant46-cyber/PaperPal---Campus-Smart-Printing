import nodemailer from 'nodemailer';

export type EmailProviderName = 'encharge' | 'resend' | 'gmail_smtp' | 'none';

export interface EmailSendResult {
  sent: boolean;
  provider: EmailProviderName;
  error?: string;
}

const DEFAULT_FROM_EMAIL = 'paperpalzerowaitprints@gmail.com';
const DEFAULT_FROM_NAME = 'PaperPal Campus Printing';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getActiveEmailProvider(): EmailProviderName {
  if (process.env.ENCHARGE_API_KEY?.trim()) return 'encharge';
  if (process.env.OTP_EMAIL_API_KEY?.trim()) return 'resend';
  if (process.env.GMAIL_APP_PASSWORD?.trim()) return 'gmail_smtp';
  return 'none';
}

export function getConfiguredFromEmail(): string {
  return (
    process.env.OTP_FROM_EMAIL?.trim() ||
    process.env.GMAIL_USER?.trim() ||
    DEFAULT_FROM_EMAIL
  );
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

export async function sendVerificationEmail(params: {
  to: string;
  code: string;
  role: 'student' | 'shop_owner';
}): Promise<EmailSendResult> {
  const provider = getActiveEmailProvider();
  const fromEmail = getConfiguredFromEmail();
  const roleLabel = params.role === 'shop_owner' ? 'Shop Owner OS' : 'Student Portal';
  const subject = `${params.code} is your PaperPal verification code`;
  const text = `Your PaperPal (${roleLabel}) verification code is: ${params.code}\n\nThis code expires in 5 minutes. If you did not request it, ignore this email.`;
  const html = buildOtpHtml(params.code, roleLabel);

  if (provider === 'encharge') {
    const apiKey = process.env.ENCHARGE_API_KEY!.trim();
    try {
      const response = await fetch('https://api.encharge.io/v1/emails/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Encharge-Token': apiKey,
        },
        body: JSON.stringify({
          to: params.to,
          from: fromEmail,
          fromName: DEFAULT_FROM_NAME,
          subject,
          html,
          text,
          tags: ['paperpal-otp', params.role],
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        return {
          sent: false,
          provider: 'encharge',
          error: `Encharge API returned HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`,
        };
      }
      return { sent: true, provider: 'encharge' };
    } catch (err) {
      return {
        sent: false,
        provider: 'encharge',
        error: err instanceof Error ? err.message : 'Encharge request failed',
      };
    }
  }

  if (provider === 'resend') {
    const apiKey = process.env.OTP_EMAIL_API_KEY!.trim();
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from: `${DEFAULT_FROM_NAME} <${fromEmail}>`,
          to: [params.to],
          subject,
          html,
          text,
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        return {
          sent: false,
          provider: 'resend',
          error: `Resend API returned HTTP ${response.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`,
        };
      }
      return { sent: true, provider: 'resend' };
    } catch (err) {
      return {
        sent: false,
        provider: 'resend',
        error: err instanceof Error ? err.message : 'Resend request failed',
      };
    }
  }

  if (provider === 'gmail_smtp') {
    const gmailUser = process.env.GMAIL_USER?.trim() || DEFAULT_FROM_EMAIL;
    const gmailPass = process.env.GMAIL_APP_PASSWORD!.trim().replace(/\s+/g, '');
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });
      await transporter.sendMail({
        from: `"${DEFAULT_FROM_NAME}" <${gmailUser}>`,
        to: params.to,
        subject,
        text,
        html,
      });
      return { sent: true, provider: 'gmail_smtp' };
    } catch (err) {
      return {
        sent: false,
        provider: 'gmail_smtp',
        error: err instanceof Error ? err.message : 'Gmail SMTP send failed',
      };
    }
  }

  return { sent: false, provider: 'none' };
}
