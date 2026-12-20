// Chase-view renderer: bright sky, teal sea, seeded islands with strips,
// glowing rings and drop zones, and the mail plane big in frame.

import { VIEW, PALETTE } from './config.js';

// Project a world point into screen space. Returns null behind the plane.
export function project(plane, wx, wy, altFt = 0) {
  const dx = wx - plane.x, dy = wy - plane.y;
  const sin = Math.sin(plane.headingRad), cos = Math.cos(plane.headingRad);
  const fwd = dx * sin + dy * cos;          // metres ahead
  const right = dx * cos - dy * sin;        // metres to starboard
  if (fwd < 24) return null;
  const horizon = VIEW.h * 0.42 + plane.pitch * 130;
  const scale = VIEW.focal / fwd;
  return {
    x: VIEW.w / 2 + right * scale - plane.bank * 60,
    y: horizon + ((plane.altFt - altFt) * 0.3048) * scale,
    scale, fwd,
  };
}

function skyAndSea(ctx, plane, t) {
  const horizon = VIEW.h * 0.42 + plane.pitch * 130;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, horizon + 2);
  // Sun with a warm halo, upper right.
  const sunX = VIEW.w * 0.8 - plane.bank * 40, sunY = 118 + plane.pitch * 60;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255,214,110,0.95)');
  halo.addColorStop(0.25, 'rgba(255,196,80,0.55)');
  halo.addColorStop(1, 'rgba(255,196,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  // Sea with moving sparkle bands.
  const sea = ctx.createLinearGradient(0, horizon, 0, VIEW.h);
  sea.addColorStop(0, PALETTE.seaTop);
  sea.addColorStop(1, PALETTE.seaLow);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, VIEW.w, VIEW.h - horizon);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const yy = horizon + 14 + i * i * 0.62 + ((t * 26 + i * 37) % 18);
    if (yy > VIEW.h) break;
    const wob = Math.sin(t * 1.4 + i * 2.1) * 26;
    ctx.beginPath();
    ctx.moveTo((i * 173 + wob) % VIEW.w, yy);
    ctx.lineTo(((i * 173 + wob) % VIEW.w) + 42 + i * 3, yy);
    ctx.stroke();
  }
  return horizon;
}

function drawIsland(ctx, plane, isle) {
  const p = project(plane, isle.x, isle.y, 0);
  if (!p || p.fwd > 14000) return;
  const w = Math.max(6, isle.r * 2 * p.scale);
  if (w < 8) return;
  const h = w * 0.3;
  // Sand rim, then green body, then a peak.
  ctx.fillStyle = '#f4dfa8';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, w / 2, h / 2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = `hsl(${isle.hue * 360}, 46%, 38%)`;
  ctx.beginPath(); ctx.ellipse(p.x, p.y - h * 0.1, w * 0.44, h * 0.42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = `hsl(${isle.hue * 360}, 42%, 30%)`;
  const peakH = Math.min(h * 1.05, isle.peak * p.scale * 1.6);
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.2, p.y - h * 0.12);
  ctx.lineTo(p.x, p.y - h * 0.12 - peakH);
  ctx.lineTo(p.x + w * 0.22, p.y - h * 0.12);
  ctx.closePath(); ctx.fill();
  // Palm dots + rooftops, deterministic per island.
  ctx.fillStyle = '#1e6b4a';
  for (let i = 0; i < isle.trees; i++) {
    const a = (i * 2.399) % 6.283, rr = 0.16 + ((i * 37) % 26) / 100;
    const tx = p.x + Math.cos(a) * w * rr, ty = p.y - h * 0.1 + Math.sin(a) * h * rr * 0.8;
    ctx.beginPath(); ctx.arc(tx, ty, Math.max(1.4, w * 0.012), 0, 7); ctx.fill();
  }
  for (let i = 0; i < isle.houses; i++) {
    const hx = p.x + ((i * 53) % 40 - 20) / 100 * w;
    const hy = p.y + ((i * 29) % 16 - 4) / 100 * h;
    const s = Math.max(2, w * 0.02);
    ctx.fillStyle = '#fff6e3'; ctx.fillRect(hx - s / 2, hy - s / 2, s, s * 0.8);
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath(); ctx.moveTo(hx - s * 0.7, hy - s / 2); ctx.lineTo(hx, hy - s * 1.15); ctx.lineTo(hx + s * 0.7, hy - s / 2); ctx.fill();
  }
  if (isle.home) drawStrip(ctx, plane, isle, p, w);
  // Name tag when reasonably close.
  if (p.fwd < 5200 && w > 90) {
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,250,238,0.92)';
    const label = isle.name.toUpperCase();
    const tw = ctx.measureText(label).width + 18;
    roundRect(ctx, p.x - tw / 2, p.y + h * 0.34, tw, 26, 13); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(label, p.x, p.y + h * 0.34 + 18);
  }
}

