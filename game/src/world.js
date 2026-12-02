// world.js — the simulation of Crane Post: one state object, stepped at a fixed pace. The crane
// rides a night wind from left to right; star-stamps are its mail, storm clouds and night crows
// are what it must not touch, and skimming a hazard without touching it ("grazing") builds the
// chain that multiplies every stamp. Rendering lives in render.js; this file never draws.

import { CRANE, GRAZE_BAND, ITEM, MAX_MULTIPLIER, POPUP_SECONDS, VIEW, WAVE_SECONDS, scrollSpeed, spawnInterval, spawnMix } from './config.js';
import { chance, createRng, range } from './rng.js';

export const KIND_STAMP = 'stamp';
export const KIND_GOLD = 'gold';
export const KIND_CLOUD = 'cloud';
export const KIND_CROW = 'crow';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_OVER = 'over';

/** The multiplier a chain is worth right now: 1 + one per two grazes, capped. */
export function multiplierFor(chain) {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(chain / 2));
}

/** A fresh world on its title screen. The seed drives spawns and the starfield alike. */
export function createWorld(seed) {
  return {
    seed,
    rng: createRng(seed),
    mode: MODE_TITLE,
    time: 0,
    scrollX: 0,
    wave: 1,
    waveTime: 0,
    score: 0,
    lives: CRANE.startLives,
    chain: 0,
    bestChain: 0,
    stamps: 0,
    grazes: 0,
    nextLifeAt: 2000, // score of the next extra life; each one after costs 2,000 more
    spawnIn: 0.6,
    banner: null, // { text, sub, life } — the wave announcement across the middle
    crane: { y: VIEW.height / 2, vy: 0, flap: 0, invuln: 0, tilt: 0 },
    items: [], // { kind, x, y, r, baseY, phase, grazed }
    popups: [], // { x, y, text, life, tone }
    gust: { at: 14, until: 0, dir: 0 }, // the next wind gust: when it starts, ends, which way
  };
}

/** Begin a run: clear the sky, reset the post bag, back to wave 1 with full lives. */
export function startRun(state) {
  state.mode = MODE_PLAY;
  state.wave = 1;
  state.waveTime = 0;
  state.score = 0;
  state.lives = CRANE.startLives;
  state.chain = 0;
  state.bestChain = 0;
  state.stamps = 0;
  state.grazes = 0;
  state.nextLifeAt = 2000;
  state.spawnIn = 0.5;
  state.items.length = 0;
  state.popups.length = 0;
  state.crane.y = VIEW.height / 2;
  state.crane.vy = 0;
  state.crane.invuln = 0;
  state.gust = { at: state.time + 14, until: 0, dir: 0 };
  showBanner(state, 'WAVE 1', 'the night mail must get through');
}

/** Put a banner across the middle of the sky for a couple of seconds. */
export function showBanner(state, text, sub) {
  state.banner = { text, sub, life: 2.2 };
}

/** Add a floating score note where something happened; each live note lifts the next one a
 *  line higher, so a busy second never stacks its notes into an unreadable pile. */
function addPopup(state, x, y, text, tone) {
  state.popups.push({ x, y: y - state.popups.length * 17, text, life: POPUP_SECONDS, tone });
}

