import React, { useState, useEffect } from 'react';
import { CheckCircle2, Loader2, ShieldCheck, Send, AlertCircle } from 'lucide-react';

interface OtpVerifyFieldProps {
  channel: 'email' | 'phone';
  role: 'student' | 'shop_owner';
  target: string;
  verified: boolean;
  onVerified: (token: string, normalizedTarget: string) => void;
  disabled?: boolean;
}

export const OtpVerifyField: React.FC<OtpVerifyFieldProps> = ({
  channel,
  role,
  target,
  verified,
  onVerified,
  disabled = false,
}) => {
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState('');
  const [loadingSend, setLoadingSend] = useState(false);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [devPreviewCode, setDevPreviewCode] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  // Reset inline OTP UI if user changes target after sending
  useEffect(() => {
    if (!verified) {
      setError(null);
      setHint(null);
      setDevPreviewCode(null);
      setOtpSent(false);
      setCode('');
    }
  }, [target, verified]);

  const isTargetReady =
    channel === 'email'
      ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(target.trim())
      : target.replace(/[^0-9]/g, '').length >= 10;

  const handleSendOtp = async () => {
    setError(null);
    setHint(null);
    setDevPreviewCode(null);
    if (!isTargetReady) {
      setError(
        channel === 'email'
          ? 'Enter a valid email address first.'
          : 'Enter a valid 10-digit phone number first.'
      );
      return;
    }

    setLoadingSend(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, target: target.trim(), role }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || 'Could not send OTP. Please try again.');
        return;
      }
      setOtpSent(true);
      setCooldown(30);
      if (data.deliveryMode === 'dev_preview' && data.previewCode) {
        setDevPreviewCode(data.previewCode);
        setHint(`Preview OTP: ${data.previewCode}`);
      } else {
        setHint(data.message || `6-digit code sent to your ${channel}.`);
      }
    } catch {
      setError('Network error while sending OTP.');
    } finally {
      setLoadingSend(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    const cleaned = code.replace(/[^0-9]/g, '');
    if (cleaned.length !== 6) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    setLoadingVerify(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, target: target.trim(), role, code: cleaned }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || 'Incorrect verification code.');
        return;
      }
      setOtpSent(false);
      setHint(null);
      setDevPreviewCode(null);
      onVerified(data.verificationToken || '', data.verifiedTarget || target.trim());
    } catch {
      setError('Network error while verifying OTP.');
    } finally {
      setLoadingVerify(false);
    }
  };

  if (verified) {
    return (
      <div className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{channel === 'email' ? 'Email verified' : 'Phone verified'}</span>
      </div>
    );
  }

  return (
    <div className="mt-1.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={disabled || loadingSend || cooldown > 0 || !isTargetReady}
          onClick={handleSendOtp}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-cyan-300 hover:underline disabled:opacity-45 disabled:no-underline cursor-pointer"
        >
          {loadingSend ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Send className="w-3 h-3" />
          )}
          <span>
            {cooldown > 0
              ? `Resend OTP in ${cooldown}s`
              : otpSent
              ? `Resend ${channel} OTP`
              : `Verify ${channel} with OTP`}
          </span>
        </button>

        {devPreviewCode && (
          <button
            type="button"
            onClick={() => setCode(devPreviewCode)}
            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-300/70 dark:border-cyan-700/70 text-cyan-800 dark:text-cyan-200 cursor-pointer"
            title="Fill preview OTP"
          >
            Test code: {devPreviewCode}
          </button>
        )}
      </div>

      {otpSent && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6));
              setError(null);
            }}
            placeholder="6-digit OTP"
            aria-label={`Enter 6-digit ${channel} OTP`}
            className="w-32 px-3 py-1.5 rounded-md bg-white dark:bg-[#091218] border border-cyan-400/70 dark:border-cyan-600/70 text-xs font-mono font-bold tracking-widest text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-cyan-500/25 tabular-nums"
          />
          <button
            type="button"
            disabled={loadingVerify || code.length !== 6}
            onClick={handleVerifyOtp}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-slate-950 text-xs font-bold disabled:opacity-45 cursor-pointer transition-colors"
          >
            {loadingVerify ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            <span>Confirm</span>
          </button>
        </div>
      )}

      {hint && !devPreviewCode && (
        <p className="text-[11px] text-teal-700 dark:text-teal-300">{hint}</p>
      )}
      {error && (
        <p className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};
