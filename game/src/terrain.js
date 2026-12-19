// Perspective valley floor: patchwork fields, the Sungai Fajar river, a dirt
// road, pine slopes, villages, golden rings, parcel targets and runway 09.
// One projection is shared by ground and objectives so they always agree.
import { VIEW, PALETTE, clamp } from './config.js';
import { riverCentreAt, roadCentreAt, fieldColour, treesInCell, housesNear } from './world.js';
import { hash2 } from './random.js';

export function project(plane, objDist, objX, objAlt) {
  const z = objDist - plane.dist;
  const scale = 920 / (Math.max(z, -420) + 920);
  const x = VIEW.cx + (objX - plane.x) * 880 * scale - plane.bank * 46 * scale;
  const groundY = VIEW.horizon + 428 * scale;
  const y = objAlt === undefined ? groundY
    : groundY - Math.max(0, objAlt - 620) * 0.085 * scale - (plane.alt - 2450) * 0.012 * scale;
  return { x, y, z, scale, groundY };
}
function groundYAt(z) { return VIEW.horizon + 428 * (920 / (z + 920)); }
function halfWidthAt(z) { return 150 + 1500 * (920 / (z + 920)); }
function xAt(plane, z, worldX) {
  const scale = 920 / (z + 920);
  return VIEW.cx + (worldX - plane.x) * 880 * scale - plane.bank * 46 * scale;
}

export function drawTerrain(ctx, world, plane, sortie, time) {
  drawValleyFloor(ctx, world, plane);
  drawObjectives(ctx, world, plane, sortie, time);
  drawFallingParcels(ctx, plane, sortie);
}

function drawValleyFloor(ctx, world, plane) {
  const baseGrad = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  baseGrad.addColorStop(0, '#33543e');
  baseGrad.addColorStop(0.4, '#3f6b45');
  baseGrad.addColorStop(1, '#4c7a3e');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);
  for (const side of [-1, 1]) {
    const slope = ctx.createLinearGradient(side < 0 ? 0 : VIEW.w, VIEW.horizon, VIEW.cx, VIEW.h);
    slope.addColorStop(0, '#274a3c');
    slope.addColorStop(1, '#3c6b45');
    ctx.fillStyle = slope;
    ctx.beginPath();
    ctx.moveTo(side < 0 ? 0 : VIEW.w, VIEW.horizon);
    ctx.lineTo(VIEW.cx + side * 130, VIEW.horizon + 6);
    ctx.lineTo(side < 0 ? 0 : VIEW.w, VIEW.h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,52,38,0.85)';
    for (let i = 0; i < 46; i++) {
      const t = hash2(i, side * 7 + 3);
      const y = VIEW.horizon + 14 + t * 360;
      const spread = 120 + (y - VIEW.horizon) * 1.55;
      const x = VIEW.cx + side * (150 + hash2(i, 21) * spread);
      if (x < 6 || x > VIEW.w - 6) continue;
      const h = 7 + t * 26;
      ctx.beginPath();
      ctx.moveTo(x - h * 0.32, y); ctx.lineTo(x + h * 0.32, y); ctx.lineTo(x, y - h);
      ctx.closePath(); ctx.fill();
    }
  }
  const strip = 300;
  const rows = 26;
  const base = Math.floor(plane.dist / strip) * strip;
  for (let i = rows; i >= 0; i--) {
    const zFar = i * strip + (base + strip - plane.dist);
    const zNear = zFar - strip;
    const worldZ = base + i * strip;
    const yFar = groundYAt(zFar);
    const yNear = groundYAt(Math.max(zNear, -420));
    if (yNear < VIEW.horizon) continue;
    const cells = 15;
    for (let c = 0; c < cells; c++) {
      const wx0 = -2.7 + (c / cells) * 5.4;
      const wx1 = -2.7 + ((c + 1) / cells) * 5.4;
      const slope = Math.abs((wx0 + wx1) / 2);
      ctx.fillStyle = slope > 1.12 ? (hash2(c, worldZ / strip) > 0.5 ? '#2c5a41' : '#244e38')
        : fieldColour(c - 5, worldZ / strip);
      ctx.beginPath();
      ctx.moveTo(xAt(plane, zFar, wx0), yFar);
      ctx.lineTo(xAt(plane, zFar, wx1), yFar);
      ctx.lineTo(xAt(plane, Math.max(zNear, -420), wx1), yNear);
      ctx.lineTo(xAt(plane, Math.max(zNear, -420), wx0), yNear);
      ctx.closePath();
      ctx.fill();
    }
    drawBand(ctx, plane, zFar, zNear, riverCentreAt(worldZ), riverCentreAt(worldZ - strip), 0.17, PALETTE.river);
    drawBand(ctx, plane, zFar, zNear, riverCentreAt(worldZ), riverCentreAt(worldZ - strip), 0.07, '#7fcbe0');
    drawBand(ctx, plane, zFar, zNear, roadCentreAt(worldZ), roadCentreAt(worldZ - strip), 0.045, '#cbb489');
    drawTrees(ctx, plane, worldZ, zFar);
  }
  drawVillages(ctx, world, plane);
}

