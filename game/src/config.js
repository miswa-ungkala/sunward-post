// SUNWARD POST v3 — "Thermal Post": a solar mail glider with no engine.
// You stay airborne on rising thermals and sunlight, drop parcels over
// mountain villages, dodge a storm cell, and land on the harbour strip.
export const VIEW = { w: 1280, h: 800 };
export const ROUTE_END = 11800;          // metres of route
export const START = { x: 0, alt: 1450, spd: 62, lat: 0, battery: 64 };
export const LIMITS = { altMax: 3200, spdMin: 34, spdMax: 118, latMax: 420 };
export const PARCELS = 3;
export const COLORS = {
  skyTop: '#7ec8f7', skyMid: '#cdeffd', skyLow: '#fff3d6',
  sun: '#ffd94d', ink: '#12314a', panel: 'rgba(255,255,255,0.88)',
  accent: '#f59e0b', good: '#16a34a', bad: '#dc2626', teal: '#0e7490',
};
export const GRADE_BANDS = [
  [15000, 'S'], [12000, 'A'], [9000, 'B'], [6000, 'C'], [0, 'D'],
];
export function gradeFor(score) {
  for (const [min, g] of GRADE_BANDS) if (score >= min) return g;
  return 'D';
}
export function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
