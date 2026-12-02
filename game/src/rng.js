// rng.js — a tiny seeded random generator (mulberry32). The whole game draws from one of these
// so a run, and every screenshot scene, is reproducible from its seed alone.

/** Create a generator from a 32-bit seed. Returns a function giving floats in [0, 1). */
export function createRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Float in [min, max) from a generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Integer in [min, max] (both ends included) from a generator. */
export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** True with probability p. */
export function chance(rng, p) {
  return rng() < p;
}