function drawBand(ctx, plane, zFar, zNear, centreFar, centreNear, width, colour) {
  const zn = Math.max(zNear, -420);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(xAt(plane, zFar, centreFar - width), groundYAt(zFar));
  ctx.lineTo(xAt(plane, zFar, centreFar + width), groundYAt(zFar));
  ctx.lineTo(xAt(plane, zn, centreNear + width), groundYAt(zn));
  ctx.lineTo(xAt(plane, zn, centreNear - width), groundYAt(zn));
  ctx.closePath();
  ctx.fill();
}

function drawTrees(ctx, plane, worldZ, z) {
  const scale = 920 / (z + 920);
  if (scale < 0.09) return;
  const cellZ = Math.floor(worldZ / 300);
  for (let c = -5; c <= 5; c++) {
    const count = treesInCell(c, cellZ);
    for (let t = 0; t < count; t++) {
      const wx = c * 0.3 + (hash2(c * 7 + t, cellZ) - 0.5) * 0.22;
      if (Math.abs(wx - riverCentreAt(worldZ)) < 0.22) continue;
      const x = xAt(plane, z, wx);
      const y = groundYAt(z);
      const h = (26 + hash2(t, cellZ + c) * 22) * scale;
      if (h < 3) continue;
      ctx.fillStyle = '#5a4030';
      ctx.fillRect(x - 1.5 * scale, y - h * 0.22, 3 * scale, h * 0.22);
      ctx.fillStyle = t % 2 ? PALETTE.pine : PALETTE.pineLight;
      for (let layer = 0; layer < 3; layer++) {
        const w = h * (0.52 - layer * 0.13);
        const ly = y - h * 0.18 - layer * h * 0.27;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, ly);
        ctx.lineTo(x + w / 2, ly);
        ctx.lineTo(x, ly - h * 0.42);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

function drawVillages(ctx, world, plane) {
  for (const village of housesNear(world, plane.dist)) {
    for (let i = 0; i < 9; i++) {
      const offset = (hash2(i, village.id * 13) - 0.5) * 900;
      const wx = village.x + (hash2(i * 3, village.id) - 0.5) * 0.42;
      const p = project(plane, village.dist + offset, wx);
      if (p.z < -200 || p.scale < 0.08) continue;
      const w = 34 * p.scale, h = 20 * p.scale;
      ctx.fillStyle = i % 3 ? '#f2e3c2' : '#e8cfa8';
      ctx.fillRect(p.x - w / 2, p.y - h, w, h);
      ctx.fillStyle = i % 2 ? '#a84a32' : '#7a4a3a';
      ctx.beginPath();
      ctx.moveTo(p.x - w * 0.62, p.y - h);
      ctx.lineTo(p.x + w * 0.62, p.y - h);
      ctx.lineTo(p.x, p.y - h - w * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.fillRect(p.x - w * 0.18, p.y - h * 0.62, w * 0.14, h * 0.3);
      ctx.fillRect(p.x + w * 0.08, p.y - h * 0.62, w * 0.14, h * 0.3);
    }
  }
}

function drawObjectives(ctx, world, plane, sortie, time) {
  const items = [];
  for (const ring of world.rings) if (!ring.done && !ring.missed) items.push(ring);
  for (const drop of world.drops) if (!drop.done && !drop.missed) items.push(drop);
  items.push(world.runway);
  items.sort((a, b) => b.dist - a.dist);
  const nearest = items.filter((i) => i.dist > plane.dist)
    .sort((a, b) => a.dist - b.dist)[0];
  for (const item of items) {
    item.__label = item === nearest;
    const z = item.dist - plane.dist;
    if (z < -700 || z > (item.kind === 'runway' ? 9000 : 4600)) continue;
    if (item.kind === 'ring') drawRing(ctx, plane, item, time, sortie.leg === 0);
    else if (item.kind === 'drop') drawTarget(ctx, plane, item, time, sortie.leg === 1);
    else drawRunway(ctx, plane, item, time, sortie.leg === 2);
  }
}

function drawRing(ctx, plane, ring, time, active) {
  const p = project(plane, ring.dist, ring.x, ring.alt);
  const r = Math.max(7, 185 * p.scale);
  if (p.x < -220 || p.x > VIEW.w + 220) return;
  ctx.save();
  const pulse = 1 + Math.sin(time * 3.2 + ring.id) * 0.045;
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 1.7);
  glow.addColorStop(0, 'rgba(255,210,63,0.30)');
  glow.addColorStop(1, 'rgba(255,210,63,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(3, 13 * p.scale);
  ctx.strokeStyle = active ? PALETTE.gold : 'rgba(255,210,63,0.45)';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(1.5, 4 * p.scale);
  ctx.strokeStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.7;
    ctx.fillStyle = i % 2 ? '#fff6e3' : PALETTE.planeRed;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * r * pulse, p.y + Math.sin(a) * r * pulse, Math.max(2, 6 * p.scale), 0, Math.PI * 2);
    ctx.fill();
  }
  if (ring.__label && p.z > 0 && p.z < 5200) label(ctx, p.x, p.y - r - 14, `RING ${Math.max(0, Math.round(p.z / 10))} m`, active);
  ctx.restore();
}

function drawTarget(ctx, plane, drop, time, active) {
  const p = project(plane, drop.dist, drop.x);
  const r = Math.max(6, 190 * p.scale);
  if (p.x < -260 || p.x > VIEW.w + 260) return;
  ctx.save();
  const rings = [[1, '#c63b2e'], [0.72, '#fff6e3'], [0.46, '#c63b2e'], [0.22, '#ffd23f']];
  for (const [f, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.globalAlpha = active ? 0.95 : 0.55;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * f, r * f * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const smokeH = 120 * p.scale;
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.24 + i / 6) % 1;
    ctx.globalAlpha = 0.5 * (1 - t);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x + Math.sin(t * 7 + drop.id) * 12 * p.scale + t * 34 * p.scale,
      p.y - t * smokeH, (7 + t * 20) * p.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (drop.__label && p.z > 0 && p.z < 6200) label(ctx, p.x, p.y - smokeH - 16, `${drop.name} · ${Math.max(0, Math.round(p.z / 10))} m`, active);
  ctx.restore();
}

function drawRunway(ctx, plane, runway, time, active) {
  const near = project(plane, runway.dist, runway.x);
  const far = project(plane, runway.dist + runway.length, runway.x);
  if (near.z > 9500) return;
  const halfNear = 128 * near.scale, halfFar = 128 * far.scale;
  ctx.save();
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y);
  ctx.lineTo(near.x + halfNear, near.y);
  ctx.lineTo(far.x + halfFar, far.y);
  ctx.lineTo(far.x - halfFar, far.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f6e8c8';
  ctx.lineWidth = Math.max(1.5, 5 * near.scale);
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y); ctx.lineTo(far.x - halfFar, far.y);
  ctx.moveTo(near.x + halfNear, near.y); ctx.lineTo(far.x + halfFar, far.y);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) {
    const t0 = i / 9, t1 = t0 + 0.045;
    const a = project(plane, runway.dist + runway.length * t0, runway.x);
    const b = project(plane, runway.dist + runway.length * t1, runway.x);
    const w = Math.max(1.5, 9 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x - w / 2, a.y); ctx.lineTo(a.x + w / 2, a.y);
    ctx.lineTo(b.x + w / 3, b.y); ctx.lineTo(b.x - w / 3, b.y);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const off = -0.66 + i * 0.44;
    const a = project(plane, runway.dist + 90, runway.x + off * 0.13);
    const b = project(plane, runway.dist + 300, runway.x + off * 0.13);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(a.x - 7 * a.scale, a.y); ctx.lineTo(a.x + 7 * a.scale, a.y);
    ctx.lineTo(b.x + 5 * b.scale, b.y); ctx.lineTo(b.x - 5 * b.scale, b.y);
    ctx.closePath(); ctx.fill();
  }
  const blink = Math.sin(time * 5) > 0;
  for (let i = 0; i <= 8; i++) {
    const p = project(plane, runway.dist + (runway.length * i) / 8, runway.x);
    const w = 128 * p.scale;
    ctx.fillStyle = blink ? '#ffe89a' : '#ffb340';
    ctx.beginPath(); ctx.arc(p.x - w, p.y, Math.max(1.6, 5 * p.scale), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x + w, p.y, Math.max(1.6, 5 * p.scale), 0, Math.PI * 2); ctx.fill();
  }
  if (near.scale > 0.16) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(54 * near.scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('09', near.x, near.y + 58 * near.scale);
  }
  const sock = project(plane, runway.dist + 420, runway.x + 0.24);
  ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = Math.max(1.5, 4 * sock.scale);
  ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - 74 * sock.scale); ctx.stroke();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath();
  ctx.moveTo(sock.x, sock.y - 74 * sock.scale);
  ctx.lineTo(sock.x + 52 * sock.scale, sock.y - 64 * sock.scale);
  ctx.lineTo(sock.x, sock.y - 52 * sock.scale);
  ctx.closePath(); ctx.fill();
  if (runway.__label && near.z > 0 && near.z < 9000) {
    label(ctx, near.x, far.y - 34, `${runway.name} · ${Math.max(0, Math.round(near.z / 10))} m`, active);
  }
  ctx.restore();
}