function drawStrip(ctx, plane, isle, p, w) {
  // Runway: dark band with white threshold bars, aligned north.
  const near = project(plane, isle.x, isle.y - 430, 0);
  const far = project(plane, isle.x, isle.y + 430, 0);
  if (!near || !far) return;
  const nw = Math.max(4, 82 * near.scale), fw = Math.max(2, 82 * far.scale);
  ctx.fillStyle = '#3c4a55';
  ctx.beginPath();
  ctx.moveTo(near.x - nw, near.y); ctx.lineTo(near.x + nw, near.y);
  ctx.lineTo(far.x + fw, far.y); ctx.lineTo(far.x - fw, far.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, 3 * near.scale);
  ctx.setLineDash([14 * near.scale + 4, 12 * near.scale + 4]);
  ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(far.x, far.y); ctx.stroke();
  ctx.setLineDash([]);
  // Threshold piano keys.
  ctx.fillStyle = '#ffffff';
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(near.x + i * nw * 0.36 - nw * 0.09, near.y - 3, nw * 0.18, Math.max(3, 16 * near.scale));
  }
}

function drawRing(ctx, plane, ring, isNext, t) {
  if (ring.done) return;
  const p = project(plane, ring.x, ring.y, ring.altFt);
  if (!p || p.fwd > 9000) return;
  const r = Math.max(7, ring.radiusM * p.scale);
  ctx.lineWidth = Math.max(3, r * 0.13);
  ctx.strokeStyle = isNext ? PALETTE.gold : 'rgba(242,160,7,0.45)';
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.strokeStyle = isNext ? '#fff3d6' : 'rgba(255,243,214,0.5)';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.86, 0, 7); ctx.stroke();
  if (isNext) {
    // Pulsing chevrons point the way through.
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.fillStyle = `rgba(228,87,46,${0.65 + pulse * 0.35})`;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x + s * r * 1.25, p.y - r * 0.22);
      ctx.lineTo(p.x + s * r * 1.02, p.y);
      ctx.lineTo(p.x + s * r * 1.25, p.y + r * 0.22);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawZone(ctx, plane, zone, isNext, t) {
  if (zone.done) return;
  const p = project(plane, zone.x, zone.y, 0);
  if (!p || p.fwd > 9000) return;
  const r = Math.max(8, zone.radiusM * p.scale * 1.45);
  ctx.strokeStyle = isNext ? PALETTE.accent : 'rgba(228,87,46,0.4)';
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.34, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.42, r * 0.145, 0, 0, 7); ctx.stroke();
  if (isNext) {
    // Light pillar so the drop point reads from far away.
    const grad = ctx.createLinearGradient(0, p.y - r * 2.4, 0, p.y);
    grad.addColorStop(0, 'rgba(228,87,46,0)');
    grad.addColorStop(1, 'rgba(228,87,46,0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(p.x - r * 0.42, p.y - r * 2.4, r * 0.84, r * 2.4);
    ctx.font = `800 ${Math.max(15, Math.min(30, r * 0.3))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('✉ DROP ZONE', p.x, p.y - r * 0.55 - 8 - Math.sin(t * 3) * 3);
  }
}

function drawClouds(ctx, plane, clouds) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const c of clouds) {
    const p = project(plane, c.x, c.y, c.altFt);
    if (!p || p.fwd > 11000 || p.fwd < 950) continue;
    const w = Math.min(360, c.w * p.scale);
    if (w < 14) continue;
    for (let i = 0; i < c.puff; i++) {
      const px = p.x + (i - c.puff / 2) * w * 0.24;
      const pr = w * (0.2 + ((i * 31) % 10) / 60);
      ctx.beginPath(); ctx.arc(px, p.y + Math.sin(i * 2.2) * pr * 0.24, pr, 0, 7); ctx.fill();
    }
  }
}

// The mail plane, seen from behind-above: cream fuselage, coral wings,
// spinning prop blur, mailbags strapped under the belly.
export function drawPlane(ctx, plane, t) {
  const cx = VIEW.w / 2, cy = VIEW.h * 0.66 - plane.pitch * 26;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.42);
  // Shadow of effort: prop wash streaks at speed.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 120, 26);
    ctx.lineTo(s * (190 + plane.speedKt * 0.5), 44);
    ctx.stroke();
  }
  // (Tail sits nearest the camera, drawn after the fuselage below.)
  // Main wing.
  const wingGrad = ctx.createLinearGradient(-260, 0, 260, 0);
  wingGrad.addColorStop(0, '#d94f2a'); wingGrad.addColorStop(0.5, '#f2704a'); wingGrad.addColorStop(1, '#d94f2a');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-272, 30); ctx.lineTo(-40, 2); ctx.lineTo(40, 2); ctx.lineTo(272, 30);
  ctx.lineTo(258, 58); ctx.lineTo(-258, 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.fillRect(-272, 30, 34, 26); ctx.fillRect(238, 30, 34, 26);
  // Fuselage.
  const body = ctx.createLinearGradient(0, -70, 0, 80);
  body.addColorStop(0, '#fffaf0'); body.addColorStop(1, '#f0dcbc');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 6, 47, 86, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,66,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  // Canopy glass with sky shine.
  const glass = ctx.createLinearGradient(0, -64, 0, -8);
  glass.addColorStop(0, '#bfe9f7'); glass.addColorStop(1, '#4d94b8');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -34, 30, 36, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-11, -48, 9, 17, -0.4, 0, 7); ctx.fill();
  // Coral cheatline + registration.
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(-47, 18, 94, 10);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SP-01', -44, 48);
  ctx.textAlign = 'center';
  // Mailbags strapped either side of the belly.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#b07a3f';
    roundRect(ctx, s * 62 - 17, 44, 34, 30, 9); ctx.fill();
    ctx.strokeStyle = '#7c5225'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff6e3'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText('✉', s * 62, 65);
  }
  // Tailplane + fin, nearest the camera at the bottom of the frame.
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.moveTo(-104, 84); ctx.lineTo(104, 84); ctx.lineTo(84, 106); ctx.lineTo(-84, 106);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.fillRect(-104, 84, 22, 20); ctx.fillRect(82, 84, 22, 20);
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.moveTo(-13, 108); ctx.lineTo(0, 34); ctx.lineTo(15, 40); ctx.lineTo(13, 108);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,66,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('✉', 1, 84);
  // Gear legs when down.
  if (plane.gearDown) {
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 5;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 34, 66); ctx.lineTo(s * 52, 104); ctx.stroke();
      ctx.fillStyle = '#26313a';
      ctx.beginPath(); ctx.ellipse(s * 54, 112, 11, 15, 0, 0, 7); ctx.fill();
    }
  }
  // Prop blur disc ahead of the nose.
  ctx.fillStyle = 'rgba(240,248,252,0.34)';
  ctx.beginPath(); ctx.ellipse(0, -88, 66, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,66,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -88, 66, 15, 0, 0, 7); ctx.stroke();
  const blade = (t * (6 + plane.throttle * 30)) % Math.PI;
  ctx.strokeStyle = 'rgba(38,49,58,0.8)'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(Math.cos(blade) * -62, -88 + Math.sin(blade) * -13);
  ctx.lineTo(Math.cos(blade) * 62, -88 + Math.sin(blade) * 13);
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, state, t) {
  const { plane, world, route, bag } = state;
  skyAndSea(ctx, plane, t);
  // Far to near so nearer islands paint over farther ones.
  const sorted = [...world.islands].sort((a, b) =>
    Math.hypot(b.x - plane.x, b.y - plane.y) - Math.hypot(a.x - plane.x, a.y - plane.y));
  for (const isle of sorted) drawIsland(ctx, plane, isle);
  drawClouds(ctx, plane, world.clouds);
  // Rings and zones paint over clouds: the next mark must never hide.
  const nextRing = world.rings.find((r) => !r.done);
  for (const ring of world.rings) drawRing(ctx, plane, ring, ring === nextRing, t);
  const nextZone = world.zones.find((z) => !z.done);
  for (const zone of world.zones) drawZone(ctx, plane, zone, zone === nextZone && route.sortie === 1, t);
  if (bag) {
    const p = project(plane, bag.x, bag.y, bag.altFt);
    if (p) {
      ctx.fillStyle = '#b07a3f';
      const s = Math.max(5, 26 * p.scale);
      roundRect(ctx, p.x - s / 2, p.y - s / 2, s, s * 0.9, s * 0.25); ctx.fill();
      ctx.strokeStyle = '#7c5225'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  drawPlane(ctx, plane, t);
}
