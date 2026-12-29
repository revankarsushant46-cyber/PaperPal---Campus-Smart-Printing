import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Headphones,
  ShieldCheck,
  Mail,
  Copy,
  Check,
  Clock,
  Send,
  Loader2,
  Search,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Lock,
  Database,
  Trash2,
  FileText,
  Globe,
  Printer,
  UserCheck,
  Server,
  MessageSquare,
} from 'lucide-react';

export type SupportPrivacyTab = 'support' | 'privacy';

interface SupportPrivacyModalProps {
  isOpen: boolean;
  initialTab: SupportPrivacyTab;
  userName?: string;
  userEmail?: string;
  userRole?: 'student' | 'shop_owner' | 'guest';
  onClose: () => void;
}

const SUPPORT_EMAIL = 'paperpalzerowaitprints@gmail.com';
const SUPPORT_PHONE_LINK = 'https://wa.me/919876543210?text=Hello%20PaperPal%20Support%2C%20I%20need%20help%20with%20an%20order.';

const FAQ_ITEMS = [
  {
    id: 'faq-otp',
    category: 'Accounts & OTP',
    q: 'Why did my verification code go to spam, or can I use my mobile number?',
    a: 'Codes are sent from paperpalzerowaitprints@gmail.com (with Brevo SMTP as automatic backup if Gmail is delayed). Please check Spam/Promotions if you do not see it within 30 seconds. You only need to verify either your email OR your mobile number — not both.',
  },
  {
    id: 'faq-login',
    category: 'Accounts & OTP',
    q: 'Why does Log In say no account was found?',
    a: 'For security, the Log In tab strictly allows existing registered accounts. If you are new — or if you previously deleted your account — switch to Create Account (or Register New Shop for print owners) to sign up again.',
  },
  {
    id: 'faq-pricing',
    category: 'Billing & Pricing',
    q: 'How do exact decimal amounts, Bulk Xerox Mode, and corner staples work?',
    a: 'PaperPal never rounds prices up or down — exact paise totals are shown (for example ₹14.70) so banks/UPI handle exact settlement. Single-page documents automatically waive binding and corner-staple fees, while 2+ page jobs charge a fixed staple fee. In Bulk Mode, your direct print copies are billed at the shop base rate and additional xerox copies are billed at the discounted bulk rate.',
  },
  {
    id: 'faq-privacy',
    category: 'Privacy & Documents',
    q: 'How are resumes, IDs, and confidential documents protected?',
    a: 'Turn on Sensitive Document Privacy before checkout (+₹5.00 sleeve fee). Print jobs are routed with Blind QR printing, sealed in a tamper-evident opaque envelope, and released strictly upon entering your 4-digit collection OTP at the counter.',
  },
  {
    id: 'faq-delete',
    category: 'Privacy & Data',
    q: 'What happens when I permanently delete my account?',
    a: 'Open your Profile Drawer (or Shop OS header for shop owners) and choose Delete Account. After typing DELETE to confirm, your profile, saved presets, and any linked shop listing are permanently erased from Cloud Firestore and the backend account registry.',
  },
  {
    id: 'faq-refund',
    category: 'Orders & Refunds',
    q: 'A print had a smear, missing page, or shop delay — how do I get a refund?',
    a: 'Submit a support ticket on this page with your Order ID (e.g. PP-8492) and select Order / Print Quality or UPI / Refund & Billing. Our support desk at paperpalzerowaitprints@gmail.com responds within 2 hours during operating hours (8:00 AM – 11:30 PM IST).',
  },
];

