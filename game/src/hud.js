// Grouped HUD: big instruments, energy panel, route checklist, minimap.
import { VIEW, COLORS, fmt } from './config.js';
import { GOALS } from './world.js';
import { heading, forecast, nextGoal } from './sim.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = 'rgba(18,49,74,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
}
function text(ctx, str, x, y, size, color, align = 'left', bold = true) {
  ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui`;
  ctx.textAlign = align; ctx.fillText(str, x, y);
}
function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(18,49,74,0.16)'; ctx.beginPath(); ctx.roundRect(x, y, w, 15, 7); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * Math.min(1, frac)), 15, 7); ctx.fill();
}
export function drawHud(ctx, s) {
  const { w, h } = VIEW;
  // Title + score block
  panel(ctx, 22, 18, 512, 104);
  text(ctx, 'SUNWARD POST — THERMAL POST', 42, 54, 25, COLORS.ink);
  text(ctx, `SCORE ${fmt(s.score)}`, 42, 96, 34, COLORS.accent);
  text(ctx, `CHAIN ×${s.chain}`, 282, 96, 25, COLORS.teal);
  text(ctx, `GRADE ${forecast(s)}`, 408, 96, 25, COLORS.good);
  // Instruments, big numbers
  panel(ctx, 22, 140, 252, 196);
  text(ctx, 'ALT', 42, 178, 20, COLORS.teal);
  text(ctx, `${fmt(s.alt)} FT`, 42, 216, 40, COLORS.ink);
  text(ctx, 'SPD', 42, 252, 20, COLORS.teal);
  text(ctx, `${Math.round(s.spd)} KT`, 112, 252, 32, COLORS.ink);
  text(ctx, 'HDG', 42, 296, 20, COLORS.teal);
  text(ctx, `${String(heading(s)).padStart(3, '0')}°`, 112, 296, 32, COLORS.ink);
  text(ctx, s.vario >= 0 ? `▲ VARIO +${fmt(s.vario)} FPM` : `▼ VARIO ${fmt(s.vario)} FPM`,
    42, 326, 21, s.vario >= 0 ? COLORS.good : COLORS.bad);
  // Energy panel: battery, solar, thermal lift, wind, hull
  panel(ctx, w - 342, 140, 320, 212);
  text(ctx, `🔋 BATTERY ${Math.round(s.battery)}%`, w - 320, 178, 24, COLORS.ink);
  bar(ctx, w - 320, 190, 276, s.battery / 100, s.battery > 30 ? COLORS.good : COLORS.bad);
  text(ctx, `☀ SOLAR +${fmt(s.solar)} W`, w - 320, 240, 24, '#b45309');
  text(ctx, `🌀 THERMAL +${fmt(s.lift)} FPM`, w - 320, 276, 24, COLORS.teal);
  text(ctx, `💨 WIND ${Math.round(s.wind)} KT →  HULL ${Math.round(s.hull)}%`, w - 320, 312, 20, COLORS.ink);
  bar(ctx, w - 320, 324, 276, s.hull / 100, COLORS.teal);
  // Route checklist
  panel(ctx, w - 402, 18, 380, 104);
  const SHORT = ['THERMAL 2,200 FT','CLOUD GATE','DROP KESTREL','SUNBEAM 85%','DROP LANTERN','STORM CELL','DROP HARBOR','LAND STRIP 09'];
  GOALS.forEach((g, i) => {
    const col = i < 4 ? 0 : 1, row = i % 4;
    const x = w - 384 + col * 196, y = 44 + row * 21;
    const done = s.done.includes(g.id), now = i === s.goal;
    text(ctx, `${done ? '✓' : now ? '▶' : '○'} ${SHORT[i]}`,
      x, y, 16, done ? COLORS.good : now ? COLORS.accent : '#64748b');
  });
  // Next goal banner + message
  const g = nextGoal(s);
  panel(ctx, 330, h - 92, 620, 72);
  text(ctx, s.over ? s.msg : `NEXT: ${g ? g.label : ''}`, w / 2, h - 54, 27, COLORS.ink, 'center');
  text(ctx, s.over ? 'PRESS R TO FLY AGAIN' : s.msg, w / 2, h - 26, 18, COLORS.teal, 'center');
  // Controls + minimap
  panel(ctx, 22, h - 92, 288, 72);
  text(ctx, '↑↓ PITCH   ←→ BANK', 40, h - 56, 19, COLORS.ink);
  text(ctx, 'SPACE DROP   SHIFT MOTOR', 40, h - 28, 19, COLORS.ink);
  panel(ctx, w - 268, h - 92, 246, 72);
  text(ctx, 'ROUTE', w - 248, h - 62, 16, COLORS.teal);
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(w - 248, h - 36); ctx.lineTo(w - 48, h - 36); ctx.stroke();
  for (const vx of [4200, 7050, 9450, 11200]) {
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath(); ctx.arc(w - 248 + (vx / 11800) * 200, h - 36, 6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = COLORS.bad;
  ctx.beginPath(); ctx.arc(w - 248 + Math.min(1, s.x / 11800) * 200, h - 36, 8, 0, 7); ctx.fill();
  text(ctx, `${fmt(Math.max(0, 11800 - s.x))} M TO STRIP`, w - 248, h - 12, 15, COLORS.ink);
}
