import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RVCE_LANDMARKS,
  calculateDistanceMeters,
  computeShopDistance,
  formatDistanceLabel,
  estimateTravelTimeLabel,
} from './distance';

test('computeShopDistance returns null when user coords or shop coords are missing', () => {
  const rvce = RVCE_LANDMARKS[0].coords;
  assert.equal(computeShopDistance(null, rvce), null);
  assert.equal(computeShopDistance(undefined, rvce), null);
  assert.equal(computeShopDistance(rvce, null), null);
  assert.equal(computeShopDistance({ lat: Number.NaN, lng: 77.5 }, rvce), null);
});

test('calculateDistanceMeters returns 0 for identical points and reasonable campus distance', () => {
  const mainGate = RVCE_LANDMARKS.find((l) => l.id === 'rvce-main-gate')!.coords;
  const hostels = RVCE_LANDMARKS.find((l) => l.id === 'rvce-hostels')!.coords;
  const rnsit = RVCE_LANDMARKS.find((l) => l.id === 'rnsit')!.coords;

  assert.equal(calculateDistanceMeters(mainGate, mainGate), 0);

  const gateToHostel = calculateDistanceMeters(mainGate, hostels);
  assert.ok(gateToHostel > 150 && gateToHostel < 500, `Expected 150..500m, got ${gateToHostel}`);

  const gateToRnsit = calculateDistanceMeters(mainGate, rnsit);
  assert.ok(gateToRnsit > 2500 && gateToRnsit < 4500, `Expected 2500..4500m, got ${gateToRnsit}`);
});

test('formatDistanceLabel and estimateTravelTimeLabel produce clean labels', () => {
  assert.equal(formatDistanceLabel(243), '240 m');
  assert.equal(formatDistanceLabel(10), '50 m');
  assert.equal(formatDistanceLabel(1850), '1.9 km');
  assert.equal(estimateTravelTimeLabel(320), '4 min walk');
  assert.equal(estimateTravelTimeLabel(3300), '10 min ride');
});
