// The dawn archipelago: islands, a river mouth, lighthouse, runway and the
// ring gates, all placed by one seeded layout so terrain is recognisable and
// identical on every load. Drawing lives in render.js; this file is the map.
'use strict';
SW.world = (() => {
  const rand = SW.rng(20261221);
  // Islands sit at fixed bearings from the mail route; size and tree count
  // vary by seed. x is lateral (-1..1 across the view), z is depth 0..1.
  const islands = [];
  for (let i = 0; i < 14; i++) {
    islands.push({
      x: -1.15 + rand() * 2.3,
      z: 0.06 + rand() * 0.9,
      r: 60 + rand() * 150,
      trees: 3 + Math.floor(rand() * 7),
      peak: rand() < 0.4,
    });
  }
  islands.sort((a, b) => b.z - a.z); // far first, painter's order
  const clouds = [];
  for (let i = 0; i < 16; i++) {
    clouds.push({ x: rand(), y: 0.04 + rand() * 0.3, s: 0.6 + rand() * 1.1, drift: 2 + rand() * 5 });
  }
  const birds = [];
  for (let i = 0; i < 7; i++) birds.push({ x: 0.55 + rand() * 0.35, y: 0.16 + rand() * 0.14, ph: rand() * 6.28 });
  // The route: three sorties, each a short chain of goals. Ring gates carry
  // the altitude the pilot must match; the drop zone and runway end a sortie.
  const SORTIES = [
    { name: 'SORTIE 1 · HARBOUR DAWN', goals: [
      { kind: 'ring', label: 'Ring 1 · harbour gate', alt: 900, dist: 1400 },
      { kind: 'ring', label: 'Ring 2 · lighthouse turn', alt: 1150, dist: 2600 },
      { kind: 'drop', label: 'Drop mail · fishing village', alt: 800, dist: 3900 },
      { kind: 'land', label: 'Land · Sunward strip', alt: 0, dist: 5400 },
    ] },
    { name: 'SORTIE 2 · RIVER MAIL', goals: [
      { kind: 'ring', label: 'Ring 1 · river mouth', alt: 1050, dist: 1500 },
      { kind: 'ring', label: 'Ring 2 · twin peaks', alt: 1400, dist: 2900 },
      { kind: 'drop', label: 'Drop mail · hill post', alt: 950, dist: 4300 },
      { kind: 'land', label: 'Land · Sunward strip', alt: 0, dist: 5900 },
    ] },
    { name: 'SORTIE 3 · STORM LETTERS', goals: [
      { kind: 'ring', label: 'Ring 1 · gust front', alt: 1200, dist: 1600 },
      { kind: 'ring', label: 'Ring 2 · cloud shelf', alt: 1500, dist: 3100 },
      { kind: 'drop', label: 'Drop mail · storm isle', alt: 1000, dist: 4600 },
      { kind: 'land', label: 'Land · Sunward strip', alt: 0, dist: 6300 },
    ] },
  ];
  return { islands, clouds, birds, SORTIES };
})();
