// The valley route: thermals, a cloud gate, sunbeam, villages, storm, strip.
// Pure data + seeded scenery so every run is identical.
export const THERMALS = [
  { x: 900, lat: -60, r: 340, lift: 780 },
  { x: 3300, lat: 140, r: 320, lift: 720 },
  { x: 6100, lat: -120, r: 360, lift: 840 },
  { x: 8800, lat: 90, r: 320, lift: 760 },
];
export const GATE = { x: 2600, altLo: 1750, altHi: 2450, lat: 40 };
export const SUNBEAM = { x0: 5000, x1: 5900, altLo: 1700 };
export const VILLAGES = [
  { name: 'KESTREL', x: 4200, lat: -90 },
  { name: 'LANTERN', x: 7050, lat: 110 },
  { name: 'HARBOR', x: 9450, lat: -40 },
];
export const STORM = { x: 8200, lat: 230, r: 300 };
export const STRIP = { x: 11200, lat: 0 };
export const GOALS = [
  { id: 'thermal', label: 'RIDE THERMAL TO 2,200 FT', pts: 1500 },
  { id: 'gate', label: 'THREAD THE CLOUD GATE', pts: 1800 },
  { id: 'drop1', label: 'DROP PARCEL — KESTREL', pts: 2200 },
  { id: 'charge', label: 'CHARGE IN SUNBEAM TO 85%', pts: 1600 },
  { id: 'drop2', label: 'DROP PARCEL — LANTERN', pts: 2200 },
  { id: 'storm', label: 'SLIP PAST THE STORM CELL', pts: 1800 },
  { id: 'drop3', label: 'DROP PARCEL — HARBOR', pts: 2200 },
  { id: 'land', label: 'LAND ON HARBOUR STRIP 09', pts: 2600 },
];
// Seeded scenery: peaks, pines, houses, clouds (fixed layout, seed 7).
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function scenery() {
  const r = rng(7); const peaks = [], pines = [], clouds = [];
  for (let i = 0; i < 26; i++) peaks.push({ x: i * 460 + r() * 200, h: 150 + r() * 190, side: i % 2 ? 1 : -1, snow: r() > 0.45 });
  for (let i = 0; i < 140; i++) pines.push({ x: r() * 11200, lat: (r() - 0.5) * 900, s: 0.6 + r() });
  for (let i = 0; i < 22; i++) clouds.push({ x: r() * 11200, y: 60 + r() * 190, s: 0.7 + r() * 1.1 });
  return { peaks, pines, clouds };
}
export function thermalLiftAt(x, lat) {
  let best = 0;
  for (const t of THERMALS) {
    const d = Math.hypot(x - t.x, (lat - t.lat) * 1.6);
    if (d < t.r) best = Math.max(best, t.lift * (1 - d / t.r));
  }
  return best;
}
export function inSunbeam(x, alt) {
  return x >= SUNBEAM.x0 && x <= SUNBEAM.x1 && alt >= SUNBEAM.altLo;
}
export function stormHit(x, lat) {
  return Math.hypot(x - STORM.x, (lat - STORM.lat) * 1.4) < STORM.r;
}
