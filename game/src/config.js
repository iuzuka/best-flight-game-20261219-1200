// Sayap Fajar — shared constants: canvas, palette, flight envelope, sortie plan.
export const VIEW = { w: 1280, h: 720, horizon: 292, cx: 640 };
export const PALETTE = {
  ink: '#17203a', paper: '#fff6e3', amber: '#ffb340', gold: '#ffd23f',
  teal: '#1d7a6f', river: '#3fa7c4', riverDeep: '#256d8f',
  pine: '#1e4d3a', pineLight: '#2f6b4c', fieldA: '#7fae4c', fieldB: '#a8bf57',
  fieldC: '#d9b45b', fieldD: '#5d8f46', rock: '#5b5f7a', snow: '#f4f7ff',
  planeRed: '#c63b2e', planeCream: '#f6e8c8', planeTeal: '#14665e',
  panel: '#141a2b', panelEdge: '#2b3552', gaugeFace: '#0d1220',
  litGreen: '#7dff9a', litAmber: '#ffcf5c', litRed: '#ff5d4d', hud: '#eaf6ff',
};
export const ENVELOPE = {
  minSpeed: 42, stallSpeed: 56, maxSpeed: 168, cruiseSpeed: 112,
  minAlt: 0, maxAlt: 6800, startAlt: 2450, startSpeed: 104,
  groundAlt: 620, valleyHalfWidth: 1.0, fuelStart: 100,
};
export const SORTIE = [
  { id: 'rings', name: 'LEG 1 — GOLDEN RINGS', goal: 'Thread 6 dawn rings', need: 6 },
  { id: 'drops', name: 'LEG 2 — VILLAGE POST', goal: 'Drop 4 parcels (SPACE)', need: 4 },
  { id: 'landing', name: 'LEG 3 — MOUNTAIN STRIP', goal: 'Land runway 09, under 95 kt', need: 1 },
];
export const SCORE = { ring: 150, ringCentre: 250, parcel: 200, parcelBullseye: 350, landing: 600, smoothLanding: 900 };
export const KEYS_HELP = [
  ['← → / A D', 'bank and turn'], ['↑ ↓ / W S', 'climb and descend'],
  ['SHIFT / CTRL', 'throttle up / down'], ['SPACE', 'drop parcel'],
  ['Mouse', 'steer toward pointer'], ['P pause · R restart · M mute', ''],
];
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapHeading(deg) { return ((deg % 360) + 360) % 360; }
export function headingLabel(deg) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(wrapHeading(deg) / 45) % 8];
}
