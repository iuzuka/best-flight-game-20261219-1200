// Dawn sky: gradient, rising sun with rays, layered snow peaks, drifting
// clouds and a skein of birds. Everything is drawn, nothing is loaded.
import { VIEW, PALETTE, clamp } from './config.js';
import { hash2 } from './random.js';

export function drawSky(ctx, world, plane, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 40);
  grad.addColorStop(0, '#2b3a6e');
  grad.addColorStop(0.38, '#6a5a9e');
  grad.addColorStop(0.68, '#e07a5f');
  grad.addColorStop(0.9, '#ffb36b');
  grad.addColorStop(1, '#ffd98a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 2);

  drawStars(ctx, time);
  drawSun(ctx, plane, time);
  drawPeakLayer(ctx, world, plane, 0.55, '#4a4470', 0.16);
  drawPeakLayer(ctx, world, plane, 0.8, '#3c3f63', 0.3);
  drawClouds(ctx, world, plane, time);
  drawBirds(ctx, time, plane);
}

function drawStars(ctx, time) {
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const x = hash2(i, 3) * VIEW.w;
    const y = hash2(i, 9) * 130;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.globalAlpha = (1 - y / 150) * 0.8 * twinkle;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawSun(ctx, plane, time) {
  const x = VIEW.cx + 330 - plane.bank * 60;
  const y = VIEW.horizon - 74;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 260);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.25, 'rgba(255,190,100,0.55)');
  glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 280, y - 280, 560, 560);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.01);
  ctx.fillStyle = 'rgba(255,214,130,0.20)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(230, -13); ctx.lineTo(230, 13);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3c4';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 36, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe89a';
  ctx.fill();
}

function drawPeakLayer(ctx, world, plane, scale, colour, parallax) {
  const shift = (-plane.x * 190 - plane.bank * 90) * parallax * 3;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-60, VIEW.horizon + 2);
  const peaks = world.peaks;
  for (let i = 0; i < peaks.length; i++) {
    const peak = peaks[i];
    const baseX = (i / (peaks.length - 1)) * (VIEW.w + 240) - 120 + shift * (0.4 + peak.offset);
    const height = peak.height * 190 * scale;
    const half = 95 + peak.offset * 80;
    ctx.lineTo(baseX - half, VIEW.horizon - 16 * scale - peak.offset * 22 * scale);
    ctx.lineTo(baseX, VIEW.horizon - height);
    ctx.lineTo(baseX + half, VIEW.horizon - 16 * scale - (1 - peak.offset) * 22 * scale);
  }
  ctx.lineTo(VIEW.w + 60, VIEW.horizon + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.snow;
  for (let i = 0; i < peaks.length; i++) {
    const peak = peaks[i];
    if (!peak.snow) continue;
    const baseX = (i / (peaks.length - 1)) * (VIEW.w + 240) - 120 + shift * (0.4 + peak.offset);
    const height = peak.height * 190 * scale;
    const capY = VIEW.horizon - height;
    const capW = 16 + peak.offset * 14;
    ctx.beginPath();
    ctx.moveTo(baseX - capW, capY + capW * 1.15);
    ctx.lineTo(baseX - capW * 0.35, capY + capW * 0.55);
    ctx.lineTo(baseX, capY + capW * 0.95);
    ctx.lineTo(baseX + capW * 0.4, capY + capW * 0.5);
    ctx.lineTo(baseX + capW, capY + capW * 1.15);
    ctx.lineTo(baseX, capY);
    ctx.closePath();
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawClouds(ctx, world, plane, time) {
  for (const cloud of world.clouds) {
    const travel = (cloud.z + plane.dist * 0.000012 * cloud.drift) % 1;
    const scale = 0.35 + travel * 1.5;
    const x = VIEW.cx + (cloud.x - plane.x * 0.4) * 760 * scale + Math.sin(time * 0.05 + cloud.z * 9) * 8;
    const y = 36 + cloud.y * 190 - travel * 26;
    if (x < -260 || x > VIEW.w + 260) continue;
    const w = 130 * cloud.size * scale;
    const warm = clamp(1 - y / 260, 0.15, 1);
    ctx.save();
    ctx.globalAlpha = 0.13 + travel * 0.22;
    ctx.fillStyle = warm > 0.6 ? '#ffd9b8' : '#cdbfe8';
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.34, 0.08, 0.24], [0.36, 0.06, 0.26], [0.1, -0.14, 0.24]]) {
      ctx.beginPath();
      ctx.ellipse(x + ox * w, y + oy * w, r * w, r * w * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBirds(ctx, time, plane) {
  ctx.save();
  ctx.strokeStyle = 'rgba(30,32,58,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const phase = (time * 0.018 + i * 0.045) % 1.3;
    const x = phase * (VIEW.w + 300) - 160 - plane.bank * 40;
    const y = 118 + Math.sin(i * 1.7) * 26 + (i % 3) * 17;
    const flap = Math.sin(time * 7 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y + flap);
    ctx.quadraticCurveTo(x - 4, y - 4, x, y);
    ctx.quadraticCurveTo(x + 4, y - 4, x + 11, y + flap);
    ctx.stroke();
  }
  ctx.restore();
}
