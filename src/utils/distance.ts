import type { GeoCoords } from '../types';

export interface UserLocationState {
  label: string;
  coords: GeoCoords;
  source: 'gps' | 'manual';
}

export interface CampusLandmarkOption {
  id: string;
  label: string;
  coords: GeoCoords;
}

/**
 * Real coordinates around RVCE, Mailasandra, Kengeri, and RR Nagar (Bengaluru)
 * so users without GPS permission can pick or enter a manual starting point.
 */
export const RVCE_LANDMARKS: CampusLandmarkOption[] = [
  { id: 'rvce-main-gate', label: 'RVCE Main Gate / Metro', coords: { lat: 12.9237, lng: 77.4987 } },
  { id: 'rvce-hostels', label: 'RVCE Hostels / Vidyaniketan', coords: { lat: 12.9221, lng: 77.5008 } },
  { id: 'global-village', label: 'Global Village Tech Park', coords: { lat: 12.9195, lng: 77.5036 } },
  { id: 'kengeri-sat', label: 'Kengeri Satellite Town', coords: { lat: 12.9163, lng: 77.4834 } },
  { id: 'kengeri-station', label: 'Kengeri Railway Station', coords: { lat: 12.9078, lng: 77.4822 } },
  { id: 'rr-nagar', label: 'Rajarajeshwari Nagar', coords: { lat: 12.9141, lng: 77.5205 } },
  { id: 'rnsit', label: 'RNSIT / Channasandra', coords: { lat: 12.9022, lng: 77.5186 } },
];

const EARTH_RADIUS_METERS = 6_371_000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes straight-line distance in meters using the Haversine formula.
 */
export function calculateDistanceMeters(from: GeoCoords, to: GeoCoords): number {
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Applies a realistic walking/road detour multiplier (1.28×) to straight-line distance.
 */
export function estimateRouteDistanceMeters(from: GeoCoords, to: GeoCoords): number {
  return Math.round(calculateDistanceMeters(from, to) * 1.28);
}

export function formatDistanceLabel(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return 'Distance unavailable';
  if (meters < 1000) {
    const rounded = Math.max(50, Math.round(meters / 10) * 10);
    return `${rounded} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export function estimateTravelTimeLabel(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return 'Set location';
  if (meters <= 1100) {
    const mins = Math.max(1, Math.round(meters / 80)); // ~4.8 km/h campus walk
    return `${mins} min walk`;
  }
  const mins = Math.max(3, Math.round(meters / 330)); // ~20 km/h city ride
  return `${mins} min ride`;
}

export function computeShopDistance(
  userCoords: GeoCoords | null | undefined,
  shopCoords: GeoCoords | null | undefined
): { meters: number; distanceLabel: string; travelTimeLabel: string } | null {
  if (!userCoords || !shopCoords) return null;
  if (
    !Number.isFinite(userCoords.lat) ||
    !Number.isFinite(userCoords.lng) ||
    !Number.isFinite(shopCoords.lat) ||
    !Number.isFinite(shopCoords.lng)
  ) {
    return null;
  }
  const meters = estimateRouteDistanceMeters(userCoords, shopCoords);
  return {
    meters,
    distanceLabel: formatDistanceLabel(meters),
    travelTimeLabel: estimateTravelTimeLabel(meters),
  };
}
