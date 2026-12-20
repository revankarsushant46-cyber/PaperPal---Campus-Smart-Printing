import React, { useState } from 'react';
import { Shop, PrintPreferences, PrintType, PaperFormat, BindingType } from '../types';
import { FileText, Palette, Image as ImageIcon, Sparkles, Minus, Plus, X, ArrowRight, Info } from 'lucide-react';

interface PreferencesModalProps {
  shop: Shop;
  currentPreferences: PrintPreferences;
  onSaveAndProceed: (updatedPreferences: PrintPreferences) => void;
  onClose: () => void;
}

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  shop,
  currentPreferences,
  onSaveAndProceed,
  onClose,
}) => {
  const [prefs, setPrefs] = useState<PrintPreferences>(() => {
    let initialType = currentPreferences.printType;
    let initialFormat = currentPreferences.format;

    // Constrain by shop hardware
    if (!shop.hasColor && (initialType === 'color' || initialType === 'photo')) {
      initialType = 'bw';
    }
    if (!shop.hasA3 && initialFormat === 'A3') {
      initialFormat = 'A4';
    }

    return {
      ...currentPreferences,
      printType: initialType,
      format: initialFormat,
    };
  });

  const printTypes: { id: PrintType; label: string; sub: string; icon: any; disabled: boolean; reason?: string }[] = [
    {
      id: 'bw',
      label: 'B&W',
      sub: `₹${shop.pricePerPageBw.toFixed(1)}/pg`,
      icon: FileText,
      disabled: false,
    },
    {
      id: 'color',
      label: 'Color',
      sub: shop.hasColor ? `₹${shop.pricePerPageColor.toFixed(1)}/pg` : 'Not available',
      icon: Palette,
      disabled: !shop.hasColor,
      reason: 'Shop is B&W only',
    },
    {
      id: 'photo',
      label: 'Photo',
      sub: shop.hasPhotoPaper ? 'Glossy 200gsm' : 'Not available',
      icon: ImageIcon,
      disabled: !shop.hasPhotoPaper,
      reason: 'No photo paper',
    },
    {
      id: 'poster',
      label: 'Poster',
      sub: shop.hasA3 ? 'Large Format' : 'Not available',
      icon: Sparkles,
      disabled: !shop.hasA3,
      reason: 'No A3 plotter',
    },
  ];

  const formats: { id: PaperFormat; disabled: boolean }[] = [
    { id: 'A4', disabled: false },
    { id: 'A3', disabled: !shop.hasA3 },
    { id: 'Letter', disabled: false },
  ];

  const bindings: { id: BindingType; label: string; disabled: boolean }[] = [
    { id: 'none', label: 'None', disabled: false },
    { id: 'staple', label: 'Corner Staple', disabled: false },
    { id: 'spiral', label: 'Spiral Binding', disabled: !shop.hasSpiral },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800/80 p-5 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto text-black dark:text-cyan-50">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b-2 border-black/10 dark:border-cyan-900/40 mb-4">
          <div>
            <div className="text-[10px] font-extrabold text-teal-800 dark:text-[#48e0d8] uppercase tracking-wider">
              Step 1 of 4 · Print Configuration
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white font-baloo">
              Printing at: {shop.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-cyan-200 mt-0.5">{shop.address}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border-2 border-black dark:border-cyan-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shop restriction note */}
        {(!shop.hasColor || !shop.hasA3) && (
          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200 mb-4">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Options adjusted to {shop.name}'s verified hardware capabilities.
            </span>
          </div>
        )}

        <div className="space-y-4">
          {/* Print Type */}
          <div>
            <label className="block text-xs font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1.5">
              Select Print Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {printTypes.map((t) => {
                const Icon = t.icon;
                const isSelected = prefs.printType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={t.disabled}
                    onClick={() => setPrefs({ ...prefs, printType: t.id })}
                    className={`p-3 rounded-2xl border-2 transition-all text-left flex items-start gap-2.5 cursor-pointer ${
                      t.disabled
                        ? 'opacity-40 bg-slate-100 dark:bg-zinc-800 border-slate-300 dark:border-zinc-700 cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#48e0d8] text-black border-black font-extrabold shadow-xs'
                        : 'bg-white dark:bg-[#0f2428] text-slate-900 dark:text-cyan-50 border-black dark:border-cyan-800 hover:bg-slate-50 dark:hover:bg-[#15343a]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0 stroke-[2.2] mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold font-baloo leading-tight">{t.label}</div>
                      <div className="text-[10px] text-slate-700 dark:text-cyan-200 truncate">
                        {t.disabled ? t.reason : t.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Format */}
          <div>
            <label className="block text-xs font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1.5">
              Paper Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {formats.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  disabled={fmt.disabled}
                  onClick={() => setPrefs({ ...prefs, format: fmt.id })}
                  className={`py-2 text-xs font-bold rounded-xl border-2 transition-all cursor-pointer ${
                    fmt.disabled
                      ? 'opacity-35 bg-slate-100 dark:bg-zinc-800 border-slate-300 dark:border-zinc-700 cursor-not-allowed'
                      : prefs.format === fmt.id
                      ? 'bg-[#48e0d8] text-black border-black font-extrabold shadow-xs'
                      : 'bg-white dark:bg-[#0f2428] text-slate-800 dark:text-cyan-100 border-black dark:border-cyan-800 hover:bg-slate-50 dark:hover:bg-[#15343a]'
                  }`}
                >
                  {fmt.id} {fmt.disabled && '(N/A)'}
                </button>
              ))}
            </div>
          </div>

          {/* Copies & Binding in 2 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Copies */}
            <div className="p-3 rounded-2xl border-2 border-black dark:border-cyan-800/80 bg-slate-50 dark:bg-[#08181b]">
              <label className="block text-[11px] font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1.5">
                Number of Copies
              </label>
              <div className="flex items-center justify-between bg-white dark:bg-[#0b1c20] rounded-xl border border-black dark:border-cyan-700 p-1">
                <button
                  type="button"
                  onClick={() => setPrefs({ ...prefs, copies: Math.max(1, prefs.copies - 1) })}
                  disabled={prefs.copies <= 1}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white disabled:opacity-30 disabled:cursor-not-allowed font-bold"
                  title="Decrease copies"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex items-center justify-center gap-1">
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={prefs.copies}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setPrefs({ ...prefs, copies: isNaN(val) ? 1 : Math.max(1, Math.min(999, val)) });
                    }}
                    className="w-14 text-center text-base font-extrabold font-baloo text-black dark:text-white focus:outline-hidden bg-slate-50 dark:bg-[#081518] rounded-lg py-0.5 border border-black/20 dark:border-cyan-800"
                    title="Type number of copies directly"
                  />
                  <span className="text-xs font-semibold text-slate-500 dark:text-cyan-200">
                    {prefs.copies === 1 ? 'copy' : 'copies'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPrefs({ ...prefs, copies: prefs.copies + 1 })}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950 text-black dark:text-white font-bold"
                  title="Increase copies"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Binding */}
            <div className="p-3 rounded-2xl border-2 border-black dark:border-cyan-800/80 bg-slate-50 dark:bg-[#08181b]">
              <label className="block text-[11px] font-bold text-black dark:text-cyan-100 uppercase tracking-wider mb-1.5">
                Binding Option
              </label>
              <select
                value={prefs.binding}
                onChange={(e) => setPrefs({ ...prefs, binding: e.target.value as BindingType })}
                className="w-full bg-white dark:bg-[#0b1c20] text-black dark:text-cyan-50 text-xs font-bold py-2.5 px-3 rounded-xl border border-black dark:border-cyan-700 focus:outline-hidden"
              >
                {bindings.map((b) => (
                  <option key={b.id} value={b.id} disabled={b.disabled}>
                    {b.label} {b.disabled ? '(Unavailable)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6 pt-4 border-t-2 border-black/10 dark:border-cyan-900/40 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full border-2 border-black dark:border-cyan-700 text-xs font-bold text-slate-700 dark:text-cyan-200 hover:text-black dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => onSaveAndProceed(prefs)}
            className="px-6 py-2.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-xs uppercase tracking-wider border-2 border-black btn-press hover:bg-[#3cd0c8] flex items-center gap-1.5 cursor-pointer font-baloo shadow-xs"
          >
            <span>PROCEED TO UPLOAD</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
