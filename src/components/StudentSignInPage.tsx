import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GraduationCap,
  User,
  Mail,
  Phone,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
  LogIn,
  UserPlus,
} from 'lucide-react';
import type { UserProfile, PlaceSelection, GeoCoords } from '../types';
import { OtpVerifyField } from './OtpVerifyField';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import { AuthTopBar } from './AuthTopBar';
import origamiStudentPortal from '../assets/images/origami_student_portal_1798382008014.jpg';
import origamiPrintShop from '../assets/images/origami_print_shop_1798286093124.jpg';

interface StudentSignInPageProps {
  initialProfile?: Partial<UserProfile>;
  isDarkMode?: boolean;
  showDemoOption?: boolean;
  onTryDemo?: () => void;
  onGoogleSignIn: (mode: 'login' | 'signup') => Promise<UserProfile | null>;
  onComplete: (profile: UserProfile, sessionToken?: string) => void;
  onBackToLanding: () => void;
  onSwitchToShopOS: () => void;
  onOpenSupport?: () => void;
  onOpenPrivacy?: () => void;
}

type StudentPhase = 1 | 2;
type AuthMode = 'login' | 'signup';

export const StudentSignInPage: React.FC<StudentSignInPageProps> = ({
  initialProfile,
  isDarkMode = false,
  showDemoOption = false,
  onTryDemo,
  onGoogleSignIn,
  onComplete,
  onBackToLanding,
  onSwitchToShopOS,
  onOpenSupport,
  onOpenPrivacy,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [phase, setPhase] = useState<StudentPhase>(1);
  const [direction, setDirection] = useState<1 | -1>(1);

  // Phase 1: Account & OTP Verification (either email OR phone is enough!)
  const [name, setName] = useState(
    initialProfile?.name && initialProfile.name !== 'Alex Verma' ? initialProfile.name : ''
  );
  const [email, setEmail] = useState(
    initialProfile?.email && initialProfile.email !== 'alex.verma@campus.edu'
      ? initialProfile.email
      : ''
  );
  const [phone, setPhone] = useState(
    initialProfile?.phone && initialProfile.phone !== '+91 98765 43210'
      ? initialProfile.phone
      : '+91 '
  );
  const [emailVerified, setEmailVerified] = useState(Boolean(initialProfile?.emailVerified));
  const [phoneVerified, setPhoneVerified] = useState(Boolean(initialProfile?.phoneVerified));
  const [emailToken, setEmailToken] = useState('');
  const [phoneToken, setPhoneToken] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailProviderStatus, setEmailProviderStatus] = useState<{
    hasLiveEmail: boolean;
    fromEmail?: string;
    emailProvider?: string;
  } | null>(null);

  // Phase 2: Delivery Location (Create Account only)
  const [deliveryAddress, setDeliveryAddress] = useState(initialProfile?.deliveryAddress || '');
  const [deliveryCoords, setDeliveryCoords] = useState<GeoCoords | undefined>(
    initialProfile?.deliveryCoords
  );
  const [deliveryPlaceId, setDeliveryPlaceId] = useState<string | undefined>(
    initialProfile?.deliveryPlaceId
  );

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setEmailProviderStatus(data);
      })
      .catch(() => {});
  }, []);

  const hasVerifiedOne = emailVerified || phoneVerified;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const phoneDigits = phone.replace(/[^0-9]/g, '');
  const phoneValid = phoneDigits.length >= 10;

  const goToPhase = (next: StudentPhase) => {
    setDirection(next > phase ? 1 : -1);
    setError(null);
    setPhase(next);
  };

  const handleModeSwitch = (nextMode: AuthMode) => {
    setAuthMode(nextMode);
    setPhase(1);
    setError(null);
  };

  const handleLoginSubmit = async () => {
    setError(null);
    if (!emailValid && !phoneValid) {
      setError('Enter your registered email address or 10-digit mobile number.');
      return;
    }
    if (!hasVerifiedOne) {
      setError('Verify either your email address or mobile number to log in.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'student',
          email: emailValid ? email.trim().toLowerCase() : undefined,
          phone: phoneValid ? phone.trim() : undefined,
          emailToken: emailVerified ? emailToken : undefined,
          phoneToken: phoneVerified ? phoneToken : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.account) {
        setError(data.message || 'No student account found. Switch to Create Account to sign up.');
        return;
      }

      const acct = data.account;
      onComplete(
        {
          name: acct.name,
          email: acct.email || '',
          phone: acct.phone || '',
          rollNumber: '',
          hostelRoom: acct.deliveryAddress || '',
          deliveryAddress: acct.deliveryAddress,
          emailVerified: Boolean(acct.emailVerified),
          phoneVerified: Boolean(acct.phoneVerified),
          onboardingComplete: true,
          hasRegisteredShop: false,
        },
        data.sessionToken
      );
    } catch {
      setError('Network error while logging in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhase1Next = () => {
    setError(null);
    if (authMode === 'login') {
      void handleLoginSubmit();
      return;
    }
    if (name.trim().length < 2) {
      setError('Enter your full name to continue.');
      return;
    }
    if (!emailValid && !phoneValid) {
      setError('Enter either a valid email address or a 10-digit mobile number.');
      return;
    }
    if (!hasVerifiedOne) {
      setError('Verify at least one contact method (email OR mobile number) to continue.');
      return;
    }
    goToPhase(2);
  };

  const handleGoogleClick = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const profile = await onGoogleSignIn(authMode);
      if (profile) {
        if (profile.name) setName(profile.name);
        if (profile.email) {
          setEmail(profile.email);
          setEmailVerified(true);
        }
        if (profile.phone) {
          setPhone(profile.phone);
        }
        if (authMode === 'login' && profile.onboardingComplete) {
          onComplete(profile);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('NO_ACCOUNT')) {
        setError('No account found for this Google login. Switch to Create Account to register.');
      } else {
        setError('Google sign-in was cancelled or unavailable. You can verify via email or mobile below.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const finishRegistration = async (skipLocation: boolean) => {
    setError(null);
    if (!skipLocation && deliveryAddress.trim().length < 4) {
      setError('Search and select a delivery location, or choose "Add Later".');
      return;
    }

    setSubmitting(true);
    let sessionToken: string | undefined;

    // Register manual OTP accounts in the backend registry so future logins require an existing account
    if (emailToken || phoneToken) {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: 'student',
            name: name.trim(),
            email: emailValid ? email.trim().toLowerCase() : undefined,
            phone: phoneValid ? phone.trim() : undefined,
            emailToken: emailVerified ? emailToken : undefined,
            phoneToken: phoneVerified ? phoneToken : undefined,
            deliveryAddress: skipLocation ? undefined : deliveryAddress.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setError(data.message || 'Could not create account.');
          setSubmitting(false);
          return;
        }
        sessionToken = data.sessionToken;
      } catch {
        setError('Network error while creating your account.');
        setSubmitting(false);
        return;
      }
    }

    const finalProfile: UserProfile = {
      name: name.trim(),
      email: emailValid ? email.trim().toLowerCase() : '',
      phone: phoneValid ? phone.trim() : '',
      rollNumber: initialProfile?.rollNumber || '',
      hostelRoom: skipLocation ? '' : deliveryAddress.trim(),
      deliveryAddress: skipLocation ? undefined : deliveryAddress.trim(),
      deliveryCoords: skipLocation ? undefined : deliveryCoords,
      deliveryPlaceId: skipLocation ? undefined : deliveryPlaceId,
      emailVerified,
      phoneVerified,
      onboardingComplete: true,
      hasRegisteredShop: initialProfile?.hasRegisteredShop ?? false,
      registeredShopId: initialProfile?.registeredShopId,
    };

    setSubmitting(false);
    onComplete(finalProfile, sessionToken);
  };

  const slideVariants = {
    enter: (dir: 1 | -1) => ({ opacity: 0, x: dir > 0 ? 28 : -28 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: 1 | -1) => ({ opacity: 0, x: dir > 0 ? -28 : 28 }),
  };

  const activeArt =
    phase === 1
      ? {
          image: origamiStudentPortal,
          eyebrow:
            authMode === 'login'
              ? 'Student Portal · Existing Account Login'
              : 'Step 1 of 2 · Student Verification',
          title:
            authMode === 'login'
              ? 'Welcome back to your print desk.'
              : 'Your campus print desk, one account away.',
          description:
            authMode === 'login'
              ? 'Log in using the email address or mobile number registered to your account.'
              : 'Create your student account by verifying either your email address OR mobile number — no need to verify both.',
        }
      : {
          image: origamiPrintShop,
          eyebrow: 'Step 2 of 2 · Delivery Location',
          title: 'Pin where we drop your pages.',
          description:
            'Add your hostel, department, or RVCE-area address and verify the pin in Google Maps — or skip for now and set it during checkout.',
        };

  return (
    <div className="min-h-dvh w-full bg-white dark:bg-[#0d171f] text-slate-900 dark:text-slate-100">
      <AuthTopBar
        onBackToLanding={onBackToLanding}
        onOpenSupport={onOpenSupport}
        onOpenPrivacy={onOpenPrivacy}
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="w-full min-h-dvh pt-16 grid grid-cols-1 lg:grid-cols-12"
      >
        {/* LEFT PARTITION: Full-Bleed Origami Student Artwork */}
        <div className="lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-[#0a1d24] flex flex-col justify-between p-5 sm:p-10 lg:p-12 min-h-[190px] sm:min-h-[250px] lg:min-h-[calc(100dvh-4rem)]">
          <AnimatePresence mode="wait">
            <motion.img
              key={`student-art-${phase}-${authMode}`}
              src={activeArt.image}
              alt="Origami student workspace sculpture"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 0.96, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
            />
          </AnimatePresence>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#051218]/96 via-[#06181f]/68 to-[#071c22]/52"
          />

          {/* Top role badge (Back button lives exclusively in the top notch) */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/45 border border-white/20 text-cyan-200 text-[11px] font-bold uppercase tracking-[0.14em] backdrop-blur-md">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student Portal</span>
            </span>
          </div>

          {/* Center-bottom headline */}
          <div className="relative z-10 space-y-4 sm:space-y-6 mt-5 sm:mt-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`student-copy-${phase}-${authMode}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-1.5 sm:space-y-2.5 max-w-md"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-200">
                  {phase === 1 ? (
                    <GraduationCap className="w-3.5 h-3.5" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5" />
                  )}
                  <span>{activeArt.eyebrow}</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-white">
                  {activeArt.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-100/90 leading-relaxed line-clamp-2 sm:line-clamp-none">
                  {activeArt.description}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Step Indicator */}
            {authMode === 'signup' && (
              <div className="flex items-center gap-2">
                {([1, 2] as StudentPhase[]).map((n) => (
                  <div
                    key={n}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      n === phase ? 'w-10 bg-cyan-300' : n < phase ? 'w-6 bg-teal-400' : 'w-5 bg-white/30'
                    }`}
                  />
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
                <span>
                  {emailProviderStatus?.hasLiveEmail
                    ? `Codes sent from ${emailProviderStatus.fromEmail}`
                    : 'Verify Email OR Mobile'}
                </span>
              </span>
              <button
                type="button"
                onClick={onSwitchToShopOS}
                className="font-semibold text-cyan-200 hover:text-white underline-offset-4 hover:underline cursor-pointer"
              >
                Shop Owner Portal →
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PARTITION: Full-Height Login / Create Account Panel */}
        <div className="lg:col-span-7 xl:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-between bg-white dark:bg-[#0d171f]">
          {/* Mode Switcher + Stepper Header */}
          <div className="max-w-md w-full mx-auto space-y-4 pb-5 mb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#091218] border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleModeSwitch('login')}
                className={`py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log In</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('signup')}
                className={`py-2 px-3 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  authMode === 'signup'
                    ? 'bg-white dark:bg-teal-500 text-teal-700 dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>

            {authMode === 'signup' && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {([
                    { num: 1 as StudentPhase, label: 'Account & Verify' },
                    { num: 2 as StudentPhase, label: 'Location' },
                  ]).map((s, idx) => {
                    const active = phase === s.num;
                    const done = phase > s.num;
                    return (
                      <React.Fragment key={s.num}>
                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                            active
                              ? 'text-cyan-700 dark:text-cyan-300'
                              : done
                              ? 'text-teal-600 dark:text-teal-400'
                              : 'text-slate-400 dark:text-slate-600'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold border ${
                              active
                                ? 'bg-cyan-500 border-cyan-500 text-white'
                                : done
                                ? 'bg-teal-600 border-teal-600 text-white'
                                : 'border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {done ? <Check className="w-3 h-3 stroke-[3]" /> : s.num}
                          </span>
                          <span>{s.label}</span>
                        </div>
                        {idx === 0 && (
                          <div
                            className={`w-8 h-px ${
                              phase > 1 ? 'bg-teal-500' : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
                <span className="hidden sm:inline text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Student Portal
                </span>
              </div>
            )}
          </div>

          {/* Animated Phase Body */}
          <div className={`max-w-md w-full mx-auto flex-1 flex flex-col ${phase === 2 ? 'justify-start pt-4' : 'justify-center'}`}>
            <AnimatePresence mode="wait" custom={direction}>
              {phase === 1 ? (
                <motion.div
                  key={`student-phase-1-${authMode}`}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {authMode === 'login' ? 'Log In to Your Account' : 'Create Student Account'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {authMode === 'login'
                        ? 'Only existing accounts can log in. Verify either your email or mobile number.'
                        : 'Verify either your email OR your mobile number — both are optional as long as one is verified.'}
                    </p>
                  </div>

                  {/* Google Auth Quick Option (+ Dev-only Try Demo shortcut) */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={googleLoading}
                      onClick={handleGoogleClick}
                      className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#091218] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {googleLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <svg
                          className="w-4 h-4 shrink-0"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                      )}
                      <span>
                        {authMode === 'login' ? 'Log In with Google' : 'Sign Up with Google'}
                      </span>
                    </button>

                    {showDemoOption && onTryDemo && (
                      <button
                        type="button"
                        onClick={onTryDemo}
                        className="w-full py-2 px-4 rounded-lg border border-dashed border-cyan-500/60 bg-cyan-50/70 dark:bg-cyan-950/35 hover:bg-cyan-100/80 dark:hover:bg-cyan-900/45 text-xs font-bold text-cyan-800 dark:text-cyan-300 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>Try Demo Student Account (Dev Only)</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 uppercase tracking-wider">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                    <span>verify email or mobile</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                  </div>

                  {/* Full Name (Create Account only) */}
                  {authMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="student-name"
                        className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1"
                      >
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="student-name"
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            setError(null);
                          }}
                          placeholder="e.g. Rohan Kulkarni"
                          className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-cyan-500 transition-colors"
                        />
                      </div>
                    </div>
                  )}

                  {/* Email + OTP (Optional if phone is verified) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="student-email"
                        className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                      >
                        Email Address
                      </label>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {phoneVerified ? 'Optional (mobile verified)' : 'Verify email OR mobile'}
                      </span>
                    </div>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="student-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setEmailVerified(false);
                          setEmailToken('');
                          setError(null);
                        }}
                        placeholder="you@rvce.edu.in"
                        className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-cyan-500 transition-colors"
                      />
                    </div>
                    <OtpVerifyField
                      channel="email"
                      role="student"
                      target={email}
                      verified={emailVerified}
                      onVerified={(token) => {
                        setEmailVerified(true);
                        setEmailToken(token);
                        setError(null);
                      }}
                    />
                  </div>

                  {/* Phone + OTP (Optional if email is verified) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="student-phone"
                        className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                      >
                        Mobile Number
                      </label>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {emailVerified ? 'Optional (email verified)' : 'Verify mobile OR email'}
                      </span>
                    </div>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="student-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setPhoneVerified(false);
                          setPhoneToken('');
                          setError(null);
                        }}
                        placeholder="+91 98765 43210"
                        className="w-full text-sm font-medium bg-slate-50 dark:bg-[#091218] text-slate-900 dark:text-white pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-cyan-500 transition-colors tabular-nums"
                      />
                    </div>
                    <OtpVerifyField
                      channel="phone"
                      role="student"
                      target={phone}
                      verified={phoneVerified}
                      onVerified={(token) => {
                        setPhoneVerified(true);
                        setPhoneToken(token);
                        setError(null);
                      }}
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="student-phase-2"
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Identity verified for {name.split(' ')[0]}</span>
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      Add Delivery Location
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Save your default hostel, department, or street address near RVCE for faster drops. You can always skip and add it later.
                    </p>
                  </div>

                  <AddressAutocompleteInput
                    id="student-onboarding-location"
                    label="Default Drop Address"
                    value={deliveryAddress}
                    onChangeText={(val) => {
                      setDeliveryAddress(val);
                      setError(null);
                    }}
                    onSelectPlace={(place: PlaceSelection) => {
                      setDeliveryAddress(place.address);
                      setDeliveryCoords({ lat: place.lat, lng: place.lng });
                      setDeliveryPlaceId(place.placeId);
                      setError(null);
                    }}
                    selectedCoords={deliveryCoords}
                    showMiniMap
                    isDarkMode={isDarkMode}
                    autoFocus
                    placeholder="Type hostel, RVCE department, or street address..."
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <div className="mt-4 flex flex-col gap-2 px-3 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-xs font-medium text-rose-700 dark:text-rose-200">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {authMode === 'login' && error.toLowerCase().includes('no ') && (
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('signup')}
                    className="self-start text-[11px] font-bold text-rose-800 dark:text-rose-100 underline underline-offset-2 cursor-pointer"
                  >
                    Switch to Create Account →
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="max-w-md w-full mx-auto pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
            {phase === 1 ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handlePhase1Next}
                className="w-full py-3 px-5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : authMode === 'login' ? (
                  <>
                    <span>Log In to Student Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>Next · Add Location</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => goToPhase(1)}
                  className="px-3.5 py-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => finishRegistration(true)}
                  className="flex-1 py-3 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#091218] hover:border-teal-500 text-slate-800 dark:text-slate-100 font-semibold text-xs sm:text-sm cursor-pointer transition-colors"
                >
                  Add Later
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => finishRegistration(false)}
                  className="flex-1 py-3 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Enter Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
