// SUNWARD POST — Dawn Mail Run: shared constants and the seeded random source.
// One job: numbers every other file agrees on, so the flight model, the HUD
// and the screenshot poses all read the same truth.
'use strict';
const SW = (() => {
  const W = 1280, H = 800;
  const HORIZON = 318;              // y of the horizon line on the cover frame
  const COLORS = {
    ink: '#21303c', cream: '#fff7e3', panel: 'rgba(255,250,235,0.94)',
    panelEdge: '#d9a44f', gold: '#f2a81d', goldDark: '#c47b08',
    teal: '#177e89', sea: '#2fa8b8', seaDeep: '#1b7f96',
    leaf: '#58a34c', leafDark: '#3d7d35', sand: '#f2d492',
    red: '#d64541', skyTop: '#8fd4ee', skyMid: '#cdeef5', skyLow: '#ffe9bd',
  };
  // mulberry32: tiny deterministic generator. Same seed, same archipelago,
  // every run and every screenshot — no wall clock anywhere in the world.
  function rng(seed) {
    let a = seed >>> 0;
    return function next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const pad3 = (n) => String(Math.round(((n % 360) + 360) % 360)).padStart(3, '0');
  return { W, H, HORIZON, COLORS, rng, clamp, lerp, fmt, pad3 };
})();