/** Spawn one item just past the right edge, its kind drawn from the wave's mix. */
function spawnItem(state) {
  const mix = spawnMix(state.wave);
  const roll = state.rng();
  const y = range(state.rng, 56, VIEW.height - 56);
  if (roll < mix.cloud) {
    const r = range(state.rng, ITEM.cloud.radiusMin, ITEM.cloud.radiusMax);
    state.items.push({ kind: KIND_CLOUD, x: VIEW.width + r + 10, y, r, baseY: y, phase: range(state.rng, 0, 6.28), grazed: false });
  } else if (roll < mix.cloud + mix.crow) {
    state.items.push({ kind: KIND_CROW, x: VIEW.width + 30, y, r: ITEM.crow.radius, baseY: y, phase: range(state.rng, 0, 6.28), grazed: false });
  } else if (roll < mix.cloud + mix.crow + mix.gold) {
    state.items.push({ kind: KIND_GOLD, x: VIEW.width + 30, y, r: ITEM.gold.radius, baseY: y, phase: range(state.rng, 0, 6.28), grazed: false });
  } else {
    // Stamps like to travel in short strings, three along a gentle arc.
    const n = 3;
    for (let i = 0; i < n; i += 1) {
      state.items.push({
        kind: KIND_STAMP,
        x: VIEW.width + 30 + i * 44,
        y: Math.min(VIEW.height - 40, Math.max(40, y + Math.sin(i * 0.9) * 22)),
        r: ITEM.stamp.radius,
        baseY: y,
        phase: range(state.rng, 0, 6.28),
        grazed: false,
      });
    }
  }
}

/** Move the crane toward the control: a held direction accelerates it; a pointer height pulls it. */
function steerCrane(state, dt, control) {
  const crane = state.crane;
  if (control.pointerY !== null && control.pointerY !== undefined) {
    const want = (control.pointerY - crane.y) * CRANE.pointerPull;
    crane.vy += Math.max(-CRANE.accel * dt, Math.min(CRANE.accel * dt, want - crane.vy));
  } else {
    crane.vy += control.direction * CRANE.accel * dt;
    if (control.direction === 0) crane.vy *= Math.max(0, 1 - 6 * dt); // the wind settles it
  }
  crane.vy = Math.max(-CRANE.maxRise, Math.min(CRANE.maxFall, crane.vy));
  crane.y += crane.vy * dt;
  const top = 34;
  const bottom = VIEW.height - 30;
  if (crane.y < top) { crane.y = top; crane.vy = Math.max(0, crane.vy); }
  if (crane.y > bottom) { crane.y = bottom; crane.vy = Math.min(0, crane.vy); }
  crane.tilt = crane.vy / CRANE.maxFall; // -1 hard climb .. 1 hard dive, for the drawing
  crane.flap += dt * (6 + Math.abs(crane.vy) / 40);
}

/** What a collected stamp is worth under the current chain. */
function collect(state, item) {
  const base = item.kind === KIND_GOLD ? ITEM.gold.score : ITEM.stamp.score;
  const points = base * multiplierFor(state.chain);
  state.score += points;
  state.stamps += 1;
  addPopup(state, item.x, item.y - 18, `+${points}`, item.kind === KIND_GOLD ? 'gold' : 'stamp');
  // Every 2,000 points the post office issues one more paper heart, up to five lives.
  while (state.score >= state.nextLifeAt) {
    state.nextLifeAt += 2000;
    if (state.lives < 5) {
      state.lives += 1;
      addPopup(state, CRANE.x + 26, state.crane.y - 52, 'EXTRA LIFE', 'gold');
    }
  }
}

/** A graze: close enough to feel the hazard's wind, far enough to keep flying. */
function graze(state, item) {
  item.grazed = true;
  state.chain += 1;
  state.grazes += 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  addPopup(state, CRANE.x + 30, state.crane.y - 30, `GRAZE ×${multiplierFor(state.chain)}`, 'graze');
}

/** A hit: a life gone, the chain broken, a short mercy of invulnerability. */
function hit(state, item) {
  state.lives -= 1;
  state.chain = 0;
  state.crane.invuln = CRANE.invulnSeconds;
  addPopup(state, CRANE.x + 10, state.crane.y - 34, 'TORN!', 'hit');
  item.x = -9999; // the hazard that hit is spent
  if (state.lives <= 0) {
    state.mode = MODE_OVER;
  }
}

/**
 * Advance the world by dt seconds. control is { direction: -1|0|1, pointerY: number|null }.
 * On the title screen the sky drifts and the crane bobs, waiting; in play everything moves.
 */
