// shots.js — the screenshot scenes behind ?shot=title|flight|storm|gameover&seed=N. Each scene
// plays the real rules forward from a fresh world at a fixed step, steered by a pilot, so the
// frame is what a real game looks like and the same seed always gives the same frame.

import { CRANE, VIEW, scrollSpeed } from './config.js';
import { KIND_CLOUD, KIND_CROW, KIND_GOLD, KIND_STAMP, MODE_OVER, MODE_PLAY, createWorld, startRun, stepWorld } from './world.js';

const STEP = 1 / 60;
/** Heights the careful pilot considers when the sky gets crowded. */
const LANES = [64, 138, 212, 286, 360, 434, 492];

/** The stamp or gold nearest ahead of the crane, or null. */
function nearestPrize(state) {
  let best = null;
  let bestDx = Infinity;
  for (const item of state.items) {
    if (item.kind !== KIND_STAMP && item.kind !== KIND_GOLD) continue;
    const dx = item.x - CRANE.x;
    if (dx > -20 && dx < bestDx) { bestDx = dx; best = item; }
  }
  return best;
}

/**
 * The careful pilot: score each lane by how clear it stays of the hazards about to cross the
 * crane's line, fly the clearest, and only chase a stamp when the way is safe.
 */
function carefulControl(state) {
  const speed = scrollSpeed(state.wave);
  let danger = false;
  let bestY = state.crane.y;
  let bestScore = -Infinity;
  for (const y of LANES) {
    let score = -Math.abs(y - state.crane.y) * 0.15;
    for (const item of state.items) {
      if (item.kind !== KIND_CLOUD && item.kind !== KIND_CROW) continue;
      const vx = speed * (item.kind === KIND_CROW ? 1.25 : 1);
      const t = (item.x - CRANE.x) / vx;
      if (t < -0.1 || t > 1.5) continue;
      danger = true;
      const clearance = Math.abs(item.y - y) - item.r - CRANE.radius;
      score += Math.min(clearance, 130) * (1.5 - Math.max(0, t));
    }
    if (score > bestScore) { bestScore = score; bestY = y; }
  }
  if (!danger) {
    const prize = nearestPrize(state);
    if (prize) return { direction: 0, pointerY: prize.y };
  }
  return { direction: 0, pointerY: bestY };
}

/** The reckless pilot: eyes only for the mail, never a glance at the weather. It does not last. */
function recklessControl(state) {
  const prize = nearestPrize(state);
  return { direction: 0, pointerY: prize ? prize.y : VIEW.height / 2 };
}

/** Step a scene forward for a number of fixed steps under a pilot's control. */
function fly(state, seconds, control, stopWhenOver = false) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, STEP, control(state));
    if (stopWhenOver && state.mode === MODE_OVER) break;
  }
}

/** One careful-pilot run at a wave; retried on later seeds if the pilot is caught out, so a
 *  scene meant to show a run going well never lands on the game-over panel by accident. The
 *  retry is part of the scene, so the same seed still always gives the same frame. */
function carefulRun(seed, wave, seconds) {
  for (const offset of [0, 101, 202, 303]) {
    const state = createWorld(seed + offset);
    startRun(state);
    state.wave = wave;
    fly(state, seconds, carefulControl);
    if (state.mode === MODE_PLAY) return state;
  }
  const state = createWorld(seed);
  startRun(state);
  return state;
}

/**
 * Build the world a screenshot shows. Scenes: title (the title screen), flight (an early run
 * going well), storm (wave 3, the sky crowded), gameover (the reckless pilot's end).
 */
export function setupShotScene(name, seed) {
  const state = createWorld(seed);
  if (name === 'title') {
    fly(state, 2.5, () => ({ direction: 0, pointerY: null }));
    return state;
  }
  if (name === 'flight') return carefulRun(seed, 1, 17);
  if (name === 'storm') return carefulRun(seed, 3, 34); // the third night shift: faster wind, more crows
  // gameover: fly recklessly until the sky wins, then let the panel settle.
  startRun(state);
  fly(state, 240, recklessControl, true);
  if (state.mode === MODE_OVER) fly(state, 0.5, recklessControl);
  return state;
}
