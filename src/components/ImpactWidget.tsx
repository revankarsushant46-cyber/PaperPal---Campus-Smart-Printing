import React from 'react';
import { Sparkles, FileCheck, Leaf, IndianRupee, ArrowRight, BookOpen, Layers, Award, Zap } from 'lucide-react';
import { PrintPreferences, PrintPreset } from '../types';
import paperCreaseImg from '../assets/images/paper_crease_texture_1790502350173.jpg';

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
        return <BookOpen className="w-4 h-4 text-black dark:text-cyan-300" />;
      case 'layers':
        return <Layers className="w-4 h-4 text-black dark:text-cyan-300" />;
      case 'award':
        return <Award className="w-4 h-4 text-black dark:text-cyan-300" />;
      case 'zap':
      default:
        return <Zap className="w-4 h-4 text-black dark:text-cyan-300" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* AI Recommendations Banner: Popular Print Presets */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-black dark:border-cyan-800 bg-gradient-to-br from-[#d9f5f3] via-[#b6eae5] to-[#7be0d8] dark:from-[#0d1e22] dark:via-[#09171a] dark:to-[#050f11] p-4 sm:p-5 shadow-md">
        {/* Authentic crumpled paper texture overlay strictly in background */}
        <div
          className="absolute inset-0 z-0 rounded-3xl opacity-40 dark:opacity-20 mix-blend-multiply dark:mix-blend-overlay pointer-events-none bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${paperCreaseImg})` }}
        />

        {/* Foreground Content Layer */}
        <div className="relative z-10">
          <div className="flex items-center justify-between text-black dark:text-cyan-50 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-black text-[#48e0d8] flex items-center justify-center shadow-xs">
                <Sparkles className="w-4 h-4 fill-[#48e0d8]" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold font-baloo tracking-tight text-black dark:text-white leading-tight">
                  AI Recommendations
                </h2>
                <p className="text-[11px] font-semibold text-slate-700 dark:text-cyan-200/80">
                  Popular print presets used by campus students
                </p>
              </div>
            </div>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-black text-[#48e0d8] uppercase tracking-wider border border-black/20">
              Student Presets
            </span>
          </div>

          {/* 4 Preset Cards Grid - Solid 100% opaque cards so paper texture stays behind in background */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {STUDENT_PRINT_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="p-3 rounded-2xl bg-white dark:bg-[#0c1f24] border-2 border-black dark:border-cyan-700/80 shadow-xs hover:border-[#48e0d8] dark:hover:border-[#48e0d8] transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-1.5 mb-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-6 h-6 rounded-lg bg-[#48e0d8]/30 dark:bg-cyan-950 flex items-center justify-center border border-black/10 dark:border-cyan-700 shrink-0">
                        {getPresetIcon(preset.iconName)}
                      </div>
                      <h3 className="text-xs sm:text-sm font-extrabold font-baloo text-black dark:text-white leading-snug">
                        {preset.title}
                      </h3>
                    </div>
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-[#48e0d8] text-black border border-black/40 shrink-0 font-baloo">
                      {preset.badge}
                    </span>
                  </div>

                  <p className="text-[11px] font-bold text-slate-800 dark:text-cyan-100">
                    {preset.description}
                  </p>
                  <p className="text-[10px] text-teal-800 dark:text-cyan-300/80 mt-0.5">
                    ★ {preset.savingsHint}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onApplyPresetAndFindShop(preset.preferences)}
                  className="mt-2.5 w-full py-2 px-3 rounded-xl bg-[#48e0d8] hover:bg-[#3cd0c8] text-black font-extrabold text-[11px] uppercase tracking-wider border border-black flex items-center justify-center gap-1.5 cursor-pointer font-baloo transition-transform active:scale-95 shadow-2xs"
                >
                  <span>Apply & Find Shop</span>
                  <ArrowRight className="w-3 h-3 stroke-[3]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Campus Sustainability & Bulk Impact Card */}
      <div className="rounded-3xl border-2 border-black dark:border-cyan-800/70 bg-white dark:bg-[#0c181b] p-4 shadow-sm text-black dark:text-cyan-50">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-black dark:text-white uppercase tracking-wider">
            <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Your Sustainability Impact</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-cyan-300/60">Academic Year</span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#f0f9f8] dark:bg-[#081a1d] border border-black/10 dark:border-cyan-900/60">
            <div className="text-base sm:text-lg font-black text-black dark:text-white font-baloo tabular-nums">
              {pagesSaved}
            </div>
            <div className="text-[10px] font-semibold text-slate-600 dark:text-cyan-200 mt-0.5">
              Pages Saved
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#f0f9f8] dark:bg-[#081a1d] border border-black/10 dark:border-cyan-900/60">
            <div className="text-base sm:text-lg font-black text-teal-800 dark:text-[#48e0d8] font-baloo flex items-center justify-center tabular-nums">
              <IndianRupee className="w-3.5 h-3.5" />
              <span>{rupeesSaved}</span>
            </div>
            <div className="text-[10px] font-semibold text-slate-600 dark:text-cyan-200 mt-0.5">
              Saved via Bulk
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#f0f9f8] dark:bg-[#081a1d] border border-black/10 dark:border-cyan-900/60">
            <div className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-400 font-baloo tabular-nums">
              0.42
            </div>
            <div className="text-[10px] font-semibold text-slate-600 dark:text-cyan-200 mt-0.5">
              Trees Preserved
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-2.5 text-[11px] text-slate-600 dark:text-cyan-200/90 bg-slate-50 dark:bg-[#08171a] p-2 rounded-xl border border-slate-100 dark:border-cyan-900/40">
          <FileCheck className="w-3.5 h-3.5 text-teal-600 dark:text-[#48e0d8] shrink-0" />
          <span>
            AI pre-flight catches errors before printing, eliminating wasted ink and paper re-runs.
          </span>
        </div>
      </div>
    </div>
  );
};
