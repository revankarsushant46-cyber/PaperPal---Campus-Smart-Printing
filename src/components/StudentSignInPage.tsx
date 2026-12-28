import React, { useState } from 'react';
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
  Sparkles,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import type { UserProfile, PlaceSelection, GeoCoords } from '../types';
import { OtpVerifyField } from './OtpVerifyField';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import origamiStudentPortal from '../assets/images/origami_student_portal_1798382008014.jpg';
import origamiPrintShop from '../assets/images/origami_print_shop_1798286093124.jpg';

interface StudentSignInPageProps {
  initialProfile?: Partial<UserProfile>;
  isDarkMode?: boolean;
  showDemoOption?: boolean;
  onTryDemo?: () => void;
  onGoogleSignIn: () => Promise<UserProfile | null>;
  onComplete: (profile: UserProfile) => void;
  onBackToLanding: () => void;
  onSwitchToShopOS: () => void;
}

type StudentPhase = 1 | 2;

export const StudentSignInPage: React.FC<StudentSignInPageProps> = ({
  initialProfile,
  isDarkMode = false,
  showDemoOption = false,
  onTryDemo,
  onGoogleSignIn,
  onComplete,
  onBackToLanding,
  onSwitchToShopOS,
}) => {
  const [phase, setPhase] = useState<StudentPhase>(1);
  const [direction, setDirection] = useState<1 | -1>(1);

  // Phase 1: Account & OTP Verification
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

  // Phase 2: Delivery Location (Google Maps Autocomplete OR Add Later)
  const [deliveryAddress, setDeliveryAddress] = useState(initialProfile?.deliveryAddress || '');
  const [deliveryCoords, setDeliveryCoords] = useState<GeoCoords | undefined>(
    initialProfile?.deliveryCoords
  );
  const [deliveryPlaceId, setDeliveryPlaceId] = useState<string | undefined>(
    initialProfile?.deliveryPlaceId
  );

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const goToPhase = (next: StudentPhase) => {
    setDirection(next > phase ? 1 : -1);
    setError(null);
    setPhase(next);
  };

  const handlePhase1Next = () => {
    setError(null);
    if (name.trim().length < 2) {
      setError('Enter your full name to continue.');
      return;
    }
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
    const phoneDigits = phone.replace(/[^0-9]/g, '');
    if (!emailValid) {
      setError('Enter a valid email address.');
      return;
    }
    if (phoneDigits.length < 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (!emailVerified || !phoneVerified) {
      setError('Verify both your email address and phone number using OTP to continue.');
      return;
    }
    goToPhase(2);
  };

  const handleGoogleClick = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const profile = await onGoogleSignIn();
      if (profile) {
        if (profile.name) setName(profile.name);
        if (profile.email) {
          setEmail(profile.email);
          setEmailVerified(true);
        }
        if (profile.phone) {
          setPhone(profile.phone);
        }
      }
    } catch {
      setError('Google sign-in was cancelled or unavailable. You can verify via OTP below.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const finishRegistration = (skipLocation: boolean) => {
    setError(null);
    if (!skipLocation && deliveryAddress.trim().length < 4) {
      setError('Search and select a delivery location, or choose "Add Later".');
      return;
    }
    setSubmitting(true);
    const finalProfile: UserProfile = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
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

    // Store receipt metadata safely in sessionStorage (no secrets)
    try {
      if (emailToken) sessionStorage.setItem('paperpal_email_verified', '1');
      if (phoneToken) sessionStorage.setItem('paperpal_phone_verified', '1');
    } catch {
      // ignore storage restrictions
    }

    window.setTimeout(() => {
      setSubmitting(false);
      onComplete(finalProfile);
    }, 350);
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
          eyebrow: 'Step 1 of 2 · Student Verification',
          title: 'Your campus print desk, one account away.',
          description:
            'Sign in with verified email and mobile OTP to sync presets, track live hostel deliveries, and collect from zero-wait racks.',
        }
      : {
          image: origamiPrintShop,
          eyebrow: 'Step 2 of 2 · Delivery Location',
          title: 'Pin where we drop your pages.',
          description:
            'Add your hostel, department, or apartment and verify the pin directly in Google Maps — or skip for now and set it during checkout.',
        };

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#0d171f] text-slate-900 dark:text-slate-100">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12"
      >
        {/* LEFT PARTITION: Full-Bleed Origami Student Artwork */}
        <div className="lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-[#0a1d24] flex flex-col justify-between p-6 sm:p-10 lg:p-12 min-h-[280px] lg:min-h-screen">
          <AnimatePresence mode="wait">
            <motion.img
              key={`student-art-${phase}`}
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

          {/* Brand & Back button */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/45 hover:bg-slate-950/70 border border-white/20 text-white text-xs font-semibold backdrop-blur-md cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <span className="text-lg font-extrabold tracking-tight font-baloo text-white">
              Paper<span className="text-cyan-300">Pal</span>
            </span>
          </div>

          {/* Center-bottom headline */}
          <div className="relative z-10 space-y-6 mt-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`student-copy-${phase}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="space-y-2.5 max-w-md"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-200">
                  {phase === 1 ? (
                    <GraduationCap className="w-3.5 h-3.5" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5" />
                  )}
                  <span>{activeArt.eyebrow}</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.08] text-white">
                  {activeArt.title}
                </h1>
                <p className="text-sm text-slate-100/90 leading-relaxed">{activeArt.description}</p>
              </motion.div>
            </AnimatePresence>

            {/* Step Indicator */}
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

            <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
                <span>Verified OTP Onboarding</span>
              </span>
              <button
                type="button"
                onClick={onSwitchToShopOS}
                className="font-semibold text-cyan-200 hover:text-white underline-offset-4 hover:underline cursor-pointer"
              >
                Register a Print Shop →
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PARTITION: Full-Height 2-Phase Sign-In & Location Setup */}
        <div className="lg:col-span-7 xl:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-between bg-white dark:bg-[#0d171f]">
          {/* Stepper Header */}
          <div className="max-w-md w-full mx-auto flex items-center justify-between pb-5 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              {([
                { num: 1 as StudentPhase, label: 'Account & OTP' },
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

            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Student Portal
            </span>
          </div>

          {/* Animated Phase Body */}
          <div className={`max-w-md w-full mx-auto flex-1 flex flex-col ${phase === 2 ? 'justify-start pt-4' : 'justify-center'}`}>
            <AnimatePresence mode="wait" custom={direction}>
              {phase === 1 ? (
                <motion.div
                  key="student-phase-1"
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
                      Create or Sign In
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Enter your name, email, and mobile number with OTP verification.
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
                        <Sparkles className="w-4 h-4 text-teal-600 dark:text-cyan-400" />
                      )}
                      <span>Continue with Google</span>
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
                    <span>or verify manually</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                  </div>

                  {/* Full Name */}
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

                  {/* Email + OTP */}
                  <div>
                    <label
                      htmlFor="student-email"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Email Address
                    </label>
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
                        placeholder="you@college.edu"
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

                  {/* Phone + OTP */}
                  <div>
                    <label
                      htmlFor="student-phone"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Phone Number
                    </label>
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
                      Save your default hostel, library, or street address for faster quick-commerce drops. You can always skip and add it later.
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
                    placeholder="Type hostel, campus building, or street address..."
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-xs font-medium text-rose-700 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="max-w-md w-full mx-auto pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
            {phase === 1 ? (
              <button
                type="button"
                onClick={handlePhase1Next}
                className="w-full py-3 px-5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Next · Add Location</span>
                <ArrowRight className="w-4 h-4" />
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
