import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shop, PrintPreferences } from '../types';
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Footprints,
  Clock,
  Truck,
  Phone,
  MessageSquare,
  Navigation,
  Star,
  Crown,
  Check,
  Copy,
  FileText,
  Palette,
  Layers,
  BookOpen,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  calculatePrintEstimate,
  getShopReadyMinutes,
  getShopDeliveryMinutes,
  formatRupees,
} from '../utils/pricing';
import {
  getPhotoSizeOption,
  getPhotoFinishOption,
  getPhotoColorModeOption,
  getPosterSizeOption,
  getPosterMaterialOption,
  getPosterColorModeOption,
  getPosterFinishingOption,
  getAdditionalFeeLabel,
} from '../utils/printOptions';

interface ShopDetailsViewProps {
  shop: Shop;
  preferences: PrintPreferences;
  onChangePreferences?: (prefs: PrintPreferences) => void;
  onProceedToUpload: () => void;
  onBack: () => void;
}

const PRINT_TYPE_LABELS: Record<PrintPreferences['printType'], string> = {
  bw: 'B&W Standard',
  color: 'Color Laser',
  photo: 'Glossy / Photo',
  poster: 'Wide Poster',
};

const BINDING_LABELS: Record<PrintPreferences['binding'], string> = {
  none: 'No Binding',
  staple: 'Corner Staple',
  spiral: 'Spiral Bound',
};

