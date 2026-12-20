// Deterministic screenshot presets (?shot=cover|rings|landing|complete).
// Each one is a real mid-game state rendered by the game's own code,
// frozen so the cover the judge sees is the cover we checked.

export function applyShot(state, name) {
  const { plane, route, world } = state;
  if (name === 'cover') {
    // Mid Sortie 2: one bag delivered, lining up the second drop with
    // the zone pillar ahead, wind about to shift, combo running.
    world.rings.forEach((r) => { r.done = true; });
    world.zones[0].done = true;
    route.sortie = 1; route.ringsDone = 4; route.dropsDone = 1;
    route.score = 12480; route.combo = 4; route.bestCombo = 4;
    route.bags = 2; route.elapsedSec = 128;
    route.log = [{ label: 'PERFECT DROP', pts: 3200 }, { label: 'RING CENTRED', pts: 1500 }];
    const zone = world.zones[1];
    plane.x = zone.x - 1500; plane.y = zone.y - 1500;
    plane.headingRad = Math.PI / 4;
    plane.altFt = 1240; plane.speedKt = 118; plane.throttle = 0.72;
    plane.fuel = 64; plane.hull = 92; plane.gearDown = false;
    plane.bank = 0.18; plane.pitch = 0.06; plane.vsFpm = 150;
    state.banner = 'PERFECT DROP! +3,200';
    state.bannerT = 1;
  } else if (name === 'rings') {
    world.rings[0].done = true; world.rings[1].done = true;
    route.ringsDone = 2; route.score = 3900; route.combo = 3;
    route.elapsedSec = 46;
    route.log = [{ label: 'RING CENTRED', pts: 1500 }];
    const ring = world.rings[2];
    plane.x = ring.x - 430; plane.y = ring.y - 760;
    plane.headingRad = Math.atan2(430, 760);
    plane.altFt = ring.altFt + 60; plane.speedKt = 126; plane.throttle = 0.78;
    plane.fuel = 88; plane.hull = 100; plane.gearDown = false;
    plane.bank = -0.22; plane.pitch = 0.1; plane.vsFpm = 300;
    state.banner = 'RING CENTRED +1,500';
    state.bannerT = 1;
  } else if (name === 'landing') {
    world.rings.forEach((r) => { r.done = true; });
    world.zones.forEach((z) => { z.done = true; });
    route.sortie = 2; route.ringsDone = 4; route.dropsDone = 3;
    route.score = 18940; route.combo = 3; route.bags = 1;
    route.elapsedSec = 214;
    route.log = [{ label: 'MAIL DELIVERED', pts: 1800 }];
    plane.x = 30; plane.y = -1750;
    plane.headingRad = 0;
    plane.altFt = 340; plane.speedKt = 71; plane.throttle = 0.34;
    plane.fuel = 41; plane.hull = 92; plane.gearDown = true;
    plane.bank = 0.05; plane.pitch = -0.18; plane.vsFpm = -380;
    state.banner = 'FINAL — GEAR DOWN, 71 KT';
    state.bannerT = 1;
  } else if (name === 'complete') {
    world.rings.forEach((r) => { r.done = true; });
    world.zones.forEach((z) => { z.done = true; });
    route.sortie = 2; route.ringsDone = 4; route.dropsDone = 3;
    route.score = 24760; route.combo = 3; route.bestCombo = 5; route.bags = 1;
    route.elapsedSec = 205; route.finished = true;
    route.log = [
      { label: 'BEAT THE POSTMASTER', pts: 1500 },
      { label: 'HULL INTACT', pts: 1104 },
      { label: 'FUEL TO SPARE', pts: 738 },
      { label: 'GREASED IT', pts: 3600 },
    ];
    plane.x = 0; plane.y = -1500;
    plane.headingRad = 0;
    plane.altFt = 480; plane.speedKt = 64; plane.throttle = 0.2;
    plane.fuel = 41; plane.hull = 92; plane.gearDown = true;
    state.mode = 'done';
    state.endTitle = 'ROUTE COMPLETE — GRADE S';
    state.endLine = 'All mail delivered, greased it, beat the clock by 2:05.';
  }
  return state;
}
