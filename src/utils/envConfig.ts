/**
 * Environment mode helpers for strict separation between Dev (demo-seeded)
 * and Production (empty DB, strict verification, zero demo OTP leaks).
 */

export type AppEnvironmentMode = 'dev' | 'production';

export function resolveAppMode(
  explicitMode?: string,
  isProdBuild?: boolean,
  hostname?: string
): AppEnvironmentMode {
  const normalized = (explicitMode || '').trim().toLowerCase();
  const host = (hostname || '').trim().toLowerCase();

  if (normalized === 'production' || normalized === 'prod') {
    return 'production';
  }
  // Never expose dev demo shortcuts on shared preview (ais-pre-*) hosts
  if (host.startsWith('ais-pre-')) {
    return 'production';
  }
  if (normalized === 'dev' || normalized === 'development') {
    return 'dev';
  }
  if (host && (host.startsWith('ais-dev-') || host === 'localhost' || host === '127.0.0.1')) {
    return 'dev';
  }
  return isProdBuild ? 'production' : 'dev';
}

export const APP_MODE: AppEnvironmentMode = resolveAppMode(
  typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_APP_MODE as string | undefined) : undefined,
  typeof import.meta !== 'undefined' ? Boolean(import.meta.env?.PROD) : false,
  typeof window !== 'undefined' ? window.location.hostname : undefined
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