export const ShopDetailsView: React.FC<ShopDetailsViewProps> = ({
  shop,
  preferences,
  onChangePreferences,
  onProceedToUpload,
  onBack,
}) => {
  const [copiedField, setCopiedField] = useState<'phone' | 'address' | null>(null);
  const [showBulkConfirmModal, setShowBulkConfirmModal] = useState(false);

  const estimate = calculatePrintEstimate(shop, preferences);
  const readyMins = getShopReadyMinutes(shop);
  const deliveryMins = getShopDeliveryMinutes(shop);
  const ratingPercent = Math.min(100, Math.max(0, (shop.rating / 5) * 100));

  const destinationQuery = encodeURIComponent(`${shop.name} ${shop.address}`);
  const mapsWalkingUrl = `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&travelmode=walking`;

  const copyText = (value: string, field: 'phone' | 'address') => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleBulkToggleClick = () => {
    if (!preferences.isBulkMode) {
      // Prompt user with quality notice before enabling Bulk Xerox Mode
      setShowBulkConfirmModal(true);
    } else {
      onChangePreferences?.({ ...preferences, isBulkMode: false });
    }
  };

  const confirmEnableBulk = () => {
    onChangePreferences?.({
      ...preferences,
      isBulkMode: true,
      copies: Math.max(2, preferences.copies),
    });
    setShowBulkConfirmModal(false);
  };

  let trafficLabel = `${shop.queueLength} jobs ahead`;
  let trafficClass = 'text-emerald-700 dark:text-emerald-400';
  if (shop.queueLength === 0) {
    trafficLabel = 'No wait right now';
  } else if (shop.queueLength >= 8) {
    trafficLabel = `High rush (${shop.queueLength} ahead)`;
    trafficClass = 'text-rose-600 dark:text-rose-400';
  } else if (shop.queueLength >= 4) {
    trafficLabel = `Moderate (${shop.queueLength} ahead)`;
    trafficClass = 'text-amber-600 dark:text-amber-400';
  }

  const hardwareItems = [
    { label: 'Color Laser', supported: shop.hasColor },
    { label: 'A3 Wide Format', supported: shop.hasA3 },
    { label: 'Spiral Binding', supported: shop.hasSpiral },
    { label: 'Lamination', supported: shop.hasLamination },
    { label: 'Photo Paper', supported: shop.hasPhotoPaper },
  ];

  return (
    <div className="w-full space-y-5">
      {/* Top breadcrumb/back bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/95 dark:bg-[#0f1920] border border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-600 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to matching shops</span>
        </button>

        <span className="text-xs font-medium text-slate-600 dark:text-slate-400 hidden sm:inline">
          Step 2 of 4 · Review shop &amp; order details
        </span>
      </div>

      {/* Main Two-Column Layout: Shop Details (Left) & Order Details (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
        {/* LEFT COLUMN: Complete Shop Information */}
        <div className="lg:col-span-7 space-y-5">
          <section className="overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f1920] shadow-[0_14px_36px_-22px_rgba(15,23,42,0.25)]">
            {/* Hero Shop Cover Image */}
            <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
              <img
                src={shop.image}
                alt={shop.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
              />

              {shop.featured && (
                <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/75 backdrop-blur-sm border border-white/15 text-xs font-semibold text-amber-300">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Featured Campus Hub</span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                    {shop.name}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-200 mt-1 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                    <span>Open · {shop.openHours}</span>
                  </p>
                </div>

                {/* Rating showcase over cover */}
                <div className="shrink-0 bg-slate-950/70 backdrop-blur-md border border-white/15 rounded-md px-3.5 py-2 text-right">
                  <div className="flex items-baseline justify-end gap-1.5">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400 self-center" />
                    <span className="text-2xl font-extrabold text-white tabular-nums leading-none">
                      {shop.rating.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-slate-300">/5</span>
                  </div>
                  <div className="w-20 h-1.5 mt-1.5 rounded-sm bg-white/20 overflow-hidden ml-auto">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-teal-400"
                      style={{ width: `${ratingPercent}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-200 mt-1 tabular-nums">
                    {shop.reviewCount} verified reviews
                  </div>
                </div>
              </div>
            </div>

            {/* Key Logistics Grid */}
            <div className="p-5 sm:p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-md bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>Location</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {shop.address}
                  </p>
                  <div className="flex items-center gap-3 pt-1">
                    <a
                      href={mapsWalkingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Open Google Maps</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(shop.address, 'address')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {copiedField === 'address' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-md bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Footprints className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Walking Distance</span>
                  </div>
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                      {shop.distance}
                    </span>
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      · {shop.walkTime}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {shop.rackCount} zero-wait numbered pickup racks available
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-md bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/60 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Pickup Ready Time</span>
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    ~{readyMins} mins
                  </div>
                  <p className={`text-xs font-semibold ${trafficClass}`}>
                    {trafficLabel}
                  </p>
                </div>

                <div className="p-4 rounded-md bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/60 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                    <Truck className="w-3.5 h-3.5" />
                    <span>Hostel Delivery Time</span>
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {deliveryMins}–{deliveryMins + 5} mins
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Delivered to hostel gate via campus runners
                  </p>
                </div>
              </div>

              {/* Ways to Contact */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  Ways to Contact
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {shop.phone ? (
                    <a
                      href={`tel:${shop.phone}`}
                      className="flex items-center gap-2.5 p-3 rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-600 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Call Shop
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {shop.phone}
                        </div>
                      </div>
                    </a>
                  ) : null}

                  {shop.whatsapp ? (
                    <a
                      href={`https://wa.me/${shop.whatsapp}?text=Hi%20${encodeURIComponent(shop.name)},%20inquiring%20about%20my%20print%20order%20on%20PaperPal.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 p-3 rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
                        <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          WhatsApp
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          Instant desk chat
                        </div>
                      </div>
                    </a>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => copyText(shop.phone || shop.address, 'phone')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 transition-colors cursor-pointer text-left"
                  >
                    <div className="w-8 h-8 rounded-md bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                      {copiedField === 'phone' ? (
                        <Check className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {copiedField === 'phone' ? 'Number Copied' : 'Copy Contact'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Save for pickup
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Hardware & Specialties */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                  Available Hardware &amp; Services
                </h2>
                <div className="flex flex-wrap gap-2">
                  {hardwareItems.map((item) => (
                    <span
                      key={item.label}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold ${
                        item.supported
                          ? 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800/70 text-teal-800 dark:text-teal-200'
                          : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 text-slate-400 line-through'
                      }`}
                    >
                      {item.supported && <Check className="w-3 h-3" />}
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
                {shop.specialties.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Specialties: <span className="font-medium text-slate-700 dark:text-slate-200">{shop.specialties.join(' · ')}</span>
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Clean Order Details Summary (Blue & Green icons only) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <section className="overflow-hidden rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f1920] shadow-[0_14px_36px_-22px_rgba(15,23,42,0.28)]">
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-teal-500 via-sky-500 to-teal-400"
            />

            <div className="p-5 sm:p-6 space-y-5">
              <div className="pb-4 border-b border-slate-100 dark:border-slate-800/80">
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Order Details
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Estimated summary for your selected preferences at {shop.name}
                </p>
              </div>

              {/* Selected Preferences Rows — Strictly Blue & Green icons */}
              <div className="space-y-3.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                    <Palette className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>Print type</span>
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {PRINT_TYPE_LABELS[preferences.printType]}
                  </span>
                </div>

                {preferences.printType === 'photo' ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Photo size</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {getPhotoSizeOption(preferences.photoSize).label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>Lamination &amp; tone</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {getPhotoFinishOption(preferences.photoFinish).shortLabel} ·{' '}
                        {getPhotoColorModeOption(preferences.photoColorMode).shortLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Copies</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {estimate.effectiveCopies}{' '}
                        {estimate.effectiveCopies === 1 ? 'print' : 'prints'}
                      </span>
                    </div>
                  </>
                ) : preferences.printType === 'poster' ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Size</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {getPosterSizeOption(preferences.posterSize).label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>Material</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {getPosterMaterialOption(preferences.posterMaterial).shortLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Tone &amp; finish</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {getPosterColorModeOption(preferences.posterColorMode).shortLabel} ·{' '}
                        {getPosterFinishingOption(preferences.posterFinishing).shortLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <Copy className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>Copies</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {estimate.effectiveCopies}{' '}
                        {estimate.effectiveCopies === 1 ? 'piece' : 'pieces'}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Paper format</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {preferences.format}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>Binding</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {BINDING_LABELS[preferences.binding]}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>Copies &amp; pages</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {estimate.effectiveCopies}{' '}
                        {estimate.effectiveCopies === 1 ? 'copy' : 'copies'} · {estimate.pageCount}{' '}
                        pgs
                      </span>
                    </div>

                    {/* Interactive Bulk Xerox Mode Toggle */}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                        <Copy className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>Bulk xerox mode</span>
                      </span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={preferences.isBulkMode}
                        aria-label="Toggle Bulk Xerox Mode"
                        onClick={handleBulkToggleClick}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
                          preferences.isBulkMode
                            ? 'bg-teal-600 dark:bg-teal-500 border-teal-600 dark:border-teal-400'
                            : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        <motion.span
                          layout
                          transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs ${
                            preferences.isBulkMode ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/65 border border-slate-200/80 dark:border-slate-800 space-y-2.5 text-sm tabular-nums">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span>Printing subtotal</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatRupees(estimate.standardTotal)}
                  </span>
                </div>

                {estimate.bulkDiscount > 0 && (
                  <div className="flex items-center justify-between text-teal-700 dark:text-teal-400">
                    <span>Bulk xerox savings</span>
                    <span className="font-semibold">
                      −{formatRupees(estimate.bulkDiscount)}
                    </span>
                  </div>
                )}

                {estimate.bindingFee > 0 && (
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span>{getAdditionalFeeLabel(preferences)}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      +{formatRupees(estimate.bindingFee)}
                    </span>
                  </div>
                )}

                <div className="pt-3 mt-1 border-t border-slate-200 dark:border-slate-700/80 flex items-baseline justify-between">
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white block">
                      Estimated Total
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Exact final count verified after PDF upload
                    </span>
                  </div>
                  <span className="text-3xl font-extrabold text-teal-700 dark:text-teal-400 tracking-tight leading-none">
                    {formatRupees(estimate.totalPrice)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onProceedToUpload}
                  className="w-full py-3.5 px-5 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-bold text-sm btn-press flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Continue to Upload Document</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onBack}
                  className="w-full py-2.5 px-4 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer transition-colors"
                >
                  Choose a Different Shop
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>
                  Escrow protected payment · Privacy envelope printing supported
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Bulk Xerox Mode Confirmation Popup */}
      <AnimatePresence>
        {showBulkConfirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setShowBulkConfirmModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-lg bg-white dark:bg-[#0f1920] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="h-1 w-full bg-gradient-to-r from-sky-500 via-teal-500 to-sky-400"
              />
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-md bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                      Enable Bulk Xerox Mode?
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      Enabling this will <span className="font-semibold text-slate-900 dark:text-white">only xerox the extra pages in black and white</span>, and it may not have the same consistent quality as standard laser printing.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-md bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200/80 dark:border-teal-800/60 text-xs text-teal-900 dark:text-teal-200">
                  Tip: Your first copy is still printed from the original file as the master copy, while subsequent copies are photocopied at the lower bulk rate.
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkConfirmModal(false)}
                    className="px-4 py-2 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmEnableBulk}
                    className="px-4 py-2 rounded-md bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
