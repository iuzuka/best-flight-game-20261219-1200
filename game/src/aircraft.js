// The mail plane "Fajar-1" in chase view: cream-and-red high-wing monoplane
// with a lit canopy, blinking nav lights, exhaust puffs and slipstream.
// Drawn from above-behind so wings, tail and registration all read at a glance.
import { VIEW, PALETTE, clamp } from './config.js';

export function planeScreenPos(plane, time) {
  const shake = plane.shake > 0 ? Math.sin(time * 47) * 4 * plane.shake : 0;
  return {
    x: VIEW.cx + plane.bank * 120 + shake,
    y: 424 - plane.pitch * 84 + Math.sin(time * 1.7) * 4 + shake * 0.6,
  };
}

export function drawAircraft(ctx, plane, time) {
  const pos = planeScreenPos(plane, time);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(plane.bank * 0.62);
  const s = 0.84;
  ctx.scale(s, s);
  drawShadowHint(ctx, plane);
  drawSlipstream(ctx, plane, time);
  drawWing(ctx, -1, plane);
  drawWing(ctx, 1, plane);
  drawTail(ctx, plane);
  drawFuselage(ctx, plane, time);
  drawCanopy(ctx, plane, time);
  drawDetails(ctx, plane, time);
  ctx.restore();
}

