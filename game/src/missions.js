// Mission logic: goals, scoring, grade forecast and the end-of-sortie rules.
// Pure state transitions — input.js feeds it, render.js only reads it.
'use strict';
SW.missions = (() => {
  const { clamp } = SW;
  function newFlight(sortieIndex, carry) {
    const sortie = SW.world.SORTIES[sortieIndex];
    return {
      sortieIndex, sortieName: sortie.name,
      goals: sortie.goals.map((g) => ({ ...g, done: false, result: '' })),
      goalIndex: 0,
      x: 0, bank: 0, pitch: 0,
      alt: 1240, vsi: 320, speed: 118, throttle: 0.62, heading: 42,
      fuel: carry ? carry.fuel : 82, hull: carry ? carry.hull : 100,
      parcels: 3, score: carry ? carry.score : 0,
      flown: 0, time: 0, wind: 9, gust: 0,
      message: 'Thread the gold ring — match its altitude!',
      messageT: 6, over: false, won: false, dropped: null, flash: 0,
    };
  }
  function gradeFor(s) {
    // Forecast shown live on the HUD: goals banked, hull kept, fuel spared.
    const done = s.goals.filter((g) => g.done).length;
    const pts = done * 22 + s.hull * 0.32 + s.fuel * 0.22 + (s.score > 9000 ? 22 : s.score > 4000 ? 10 : 0);
    if (pts >= 104) return 'S';
    if (pts >= 86) return 'A';
    if (pts >= 66) return 'B';
    if (pts >= 46) return 'C';
    return 'D';
  }
  function currentGoal(s) { return s.goals[s.goalIndex] || null; }
  function distanceToGoal(s) {
    const g = currentGoal(s);
    return g ? Math.max(0, Math.round(g.dist - s.flown)) : 0;
  }
  function say(s, text) { s.message = text; s.messageT = 4.5; }
  function completeGoal(s, result, points) {
    const g = currentGoal(s);
    if (!g) return;
    g.done = true; g.result = result;
    s.score += points; s.flash = 1;
    s.goalIndex += 1;
    const next = currentGoal(s);
    say(s, next ? `${result}  Next: ${next.label}` : `${result}  Sortie complete!`);
    if (!next) { s.over = true; s.won = true; }
  }
  // One physics step. controls: {bank:-1..1, pitch:-1..1, throttle:-1..1, drop:bool}
  function step(s, c, dt, events) {
    if (s.over) return;
    s.time += dt;
    if (s.messageT > 0) s.messageT -= dt;
    if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 1.4);
    // Wind builds through a sortie and gusts in the storm letters run.
    s.wind = 8 + s.sortieIndex * 5 + Math.sin(s.time * 0.23) * 4;
    s.gust = s.sortieIndex === 2 ? Math.sin(s.time * 0.9) * 0.35 : Math.sin(s.time * 0.5) * 0.12;
    // Flight model: throttle sets speed, pitch trades speed for climb,
    // bank turns the heading and slides the plane across the route.
    s.throttle = clamp(s.throttle + c.throttle * dt * 0.55, 0, 1);
    const targetSpeed = 62 + s.throttle * 96 - s.pitch * 16;
    s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 0.8);
    s.pitch += (c.pitch - s.pitch) * Math.min(1, dt * 3.2);
    s.bank += (c.bank - s.bank) * Math.min(1, dt * 3.6);
    s.vsi = s.pitch * 1150 - (s.speed < 74 ? 520 : 0); // stall sink
    s.alt = clamp(s.alt + s.vsi * dt / 60 * 5.2, 0, 2600);
    s.heading = (s.heading + s.bank * dt * 14 + 360) % 360;
    s.x = clamp(s.x + (s.bank * 0.55 + s.gust * 0.22) * dt, -1.25, 1.25);
    s.flown += s.speed * dt * 2.05;
    // Fuel and wear turn a sortie into decisions, not a joyride.
    s.fuel = clamp(s.fuel - dt * (0.55 + s.throttle * 1.15), 0, 100);
    if (s.fuel <= 0) { s.throttle = 0; if (s.alt <= 2) return crash(s, 'Out of fuel — ditched in the shallows.'); }
    if (s.alt <= 2 && currentGoal(s)?.kind !== 'land') {
      s.hull -= dt * 26;
      say(s, 'Too low! Climb — the sea is chewing the hull.');
      if (s.hull <= 0) return crash(s, 'Hull gone — the mail swims home.');
    }
    if (s.dropped) {
      s.dropped.y += dt * 260; s.dropped.x += dt * s.wind * 1.6;
      if (s.dropped.y > 470) s.dropped = null;
    }
    checkGoal(s, c, events);
  }
  function crash(s, why) {
    s.over = true; s.won = false; s.hull = Math.max(0, s.hull);
    say(s, why); s.crashReason = why;
  }
  function checkGoal(s, c, events) {
    const g = currentGoal(s);
    if (!g || s.flown < g.dist) return;
    if (g.kind === 'ring') {
      const altErr = Math.abs(s.alt - g.alt);
      const laneErr = Math.abs(s.x);
      if (altErr <= 130 && laneErr <= 0.34) {
        const perfect = altErr <= 55 && laneErr <= 0.16;
        events.push(perfect ? 'perfect' : 'ring');
        completeGoal(s, perfect ? 'PERFECT RING +1,500' : 'Ring threaded +900', perfect ? 1500 : 900);
      } else if (altErr <= 260 && laneErr <= 0.55) {
        s.hull = clamp(s.hull - 9, 0, 100); events.push('scrape');
        completeGoal(s, 'Clipped the ring −9 hull +350', 350);
      } else {
        events.push('miss');
        completeGoal(s, 'Ring missed +0', 0);
      }
    } else if (g.kind === 'drop') {
      if (c.drop && s.parcels > 0) {
        s.parcels -= 1;
        s.dropped = { x: 0, y: 0 };
        const aim = Math.abs(s.x) + Math.abs(s.alt - g.alt) / 900;
        const bull = aim <= 0.22;
        events.push(bull ? 'perfect' : 'drop');
        completeGoal(s, bull ? 'BULLSEYE DROP +1,800' : 'Parcel away +1,000', bull ? 1800 : 1000);
      } else if (s.flown > g.dist + 700) {
        events.push('miss');
        completeGoal(s, 'Drop window missed +0', 0);
      } else {
        say(s, 'Over the village — SPACE to drop the mail!');
      }
    } else if (g.kind === 'land') {
      const aligned = Math.abs(s.x) <= 0.3;
      if (s.alt <= 85 && aligned && s.speed <= 108) {
        const greased = s.speed <= 88 && Math.abs(s.x) <= 0.14;
        events.push(greased ? 'perfect' : 'land');
        s.score += greased ? 2000 : 1200;
        completeGoal(s, greased ? 'GREASED LANDING +2,000' : 'Touchdown +1,200', 0);
      } else if (s.flown > g.dist + 1600) {
        events.push('miss');
        completeGoal(s, 'Overshot the strip +0', 0);
      } else {
        say(s, 'Final approach: centre up, slow below 108 kt, sink gently.');
      }
    }
  }
  return { newFlight, gradeFor, currentGoal, distanceToGoal, step };
})();