const PRIVACY_SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview & Data Controller',
    icon: ShieldCheck,
    content: [
      'PaperPal ("we", "our", "us") provides a campus smart-printing platform connecting students and print-shop operators near RV College of Engineering (RVCE), Mysuru Road, Bengaluru and partner campuses.',
      `This Privacy Policy explains what information we collect, why we process it, how we protect uploaded documents and account credentials, and how you can exercise your data rights. For all privacy and grievance inquiries, contact our Data Protection & Support Desk at ${SUPPORT_EMAIL}.`,
    ],
  },
  {
    id: 'collection',
    title: '2. Information We Collect',
    icon: Database,
    content: [
      'Account & Identity Data: Your full name, email address or mobile number (only one is required for manual verification), optional campus roll number / hostel room, or Google profile details when you choose Google Sign-In.',
      'Print Job & Order Metadata: File name, page count, print specifications (B&W / color / photo / poster, paper size, binding, direct vs. bulk copies), selected print hub, calculated pricing, order status, and 4-digit release OTP.',
      'Location & Delivery Data (Optional): If you opt for hostel delivery or address lookup, the delivery address and optional map coordinates you supply are used strictly to calculate distance and fulfill delivery.',
      'Support Communications: Ticket name, reply-to email, category, optional order reference, and message submitted through the Customer Support portal.',
    ],
  },
  {
    id: 'usage',
    title: '3. How We Use Your Information',
    icon: UserCheck,
    content: [
      'To authenticate your account via Google Sign-In or one-time 6-digit verification codes (OTP), prevent unauthorized logins, and enforce strict separation between Student and Shop Owner accounts.',
      'To route print jobs to your chosen shop, calculate transparent exact-decimal pricing and bulk savings, track zero-wait rack pickups, and coordinate escrow-protected settlements.',
      'To investigate print defects, billing questions, security events, and support requests submitted to paperpalzerowaitprints@gmail.com.',
      'We never sell, rent, or trade your personal information to advertisers or third-party data brokers.',
    ],
  },
  {
    id: 'documents',
    title: '4. Document Privacy & Blind QR Printing',
    icon: Lock,
    content: [
      'Pre-flight document checks run primarily in your browser to inspect page count, rotation, and margins before printing. When you enable Sensitive Document Privacy, jobs are marked for tamper-evident sealed sleeve packaging and OTP-only handover.',
      'We strongly advise against uploading sensitive government IDs or confidential records to public shared devices. Delete your browser session with Log Out when using lab or library computers.',
    ],
  },
  {
    id: 'third-parties',
    title: '5. Infrastructure & Sub-Processors',
    icon: Server,
    content: [
      'Google Firebase (Authentication & Cloud Firestore): Stores verified Google account profiles, saved print presets, public shop catalog listings, orders, and reviews under owner-scoped Security Rules.',
      'Email OTP & Support Delivery: Verification codes and support tickets are transmitted via Gmail SMTP (paperpalzerowaitprints@gmail.com) as primary relay with Brevo SMTP as an automatic encrypted TLS fallback when Gmail times out or reaches daily quota.',
      'Google Maps: Used only when you choose to look up campus addresses or open walking/riding directions.',
    ],
  },
  {
    id: 'retention',
    title: '6. Data Retention & Permanent Deletion',
    icon: Trash2,
    content: [
      'Account data remains active while you use PaperPal. Non-Google OTP session tokens exist strictly in browser memory and are cleared immediately on refresh or logout. Expired OTP codes are purged automatically after 5 minutes.',
      'Right to Erasure: You may permanently delete your account at any time from the Profile Drawer (Students) or Shop OS Command Bar (Shop Owners). Typing DELETE permanently removes your Cloud Firestore profile, saved print preferences, and any linked shop listing, and clears your backend account record.',
      `For additional export, correction, or deletion requests (aligned with India’s Digital Personal Data Protection Act, 2023), email ${SUPPORT_EMAIL} from your registered address.`,
    ],
  },
  {
    id: 'security',
    title: '7. Security Safeguards',
    icon: Lock,
    content: [
      'Private credentials (SMTP passwords, API keys, and HMAC signing secrets) are stored strictly in encrypted server-side environment variables and never exposed to browsers or source repositories.',
      'OTP challenges are protected with HMAC-SHA256 hashing, timing-safe comparison, 5-minute expiration, 5-attempt lockout, and 30-second resend cooldowns. Never share your 6-digit OTP or 4-digit collection code with anyone other than the counter operator at pickup.',
      'Database access is governed by strict Cloud Firestore Security Rules ensuring users can only edit or delete their own account profile and saved presets.',
    ],
  },
  {
    id: 'storage',
    title: '8. Browser Storage & No Ad Tracking',
    icon: Globe,
    content: [
      'PaperPal does not use third-party advertising cookies or cross-site behavioral trackers.',
      'We use minimal browser localStorage solely for essential UX preferences (Light/Dark theme, cached print presets, and a one-time catalog sync marker). Custom authentication session tokens are never persisted in localStorage.',
    ],
  },
  {
    id: 'contact',
    title: '9. Policy Updates & Grievance Officer',
    icon: FileText,
    content: [
      'We may update this Privacy Policy periodically as new campus print features or regulatory requirements take effect. Material changes will be reflected by the "Last Updated" date shown at the top of this page.',
      `Grievance & Privacy Officer · PaperPal Technologies · Email: ${SUPPORT_EMAIL} · Support Hours: 8:00 AM – 11:30 PM IST (Response target: within 2 hours for urgent print issues, within 24–48 hours for formal privacy requests).`,
    ],
  },
];