function drawShadowHint(ctx, plane) {
  ctx.save();
  ctx.globalAlpha = clamp(0.34 - (plane.alt - 620) / 9000, 0.05, 0.34);
  ctx.fillStyle = '#10231c';
  ctx.beginPath();
  ctx.ellipse(26, 196, 190, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSlipstream(ctx, plane, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const wobble = Math.sin(time * 9 + i * 2.1 + side) * 5;
      ctx.lineWidth = 3 - i * 0.7;
      ctx.beginPath();
      ctx.moveTo(side * (196 - i * 26), 8 + i * 9);
      ctx.quadraticCurveTo(side * (238 - i * 20), 26 + i * 10 + wobble,
        side * (286 - i * 16), 58 + i * 13 + wobble);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWing(ctx, side, plane) {
  const flex = Math.sin(plane.propAngle * 0.24) * 2 + Math.abs(plane.bank) * 7;
  ctx.save();
  ctx.scale(side, 1);
  const grad = ctx.createLinearGradient(0, -30, 230, 30);
  grad.addColorStop(0, PALETTE.planeCream);
  grad.addColorStop(0.72, '#ecd9ae');
  grad.addColorStop(1, PALETTE.planeRed);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(18, -34);
  ctx.lineTo(196, -16 - flex);
  ctx.quadraticCurveTo(232, -12 - flex, 230, 2 - flex);
  ctx.lineTo(214, 22 - flex * 0.6);
  ctx.lineTo(30, 34);
  ctx.quadraticCurveTo(8, 0, 18, -34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.planeTeal;
  ctx.beginPath();
  ctx.moveTo(120, -24 - flex * 0.7);
  ctx.lineTo(158, -20 - flex * 0.8);
  ctx.lineTo(160, 12 - flex * 0.5);
  ctx.lineTo(122, 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,0.3)';
  for (const x of [62, 96, 176]) {
    ctx.beginPath();
    ctx.moveTo(x, -28 + x * 0.05);
    ctx.lineTo(x + 4, 26 - x * 0.03);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath();
  ctx.arc(150, -2 - flex * 0.6, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.arc(150, -2 - flex * 0.6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTail(ctx, plane) {
  ctx.save();
  ctx.fillStyle = PALETTE.planeCream;
  ctx.beginPath();
  ctx.moveTo(-92, 96); ctx.lineTo(92, 96); ctx.lineTo(74, 122); ctx.lineTo(-74, 122);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.moveTo(-92, 96); ctx.lineTo(-58, 96); ctx.lineTo(-48, 122); ctx.lineTo(-74, 122);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(92, 96); ctx.lineTo(58, 96); ctx.lineTo(48, 122); ctx.lineTo(74, 122);
  ctx.closePath(); ctx.fill();
  const rudder = plane.bank * 16;
  ctx.fillStyle = PALETTE.planeTeal;
  ctx.beginPath();
  ctx.moveTo(-7, 58);
  ctx.quadraticCurveTo(0, 18, 13 + rudder * 0.3, 34);
  ctx.lineTo(16 + rudder, 112);
  ctx.lineTo(-13, 112);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(2 + rudder * 0.4, 66, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.planeRed;
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('F1', 2 + rudder * 0.4, 71);
  ctx.restore();
}

function drawFuselage(ctx, plane, time) {
  const grad = ctx.createLinearGradient(-46, 0, 46, 0);
  grad.addColorStop(0, '#d9c49a');
  grad.addColorStop(0.32, PALETTE.planeCream);
  grad.addColorStop(0.62, '#fff6e3');
  grad.addColorStop(1, '#cdb282');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(38, -104, 44, -44);
  ctx.quadraticCurveTo(46, 34, 26, 104);
  ctx.quadraticCurveTo(12, 128, 0, 128);
  ctx.quadraticCurveTo(-12, 128, -26, 104);
  ctx.quadraticCurveTo(-46, 34, -44, -44);
  ctx.quadraticCurveTo(-38, -104, 0, -118);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,0.4)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.moveTo(-44, -18);
  ctx.quadraticCurveTo(0, -4, 44, -18);
  ctx.lineTo(45, 8);
  ctx.quadraticCurveTo(0, 22, -45, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.planeTeal;
  ctx.beginPath();
  ctx.ellipse(0, -108, 27, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f2c34';
  ctx.beginPath();
  ctx.ellipse(0, -112, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const blur = 0.16 + plane.throttle * 0.2;
  ctx.save();
  ctx.globalAlpha = blur;
  ctx.fillStyle = '#2b2f3a';
  ctx.beginPath();
  ctx.ellipse(0, -124, 74, 13, Math.sin(plane.propAngle) * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, -120, 8, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#26304a';
    ctx.beginPath();
    ctx.ellipse(side * 40, 58, 10, 24, side * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#59637c';
    ctx.beginPath();
    ctx.ellipse(side * 40, 58, 4.5, 13, side * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(70,44,28,0.75)';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PK-FAJAR', 0, 86);
  void time;
}

function drawCanopy(ctx, plane, time) {
  const grad = ctx.createLinearGradient(-24, -78, 24, -8);
  grad.addColorStop(0, '#bfe9ff');
  grad.addColorStop(0.45, '#4d8fb8');
  grad.addColorStop(1, '#1d3d5e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.quadraticCurveTo(27, -74, 28, -34);
  ctx.quadraticCurveTo(27, -6, 12, 4);
  ctx.lineTo(-12, 4);
  ctx.quadraticCurveTo(-27, -6, -28, -34);
  ctx.quadraticCurveTo(-27, -74, 0, -84);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-11, -58, 7, 24, 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#26304a';
  ctx.beginPath();
  ctx.arc(0, -34, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath();
  ctx.arc(0, -30, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.planeRed;
  ctx.beginPath();
  ctx.arc(0, -36, 9, Math.PI, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe89a';
  ctx.globalAlpha = 0.85;
  ctx.fillRect(-19, -12, 38, 5);
  ctx.globalAlpha = 1;
  void plane; void time;
}

function drawDetails(ctx, plane, time) {
  const blink = Math.sin(time * 6.2) > 0.25;
  const lights = [
    { x: -228, y: -2, colour: '#ff4d4d', on: true },
    { x: 228, y: -2, colour: '#52ff7a', on: true },
    { x: 0, y: 122, colour: '#ffffff', on: blink },
    { x: 0, y: -96, colour: '#ff4d4d', on: blink },
  ];
  for (const light of lights) {
    if (!light.on) continue;
    const glow = ctx.createRadialGradient(light.x, light.y, 1, light.x, light.y, 24);
    glow.addColorStop(0, light.colour);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(light.x, light.y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(light.x, light.y, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const t = (time * 1.6 + i / 5) % 1;
    ctx.globalAlpha = 0.26 * (1 - t) * (0.4 + plane.throttle);
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath();
    ctx.arc(30 + t * 26, -88 + t * 66, 4 + t * 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
