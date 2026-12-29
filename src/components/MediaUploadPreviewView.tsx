import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import type { Shop, PrintPreferences, UploadedDoc, PhotoBundleItem } from '../types';
import {
  formatPreferenceSummary,
  getPhotoSizeOption,
  getPhotoFinishOption,
  getPosterSizeOption,
  getPosterMaterialOption,
  getPosterFinishingOption,
} from '../utils/printOptions';
import {
  calculatePrintEstimate,
  formatRupees,
  formatUnitRate,
  getPerCopyAddonFee,
} from '../utils/pricing';
import demoEventPoster from '../assets/images/demo_event_poster_1798382006471.jpg';
import demoPhotoCampus from '../assets/images/demo_photo_campus_1798382007807.jpg';
import demoPhotoArch from '../assets/images/demo_photo_arch_1798382007288.jpg';
import { IS_DEV_MODE } from '../utils/envConfig';
import {
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  Image as ImageIcon,
  Plus,
  Minus,
  Trash2,
  RotateCw,
  Ruler,
  Layers,
  CheckCircle2,
  Maximize2,
  Sparkles,
} from 'lucide-react';

interface MediaUploadPreviewViewProps {
  mode: 'photo' | 'poster';
  shop: Shop;
  preferences: PrintPreferences;
  photoItems: PhotoBundleItem[];
  onChangePhotoItems: (items: PhotoBundleItem[]) => void;
  onAddAnotherPhoto: () => void;
  onProceedToPayment: (doc: UploadedDoc, prefs: PrintPreferences) => void;
  onBack: () => void;
}

const DEMO_PHOTOS = [
  {
    id: 'demo-photo-campus',
    name: 'Campus_Courtyard_GoldenHour.jpg',
    size: '2.4 MB',
    previewUrl: demoPhotoCampus,
    label: 'Campus Courtyard',
  },
  {
    id: 'demo-photo-coast',
    name: 'Coastal_Boardwalk_Travel.jpg',
    size: '1.9 MB',
    previewUrl: demoPhotoArch,
    label: 'Coastal Boardwalk',
  },
];

