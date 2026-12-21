// Scene rendering: dawn sky, sea, islands, the gold ring and runway ahead,
// then the plane and HUD. Bright and clean by design — one readable frame
// holding the whole game: terrain, aircraft, target, instruments.
'use strict';
SW.render = (() => {
  const { W, H, HORIZON, COLORS: C, clamp, lerp } = SW;
  function sky(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
    g.addColorStop(0, C.skyTop); g.addColorStop(0.55, C.skyMid); g.addColorStop(1, C.skyLow);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 60);
    // low sun with a warm halo, left of the route
    const sun = ctx.createRadialGradient(300, 250, 8, 300, 250, 210);
    sun.addColorStop(0, 'rgba(255,236,170,0.95)');
    sun.addColorStop(0.25, 'rgba(255,205,110,0.55)');
    sun.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = sun; ctx.fillRect(60, 20, 480, 460);
    ctx.fillStyle = '#ffd873';
    ctx.beginPath(); ctx.arc(300, 250, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(300, 250, 34, 0, Math.PI * 2); ctx.fill();
    // clouds drift slowly; in screenshot poses t is frozen, so they hold still
    for (const cl of SW.world.clouds) {
      const x = ((cl.x * W + t * cl.drift) % (W + 260)) - 130;
      const y = cl.y * HORIZON;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
        ctx.beginPath();
        ctx.ellipse(x + dx * cl.s, y + dy * cl.s, r * cl.s, r * 0.55 * cl.s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // distant peaks on the horizon, snow on the tallest
    ctx.fillStyle = '#7fb3c8';
    ctx.beginPath();
    ctx.moveTo(0, HORIZON);
    const peaks = [[90, 238], [210, 282], [330, 222], [470, 288], [860, 262], [990, 214], [1120, 280], [1280, 244]];
    for (const [x, y] of peaks) ctx.lineTo(x, y);
    ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y] of [[330, 222], [990, 214]]) {
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 30); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 30);
      ctx.lineTo(x + 10, y + 22); ctx.lineTo(x, y + 30); ctx.lineTo(x - 12, y + 21);
      ctx.closePath(); ctx.fill();
    }
  }
  function sea(ctx, s, t) {
    const g = ctx.createLinearGradient(0, HORIZON, 0, H);
    g.addColorStop(0, '#57c3cf'); g.addColorStop(0.4, C.sea); g.addColorStop(1, C.seaDeep);
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);
    // sun glitter path on the water
    ctx.fillStyle = 'rgba(255,224,150,0.35)';
    ctx.beginPath();
    ctx.moveTo(268, HORIZON); ctx.lineTo(336, HORIZON);
    ctx.lineTo(430, H); ctx.lineTo(150, H); ctx.closePath(); ctx.fill();
    // wave dashes scrolling toward the pilot sell the speed
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const rand = SW.rng(777);
    for (let i = 0; i < 46; i++) {
      const lane = rand();
      const speed = 0.25 + lane * 0.75;
      const y = HORIZON + ((rand() + t * speed * 0.14) % 1) * (H - HORIZON);
      const spread = (y - HORIZON) / (H - HORIZON);
      const x = 640 + (rand() - 0.5) * (240 + spread * 1500) - s.x * spread * 260;
      const len = 14 + spread * 64;
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }
  }
  function island(ctx, isl, s) {
    const depth = 1 - isl.z;                       // 0 far, 1 near
    const y = HORIZON + 14 + depth * depth * 330;
    const x = 640 + isl.x * (300 + depth * 620) - s.x * depth * 300;
    const r = isl.r * (0.35 + depth * 1.15);
    if (x < -r - 60 || x > W + r + 60) return;
    // sand rim, then green body, then a peak or trees
    ctx.fillStyle = C.sand;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.leaf;
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.10, r * 0.82, r * 0.30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.leafDark;
    ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.16, r * 0.5, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    if (isl.peak) {
      ctx.fillStyle = '#5d8a52';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.42, y - r * 0.14); ctx.lineTo(x, y - r * 0.78); ctx.lineTo(x + r * 0.42, y - r * 0.14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.13, y - r * 0.58); ctx.lineTo(x, y - r * 0.78); ctx.lineTo(x + r * 0.13, y - r * 0.58);
      ctx.closePath(); ctx.fill();
    }
    const rand = SW.rng(1000 + Math.round(isl.x * 100) + Math.round(isl.z * 100));
    for (let i = 0; i < isl.trees; i++) {
      const tx = x + (rand() - 0.5) * r * 1.2;
      const ty = y - r * 0.14 - rand() * r * 0.12;
      const th = 12 + depth * 26;
      ctx.strokeStyle = '#7c5226'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - th * 0.5); ctx.stroke();
      ctx.fillStyle = '#2f7d3a';
      ctx.beginPath(); ctx.arc(tx, ty - th * 0.72, th * 0.42, 0, Math.PI * 2); ctx.fill();
    }
  }
  function lighthouse(ctx, s, t) {
    const x = 1010 - s.x * 120, base = HORIZON + 128;
    ctx.fillStyle = C.sand;
    ctx.beginPath(); ctx.ellipse(x, base + 8, 130, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.leaf;
    ctx.beginPath(); ctx.ellipse(x, base, 104, 26, 0, 0, Math.PI * 2); ctx.fill();
    // striped tower with a rotating beam
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#d64541';
      const wTop = 17 - i * 1.6, wBot = 19 - i * 1.6, y0 = base - 18 - i * 30;
      ctx.beginPath();
      ctx.moveTo(x - wBot, y0); ctx.lineTo(x + wBot, y0);
      ctx.lineTo(x + wTop, y0 - 30); ctx.lineTo(x - wTop, y0 - 30);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#21303c';
    ctx.fillRect(x - 17, base - 186, 34, 12);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(x, base - 196, 11, 0, Math.PI * 2); ctx.fill();
    const beam = Math.sin(t * 0.7) * 0.5 - 0.35;
    ctx.save();
    ctx.translate(x, base - 196); ctx.rotate(beam);
    const bg = ctx.createLinearGradient(0, 0, -330, 0);
    bg.addColorStop(0, 'rgba(255,226,122,0.5)'); bg.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-330, -34); ctx.lineTo(-330, 34); ctx.closePath(); ctx.fill();
    ctx.restore();
    // keeper's cottage
    ctx.fillStyle = '#fff7e3'; ctx.fillRect(x + 34, base - 34, 52, 34);
    ctx.fillStyle = '#c94f38';
    ctx.beginPath(); ctx.moveTo(x + 28, base - 34); ctx.lineTo(x + 60, base - 56); ctx.lineTo(x + 92, base - 34);
    ctx.closePath(); ctx.fill();
  }
  function runway(ctx, s) {
    // The Sunward strip ahead-right: threshold, centreline, edge lamps, hangar.
    const cx = 880 - s.x * 210;
    const topY = HORIZON + 26, botY = 640;
    ctx.fillStyle = '#4a5560';
    ctx.beginPath();
    ctx.moveTo(cx - 34, topY); ctx.lineTo(cx + 34, topY);
    ctx.lineTo(cx + 150, botY); ctx.lineTo(cx - 150, botY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const f = i / 6, y = lerp(topY + 16, botY - 30, f * f + f * 0.4);
      const w = lerp(3, 13, f), h = lerp(8, 34, f);
      ctx.fillRect(cx - w / 2, y, w, h);
    }
    for (let i = 0; i < 7; i++) {
      const f = i / 6, y = lerp(topY + 6, botY - 8, f);
      const spread = lerp(40, 158, f);
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#ffe27a';
        ctx.beginPath(); ctx.arc(cx + dir * spread, y, lerp(2.5, 6, f), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px Arial'; ctx.textAlign = 'center';
    ctx.fillText('09', cx, botY - 64);
    // hangar + windsock beside the strip
    ctx.fillStyle = '#b8643c';
    ctx.beginPath();
    ctx.moveTo(cx + 168, botY - 6); ctx.lineTo(cx + 168, botY - 64);
    ctx.quadraticCurveTo(cx + 224, botY - 104, cx + 280, botY - 64);
    ctx.lineTo(cx + 280, botY - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c3f22';
    ctx.beginPath();
    ctx.moveTo(cx + 196, botY - 6); ctx.lineTo(cx + 196, botY - 52);
    ctx.quadraticCurveTo(cx + 224, botY - 76, cx + 252, botY - 52);
    ctx.lineTo(cx + 252, botY - 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#21303c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 196, botY - 4); ctx.lineTo(cx - 196, botY - 86); ctx.stroke();
    ctx.fillStyle = '#f39c2c';
    ctx.beginPath();
    ctx.moveTo(cx - 196, botY - 86); ctx.lineTo(cx - 146, botY - 76); ctx.lineTo(cx - 196, botY - 64);
    ctx.closePath(); ctx.fill();
  }
  function ringGate(ctx, s, t) {
    const g = SW.missions.currentGoal(s);
    if (!g || g.kind !== 'ring') return;
    const dist = SW.missions.distanceToGoal(s);
    const near = clamp(1 - dist / 1600, 0.25, 1);
    const cx = 640 - s.x * 190;
    const cy = 392 - (g.alt - s.alt) * 0.16;
    const r = lerp(74, 168, near);
    // guide chevrons point the pilot at the gate
    ctx.fillStyle = 'rgba(242,168,29,0.85)';
    for (let i = 0; i < 3; i++) {
      const yy = cy + r + 26 + i * 22 + Math.sin(t * 4 - i) * 3;
      ctx.beginPath();
      ctx.moveTo(cx - 22, yy); ctx.lineTo(cx, yy - 14); ctx.lineTo(cx + 22, yy);
      ctx.lineTo(cx + 22, yy + 9); ctx.lineTo(cx, yy - 5); ctx.lineTo(cx - 22, yy + 9);
      ctx.closePath(); ctx.fill();
    }
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, '#ffd873'); grad.addColorStop(0.5, C.gold); grad.addColorStop(1, '#e07f13');
    ctx.strokeStyle = grad; ctx.lineWidth = 17;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, r - 13, 0, Math.PI * 2); ctx.stroke();
    // pennant flags around the ring flutter with the wind
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const fx = cx + Math.cos(a) * (r + 10), fy = cy + Math.sin(a) * (r + 10);
      ctx.fillStyle = i % 2 ? '#d64541' : '#177e89';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 30 + Math.sin(t * 6 + i) * 4, fy + 8);
      ctx.lineTo(fx, fy + 17);
      ctx.closePath(); ctx.fill();
    }
    // altitude tag the pilot must match, big enough to read shrunk
    ctx.fillStyle = C.panel; ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(cx - 92, cy - r - 58, 184, 42, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.font = '900 25px Arial'; ctx.textAlign = 'center';
    ctx.fillText(`◎ ${SW.fmt(g.alt)} FT`, cx, cy - r - 28);
  }
  function dropZone(ctx, s, t) {
    const g = SW.missions.currentGoal(s);
    if (!g || g.kind !== 'drop') return;
    const cx = 640 - s.x * 240, cy = 560;
    for (let i = 3; i >= 1; i--) {
      ctx.fillStyle = i % 2 ? 'rgba(214,69,65,0.85)' : 'rgba(255,247,227,0.9)';
      ctx.beginPath(); ctx.ellipse(cx, cy, i * 52, i * 17, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = C.ink; ctx.font = '900 24px Arial'; ctx.textAlign = 'center';
    ctx.fillText('✉ DROP ZONE', cx, cy - 66 + Math.sin(t * 3) * 4);
    // village rooftops around the target
    for (const [dx, dy] of [[-190, 6], [-130, 26], [150, 14], [205, 34], [96, -16]]) {
      ctx.fillStyle = '#fff7e3'; ctx.fillRect(cx + dx, cy + dy, 44, 30);
      ctx.fillStyle = '#c94f38';
      ctx.beginPath();
      ctx.moveTo(cx + dx - 5, cy + dy); ctx.lineTo(cx + dx + 22, cy + dy - 20); ctx.lineTo(cx + dx + 49, cy + dy);
      ctx.closePath(); ctx.fill();
    }
  }
  function birds(ctx, t) {
    ctx.strokeStyle = 'rgba(33,48,60,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const b of SW.world.birds) {
      const x = b.x * W + Math.sin(t * 0.6 + b.ph) * 26;
      const y = b.y * H + Math.cos(t * 0.8 + b.ph) * 10;
      const flap = Math.sin(t * 7 + b.ph) * 7;
      ctx.beginPath();
      ctx.moveTo(x - 15, y + flap); ctx.quadraticCurveTo(x - 5, y - 6, x, y);
      ctx.quadraticCurveTo(x + 5, y - 6, x + 15, y + flap);
      ctx.stroke();
    }
  }
  function parcel(ctx, s) {
    if (!s.dropped) return;
    const x = 640 + s.dropped.x, y = 520 + s.dropped.y * 0.4;
    ctx.strokeStyle = 'rgba(33,48,60,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 26, y - 34); ctx.lineTo(x, y); ctx.lineTo(x + 26, y - 34); ctx.stroke();
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.arc(x, y - 34, 28, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b07a3f'; ctx.fillRect(x - 15, y, 30, 24);
    ctx.fillStyle = '#fff7e3'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
    ctx.fillText('✉', x, y + 17);
  }
  function scene(ctx, s, t) {
    sky(ctx, t);
    sea(ctx, s, t);
    for (const isl of SW.world.islands) island(ctx, isl, s);
    lighthouse(ctx, s, t);
    runway(ctx, s);
    dropZone(ctx, s, t);
    ringGate(ctx, s, t);
    birds(ctx, t);
    parcel(ctx, s);
    const px = 640 + s.x * 150;
    const py = 540 - s.pitch * 46;
    SW.plane.drawPlane(ctx, px, py, 1.06, s.bank, s.pitch, t, s.throttle);
    SW.hud.drawHud(ctx, s);
  }
  return { scene };
})();
