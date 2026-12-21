import React from 'react';
import { Sparkles, FileCheck, Leaf, IndianRupee, ArrowRight, BookOpen, Layers, Award, Zap } from 'lucide-react';
import { PrintPreferences, PrintPreset } from '../types';

interface ImpactWidgetProps {
  onApplyPresetAndFindShop: (presetPrefs: PrintPreferences) => void;
  pagesSaved?: number;
  rupeesSaved?: number;
}

export const STUDENT_PRINT_PRESETS: PrintPreset[] = [
  {
    id: 'preset-lab-manual',
    title: 'Lab Manual & Assignment',
    badge: 'Most Popular',
    description: 'B&W · A4 · Spiral Binding · 1 Copy',
    iconName: 'book',
    savingsHint: 'Zero-wait rack ready in 4 mins',
    preferences: {
      printType: 'bw',
      format: 'A4',
      binding: 'spiral',
      copies: 1,
      pageCount: 18,
      isBulkMode: false,
      isSensitive: false,
    },
  },
  {
    id: 'preset-lecture-notes',
    title: 'Lecture Slides & Notes',
    badge: 'Max Savings',
    description: 'B&W · A4 · Corner Staple · Bulk Mode (5+ copies)',
    iconName: 'layers',
    savingsHint: 'Subsidized ₹0.75/pg bulk discount',
    preferences: {
      printType: 'bw',
      format: 'A4',
      binding: 'staple',
      copies: 5,
      pageCount: 10,
      isBulkMode: true,
      isSensitive: false,
    },
  },
  {
    id: 'preset-viva-report',
    title: 'Project Viva Final Report',
    badge: 'High Quality',
    description: 'Color Master · A4 · Spiral/Thermal · 2 Copies',
    iconName: 'award',
    savingsHint: 'AI pre-flight color & bleed verification',
    preferences: {
      printType: 'color',
      format: 'A4',
      binding: 'spiral',
      copies: 2,
      pageCount: 24,
      isBulkMode: false,
      isSensitive: true,
    },
  },
  {
    id: 'preset-cheat-sheet',
    title: 'Quick Formula Cheat-Sheet',
    badge: 'Express 2-Min',
    description: 'Color Accent · A4 · No Binding · 2 Copies',
    iconName: 'zap',
    savingsHint: 'Instant express slot without queue',
    preferences: {
      printType: 'color',
      format: 'A4',
      binding: 'none',
      copies: 2,
      pageCount: 4,
      isBulkMode: false,
      isSensitive: false,
    },
  },
];

export const ImpactWidget: React.FC<ImpactWidgetProps> = ({
  onApplyPresetAndFindShop,
  pagesSaved = 142,
  rupeesSaved = 384,
}) => {
  const getPresetIcon = (name: string) => {
    switch (name) {
      case 'book':
        return <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
      case 'layers':
        return <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
      case 'award':
        return <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
      case 'zap':
      default:
        return <Zap className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Recommended Presets */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101920] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                AI Recommendations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Popular print presets used by campus students
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0 hidden sm:inline">
            Quick presets
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {STUDENT_PRINT_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="p-4 rounded-md bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-700/80 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {getPresetIcon(preset.iconName)}
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {preset.title}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {preset.description}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {preset.badge} · {preset.savingsHint}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onApplyPresetAndFindShop(preset.preferences)}
                className="w-full py-2 px-3 rounded-lg bg-white dark:bg-slate-800 hover:bg-teal-600 hover:text-white dark:hover:bg-teal-500 dark:hover:text-slate-950 text-slate-800 dark:text-slate-100 font-semibold text-xs border border-slate-200 dark:border-slate-700 hover:border-teal-600 dark:hover:border-teal-500 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Apply & Find Shop</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Sustainability Impact */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101920] p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Your Sustainability Impact</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">Academic year</span>
        </div>

        <div className="grid grid-cols-3 gap-4 py-3 border-y border-slate-100 dark:border-slate-800/80">
          <div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {pagesSaved}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pages saved
            </div>
          </div>

          <div className="border-x border-slate-100 dark:border-slate-800/80 px-4">
            <div className="text-2xl font-bold text-teal-700 dark:text-teal-400 flex items-center tabular-nums">
              <IndianRupee className="w-4 h-4 mr-0.5" />
              <span>{rupeesSaved}</span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Saved via bulk
            </div>
          </div>

          <div className="pl-2">
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              0.42
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Trees preserved
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mt-4 text-xs text-slate-500 dark:text-slate-400">
          <FileCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <span>
            AI pre-flight catches layout errors before printing, eliminating wasted ink and paper re-runs.
          </span>
        </div>
      </section>
    </div>
  );
};
