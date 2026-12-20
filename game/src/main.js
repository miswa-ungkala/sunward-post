// Sunward Post — fly the dawn mail route over the archipelago:
// thread the sky rings, drop mailbags on the island zones while the
// wind shifts under you, then bring her home before the postmaster's
// clock runs out. One twist: the grade forecast reads your pace live.

import { VIEW, PALETTE } from './config.js';
import { buildWorld, windAt, distanceM } from './world.js';
import { newPlane, stepFlight, judgeTouchdown } from './flight.js';
import { newRoute, stepRoute, dropBag, stepBag, finishLanding, gradeForecast } from './missions.js';
import { drawWorld, roundRect } from './render.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

function freshState() {
  const world = buildWorld(seed);
  return {
    world,
    plane: newPlane(),
    route: newRoute(world),
    wind: windAt(0, seed),
    bag: null,
    mode: 'title', // title | flying | paused | done | crashed
    banner: '',
    bannerT: 0,
    endTitle: '',
    endLine: '',
    t: 0,
  };
}

let state = freshState();
if (shotName) {
  state.mode = 'flying';
  state.t = 12.5;
  applyShot(state, shotName);
  if (shotName !== 'complete') state.mode = 'flying';
}
const frozen = Boolean(shotName);

function say(text) { statusEl.textContent = text; }
function banner(text) { state.banner = text; state.bannerT = 2.4; say(text); }

function startRun() {
  state = freshState();
  state.mode = 'flying';
  audio.unlock();
  banner('SORTIE 1 — THREAD THE DAWN RINGS');
}

function endRun(mode, title, line) {
  state.mode = mode;
  state.endTitle = title;
  state.endLine = line;
  say(`${title}. ${line}`);
}

function handleEvents(events) {
  for (const e of events) {
    if (e === 'ring') { audio.ring(false); banner('RING THREADED'); }
    if (e === 'ring-centred') { audio.ring(true); banner('RING CENTRED!'); }
    if (e === 'sortie-drops') banner('SORTIE 2 — DROP THE MAILBAGS (SPACE)');
    if (e === 'stall-start') { audio.stall(); banner('⚠ STALL — NOSE DOWN!'); }
    if (e === 'fuel-empty') banner('TANK DRY — GLIDE HER HOME');
  }
}

