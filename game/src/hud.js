// HUD: cream panels, dark ink, big numbers. Twelve systems, grouped:
// score+clock (top), route (left), ship+wind (right), instruments
// (bottom-left), map (bottom-right), controls (bottom strip).

import { VIEW, PALETTE } from './config.js';
import { roundRect } from './render.js';
import { headingDeg } from './flight.js';
import { objectiveText, gradeForecast, sortieChecklist, currentTarget } from './missions.js';
import { compassName, distanceM } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.paper;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.paperEdge; ctx.lineWidth = 2.5; ctx.stroke();
}

function label(ctx, text, x, y, size = 15, color = PALETTE.teal, align = 'left') {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function bigNum(ctx, text, x, y, size = 46, align = 'left', color = PALETTE.ink) {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(23,48,66,0.16)';
  roundRect(ctx, x, y, w, 15, 7); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { roundRect(ctx, x, y, Math.max(15, w * Math.min(1, frac)), 15, 7); ctx.fill(); }
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export function drawHud(ctx, state) {
  const { plane, route, wind } = state;
  const fc = gradeForecast(route, plane);

  // ---- Top bar: title · score · postmaster clock + grade forecast
  panel(ctx, 16, 14, VIEW.w - 32, 66);
  label(ctx, '✉ SUNWARD POST', 36, 44, 27, PALETTE.accent);
  label(ctx, 'archipelago mail run', 38, 68, 15, PALETTE.ink);
  label(ctx, 'SCORE', VIEW.w / 2, 36, 15, PALETTE.teal, 'center');
  bigNum(ctx, fmt(route.score), VIEW.w / 2, 74, 44, 'center');
  label(ctx, `COMBO ×${route.combo}`, VIEW.w / 2 + 150, 58, 21, route.combo > 1 ? PALETTE.accent : PALETTE.ink, 'center');
  label(ctx, 'POSTMASTER PAR', VIEW.w - 176, 36, 15, PALETTE.teal, 'right');
  bigNum(ctx, clock(fc.parLeftSec), VIEW.w - 176, 74, 40, 'right', fc.parLeftSec < 45 ? PALETTE.red : PALETTE.ink);
  // Grade badge: the postmaster reads your pace.
  ctx.fillStyle = fc.grade === 'S' ? PALETTE.gold : PALETTE.teal;
  roundRect(ctx, VIEW.w - 160, 26, 124, 46, 12); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`GRADE ${fc.grade}`, VIEW.w - 98, 58);

  // ---- Left: objective + sortie checklist + nav to target
  panel(ctx, 16, 94, 296, 252);
  label(ctx, 'OBJECTIVE', 34, 122, 15);
  ctx.font = '900 23px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.ink;
  wrapText(ctx, objectiveText(route), 34, 150, 262, 27, 2);
  let y = 214;
  for (const s of sortieChecklist(route)) {
    const mark = s.state === 'done' ? '✓' : s.state === 'now' ? '▶' : '·';
    label(ctx, `${mark} ${s.name}`, 34, y, 15, s.state === 'now' ? PALETTE.accent : PALETTE.ink);
    label(ctx, s.detail.split(' ')[0], 294, y, 16, PALETTE.teal, 'right');
    y += 30;
  }
  const target = currentTarget(route);
  if (target && !route.finished) {
    const dKm = distanceM(plane, target) / 1000;
    const bearing = ((Math.atan2(target.x - plane.x, target.y - plane.y) * 180) / Math.PI + 360) % 360;
    const rel = ((bearing - headingDeg(plane) + 540) % 360) - 180;
    label(ctx, 'NEXT MARK', 34, y + 6, 15);
    bigNum(ctx, `${dKm.toFixed(1)} km`, 294, y + 12, 30, 'right');
    // Bearing arrow relative to the nose.
    ctx.save();
    ctx.translate(148, y + 2);
    ctx.rotate((rel * Math.PI) / 180);
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(9, 10); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---- Right: wind + forecast, fuel, hull, throttle, cargo
  panel(ctx, VIEW.w - 312, 94, 296, 252);
  const rx = VIEW.w - 294;
  label(ctx, `WIND ${wind.kt} KT FROM ${compassName(wind.fromDeg)} ${String(wind.fromDeg).padStart(3, '0')}°`, rx, 122, 18, PALETTE.ink);
  label(ctx, `↻ shifts ${compassName(wind.nextFromDeg)} ${wind.nextKt} kt in ${wind.shiftInSec}s`, rx, 146, 16, PALETTE.accent);
  label(ctx, 'FUEL', rx, 178, 15);
  bar(ctx, rx + 58, 164, 150, plane.fuel / 100, plane.fuel < 22 ? PALETTE.red : PALETTE.gold);
  label(ctx, `${Math.round(plane.fuel)}%`, VIEW.w - 34, 178, 18, PALETTE.ink, 'right');
  label(ctx, 'HULL', rx, 208, 15);
  bar(ctx, rx + 58, 194, 150, plane.hull / 100, plane.hull < 35 ? PALETTE.red : PALETTE.green);
  label(ctx, `${Math.round(plane.hull)}%`, VIEW.w - 34, 208, 18, PALETTE.ink, 'right');
  label(ctx, 'THROTTLE', rx, 238, 15);
  bar(ctx, rx + 108, 224, 100, plane.throttle, PALETTE.teal);
  label(ctx, `${Math.round(plane.throttle * 100)}%`, VIEW.w - 34, 238, 18, PALETTE.ink, 'right');
  label(ctx, 'MAILBAGS', rx, 272, 15);
  ctx.font = '26px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('✉'.repeat(Math.max(0, route.bags)) + '·'.repeat(Math.max(0, 4 - route.bags)), rx + 104, 274);
  label(ctx, `GEAR ${plane.gearDown ? 'DOWN ▼' : 'UP ▲'}`, rx, 306, 17, plane.gearDown ? PALETTE.green : PALETTE.accent);
  label(ctx, route.log[0] ? `last: ${route.log[0].label} +${fmt(route.log[0].pts)}` : 'no mail yet — go!', VIEW.w - 34, 330, 15, PALETTE.teal, 'right');

  // ---- Bottom-left instruments: ALT · SPD · HDG · VS
  panel(ctx, 16, VIEW.h - 168, 470, 116);
  const inst = [
    ['ALT FT', fmt(plane.altFt)],
    ['SPD KT', String(Math.round(plane.speedKt))],
    ['HDG', `${String(Math.round(headingDeg(plane))).padStart(3, '0')}°`],
  ];
  inst.forEach(([name, val], i) => {
    const x = 38 + i * 158;
    label(ctx, name, x, VIEW.h - 138, 16);
    bigNum(ctx, val, x, VIEW.h - 86, 50, 'left', name === 'SPD KT' && plane.stalled ? PALETTE.red : PALETTE.ink);
  });
  const vs = Math.round(plane.vsFpm / 50) * 50;
  label(ctx, `VS ${vs >= 0 ? '+' : ''}${fmt(vs)} fpm`, 38, VIEW.h - 62, 17, vs < -700 ? PALETTE.red : PALETTE.teal);
  label(ctx, plane.stalled ? '⚠ STALL — NOSE DOWN, ADD POWER' : 'wing flying clean', 252, VIEW.h - 62, 17,
    plane.stalled ? PALETTE.red : PALETTE.green);

  // Compass tape, top-centre under the bar.
  drawCompass(ctx, plane);

  // ---- Bottom-right minimap
  drawMinimap(ctx, state);

  // ---- Controls strip
  ctx.fillStyle = 'rgba(23,48,66,0.88)';
  roundRect(ctx, 16, VIEW.h - 42, VIEW.w - 32, 30, 10); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('◀ ▶ / A D bank   ·   ▲ ▼ / W S pitch   ·   R / F throttle   ·   SPACE drop mailbag   ·   G gear   ·   P pause   ·   mouse steers too',
    VIEW.w / 2, VIEW.h - 21);

  if (state.banner && state.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerT);
    ctx.font = '900 44px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,250,238,0.95)';
    ctx.strokeText(state.banner, VIEW.w / 2, 196);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(state.banner, VIEW.w / 2, 196);
    ctx.globalAlpha = 1;
  }
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH);
      line = ''; lines++;
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lineH);
}