function drawFallingParcels(ctx, plane, sortie) {
  for (const parcel of sortie.parcelsFalling) {
    const p = project(plane, parcel.dist, parcel.x, parcel.alt);
    const s = Math.max(4, 26 * p.scale);
    ctx.save();
    ctx.fillStyle = '#c63b2e';
    ctx.beginPath();
    ctx.arc(p.x, p.y - s * 1.1, s * 1.15, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6e3';
    ctx.beginPath();
    ctx.arc(p.x, p.y - s * 1.1, s * 0.62, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(23,32,58,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p.x - s * 1.1, p.y - s * 1.1); ctx.lineTo(p.x, p.y);
    ctx.moveTo(p.x + s * 1.1, p.y - s * 1.1); ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.fillStyle = '#a8763e';
    ctx.fillRect(p.x - s * 0.45, p.y, s * 0.9, s * 0.75);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(p.x - s * 0.08, p.y, s * 0.16, s * 0.75);
    ctx.restore();
  }
}

function label(ctx, x, y, text, active) {
  ctx.save();
  ctx.font = '700 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 20;
  ctx.fillStyle = active ? 'rgba(20,26,43,0.82)' : 'rgba(20,26,43,0.5)';
  roundRect(ctx, x - w / 2, y - 15, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = active ? '#ffe89a' : '#dfe8ff';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 3);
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
export { clamp };
