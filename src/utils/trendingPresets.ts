import type { Order, PrintPreferences, PrintPreset } from '../types';
import { formatPreferenceSummary } from './printOptions.ts';

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface HistoricalPreferenceEntry {
  id: string;
  createdAtOffsetMs: number; // relative to "now" so the rolling 7-day window stays realistic
  preferences: PrintPreferences;
}

export interface TrendingPreset extends PrintPreset {
  orderCount7d: number;
  rank: number;
  signature: string;
  imageKey: 'bw_spiral' | 'bulk_notes' | 'photo_gloss' | 'poster_banner' | 'color_report';
}

function makePresetSpec(
  printType: PrintPreferences['printType'],
  overrides: Partial<PrintPreferences>
): PrintPreferences {
  return {
    printType,
    format: overrides.format || 'A4',
    binding: overrides.binding || 'none',
    copies: overrides.copies ?? 1,
    pageCount: overrides.pageCount ?? 1,
    isBulkMode: overrides.isBulkMode ?? false,
    isSensitive: overrides.isSensitive ?? false,
    ...(printType === 'photo'
      ? {
          photoSize: overrides.photoSize || '4x6',
          photoFinish: overrides.photoFinish || 'none',
          photoColorMode: overrides.photoColorMode || 'color',
        }
      : {}),
    ...(printType === 'poster'
      ? {
          posterSize: overrides.posterSize || 'a2',
          posterMaterial: overrides.posterMaterial || 'glossy_stock',
          posterColorMode: overrides.posterColorMode || 'color',
          posterFinishing: overrides.posterFinishing || 'rolled',
        }
      : {}),
  };
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function expandSeedGroup(
  prefix: string,
  count: number,
  maxAgeMs: number,
  minAgeMs: number,
  preferences: PrintPreferences
): HistoricalPreferenceEntry[] {
  const entries: HistoricalPreferenceEntry[] = [];
  const span = Math.max(HOUR, maxAgeMs - minAgeMs);
  for (let i = 0; i < count; i++) {
    const ratio = count <= 1 ? 0.5 : i / (count - 1);
    entries.push({
      id: `${prefix}-${i + 1}`,
      createdAtOffsetMs: Math.round(minAgeMs + ratio * span),
      preferences,
    });
  }
  return entries;
}

const SEED_SPECS = {
  labManual: makePresetSpec('bw', {
    format: 'A4',
    binding: 'spiral',
    copies: 1,
    pageCount: 18,
    isBulkMode: false,
  }),
  bulkSlides: makePresetSpec('bw', {
    format: 'A4',
    binding: 'staple',
    copies: 5,
    pageCount: 12,
    isBulkMode: true,
  }),
  glossyPhotos: makePresetSpec('photo', {
    photoSize: '4x6',
    photoFinish: 'gloss_lam',
    photoColorMode: 'color',
    copies: 4,
    pageCount: 1,
  }),
  eventPoster: makePresetSpec('poster', {
    posterSize: 'a2',
    posterMaterial: 'glossy_stock',
    posterColorMode: 'color',
    posterFinishing: 'rolled',
    copies: 1,
    pageCount: 1,
  }),
  megaBanner: makePresetSpec('poster', {
    posterSize: 'banner_6x3',
    posterMaterial: 'flex_vinyl',
    posterColorMode: 'color',
    posterFinishing: 'eyelets',
    copies: 1,
    pageCount: 1,
  }),
  colorViva: makePresetSpec('color', {
    format: 'A4',
    binding: 'spiral',
    copies: 2,
    pageCount: 20,
    isBulkMode: false,
  }),
};

/**
 * Rolling 7-day campus order activity (+ stale >7d orders used to verify window pruning).
 */
export const SEED_RECENT_ORDER_ENTRIES: HistoricalPreferenceEntry[] = [
  // Top 4 inside the latest 7 days
  ...expandSeedGroup('seed-lab', 42, 6.6 * DAY, 1 * HOUR, SEED_SPECS.labManual),
  ...expandSeedGroup('seed-bulk', 34, 6.2 * DAY, 2 * HOUR, SEED_SPECS.bulkSlides),
  ...expandSeedGroup('seed-photo', 27, 5.8 * DAY, 3 * HOUR, SEED_SPECS.glossyPhotos),
  ...expandSeedGroup('seed-poster', 21, 5.5 * DAY, 4 * HOUR, SEED_SPECS.eventPoster),
  // Runner-up inside 7 days (live user orders can overtake Top 4!)
  ...expandSeedGroup('seed-banner', 12, 4.9 * DAY, 6 * HOUR, SEED_SPECS.megaBanner),
  ...expandSeedGroup('seed-viva', 15, 5.1 * DAY, 5 * HOUR, SEED_SPECS.colorViva),
  // Stale orders older than 7 days (must be excluded by the 7-day rolling filter)
  ...expandSeedGroup('seed-stale-viva', 80, 18 * DAY, 8 * DAY, SEED_SPECS.colorViva),
];

export function getPreferenceSignature(preferences: PrintPreferences): string {
  if (preferences.printType === 'photo') {
    const size = preferences.photoSize || '4x6';
    const finish = preferences.photoFinish || 'none';
    const tone = preferences.photoColorMode || 'color';
    return `photo|${size}|${tone}|${finish}`;
  }
  if (preferences.printType === 'poster') {
    const size = preferences.posterSize || 'a3';
    const material = preferences.posterMaterial || 'glossy_stock';
    const tone = preferences.posterColorMode || 'color';
    const finishing = preferences.posterFinishing || 'rolled';
    return `poster|${size}|${material}|${tone}|${finishing}`;
  }
  const bulkFlag = preferences.isBulkMode ? 'bulk' : 'std';
  return `${preferences.printType}|${preferences.format}|${preferences.binding}|${bulkFlag}`;
}

function getTitleAndArtForPreferences(preferences: PrintPreferences): {
  title: string;
  imageKey: TrendingPreset['imageKey'];
  iconName: string;
} {
  if (preferences.printType === 'photo') {
    const isLaminated = preferences.photoFinish && preferences.photoFinish !== 'none';
    return {
      title:
        preferences.photoSize === 'passport'
          ? 'Passport Photo Pack'
          : isLaminated
          ? 'Laminated Glossy Photos'
          : 'Studio Photo Prints',
      imageKey: 'photo_gloss',
      iconName: 'image',
    };
  }
  if (preferences.printType === 'poster') {
    const isBanner = preferences.posterSize?.startsWith('banner_');
    return {
      title: isBanner ? 'Event Flex Banner' : 'A2 Studio Event Poster',
      imageKey: 'poster_banner',
      iconName: 'sparkles',
    };
  }
  if (preferences.isBulkMode) {
    return {
      title: 'Bulk Lecture Notes',
      imageKey: 'bulk_notes',
      iconName: 'layers',
    };
  }
  if (preferences.printType === 'color') {
    return {
      title: 'Color Project Report',
      imageKey: 'color_report',
      iconName: 'award',
    };
  }
  return {
    title:
      preferences.binding === 'spiral'
        ? 'Lab Manual & Assignment'
        : 'Express B&W Sheets',
    imageKey: 'bw_spiral',
    iconName: 'book',
  };
}

function getRankBadge(rank: number): string {
  if (rank === 1) return '#1 This Week';
  if (rank === 2) return '#2 Trending';
  if (rank === 3) return 'Rising Fast';
  return 'Weekly Pick';
}

export interface TrendingOrderRecord {
  createdAt: string | number;
  preferences: PrintPreferences;
}

/**
 * Computes the Top `limit` most-ordered print configurations from the latest 7 days.
 * Combines rolling 7-day campus order activity with live user orders.
 */
export function getTopTrendingPresets(
  liveOrders: TrendingOrderRecord[] = [],
  nowMs: number = Date.now(),
  limit: number = 4,
  seedEntries: HistoricalPreferenceEntry[] = SEED_RECENT_ORDER_ENTRIES
): TrendingPreset[] {
  const cutoffMs = nowMs - SEVEN_DAYS_MS;

  const combined: { timestampMs: number; preferences: PrintPreferences }[] = [];

  for (const entry of seedEntries) {
    const ts = nowMs - entry.createdAtOffsetMs;
    if (ts >= cutoffMs && ts <= nowMs) {
      combined.push({ timestampMs: ts, preferences: entry.preferences });
    }
  }

  for (const order of liveOrders) {
    const ts =
      typeof order.createdAt === 'number'
        ? order.createdAt
        : Date.parse(order.createdAt);
    if (!Number.isNaN(ts) && ts >= cutoffMs && ts <= nowMs + HOUR) {
      combined.push({ timestampMs: ts, preferences: order.preferences });
    }
  }

  const buckets = new Map<
    string,
    {
      count: number;
      latestTs: number;
      samplePrefs: PrintPreferences;
    }
  >();

  for (const item of combined) {
    const sig = getPreferenceSignature(item.preferences);
    const existing = buckets.get(sig);
    if (existing) {
      existing.count += 1;
      if (item.timestampMs > existing.latestTs) {
        existing.latestTs = item.timestampMs;
        existing.samplePrefs = item.preferences;
      }
    } else {
      buckets.set(sig, {
        count: 1,
        latestTs: item.timestampMs,
        samplePrefs: item.preferences,
      });
    }
  }

  const ranked = Array.from(buckets.entries())
    .sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      return b[1].latestTs - a[1].latestTs;
    })
    .slice(0, limit);

  return ranked.map(([signature, bucket], idx) => {
    const rank = idx + 1;
    const prefs: PrintPreferences = {
      ...bucket.samplePrefs,
      copies: Math.max(1, bucket.samplePrefs.copies || 1),
    };
    const meta = getTitleAndArtForPreferences(prefs);

    return {
      id: `trending-${signature}`,
      signature,
      rank,
      orderCount7d: bucket.count,
      title: meta.title,
      badge: getRankBadge(rank),
      description: formatPreferenceSummary(prefs),
      savingsHint: `${bucket.count} orders in the last 7 days`,
      iconName: meta.iconName,
      imageKey: meta.imageKey,
      preferences: prefs,
    };
  });
}

export function ordersToTrendingRecords(orders: Order[]): TrendingOrderRecord[] {
  return orders
    .filter((o) => o.status !== 'cancelled')
    .map((o) => ({
      createdAt: o.createdAt,
      preferences: o.preferences,
    }));
}
