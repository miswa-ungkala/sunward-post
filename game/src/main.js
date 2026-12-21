// Game loop and screens: title, flying, pause, sortie complete. Screenshot
// poses (?shot=cover|rings|drop|landing) freeze real flight states so the
// cover is the game itself at its best, never a menu.
'use strict';
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  SW.input.attach(canvas);

  let mode = 'title';            // title | flying | paused | done
  let sortieIndex = 0;
  let carry = null;
  let state = SW.missions.newFlight(0, null);
  let last = performance.now();
  let titleT = 0;

  function fitCanvas() {
    const scale = Math.min(innerWidth / SW.W, innerHeight / SW.H);
    canvas.style.width = `${Math.floor(SW.W * scale)}px`;
    canvas.style.height = `${Math.floor(SW.H * scale)}px`;
  }
  addEventListener('resize', fitCanvas);
  fitCanvas();

  function startSortie(index, keepCarry) {
    sortieIndex = index;
    state = SW.missions.newFlight(index, keepCarry ? carry : null);
    mode = 'flying';
  }
  // Frozen poses for screenshots: the same state shape the live game flies,
  // parked mid-action with the ring, drop zone or runway in frame.
  function pose(name) {
    if (name === 'cover') {
      state = SW.missions.newFlight(1, { score: 12480, fuel: 68, hull: 92 });
      state.goals[0].done = true; state.goals[0].result = 'PERFECT RING +1,500';
      state.goalIndex = 1;
      state.flown = state.goals[1].dist - 420;
      state.alt = 1360; state.speed = 118; state.heading = 42;
      state.vsi = 320; state.bank = 0.18; state.pitch = 0.22; state.x = 0.06;
      state.time = 96; state.parcels = 3;
      state.message = 'Ring 2 ahead — match 1,400 ft!';
      state.messageT = 99;
    } else if (name === 'rings') {
      state = SW.missions.newFlight(0, { score: 3900, fuel: 76, hull: 100 });
      state.flown = state.goals[0].dist - 260;
      state.alt = 920; state.speed = 104; state.heading = 18;
      state.vsi = 140; state.bank = -0.3; state.pitch = 0.1; state.x = -0.12;
      state.time = 41; state.message = 'Thread the gold ring — match its altitude!';
      state.messageT = 99;
    } else if (name === 'drop') {
      state = SW.missions.newFlight(1, { score: 8600, fuel: 57, hull: 88 });
      state.goals[0].done = true; state.goals[1].done = true;
      state.goalIndex = 2;
      state.flown = state.goals[2].dist - 180;
      state.alt = 980; state.speed = 96; state.heading = 64;
      state.vsi = -60; state.bank = 0.1; state.pitch = -0.05; state.x = 0.04;
      state.time = 158; state.parcels = 2;
      state.dropped = { x: -30, y: 60 };
      state.message = 'Over the village — SPACE to drop the mail!';
      state.messageT = 99;
    } else if (name === 'landing') {
      state = SW.missions.newFlight(2, { score: 15200, fuel: 44, hull: 84 });
      state.goals[0].done = true; state.goals[1].done = true; state.goals[2].done = true;
      state.goalIndex = 3;
      state.flown = state.goals[3].dist - 320;
      state.alt = 210; state.speed = 88; state.heading = 90;
      state.vsi = -240; state.bank = 0.05; state.pitch = -0.18; state.x = 0.08;
      state.throttle = 0.34; state.time = 231; state.parcels = 1;
      state.message = 'Final approach: centre up, slow below 108 kt, sink gently.';
      state.messageT = 99;
    }
    mode = 'flying';
    SW.render.scene(ctx, state, 12.5);
  }

  function overlayPanel(w, h) {
    SW.hud.panel(ctx, 640 - w / 2, 400 - h / 2, w, h, 22);
  }
  function drawTitle() {
    titleT += 1 / 60;
    const demo = SW.missions.newFlight(1, { score: 12480, fuel: 68, hull: 92 });
    demo.goals[0].done = true; demo.goalIndex = 1;
    demo.flown = demo.goals[1].dist - 420;
    demo.alt = 1360; demo.bank = Math.sin(titleT * 0.7) * 0.22;
    demo.pitch = 0.2; demo.message = ''; demo.messageT = 0; demo.time = 96;
    SW.render.scene(ctx, demo, titleT);
    overlayPanel(760, 330);
    SW.hud.label(ctx, '✉ SUNWARD POST', 640, 316, 54, SW.COLORS.ink, 'center');
    SW.hud.label(ctx, 'DAWN MAIL RUN — three sorties over the archipelago', 640, 352, 21, '#a8761f', 'center');
    SW.hud.label(ctx, 'Thread gold rings · drop mail on villages · grease the landing', 640, 392, 20, SW.COLORS.teal, 'center');
    SW.hud.label(ctx, '← → bank    ↑ ↓ climb / sink    W / S throttle    SPACE drop', 640, 436, 20, SW.COLORS.ink, 'center');
    SW.hud.label(ctx, 'Watch fuel, hull and the gusting wind. Grade S awaits.', 640, 468, 18, '#6b7a85', 'center');
    ctx.fillStyle = '#2e9e4f';
    ctx.beginPath(); ctx.roundRect(520, 492, 240, 54, 16); ctx.fill();
    SW.hud.bigNum(ctx, '▶ FLY', 640, 530, 30, '#ffffff', 'center');
  }
  function drawDone() {
    SW.render.scene(ctx, state, state.time);
    overlayPanel(720, 340);
    const lastSortie = sortieIndex >= SW.world.SORTIES.length - 1;
    SW.hud.label(ctx, state.won ? (lastSortie ? '✉ ALL MAIL DELIVERED!' : '✉ SORTIE COMPLETE') : 'FLIGHT OVER',
      640, 318, 42, SW.COLORS.ink, 'center');
    if (!state.won && state.crashReason) {
      SW.hud.label(ctx, state.crashReason, 640, 352, 19, SW.COLORS.red, 'center');
    }
    SW.hud.label(ctx, 'SCORE', 470, 402, 16, '#a8761f', 'center');
    SW.hud.bigNum(ctx, SW.fmt(state.score), 470, 448, 46, SW.COLORS.ink, 'center');
    SW.hud.label(ctx, 'GRADE', 640, 402, 16, '#a8761f', 'center');
    SW.hud.bigNum(ctx, SW.missions.gradeFor(state), 640, 448, 46, '#2e9e4f', 'center');
    SW.hud.label(ctx, 'HULL / FUEL', 810, 402, 16, '#a8761f', 'center');
    SW.hud.bigNum(ctx, `${Math.round(state.hull)}% / ${Math.round(state.fuel)}%`, 810, 448, 34, SW.COLORS.ink, 'center');
    const lines = state.goals.map((g) => `${g.done ? '✓' : '·'} ${g.label}${g.result ? ' — ' + g.result : ''}`);
    lines.forEach((line, i) => SW.hud.label(ctx, line, 640, 486 + i * 26, 17, '#44555f', 'center'));
    SW.hud.label(ctx, state.won && !lastSortie ? 'ENTER — next sortie · R — refly' : 'R — fly again',
      640, 612, 19, SW.COLORS.teal, 'center');
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const actions = SW.input.takeActions();
    if (actions.mute) SW.audio.toggleMute();
    if (mode === 'title') {
      drawTitle();
      if (actions.start || actions.next) startSortie(0, false);
    } else if (mode === 'flying') {
      if (actions.pause) mode = 'paused';
      const events = [];
      SW.missions.step(state, SW.input.read(), dt, events);
      events.forEach((e) => SW.audio.play(e));
      SW.audio.setThrottle(state.throttle, !state.over);
      SW.render.scene(ctx, state, state.time);
      if (state.over) {
        carry = { score: state.score, fuel: Math.min(100, state.fuel + 26), hull: Math.min(100, state.hull + 14) };
        mode = 'done';
      }
    } else if (mode === 'paused') {
      SW.render.scene(ctx, state, state.time);
      overlayPanel(420, 170);
      SW.hud.label(ctx, '⏸ PAUSED', 640, 392, 40, SW.COLORS.ink, 'center');
      SW.hud.label(ctx, 'P — resume · R — restart sortie', 640, 434, 18, '#6b7a85', 'center');
      if (actions.pause || actions.start) mode = 'flying';
      if (actions.restart) startSortie(sortieIndex, sortieIndex > 0);
    } else if (mode === 'done') {
      drawDone();
      SW.audio.setThrottle(0, false);
      if (actions.next && state.won && sortieIndex < SW.world.SORTIES.length - 1) {
        startSortie(sortieIndex + 1, true);
      } else if (actions.restart || actions.next) {
        carry = null;
        startSortie(0, false);
      }
    }
    requestAnimationFrame(frame);
  }
  if (shot) pose(shot);
  else requestAnimationFrame(frame);
  // Test hook: lets a headless check step the real flight model and read
  // state without a human at the keys. Harmless in normal play.
  window.__sunward = { SW, get state() { return state; }, startSortie };
})();
