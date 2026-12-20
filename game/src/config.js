// Sunward Post tuning: one place for every number the flight model,
// the missions and the HUD agree on.

export const VIEW = { w: 1280, h: 800, focal: 620 };

export const PLANE = {
  maxSpeedKt: 168,      // full-throttle level speed
  stallKt: 54,          // below this the wing stops holding you
  cruiseKt: 118,
  maxAltFt: 4200,
  turnRate: 0.62,       // rad/s at full bank
  climbFpm: 1500,       // ft/min at full pitch, cruise speed
  fuelBurnPerSec: 0.16, // % of tank per second at full throttle
  startFuel: 100,
  startHull: 100,
};

export const SCORE = {
  ring: 900,
  ringCentredBonus: 600,
  dropPerfect: 1600,
  dropGood: 900,
  dropNear: 350,
  landing: 2400,
  landingSmoothBonus: 1200,
  fuelBonusPerPct: 18,
  hullBonusPerPct: 12,
};

export const PAR_SECONDS = 330; // the postmaster's clock for the whole route

export const PALETTE = {
  ink: '#173042',
  paper: 'rgba(255,250,238,0.94)',
  paperEdge: '#173042',
  accent: '#e4572e',
  gold: '#f2a007',
  teal: '#0e7c86',
  green: '#3d9970',
  red: '#c0392b',
  skyTop: '#7ec8e8',
  skyLow: '#dff4fb',
  seaTop: '#2fa8b8',
  seaLow: '#157a8c',
};

export const SORTIES = [
  { id: 'rings', name: 'SORTIE 1 · DAWN RINGS', goal: 'Thread 4 sky rings' },
  { id: 'drops', name: 'SORTIE 2 · MAIL DROPS', goal: 'Drop 3 mailbags on the zones' },
  { id: 'landing', name: 'SORTIE 3 · HOME STRIP', goal: 'Land at Sunward Field' },
];
