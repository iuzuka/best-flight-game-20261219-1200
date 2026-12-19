// Flight model: throttle, bank, pitch, stall, fuel and hull. Deliberately
// forgiving — a mail plane at dawn, not a fighter — but speed and sink rate
// still decide whether the landing is a landing or a repair bill.
import { ENVELOPE, clamp, wrapHeading } from './config.js';
import { windAt } from './world.js';

export function newPlane() {
  return {
    alt: ENVELOPE.startAlt, speed: ENVELOPE.startSpeed, heading: 88,
    bank: 0, pitch: 0, throttle: 0.62, x: 0, dist: 0,
    fuel: ENVELOPE.fuelStart, hull: 100, vspeed: 0,
    stalled: false, warning: '', propAngle: 0, shake: 0,
  };
}

export function stepFlight(plane, input, dt, time, seed) {
  const turnInput = input.turn + input.mouseTurn;
  const pitchInput = input.pitch + input.mousePitch;
  plane.bank += (clamp(turnInput, -1, 1) * 0.85 - plane.bank) * Math.min(1, dt * 3.2);
  plane.pitch += (clamp(pitchInput, -1, 1) * 0.6 - plane.pitch) * Math.min(1, dt * 2.6);
  if (input.throttleUp) plane.throttle = clamp(plane.throttle + dt * 0.45, 0, 1);
  if (input.throttleDown) plane.throttle = clamp(plane.throttle - dt * 0.45, 0, 1);

  const targetSpeed = 48 + plane.throttle * 122 - plane.pitch * 34;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 0.55);
  plane.speed = clamp(plane.speed, ENVELOPE.minSpeed, ENVELOPE.maxSpeed);
  plane.stalled = plane.speed < ENVELOPE.stallSpeed;

  const lift = plane.stalled ? -900 : plane.pitch * 1500 * (plane.speed / 110);
  plane.vspeed += (lift - plane.vspeed) * Math.min(1, dt * 1.8);
  plane.alt = clamp(plane.alt + plane.vspeed * dt * 0.45, 0, ENVELOPE.maxAlt);

  const wind = windAt(time, seed);
  plane.heading = wrapHeading(plane.heading + plane.bank * dt * 14);
  plane.x = clamp(plane.x + (plane.bank * 0.34 + wind * 0.0016) * dt * (plane.speed / 100),
    -ENVELOPE.valleyHalfWidth, ENVELOPE.valleyHalfWidth);
  plane.dist += plane.speed * dt * 4.6;
  plane.fuel = clamp(plane.fuel - dt * (0.16 + plane.throttle * 0.34), 0, 100);
  if (plane.fuel <= 0) { plane.throttle = 0; }
  plane.propAngle += dt * (14 + plane.throttle * 46);
  plane.shake = plane.stalled ? 1 : Math.max(0, plane.shake - dt * 2);

  plane.warning = '';
  if (plane.stalled) plane.warning = 'STALL — nose down, add throttle';
  else if (plane.fuel < 18) plane.warning = 'LOW FUEL — finish the sortie';
  else if (plane.alt < ENVELOPE.groundAlt + 260 && plane.vspeed < -260) plane.warning = 'TERRAIN — pull up';
  else if (Math.abs(wind) > 10) plane.warning = wind > 0 ? 'CROSSWIND from the left' : 'CROSSWIND from the right';
  return wind;
}

export function groundClearance(plane) {
  return plane.alt - ENVELOPE.groundAlt;
}
export function landingVerdict(plane, runway) {
  const centred = Math.abs(plane.x - runway.x) < 0.14;
  const slowEnough = plane.speed < 95;
  const gentle = plane.vspeed > -420;
  if (centred && slowEnough && gentle) {
    return plane.speed < 78 && plane.vspeed > -220 ? 'smooth' : 'firm';
  }
  return 'rough';
}
