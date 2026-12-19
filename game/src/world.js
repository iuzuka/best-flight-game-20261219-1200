// The valley of Sungai Fajar: a river, patchwork fields, pine slopes, villages
// and one mountain airstrip, all laid out deterministically from the seed.
import { makeRng, hash2 } from './random.js';
import { ENVELOPE } from './config.js';

export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const rings = [];
  let dist = 900;
  for (let i = 0; i < 8; i++) {
    rings.push({
      kind: 'ring', id: i, dist,
      x: (rng() * 2 - 1) * 0.38,
      alt: 1700 + rng() * 1900,
      radius: 0.2, done: false, missed: false,
    });
    dist += 1500 + rng() * 550;
  }
  const villages = ['Kampung Embun', 'Desa Cemara', 'Kampung Batu', 'Desa Sungai', 'Kampung Angin'];
  const drops = villages.map((name, i) => ({
    kind: 'drop', id: i, name,
    dist: dist + 700 + i * 1500,
    x: (rng() * 2 - 1) * 0.6,
    alt: ENVELOPE.groundAlt, done: false, missed: false, score: 0,
  }));
  const runway = {
    kind: 'runway', name: 'Lapangan Fajar 09',
    dist: drops[drops.length - 1].dist + 2600,
    x: 0, alt: ENVELOPE.groundAlt, length: 1500,
  };
  const peaks = [];
  for (let i = 0; i < 14; i++) {
    peaks.push({ side: i % 2 ? 1 : -1, offset: rng(), height: 0.55 + rng() * 0.75, snow: rng() > 0.35 });
  }
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    clouds.push({ x: rng() * 2 - 1, y: rng(), z: rng(), size: 0.5 + rng() * 1.1, drift: 0.2 + rng() * 0.6 });
  }
  return { seed, rings, drops, runway, peaks, clouds, endDist: runway.dist + runway.length + 900 };
}

export function riverCentreAt(worldDist) {
  return Math.sin(worldDist * 0.00042) * 0.34 + Math.sin(worldDist * 0.0011 + 1.7) * 0.12;
}
export function roadCentreAt(worldDist) {
  return Math.sin(worldDist * 0.00031 + 2.4) * 0.5 + 0.28;
}
const FIELD_COLOURS = ['#7fae4c', '#a8bf57', '#d9b45b', '#5d8f46', '#93b85a', '#c9a24e'];
export function fieldColour(cellX, cellZ) {
  return FIELD_COLOURS[Math.floor(hash2(cellX, cellZ) * FIELD_COLOURS.length)];
}
export function treesInCell(cellX, cellZ) {
  const roll = hash2(cellX * 3 + 11, cellZ * 5 + 7);
  if (Math.abs(cellX) > 3) return roll > 0.25 ? 3 : 1;
  return roll > 0.82 ? 2 : roll > 0.62 ? 1 : 0;
}
export function housesNear(world, worldDist) {
  const out = [];
  for (const drop of world.drops) {
    const dz = drop.dist - worldDist;
    if (dz > -400 && dz < 5200) out.push(drop);
  }
  return out;
}
export function windAt(time, seed) {
  return Math.sin(time * 0.11 + seed) * 7 + Math.sin(time * 0.043 + 2) * 5;
}
