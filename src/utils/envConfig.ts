/**
 * Environment mode helpers for strict separation between Dev (demo-seeded)
 * and Production (empty DB, strict verification, zero demo OTP leaks).
 */

export type AppEnvironmentMode = 'dev' | 'production';

export function resolveAppMode(
  explicitMode?: string,
  isProdBuild?: boolean
): AppEnvironmentMode {
  const normalized = (explicitMode || '').trim().toLowerCase();
  if (normalized === 'production' || normalized === 'prod') {
    return 'production';
  }
  if (normalized === 'dev' || normalized === 'development') {
    return 'dev';
  }
  return isProdBuild ? 'production' : 'dev';
}

export const APP_MODE: AppEnvironmentMode = resolveAppMode(
  typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_APP_MODE as string | undefined) : undefined,
  typeof import.meta !== 'undefined' ? Boolean(import.meta.env?.PROD) : false
);

export const IS_PRODUCTION_MODE = APP_MODE === 'production';
export const IS_DEV_MODE = !IS_PRODUCTION_MODE;

/**
 * Free, zero-API-key Google Maps web redirect URLs (no SDK, no billing).
 */
export function buildGoogleMapsSearchUrl(query: string): string {
  const clean = query.trim();
  if (!clean) return 'https://www.google.com/maps';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`;
}

export function buildGoogleMapsDirectionsUrl(origin: string, destination: string): string {
  const orig = origin.trim();
  const dest = destination.trim();
  if (!orig && !dest) return 'https://www.google.com/maps';
  const params = new URLSearchParams({ api: '1', travelmode: 'driving' });
  if (orig) params.set('origin', orig);
  if (dest) params.set('destination', dest);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