function drawCompass(ctx, plane) {
  const w = 420, x = VIEW.w / 2 - w / 2, y = 94;
  panel(ctx, x, y, w, 40);
  const hdg = headingDeg(plane);
  ctx.save();
  roundRect(ctx, x + 4, y + 4, w - 8, 32, 9); ctx.clip();
  ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((Math.round(hdg / 15) * 15 + d) % 360 + 360) % 360;
    const px = VIEW.w / 2 + (d - (hdg % 15)) * 3.4;
    const name = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg];
    ctx.fillStyle = name ? PALETTE.accent : 'rgba(23,48,66,0.55)';
    ctx.fillText(name || (deg % 30 === 0 ? String(deg / 10).padStart(2, '0') : '·'), px, y + 28);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.moveTo(VIEW.w / 2 - 9, y + 2); ctx.lineTo(VIEW.w / 2 + 9, y + 2); ctx.lineTo(VIEW.w / 2, y + 14);
  ctx.closePath(); ctx.fill();
}

function drawMinimap(ctx, state) {
  const { plane, world, route } = state;
  const w = 252, h = 168, x = VIEW.w - w - 16, y = VIEW.h - h - 52;
  panel(ctx, x, y, w, h);
  label(ctx, 'CHART', x + 14, y + 24, 15);
  const range = 9500;
  const toMap = (wx, wy) => [
    x + w / 2 + ((wx - plane.x) / range) * (w / 2),
    y + h / 2 + 8 - ((wy - plane.y) / range) * (h / 2),
  ];
  ctx.save();
  roundRect(ctx, x + 6, y + 30, w - 12, h - 38, 10); ctx.clip();
  ctx.fillStyle = '#cdeef5';
  ctx.fillRect(x, y, w, h);
  for (const isle of world.islands) {
    const [mx, my] = toMap(isle.x, isle.y);
    ctx.fillStyle = isle.home ? PALETTE.gold : '#7fc98f';
    ctx.beginPath(); ctx.arc(mx, my, Math.max(3, isle.r / range * w / 2), 0, 7); ctx.fill();
  }
  for (const ring of world.rings) {
    if (ring.done) continue;
    const [mx, my] = toMap(ring.x, ring.y);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx, my, 7, 0, 7); ctx.stroke();
  }
  for (const zone of world.zones) {
    if (zone.done) continue;
    const [mx, my] = toMap(zone.x, zone.y);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('✉', mx, my + 5);
  }
  // Route line to the current target.
  const target = currentTarget(route);
  if (target && !route.finished) {
    const [tx, ty] = toMap(target.x, target.y);
    ctx.strokeStyle = 'rgba(228,87,46,0.75)'; ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + h / 2 + 8); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Plane wedge.
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 + 8);
  ctx.rotate(plane.headingRad);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 9); ctx.lineTo(-7, 9); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}
