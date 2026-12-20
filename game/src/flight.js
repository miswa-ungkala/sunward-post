// Flight model: throttle, pitch, bank, stall, fuel and hull.
// Deliberately forgiving at cruise, honest at the edges: slow + nose-up
// stalls, fast + nose-down dives, and the ground always wins arguments.

import { PLANE } from './config.js';

export function newPlane() {
  return {
    x: -1400, y: -1900,          // metres, world frame (x east, y north)
    altFt: 1250,
    headingRad: Math.PI / 4,     // north-east, toward the ring course
    speedKt: 118,
    throttle: 0.72,
    pitch: 0,                    // -1 dive .. 1 climb (pilot input, smoothed)
    bank: 0,                     // -1 left .. 1 right (pilot input, smoothed)
    vsFpm: 0,
    fuel: PLANE.startFuel,
    hull: PLANE.startHull,
    gearDown: true,
    stalled: false,
    grounded: false,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// input: { pitchIn, bankIn, throttleIn } each -1..1 (throttleIn is a rate).
// wind: { pushX, pushY } m/s. Returns events that happened this step.
export function stepFlight(plane, input, wind, dt) {
  const events = [];
  plane.throttle = clamp(plane.throttle + input.throttleIn * 0.55 * dt, 0, 1);
  plane.pitch += (input.pitchIn - plane.pitch) * Math.min(1, dt * 3.2);
  plane.bank += (input.bankIn - plane.bank) * Math.min(1, dt * 3.6);

  const wasStalled = plane.stalled;
  plane.stalled = plane.speedKt < PLANE.stallKt && plane.altFt > 30;
  if (plane.stalled && !wasStalled) events.push('stall-start');
  if (!plane.stalled && wasStalled) events.push('stall-end');

  // Speed chases throttle, trades against pitch: climb bleeds, dive gains.
  const targetKt = plane.throttle * PLANE.maxSpeedKt - plane.pitch * 34;
  plane.speedKt += (targetKt - plane.speedKt) * Math.min(1, dt * 0.55);
  plane.speedKt = clamp(plane.speedKt, 0, 215);

  // Bank turns the nose; a stalled wing barely turns at all.
  const authority = plane.stalled ? 0.25 : clamp(plane.speedKt / 90, 0.35, 1.15);
  plane.headingRad += plane.bank * PLANE.turnRate * authority * dt;

  // Vertical speed from pitch and airspeed; stall = sink whatever you do.
  let vs = plane.pitch * PLANE.climbFpm * clamp(plane.speedKt / PLANE.cruiseKt, 0.2, 1.5);
  if (plane.stalled) vs = -1150;
  if (plane.throttle < 0.12 && plane.speedKt < 70) vs -= 420; // glide sink
  plane.vsFpm = vs;
  plane.altFt = clamp(plane.altFt + (vs / 60) * dt, 0, PLANE.maxAltFt);

  // Ground roll / arrival.
  plane.grounded = plane.altFt <= 2;
  if (plane.grounded) {
    plane.speedKt = Math.max(0, plane.speedKt - 26 * dt);
    plane.vsFpm = 0;
  }

  // Move through the world, plus wind drift.
  const ms = plane.speedKt * 0.514;
  plane.x += (Math.sin(plane.headingRad) * ms + wind.pushX) * dt;
  plane.y += (Math.cos(plane.headingRad) * ms + wind.pushY) * dt;

  // Fuel: idle sips, full throttle drinks.
  if (!plane.grounded || plane.throttle > 0.05) {
    plane.fuel = Math.max(0, plane.fuel - PLANE.fuelBurnPerSec * (0.25 + plane.throttle) * dt);
  }
  if (plane.fuel <= 0 && plane.throttle > 0) {
    plane.throttle = 0;
    events.push('fuel-empty');
  }
  return events;
}

export function headingDeg(plane) {
  const deg = (plane.headingRad * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

// Judge a touchdown: where, how fast, how hard, gear or belly.
export function judgeTouchdown(plane, onStrip) {
  if (!onStrip) return { kind: 'ditch', label: 'DITCHED OFF THE STRIP', hullLoss: 55 };
  if (!plane.gearDown) return { kind: 'belly', label: 'BELLY LANDING!', hullLoss: 34 };
  if (plane.speedKt > 92) return { kind: 'hot', label: 'TOO HOT — RAN LONG', hullLoss: 26 };
  if (plane.vsFpm < -750) return { kind: 'hard', label: 'HARD ARRIVAL', hullLoss: 20 };
  if (plane.speedKt <= 74 && plane.vsFpm >= -420) return { kind: 'greased', label: 'GREASED IT', hullLoss: 0 };
  return { kind: 'firm', label: 'FIRM BUT FINE', hullLoss: 6 };
}
