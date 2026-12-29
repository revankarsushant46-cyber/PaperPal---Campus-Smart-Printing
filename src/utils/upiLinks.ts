export type UpiAppId = 'gpay' | 'phonepe' | 'paytm' | 'generic';

export function isValidUpiId(upiId: string): boolean {
  return /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim());
}

export interface UpiPaymentParams {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
}

function buildQueryString({ upiId, payeeName, amount, note }: UpiPaymentParams): string {
  const safeAmount = Math.max(0.01, Number.isFinite(amount) ? amount : 0.01).toFixed(2);
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: payeeName.trim().slice(0, 60) || 'PaperPal Print Shop',
    am: safeAmount,
    cu: 'INR',
    tn: note.trim().slice(0, 80) || 'PaperPal Print Order',
  });
  return params.toString();
}

export function buildUpiDeepLink(app: UpiAppId, params: UpiPaymentParams): string {
  const qs = buildQueryString(params);
  switch (app) {
    case 'gpay':
      return `tez://upi/pay?${qs}`;
    case 'phonepe':
      return `phonepe://pay?${qs}`;
    case 'paytm':
      return `paytmmp://pay?${qs}`;
    case 'generic':
    default:
      return `upi://pay?${qs}`;
  }
}

export function buildUpiQrImageUrl(params: UpiPaymentParams): string {
  const canonical = buildUpiDeepLink('generic', params);
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(canonical)}`;
}
