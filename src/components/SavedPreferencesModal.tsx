import React, { useState } from 'react';
import { SavedPreference, PrintPreferences } from '../types';
import { Bookmark, X, Trash2, ArrowRight, Plus } from 'lucide-react';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white dark:bg-[#101920] rounded-lg border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 text-slate-900 dark:text-slate-100 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-[#2dd4bf] border border-teal-200/80 dark:border-teal-400/30 flex items-center justify-center">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                Saved Preferences
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                1-click presets for lab records, assignments & reports
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-slate-500 dark:text-slate-300" />
          </button>
        </div>

        {/* Quick Save Current Action */}
        <div className="mt-4 p-3.5 rounded-md bg-slate-50 dark:bg-[#0b1318] border border-dashed border-teal-400/70 dark:border-teal-600/50">
          {!showAddForm ? (
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs min-w-0">
                <span className="font-semibold text-slate-900 dark:text-white block">
                  Save current configuration?
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate mt-0.5 tabular-nums">
                  {currentPreferences.format} · {currentPreferences.printType.toUpperCase()} · {currentPreferences.binding} binding · {currentPreferences.copies} {currentPreferences.copies === 1 ? 'copy' : 'copies'}
                </span>
              </div>
              <button
                onClick={() => setShowAddForm(true)}
                className="px-3 py-1.5 rounded-lg bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 font-semibold text-xs transition-colors flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save New</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveCurrent} className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Name your preference preset
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="e.g. Physics Lab Manual"
                  autoFocus
                  className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-[#101920] border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-teal-600 dark:bg-[#2dd4bf] text-white dark:text-slate-950 font-semibold text-xs hover:bg-teal-700 dark:hover:bg-teal-300 transition-colors cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* List of Saved Preferences */}
        <div className="mt-4 space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {savedPreferences.length === 0 ? (
            <div className="p-8 text-center rounded-md bg-slate-50 dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800">
              <Bookmark className="w-7 h-7 text-slate-400 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">No saved preferences yet</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Save your frequently used print settings right next to "Find Shop" on the homepage.
              </p>
            </div>
          ) : (
            savedPreferences.map((preset) => (
              <div
                key={preset.id}
                className="p-4 rounded-md bg-white dark:bg-[#0b1318] border border-slate-200 dark:border-slate-800 hover:border-teal-400/70 dark:hover:border-teal-600/70 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {preset.name}
                      </h3>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        · {preset.createdAt}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{preset.preferences.format}</span>
                      <span>·</span>
                      <span className="uppercase">{preset.preferences.printType}</span>
                      <span>·</span>
                      <span className="capitalize">{preset.preferences.binding} binding</span>
                      <span>·</span>
                      <span>
                        {preset.preferences.copies} {preset.preferences.copies === 1 ? 'copy' : 'copies'}
                      </span>
                      {preset.preferences.isBulkMode && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">Bulk Mode</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onDeletePreference(preset.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title="Delete preset"
                    aria-label="Delete preset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPreference(preset.preferences);
                      onClose();
                    }}
                    className="flex-1 py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors text-center cursor-pointer"
                  >
                    Apply to Job
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyAndFindShop(preset.preferences);
                      onClose();
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-teal-600 dark:bg-[#2dd4bf] hover:bg-teal-700 dark:hover:bg-teal-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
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
