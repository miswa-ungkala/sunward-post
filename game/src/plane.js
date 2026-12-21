// The mail plane, drawn as a built aircraft from the chase view: twin wings,
// tail feathers, spinning prop disc, mail sacks and lit wing lamps. It banks
// and pitches with the flight state so the screenshot reads as flown.
'use strict';
SW.plane = (() => {
  function drawPlane(ctx, cx, cy, scale, bank, pitch, t, propBlur) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bank * 0.42);
    ctx.scale(scale, scale * (1 - pitch * 0.08));
    // soft shadow of the airframe on nothing — a glow that lifts it off sea
    ctx.fillStyle = 'rgba(20,60,80,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 86, 190, 26, 0, 0, Math.PI * 2); ctx.fill();
    // tail feathers first, behind the fuselage
    ctx.fillStyle = '#c94f38';
    ctx.beginPath();
    ctx.moveTo(-14, 34); ctx.lineTo(-96, 78); ctx.lineTo(-88, 96); ctx.lineTo(-8, 62); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, 34); ctx.lineTo(96, 78); ctx.lineTo(88, 96); ctx.lineTo(8, 62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0654a';
    ctx.beginPath();
    ctx.moveTo(0, 18); ctx.lineTo(16, 74); ctx.lineTo(0, 88); ctx.lineTo(-16, 74); ctx.closePath(); ctx.fill();
    // main wings with cream tips and red stripes
    const wing = (dir) => {
      const g = ctx.createLinearGradient(0, 0, dir * 250, 0);
      g.addColorStop(0, '#f6b73c'); g.addColorStop(0.75, '#f39c2c'); g.addColorStop(1, '#fff1cf');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(dir * 18, -6);
      ctx.lineTo(dir * 252, 26);
      ctx.quadraticCurveTo(dir * 268, 30, dir * 262, 44);
      ctx.lineTo(dir * 30, 34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,60,10,0.45)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#c94f38';
      ctx.beginPath();
      ctx.moveTo(dir * 196, 17); ctx.lineTo(dir * 228, 22); ctx.lineTo(dir * 230, 38); ctx.lineTo(dir * 198, 34);
      ctx.closePath(); ctx.fill();
      // aileron line + rivets read as built, not drawn
      ctx.strokeStyle = 'rgba(120,60,10,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dir * 60, 26); ctx.lineTo(dir * 240, 40); ctx.stroke();
    };
    wing(-1); wing(1);
    // wing lamps: red left, green right, both lit
    const lamp = (x, y, color) => {
      const g = ctx.createRadialGradient(x, y, 1, x, y, 20);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    };
    lamp(-258, 36, '#ff5040'); lamp(258, 36, '#37d67a');
    // fuselage: cream body, teal belly, brass spine
    const body = ctx.createLinearGradient(-40, 0, 40, 0);
    body.addColorStop(0, '#e8dcc0'); body.addColorStop(0.5, '#fff7e3'); body.addColorStop(1, '#e2d2ae');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.quadraticCurveTo(38, -96, 40, -30);
    ctx.quadraticCurveTo(38, 44, 16, 84);
    ctx.quadraticCurveTo(0, 96, -16, 84);
    ctx.quadraticCurveTo(-38, 44, -40, -30);
    ctx.quadraticCurveTo(-38, -96, 0, -118);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,30,0.5)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#177e89';
    ctx.beginPath();
    ctx.moveTo(-39, 6); ctx.quadraticCurveTo(0, 26, 39, 6);
    ctx.quadraticCurveTo(36, 52, 14, 84); ctx.quadraticCurveTo(0, 94, -14, 84);
    ctx.quadraticCurveTo(-36, 52, -39, 6); ctx.closePath(); ctx.fill();
    // mail sacks strapped either side of the cockpit
    const sack = (dir) => {
      ctx.fillStyle = '#b07a3f';
      ctx.beginPath(); ctx.ellipse(dir * 52, 22, 22, 30, dir * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c5226'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff7e3';
      ctx.beginPath(); ctx.ellipse(dir * 52, 18, 13, 10, dir * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c94f38';
      ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
      ctx.fillText('✉', dir * 52, 23);
    };
    sack(-1); sack(1);
    // cockpit glass with the pilot's scarf streaming
    const glass = ctx.createLinearGradient(0, -96, 0, -34);
    glass.addColorStop(0, '#bfe9f7'); glass.addColorStop(1, '#4d9db8');
    ctx.fillStyle = glass;
    ctx.beginPath(); ctx.ellipse(0, -62, 25, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a1d'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(0, -58, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c4a21';
    ctx.beginPath(); ctx.arc(0, -66, 12, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d64541'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -48);
    ctx.quadraticCurveTo(34, -40 + Math.sin(t * 9) * 5, 52, -26 + Math.sin(t * 9 + 1) * 7);
    ctx.stroke();
    // engine cowl + prop disc ahead of the nose
    ctx.fillStyle = '#c94f38';
    ctx.beginPath(); ctx.ellipse(0, -112, 27, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,20,0.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.save();
    ctx.translate(0, -122);
    ctx.fillStyle = `rgba(60,50,40,${0.10 + propBlur * 0.10})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 86, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(t * 40) * 0.06);
    ctx.fillStyle = 'rgba(70,45,25,0.85)';
    ctx.beginPath(); ctx.ellipse(-52, 0, 52, 8, -0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(52, 0, 52, 8, 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a81d';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }
  return { drawPlane };
})();
