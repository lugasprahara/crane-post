// main.js — boots Crane Post: fits the canvas to the window, wires the input, and runs the
// loop. With ?shot=<scene>&seed=<n> it instead sets up one screenshot scene from shots.js and
// holds it, animating only the clock (twinkles and glows), so a screenshot is a true frame.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { drawGame } from './render.js';
import { setupShotScene } from './shots.js';
import { MODE_OVER, MODE_PLAY, MODE_TITLE, createWorld, startRun, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let viewScale = 1;
let viewLeft = 0;
let viewTop = 0;

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  viewScale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  viewLeft = (canvas.width - VIEW.width * viewScale) / 2;
  viewTop = (canvas.height - VIEW.height * viewScale) / 2;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

/** Map a client (mouse) height into view coordinates. */
function toViewY(clientY) {
  return (clientY - viewTop) / viewScale;
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 1) || 1;

let state;
let input = null;
if (shotName) {
  state = setupShotScene(shotName, shotSeed);
} else {
  state = createWorld((Date.now() % 2147483647) || 1);
  input = createInput(canvas, toViewY);
}

function announce() {
  if (!status) return;
  if (state.mode === MODE_TITLE) status.textContent = 'Crane Post. Click or press Space to fly.';
  else if (state.mode === MODE_OVER) status.textContent = `Game over. Final score ${state.score}, reached wave ${state.wave}. Click or press Space to fly again.`;
  else status.textContent = `Flying. Score ${state.score}, ${state.lives} lives, wave ${state.wave}.`;
}

let last = performance.now();
let announcedMode = state.mode;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (shotName) {
    state.time += dt; // hold the scene; only the ambient animation moves
  } else {
    if (input.consumeAction() && state.mode !== MODE_PLAY) startRun(state);
    stepWorld(state, dt, { direction: input.direction, pointerY: input.pointerY });
    if (state.mode !== announcedMode) {
      announcedMode = state.mode;
      announce();
    }
  }
  ctx.fillStyle = '#070a1d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(viewLeft, viewTop);
  ctx.scale(viewScale, viewScale);
  drawGame(ctx, state);
  ctx.restore();
  window.__cranePostReady = true;
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
