// The archipelago: seeded islands, sky rings, drop zones, the home strip,
// and a wind that shifts on a schedule the pilot can read ahead.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ISLAND_NAMES = [
  'Sunward Field', 'Tern Cay', 'Palm Hollow', 'Brine Rock', 'Gull Shoal',
  'Cinder Isle', 'Mango Strand', 'Kite Point', 'Saltmarsh', 'Lantern Bay',
  'Fig Tree Cay', 'Osprey Nest',
];

export function buildWorld(seed = 7) {
  const rng = makeRng(seed);
  const islands = [];
  // Home field first: the strip you must come back to.
  islands.push({ name: ISLAND_NAMES[0], x: 0, y: 0, r: 620, peak: 60, home: true, hue: 0.36, trees: 26, houses: 7 });
  for (let i = 1; i < ISLAND_NAMES.length; i++) {
    const ang = (i / ISLAND_NAMES.length) * Math.PI * 2 + rng() * 0.5;
    const dist = 1900 + rng() * 3400;
    islands.push({
      name: ISLAND_NAMES[i],
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist,
      r: 380 + rng() * 520,
      peak: 40 + rng() * 190,
      home: false,
      hue: 0.3 + rng() * 0.14,
      trees: 12 + Math.floor(rng() * 26),
      houses: Math.floor(rng() * 6),
    });
  }
  // Ring course: a loose slalom heading north-east, each ring at a new height.
  const rings = [];
  for (let i = 0; i < 4; i++) {
    rings.push({
      x: 700 + i * 1050 + (i % 2 ? 520 : -200),
      y: 1100 + i * 950,
      altFt: 950 + (i % 3) * 420,
      radiusM: 95,
      done: false,
    });
  }
  // Drop zones sit on three named islands past the rings.
  const dropIslands = [islands[2], islands[4], islands[6]];
  const zones = dropIslands.map((isle) => ({
    x: isle.x, y: isle.y, island: isle.name, radiusM: 260, done: false,
  }));
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: (rng() - 0.5) * 16000, y: (rng() - 0.5) * 16000,
      altFt: 1500 + rng() * 2200, w: 260 + rng() * 520, puff: 3 + Math.floor(rng() * 4),
    });
  }
  return { islands, rings, zones, clouds, seed };
}

// Wind blows FROM a compass direction, in knots, and veers every ~35 s.
// The forecast lets the HUD warn the pilot before the shift lands.
export function windAt(tSec, seed = 7) {
  const step = Math.floor(tSec / 35);
  const rng = makeRng(seed * 131 + step * 17);
  const fromDeg = Math.floor(rng() * 360);
  const kt = 6 + Math.floor(rng() * 16);
  const nextRng = makeRng(seed * 131 + (step + 1) * 17);
  const nextFromDeg = Math.floor(nextRng() * 360);
  const nextKt = 6 + Math.floor(nextRng() * 16);
  const shiftInSec = Math.ceil((step + 1) * 35 - tSec);
  const rad = (fromDeg * Math.PI) / 180;
  return {
    fromDeg, kt, nextFromDeg, nextKt, shiftInSec,
    // drift vector the wind pushes the plane along (m/s), blowing toward from+180
    pushX: -Math.sin(rad) * kt * 0.514,
    pushY: -Math.cos(rad) * kt * 0.514,
  };
}

export function compassName(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

export function distanceM(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
