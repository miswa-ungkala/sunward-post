// The route: rings, then mail drops, then home. Score, combo, the
// postmaster's clock, and a live grade forecast that reads your pace.

import { SCORE, PAR_SECONDS, SORTIES } from './config.js';
import { distanceM } from './world.js';

export function newRoute(world) {
  return {
    sortie: 0,               // index into SORTIES
    score: 0,
    combo: 1,
    bestCombo: 1,
    bags: 4,                 // 3 needed, 1 spare for a miss
    bagsDropped: 0,
    ringsDone: 0,
    dropsDone: 0,
    elapsedSec: 0,
    finished: false,
    log: [],                 // last results, newest first
    world,
  };
}

export function currentTarget(route) {
  const w = route.world;
  if (route.sortie === 0) return w.rings.find((r) => !r.done) || null;
  if (route.sortie === 1) return w.zones.find((z) => !z.done) || null;
  return w.islands[0]; // home strip
}

export function objectiveText(route) {
  const t = currentTarget(route);
  if (route.finished) return 'ROUTE COMPLETE — POST DELIVERED';
  if (route.sortie === 0) return `THREAD RING ${route.ringsDone + 1} OF 4`;
  if (route.sortie === 1) return `DROP A MAILBAG ON ${t ? t.island.toUpperCase() : ''}`;
  return 'LAND AT SUNWARD FIELD';
}

function award(route, base, label) {
  const pts = Math.round(base * route.combo);
  route.score += pts;
  route.log.unshift({ label, pts });
  route.log = route.log.slice(0, 5);
  return pts;
}

function bumpCombo(route) {
  route.combo = Math.min(5, route.combo + 1);
  route.bestCombo = Math.max(route.bestCombo, route.combo);
}

// Called each step with the plane; returns event strings for sound/banner.
export function stepRoute(route, plane, dt) {
  const events = [];
  if (route.finished) return events;
  route.elapsedSec += dt;
  const w = route.world;

  if (route.sortie === 0) {
    const ring = w.rings.find((r) => !r.done);
    if (ring && distanceM(plane, ring) < ring.radiusM) {
      const altErr = Math.abs(plane.altFt - ring.altFt);
      if (altErr < 300) {
        ring.done = true;
        route.ringsDone++;
        const centred = altErr < 110 && distanceM(plane, ring) < 46;
        award(route, SCORE.ring + (centred ? SCORE.ringCentredBonus : 0),
          centred ? 'RING CENTRED' : 'RING THREADED');
        if (centred) bumpCombo(route); else route.combo = Math.max(1, route.combo - 1);
        events.push(centred ? 'ring-centred' : 'ring');
        if (route.ringsDone >= 4) { route.sortie = 1; events.push('sortie-drops'); }
      }
    }
  }
  return events;
}

// A dropped bag falls with the plane's forward speed; where it lands is
// the skill: lead the zone, mind the wind, don't drop from the stratosphere.
export function dropBag(route, plane) {
  if (route.bags <= 0) return null;
  route.bags--;
  route.bagsDropped++;
  const ms = plane.speedKt * 0.514;
  return {
    x: plane.x, y: plane.y, altFt: plane.altFt,
    vx: Math.sin(plane.headingRad) * ms,
    vy: Math.cos(plane.headingRad) * ms,
    vsFpm: plane.vsFpm,
  };
}

export function stepBag(route, bag, wind, dt) {
  bag.vsFpm -= 1900 * dt;                    // gravity, ft/min per second
  bag.altFt += (bag.vsFpm / 60) * dt;
  bag.vx += (wind.pushX - bag.vx) * 0.07 * dt; // drag toward the wind
  bag.vy += (wind.pushY - bag.vy) * 0.07 * dt;
  bag.x += bag.vx * dt;
  bag.y += bag.vy * dt;
  if (bag.altFt > 0) return null;
  // Landed: grade it against the current zone.
  const zone = route.world.zones.find((z) => !z.done);
  if (!zone || route.sortie !== 1) return { grade: 'lost', label: 'BAG IN THE SEA', pts: 0 };
  const d = distanceM(bag, zone);
  if (d < zone.radiusM * 0.42) {
    zone.done = true; route.dropsDone++;
    const pts = award(route, SCORE.dropPerfect, 'PERFECT DROP');
    bumpCombo(route);
    finishDrops(route);
    return { grade: 'perfect', label: 'PERFECT DROP!', pts };
  }
  if (d < zone.radiusM) {
    zone.done = true; route.dropsDone++;
    const pts = award(route, SCORE.dropGood, 'MAIL DELIVERED');
    finishDrops(route);
    return { grade: 'good', label: 'MAIL DELIVERED', pts };
  }
  if (d < zone.radiusM * 1.9) {
    const pts = award(route, SCORE.dropNear, 'NEAR — FISHERMEN WILL FETCH IT');
    route.combo = 1;
    return { grade: 'near', label: 'NEAR MISS', pts };
  }
  route.combo = 1;
  return { grade: 'lost', label: 'BAG IN THE SEA', pts: 0 };
}

function finishDrops(route) {
  if (route.dropsDone >= 3) route.sortie = 2;
}

export function finishLanding(route, plane, verdict) {
  // End-of-route bonuses are flat: the combo already paid out in the air.
  const smooth = verdict.kind === 'greased';
  const flat = (pts, label) => {
    route.score += pts;
    route.log.unshift({ label, pts });
    route.log = route.log.slice(0, 5);
    return pts;
  };
  let pts = flat(SCORE.landing + (smooth ? SCORE.landingSmoothBonus : 0), verdict.label);
  pts += flat(Math.round(plane.fuel) * SCORE.fuelBonusPerPct, 'FUEL TO SPARE');
  pts += flat(Math.round(plane.hull) * SCORE.hullBonusPerPct, 'HULL INTACT');
  const underPar = route.elapsedSec < PAR_SECONDS;
  if (underPar) pts += flat(1500, 'BEAT THE POSTMASTER');
  route.finished = true;
  return pts;
}

// The postmaster reads your pace and forecasts the grade live.
export function gradeForecast(route, plane) {
  const progress = (route.ringsDone + route.dropsDone + (route.sortie === 2 ? 1 : 0)) / 8;
  const pace = route.elapsedSec > 4 ? progress / (route.elapsedSec / PAR_SECONDS) : 1;
  let grade = 'C';
  if (pace > 1.25 && route.combo >= 3) grade = 'S';
  else if (pace > 1.05) grade = 'A';
  else if (pace > 0.82) grade = 'B';
  else if (pace < 0.5) grade = 'D';
  return { grade, pace, parLeftSec: Math.max(0, PAR_SECONDS - route.elapsedSec) };
}

export function sortieChecklist(route) {
  return SORTIES.map((s, i) => ({
    name: s.name,
    goal: s.goal,
    state: route.finished || i < route.sortie ? 'done' : i === route.sortie ? 'now' : 'next',
    detail: i === 0 ? `${route.ringsDone}/4 rings`
      : i === 1 ? `${route.dropsDone}/3 bags`
      : route.finished ? 'landed' : 'strip ahead',
  }));
}
