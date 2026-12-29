/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { Store, GraduationCap } from 'lucide-react';
import {
  UserRole,
  PrintPreferences,
  Shop,
  UploadedDoc,
  Order,
  UserProfile,
  SavedPreference,
  PhotoBundleItem,
  GeoCoords,
} from './types';
import { RVCE_REAL_SHOPS } from './data/mockShops';
import { IS_DEV_MODE, IS_PRODUCTION_MODE } from './utils/envConfig';
import type { UserLocationState } from './utils/distance';
import demoPhotoCampus from './assets/images/demo_photo_campus_1798382007807.jpg';
import demoPhotoArch from './assets/images/demo_photo_arch_1798382007288.jpg';
import { Header } from './components/Header';
import { SplashScreen } from './components/SplashScreen';
import { StudentSignInPage } from './components/StudentSignInPage';
import { RoleSelectModal } from './components/RoleSelectModal';
import { HeroPreferencesCard } from './components/HeroPreferencesCard';
import { ImpactWidget } from './components/ImpactWidget';
import { SearchResultsView } from './components/SearchResultsView';
import { ShopDetailsView } from './components/ShopDetailsView';
import { PreferencesModal } from './components/PreferencesModal';
import { SavedPreferencesModal } from './components/SavedPreferencesModal';
import { OrderStatusDock } from './components/OrderStatusDock';
import { SavedPreferenceToast } from './components/SavedPreferenceToast';
import { UploadPreFlightView, type UploadReviewSession } from './components/UploadPreFlightView';
import { MediaUploadPreviewView } from './components/MediaUploadPreviewView';
import { DeliverySelectView } from './components/DeliverySelectView';
import { PrintPreviewView } from './components/PrintPreviewView';
import { PaymentView } from './components/PaymentView';
import { ShopOwnerDashboard } from './components/ShopOwnerDashboard';
import { RegisterShopPage } from './components/RegisterShopPage';
import { DirectionsModal } from './components/DirectionsModal';
import { UserProfileModal } from './components/UserProfileModal';
import { ConfirmAccountModal } from './components/ConfirmAccountModal';
import { SupportPrivacyModal, type SupportPrivacyTab } from './components/SupportPrivacyModal';
import { PrintJobsModal } from './components/PrintJobsModal';
import { PostOrderRatingModal } from './components/PostOrderRatingModal';
import {
  getUserOrderKey,
  loadUserOrders,
  saveUserOrders,
  upsertUserOrder,
  updateUserOrderLocal,
  mergeUserOrders,
} from './utils/userOrdersStorage';
import {
  clampRating,
  computeUpdatedShopRating,
  shouldPromptOrderFeedback,
} from './utils/feedback';
import { Footer } from './components/Footer';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  fetchUserProfile,
  saveUserProfile,
  subscribeSavedPreferences,
  savePresetToFirestore,
  deletePresetFromFirestore,
  fetchShopsFromFirestore,
  createShopInFirestore,
  seedRvceShopsToFirestore,
  deleteUserAccountData,
  subscribeOrdersForStudent,
  createOrderInFirestore,
  cancelOrderInFirestore,
  updateOrderStatusInFirestore,
  markOrderReviewedInFirestore,
  submitReviewInFirestore,
} from './services/firestoreService';

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;
const AUTH_META_KEY = 'paperpal_auth_meta_v1';
const USER_LOCATION_KEY = 'paperpal_user_location_v1';

interface AuthMeta {
  role: 'student' | 'shop_owner';
  expiresAt: number;
}