export function stepWorld(state, dt, control) {
  state.time += dt;
  const speed = scrollSpeed(state.wave);
  state.scrollX += speed * dt * (state.mode === MODE_TITLE ? 0.35 : 1);
  if (state.banner) {
    state.banner.life -= dt;
    if (state.banner.life <= 0) state.banner = null;
  }
  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const popup = state.popups[i];
    popup.life -= dt;
    popup.y -= 26 * dt;
    if (popup.life <= 0) state.popups.splice(i, 1);
  }

  if (state.mode === MODE_TITLE) {
    // A gentle bob and the odd stamp drifting by, so the title sky feels alive.
    state.crane.y = VIEW.height / 2 + Math.sin(state.time * 1.3) * 16;
    state.crane.flap += dt * 5;
    state.crane.tilt = Math.cos(state.time * 1.3) * 0.12;
    driftItems(state, dt, speed * 0.35);
    return;
  }
  if (state.mode !== MODE_PLAY) return;

  steerCrane(state, dt, control);
  if (state.crane.invuln > 0) state.crane.invuln -= dt;

  // Wind gusts: from wave 2 the night pushes the crane up or down for a few seconds.
  if (state.wave >= 2) {
    if (state.gust.dir === 0 && state.time >= state.gust.at) {
      state.gust.dir = chance(state.rng, 0.5) ? 1 : -1;
      state.gust.until = state.time + range(state.rng, 2.2, 3.4);
      addPopup(state, VIEW.width / 2, 84, state.gust.dir > 0 ? '▼ GUST ▼' : '▲ GUST ▲', 'gust');
    }
    if (state.gust.dir !== 0) {
      state.crane.y += state.gust.dir * 88 * dt;
      if (state.time >= state.gust.until) {
        state.gust.dir = 0;
        state.gust.at = state.time + range(state.rng, 9, 15);
      }
    }
  }

  // Spawning and the wave clock.
  state.spawnIn -= dt;
  if (state.spawnIn <= 0) {
    spawnItem(state);
    state.spawnIn = spawnInterval(state.wave) * range(state.rng, 0.75, 1.25);
  }
  state.waveTime += dt;
  if (state.waveTime >= WAVE_SECONDS) {
    state.waveTime = 0;
    state.wave += 1;
    showBanner(state, `WAVE ${state.wave}`, state.wave % 2 === 0 ? 'the wind picks up' : 'more crows on the night shift');
  }

  driftItems(state, dt, speed);
  resolveContacts(state);
}

/** Move every item left with the wind (crows also bob), and drop what has left the sky. */
function driftItems(state, dt, speed) {
  for (let i = state.items.length - 1; i >= 0; i -= 1) {
    const item = state.items[i];
    item.x -= speed * dt * (item.kind === KIND_CROW ? 1.25 : 1);
    if (item.kind === KIND_CROW) {
      item.y = item.baseY + Math.sin(state.time * ITEM.crow.bobRate + item.phase) * ITEM.crow.bobAmp;
    }
    if (item.x < -70) state.items.splice(i, 1);
  }
}

/** Stamps are collected, hazards are grazed or hit — all by circle distance to the crane. */
function resolveContacts(state) {
  const crane = state.crane;
  for (let i = state.items.length - 1; i >= 0; i -= 1) {
    const item = state.items[i];
    const dx = item.x - CRANE.x;
    const dy = item.y - crane.y;
    const dist = Math.hypot(dx, dy);
    if (item.kind === KIND_STAMP || item.kind === KIND_GOLD) {
      if (dist < item.r + CRANE.radius + 4) {
        collect(state, item);
        state.items.splice(i, 1);
      }
      continue;
    }
    const touch = item.r + CRANE.hitRadius;
    if (dist < touch) {
      if (crane.invuln <= 0) hit(state, item);
    } else if (!item.grazed && dist < touch + GRAZE_BAND && Math.abs(dx) < item.r + 30) {
      graze(state, item);
    }
  }
}
