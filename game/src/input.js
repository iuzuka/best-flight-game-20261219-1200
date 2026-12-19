// Keyboard and mouse: arrows/WASD bank and pitch, Shift/Ctrl throttle,
// Space drops a parcel, the mouse steers gently toward the pointer.
import { VIEW, clamp } from './config.js';

export function createInput(canvas, hooks) {
  const input = {
    turn: 0, pitch: 0, mouseTurn: 0, mousePitch: 0,
    throttleUp: false, throttleDown: false, keys: new Set(),
  };
  const refresh = () => {
    const k = input.keys;
    input.turn = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
    input.pitch = (k.has('arrowup') || k.has('w') ? 1 : 0) - (k.has('arrowdown') || k.has('s') ? 1 : 0);
    input.throttleUp = k.has('shift');
    input.throttleDown = k.has('control');
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    input.keys.add(key);
    refresh();
    if (key === ' ') hooks.onDrop();
    if (key === 'enter') hooks.onConfirm();
    if (key === 'p') hooks.onPause();
    if (key === 'r') hooks.onRestart();
    if (key === 'm') hooks.onMute();
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
    refresh();
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW.w;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW.h;
    input.mouseTurn = clamp((x - VIEW.cx) / 430, -1, 1) * 0.72;
    input.mousePitch = clamp((380 - y) / 330, -1, 1) * 0.62;
  });
  canvas.addEventListener('pointerdown', () => hooks.onConfirm());
  canvas.addEventListener('pointerleave', () => { input.mouseTurn = 0; input.mousePitch = 0; });
  return input;
}
