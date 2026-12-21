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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
          <div>
            <div className="text-[11px] font-semibold text-teal-700 dark:text-[#2dd4bf] uppercase tracking-wider">
              Step 1 of 4 · Print Configuration
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              Printing at: {shop.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{shop.address}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300 cursor-pointer transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shop restriction note */}
        {(!shop.hasColor || !shop.hasA3) && (
          <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200 mb-4">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Options adjusted to {shop.name}'s verified hardware capabilities.
            </span>
          </div>
        )}

        <div className="space-y-5">
          {/* Print Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              Select Print Type
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {printTypes.map((t) => {
                const Icon = t.icon;
                const isSelected = prefs.printType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={t.disabled}
                    onClick={() => setPrefs({ ...prefs, printType: t.id })}
                    className={`p-3 rounded-md border transition-all text-left flex items-start gap-2.5 ${
                      t.disabled
                        ? 'opacity-45 bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                        : isSelected
                        ? 'bg-teal-50 dark:bg-teal-500/15 text-slate-900 dark:text-white border-teal-500 dark:border-[#2dd4bf] cursor-pointer'
                        : 'bg-white dark:bg-[#0b1318] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected && !t.disabled ? 'text-teal-600 dark:text-[#2dd4bf]' : 'text-slate-400'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-tight">{t.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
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
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              Paper Format
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-md bg-slate-100 dark:bg-[#0b1318] border border-slate-200/80 dark:border-slate-800">
              {formats.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  disabled={fmt.disabled}
                  onClick={() => setPrefs({ ...prefs, format: fmt.id })}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                    fmt.disabled
                      ? 'opacity-40 text-slate-400 cursor-not-allowed'
                      : prefs.format === fmt.id
                      ? 'bg-white dark:bg-[#16222b] text-slate-900 dark:text-white shadow-xs cursor-pointer'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer'
                  }`}
                >
                  {fmt.id} {fmt.disabled && '(N/A)'}
                </button>
              ))}
            </div>
          </div>

          {/* Copies & Binding in 2 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Copies */}
            <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1318]">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Number of Copies
              </label>
              <div className="flex items-center justify-between bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-700 p-1">
                <button
                  type="button"
                  onClick={() => setPrefs({ ...prefs, copies: Math.max(1, prefs.copies - 1) })}
                  disabled={prefs.copies <= 1}
                  className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Decrease copies"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex items-center justify-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={prefs.copies}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setPrefs({ ...prefs, copies: isNaN(val) ? 1 : Math.max(1, Math.min(999, val)) });
                    }}
                    className="w-12 text-center text-sm font-bold text-slate-900 dark:text-white focus:outline-hidden bg-slate-50 dark:bg-[#0b1318] rounded-md py-1 border border-slate-200 dark:border-slate-700 tabular-nums"
                    title="Type number of copies directly"
                  />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {prefs.copies === 1 ? 'copy' : 'copies'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPrefs({ ...prefs, copies: prefs.copies + 1 })}
                  className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Increase copies"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Binding */}
            <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1318]">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Binding Option
              </label>
              <select
                value={prefs.binding}
                onChange={(e) => setPrefs({ ...prefs, binding: e.target.value as BindingType })}
                className="w-full bg-white dark:bg-[#101920] text-slate-900 dark:text-slate-100 text-xs font-medium py-2.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-teal-500/30"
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
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => onSaveAndProceed(prefs)}
            className="px-5 py-2.5 rounded-md bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>Proceed to Upload</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