function saveAuthMeta(role: 'student' | 'shop_owner', expiresAt?: number) {
  try {
    const meta: AuthMeta = {
      role,
      expiresAt: typeof expiresAt === 'number' ? expiresAt : Date.now() + TWO_WEEKS_MS,
    };
    localStorage.setItem(AUTH_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function readAuthMeta(): AuthMeta | null {
  try {
    const raw = localStorage.getItem(AUTH_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      (parsed?.role === 'student' || parsed?.role === 'shop_owner') &&
      typeof parsed?.expiresAt === 'number'
    ) {
      return parsed as AuthMeta;
    }
  } catch {
    // Ignore malformed metadata
  }
  return null;
}

function clearAuthMeta(expectedRole?: 'student' | 'shop_owner') {
  try {
    if (expectedRole) {
      const current = readAuthMeta();
      if (current && current.role !== expectedRole) return;
    }
    localStorage.removeItem(AUTH_META_KEY);
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  // Navigation / View State
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
    }
    return true;
  });
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [currentRole, setCurrentRole] = useState<UserRole>('student');

  // Student Flow Screens:
  // 'home' | 'search_results' | 'shop_details' | 'upload' | 'delivery' | 'print_preview' | 'payment' | 'order_tracking'
  const [activeScreen, setActiveScreen] = useState<
    'home' | 'search_results' | 'shop_details' | 'upload' | 'delivery' | 'print_preview' | 'payment' | 'order_tracking'
  >('home');

  // User Profile & Account State (Always empty before login in BOTH dev and production)
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: '',
    phone: '',
    email: '',
    rollNumber: '',
    hostelRoom: '',
    hasRegisteredShop: false,
    onboardingComplete: false,
  });

  // Separate Shopkeeper OS Session (strictly isolated from Student login ID; token in memory only)
  const [shopOwnerSession, setShopOwnerSession] = useState<{
    name: string;
    email: string;
    shopId: string;
    isDemo: boolean;
    sessionToken?: string;
  } | null>(null);

  // Student custom OTP account Bearer session token (in memory only — never localStorage)
  const [studentSessionToken, setStudentSessionToken] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    mode: 'logout' | 'delete';
    role: 'student' | 'shop_owner';
  } | null>(null);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [supportModalTab, setSupportModalTab] = useState<SupportPrivacyTab | null>(null);
  const [showStudentSignIn, setShowStudentSignIn] = useState(false);
  const [isAddPhotoMode, setIsAddPhotoMode] = useState(false);
  const [photoItems, setPhotoItems] = useState<PhotoBundleItem[]>([]);
  const [roleLoading, setRoleLoading] = useState(false);
  const [roleLoadingTarget, setRoleLoadingTarget] = useState<UserRole>('student');
  const [showRegisterPage, setShowRegisterPage] = useState(false);
  const roleTimerRef = useRef<number | null>(null);
  const manualThemeRef = useRef(false);
  const googleAuthCheckInProgressRef = useRef(false);
  const returnedToLandingRef = useRef(false);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const shopNoticeTimerRef = useRef<number | null>(null);
  const [feedbackOrder, setFeedbackOrder] = useState<Order | null>(null);
  const dismissedFeedbackIdsRef = useRef<Set<string>>(new Set());
  const activeScreenRef = useRef(activeScreen);
  useEffect(() => {
    activeScreenRef.current = activeScreen;
  }, [activeScreen]);
  const dismissFeedbackModal = useCallback((orderId?: string) => {
    if (orderId) {
      dismissedFeedbackIdsRef.current.add(orderId);
    }
    setFeedbackOrder(null);
  }, []);

  // Close Home feedback modal with Escape key
  useEffect(() => {
    if (!feedbackOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissFeedbackModal(feedbackOrder.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedbackOrder, dismissFeedbackModal]);

  const showShopNotice = (msg: string) => {
    setShopNotice(msg);
    if (shopNoticeTimerRef.current) {
      window.clearTimeout(shopNoticeTimerRef.current);
    }
    shopNoticeTimerRef.current = window.setTimeout(() => {
      setShopNotice(null);
    }, 4500);
  };

  // Firebase Auth Readiness Gate
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [cookieRestoredRole, setCookieRestoredRole] = useState<'student' | 'shop_owner' | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const meta = readAuthMeta();
        if (meta && meta.role === 'student' && meta.expiresAt <= Date.now()) {
          clearAuthMeta('student');
          signOutUser().catch(() => {});
          setAuthUser(null);
          setAuthReady(true);
          return;
        }
        if (!meta) {
          saveAuthMeta('student');
        }
      }
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // 14-day HttpOnly cookie session restore on mount (Student OTP or Shop OS OTP)
  useEffect(() => {
    let cancelled = false;
    const existingMeta = readAuthMeta();
    if (!existingMeta) return;
    if (existingMeta.expiresAt <= Date.now()) {
      clearAuthMeta();
      return;
    }
    const forceLanding =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('landing') === '1';

    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (res.status === 401) {
          clearAuthMeta();
          return null;
        }
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (cancelled || !data?.ok || !data?.account) return;
        const expiresAt =
          typeof data.sessionExpiresAt === 'number'
            ? data.sessionExpiresAt
            : Date.now() + TWO_WEEKS_MS;
        if (expiresAt <= Date.now()) return;

        const acct = data.account;
        if (acct.role === 'shop_owner') {
          saveAuthMeta('shop_owner', expiresAt);
          setCookieRestoredRole('shop_owner');
          setShopOwnerSession({
            name: acct.shopName || acct.name || 'Shop Owner',
            email: acct.email || '',
            shopId: acct.shopId || RVCE_REAL_SHOPS[0].id,
            isDemo: false,
          });
          setCurrentRole('shop_owner');
          setShowRegisterPage(false);
          if (!returnedToLandingRef.current && !forceLanding) {
            setShowSplash(false);
            setShowStudentSignIn(false);
          }
        } else if (acct.role === 'student') {
          saveAuthMeta('student', expiresAt);
          setCookieRestoredRole('student');
          setUserProfile((prev) => ({
            ...prev,
            name: acct.name || prev.name || 'Student',
            email: acct.email || prev.email,
            phone: acct.phone || prev.phone,
            deliveryAddress: acct.deliveryAddress || prev.deliveryAddress,
            emailVerified: Boolean(acct.emailVerified || prev.emailVerified),
            phoneVerified: Boolean(acct.phoneVerified || prev.phoneVerified),
            onboardingComplete: true,
          }));
          setCurrentRole('student');
          if (!returnedToLandingRef.current && !forceLanding) {
            setShowSplash(false);
            setShowStudentSignIn(false);
          }
        }
      })
      .catch(() => {
        // Offline or no active cookie session — proceed normally
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-enter Student Portal when Firebase Google Auth session is valid within 14-day cooldown
  useEffect(() => {
    if (!authReady || !authUser) return;
    if (cookieRestoredRole === 'shop_owner' || currentRole === 'shop_owner') return;
    const forceLanding =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('landing') === '1';
    if (!returnedToLandingRef.current && !forceLanding) {
      setShowSplash(false);
      setShowStudentSignIn(false);
    }
  }, [authReady, authUser, cookieRestoredRole, currentRole]);

  useEffect(() => {
    return () => {
      if (roleTimerRef.current) {
        window.clearTimeout(roleTimerRef.current);
      }
      if (shopNoticeTimerRef.current) {
        window.clearTimeout(shopNoticeTimerRef.current);
      }
    };
  }, []);

  // Auto Dark/Light Theme based on real time of day:
  // Evening & Night (17:00 – 04:59) => Dark Mode
  // Morning & Afternoon (05:00 – 16:59) => Light Mode
  const isEveningOrNight = () => {
    const hour = new Date().getHours();
    return hour >= 17 || hour < 5;
  };

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => isEveningOrNight());

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!manualThemeRef.current) {
        setIsDarkMode(isEveningOrNight());
      }
    }, 60000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperpal_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('paperpal_theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = (event?: React.MouseEvent<HTMLButtonElement>) => {
    manualThemeRef.current = true;
    const nextDark = !isDarkMode;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!docWithVT.startViewTransition || prefersReduced) {
      document.documentElement.classList.add('theme-transitioning');
      setIsDarkMode(nextDark);
      window.setTimeout(() => {
        document.documentElement.classList.remove('theme-transitioning');
      }, 480);
      return;
    }

    const rect = event?.currentTarget?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 180;
    const y = rect ? rect.top + rect.height / 2 : 32;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const applyDomTheme = () => {
      if (nextDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('paperpal_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('paperpal_theme', 'light');
      }
      flushSync(() => {
        setIsDarkMode(nextDark);
      });
    };

    try {
      const transition = docWithVT.startViewTransition(applyDomTheme);
      transition.ready
        .then(() => {
          const anim = document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
          anim.finished.catch(() => {});
        })
        .catch(() => {
          // Graceful no-op if animation rejected
        });
    } catch {
      applyDomTheme();
    }
  };

  // Print Preferences State
  const [preferences, setPreferences] = useState<PrintPreferences>({
    printType: 'bw',
    format: 'A4',
    binding: 'staple',
    copies: 1,
    pageCount: 14,
    isBulkMode: false,
    isSensitive: false,
    photoSize: '4x6',
    photoFinish: 'none',
    photoColorMode: 'color',
    posterSize: 'a3',
    posterMaterial: 'glossy_stock',
    posterColorMode: 'color',
    posterFinishing: 'rolled',
  });

  // Saved Preferences & Presets state (Persisted in localStorage)
  const [savedPreferences, setSavedPreferences] = useState<SavedPreference[]>(() => {
    try {
      const saved = localStorage.getItem('paperpal_saved_presets');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved presets:', e);
    }
    if (IS_PRODUCTION_MODE) return [];
    return [
      {
        id: 'preset-default-lab',
        name: 'Lab Manual (Spiral)',
        preferences: {
          printType: 'bw',
          format: 'A4',
          binding: 'spiral',
          copies: 1,
          pageCount: 16,
          isBulkMode: false,
          isSensitive: false,
        },
        createdAt: 'Default',
      },
      {
        id: 'preset-default-notes',
        name: 'Lecture Slides (Bulk Stapled)',
        preferences: {
          printType: 'bw',
          format: 'A4',
          binding: 'staple',
          copies: 5,
          pageCount: 10,
          isBulkMode: true,
          isSensitive: false,
        },
        createdAt: 'Default',
      },
    ];
  });
  const [showSavedPreferencesModal, setShowSavedPreferencesModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSaveCurrentPreference = (customName?: string) => {
    const newId = `preset-${Date.now()}`;
    const autoName =
      customName?.trim() ||
      `${preferences.format} · ${preferences.printType.toUpperCase()}`;
    const newPreset: SavedPreference = {
      id: newId,
      name: autoName,
      preferences: { ...preferences },
      createdAt: 'Just now',
    };
    const updated = [newPreset, ...savedPreferences];
    setSavedPreferences(updated);
    try {
      localStorage.setItem('paperpal_saved_presets', JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save preset:', e);
    }
    if (authUser) {
      savePresetToFirestore(authUser.uid, newPreset).catch((e) =>
        console.warn('Firestore preset save warning:', e)
      );
    }
    setToastMessage('Preference saved, click to view');
  };

  const handleDeletePreference = (id: string) => {
    const updated = savedPreferences.filter((p) => p.id !== id);
    setSavedPreferences(updated);
    try {
      localStorage.setItem('paperpal_saved_presets', JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to update saved presets:', e);
    }
    if (authUser) {
      deletePresetFromFirestore(authUser.uid, id).catch((e) =>
        console.warn('Firestore preset delete warning:', e)
      );
    }
  };

  const handleApplyPreference = (newPrefs: PrintPreferences) => {
    setPreferences(newPrefs);
  };

  const handleApplyPresetAndFindShop = (presetPrefs: PrintPreferences) => {
    setPreferences({ ...presetPrefs, copies: 1, isBulkMode: false });
    setIsFilteredSearch(true);
    setSearchInitialFilter('all');
    setSearchTriggerKey((k) => k + 1);
    setActiveScreen('search_results');
  };

  // Flow State — Always start with real RVCE-area print shops in both dev and public links, then merge Firestore cloud shops on top
  const [shops, setShops] = useState<Shop[]>(() => RVCE_REAL_SHOPS);
  const [selectedShop, setSelectedShop] = useState<Shop>(RVCE_REAL_SHOPS[0]);
  const [isFilteredSearch, setIsFilteredSearch] = useState(false);
  const [searchInitialFilter, setSearchInitialFilter] = useState<'all' | 'recent' | 'starred'>('all');
  const [searchTriggerKey, setSearchTriggerKey] = useState(0);

  // Shop-aware conditional preferences modal (Screen 4 for shop-first path)
  const [shopPreferencesModalOpen, setShopPreferencesModalOpen] = useState(false);
  const [pendingShopForPreferences, setPendingShopForPreferences] = useState<Shop | null>(null);

  // Real User Location for Shop Distance Calculation (GPS or manual RVCE landmark)
  const [userLocation, setUserLocation] = useState<UserLocationState | null>(() => {
    try {
      const raw = localStorage.getItem(USER_LOCATION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed?.label &&
          typeof parsed?.coords?.lat === 'number' &&
          typeof parsed?.coords?.lng === 'number' &&
          (parsed.source === 'gps' || parsed.source === 'manual')
        ) {
          return parsed as UserLocationState;
        }
      }
    } catch {
      // Ignore malformed location cache
    }
    return null;
  });

  const handleChangeUserLocation = (next: UserLocationState | null) => {
    setUserLocation(next);
    try {
      if (next) {
        localStorage.setItem(USER_LOCATION_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(USER_LOCATION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  // Active uploaded document (empty in production so users always upload real files)
  const [activeDoc, setActiveDoc] = useState<UploadedDoc>(() =>
    IS_PRODUCTION_MODE
      ? {
          id: 'doc-empty',
          name: '',
          size: '',
          fileType: '',
          pageCount: 1,
          rotation: 0,
          croppedBorders: false,
          excludedPages: [],
        }
      : {
          id: 'doc-uploaded',
          name: 'ML_Project_Report.pdf',
          size: '7 KB',
          fileType: 'application/pdf',
          pageCount: 2,
          previewUrl: '/assets/demo-pdfs/ML_Project_Report.pdf',
          rotation: 0,
          croppedBorders: false,
          excludedPages: [],
        }
  );
  const [uploadSession, setUploadSession] = useState<UploadReviewSession | null>(null);
  const uploadBackHandlerRef = useRef<(() => boolean) | null>(null);

  // Delivery method choice
  const [deliveryMethod, setDeliveryMethod] = useState<'pickup' | 'quick_commerce'>('pickup');
  const [deliveryFee, setDeliveryFee] = useState(0);

  // Active Order, Quick Commerce Multi-Print Bundle & Directions Modal
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [bundleOrders, setBundleOrders] = useState<Order[]>([]);
  const [postPayStepOverride, setPostPayStepOverride] = useState<
    'choose_fulfillment' | 'self_pickup_tracking' | 'qc_bundle' | 'qc_address_pay' | undefined
  >(undefined);
  const [showDirectionsModal, setShowDirectionsModal] = useState(false);
  const [showPrintJobsModal, setShowPrintJobsModal] = useState(false);
  const [isDemoStudent, setIsDemoStudent] = useState(false);

  const isStudentSignedIn = Boolean(authUser || userProfile.onboardingComplete);
  const activeUserOrderKey = isStudentSignedIn
    ? getUserOrderKey({
        uid: authUser?.uid,
        email: authUser?.email || userProfile.email,
        phone: userProfile.phone,
      })
    : null;

  // Sync user profile, saved presets, orders, and public shops from Firestore when auth is ready
  useEffect(() => {
    if (!authReady) return;
    let unsubPresets: (() => void) | undefined;
    let unsubOrders: (() => void) | undefined;

    fetchShopsFromFirestore(RVCE_REAL_SHOPS[0].image)
      .then((cloudShops) => {
        if (cloudShops.length > 0) {
          setShops((prev) => {
            const localById = new Map(prev.map((s) => [s.id, s]));
            const localByName = new Map(
              prev.map((s) => [s.name.trim().toLowerCase(), s])
            );
            const mergedCloud = cloudShops.map((cs) => {
              const fallback =
                localById.get(cs.id) || localByName.get(cs.name.trim().toLowerCase());
              if (!fallback) return cs;
              return {
                ...cs,
                coords: cs.coords || fallback.coords,
                phone: cs.phone || fallback.phone,
                whatsapp: cs.whatsapp || fallback.whatsapp,
                upiId: cs.upiId || fallback.upiId,
                hasA3: fallback.hasA3,
                hasColor: fallback.hasColor,
                hasPhotoPaper: fallback.hasPhotoPaper,
                specialistFor: fallback.specialistFor,
                specialties: fallback.specialties,
              };
            });
            const existingIds = new Set(mergedCloud.map((s) => s.id));
            return [...mergedCloud, ...prev.filter((s) => !existingIds.has(s.id))];
          });
        }
      })
      .catch((e) => console.warn('Shop catalog fetch fallback:', e));

    // Restore strictly this user's saved orders (empty [] for new users on both dev and public links)
    if (activeUserOrderKey) {
      const localOrders = loadUserOrders(activeUserOrderKey);
      setRecentOrders(localOrders);
      const pendingLocal = localOrders.find((o) => o.status !== 'delivered' && o.status !== 'cancelled');
      setActiveOrder(pendingLocal || null);
    } else {
      setRecentOrders([]);
      setActiveOrder(null);
    }

    if (authUser) {
      // One-time guarded seed of real RVCE shops into Firestore catalog (adds any missing entries)
      try {
        if (localStorage.getItem('paperpal_rvce_seeded_v2') !== '1') {
          seedRvceShopsToFirestore(authUser.uid, RVCE_REAL_SHOPS)
            .then(() => {
              localStorage.setItem('paperpal_rvce_seeded_v2', '1');
            })
            .catch(() => {});
        }
      } catch {
        // Ignore storage errors
      }

      if (!googleAuthCheckInProgressRef.current) {
        fetchUserProfile(authUser.uid)
          .then((profile) => {
            if (profile) {
              setUserProfile(profile);
            }
          })
          .catch((e) => console.warn('Profile fetch fallback:', e));
      }

      unsubPresets = subscribeSavedPreferences(authUser.uid, (presets) => {
        if (presets.length > 0) {
          setSavedPreferences(presets);
        }
      });

      unsubOrders = subscribeOrdersForStudent(authUser.uid, (cloudOrders) => {
        const localOrders = loadUserOrders(activeUserOrderKey);
        const merged = mergeUserOrders(cloudOrders, localOrders);
        saveUserOrders(activeUserOrderKey, merged);
        setRecentOrders(merged);
        const pending = merged.find((o) => o.status !== 'delivered' && o.status !== 'cancelled');
        setActiveOrder(pending || null);
      });
    }

    return () => {
      unsubPresets?.();
      unsubOrders?.();
    };
  }, [authReady, authUser, activeUserOrderKey]);

  // Real-time order status streaming from Shop OS (SSE + 3s fallback poll).
  // Strictly merges ONLY redacted status/progress/escrow fields — NEVER overwrites local private OTPs.
  const activeOrderRef = useRef<Order | null>(activeOrder);
  useEffect(() => {
    activeOrderRef.current = activeOrder;
  }, [activeOrder]);

  useEffect(() => {
    const orderId = activeOrder?.id;
    const status = activeOrder?.status;
    if (!orderId || status === 'delivered' || status === 'cancelled') return;

    let closed = false;
    let source: EventSource | null = null;

    const applyServerPatch = (incoming: Partial<Order> | null | undefined) => {
      if (closed || !incoming || incoming.id !== orderId) return;
      const safePatch: Partial<Order> = {};
      if (incoming.status) safePatch.status = incoming.status;
      if (typeof incoming.masterPrintDone === 'boolean') safePatch.masterPrintDone = incoming.masterPrintDone;
      if (typeof incoming.xeroxDone === 'boolean') safePatch.xeroxDone = incoming.xeroxDone;
      if (incoming.escrowStatus) safePatch.escrowStatus = incoming.escrowStatus;
      if (incoming.escrowClearedAt) safePatch.escrowClearedAt = incoming.escrowClearedAt;
      if (incoming.completedAt) safePatch.completedAt = incoming.completedAt;
      if (typeof incoming.canCancel === 'boolean') safePatch.canCancel = incoming.canCancel;
      if (incoming.otpVerifiedAt) safePatch.otpVerifiedAt = incoming.otpVerifiedAt;
      if (Object.keys(safePatch).length === 0) return;

      const currentOrder = activeOrderRef.current;
      const didJustComplete =
        Boolean(currentOrder) &&
        currentOrder!.id === orderId &&
        currentOrder!.status !== 'delivered' &&
        safePatch.status === 'delivered';
      const mergedCompleted: Order | null =
        didJustComplete && currentOrder
          ? {
              ...currentOrder,
              ...safePatch,
              canCancel: false,
              completedAt: safePatch.completedAt || new Date().toISOString(),
            }
          : null;

      updateUserOrderLocal(activeUserOrderKey, orderId, safePatch);
      setRecentOrders((prev) => {
        const idx = prev.findIndex((o) => o.id === orderId);
        if (idx === -1) return prev;
        const curr = prev[idx];
        const changed = (Object.keys(safePatch) as (keyof Order)[]).some(
          (k) => curr[k] !== safePatch[k]
        );
        if (!changed) return prev;
        const next = [...prev];
        next[idx] = { ...curr, ...safePatch };
        return next;
      });

      if (mergedCompleted && activeScreenRef.current === 'order_tracking') {
        setActiveOrder(null);
        setPostPayStepOverride(undefined);
        setActiveScreen('home');
        window.scrollTo({ top: 0, behavior: 'auto' });
        if (shouldPromptOrderFeedback(mergedCompleted, dismissedFeedbackIdsRef.current)) {
          setFeedbackOrder(mergedCompleted);
        }
        return;
      }

      setActiveOrder((prev) => {
        if (!prev || prev.id !== orderId) return prev;
        const changed = (Object.keys(safePatch) as (keyof Order)[]).some(
          (k) => prev[k] !== safePatch[k]
        );
        if (!changed) return prev;
        return { ...prev, ...safePatch };
      });
    };

    if (typeof EventSource !== 'undefined') {
      try {
        source = new EventSource(`/api/orders/${encodeURIComponent(orderId)}/stream`);
        source.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            applyServerPatch(parsed);
          } catch {
            // Ignore malformed SSE event
          }
        };
      } catch {
        // Fall back to polling below
      }
    }

    const pollInterval = window.setInterval(() => {
      if (closed) return;
      fetch(`/api/orders/${encodeURIComponent(orderId)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => applyServerPatch(data))
        .catch(() => {});
    }, 3000);

    return () => {
      closed = true;
      source?.close();
      window.clearInterval(pollInterval);
    };
  }, [activeOrder?.id, activeOrder?.status, activeUserOrderKey]);

  const triggerRoleTransition = (target: UserRole, openRegister = false) => {
    if (roleTimerRef.current) {
      window.clearTimeout(roleTimerRef.current);
    }
    setRoleLoadingTarget(target);
    setRoleLoading(true);
    setCurrentRole(target);
    setShowRegisterPage(openRegister);
    window.scrollTo({ top: 0, behavior: 'auto' });
    roleTimerRef.current = window.setTimeout(() => {
      setRoleLoading(false);
    }, 380);
  };

  // Smooth role switcher with full-width loading animation (always gates Student behind Sign-In)
  const handleRoleChange = (role: UserRole) => {
    if (role === currentRole && !showRegisterPage) return;
    if (role === 'student' && !userProfile.onboardingComplete && !authUser) {
      setShowRegisterPage(false);
      setShowStudentSignIn(true);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (role === 'shop_owner' && !shopOwnerSession && IS_DEV_MODE) {
      setShopOwnerSession({
        name: 'Demo Shop Desk',
        email: '',
        shopId: RVCE_REAL_SHOPS[0].id,
        isDemo: true,
      });
      setSelectedShop(RVCE_REAL_SHOPS[0]);
      triggerRoleTransition('shop_owner', false);
      return;
    }
    const needsRegister = role === 'shop_owner' && !shopOwnerSession;
    triggerRoleTransition(role, needsRegister);
  };

  // Open Register Shop split page seamlessly inside Shop OS
  const handleOpenRegisterShopPage = () => {
    triggerRoleTransition('shop_owner', true);
  };

  // Registering shop callback
  const handleRegisterShop = (
    shopData: Partial<Shop>,
    ownerSession?: { name: string; email: string; phone: string; sessionToken?: string }
  ) => {
    const newShopId = shopData.id || `shop-custom-${Date.now()}`;
    const newShop: Shop = {
      id: newShopId,
      name: shopData.name || 'My Campus Print Hub',
      address: shopData.address || 'RVCE Road, Mailasandra, Bengaluru',
      distance: '90m',
      walkTime: '1 min walk',
      rating: 5.0,
      reviewCount: 1,
      image: RVCE_REAL_SHOPS[0].image,
      hasA3: shopData.hasA3 ?? false,
      hasColor: shopData.hasColor ?? true,
      hasSpiral: shopData.hasSpiral ?? true,
      hasLamination: shopData.hasLamination ?? true,
      hasPhotoPaper: shopData.hasPhotoPaper ?? false,
      pricePerPageBw: shopData.pricePerPageBw || 1.5,
      pricePerPageColor: shopData.pricePerPageColor || 7.0,
      bulkPhotocopyPrice: shopData.bulkPhotocopyPrice || 0.8,
      queueLength: 0,
      isHighTraffic: false,
      specialistFor: shopData.specialistFor && shopData.specialistFor.length > 0 ? shopData.specialistFor : ['bw'],
      specialties: shopData.specialties && shopData.specialties.length > 0 ? shopData.specialties : ['Standard Xerox', 'Spiral'],
      openHours: shopData.openHours || '8:00 AM – 9:00 PM',
      rackCount: shopData.rackCount || 12,
      phone: shopData.phone || ownerSession?.phone || userProfile.phone,
      whatsapp: shopData.whatsapp || (ownerSession?.phone || userProfile.phone).replace(/[^0-9]/g, ''),
      mapsQuery: encodeURIComponent(shopData.name || 'RVCE Road Bengaluru'),
      upiId: shopData.upiId?.trim() || undefined,
    };

    setShops((prev) => [newShop, ...prev.filter((s) => s.id !== newShopId)]);
    setSelectedShop(newShop);
    const updatedProfile: UserProfile = {
      ...userProfile,
      hasRegisteredShop: true,
      registeredShopId: newShopId,
    };
    setUserProfile(updatedProfile);
    if (authUser) {
      createShopInFirestore(authUser.uid, newShop).catch((e) =>
        console.warn('Firestore shop create warning:', e)
      );
      saveUserProfile(authUser.uid, updatedProfile).catch((e) =>
        console.warn('Firestore profile update warning:', e)
      );
    }
    saveAuthMeta('shop_owner');
    setShopOwnerSession({
      name: ownerSession?.name || newShop.name,
      email: ownerSession?.email || '',
      shopId: newShopId,
      isDemo: false,
      sessionToken: ownerSession?.sessionToken,
    });
    triggerRoleTransition('shop_owner', false);
  };

  // Existing Shop Owner login callback
  const handleShopOwnerLogin = (session: {
    name: string;
    email: string;
    shopId?: string;
    sessionToken: string;
  }) => {
    const matchedShop = session.shopId ? shops.find((s) => s.id === session.shopId) : undefined;
    if (matchedShop) {
      setSelectedShop(matchedShop);
    }
    saveAuthMeta('shop_owner');
    setShopOwnerSession({
      name: session.name,
      email: session.email,
      shopId: session.shopId || matchedShop?.id || RVCE_REAL_SHOPS[0].id,
      isDemo: false,
      sessionToken: session.sessionToken,
    });
    triggerRoleTransition('shop_owner', false);
  };

  // Public & Dev demo Shop OS preview (isolated strictly to Shop OS demo data)
  const handleExploreDemoShop = () => {
    setShopOwnerSession({
      name: 'Demo Shop Desk',
      email: '',
      shopId: RVCE_REAL_SHOPS[0].id,
      isDemo: true,
    });
    setSelectedShop(RVCE_REAL_SHOPS[0]);
    triggerRoleTransition('shop_owner', false);
  };

  // Dev-only separate Demo Shopkeeper account (never linked to student demo ID)
  const handleDemoShopkeeperSignIn = () => {
    if (!IS_DEV_MODE) return;
    setShopOwnerSession({
      name: 'R. Sharma (Shop Owner)',
      email: 'owner@campusxerox.demo',
      shopId: RVCE_REAL_SHOPS[0].id,
      isDemo: true,
    });
    setSelectedShop(RVCE_REAL_SHOPS[0]);
    triggerRoleTransition('shop_owner', false);
  };

  // Reset student identity cleanly after logout or deletion
  const clearStudentState = () => {
    setStudentSessionToken(null);
    setIsDemoStudent(false);
    setUserProfile({
      name: '',
      phone: '',
      email: '',
      rollNumber: '',
      hostelRoom: '',
      hasRegisteredShop: false,
      onboardingComplete: false,
    });
    setActiveOrder(null);
    setBundleOrders([]);
    setRecentOrders([]);
    setActiveScreen('home');
    setShowProfileModal(false);
    setShowStudentSignIn(true);
  };

  // Request Delete Shop from Shop OS menu or hero command bar
  const handleRequestDeleteShop = () => {
    if (!shopOwnerSession || shopOwnerSession.isDemo) {
      showShopNotice('Demo Shop Desk cannot be deleted. Register your own shop to delete it permanently.');
      return;
    }
    setConfirmModal({ mode: 'delete', role: 'shop_owner' });
  };

  // Confirmed Logout (Student or Shop Owner)
  const handleConfirmLogout = async (role: 'student' | 'shop_owner') => {
    if (role === 'shop_owner') {
      const token = shopOwnerSession?.sessionToken;
      if (!shopOwnerSession?.isDemo) {
        const headers: Record<string, string> = { 'X-Requested-With': 'fetch' };
        if (token) headers.Authorization = `Bearer ${token}`;
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include',
          headers,
        }).catch(() => {});
      }
      clearAuthMeta('shop_owner');
      setCookieRestoredRole((prev) => (prev === 'shop_owner' ? null : prev));
      setShopOwnerSession(null);
      setShowRegisterPage(true);
      setCurrentRole('shop_owner');
      return;
    }

    const headers: Record<string, string> = { 'X-Requested-With': 'fetch' };
    if (studentSessionToken) headers.Authorization = `Bearer ${studentSessionToken}`;
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers,
    }).catch(() => {});
    if (authUser) {
      await signOutUser().catch(() => {});
    }
    clearAuthMeta('student');
    setCookieRestoredRole((prev) => (prev === 'student' ? null : prev));
    clearStudentState();
  };

  // Confirmed Permanent Account Deletion (Firestore + Backend Account Registry)
  const handleConfirmDeleteAccount = async (role: 'student' | 'shop_owner') => {
    if (role === 'shop_owner') {
      const token = shopOwnerSession?.sessionToken;
      let deletedShopId: string | undefined = shopOwnerSession?.isDemo
        ? undefined
        : shopOwnerSession?.shopId;
      if (!shopOwnerSession?.isDemo) {
        const headers: Record<string, string> = { 'X-Requested-With': 'fetch' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch('/api/auth/account/delete', {
          method: 'POST',
          credentials: 'include',
          headers,
        });
        if (!res.ok && res.status !== 401 && res.status !== 404) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Could not delete shop account.');
        }
        const data = await res.json().catch(() => ({}));
        if (data.deletedShopId) deletedShopId = data.deletedShopId;
      }
      if (deletedShopId) {
        setShops((prev) => prev.filter((s) => s.id !== deletedShopId));
        if (authUser) {
          await deleteUserAccountData(authUser.uid, deletedShopId).catch(() => {});
        }
      }
      clearAuthMeta('shop_owner');
      setCookieRestoredRole((prev) => (prev === 'shop_owner' ? null : prev));
      setShopOwnerSession(null);
      setUserProfile((prev) => ({
        ...prev,
        hasRegisteredShop: false,
        registeredShopId: undefined,
      }));
      setShowRegisterPage(true);
      setCurrentRole('shop_owner');
      return;
    }

    // Student deletion: remove from backend account store (if OTP account) AND Firestore (if Firebase user)
    {
      const headers: Record<string, string> = { 'X-Requested-With': 'fetch' };
      if (studentSessionToken) headers.Authorization = `Bearer ${studentSessionToken}`;
      const res = await fetch('/api/auth/account/delete', {
        method: 'POST',
        credentials: 'include',
        headers,
      });
      if (!res.ok && res.status !== 401 && res.status !== 404) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not delete account from server.');
      }
    }

    if (authUser) {
      await deleteUserAccountData(authUser.uid, userProfile.registeredShopId);
      if (userProfile.registeredShopId) {
        setShops((prev) => prev.filter((s) => s.id !== userProfile.registeredShopId));
      }
      try {
        await authUser.delete();
      } catch (err: any) {
        // If Firebase requires recent login, data is already erased from Firestore; sign out cleanly
        await signOutUser().catch(() => {});
        if (err?.code && err.code !== 'auth/requires-recent-login') {
          console.warn('Firebase auth delete warning:', err);
        }
      }
    }

    clearAuthMeta('student');
    setCookieRestoredRole((prev) => (prev === 'student' ? null : prev));
    clearStudentState();
  };

  // Path A: Preferences First ("FIND SHOP")
  const handleFindShopWithPreferences = () => {
    setIsFilteredSearch(true);
    setSearchInitialFilter('all');
    setSearchTriggerKey((k) => k + 1);
    setActiveScreen('search_results');
  };

  // Path B: Browse / Direct Search All ("SEARCH")
  const handleDirectSearch = (filter: 'all' | 'recent' | 'starred' = 'all') => {
    setIsFilteredSearch(false);
    setSearchInitialFilter(filter);
    setSearchTriggerKey((k) => k + 1);
    setActiveScreen('search_results');
  };

  // Selecting a shop opens the dedicated Shop Details & Order Summary page
  const handleSelectShop = (shop: Shop) => {
    setSelectedShop(shop);
    setActiveScreen('shop_details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Once shop-first preferences step is submitted
  const handleSaveShopPreferencesAndProceed = (updatedPrefs: PrintPreferences) => {
    setPreferences({ ...updatedPrefs, copies: 1, isBulkMode: false });
    setShopPreferencesModalOpen(false);
    if (pendingShopForPreferences) {
      setSelectedShop(pendingShopForPreferences);
    }
    setActiveScreen('upload');
  };

  // Proceeding from Upload to Delivery
  const handleProceedToDelivery = (doc: UploadedDoc, updatedPrefs: PrintPreferences) => {
    setActiveDoc(doc);
    setPreferences(updatedPrefs);
    setActiveScreen('delivery');
  };

  // Proceeding from Delivery to Print Preview (before payment!)
  const handleProceedFromDeliveryToPreview = (method: 'pickup' | 'quick_commerce', fee: number) => {
    setDeliveryMethod(method);
    setDeliveryFee(fee);
    setActiveScreen('print_preview');
  };

  // Proceeding from Print Preview to Payment
  const handleConfirmPreviewAndProceedToPayment = () => {
    setActiveScreen('payment');
  };

  // Once order is created/paid
  const handleOrderCreated = (order: Order) => {
    setActiveOrder(order);
    const updatedList = upsertUserOrder(activeUserOrderKey, order);
    setRecentOrders(updatedList);
    setPostPayStepOverride('choose_fulfillment');
    setUploadSession(null);
    if (authUser) {
      createOrderInFirestore(authUser.uid, order, authUser.uid).catch((e) =>
        console.warn('Firestore order create warning:', e)
      );
    }
    setActiveScreen('order_tracking');
  };

  // User adds another paid print into Quick Commerce bundle and returns to Home
  const handleAddAnotherPrint = (order: Order) => {
    setBundleOrders((prev) => {
      if (prev.some((o) => o.id === order.id)) return prev;
      return [...prev, order];
    });
    setPostPayStepOverride(undefined);
    setActiveScreen('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Dispatch entire Quick Commerce bundle with chosen address, coordinates & flat delivery fee
  const handleDispatchBundle = (
    primaryOrder: Order,
    address: string,
    fee: number,
    mergedNumbers: string[],
    coords?: GeoCoords,
    placeId?: string
  ) => {
    const updatedOrder: Order = {
      ...primaryOrder,
      deliveryMethod: 'quick_commerce',
      deliveryFee: fee,
      deliveryAddress: address,
      deliveryCoords: coords,
      deliveryPlaceId: placeId,
      mergedOrderNumbers: mergedNumbers.length > 0 ? mergedNumbers : undefined,
      estimatedReadyTime: 'In ~10 mins',
    };
    setActiveOrder(updatedOrder);
    setRecentOrders(upsertUserOrder(activeUserOrderKey, updatedOrder));
    setDeliveryMethod('quick_commerce');
    setDeliveryFee(fee);
    setBundleOrders([]);
    setPostPayStepOverride(undefined);
    fetch(`/api/orders/${primaryOrder.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deliveryMethod: 'quick_commerce',
        deliveryFee: fee,
        deliveryAddress: address,
        deliveryCoords: coords,
        deliveryPlaceId: placeId,
        mergedOrderNumbers: mergedNumbers,
      }),
    }).catch(() => {});
  };

  // Centralized completion handler: persist delivered order, jump straight to Home, and pop feedback modal
  const handleOrderCompleted = useCallback(
    (order: Order) => {
      const completedOrder: Order = {
        ...order,
        status: 'delivered',
        canCancel: false,
        completedAt: order.completedAt || new Date().toISOString(),
      };
      setRecentOrders(upsertUserOrder(activeUserOrderKey, completedOrder));
      setActiveOrder((prev) => (prev && prev.id === completedOrder.id ? null : prev));
      setPostPayStepOverride(undefined);
      setActiveScreen('home');
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (shouldPromptOrderFeedback(completedOrder, dismissedFeedbackIdsRef.current)) {
        setFeedbackOrder(completedOrder);
      }
    },
    [activeUserOrderKey]
  );

  // Handle post-order review submission for ANY order (Home completion popup or Recent Print Jobs modal)
  const handleReviewSubmit = async (
    targetOrder: Order,
    review: { rating: number; comment?: string; tags?: string[] }
  ) => {
    const safeRating = clampRating(review.rating);
    const safeComment = review.comment?.trim() || undefined;
    const wasAlreadyReviewed = Boolean(targetOrder.isReviewed);

    // Optimistically update local history, active order, and feedback popup right away
    const reviewPatch: Partial<Order> = {
      isReviewed: true,
      rating: safeRating,
      reviewComment: safeComment,
    };
    dismissedFeedbackIdsRef.current.add(targetOrder.id);
    setRecentOrders(updateUserOrderLocal(activeUserOrderKey, targetOrder.id, reviewPatch));
    setActiveOrder((prev) =>
      prev && prev.id === targetOrder.id ? { ...prev, ...reviewPatch } : prev
    );
    setFeedbackOrder((prev) => (prev && prev.id === targetOrder.id ? null : prev));

    // Only increment shop review count once per order
    if (!wasAlreadyReviewed) {
      setShops((prev) =>
        prev.map((s) => {
          if (s.id === targetOrder.shopId) {
            const updated = computeUpdatedShopRating(s.rating, s.reviewCount, safeRating);
            const updatedSpecialistFor = [...(s.specialistFor || [])];
            const printType = targetOrder.preferences?.printType;
            if (printType && !updatedSpecialistFor.includes(printType)) {
              updatedSpecialistFor.push(printType);
            }
            return {
              ...s,
              reviewCount: updated.reviewCount,
              rating: updated.rating,
              specialistFor: updatedSpecialistFor,
            };
          }
          return s;
        })
      );
    }

    // Sync to backend (non-fatal if offline)
    try {
      await fetch(`/api/shops/${targetOrder.shopId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: targetOrder.id,
          userName: targetOrder.userName,
          rating: safeRating,
          comment: safeComment,
          tags: review.tags,
        }),
      });
    } catch (e) {
      console.warn('Review API sync fallback:', e);
    }

    // Sync to Firestore when signed in
    if (authUser) {
      submitReviewInFirestore(
        authUser.uid,
        targetOrder.shopId,
        targetOrder.id,
        targetOrder.userName,
        safeRating,
        safeComment,
        review.tags
      ).catch((e) => console.warn('Firestore review warning:', e));
      markOrderReviewedInFirestore(targetOrder.id, safeRating, safeComment).catch((e) =>
        console.warn('Firestore order review warning:', e)
      );
    }
  };

  // Patch arbitrary order fields (escrow cleared, cash OTP requested, etc.)
  const handlePatchOrder = (orderId: string, patch: Partial<Order>) => {
    const nextList = updateUserOrderLocal(activeUserOrderKey, orderId, patch);
    setRecentOrders(nextList);
    if (activeOrder && activeOrder.id === orderId) {
      setActiveOrder({ ...activeOrder, ...patch });
    }
  };

  // Update order status (persisted per user so exact status survives logout & re-login)
  const handleUpdateOrderStatus = async (orderId: string, status: any) => {
    const canCancel = status === 'queued' || status === 'free_edit_hold';
    const patch: Partial<Order> = {
      status,
      canCancel,
      ...(status === 'delivered' ? { completedAt: new Date().toISOString() } : {}),
    };
    const nextList = updateUserOrderLocal(activeUserOrderKey, orderId, patch);
    setRecentOrders(nextList);
    if (activeOrder && activeOrder.id === orderId) {
      setActiveOrder({ ...activeOrder, ...patch });
    }
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (authUser) {
        updateOrderStatusInFirestore(orderId, status).catch((e) =>
          console.warn('Firestore order status warning:', e)
        );
      }
    } catch (e) {
      console.warn('Order status sync fallback:', e);
    }
  };

  // Cancel order flow (persisted in user history as cancelled with escrow refunded)
  const handleCancelActiveOrder = async (orderId: string) => {
    const cancelPatch: Partial<Order> = {
      status: 'cancelled',
      canCancel: false,
      escrowStatus: 'refunded',
      escrowClearedAt: new Date().toISOString(),
    };
    const nextList = updateUserOrderLocal(activeUserOrderKey, orderId, cancelPatch);
    setRecentOrders(nextList);
    if (activeOrder && activeOrder.id === orderId) {
      setActiveOrder({ ...activeOrder, ...cancelPatch });
    }
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cancelPatch),
      });
      if (authUser) {
        cancelOrderInFirestore(orderId).catch((e) =>
          console.warn('Firestore order cancel warning:', e)
        );
      }
    } catch (e) {
      console.warn('Order cancel sync fallback:', e);
    }
  };

  // Render Splash Screen (Screen 0)
  if (showSplash) {
    return (
      <>
        <SplashScreen
          onStart={() => {
            returnedToLandingRef.current = false;
            setShowSplash(false);
            if (!userProfile.onboardingComplete && !authUser) {
              setShowStudentSignIn(true);
            } else {
              triggerRoleTransition('student', false);
            }
          }}
          onSelectRole={(role) => {
            returnedToLandingRef.current = false;
            setShowSplash(false);
            if (role === 'student') {
              if (!userProfile.onboardingComplete && !authUser) {
                setShowStudentSignIn(true);
              } else {
                triggerRoleTransition('student', false);
              }
            } else if (role === 'shop_owner' && !shopOwnerSession) {
              triggerRoleTransition('shop_owner', true);
            } else {
              triggerRoleTransition(role, false);
            }
          }}
          onOpenSupport={() => setSupportModalTab('support')}
          onOpenPrivacy={() => setSupportModalTab('privacy')}
        />
        <SupportPrivacyModal
          isOpen={Boolean(supportModalTab)}
          initialTab={supportModalTab || 'support'}
          userName={userProfile.name || authUser?.displayName || ''}
          userEmail={authUser?.email || userProfile.email || ''}
          userRole={authUser || userProfile.onboardingComplete ? 'student' : 'guest'}
          onClose={() => setSupportModalTab(null)}
        />
      </>
    );
  }

  // Origami 2-Phase Student Sign-In & Registration Flow (Unified minimal top notch)
  if (showStudentSignIn) {
    return (
      <>
        <StudentSignInPage
          initialProfile={userProfile}
          isDarkMode={isDarkMode}
          showDemoOption={IS_DEV_MODE}
          onTryDemo={
            IS_DEV_MODE
              ? () => {
                  setUserProfile({
                    name: 'Alex Verma',
                    phone: '+91 98765 43210',
                    email: 'alex.verma@campus.edu',
                    rollNumber: '2024CSB1042',
                    hostelRoom: 'Hostel Quad 4, Room 218',
                    deliveryAddress: 'Hostel Quad 4, Room 218',
                    emailVerified: true,
                    phoneVerified: true,
                    onboardingComplete: true,
                    hasRegisteredShop: userProfile.hasRegisteredShop,
                    registeredShopId: userProfile.registeredShopId,
                  });
                  setIsDemoStudent(true);
                  setShowStudentSignIn(false);
                  triggerRoleTransition('student', false);
                }
              : undefined
          }
          onGoogleSignIn={async (mode) => {
            googleAuthCheckInProgressRef.current = true;
            setIsDemoStudent(false);
            try {
              const cred = await signInWithGoogle();
              if (cred?.user) {
                const existingProfile = await fetchUserProfile(cred.user.uid).catch(() => null);
                if (mode === 'login') {
                  if (!existingProfile) {
                    await signOutUser().catch(() => {});
                    throw new Error('NO_ACCOUNT');
                  }
                  saveAuthMeta('student');
                  setUserProfile({ ...existingProfile, onboardingComplete: true });
                  return { ...existingProfile, onboardingComplete: true };
                }
                saveAuthMeta('student');
                if (existingProfile) {
                  return existingProfile;
                }
                return {
                  name: cred.user.displayName || '',
                  email: cred.user.email || '',
                  phone: cred.user.phoneNumber || '',
                  rollNumber: '',
                  hostelRoom: '',
                  emailVerified: true,
                };
              }
            } catch (e) {
              console.warn('Google sign-in failed:', e);
              throw e;
            } finally {
              googleAuthCheckInProgressRef.current = false;
            }
            return null;
          }}
          onComplete={(profile, sessionToken) => {
            setIsDemoStudent(false);
            if (sessionToken) {
              setStudentSessionToken(sessionToken);
            }
            saveAuthMeta('student');
            setUserProfile(profile);
            if (authUser) {
              saveUserProfile(authUser.uid, profile).catch((e) =>
                console.warn('Firestore onboarding profile sync warning:', e)
              );
            }
            setShowStudentSignIn(false);
            triggerRoleTransition('student', false);
          }}
          onBackToLanding={() => {
            returnedToLandingRef.current = true;
            setShowStudentSignIn(false);
            setShowSplash(true);
          }}
          onSwitchToShopOS={() => {
            setShowStudentSignIn(false);
            triggerRoleTransition('shop_owner', true);
          }}
          onOpenSupport={() => setSupportModalTab('support')}
          onOpenPrivacy={() => setSupportModalTab('privacy')}
        />
        <SupportPrivacyModal
          isOpen={Boolean(supportModalTab)}
          initialTab={supportModalTab || 'support'}
          userName={userProfile.name || authUser?.displayName || ''}
          userEmail={authUser?.email || userProfile.email || ''}
          userRole={authUser || userProfile.onboardingComplete ? 'student' : 'guest'}
          onClose={() => setSupportModalTab(null)}
        />
      </>
    );
  }

  // Full-Screen Shop OS Login & Registration Flow (Exact same minimal AuthTopBar as Student Login)
  if (!roleLoading && currentRole === 'shop_owner' && (showRegisterPage || !shopOwnerSession)) {
    return (
      <>
        <RegisterShopPage
          onRegisterShop={handleRegisterShop}
          onShopOwnerLogin={handleShopOwnerLogin}
          onExploreDemoShop={handleExploreDemoShop}
          onBackToStudent={() => handleRoleChange('student')}
          onBackToLanding={() => {
            returnedToLandingRef.current = true;
            setShowRegisterPage(false);
            setShowSplash(true);
          }}
          onOpenSupport={() => setSupportModalTab('support')}
          onOpenPrivacy={() => setSupportModalTab('privacy')}
          showDevDemoOwner={IS_DEV_MODE}
          onDemoShopkeeperSignIn={IS_DEV_MODE ? handleDemoShopkeeperSignIn : undefined}
        />
        <SupportPrivacyModal
          isOpen={Boolean(supportModalTab)}
          initialTab={supportModalTab || 'support'}
          userName={shopOwnerSession?.name || ''}
          userEmail={shopOwnerSession?.email || ''}
          userRole={shopOwnerSession ? 'shop_owner' : 'guest'}
          onClose={() => setSupportModalTab(null)}
        />
      </>
    );
  }

  return (
    <div className="min-h-dvh w-full overflow-x-clip app-canvas-surface text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Header */}
      <Header
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        activeOrder={activeOrder}
        onViewOrder={() => {
          if (activeOrder) {
            setActiveScreen('order_tracking');
          }
        }}
        onGoHome={() => {
          returnedToLandingRef.current = true;
          setShowSplash(true);
        }}
        canGoBack={currentRole === 'student' && activeScreen !== 'home'}
        onBack={() => {
          if (activeScreen === 'search_results') setActiveScreen('home');
          else if (activeScreen === 'shop_details') setActiveScreen('search_results');
          else if (activeScreen === 'upload') {
            if (!uploadBackHandlerRef.current?.()) {
              setActiveScreen('shop_details');
            }
          }
          else if (activeScreen === 'payment') setActiveScreen('upload');
          else if (activeScreen === 'delivery' || activeScreen === 'print_preview') setActiveScreen('upload');
          else if (activeScreen === 'order_tracking') setActiveScreen('home');
        }}
        userName={userProfile.name}
        isSignedIn={Boolean(authUser || userProfile.onboardingComplete)}
        shopOwnerName={shopOwnerSession?.name || ''}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenRecent={() => setShowPrintJobsModal(true)}
        onOpenStarred={() => handleDirectSearch('starred')}
        onOpenContact={() => setSupportModalTab('support')}
        onOpenSupport={() => setSupportModalTab('support')}
        onOpenPrivacy={() => setSupportModalTab('privacy')}
        onOpenRegisterShop={handleOpenRegisterShopPage}
        onOpenSavedPreferences={() => setShowSavedPreferencesModal(true)}
        onOpenQueue={() =>
          document.getElementById('shop-live-queue')?.scrollIntoView({ behavior: 'smooth' })
        }
        onSearchQuery={() => handleDirectSearch('all')}
        onRequestLogout={() =>
          setConfirmModal({
            mode: 'logout',
            role: currentRole === 'shop_owner' ? 'shop_owner' : 'student',
          })
        }
        onRequestDeleteShop={handleRequestDeleteShop}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
      />

      {/* Main Content Area — Full Viewport Width with crisp clearance below fixed header */}
      <main
        className={`flex-1 w-full px-3 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 ${
          activeOrder && activeScreen !== 'order_tracking'
            ? 'pb-[calc(6rem+env(safe-area-inset-bottom,0px))]'
            : 'pb-[max(2rem,env(safe-area-inset-bottom,0px))] lg:pb-10'
        }`}
      >
        {/* Role Switch Loading Surface */}
        {roleLoading ? (
          <motion.div
            key="role-switch-loader"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full space-y-6"
          >
            <div className="relative overflow-hidden rounded-lg border border-sky-300/35 dark:border-sky-400/20 bg-blue-loader-surface min-h-[260px] flex flex-col items-center justify-center p-8 text-center">
              <div className="blue-loader-sweep pointer-events-none absolute inset-0" />
              <div className="relative z-10 flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-lg bg-white/85 dark:bg-[#0d1c26]/85 border border-teal-400/40 shadow-[0_0_32px_rgba(20,184,166,0.35)] flex items-center justify-center">
                  {roleLoadingTarget === 'shop_owner' ? (
                    <Store className="w-7 h-7 text-teal-600 dark:text-teal-300 animate-pulse" />
                  ) : (
                    <GraduationCap className="w-7 h-7 text-sky-600 dark:text-sky-300 animate-pulse" />
                  )}
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {roleLoadingTarget === 'shop_owner'
                      ? 'Preparing Shop OS Workspace…'
                      : 'Returning to Student Portal…'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75">
                    {roleLoadingTarget === 'shop_owner'
                      ? 'Syncing rack trays, escrow channels, and live queue controls'
                      : 'Restoring your campus print presets and nearby shops'}
                  </p>
                </div>
                <div className="w-56 h-1.5 rounded-full bg-slate-300/55 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
                    className="h-full w-1/2 rounded-full bg-gradient-to-r from-sky-400 via-teal-400 to-emerald-400"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-lg bg-white/65 dark:bg-[#0e1820]/65 border border-slate-200/70 dark:border-slate-800/80 animate-pulse"
                />
              ))}
            </div>
          </motion.div>
        ) : currentRole === 'shop_owner' && shopOwnerSession ? (
          <ShopOwnerDashboard
            shopName={
              shops.find((s) => s.id === (shopOwnerSession?.shopId || userProfile.registeredShopId))?.name ||
              (shopOwnerSession?.isDemo ? RVCE_REAL_SHOPS[0].name : selectedShop?.name) ||
              RVCE_REAL_SHOPS[0].name
            }
            shopAddress={
              shops.find((s) => s.id === (shopOwnerSession?.shopId || userProfile.registeredShopId))?.address ||
              (shopOwnerSession?.isDemo ? RVCE_REAL_SHOPS[0].address : selectedShop?.address) ||
              RVCE_REAL_SHOPS[0].address
            }
            shopId={shopOwnerSession?.shopId}
            sessionToken={shopOwnerSession?.sessionToken}
            isDemoMode={Boolean(shopOwnerSession?.isDemo)}
            isPublicMode={IS_PRODUCTION_MODE}
            canDeleteAccount={!shopOwnerSession?.isDemo && Boolean(shopOwnerSession)}
            onBackToStudent={() => handleRoleChange('student')}
            onRequestLogout={() => setConfirmModal({ mode: 'logout', role: 'shop_owner' })}
            onRequestDeleteAccount={handleRequestDeleteShop}
            onOrderUpdated={(orderId, patch) => handlePatchOrder(orderId, patch)}
          />
        ) : (
          /* Role View 2: Student Application Flows */
          <MotionConfig reducedMotion="user">
            <div className="w-full">
              <AnimatePresence mode="wait">
                {/* Screen 1: Home View */}
                {activeScreen === 'home' && (
                  <motion.div
                    key="student-home"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14, transition: { duration: 0.16, ease: 'easeIn' } }}
                    transition={{ duration: 0.24, ease: 'easeOut' }}
                    className="space-y-5"
                  >
                    {bundleOrders.length > 0 && (
                      <div className="w-full rounded-lg border border-sky-400/50 bg-sky-50/90 dark:bg-sky-950/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-sky-100 tabular-nums">
                          {bundleOrders.length}{' '}
                          {bundleOrders.length === 1 ? 'paid print' : 'paid prints'} saved in your Quick Commerce delivery bundle. Configure another print or dispatch now.
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveOrder(bundleOrders[bundleOrders.length - 1]);
                            setPostPayStepOverride('qc_bundle');
                            setActiveScreen('order_tracking');
                          }}
                          className="px-3.5 py-1.5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          View Bundle ({bundleOrders.length}) →
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
                    {/* Left 7 Columns: Print Preferences Deck */}
                    <div className="lg:col-span-7">
                      <HeroPreferencesCard
                        preferences={preferences}
                        onChangePreferences={setPreferences}
                        onFindShop={handleFindShopWithPreferences}
                        onSavePreference={() => handleSaveCurrentPreference()}
                        onDirectSearch={() => handleDirectSearch('all')}
                        onViewRecent={() => setShowPrintJobsModal(true)}
                        onViewStarred={() => handleDirectSearch('starred')}
                        userName={userProfile.name.split(' ')[0]}
                        isAddPhotoMode={isAddPhotoMode}
                        onAddPrint={() => {
                          if (!IS_PRODUCTION_MODE) {
                            setPhotoItems((prev) => [
                              ...prev,
                              {
                                id: `photo-spec-${Date.now()}`,
                                name: `Photo_${prev.length + 1}_${(preferences.photoSize || '4x6').toUpperCase()}.jpg`,
                                size: '1.8 MB',
                                previewUrl: prev.length % 2 === 0 ? demoPhotoCampus : demoPhotoArch,
                                preferences: { ...preferences, printType: 'photo' },
                              },
                            ]);
                          }
                          setIsAddPhotoMode(false);
                          setActiveScreen('upload');
                          window.scrollTo({ top: 0, behavior: 'auto' });
                        }}
                        onCancelAddPhoto={() => {
                          setIsAddPhotoMode(false);
                          setActiveScreen('upload');
                        }}
                      />
                    </div>

                    {/* Right 5 Columns: AI Recommendations Presets */}
                    <div className="lg:col-span-5">
                      <ImpactWidget
                        recentOrders={recentOrders}
                        onApplyPresetAndFindShop={handleApplyPresetAndFindShop}
                      />
                    </div>
                    </div>
                  </motion.div>
                )}

                {/* Screen 2 & Screen 3: Search Results View */}
                {activeScreen === 'search_results' && (
                  <motion.div
                    key="student-search-results"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: 8, transition: { duration: 0.14 } }}
                    transition={{ duration: 0.18 }}
                  >
                    <SearchResultsView
                      shops={shops}
                      preferences={preferences}
                      userLocation={userLocation}
                      onChangeUserLocation={handleChangeUserLocation}
                      isFilteredByPreferences={isFilteredSearch}
                      onChangePreferences={setPreferences}
                      onToggleFilteredSearch={setIsFilteredSearch}
                      searchTriggerKey={searchTriggerKey}
                      onSelectShop={handleSelectShop}
                      onBack={() => setActiveScreen('home')}
                      initialFilter={searchInitialFilter}
                    />
                  </motion.div>
                )}

                {/* Dedicated Shop Details & Order Summary Screen */}
                {activeScreen === 'shop_details' && (
                  <motion.div
                    key="student-shop-details"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8, transition: { duration: 0.14 } }}
                    transition={{ duration: 0.2 }}
                  >
                    <ShopDetailsView
                      shop={selectedShop}
                      preferences={preferences}
                      userLocation={userLocation}
                      onChangePreferences={setPreferences}
                      onProceedToUpload={() => {
                        setActiveScreen('upload');
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      onBack={() => setActiveScreen('search_results')}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

            {/* Screen 5: Separated Upload/Preview Flow — No AI Preflight for Photo or Poster */}
            {activeScreen === 'upload' &&
              (preferences.printType === 'photo' || preferences.printType === 'poster' ? (
                <MediaUploadPreviewView
                  mode={preferences.printType}
                  shop={selectedShop}
                  preferences={preferences}
                  photoItems={photoItems}
                  onChangePhotoItems={setPhotoItems}
                  onAddAnotherPhoto={() => {
                    setIsAddPhotoMode(true);
                    setPreferences((prev) => ({ ...prev, printType: 'photo' }));
                    setActiveScreen('home');
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  onProceedToPayment={(doc, updatedPrefs) => {
                    setActiveDoc(doc);
                    setPreferences(updatedPrefs);
                    setIsAddPhotoMode(false);
                    setActiveScreen('payment');
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  onBack={() => setActiveScreen('shop_details')}
                />
              ) : (
                <UploadPreFlightView
                  shop={selectedShop}
                  preferences={preferences}
                  initialSession={uploadSession}
                  onSessionChange={setUploadSession}
                  backActionRef={uploadBackHandlerRef}
                  onProceedToPayment={(doc, updatedPrefs, session) => {
                    setActiveDoc(doc);
                    setPreferences(updatedPrefs);
                    setUploadSession(session);
                    setActiveScreen('payment');
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  onBack={() => setActiveScreen('shop_details')}
                />
              ))}

            {/* Screen 6: Delivery Selection View (3 Options: Zero-Wait, Walk/Ride, Quick-Commerce) */}
            {activeScreen === 'delivery' && (
              <DeliverySelectView
                shop={selectedShop}
                doc={activeDoc}
                preferences={preferences}
                userLocation={userLocation}
                onProceedToPayment={handleProceedFromDeliveryToPreview}
                onOpenDirections={() => setShowDirectionsModal(true)}
                onBack={() => setActiveScreen('upload')}
              />
            )}

            {/* Pre-Payment Layout & Proofing Preview */}
            {activeScreen === 'print_preview' && (
              <PrintPreviewView
                shop={selectedShop}
                doc={activeDoc}
                preferences={preferences}
                deliveryMethod={deliveryMethod}
                onConfirmAndProceed={handleConfirmPreviewAndProceedToPayment}
                onBack={() => setActiveScreen('delivery')}
              />
            )}

            {/* Screen 7: Payment View & Post-Payment Fulfillment (Pickup vs Quick Commerce Bundle) */}
            {(activeScreen === 'payment' || activeScreen === 'order_tracking') && (
              <PaymentView
                shop={selectedShop}
                doc={activeDoc}
                preferences={preferences}
                userAddress={userProfile.deliveryAddress || userProfile.hostelRoom}
                userCoords={userLocation?.coords || userProfile.deliveryCoords}
                userName={userProfile.name || authUser?.displayName || 'Student'}
                userEmail={userProfile.email || authUser?.email || ''}
                isDemoStudent={isDemoStudent}
                ownerUserKey={activeUserOrderKey}
                isDarkMode={isDarkMode}
                onOrderCreated={handleOrderCreated}
                onBack={() => setActiveScreen('upload')}
                onGoHome={() => {
                  setPostPayStepOverride(undefined);
                  if (activeOrder?.status === 'delivered' || activeOrder?.status === 'cancelled') {
                    setActiveOrder(null);
                  }
                  setActiveScreen('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                activeOrder={activeScreen === 'order_tracking' ? activeOrder : null}
                bundleOrders={bundleOrders}
                initialPostPayStep={activeScreen === 'order_tracking' ? postPayStepOverride : undefined}
                onAddAnotherPrint={handleAddAnotherPrint}
                onDispatchBundle={handleDispatchBundle}
                onCancelActiveOrder={handleCancelActiveOrder}
                onOrderCompleted={handleOrderCompleted}
                onSubmitReview={handleReviewSubmit}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onPatchOrder={handlePatchOrder}
                onUpdatePreferences={setPreferences}
              />
            )}
            </div>
          </MotionConfig>
        )}
      </main>

      {/* Campus Footer with Developer Credits & Support Links */}
      <div id="campus-footer">
        <Footer
          onOpenContact={() => setSupportModalTab('support')}
          onOpenSupport={() => setSupportModalTab('support')}
          onOpenPrivacy={() => setSupportModalTab('privacy')}
          onOpenRegisterShop={handleOpenRegisterShopPage}
          onOpenStarred={() => handleDirectSearch('starred')}
          onOpenProfile={() => setShowProfileModal(true)}
        />
      </div>

      {/* Screen 4: Conditional Shop-First Preferences Modal */}
      {shopPreferencesModalOpen && pendingShopForPreferences && (
        <PreferencesModal
          shop={pendingShopForPreferences}
          currentPreferences={preferences}
          onSaveAndProceed={handleSaveShopPreferencesAndProceed}
          onClose={() => setShopPreferencesModalOpen(false)}
        />
      )}

      {/* User Profile Slide-Over Drawer */}
      <UserProfileModal
        isOpen={showProfileModal}
        profile={userProfile}
        onSaveProfile={(updated) => {
          setUserProfile(updated);
          if (authUser) {
            saveUserProfile(authUser.uid, updated).catch((e) =>
              console.warn('Firestore profile save warning:', e)
            );
          }
        }}
        onClose={() => setShowProfileModal(false)}
        orders={recentOrders}
        isSignedIn={Boolean(authUser)}
        hasAccount={Boolean(authUser || userProfile.onboardingComplete || studentSessionToken)}
        authEmail={authUser?.email}
        onSignInGoogle={() => {
          signInWithGoogle().catch((e) => console.warn('Google sign-in cancelled/failed:', e));
        }}
        onSignOut={() => {
          setConfirmModal({ mode: 'logout', role: 'student' });
        }}
        onRequestLogout={() => {
          setConfirmModal({ mode: 'logout', role: 'student' });
        }}
        onRequestDeleteAccount={() => {
          setConfirmModal({ mode: 'delete', role: 'student' });
        }}
      />

      {/* Logout / Permanent Account Deletion Confirmation Modal */}
      <ConfirmAccountModal
        isOpen={Boolean(confirmModal)}
        mode={confirmModal?.mode || 'logout'}
        roleLabel={confirmModal?.role === 'shop_owner' ? 'Shop Owner' : 'Student'}
        accountName={
          confirmModal?.role === 'shop_owner'
            ? shopOwnerSession?.name || 'Shop OS'
            : userProfile.name || authUser?.displayName || 'Student'
        }
        accountIdentifier={
          confirmModal?.role === 'shop_owner'
            ? shopOwnerSession?.email
            : authUser?.email || userProfile.email || userProfile.phone
        }
        onConfirm={async () => {
          if (!confirmModal) return;
          if (confirmModal.mode === 'delete') {
            await handleConfirmDeleteAccount(confirmModal.role);
          } else {
            await handleConfirmLogout(confirmModal.role);
          }
        }}
        onClose={() => setConfirmModal(null)}
      />

      {/* Role Selection Modal (Screen 0.5) */}
      <RoleSelectModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        onSelectRole={(role) => {
          handleRoleChange(role);
          setShowRoleModal(false);
        }}
      />

      {/* Directions Modal for Screen 6 */}
      {showDirectionsModal && (
        <DirectionsModal
          shop={selectedShop}
          userLocation={userLocation}
          onClose={() => setShowDirectionsModal(false)}
        />
      )}

      {/* Persistent Lower Order Status Dock (Student portal only) */}
      {currentRole === 'student' && activeOrder && activeScreen !== 'order_tracking' && (
        <OrderStatusDock
          order={activeOrder}
          onViewOrder={() => setActiveScreen('order_tracking')}
        />
      )}

      {/* Saved Preference Pop Toast Notification (bottom comment popping up) */}
      <SavedPreferenceToast
        show={Boolean(toastMessage)}
        message={toastMessage || 'Preference saved, click to view'}
        onView={() => {
          setToastMessage(null);
          setShowSavedPreferencesModal(true);
        }}
        onDismiss={() => setToastMessage(null)}
      />

      {/* Saved Preferences Drawer / Modal */}
      <SavedPreferencesModal
        isOpen={showSavedPreferencesModal}
        onClose={() => setShowSavedPreferencesModal(false)}
        savedPreferences={savedPreferences}
        onApplyPreference={handleApplyPreference}
        onApplyAndFindShop={handleApplyPresetAndFindShop}
        onDeletePreference={handleDeletePreference}
        onSaveCurrentAsPreference={(name) => handleSaveCurrentPreference(name)}
        currentPreferences={preferences}
      />

      {/* Dedicated Recent Print Jobs & Ongoing Orders Modal */}
      <PrintJobsModal
        isOpen={showPrintJobsModal}
        orders={recentOrders}
        onClose={() => setShowPrintJobsModal(false)}
        onTrackOrder={(order) => {
          setActiveOrder(order);
          const matchedShop = shops.find((s) => s.id === order.shopId);
          if (matchedShop) {
            setSelectedShop(matchedShop);
          }
          setPostPayStepOverride(
            order.deliveryMethod === 'quick_commerce' && order.deliveryFee > 0
              ? undefined
              : 'self_pickup_tracking'
          );
          setShowPrintJobsModal(false);
          setActiveScreen('order_tracking');
        }}
        onStartPrint={() => {
          setShowPrintJobsModal(false);
          setActiveScreen('home');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onSubmitReview={handleReviewSubmit}
      />

      {/* Post-Completion Home Feedback & Rating Popup (with × dismiss) */}
      <AnimatePresence>
        {currentRole === 'student' && feedbackOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => dismissFeedbackModal(feedbackOrder.id)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Order feedback and rating"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg"
            >
              <PostOrderRatingModal
                order={feedbackOrder}
                title="Order Complete · Share Feedback"
                onSubmitReview={(review) => handleReviewSubmit(feedbackOrder, review)}
                onDismiss={() => dismissFeedbackModal(feedbackOrder.id)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Customer Support & Privacy Policy Portal */}
      <SupportPrivacyModal
        isOpen={Boolean(supportModalTab)}
        initialTab={supportModalTab || 'support'}
        userName={
          currentRole === 'shop_owner'
            ? shopOwnerSession?.name || ''
            : userProfile.name || authUser?.displayName || ''
        }
        userEmail={
          currentRole === 'shop_owner'
            ? shopOwnerSession?.email || ''
            : authUser?.email || userProfile.email || ''
        }
        userRole={
          currentRole === 'shop_owner' && shopOwnerSession
            ? 'shop_owner'
            : authUser || userProfile.onboardingComplete
            ? 'student'
            : 'guest'
        }
        onClose={() => setSupportModalTab(null)}
      />
      {/* Shop OS Notice Banner (e.g. demo delete guard) */}
      <AnimatePresence>
        {shopNotice && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            role="status"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-white/95 dark:bg-[#0f1720]/95 backdrop-blur-md shadow-xl px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
          >
            <span>{shopNotice}</span>
            <button
              type="button"
              onClick={() => setShopNotice(null)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-bold text-xs cursor-pointer shrink-0"
              aria-label="Dismiss notice"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
