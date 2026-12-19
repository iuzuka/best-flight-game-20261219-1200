// Deterministic screenshot staging: ?shot=start|rings|drop|landing puts the
// real game into that moment (real physics values, real objectives ahead)
// and freezes it there so the maker can photograph its own renders.
export function stageShot(name, state) {
  const { world, plane, sortie } = state;
  if (name === 'start') {
    state.screen = 'title';
    plane.dist = 420; plane.alt = 2650; plane.speed = 108; plane.bank = -0.18;
    return true;
  }
  if (name === 'rings') {
    state.screen = 'play';
    const ring = world.rings[1];
    plane.dist = ring.dist - 980;
    plane.x = ring.x - 0.3;
    plane.alt = ring.alt - 240;
    plane.speed = 116; plane.bank = 0.34; plane.pitch = 0.12; plane.throttle = 0.72;
    plane.heading = 94;
    sortie.leg = 0; sortie.ringsHit = 1; sortie.score = 250;
    world.rings[0].done = true;
    sortie.banner = 'DEAD CENTRE +250 — next ring ahead';
    sortie.bannerUntil = 9999;
    return true;
  }
  if (name === 'drop') {
    state.screen = 'play';
    const drop = world.drops[1];
    plane.dist = drop.dist - 1280;
    plane.x = drop.x - 0.3;
    plane.alt = 2050; plane.speed = 98; plane.bank = -0.22; plane.pitch = -0.06;
    plane.throttle = 0.55; plane.heading = 86; plane.fuel = 71;
    sortie.leg = 1; sortie.ringsHit = 6; sortie.parcelsHit = 1; sortie.score = 1450;
    world.drops[0].done = true;
    sortie.parcelsFalling.push({ dist: plane.dist + 620, x: plane.x, alt: 1420, t: 0.8, landed: false });
    sortie.banner = 'Parcel away! Desa Cemara below';
    sortie.bannerUntil = 9999;
    return true;
  }
  if (name === 'landing') {
    state.screen = 'play';
    plane.dist = world.runway.dist - 1320;
    plane.x = 0.3;
    plane.alt = 1060; plane.speed = 82; plane.bank = 0.08; plane.pitch = -0.18;
    plane.throttle = 0.34; plane.heading = 90; plane.fuel = 46; plane.vspeed = -260;
    sortie.leg = 2; sortie.ringsHit = 6; sortie.parcelsHit = 4; sortie.score = 2450;
    sortie.banner = 'Runway 09 ahead — centred, 82 kt, gentle sink';
    sortie.bannerUntil = 9999;
    return true;
  }
  return false;
}
export function shotName(search) {
  const params = new URLSearchParams(search || '');
  return params.get('shot');
}
