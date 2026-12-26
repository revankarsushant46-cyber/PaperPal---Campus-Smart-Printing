import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { PrintPreferences, PrintPreset } from '../types';
import origamiLabManual from '../assets/images/origami_lab_manual_1798284664716.jpg';
import origamiLectureNotes from '../assets/images/origami_lecture_notes_1798284666761.jpg';
import origamiVivaReport from '../assets/images/origami_viva_report_1798284668421.jpg';
import origamiCheatSheet from '../assets/images/origami_cheat_sheet_1798284666281.jpg';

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

const PRESET_ORIGAMI_IMAGES: Record<string, string> = {
  'preset-lab-manual': origamiLabManual,
  'preset-lecture-notes': origamiLectureNotes,
  'preset-viva-report': origamiVivaReport,
  'preset-cheat-sheet': origamiCheatSheet,
};

export const ImpactWidget: React.FC<ImpactWidgetProps> = ({
  onApplyPresetAndFindShop,
}) => {
  return (
    <section className="rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f1920] p-5 sm:p-6 shadow-[0_12px_36px_-22px_rgba(15,23,42,0.22)]">
      <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950/70 dark:to-cyan-950/60 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white leading-tight">
              AI Recommendations
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              One-tap print presets matched to student workflows
            </p>
          </div>
        </div>
        <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400 shrink-0 hidden sm:inline">
          4 presets
        </span>
      </div>

      <div className="space-y-3">
        {STUDENT_PRINT_PRESETS.map((preset) => {
          const origamiSrc = PRESET_ORIGAMI_IMAGES[preset.id];
          return (
            <div
              key={preset.id}
              onClick={() => onApplyPresetAndFindShop(preset.preferences)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onApplyPresetAndFindShop(preset.preferences);
                }
              }}
              className="group relative overflow-hidden min-h-[120px] rounded-lg bg-white dark:bg-[#101c24] border border-slate-200/90 dark:border-slate-800 hover:border-teal-500 dark:hover:border-teal-500/80 hover:shadow-[0_12px_28px_-16px_rgba(13,148,136,0.38)] transition-all duration-200 cursor-pointer flex items-stretch"
            >
              {/* Flush 3-side left origami 3D paper sculpture image fading smoothly right */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-[48%] sm:w-[44%] max-w-[205px] overflow-hidden bg-[#f4f0e4] dark:bg-slate-900"
                style={{
                  maskImage:
                    'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.35) 78%, rgba(0,0,0,0) 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.35) 78%, rgba(0,0,0,0) 100%)',
                }}
              >
                <img
                  src={origamiSrc}
                  alt=""
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out opacity-95 dark:opacity-70"
                />
              </div>

              {/* Smooth readability veil blending origami cream tone into card surface */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-[58%] sm:w-[50%] max-w-[235px] bg-gradient-to-r from-transparent via-white/75 via-[54%] to-white dark:via-[#101c24]/60 dark:to-[#101c24]"
              />

              {/* Preset Content positioned cleanly on the right side */}
              <div className="relative z-10 flex-1 flex flex-col justify-between gap-2.5 pl-28 sm:pl-34 pr-4 py-3.5 min-w-0">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                      {preset.title}
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 whitespace-nowrap shrink-0 mt-0.5">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                    {preset.description}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {preset.savingsHint}
                  </p>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onApplyPresetAndFindShop(preset.preferences);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors cursor-pointer"
                  >
                    <span>Apply &amp; Find Shop</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