export const MediaUploadPreviewView: React.FC<MediaUploadPreviewViewProps> = ({
  mode,
  shop,
  preferences,
  photoItems,
  onChangePhotoItems,
  onAddAnotherPhoto,
  onProceedToPayment,
  onBack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Poster single-file state
  const [posterDoc, setPosterDoc] = useState<{
    name: string;
    size: string;
    previewUrl: string;
    rotation: number;
  } | null>(null);
  const [showBleedGuide, setShowBleedGuide] = useState(true);
  const [photoRotationMap, setPhotoRotationMap] = useState<Record<string, number>>({});
  const [posterCopies, setPosterCopies] = useState<number>(() => Math.max(1, preferences.copies || 1));

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const photoSizeMeta = getPhotoSizeOption(preferences.photoSize);
  const photoFinishMeta = getPhotoFinishOption(preferences.photoFinish);
  const posterSizeMeta = getPosterSizeOption(preferences.posterSize);
  const posterMatMeta = getPosterMaterialOption(preferences.posterMaterial);
  const posterFinMeta = getPosterFinishingOption(preferences.posterFinishing);

  const handlePhotoFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const additions: PhotoBundleItem[] = [];
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      additions.push({
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`,
        previewUrl: url,
        preferences: { ...preferences },
      });
    });
    if (additions.length > 0) {
      onChangePhotoItems([...photoItems, ...additions]);
    }
  };

  const handleAddDemoPhoto = (sample: (typeof DEMO_PHOTOS)[number]) => {
    const newItem: PhotoBundleItem = {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: sample.name,
      size: sample.size,
      previewUrl: sample.previewUrl,
      preferences: { ...preferences },
    };
    onChangePhotoItems([...photoItems, newItem]);
  };

  const handleRemovePhoto = (id: string) => {
    onChangePhotoItems(photoItems.filter((item) => item.id !== id));
  };

  const handleRotatePhoto = (id: string) => {
    setPhotoRotationMap((prev) => ({
      ...prev,
      [id]: ((prev[id] || 0) + 90) % 360,
    }));
  };

  const handleUpdatePhotoCopies = (id: string, nextCopies: number) => {
    const safeCopies = Math.max(1, Math.min(999, nextCopies));
    onChangePhotoItems(
      photoItems.map((item) =>
        item.id === id
          ? { ...item, preferences: { ...item.preferences, copies: safeCopies, isBulkMode: false } }
          : item
      )
    );
  };

  const handlePosterFile = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPosterDoc({
      name: file.name,
      size: `${Math.max(0.2, file.size / (1024 * 1024)).toFixed(1)} MB`,
      previewUrl: url,
      rotation: 0,
    });
  };

  const handleLoadDemoPoster = () => {
    setPosterDoc({
      name: 'Origami_TechFest_A3_Poster.jpg',
      size: '3.6 MB',
      previewUrl: demoEventPoster,
      rotation: 0,
    });
  };

  const handleContinuePhoto = () => {
    if (photoItems.length === 0) return;
    const totalCopies = photoItems.reduce((sum, item) => sum + (item.preferences.copies || 1), 0);
    const bundledDoc: UploadedDoc = {
      id: `photo-bundle-${Date.now()}`,
      name:
        photoItems.length === 1
          ? photoItems[0].name
          : `${photoItems.length} Photo Prints Bundle`,
      size: `${photoItems.length} image${photoItems.length === 1 ? '' : 's'}`,
      fileType: 'image/jpeg',
      pageCount: photoItems.length,
      previewUrl: photoItems[0].previewUrl,
      rotation: 0,
      croppedBorders: false,
      excludedPages: [],
      photoItems,
    };
    onProceedToPayment(bundledDoc, {
      ...preferences,
      printType: 'photo',
      copies: Math.max(1, totalCopies),
      pageCount: 1,
    });
  };

  const handleContinuePoster = () => {
    if (!posterDoc) return;
    const uploaded: UploadedDoc = {
      id: `poster-${Date.now()}`,
      name: posterDoc.name,
      size: posterDoc.size,
      fileType: 'image/jpeg',
      pageCount: 1,
      previewUrl: posterDoc.previewUrl,
      rotation: posterDoc.rotation,
      croppedBorders: false,
      excludedPages: [],
    };
    onProceedToPayment(uploaded, {
      ...preferences,
      printType: 'poster',
      copies: Math.max(1, posterCopies),
      isBulkMode: false,
      pageCount: 1,
    });
  };

  // =========================================================================
  // PHOTO STUDIO FLOW (Images ONLY, Multi-photo bundle, NO AI Preflight)
  // =========================================================================
  if (mode === 'photo') {
    const isBwPhoto = preferences.photoColorMode === 'bw';
    const currentPhotoUnitEstimate = calculatePrintEstimate(shop, {
      ...preferences,
      printType: 'photo',
      copies: 1,
      isBulkMode: false,
    });
    const totalPhotoCopies = photoItems.reduce(
      (sum, item) => sum + Math.max(1, item.preferences.copies || 1),
      0
    );
    const totalPhotoPrice = photoItems.reduce((sum, item) => {
      const est = calculatePrintEstimate(shop, {
        ...item.preferences,
        printType: 'photo',
        copies: Math.max(1, item.preferences.copies || 1),
        isBulkMode: false,
      });
      return sum + est.totalPrice;
    }, 0);

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full space-y-6 pt-1"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            handlePhotoFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {shop.name}</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ImageIcon className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span className="font-semibold text-slate-900 dark:text-white">Photo Print Studio</span>
            <span>·</span>
            <span>{formatPreferenceSummary(preferences)}</span>
          </div>
        </div>

        {/* Main Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Cols: Photo Preview Gallery OR Upload Dropzone */}
          <div className="lg:col-span-8 space-y-4">
            {photoItems.length === 0 ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handlePhotoFiles(e.dataTransfer.files);
                }}
                className={`rounded-xl border-2 border-dashed p-10 sm:p-14 text-center transition-colors bg-white dark:bg-[#0e1820] ${
                  isDragging
                    ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <div className="w-14 h-14 mx-auto rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center text-teal-600 dark:text-teal-400 mb-4">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Upload photos to print
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
                  JPG, PNG, WEBP, or HEIC images only. You can add multiple photos with different sizes and finishes in one order.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-6 py-3 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>Choose Photo(s)</span>
                  </button>
                </div>

                {/* Quick Demo Photo Samples — Dev mode only */}
                {IS_DEV_MODE && (
                  <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                      Or try with a sample photo (Dev Only)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto">
                      {DEMO_PHOTOS.map((sample) => (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => handleAddDemoPhoto(sample)}
                          className="group rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-teal-500 bg-slate-50 dark:bg-[#091218] text-left cursor-pointer transition-all"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                            <img
                              src={sample.previewUrl}
                              alt={sample.label}
                              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                                isBwPhoto ? 'grayscale' : ''
                              }`}
                            />
                          </div>
                          <div className="px-3 py-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                              {sample.label}
                            </span>
                            <span className="text-[11px] text-teal-600 dark:text-teal-400 font-bold shrink-0">
                              + Use
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                      Photo Print Preview ({photoItems.length})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Direct photo print preview — no AI document scan needed.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-teal-500 bg-slate-50 dark:bg-[#091218] text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UploadCloud className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>Upload More</span>
                    </button>
                    <button
                      type="button"
                      onClick={onAddAnotherPhoto}
                      className="px-3.5 py-2 rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-400/70 dark:border-teal-500/60 text-teal-800 dark:text-teal-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Photo</span>
                    </button>
                  </div>
                </div>

                {/* Gallery of added photos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {photoItems.map((item, idx) => {
                    const itemSize = getPhotoSizeOption(item.preferences.photoSize);
                    const itemFinish = getPhotoFinishOption(item.preferences.photoFinish);
                    const isItemBw = item.preferences.photoColorMode === 'bw';
                    const rot = photoRotationMap[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200 dark:border-slate-700/80 overflow-hidden bg-slate-50 dark:bg-[#091218] flex flex-col"
                      >
                        <div className="aspect-[4/3] w-full bg-slate-200/70 dark:bg-slate-900 flex items-center justify-center overflow-hidden p-3">
                          <div className="w-full h-full bg-white p-1.5 shadow-md flex items-center justify-center overflow-hidden">
                            <img
                              src={item.previewUrl}
                              alt={item.name}
                              style={{ transform: `rotate(${rot}deg)` }}
                              className={`max-w-full max-h-full object-contain transition-transform duration-200 ${
                                isItemBw ? 'grayscale' : ''
                              }`}
                            />
                          </div>
                        </div>
                        <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                #{idx + 1} · {item.name}
                              </span>
                              <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 tabular-nums shrink-0">
                                {item.preferences.copies || 1}×
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {itemSize.label} ({itemSize.dimensions}) · {itemFinish.shortLabel} ·{' '}
                              {isItemBw ? 'B&W' : 'Color'}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800 gap-2">
                            {/* Per-photo Copies Stepper */}
                            <div className="inline-flex items-center gap-1 h-7 px-0.5 rounded-md bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-700">
                              <button
                                type="button"
                                aria-label={`Decrease copies for ${item.name}`}
                                disabled={(item.preferences.copies || 1) <= 1}
                                onClick={() =>
                                  handleUpdatePhotoCopies(item.id, (item.preferences.copies || 1) - 1)
                                }
                                className="w-6 h-6 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                aria-label={`Copies for ${item.name}`}
                                value={item.preferences.copies || 1}
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/[^0-9]/g, '');
                                  const parsed = parseInt(digits, 10);
                                  handleUpdatePhotoCopies(item.id, isNaN(parsed) ? 1 : parsed);
                                }}
                                className="w-7 text-center text-[11px] font-bold text-slate-900 dark:text-white bg-transparent focus:outline-hidden tabular-nums"
                              />
                              <button
                                type="button"
                                aria-label={`Increase copies for ${item.name}`}
                                onClick={() =>
                                  handleUpdatePhotoCopies(item.id, (item.preferences.copies || 1) + 1)
                                }
                                className="w-6 h-6 rounded flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleRotatePhoto(item.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer"
                              >
                                <RotateCw className="w-3 h-3" />
                                <span>Rotate</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(item.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Another Photo Tile with new preferences */}
                  <button
                    type="button"
                    onClick={onAddAnotherPhoto}
                    className="min-h-[210px] rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 dark:hover:border-teal-400 bg-slate-50/50 dark:bg-[#091218]/60 flex flex-col items-center justify-center p-6 text-center gap-2 cursor-pointer transition-colors group"
                  >
                    <div className="w-11 h-11 rounded-full bg-teal-50 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Plus className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      Add Photo
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[180px]">
                      Choose new size, finish, or tone on Home &amp; click Add Print
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right 4 Cols: Print Spec Summary & Continue */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] p-5 space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Photo Spec</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                {photoSizeMeta.label}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {photoSizeMeta.dimensions} · {photoFinishMeta.label} ·{' '}
                {isBwPhoto ? 'B&W Tone' : 'Color Tone'}
              </p>
            </div>

            <div className="space-y-2 text-xs border-y border-slate-100 dark:border-slate-800 py-4 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Print hub</span>
                <span className="font-semibold text-slate-900 dark:text-white">{shop.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Current spec rate</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatUnitRate(currentPhotoUnitEstimate.unitRate)} / photo
                  {getPerCopyAddonFee(preferences) > 0 ? ` (+₹${getPerCopyAddonFee(preferences)})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Photos × prints</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {photoItems.length} {photoItems.length === 1 ? 'photo' : 'photos'} · {totalPhotoCopies}{' '}
                  {totalPhotoCopies === 1 ? 'print' : 'prints'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Paper check</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Ready (No scan needed)
                </span>
              </div>
              {photoItems.length > 0 && (
                <div className="pt-2.5 mt-1 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">Final Total</span>
                  <span className="text-xl font-extrabold text-teal-700 dark:text-teal-400 leading-none">
                    {formatRupees(totalPhotoPrice)}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={photoItems.length === 0}
                onClick={handleContinuePhoto}
                className="w-full py-3.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 transition-colors"
              >
                <span>
                  {photoItems.length > 0
                    ? `Pay ${formatRupees(totalPhotoPrice)}`
                    : 'Continue to Payment'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {photoItems.length > 0 && (
                <button
                  type="button"
                  onClick={onAddAnotherPhoto}
                  className="w-full py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-teal-500 bg-slate-50 dark:bg-[#091218] text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Add Photo with Different Spec</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // =========================================================================
  // POSTER & BANNER STUDIO FLOW (Dedicated Demo File, Bleed Guide, NO AI Preflight)
  // =========================================================================
  const isBwPoster = preferences.posterColorMode === 'bw';
  const posterEstimate = calculatePrintEstimate(shop, {
    ...preferences,
    printType: 'poster',
    copies: Math.max(1, posterCopies),
    isBulkMode: false,
  });
  const posterAddonPerCopy = getPerCopyAddonFee(preferences);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full space-y-6 pt-1"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => {
          handlePosterFile(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#0e1820] border border-slate-200 dark:border-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {shop.name}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Ruler className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span className="font-semibold text-slate-900 dark:text-white">
            Poster &amp; Banner Proof
          </span>
          <span>·</span>
          <span>
            {posterSizeMeta.label} · {posterMatMeta.shortLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Poster Proof Canvas OR Upload Zone */}
        <div className="lg:col-span-8">
          {!posterDoc ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handlePosterFile(e.dataTransfer.files);
              }}
              className={`rounded-xl border-2 border-dashed p-10 sm:p-14 text-center transition-colors bg-white dark:bg-[#0e1820] ${
                isDragging
                  ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <div className="w-14 h-14 mx-auto rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 flex items-center justify-center text-teal-600 dark:text-teal-400 mb-4">
                <Maximize2 className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Upload your poster or banner artwork
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
                Check exact trim dimensions, material stock, and safe bleed margins before sending to the wide-format plotter. No AI spelling scan is run on artwork.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Choose Poster File</span>
                </button>
              </div>

              {/* Dedicated Poster Demo File — Dev mode only */}
              {IS_DEV_MODE && (
                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 max-w-sm mx-auto">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Or preview with our demo poster (Dev Only)
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadDemoPoster}
                    className="w-full group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-teal-500 bg-slate-50 dark:bg-[#091218] text-left cursor-pointer transition-all flex items-center gap-3.5 p-3"
                  >
                    <img
                      src={demoEventPoster}
                      alt="Demo Origami Festival Poster"
                      className={`w-16 h-20 object-cover rounded-md shrink-0 ${
                        isBwPoster ? 'grayscale' : ''
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        Origami_TechFest_A3_Poster.jpg
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        High-res demo artwork · {posterSizeMeta.dimensions}
                      </div>
                      <span className="inline-block mt-1.5 text-[11px] font-bold text-teal-600 dark:text-teal-400">
                        Load Poster Proof →
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] overflow-hidden">
              {/* Top Proof Toolbar */}
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-bold text-slate-900 dark:text-white truncate max-w-[260px]">
                  {posterDoc.name}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBleedGuide((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                      showBleedGuide
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 text-teal-700 dark:text-teal-300'
                        : 'bg-slate-50 dark:bg-[#091218] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Bleed &amp; Trim Guides
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPosterDoc((prev) =>
                        prev ? { ...prev, rotation: (prev.rotation + 90) % 360 } : prev
                      )
                    }
                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer"
                    aria-label="Rotate poster"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosterDoc(null)}
                    className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-500 hover:border-rose-400 text-[11px] font-semibold cursor-pointer"
                  >
                    Replace
                  </button>
                </div>
              </div>

              {/* Poster Visual Canvas */}
              <div className="p-6 sm:p-10 bg-slate-100 dark:bg-[#081016] flex items-center justify-center min-h-[420px]">
                <div className="relative inline-flex items-center justify-center bg-white dark:bg-slate-900 p-3 rounded shadow-2xl max-w-[380px] w-full">
                  <div className="relative w-full overflow-hidden rounded-xs">
                    <img
                      src={posterDoc.previewUrl}
                      alt={posterDoc.name}
                      style={{ transform: `rotate(${posterDoc.rotation}deg)` }}
                      className={`w-full h-auto object-contain transition-transform duration-200 ${
                        isBwPoster ? 'grayscale' : ''
                      }`}
                    />
                    {showBleedGuide && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-3 border-2 border-dashed border-cyan-300/90 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]"
                      >
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-[10px] font-bold text-cyan-300">
                          Safe Trim Zone
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Cols: Wide-Format Spec Summary */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1820] p-5 space-y-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              <Layers className="w-3.5 h-3.5" />
              <span>{posterSizeMeta.category === 'banner' ? 'Banner Proof' : 'Poster Proof'}</span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
              {posterSizeMeta.label}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {posterSizeMeta.dimensions} · {posterMatMeta.label}
            </p>
          </div>

          <div className="space-y-2 text-xs border-y border-slate-100 dark:border-slate-800 py-4 tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Material stock</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {posterMatMeta.shortLabel}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Finishing</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {posterFinMeta.label}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Color mode</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {isBwPoster ? 'Black & White' : 'Full Color'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Rate per piece</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatUnitRate(posterEstimate.unitRate)} / piece
              </span>
            </div>
            {posterAddonPerCopy > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Finishing fee</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  +₹{posterAddonPerCopy} / piece
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Preflight mode</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Direct Proof (No AI scan)
              </span>
            </div>
          </div>

          {/* Poster Copies Stepper */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Number of Pieces
            </label>
            <div className="flex items-center justify-between h-10 bg-slate-100 dark:bg-[#091218] rounded-lg border border-slate-200 dark:border-slate-700 px-1">
              <button
                type="button"
                aria-label="Decrease poster copies"
                disabled={posterCopies <= 1}
                onClick={() => setPosterCopies((prev) => Math.max(1, prev - 1))}
                className="w-8 h-8 rounded-md bg-white dark:bg-[#0e1820] border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label="Number of poster copies"
                  value={posterCopies}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^0-9]/g, '');
                    const parsed = parseInt(digits, 10);
                    setPosterCopies(isNaN(parsed) ? 1 : Math.max(1, Math.min(999, parsed)));
                  }}
                  className="w-11 text-center text-sm font-extrabold text-slate-900 dark:text-white bg-transparent focus:outline-hidden tabular-nums"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {posterCopies === 1 ? 'piece' : 'pieces'}
                </span>
              </div>
              <button
                type="button"
                aria-label="Increase poster copies"
                onClick={() => setPosterCopies((prev) => Math.min(999, prev + 1))}
                className="w-8 h-8 rounded-md bg-white dark:bg-[#0e1820] border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#091218] border border-slate-200/80 dark:border-slate-800 flex items-baseline justify-between tabular-nums">
            <span className="text-xs font-bold text-slate-900 dark:text-white">Final Total</span>
            <span className="text-xl font-extrabold text-teal-700 dark:text-teal-400 leading-none">
              {formatRupees(posterEstimate.totalPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={!posterDoc}
            onClick={handleContinuePoster}
            className="w-full py-3.5 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 transition-colors"
          >
            <span>
              {posterDoc ? `Pay ${formatRupees(posterEstimate.totalPrice)}` : 'Continue to Payment'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