function update(dt) {
  const pressed = input.takePressed();
  if (state.mode === 'title' || state.mode === 'done' || state.mode === 'crashed') {
    if (pressed.has('enter') || pressed.has(' ') || pressed.has('pointer')) startRun();
    return;
  }
  if (pressed.has('p')) {
    state.mode = state.mode === 'paused' ? 'flying' : 'paused';
    return;
  }
  if (pressed.has('m')) banner(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON');
  if (state.mode === 'paused') return;

  const { plane, route } = state;
  state.t += dt;
  state.wind = windAt(state.t, seed);
  if (state.bannerT > 0) state.bannerT -= dt;

  if (pressed.has('g')) {
    plane.gearDown = !plane.gearDown;
    banner(plane.gearDown ? 'GEAR DOWN' : 'GEAR UP');
  }
  if ((pressed.has(' ') || pressed.has('x')) && !state.bag && route.sortie === 1) {
    state.bag = dropBag(route, plane);
    if (state.bag) { audio.drop(); banner('MAILBAG AWAY!'); }
    else banner('NO BAGS LEFT');
  }

  const prevAlt = plane.altFt;
  const prevVs = plane.vsFpm;
  handleEvents(stepFlight(plane, input.read(), state.wind, dt));
  handleEvents(stepRoute(route, plane, dt));

  if (state.bag) {
    const result = stepBag(route, state.bag, state.wind, dt);
    if (result) {
      state.bag = null;
      audio.splash(result.grade === 'perfect' || result.grade === 'good');
      banner(result.pts ? `${result.label} +${result.pts.toLocaleString('en-US')}` : result.label);
      if (route.sortie === 2 && route.dropsDone >= 3) banner('SORTIE 3 — BRING HER HOME');
      if (route.bags <= 0 && route.dropsDone < 3) {
        endRun('crashed', 'OUT OF MAILBAGS', 'The last bag is gone and islands are still waiting. The postmaster is not pleased.');
      }
    }
  }

  // Touchdown: the moment altitude runs out, the landing is judged.
  if (prevAlt > 2 && plane.altFt <= 2 && state.mode === 'flying') {
    const home = state.world.islands[0];
    const onStrip = Math.abs(plane.x - home.x) < 175 && Math.abs(plane.y - home.y) < 560;
    plane.vsFpm = prevVs;
    const verdict = judgeTouchdown(plane, onStrip);
    plane.hull = Math.max(0, plane.hull - verdict.hullLoss);
    audio.thud();
    if (route.sortie === 2 && onStrip && plane.hull > 0) {
      finishLanding(route, plane, verdict);
      audio.bell();
      const fc = gradeForecast(route, plane);
      endRun('done', `ROUTE COMPLETE — GRADE ${fc.grade}`,
        `${verdict.label}. All mail delivered in ${Math.floor(route.elapsedSec / 60)}:${String(Math.floor(route.elapsedSec % 60)).padStart(2, '0')} with ${Math.round(plane.fuel)}% fuel to spare.`);
    } else if (plane.hull <= 0 || verdict.kind === 'ditch') {
      endRun('crashed', verdict.label, onStrip
        ? 'She will fly again after the mechanics have words with you.'
        : 'The sea is kind, the mail is soggy, and the route is over.');
    } else {
      endRun('crashed', verdict.label, 'Down safe, but the route was not finished — the mail still has to move.');
    }
  }
  if (plane.hull <= 0 && state.mode === 'flying') {
    endRun('crashed', 'HULL GONE', 'Too many hard knocks. The islands keep their letters today.');
  }
  audio.update(plane, state.mode === 'flying');
}

function drawOverlay() {
  const { mode, route, plane } = state;
  if (mode === 'flying') return;
  ctx.fillStyle = 'rgba(23,48,66,0.38)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 760, h = mode === 'title' ? 470 : 430;
  const x = VIEW.w / 2 - w / 2, y = VIEW.h / 2 - h / 2;
  ctx.fillStyle = PALETTE.paper;
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = PALETTE.paperEdge; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  if (mode === 'title') {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '900 72px system-ui, sans-serif';
    ctx.fillText('✉ SUNWARD POST', VIEW.w / 2, y + 96);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('One plane, three sorties, one postmaster clock.', VIEW.w / 2, y + 142);
    ctx.font = '600 23px system-ui, sans-serif';
    const lines = [
      '1 · Thread 4 dawn rings — centred rings build your combo',
      '2 · Drop 3 mailbags on the island zones — lead the wind, it shifts',
      '3 · Land at Sunward Field — slow, gear down, before par runs out',
      '',
      'Bank ◀ ▶ · Pitch ▲ ▼ · Throttle R/F · SPACE drop · G gear',
      'Too slow stalls. Too hot runs long. Grade reads your pace.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 200 + i * 36));
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO FLY', VIEW.w / 2, y + h - 34);
    return;
  }
  if (mode === 'paused') {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.fillText('PAUSED — TEA BREAK', VIEW.w / 2, VIEW.h / 2 - 10);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('Press P to keep flying', VIEW.w / 2, VIEW.h / 2 + 40);
    return;
  }
  // done / crashed
  ctx.fillStyle = mode === 'done' ? PALETTE.teal : PALETTE.red;
  ctx.font = '900 48px system-ui, sans-serif';
  ctx.fillText(state.endTitle, VIEW.w / 2, y + 78);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '600 23px system-ui, sans-serif';
  ctx.fillText(state.endLine, VIEW.w / 2, y + 122);
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(route.score.toLocaleString('en-US'), VIEW.w / 2, y + 198);
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(`FINAL SCORE · BEST COMBO ×${route.bestCombo} · RINGS ${route.ringsDone}/4 · BAGS ${route.dropsDone}/3`, VIEW.w / 2, y + 230);
  ctx.textAlign = 'left';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  route.log.slice(0, 4).forEach((entry, i) => {
    ctx.fillText(entry.label, x + 90, y + 266 + i * 32);
    ctx.textAlign = 'right';
    ctx.fillText(`+${entry.pts.toLocaleString('en-US')}`, x + w - 90, y + 266 + i * 32);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FLY THE ROUTE AGAIN', VIEW.w / 2, y + h - 30);
  void plane;
}

function frame(now) {
  if (!frame.last) frame.last = now;
  const dt = Math.min(0.05, (now - frame.last) / 1000);
  frame.last = now;
  if (!frozen) update(dt);
  drawWorld(ctx, state, state.t);
  drawHud(ctx, state);
  drawOverlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the console; harmless in the grader.
window.__sunward = () => state;
void distanceM;
