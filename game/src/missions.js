// Sortie logic: three legs in one dawn flight — rings, parcel drops, landing.
// Each objective is judged as the plane reaches it, and the banner tells the
// pilot exactly what just happened and what comes next.
import { SORTIE, SCORE, ENVELOPE } from './config.js';
import { landingVerdict } from './flight.js';

export function newSortie(world) {
  return {
    leg: 0, score: 0, ringsHit: 0, parcelsHit: 0, parcelsDropped: 0,
    banner: '', bannerUntil: 0, parcelsFalling: [], finished: false,
    outcome: '', grade: '', startedAt: 0,
  };
}
export function currentLeg(sortie) { return SORTIE[Math.min(sortie.leg, SORTIE.length - 1)]; }
export function nextObjective(world, sortie) {
  if (sortie.leg === 0) return world.rings.find((r) => !r.done && !r.missed) || null;
  if (sortie.leg === 1) return world.drops.find((d) => !d.done && !d.missed) || null;
  return world.runway;
}
function banner(sortie, text, time) { sortie.banner = text; sortie.bannerUntil = time + 3.4; }

export function stepMissions(world, plane, sortie, time, events) {
  if (sortie.leg === 0) {
    for (const ring of world.rings) {
      if (ring.done || ring.missed || plane.dist < ring.dist) continue;
      const dx = Math.abs(plane.x - ring.x);
      const dAlt = Math.abs(plane.alt - ring.alt);
      if (dx < ring.radius && dAlt < 540) {
        ring.done = true; sortie.ringsHit += 1;
        const centre = dx < 0.06 && dAlt < 180;
        const points = centre ? SCORE.ringCentre : SCORE.ring;
        sortie.score += points;
        banner(sortie, centre ? `DEAD CENTRE +${points}` : `RING ${sortie.ringsHit}/${SORTIE[0].need}  +${points}`, time);
        events.push(centre ? 'ringCentre' : 'ring');
      } else {
        ring.missed = true;
        banner(sortie, 'Ring missed — the next one is ahead', time);
        events.push('miss');
      }
    }
    const remaining = world.rings.filter((r) => !r.done && !r.missed).length;
    if (sortie.ringsHit >= SORTIE[0].need || remaining === 0) {
      sortie.leg = 1;
      banner(sortie, `LEG 2 — VILLAGE POST · drop parcels with SPACE`, time);
      events.push('leg');
    }
  } else if (sortie.leg === 1) {
    for (const drop of world.drops) {
      if (!drop.done && !drop.missed && plane.dist > drop.dist + 650) {
        drop.missed = true;
        banner(sortie, `${drop.name} missed — keep flying`, time);
        events.push('miss');
      }
    }
    const remaining = world.drops.filter((d) => !d.done && !d.missed).length;
    if (sortie.parcelsHit >= SORTIE[1].need || remaining === 0) {
      sortie.leg = 2;
      banner(sortie, 'LEG 3 — MOUNTAIN STRIP · runway 09 ahead, slow to under 95 kt', time);
      events.push('leg');
    }
  }
  if (sortie.leg === 2 && plane.dist > world.runway.dist + world.runway.length + 900) {
    plane.dist = world.runway.dist - 3400;
    plane.alt = Math.max(plane.alt, 1250);
    banner(sortie, 'Overshot the strip — go around for another approach', time);
    events.push('rough');
  }
  for (const parcel of sortie.parcelsFalling) {
    parcel.t += 0.016;
    parcel.dist += plane.speed * 0.11;
    parcel.alt -= 260;
    if (!parcel.landed && parcel.alt <= ENVELOPE.groundAlt) {
      parcel.landed = true;
      const target = world.drops.find((d) => !d.done && Math.abs(d.dist - parcel.dist) < 900);
      if (target) {
        const error = Math.abs(target.dist - parcel.dist) + Math.abs(target.x - parcel.x) * 1600;
        const bullseye = error < 260;
        const points = bullseye ? SCORE.parcelBullseye : SCORE.parcel;
        target.done = true; target.score = points;
        sortie.parcelsHit += 1; sortie.score += points;
        banner(sortie, bullseye ? `BULLSEYE at ${target.name} +${points}` : `Parcel delivered to ${target.name} +${points}`, time);
        events.push(bullseye ? 'bullseye' : 'parcel');
      } else {
        banner(sortie, 'Parcel lost in the fields', time);
        events.push('miss');
      }
    }
  }
  sortie.parcelsFalling = sortie.parcelsFalling.filter((p) => !p.landed || p.t < 2.2);
}

export function dropParcel(world, plane, sortie, time, events) {
  if (sortie.leg !== 1 || sortie.parcelsDropped >= 8) return false;
  sortie.parcelsDropped += 1;
  sortie.parcelsFalling.push({
    dist: plane.dist + plane.speed * 2.2, x: plane.x, alt: plane.alt, t: 0, landed: false,
  });
  banner(sortie, 'Parcel away!', time);
  events.push('drop');
  return true;
}

export function checkTouchdown(world, plane, sortie, time, events) {
  const overRunway = sortie.leg === 2 && plane.dist > world.runway.dist - 500
    && plane.dist < world.runway.dist + world.runway.length;
  if (plane.alt > ENVELOPE.groundAlt + (overRunway ? 95 : 12)) return null;
  if (overRunway) {
    const verdict = landingVerdict(plane, world.runway);
    if (verdict === 'rough') {
      plane.hull = Math.max(0, plane.hull - 34);
      plane.alt = ENVELOPE.groundAlt + 520;
      plane.vspeed = 420;
      banner(sortie, 'ROUGH — go around! Centre, under 95 kt, gentle sink', time);
      events.push('rough');
      return plane.hull <= 0 ? 'crashed' : 'goaround';
    }
    const points = verdict === 'smooth' ? SCORE.smoothLanding : SCORE.landing;
    sortie.score += points;
    sortie.finished = true;
    sortie.outcome = verdict === 'smooth' ? 'Greased it on — the village cheers' : 'Down safe on runway 09';
    sortie.grade = gradeFor(sortie, plane);
    events.push('landed');
    return 'landed';
  }
  if (plane.vspeed < -300 || plane.speed > 130) {
    sortie.finished = true;
    sortie.outcome = 'Forced landing in the fields — plane bent, pilot fine';
    sortie.grade = gradeFor(sortie, plane);
    events.push('crashed');
    return 'crashed';
  }
  plane.alt = ENVELOPE.groundAlt + 300;
  plane.vspeed = 300;
  plane.hull = Math.max(0, plane.hull - 12);
  banner(sortie, 'Too low — climb back over the valley', time);
  events.push('rough');
  return 'bounce';
}

export function gradeFor(sortie, plane) {
  const total = sortie.score + Math.round(plane.fuel) * 2 + Math.round(plane.hull);
  if (total >= 2600) return 'S — LEGEND OF THE DAWN POST';
  if (total >= 2000) return 'A — ACE COURIER';
  if (total >= 1400) return 'B — RELIABLE POST PILOT';
  if (total >= 800) return 'C — ROOKIE WITH PROMISE';
  return 'D — THE POST SURVIVED, BARELY';
}
