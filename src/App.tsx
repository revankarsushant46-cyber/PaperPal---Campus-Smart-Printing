/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserRole, PrintPreferences, Shop, UploadedDoc, Order, UserProfile, SavedPreference } from './types';
import { INITIAL_SHOPS } from './data/mockShops';
import { Header } from './components/Header';
import { SplashScreen } from './components/SplashScreen';
import { RoleSelectModal } from './components/RoleSelectModal';
import { HeroPreferencesCard } from './components/HeroPreferencesCard';
import { ImpactWidget } from './components/ImpactWidget';
import { ShopCard } from './components/ShopCard';
import { SearchResultsView } from './components/SearchResultsView';
import { PreferencesModal } from './components/PreferencesModal';
import { SavedPreferencesModal } from './components/SavedPreferencesModal';
import { OrderStatusDock } from './components/OrderStatusDock';
import { SavedPreferenceToast } from './components/SavedPreferenceToast';
import { UploadPreFlightView } from './components/UploadPreFlightView';
import { DeliverySelectView } from './components/DeliverySelectView';
import { PrintPreviewView } from './components/PrintPreviewView';
import { PaymentView } from './components/PaymentView';
import { ShopOwnerDashboard } from './components/ShopOwnerDashboard';
import { DirectionsModal } from './components/DirectionsModal';
import { UserProfileModal } from './components/UserProfileModal';
import { RegisterShopModal } from './components/RegisterShopModal';
import { Footer } from './components/Footer';
import { Search, Crown, ArrowRight, ShieldCheck, Zap } from 'lucide-react';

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
  // 'home' | 'search_results' | 'upload' | 'delivery' | 'print_preview' | 'payment' | 'order_tracking'
  const [activeScreen, setActiveScreen] = useState<
    'home' | 'search_results' | 'upload' | 'delivery' | 'print_preview' | 'payment' | 'order_tracking'
  >('home');

  // User Profile & Account State (Asks for Name & Contact Number)
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'Alex Verma',
    phone: '+91 98765 43210',
    email: 'alex.verma@campus.edu',
    rollNumber: '2024CSB1042',
    hostelRoom: 'Hostel Quad 4, Room 218',
    hasRegisteredShop: false,
  });

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showRegisterShopModal, setShowRegisterShopModal] = useState(false);

  // Dark Mode Theme State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('paperpal_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('paperpal_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('paperpal_theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  // Print Preferences State
  const [preferences, setPreferences] = useState<PrintPreferences>({
    printType: 'bw',
    format: 'A4',
    binding: 'staple',
    copies: 1,
    pageCount: 14,
    isBulkMode: false,
    isSensitive: false,
  });

  // Saved Preferences & Presets state (Persisted in localStorage)
  const [savedPreferences, setSavedPreferences] = useState<SavedPreference[]>(() => {
    try {
      const saved = localStorage.getItem('paperpal_saved_presets');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to parse saved presets:', e);
    }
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
      `${preferences.format} · ${preferences.printType.toUpperCase()} (${preferences.copies} ${preferences.copies === 1 ? 'copy' : 'copies'})`;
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
  };

  const handleApplyPreference = (newPrefs: PrintPreferences) => {
    setPreferences(newPrefs);
  };

  const handleApplyPresetAndFindShop = (presetPrefs: PrintPreferences) => {
    setPreferences(presetPrefs);
    setIsFilteredSearch(true);
    setSearchInitialFilter('all');
    setActiveScreen('search_results');
  };

  // Flow State
  const [shops, setShops] = useState<Shop[]>(INITIAL_SHOPS);
  const [selectedShop, setSelectedShop] = useState<Shop>(INITIAL_SHOPS[0]);
  const [isFilteredSearch, setIsFilteredSearch] = useState(false);
  const [searchInitialFilter, setSearchInitialFilter] = useState<'all' | 'recent' | 'starred'>('all');

  // Shop-aware conditional preferences modal (Screen 4 for shop-first path)
  const [shopPreferencesModalOpen, setShopPreferencesModalOpen] = useState(false);
  const [pendingShopForPreferences, setPendingShopForPreferences] = useState<Shop | null>(null);

  // Active uploaded document
  const [activeDoc, setActiveDoc] = useState<UploadedDoc>({
    id: 'doc-uploaded',
    name: 'Machine_Learning_Project_Report_v2.pdf',
    size: '2.4 MB',
    fileType: 'application/pdf',
    pageCount: 14,
    rotation: 0,
    croppedBorders: false,
    excludedPages: [],
  });

  // Delivery method choice
  const [deliveryMethod, setDeliveryMethod] = useState<'pickup' | 'quick_commerce'>('pickup');
  const [deliveryFee, setDeliveryFee] = useState(0);

  // Active Order & Directions Modal
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [showDirectionsModal, setShowDirectionsModal] = useState(false);

  // Fetch initial orders or sync from backend
  useEffect(() => {
    fetch('/api/orders')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Order[]) => {
        if (data && data.length > 0) {
          const pending = data.find((o) => o.status !== 'delivered' && o.status !== 'cancelled');
          if (pending) {
            setActiveOrder(pending);
          }
        }
      })
      .catch((e) => console.warn('Initial order check fallback:', e));
  }, []);

  // Safe role switcher: If student clicks Shop OS but hasn't registered a shop, prompt to add shop
  const handleRoleChange = (role: UserRole) => {
    if (role === 'shop_owner') {
      if (!userProfile.hasRegisteredShop) {
        setShowRegisterShopModal(true);
        return;
      }
    }
    setCurrentRole(role);
  };

  // Registering shop callback
  const handleRegisterShop = (shopData: Partial<Shop>) => {
    const newShopId = `shop-custom-${Date.now()}`;
    const newShop: Shop = {
      id: newShopId,
      name: shopData.name || 'My Campus Print Hub',
      address: shopData.address || 'Campus Commercial Center',
      distance: '90m',
      walkTime: '1 min walk',
      rating: 5.0,
      reviewCount: 1,
      image: INITIAL_SHOPS[0].image,
      hasA3: shopData.hasA3 ?? false,
      hasColor: shopData.hasColor ?? true,
      hasSpiral: shopData.hasSpiral ?? true,
      hasLamination: true,
      hasPhotoPaper: false,
      pricePerPageBw: shopData.pricePerPageBw || 1.5,
      pricePerPageColor: shopData.pricePerPageColor || 7.0,
      bulkPhotocopyPrice: shopData.bulkPhotocopyPrice || 0.8,
      queueLength: 0,
      isHighTraffic: false,
      specialistFor: ['bw'],
      specialties: ['Standard Xerox', 'Spiral'],
      openHours: shopData.openHours || '8:00 AM – 9:00 PM',
      rackCount: 12,
      phone: shopData.phone || userProfile.phone,
      whatsapp: shopData.whatsapp || userProfile.phone.replace(/[^0-9]/g, ''),
      mapsQuery: encodeURIComponent(shopData.name || 'Campus Commercial Center'),
    };

    setShops((prev) => [newShop, ...prev]);
    setSelectedShop(newShop);
    setUserProfile((prev) => ({
      ...prev,
      hasRegisteredShop: true,
      registeredShopId: newShopId,
    }));
    setCurrentRole('shop_owner');
  };

  const handleExploreDemoShop = () => {
    setUserProfile((prev) => ({
      ...prev,
      hasRegisteredShop: true,
      registeredShopId: INITIAL_SHOPS[0].id,
    }));
    setCurrentRole('shop_owner');
    setShowRegisterShopModal(false);
  };

  // Path A: Preferences First ("FIND SHOP")
  const handleFindShopWithPreferences = () => {
    setIsFilteredSearch(true);
    setSearchInitialFilter('all');
    setActiveScreen('search_results');
  };

  // Path B: Browse / Direct Search All ("SEARCH")
  const handleDirectSearch = (filter: 'all' | 'recent' | 'starred' = 'all') => {
    setIsFilteredSearch(false);
    setSearchInitialFilter(filter);
    setActiveScreen('search_results');
  };

  // Selecting a shop from either path
  const handleSelectShop = (shop: Shop) => {
    setSelectedShop(shop);

    if (isFilteredSearch) {
      setActiveScreen('upload');
    } else {
      setPendingShopForPreferences(shop);
      setShopPreferencesModalOpen(true);
    }
  };

  // Once shop-first preferences step is submitted
  const handleSaveShopPreferencesAndProceed = (updatedPrefs: PrintPreferences) => {
    setPreferences(updatedPrefs);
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
    setActiveScreen('order_tracking');
  };

  // Handle post-order review submission
  const handleReviewSubmit = async (review: { rating: number; comment?: string; tags?: string[] }) => {
    if (!activeOrder) return;

    try {
      await fetch(`/api/shops/${activeOrder.shopId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: activeOrder.id,
          userName: activeOrder.userName,
          ...review,
        }),
      });

      // Dynamically enhance shop rating, review count, and specialist status
      setShops((prev) =>
        prev.map((s) => {
          if (s.id === activeOrder.shopId) {
            const newCount = s.reviewCount + 1;
            const newRating = Number(((s.rating * s.reviewCount + review.rating) / newCount).toFixed(1));
            const updatedSpecialistFor = [...(s.specialistFor || [])];
            if (!updatedSpecialistFor.includes(activeOrder.preferences.printType)) {
              updatedSpecialistFor.push(activeOrder.preferences.printType);
            }
            return {
              ...s,
              reviewCount: newCount,
              rating: newRating,
              specialistFor: updatedSpecialistFor,
            };
          }
          return s;
        })
      );

      // Update active order state
      setActiveOrder((prev) =>
        prev
          ? {
              ...prev,
              isReviewed: true,
              rating: review.rating,
              reviewComment: review.comment,
            }
          : null
      );
    } catch (e) {
      console.warn('Review submit fallback:', e);
    }
  };

  // Update order status (for quick prototype simulation)
  const handleUpdateOrderStatus = async (orderId: string, status: any) => {
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (activeOrder && activeOrder.id === orderId) {
        setActiveOrder({ ...activeOrder, status });
      }
    } catch (e) {
      if (activeOrder) {
        setActiveOrder({ ...activeOrder, status });
      }
    }
  };

  // Cancel order flow
  const handleCancelActiveOrder = async (orderId: string) => {
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      if (activeOrder && activeOrder.id === orderId) {
        setActiveOrder({ ...activeOrder, status: 'cancelled' });
      }
    } catch (e) {
      if (activeOrder) {
        setActiveOrder({ ...activeOrder, status: 'cancelled' });
      }
    }
  };

  // Render Splash Screen (Screen 0)
  if (showSplash) {
    return (
      <SplashScreen
        onStart={() => setShowSplash(false)}
        onSelectRole={(role) => {
          if (role === 'shop_owner' && !userProfile.hasRegisteredShop) {
            setShowSplash(false);
            setShowRegisterShopModal(true);
          } else {
            setCurrentRole(role);
            setShowSplash(false);
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#f4f7f8] dark:bg-[#0a1116] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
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
        onGoHome={() => setActiveScreen('home')}
        canGoBack={activeScreen !== 'home'}
        onBack={() => {
          if (activeScreen === 'search_results') setActiveScreen('home');
          else if (activeScreen === 'upload') setActiveScreen(isFilteredSearch ? 'search_results' : 'home');
          else if (activeScreen === 'delivery') setActiveScreen('upload');
          else if (activeScreen === 'print_preview') setActiveScreen('delivery');
          else if (activeScreen === 'payment') setActiveScreen('print_preview');
          else if (activeScreen === 'order_tracking') setActiveScreen('home');
        }}
        userName={userProfile.name}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenRecent={() => handleDirectSearch('recent')}
        onOpenStarred={() => handleDirectSearch('starred')}
        onOpenContact={() => {
          const el = document.getElementById('campus-footer');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenRegisterShop={() => setShowRegisterShopModal(true)}
        onOpenSavedPreferences={() => setShowSavedPreferencesModal(true)}
        onSearchQuery={() => handleDirectSearch('all')}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
      />

      {/* Main Content Area — Full Viewport Width */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 pt-22 pb-6 lg:pt-24 lg:pb-8">
        {/* Role View 1: Shop Owner OS Dashboard (Screen 8) */}
        {currentRole === 'shop_owner' ? (
          <ShopOwnerDashboard onBackToStudent={() => setCurrentRole('student')} />
        ) : (
          /* Role View 2: Student Application Flows */
          <div className="w-full">
            {/* Screen 1: Home View */}
            {activeScreen === 'home' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
                {/* Left 7 Columns: Hero Preferences Card + Impact Widget */}
                <div className="lg:col-span-7 space-y-6">
                  <HeroPreferencesCard
                    preferences={preferences}
                    onChangePreferences={setPreferences}
                    onFindShop={handleFindShopWithPreferences}
                    onSavePreference={() => handleSaveCurrentPreference()}
                    onDirectSearch={() => handleDirectSearch('all')}
                    onViewRecent={() => handleDirectSearch('recent')}
                    onViewStarred={() => handleDirectSearch('starred')}
                    userName={userProfile.name.split(' ')[0]}
                  />

                  <ImpactWidget
                    onApplyPresetAndFindShop={handleApplyPresetAndFindShop}
                    pagesSaved={148}
                    rupeesSaved={420}
                  />
                </div>

                {/* Right 5 Columns: Featured campus shops */}
                <div className="lg:col-span-5 space-y-6">
                  <section className="bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
                    <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800/80">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                            Campus Print Hubs
                          </h2>
                          <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Live queue estimates & verified hardware
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDirectSearch('all')}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Search</span>
                      </button>
                    </div>

                    <div className="space-y-3.5">
                      {shops.slice(0, 3).map((shop) => (
                        <ShopCard
                          key={shop.id}
                          shop={shop}
                          preferences={preferences}
                          onSelect={handleSelectShop}
                          showSpecialistBadge={shop.specialistFor?.includes(preferences.printType)}
                        />
                      ))}
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-center">
                      <button
                        type="button"
                        onClick={() => handleDirectSearch('all')}
                        className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span>View all {shops.length} campus print hubs</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </section>

                  {/* Campus Quick Trust Banner */}
                  <div className="p-5 rounded-lg bg-white dark:bg-[#101920] border border-slate-200 dark:border-slate-800 shadow-xs flex items-start gap-4">
                    <div className="w-10 h-10 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      <span className="font-semibold text-slate-900 dark:text-white block text-sm mb-0.5">
                        Zero-Wait Campus Racks
                      </span>
                      Skip queue lines between lectures. Collect printed documents in 30 seconds from your assigned numbered rack.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Screen 2 & Screen 3: Search Results View */}
            {activeScreen === 'search_results' && (
              <SearchResultsView
                shops={shops}
                preferences={preferences}
                isFilteredByPreferences={isFilteredSearch}
                onSelectShop={handleSelectShop}
                onBack={() => setActiveScreen('home')}
                initialFilter={searchInitialFilter}
              />
            )}

            {/* Screen 5: Upload & AI Pre-flight View */}
            {activeScreen === 'upload' && (
              <UploadPreFlightView
                shop={selectedShop}
                preferences={preferences}
                onUpdatePreferences={setPreferences}
                onProceedToDelivery={handleProceedToDelivery}
                onOpenPreview={() => setActiveScreen('print_preview')}
                onCancelOrderFlow={() => setActiveScreen('home')}
                onBack={() => setActiveScreen(isFilteredSearch ? 'search_results' : 'home')}
              />
            )}

            {/* Screen 6: Delivery Selection View (3 Options: Zero-Wait, Walk/Ride, Quick-Commerce) */}
            {activeScreen === 'delivery' && (
              <DeliverySelectView
                shop={selectedShop}
                doc={activeDoc}
                preferences={preferences}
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

            {/* Screen 7: Payment View & Live Order Tracking */}
            {(activeScreen === 'payment' || activeScreen === 'order_tracking') && (
              <PaymentView
                shop={selectedShop}
                doc={activeDoc}
                preferences={preferences}
                deliveryMethod={deliveryMethod}
                deliveryFee={deliveryFee}
                onOrderCreated={handleOrderCreated}
                onBack={() => setActiveScreen('print_preview')}
                onGoHome={() => setActiveScreen('home')}
                activeOrder={activeScreen === 'order_tracking' ? activeOrder : null}
                onCancelActiveOrder={handleCancelActiveOrder}
                onSubmitReview={handleReviewSubmit}
                onUpdateOrderStatus={handleUpdateOrderStatus}
              />
            )}
          </div>
        )}
      </main>

      {/* Campus Footer with Developer Credits & Support Links */}
      <div id="campus-footer">
        <Footer
          onOpenContact={() => {
            const el = document.getElementById('campus-footer');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onOpenRegisterShop={() => setShowRegisterShopModal(true)}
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

      {/* User Profile & Account Setup Modal */}
      {showProfileModal && (
        <UserProfileModal
          profile={userProfile}
          onSaveProfile={(updated) => setUserProfile(updated)}
          onClose={() => setShowProfileModal(false)}
          orders={activeOrder ? [activeOrder] : []}
          isDarkMode={isDarkMode}
          onToggleTheme={toggleTheme}
        />
      )}

      {/* Register Campus Shop Modal (Prompted if student clicks Shop OS) */}
      <RegisterShopModal
        isOpen={showRegisterShopModal}
        onClose={() => setShowRegisterShopModal(false)}
        onRegisterShop={handleRegisterShop}
        onExploreDemoShop={handleExploreDemoShop}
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
          onClose={() => setShowDirectionsModal(false)}
        />
      )}

      {/* Persistent Lower Order Status Dock (Always visible when active order exists) */}
      {activeOrder && activeScreen !== 'order_tracking' && (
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
    </div>
  );
}