export const SupportPrivacyModal: React.FC<SupportPrivacyModalProps> = ({
  isOpen,
  initialTab,
  userName = '',
  userEmail = '',
  userRole = 'guest',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SupportPrivacyTab>(initialTab);
  const [copied, setCopied] = useState(false);
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>('faq-otp');

  // Ticket Form state
  const [ticketName, setTicketName] = useState(userName);
  const [ticketEmail, setTicketEmail] = useState(userEmail);
  const [ticketCategory, setTicketCategory] = useState('Order / Print Quality');
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [ticketSuccess, setTicketSuccess] = useState<{ ticketId: string; message: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (userName && !ticketName) setTicketName(userName);
      if (userEmail && !ticketEmail) setTicketEmail(userEmail);
    }
  }, [isOpen, initialTab, userName, userEmail]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored silently
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError(null);
    setTicketSuccess(null);

    if (ticketName.trim().length < 2) {
      setTicketError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ticketEmail.trim())) {
      setTicketError('Please enter a valid email address so we can reply.');
      return;
    }
    if (ticketSubject.trim().length < 3) {
      setTicketError('Please enter a short subject.');
      return;
    }
    if (ticketMessage.trim().length < 10) {
      setTicketError('Please describe your issue in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/support/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: ticketName.trim(),
          email: ticketEmail.trim(),
          role: userRole,
          category: ticketCategory,
          orderId: ticketOrderId.trim() || undefined,
          subject: ticketSubject.trim(),
          message: ticketMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTicketError(data.error || `Could not send ticket. Please email ${SUPPORT_EMAIL} directly.`);
        return;
      }
      setTicketSuccess({ ticketId: data.ticketId, message: data.message });
      setTicketSubject('');
      setTicketMessage('');
      setTicketOrderId('');
    } catch {
      setTicketError(`Network error. Please email ${SUPPORT_EMAIL} directly.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Customer Support and Privacy Policy"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm cursor-pointer"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-5xl max-h-[92dvh] rounded-xl bg-white dark:bg-[#0b151c] border border-slate-200 dark:border-slate-700/80 shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
          >
            {/* Top IT Portal Bar */}
            <div className="shrink-0 bg-gradient-to-r from-[#062a33] via-[#0a3c46] to-[#0f766e] px-4 sm:px-7 py-3.5 sm:py-4 text-white flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  {activeTab === 'support' ? (
                    <Headphones className="w-5 h-5 text-cyan-200" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-cyan-200" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
                    {activeTab === 'support' ? 'Customer Support Desk' : 'Privacy Policy & Data Security'}
                  </h2>
                  <p className="text-xs text-cyan-100/85 truncate">
                    {activeTab === 'support'
                      ? `Official IT Helpdesk · ${SUPPORT_EMAIL}`
                      : 'Effective December 28, 2026 · PaperPal Technologies'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex items-center p-1 rounded-lg bg-black/25 border border-white/15 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveTab('support')}
                    className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer transition-colors ${
                      activeTab === 'support'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-cyan-100 hover:text-white'
                    }`}
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>Support</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('privacy')}
                    className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer transition-colors ${
                      activeTab === 'privacy'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-cyan-100 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Privacy Policy</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close support and privacy modal"
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7">
              {activeTab === 'support' ? (
                <div className="space-y-6">
                  {/* Direct Contact Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2 rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-teal-600/15 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                          <Mail className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                            Official Customer Support Email
                          </div>
                          <a
                            href={`mailto:${SUPPORT_EMAIL}`}
                            className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white hover:text-teal-700 dark:hover:text-teal-300 break-all"
                          >
                            {SUPPORT_EMAIL}
                          </a>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                            Typical response under 2 hours for active print orders &amp; login issues.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#0d1921] border border-teal-300/80 dark:border-teal-700 text-xs font-bold text-teal-800 dark:text-teal-200 hover:bg-teal-100/60 dark:hover:bg-teal-900/40 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy Email'}</span>
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101c24] p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                        <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Support Hours</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Daily · 8:00 AM – 11:30 PM IST
                      </p>
                      <a
                        href={SUPPORT_PHONE_LINK}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline pt-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat on WhatsApp →</span>
                      </a>
                    </div>
                  </div>

                  {/* Ticket Form + FAQ Split */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Real Email Support Ticket Form */}
                    <form
                      onSubmit={handleSubmitTicket}
                      className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f1a22] p-5 space-y-3.5"
                    >
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Raise a Support Ticket
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Delivered straight to {SUPPORT_EMAIL} with a trackable ticket ID.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                            Your Name
                          </label>
                          <input
                            type="text"
                            required
                            value={ticketName}
                            onChange={(e) => setTicketName(e.target.value)}
                            placeholder="Rohan Kulkarni"
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#091218] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                            Reply Email
                          </label>
                          <input
                            type="email"
                            required
                            value={ticketEmail}
                            onChange={(e) => setTicketEmail(e.target.value)}
                            placeholder="you@rvce.edu.in"
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#091218] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                            Category
                          </label>
                          <select
                            value={ticketCategory}
                            onChange={(e) => setTicketCategory(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#091218] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500"
                          >
                            <option>Order / Print Quality</option>
                            <option>UPI / Refund &amp; Billing</option>
                            <option>OTP / Login Issue</option>
                            <option>Privacy Envelope</option>
                            <option>Shop Owner Onboarding</option>
                            <option>Bug / Technical Issue</option>
                            <option>Data &amp; Privacy Request</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                            Order ID (Optional)
                          </label>
                          <input
                            type="text"
                            value={ticketOrderId}
                            onChange={(e) => setTicketOrderId(e.target.value)}
                            placeholder="e.g. PP-8492"
                            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#091218] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                          Subject
                        </label>
                        <input
                          type="text"
                          required
                          value={ticketSubject}
                          onChange={(e) => setTicketSubject(e.target.value)}
                          placeholder="Brief summary of the issue"
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#091218] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                          Description
                        </label>
                        <textarea
                          rows={4}
                          required
                          value={ticketMessage}
                          onChange={(e) => setTicketMessage(e.target.value)}
                          placeholder="Share shop name, what happened, and any details that help us resolve it fast..."
                          className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#091218] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500 resize-none"
                        />
                      </div>

                      {ticketError && (
                        <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{ticketError}</span>
                        </div>
                      )}

                      {ticketSuccess && (
                        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold">Ticket {ticketSuccess.ticketId} submitted</div>
                            <p className="mt-0.5">{ticketSuccess.message}</p>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        {submitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        <span>{submitting ? 'Sending Ticket…' : 'Send Support Ticket'}</span>
                      </button>
                    </form>

                    {/* Right: Searchable Knowledge Base / FAQ */}
                    <div className="lg:col-span-6 space-y-3.5">
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          Quick Help &amp; FAQs
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Instant answers to common OTP, pricing, privacy, and order questions.
                        </p>
                      </div>

                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={faqQuery}
                          onChange={(e) => setFaqQuery(e.target.value)}
                          placeholder="Search FAQs (OTP, refund, staple, delete)..."
                          className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-[#091218] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500"
                        />
                      </div>

                      <div className="space-y-2">
                        {filteredFaqs.length === 0 ? (
                          <div className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 text-center">
                            No matching FAQ found — submit a ticket on the left and we&apos;ll help directly.
                          </div>
                        ) : (
                          filteredFaqs.map((item) => {
                            const isOpenFaq = openFaqId === item.id;
                            return (
                              <div
                                key={item.id}
                                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1a22] overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={() => setOpenFaqId(isOpenFaq ? '' : item.id)}
                                  className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                >
                                  <div className="min-w-0">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 block">
                                      {item.category}
                                    </span>
                                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                      {item.q}
                                    </span>
                                  </div>
                                  <ChevronDown
                                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                                      isOpenFaq ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>
                                {isOpenFaq && (
                                  <div className="px-3.5 pb-3.5 pt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                                    {item.a}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Tab 2: Enterprise-Grade Privacy Policy */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Sticky TOC */}
                  <aside className="lg:col-span-4 lg:sticky lg:top-0 self-start space-y-3">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f1a22] p-4 space-y-2.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Policy Contents
                      </div>
                      <nav className="space-y-1">
                        {PRIVACY_SECTIONS.map((sec) => (
                          <a
                            key={sec.id}
                            href={`#privacy-${sec.id}`}
                            className="block px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                          >
                            {sec.title}
                          </a>
                        ))}
                      </nav>
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="w-full py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#091218] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print / Save PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('support')}
                          className="w-full py-2 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          Contact Privacy Desk
                        </button>
                      </div>
                    </div>
                  </aside>

                  {/* Policy Body */}
                  <div className="lg:col-span-8 space-y-5">
                    <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/35 p-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      <strong>Privacy at a glance:</strong> We collect only what is needed to verify your account, route print jobs accurately, and protect sensitive documents. We <strong>never sell your data</strong>, we do not run third-party ad trackers, and you can permanently erase your account anytime.
                    </div>

                    {PRIVACY_SECTIONS.map((sec) => {
                      const Icon = sec.icon;
                      return (
                        <section
                          key={sec.id}
                          id={`privacy-${sec.id}`}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f1a22] p-5 space-y-2.5 scroll-mt-4"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                              {sec.title}
                            </h3>
                          </div>
                          <div className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-0.5">
                            {sec.content.map((para, idx) => (
                              <p key={idx}>{para}</p>
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
