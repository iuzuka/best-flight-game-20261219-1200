// Sayap Fajar — dawn mountain mail flight. One sortie, three legs: thread
// the golden rings, drop parcels to the villages, land on runway 09.
// Chase view over a recognisable valley, lit instruments, HUD altitude,
// speed and heading; keyboard and mouse; no network, no assets.
import { VIEW, PALETTE, KEYS_HELP, SORTIE } from './config.js';
import { pickSeed } from './random.js';
import { buildWorld } from './world.js';
import { newPlane, stepFlight } from './flight.js';
import { newSortie, stepMissions, dropParcel, checkTouchdown } from './missions.js';
import { drawSky } from './sky.js';
import { drawTerrain, roundRect } from './terrain.js';
import { drawAircraft } from './aircraft.js';
import { drawHud, drawPanel } from './instruments.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot, shotName } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const seed = pickSeed(window.location.search);
const audio = createAudio();

let state;
function reset() {
  const world = buildWorld(seed);
  state = {
    world, plane: newPlane(), sortie: newSortie(world),
    screen: 'title', time: 0, wind: 0, paused: false, muted: false,
  };
  return state;
}
reset();

const staged = shotName(window.location.search);
const isShot = staged ? stageShot(staged, state) : false;

const input = createInput(canvas, {
  onDrop() {
    if (state.screen !== 'play' || state.paused) return;
    const events = [];
    if (dropParcel(state.world, state.plane, state.sortie, state.time, events)) {
      events.forEach((e) => audio.play(e));
    }
  },
  onConfirm() {
    audio.unlock();
    if (state.screen === 'title') { reset(); startSortie(); }
    else if (state.screen === 'done') { reset(); startSortie(); }
  },
  onPause() { if (state.screen === 'play') state.paused = !state.paused; },
  onRestart() { reset(); startSortie(); },
  onMute() { state.muted = audio.toggleMute(); },
});

function startSortie() {
  state.screen = 'play';
  state.sortie.startedAt = state.time;
  state.sortie.banner = 'LEG 1 — GOLDEN RINGS · thread 6 rings over the valley';
  state.sortie.bannerUntil = state.time + 4;
  status.textContent = 'Sortie started: thread six golden rings.';
}

function step(dt) {
  state.time += dt;
  if (state.screen === 'title') {
    state.plane.dist += dt * 620;
    state.plane.bank = Math.sin(state.time * 0.24) * 0.2;
    state.plane.propAngle += dt * 42;
    if (state.plane.dist > 5200) state.plane.dist = 300;
    return;
  }
  if (state.screen !== 'play' || state.paused || isShot) return;
  const events = [];
  state.wind = stepFlight(state.plane, input, dt, state.time, seed);
  stepMissions(state.world, state.plane, state.sortie, state.time, events);
  const touchdown = checkTouchdown(state.world, state.plane, state.sortie, state.time, events);
  events.forEach((e) => audio.play(e));
  audio.setEngine(state.plane.throttle, true);
  if (touchdown === 'landed' || touchdown === 'crashed' || state.plane.hull <= 0) {
    state.screen = 'done';
    if (state.plane.hull <= 0 && !state.sortie.outcome) {
      state.sortie.outcome = 'The old mail plane needs the workshop — pilot unhurt';
      state.sortie.grade = 'D — THE POST SURVIVED, BARELY';
    }
    status.textContent = `${state.sortie.outcome}. Score ${state.sortie.score}.`;
  }
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawSky(ctx, state.world, state.plane, state.time);
  drawTerrain(ctx, state.world, state.plane, state.sortie, state.time);
  drawAircraft(ctx, state.plane, state.time);
  if (state.screen !== 'title') {
    drawHud(ctx, state.plane, state.sortie, state.wind, state.time);
    drawPanel(ctx, state.plane, state.sortie, state.time);
  }
  if (state.screen === 'title') drawTitle(ctx);
  if (state.screen === 'done') drawDone(ctx);
  if (state.paused) drawPaused(ctx);
}

function drawTitle(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,22,38,0.58)';
  roundRect(ctx, 320, 64, 640, 452, 26); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.75)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText('POS UDARA PEGUNUNGAN · EST. DAWN', VIEW.cx, 112);
  ctx.fillStyle = '#fff6e3';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText('SAYAP FAJAR', VIEW.cx, 186);
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText('Fly the dawn mail over Sungai Fajar valley:', VIEW.cx, 226);
  ctx.fillText('rings, village parcels, one mountain runway.', VIEW.cx, 254);
  ctx.textAlign = 'left';
  SORTIE.forEach((leg, i) => {
    const y = 300 + i * 40;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(392, y - 7, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17203a';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), 392, y - 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(leg.name.replace(/^LEG \d — /, ''), 420, y);
    ctx.fillStyle = '#bcd2ea';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(leg.goal, 420, y + 21);
  });
  ctx.textAlign = 'center';
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.planeRed;
  roundRect(ctx, VIEW.cx - 190, 446, 380, 48, 24); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff6e3';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('ENTER / CLICK — TAKE OFF', VIEW.cx, 477);
  ctx.fillStyle = 'rgba(16,22,38,0.78)';
  roundRect(ctx, 212, 532, 856, 62, 16); ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '700 14.5px system-ui, sans-serif';
  const help = KEYS_HELP.map(([k, v]) => v ? `${k} ${v}` : k);
  ctx.fillText(help.slice(0, 3).join('  ·  '), VIEW.cx, 558);
  ctx.fillText(help.slice(3).join('  ·  '), VIEW.cx, 582);
  drawPanel(ctx, state.plane, state.sortie, state.time);
  ctx.restore();
}

function drawDone(ctx) {
  const { sortie, plane } = state;
  ctx.save();
  ctx.fillStyle = 'rgba(16,22,38,0.72)';
  roundRect(ctx, 330, 96, 620, 430, 26); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.8)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('SORTIE COMPLETE', VIEW.cx, 146);
  ctx.fillStyle = '#fff6e3';
  ctx.font = '900 40px system-ui, sans-serif';
  wrapText(ctx, sortie.outcome, VIEW.cx, 196, 540, 46);
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`SCORE ${sortie.score}`, VIEW.cx, 316);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText(`Rings ${sortie.ringsHit}/6 · Parcels ${sortie.parcelsHit}/4 · Fuel ${Math.round(plane.fuel)}% · Hull ${Math.round(plane.hull)}%`, VIEW.cx, 352);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText(sortie.grade, VIEW.cx, 400);
  ctx.fillStyle = PALETTE.planeRed;
  roundRect(ctx, VIEW.cx - 170, 438, 340, 46, 23); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('R — FLY AGAIN AT DAWN', VIEW.cx, 468);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy); line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,22,38,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff6e3';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.cx, 350);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('P — resume the dawn patrol', VIEW.cx, 390);
  ctx.restore();
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW.w * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW.h * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  draw();
  frames += 1;
  if (isShot && frames > 12) window.__shotReady = true;
  window.__gameState = {
    screen: state.screen, score: state.sortie.score, leg: state.sortie.leg,
    alt: Math.round(state.plane.alt), speed: Math.round(state.plane.speed),
    heading: Math.round(state.plane.heading), dist: Math.round(state.plane.dist),
    rings: state.sortie.ringsHit, parcels: state.sortie.parcelsHit,
  };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
