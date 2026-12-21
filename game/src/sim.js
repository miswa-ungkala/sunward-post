// Pure flight model — no DOM. Energy is the game: altitude trades with
// speed, thermals give free lift, sunlight charges the battery, and the
// little motor (SHIFT) burns that battery when the valley runs out of lift.
import { START, LIMITS, PARCELS, gradeFor } from './config.js';
import { GOALS, GATE, VILLAGES, STRIP, thermalLiftAt, inSunbeam, stormHit } from './world.js';

export function newFlight() {
  return {
    t: 0, x: START.x, alt: START.alt, spd: START.spd, lat: START.lat,
    bank: 0, pitch: 0, vario: 0, battery: START.battery, solar: 0,
    lift: 0, wind: 9, parcels: PARCELS, score: 0, chain: 0, hull: 100,
    goal: 0, done: [], msg: 'FIND THE RISING AIR', over: false, won: false,
    droppedAt: [], stormWarned: false,
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function complete(s, bonus) {
  const g = GOALS[s.goal];
  s.done.push(g.id); s.chain += 1;
  const pts = g.pts + bonus + s.chain * 120;
  s.score += pts; s.msg = `${g.label}  +${pts.toLocaleString('en-US')}`;
  s.goal += 1;
  if (s.goal >= GOALS.length) { s.over = true; s.won = true; s.msg = 'ROUTE COMPLETE — MAIL DELIVERED'; }
}

// input: {pitch:-1..1, bank:-1..1, motor:bool, drop:bool}
export function step(s, input, dt) {
  if (s.over) return s;
  s.t += dt;
  s.pitch = clamp(input.pitch || 0, -1, 1);
  s.bank = clamp(input.bank || 0, -1, 1);
  // Speed/altitude trade: nose down gains speed, nose up bleeds it.
  s.spd = clamp(s.spd + ((62 - s.pitch * 28) - s.spd) * 0.55 * dt, LIMITS.spdMin, LIMITS.spdMax);
  const sink = 130 + s.parcels * 26 + Math.abs(s.bank) * 130 + (s.spd < 42 ? 320 : 0); // fpm, parcels weigh
  s.lift = thermalLiftAt(s.x, s.lat);
  let motorLift = 0;
  if (input.motor && s.battery > 1) { motorLift = 620; s.battery = Math.max(0, s.battery - 5.2 * dt); }
  s.vario = s.lift + motorLift - sink + s.pitch * 1750;
  s.alt = clamp(s.alt + (s.vario / 60) * dt, 0, LIMITS.altMax);
  s.lat = clamp(s.lat + s.bank * 95 * dt + s.wind * 0.55 * dt, -LIMITS.latMax, LIMITS.latMax);
  s.wind = 9 + Math.sin(s.x / 1400) * 5;
  s.x += s.spd * 0.92 * dt;
  // Sunlight: wings always sip, the sunbeam shaft gulps.
  const beam = inSunbeam(s.x, s.alt);
  s.solar = beam ? 1480 : 210;
  s.battery = clamp(s.battery + (beam ? 4.6 : 0.35) * dt, 0, 100);
  if (stormHit(s.x, s.lat)) {
    s.hull = Math.max(0, s.hull - 7 * dt);
    s.alt = clamp(s.alt - 260 * dt, 0, LIMITS.altMax);
    if (!s.stormWarned) { s.msg = 'STORM CELL — TURBULENCE!'; s.stormWarned = true; }
  }
  if (s.alt <= 2 && s.x < STRIP.x - 260) { s.over = true; s.msg = 'OUT OF LIFT — GLIDER DOWN IN THE VALLEY'; }
  if (s.hull <= 0) { s.over = true; s.msg = 'STORM TORE THE WING — ROUTE LOST'; }

  const g = GOALS[s.goal];
  if (!g) return s;
  if (g.id === 'thermal' && s.alt >= 2200) complete(s, Math.round(s.lift / 4));
  else if (g.id === 'gate' && s.x >= GATE.x) {
    const ok = s.alt >= GATE.altLo && s.alt <= GATE.altHi && Math.abs(s.lat - GATE.lat) < 190;
    if (ok) complete(s, 500); else { s.chain = 0; complete(s, -700); }
  } else if (g.id.startsWith('drop')) {
    const v = VILLAGES[Number(g.id.slice(4)) - 1];
    if (input.drop && s.parcels > 0) {
      s.parcels -= 1; s.droppedAt.push({ x: s.x, lat: s.lat, village: v.name });
      const err = Math.hypot(s.x - v.x, (s.lat - v.lat) * 1.5);
      complete(s, err < 160 ? 800 : err < 340 ? 350 : -500);
    } else if (s.x > v.x + 700) { s.chain = 0; complete(s, -900); } // missed village
  } else if (g.id === 'charge' && s.battery >= 85) complete(s, 400);
  else if (g.id === 'charge' && s.x > 6400) { s.chain = 0; complete(s, -600); }
  else if (g.id === 'storm' && s.x >= 8700) complete(s, s.hull > 92 ? 600 : 0);
  else if (g.id === 'land' && s.x >= STRIP.x - 250 && s.alt <= 230) {
    complete(s, s.spd < 72 && Math.abs(s.lat - STRIP.lat) < 150 ? 900 : 150);
  } else if (g.id === 'land' && s.x > STRIP.x + 900) {
    s.over = true; s.msg = 'OVERSHOT THE STRIP — ROUTE LOST';
  }
  return s;
}
export function heading(s) { return Math.round(42 + s.bank * 28 + 360) % 360; }
export function forecast(s) { return gradeFor(s.score + (GOALS.length - s.goal) * 2100); }
export function nextGoal(s) { return GOALS[s.goal] || null; }

// Autopilot used by the test harness: energy-aware, flies the whole route.
export function autopilot(s) {
  const g = GOALS[s.goal];
  let targetAlt = 2000, targetLat = 0, drop = false, motor = false;
  if (g) {
    if (g.id === 'thermal') { targetAlt = 2450; targetLat = -60; }
    if (g.id === 'gate') { targetAlt = 2100; targetLat = GATE.lat; }
    if (g.id.startsWith('drop')) {
      const v = VILLAGES[Number(g.id.slice(4)) - 1];
      targetAlt = 880; targetLat = v.lat;
      if (Math.abs(s.x - v.x) < 95 && Math.abs(s.lat - v.lat) < 160) drop = true;
    }
    if (g.id === 'charge') { targetAlt = 2250; targetLat = -60; }
    if (g.id === 'storm') { targetAlt = 1200; targetLat = -230; }
    if (g.id === 'land') { targetAlt = Math.max(40, 920 - (s.x - 9500) * 0.55); targetLat = STRIP.lat; }
  }
  // Motor only to escape a sink-out, never on final approach.
  if (s.alt < 1050 && s.lift < 200 && (!g || g.id !== 'land')) motor = s.battery > 18;
  let pitch = clamp((targetAlt - s.alt) / 380, -1, 0.55);
  const bank = clamp((targetLat - s.lat) / 150, -1, 1);
  return { pitch, bank, motor, drop };
}
