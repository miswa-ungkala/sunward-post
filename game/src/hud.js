// HUD: instruments lit and grouped — flight numbers left, aircraft state
// right, objectives bottom-left, next goal bottom-centre. Big numerals first,
// labels second, so the frame stays readable shrunk to a contact sheet.
'use strict';
SW.hud = (() => {
  const C = SW.COLORS;
  function panel(ctx, x, y, w, h, r) {
    ctx.fillStyle = C.panel;
    ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r || 14); ctx.fill(); ctx.stroke();
  }
  function label(ctx, text, x, y, size, color, align) {
    ctx.fillStyle = color || '#7a5a24';
    ctx.font = `bold ${size || 15}px Arial`;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y);
  }
  function bigNum(ctx, text, x, y, size, color, align) {
    ctx.fillStyle = color || C.ink;
    ctx.font = `900 ${size || 40}px Arial`;
    ctx.textAlign = align || 'left';
    ctx.fillText(text, x, y);
  }
  function bar(ctx, x, y, w, h, frac, color) {
    ctx.fillStyle = 'rgba(33,48,60,0.16)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = color;
    const fw = Math.max(h, w * SW.clamp(frac, 0, 1));
    ctx.beginPath(); ctx.roundRect(x, y, fw, h, h / 2); ctx.fill();
  }
  function drawTopBar(ctx, s) {
    panel(ctx, 18, 14, 1244, 74, 16);
    label(ctx, '✉ SUNWARD POST', 38, 48, 27, C.ink);
    label(ctx, 'DAWN MAIL RUN', 40, 74, 15, '#a8761f');
    label(ctx, s.sortieName, 330, 48, 21, C.teal);
    label(ctx, `TIME ${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`, 332, 74, 16, '#7a5a24');
    label(ctx, 'SCORE', 742, 40, 15, '#a8761f');
    bigNum(ctx, SW.fmt(s.score), 740, 78, 42, C.ink);
    label(ctx, 'GRADE', 1018, 40, 15, '#a8761f');
    const grade = SW.missions.gradeFor(s);
    ctx.fillStyle = grade === 'S' || grade === 'A' ? '#2e9e4f' : grade === 'B' ? C.goldDark : C.red;
    ctx.beginPath(); ctx.roundRect(1014, 46, 58, 38, 10); ctx.fill();
    bigNum(ctx, grade, 1043, 79, 36, '#ffffff', 'center');
    label(ctx, 'FORECAST', 1086, 62, 15, '#a8761f');
    label(ctx, 'live', 1086, 80, 14, '#7a5a24');
  }
  function drawInstruments(ctx, s) {
    panel(ctx, 18, 104, 212, 252);
    label(ctx, 'ALTITUDE', 38, 136, 15);
    bigNum(ctx, SW.fmt(s.alt), 36, 182, 46);
    label(ctx, 'FT', 168, 182, 18, '#a8761f');
    label(ctx, 'AIRSPEED', 38, 216, 15);
    bigNum(ctx, String(Math.round(s.speed)), 36, 260, 46);
    label(ctx, 'KT', 150, 260, 18, '#a8761f');
    label(ctx, 'HEADING', 38, 294, 15);
    bigNum(ctx, SW.pad3(s.heading) + '°', 36, 338, 40, C.teal);
    // vertical speed needle, lit green climbing / red sinking
    const vy = 150 - SW.clamp(s.vsi / 1150, -1, 1) * 34;
    ctx.strokeStyle = 'rgba(33,48,60,0.25)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(202, 116); ctx.lineTo(202, 184); ctx.stroke();
    ctx.fillStyle = s.vsi >= 0 ? '#2e9e4f' : C.red;
    ctx.beginPath(); ctx.arc(202, vy, 8, 0, Math.PI * 2); ctx.fill();
    label(ctx, 'VSI', 190, 206, 13, '#a8761f', 'center');
  }
  function drawAircraftState(ctx, s) {
    panel(ctx, 1050, 104, 212, 252);
    label(ctx, 'FUEL', 1070, 136, 15);
    bigNum(ctx, Math.round(s.fuel) + '%', 1068, 178, 40, s.fuel < 25 ? C.red : C.ink);
    bar(ctx, 1070, 188, 172, 15, s.fuel / 100, s.fuel < 25 ? C.red : C.gold);
    label(ctx, 'HULL', 1070, 232, 15);
    bigNum(ctx, Math.round(s.hull) + '%', 1068, 272, 40, s.hull < 40 ? C.red : C.ink);
    bar(ctx, 1070, 282, 172, 15, s.hull / 100, s.hull < 40 ? C.red : '#2e9e4f');
    label(ctx, 'WIND', 1070, 326, 15);
    bigNum(ctx, `${s.wind >= 0 ? '→' : '←'} ${Math.abs(Math.round(s.wind))}`, 1068, 350, 30, C.teal);
    label(ctx, 'KT', 1186, 350, 15, '#a8761f');
  }
  function drawObjectives(ctx, s) {
    panel(ctx, 18, 548, 330, 168);
    label(ctx, '✉ MAIL ROUTE', 38, 580, 17, C.ink);
    s.goals.forEach((g, i) => {
      const y = 610 + i * 27;
      const active = i === s.goalIndex && !s.over;
      ctx.fillStyle = g.done ? '#2e9e4f' : active ? C.gold : 'rgba(33,48,60,0.25)';
      ctx.beginPath(); ctx.arc(48, y - 6, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
      ctx.fillText(g.done ? '✓' : String(i + 1), 48, y - 1);
      label(ctx, g.label, 68, y, 16.5, g.done ? '#5c7a52' : active ? C.ink : '#6b7a85');
    });
  }
  function drawNextGoal(ctx, s) {
    const g = SW.missions.currentGoal(s);
    panel(ctx, 392, 648, 496, 68);
    if (!g) {
      bigNum(ctx, s.won ? 'SORTIE COMPLETE ✉' : 'FLIGHT OVER', 640, 694, 30, C.teal, 'center');
      return;
    }
    const dist = SW.missions.distanceToGoal(s);
    const icon = g.kind === 'ring' ? '◎' : g.kind === 'drop' ? '✉' : '🛬';
    label(ctx, `${icon} NEXT: ${g.label.toUpperCase()}`, 640, 676, 17, C.ink, 'center');
    bigNum(ctx, `${SW.fmt(dist)} m`, 640, 710, 30, C.goldDark, 'center');
    if (g.kind === 'ring') label(ctx, `match ${SW.fmt(g.alt)} ft`, 712, 710, 16, '#7a5a24');
    if (g.kind === 'drop') label(ctx, `parcels ${s.parcels}`, 712, 710, 16, '#7a5a24');
  }
  function drawThrottleAndKeys(ctx, s) {
    panel(ctx, 932, 548, 330, 168);
    label(ctx, 'THROTTLE', 952, 580, 15);
    bigNum(ctx, Math.round(s.throttle * 100) + '%', 1150, 582, 30, C.ink);
    bar(ctx, 952, 592, 290, 17, s.throttle, C.teal);
    label(ctx, '← → bank · ↑ ↓ climb / sink', 952, 640, 16.5, C.ink);
    label(ctx, 'W / S throttle · SPACE drop mail', 952, 666, 16.5, C.ink);
    label(ctx, 'drag mouse to steer · wheel = throttle', 952, 692, 15, '#6b7a85');
  }
  function drawMessage(ctx, s) {
    if (s.messageT <= 0 || !s.message) return;
    ctx.font = 'bold 23px Arial';
    const w = Math.min(900, ctx.measureText(s.message).width + 56);
    panel(ctx, 640 - w / 2, 100, w, 46, 23);
    label(ctx, s.message, 640, 131, 23, C.ink, 'center');
  }
  function drawHud(ctx, s) {
    drawTopBar(ctx, s);
    drawInstruments(ctx, s);
    drawAircraftState(ctx, s);
    drawObjectives(ctx, s);
    drawNextGoal(ctx, s);
    drawThrottleAndKeys(ctx, s);
    drawMessage(ctx, s);
    if (s.flash > 0) {
      ctx.fillStyle = `rgba(255,214,90,${s.flash * 0.16})`;
      ctx.fillRect(0, 0, SW.W, SW.H);
    }
  }
  return { drawHud, panel, label, bigNum, bar };
})();
