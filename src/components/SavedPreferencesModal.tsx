import React, { useState } from 'react';
import { SavedPreference, PrintPreferences } from '../types';
import { Bookmark, X, Check, Trash2, ArrowRight, Sparkles, Copy, FileText, Plus } from 'lucide-react';

interface SavedPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedPreferences: SavedPreference[];
  onApplyPreference: (prefs: PrintPreferences) => void;
  onApplyAndFindShop: (prefs: PrintPreferences) => void;
  onDeletePreference: (id: string) => void;
  onSaveCurrentAsPreference?: (name: string) => void;
  currentPreferences: PrintPreferences;
}

export const SavedPreferencesModal: React.FC<SavedPreferencesModalProps> = ({
  isOpen,
  onClose,
  savedPreferences,
  onApplyPreference,
  onApplyAndFindShop,
  onDeletePreference,
  onSaveCurrentAsPreference,
  currentPreferences,
}) => {
  const [newPresetName, setNewPresetName] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  if (!isOpen) return null;

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPresetName.trim() || `Preset ${savedPreferences.length + 1}`;
    onSaveCurrentAsPreference?.(name);
    setNewPresetName('');
    setShowAddForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#0c181b] rounded-3xl border-2 border-black dark:border-cyan-800 shadow-2xl p-5 sm:p-6 text-black dark:text-cyan-50 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-black/10 dark:border-cyan-900/40">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#48e0d8] text-black border-2 border-black flex items-center justify-center shadow-xs">
              <Bookmark className="w-5 h-5 fill-black" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold font-baloo leading-tight text-black dark:text-white">
                Saved Preferences
              </h2>
              <p className="text-xs text-slate-600 dark:text-cyan-200/80">
                1-click presets for lab records, assignments & reports
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-black/20 dark:border-cyan-800 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-cyan-950/60 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4 text-black dark:text-white" />
          </button>
        </div>

        {/* Quick Save Current Action */}
        <div className="mt-4 p-3 rounded-2xl bg-[#f0f9f8] dark:bg-[#071b1e] border-2 border-dashed border-[#48e0d8] dark:border-cyan-700/60">
          {!showAddForm ? (
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs">
                <span className="font-extrabold text-black dark:text-white block font-baloo text-sm">
                  Save current configuration?
                </span>
                <span className="text-[11px] text-slate-600 dark:text-cyan-200/70">
                  {currentPreferences.format} · {currentPreferences.printType.toUpperCase()} · {currentPreferences.binding} binding · {currentPreferences.copies} {currentPreferences.copies === 1 ? 'copy' : 'copies'}
                </span>
              </div>
              <button
                onClick={() => setShowAddForm(true)}
                className="px-3 py-1.5 rounded-full bg-[#48e0d8] text-black font-extrabold text-xs uppercase border border-black hover:bg-[#3cd0c8] transition-colors flex items-center gap-1 cursor-pointer shrink-0 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Save New</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveCurrent} className="space-y-2">
              <label className="block text-xs font-bold text-black dark:text-cyan-100">
                Name your preference preset:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="e.g. Physics Lab Manual"
                  autoFocus
                  className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-[#091517] border-2 border-black dark:border-cyan-800 text-xs font-bold text-black dark:text-white focus:outline-hidden"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-[#48e0d8] text-black font-extrabold text-xs uppercase border border-black hover:bg-[#3cd0c8] transition-colors cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-2 py-1.5 rounded-xl bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* List of Saved Preferences */}
        <div className="mt-4 space-y-3 max-h-80 overflow-y-auto pr-1">
          {savedPreferences.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-slate-50 dark:bg-[#071417] border border-black/10 dark:border-cyan-900/40">
              <Bookmark className="w-8 h-8 text-slate-400 dark:text-cyan-700 mx-auto mb-1.5" />
              <p className="text-xs font-bold text-slate-700 dark:text-cyan-200">No saved preferences yet</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Save your frequently used print settings right next to "Find Shop" on the homepage!
              </p>
            </div>
          ) : (
            savedPreferences.map((preset) => (
              <div
                key={preset.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-[#0f2125] border-2 border-black dark:border-cyan-800/80 shadow-xs hover:border-[#48e0d8] transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold font-baloo text-black dark:text-white flex items-center gap-1.5">
                      <span>{preset.name}</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-cyan-950 text-slate-700 dark:text-cyan-300 font-bold border border-black/10 dark:border-cyan-800">
                        {preset.createdAt}
                      </span>
                    </h3>

                    {/* Chips */}
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-[#f0f9f8] dark:bg-cyan-950/80 text-teal-900 dark:text-cyan-200 text-[10px] font-bold border border-teal-200 dark:border-cyan-800">
                        {preset.preferences.format}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#f0f9f8] dark:bg-cyan-950/80 text-teal-900 dark:text-cyan-200 text-[10px] font-bold border border-teal-200 dark:border-cyan-800 uppercase">
                        {preset.preferences.printType}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#f0f9f8] dark:bg-cyan-950/80 text-teal-900 dark:text-cyan-200 text-[10px] font-bold border border-teal-200 dark:border-cyan-800 capitalize">
                        {preset.preferences.binding}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-slate-200 text-[10px] font-bold border border-black/10 dark:border-zinc-700">
                        {preset.preferences.copies} {preset.preferences.copies === 1 ? 'copy' : 'copies'}
                      </span>
                      {preset.preferences.isBulkMode && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold border border-emerald-300 dark:border-emerald-800">
                          Bulk Mode
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onDeletePreference(preset.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    title="Delete preset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-black/10 dark:border-cyan-900/40">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPreference(preset.preferences);
                      onClose();
                    }}
                    className="flex-1 py-1.5 px-3 rounded-xl bg-slate-100 dark:bg-[#132c32] hover:bg-slate-200 dark:hover:bg-[#1a3a42] text-black dark:text-cyan-100 text-xs font-bold border border-black/20 dark:border-cyan-700 transition-colors text-center cursor-pointer"
                  >
                    Apply to Job
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyAndFindShop(preset.preferences);
                      onClose();
                    }}
                    className="flex-1 py-1.5 px-3 rounded-xl bg-[#48e0d8] hover:bg-[#3cd0c8] text-black text-xs font-extrabold uppercase border border-black transition-colors flex items-center justify-center gap-1 cursor-pointer font-baloo shadow-2xs"
                  >
                    <span>Apply & Find Shop</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
