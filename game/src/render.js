// Chase view over a bright valley: peaks, river, villages, thermal spirals,
// sunbeam shaft, cloud gate, storm cell and the harbour strip ahead.
import { VIEW, COLORS } from './config.js';
import { THERMALS, GATE, SUNBEAM, VILLAGES, STORM, STRIP, scenery } from './world.js';

const SC = scenery();
function proj(s, x, lat, altFt) {
  const dz = x - s.x;
  const k = 560 / (Math.max(dz, -420) + 560);
  return {
    x: VIEW.w / 2 + (lat - s.lat) * k * 1.55,
    y: 585 - k * 255 - ((altFt || 0) - s.alt) * k * 0.15,
    k, dz,
  };
}
export function drawWorld(ctx, s, t) {
  const { w, h } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, COLORS.skyTop); sky.addColorStop(0.45, COLORS.skyMid); sky.addColorStop(0.72, COLORS.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // Sun + rays
  ctx.fillStyle = COLORS.sun; ctx.beginPath(); ctx.arc(1115, 92, 46, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,40,0.55)'; ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + t * 0.05;
    ctx.beginPath(); ctx.moveTo(1115 + Math.cos(a) * 58, 92 + Math.sin(a) * 58);
    ctx.lineTo(1115 + Math.cos(a) * 78, 92 + Math.sin(a) * 78); ctx.stroke();
  }
  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const c of SC.clouds) {
    const p = proj(s, c.x, (c.y - 150) * 2.2, 2600);
    if (p.dz < -300 || p.dz > 5200) continue;
    const r = 46 * c.s * p.k + 12;
    for (const [dx, dy, rr] of [[0, 0, 1], [-0.8, 0.15, 0.7], [0.8, 0.12, 0.75]]) {
      ctx.beginPath(); ctx.ellipse(p.x + dx * r, p.y - 130 + dy * r, r * rr, r * 0.42 * rr, 0, 0, 7); ctx.fill();
    }
  }
  // Mountain ranges both sides
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? '#5b8f6e' : '#4c8263';
    ctx.beginPath(); ctx.moveTo(side < 0 ? 0 : w, h);
    for (const pk of SC.peaks.filter(p => p.side === side)) {
      const p = proj(s, pk.x, side * 620, 0);
      if (p.dz < -600 || p.dz > 6000) continue;
      ctx.lineTo(p.x, 600 - pk.h * p.k * 0.72 - 30); ctx.lineTo(p.x + 150 * p.k, 600 - 26 * p.k);
    }
    ctx.lineTo(side < 0 ? 0 : w, h); ctx.closePath(); ctx.fill();
  }
  // Valley floor with moving field stripes
  ctx.fillStyle = '#8fce6a'; ctx.fillRect(0, 585, w, h - 585);
  for (let i = 0; i < 14; i++) {
    const dz = ((i * 260 - (s.x % 260)) + 3640) % 3640;
    const k = 560 / (dz + 560); const y = 585 - k * 255 + 255 * k * 0 + (1 - k) * 215;
    ctx.fillStyle = i % 2 ? 'rgba(255,235,160,0.5)' : 'rgba(90,160,70,0.35)';
    ctx.fillRect(0, y, w, Math.max(3, 26 * (1 - k)));
  }
  // River ribbon
  ctx.strokeStyle = '#38b6d9'; ctx.lineWidth = 16; ctx.beginPath();
  for (let dz = 0; dz <= 4200; dz += 300) {
    const p = proj(s, s.x + dz, Math.sin((s.x + dz) / 900) * 180 - 260, 0);
    dz === 0 ? ctx.moveTo(p.x, 800) : ctx.lineTo(p.x, p.y + 120 * p.k);
  }
  ctx.stroke();
  // Pines
  ctx.fillStyle = '#2e6b3e';
  for (const pine of SC.pines) {
    const p = proj(s, pine.x, pine.lat, 0);
    if (p.dz < 0 || p.dz > 3400) continue;
    const ph = 54 * pine.s * p.k;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 90 * p.k - ph);
    ctx.lineTo(p.x - ph * 0.32, p.y + 90 * p.k); ctx.lineTo(p.x + ph * 0.32, p.y + 90 * p.k);
    ctx.closePath(); ctx.fill();
  }
  drawSunbeam(ctx, s, t); drawThermals(ctx, s, t); drawGate(ctx, s);
  drawVillages(ctx, s); drawStorm(ctx, s, t); drawStrip(ctx, s);
  drawGlider(ctx, s, t);
}
function drawSunbeam(ctx, s, t) {
  const a = proj(s, SUNBEAM.x0, 0, 0), b = proj(s, SUNBEAM.x1, 0, 0);
  if (b.dz < -200 || a.dz > 5200) return;
  const grad = ctx.createLinearGradient(0, 60, 0, 620);
  grad.addColorStop(0, 'rgba(255,214,64,0.34)'); grad.addColorStop(1, 'rgba(255,214,64,0.04)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(a.x - 60 * a.k - 10, 70); ctx.lineTo(b.x + 60 * b.k + 30, 70);
  ctx.lineTo(b.x + 130 * b.k, 640); ctx.lineTo(a.x - 130 * a.k, 640);
  ctx.closePath(); ctx.fill();
  if (a.dz > 0 && a.dz < 3600) {
    ctx.fillStyle = '#92600a'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('☀ SUNBEAM CHARGE ZONE', (a.x + b.x) / 2, 128);
  }
}
function drawThermals(ctx, s, t) {
  for (const th of THERMALS) {
    const p = proj(s, th.x, th.lat, 0);
    if (p.dz < -300 || p.dz > 4200) continue;
    ctx.strokeStyle = 'rgba(14,116,144,0.75)'; ctx.lineWidth = Math.max(2, 5 * p.k);
    for (let i = 0; i < 5; i++) {
      const yy = 600 - ((t * 60 + i * 78) % 390) * (0.4 + p.k * 0.6);
      const rr = (26 + i * 15) * p.k + 8;
      ctx.beginPath(); ctx.ellipse(p.x, yy, rr, rr * 0.3, 0, Math.PI * 0.15, Math.PI * 1.5); ctx.stroke();
    }
    if (p.dz > 0 && p.dz < 2400) {
      ctx.fillStyle = COLORS.teal; ctx.font = `bold ${Math.max(15, 24 * p.k)}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText(`THERMAL +${th.lift} FPM`, p.x, 205 - 40 * p.k);
    }
  }
}
function drawGate(ctx, s) {
  const p = proj(s, GATE.x, GATE.lat, (GATE.altLo + GATE.altHi) / 2);
  if (p.dz < -200 || p.dz > 4600) return;
  const r = 190 * p.k + 16;
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = Math.max(3, 11 * p.k);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.78, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#92600a'; ctx.font = `bold ${Math.max(15, 25 * p.k)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('CLOUD GATE', p.x, p.y - r * 0.85);
}
function drawVillages(ctx, s) {
  for (const v of VILLAGES) {
    const p = proj(s, v.x, v.lat, 0);
    if (p.dz < -300 || p.dz > 4800) continue;
    const base = p.y + 105 * p.k, u = Math.max(0.3, p.k * 1.7);
    for (let i = 0; i < 7; i++) {
      const hx = p.x + (i - 3) * 52 * u, hh = (34 + (i % 3) * 13) * u;
      ctx.fillStyle = ['#fff7e6', '#ffe3c2', '#e8f4ff'][i % 3];
      ctx.fillRect(hx - 20 * u, base - hh, 40 * u, hh);
      ctx.fillStyle = '#c2410c';
      ctx.beginPath(); ctx.moveTo(hx - 25 * u, base - hh); ctx.lineTo(hx, base - hh - 22 * u);
      ctx.lineTo(hx + 25 * u, base - hh); ctx.closePath(); ctx.fill();
    }
    // Drop target ring on the village green
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = Math.max(2, 6 * u);
    ctx.beginPath(); ctx.ellipse(p.x, base + 8 * u, 95 * u, 24 * u, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.font = `bold ${Math.max(15, 26 * u)}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText(`${v.name} VILLAGE`, p.x, base - 105 * u);
  }
}
function drawStorm(ctx, s, t) {
  const p = proj(s, STORM.x, STORM.lat, 2100);
  if (p.dz < -300 || p.dz > 5200) return;
  const u = Math.max(0.34, p.k * 1.8);
  ctx.fillStyle = 'rgba(71,85,105,0.94)';
  for (const [dx, dy, r] of [[0, 0, 120], [-95, 22, 88], [95, 18, 92], [0, -48, 86]]) {
    ctx.beginPath(); ctx.ellipse(p.x + dx * u, p.y - 60 + dy * u, r * u, r * 0.52 * u, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(100,150,220,0.8)'; ctx.lineWidth = Math.max(2, 4 * u);
  for (let i = 0; i < 9; i++) {
    const rx = p.x + (i - 4) * 34 * u, ry = p.y + ((t * 220 + i * 47) % 130) * u;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 12 * u, ry + 34 * u); ctx.stroke();
  }
  ctx.fillStyle = '#facc15'; ctx.font = `bold ${Math.max(15, 25 * u)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('⚡ STORM CELL', p.x, p.y - 185 * u);
}
function drawStrip(ctx, s) {
  const p = proj(s, STRIP.x, STRIP.lat, 0);
  if (p.dz < -200 || p.dz > 5200) return;
  const u = Math.max(0.14, p.k), base = p.y + 120 * u;
  ctx.fillStyle = '#475569';
  ctx.beginPath(); ctx.moveTo(p.x - 150 * u, base + 60 * u); ctx.lineTo(p.x - 34 * u, base - 90 * u);
  ctx.lineTo(p.x + 34 * u, base - 90 * u); ctx.lineTo(p.x + 150 * u, base + 60 * u); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, 6 * u); ctx.setLineDash([18 * u, 14 * u]);
  ctx.beginPath(); ctx.moveTo(p.x, base + 55 * u); ctx.lineTo(p.x, base - 85 * u); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(16, 34 * u)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('09', p.x, base + 30 * u);
  ctx.fillStyle = COLORS.ink; ctx.font = `bold ${Math.max(15, 25 * u)}px system-ui`;
  ctx.fillText('HARBOUR STRIP 09', p.x, base - 118 * u);
}
function drawGlider(ctx, s, t) {
  const cx = VIEW.w / 2, cy = 512 - s.pitch * 26 + Math.sin(t * 2.1) * 4;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.bank * 0.34);
  // Long solar wings
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(side * 330, -34); ctx.lineTo(side * 342, -12);
    ctx.lineTo(side * 60, 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    for (let i = 0; i < 5; i++) {
      const x0 = side * (78 + i * 50);
      ctx.save(); ctx.translate(x0, -2 - i * 5); ctx.rotate(side * -0.1);
      ctx.fillRect(-21, -11, 42, 20); ctx.restore();
    }
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(side * 322 - 7, -40, 14, 30); // winglet
  }
  // Fuselage + canopy + tail
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(0, 16, 44, 74, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(0, -26, 27, 38, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.moveTo(0, 78); ctx.lineTo(-86, 116); ctx.lineTo(-78, 128); ctx.lineTo(0, 100);
  ctx.lineTo(78, 128); ctx.lineTo(86, 116); ctx.closePath(); ctx.fill();
  ctx.fillRect(-7, 62, 14, 52);
  // Parcel pod under the belly, one pip per parcel left
  ctx.fillStyle = '#92400e'; ctx.fillRect(-30, 44, 60, 30);
  ctx.fillStyle = '#fde68a'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`✉ ×${s.parcels}`, 0, 66);
  ctx.restore();
}
