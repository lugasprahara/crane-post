// config.js — every tuning number for Crane Post in one place: the view, the crane, the items
// the night sky throws at it, and how each wave turns the screws.

/** The logical play field; the page scales it to fit the window. */
export const VIEW = { width: 960, height: 540 };

/** The paper crane: fixed in x, free in y, drawn around a forgiving hit circle. */
export const CRANE = {
  x: 190,
  radius: 15,
  hitRadius: 12,
  accel: 2600, // px/s^2 toward the held direction or the pointer
  maxRise: 330, // px/s upward
  maxFall: 360, // px/s downward
  pointerPull: 10, // how hard the crane leans toward the mouse height
  startLives: 3,
  invulnSeconds: 2,
};

/** How long one wave lasts before the next, faster one begins. */
export const WAVE_SECONDS = 24;

/** Scroll speed of the world: a base pace plus a step per wave. */
export function scrollSpeed(wave) {
  return 148 + (wave - 1) * 24;
}

/** Seconds between spawns at a wave; hazards and stamps share the one clock, by mix below. */
export function spawnInterval(wave) {
  return Math.max(0.42, 0.95 - (wave - 1) * 0.07);
}

/** The spawn mix at a wave: shares of each kind, clouds and crows growing with the wave. */
export function spawnMix(wave) {
  const cloud = Math.min(0.34, 0.2 + (wave - 1) * 0.02);
  const crow = Math.min(0.22, 0.06 + (wave - 1) * 0.025);
  const gold = 0.06;
  return { cloud, crow, gold, stamp: 1 - cloud - crow - gold };
}

/** Item geometry and behaviour by kind. */
export const ITEM = {
  stamp: { radius: 14, score: 10 },
  gold: { radius: 16, score: 50 },
  cloud: { radiusMin: 24, radiusMax: 36 },
  crow: { radius: 16, bobAmp: 26, bobRate: 1.6 },
};

/** Grazing: passing this close to a hazard (edge to edge, px) without touching it pays out. */
export const GRAZE_BAND = 30;
/** Each graze raises the chain; the multiplier is 1 + chain/2, capped. */
export const MAX_MULTIPLIER = 8;
/** Score popups and banners live this long. */
export const POPUP_SECONDS = 1.1;
