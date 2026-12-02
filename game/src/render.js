// render.js — everything Crane Post looks like: a deep-blue night sky with a moon and three
// layers of drifting stars, ridge silhouettes, and hand-drawn vector sprites — an origami crane
// of folded paper, glowing star-stamps, bruise-dark storm clouds and flapping night crows.
// The HUD keeps the arcade contract: score across the top, lives in the top-left corner,
// the wave in the top-right, and a game-over panel that shows the final score.

import { CRANE, VIEW } from './config.js';
import { createRng, range } from './rng.js';
import { KIND_CLOUD, KIND_CROW, KIND_GOLD, KIND_STAMP, MODE_OVER, MODE_PLAY, MODE_TITLE, multiplierFor } from './world.js';

const PAPER = '#f6f1de';
const PAPER_SHADE = '#ddd3ae';
const PAPER_LINE = '#b8ab7e';
const INK = '#0d1230';
const GOLD = '#ffd34d';
const STAMP_BLUE = '#7fd4ff';

/** Stars are fixed once, in three depth layers, from their own seed — the sky never changes. */
const STAR_LAYERS = [0.12, 0.3, 0.6].map((parallax, layer) => {
  const rng = createRng(7000 + layer * 131);
  const stars = [];
  for (let i = 0; i < 70; i += 1) {
    stars.push({ x: range(rng, 0, VIEW.width), y: range(rng, 0, VIEW.height * 0.82), r: range(rng, 0.7, 1.9), tw: range(rng, 0, 6.28) });
  }
  return { parallax, stars };
});

/** The whole sky behind everything: gradient, moon, stars, ridges, a low mist. */
function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0a0f2e');
  grad.addColorStop(0.55, '#18224e');
  grad.addColorStop(1, '#2c2a55');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // The moon, high right, with a soft halo.
  const moonX = VIEW.width - 150;
  const moonY = 92;
  const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 90);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.35)');
  halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 90, moonY - 90, 180, 180);
  ctx.fillStyle = '#fdf3c4';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 30, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 198, 140, 0.5)';
  ctx.beginPath();
  ctx.arc(moonX - 10, moonY - 6, 6, 0, 6.29);
  ctx.arc(moonX + 9, moonY + 11, 4.5, 0, 6.29);
  ctx.fill();

  // Stars drift against the scroll, each layer at its own depth, twinkling gently.
  for (const layer of STAR_LAYERS) {
    for (const star of layer.stars) {
      const x = (((star.x - state.scrollX * layer.parallax) % VIEW.width) + VIEW.width) % VIEW.width;
      const alpha = 0.45 + 0.4 * Math.sin(state.time * 1.7 + star.tw);
      ctx.fillStyle = `rgba(230, 238, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, star.y, star.r, 0, 6.29);
      ctx.fill();
    }
  }

  drawRidge(ctx, state.scrollX * 0.25, VIEW.height - 96, 46, '#141b3d');
  drawRidge(ctx, state.scrollX * 0.5, VIEW.height - 52, 30, '#0d1330');

  // Low mist along the bottom.
  const mist = ctx.createLinearGradient(0, VIEW.height - 60, 0, VIEW.height);
  mist.addColorStop(0, 'rgba(160, 180, 255, 0)');
  mist.addColorStop(1, 'rgba(160, 180, 255, 0.13)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, VIEW.height - 60, VIEW.width, 60);
}

/** A jagged mountain ridge, its teeth placed by a hash so they repeat seamlessly every 240 px. */
function drawRidge(ctx, offset, baseY, amp, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  const period = 240;
  const start = -((offset % period) + period) % period;
  for (let x = start - period; x < VIEW.width + period; x += 30) {
    const tooth = Math.abs(Math.sin((x + offset) * 0.021)) * amp + Math.sin((x + offset) * 0.11) * 5;
    ctx.lineTo(x + 15, baseY - tooth);
    ctx.lineTo(x + 30, baseY);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

/** The origami crane: folded-paper polygons, wings beating with its flap phase, tilted by its climb. */
function drawCrane(ctx, state) {
  const crane = state.crane;
  const blink = crane.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(CRANE.x, crane.y);
  ctx.rotate(crane.tilt * 0.38);
  if (blink) ctx.globalAlpha = 0.35;

  const wing = Math.sin(crane.flap) * 13;
  // Far wing (shaded, behind the body).
  ctx.fillStyle = PAPER_SHADE;
  ctx.beginPath();
  ctx.moveTo(-2, -2);
  ctx.lineTo(-20, -16 - wing * 0.7);
  ctx.lineTo(6, -6);
  ctx.closePath();
  ctx.fill();
  // Tail fan.
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-30, -8);
  ctx.lineTo(-27, 3);
  ctx.lineTo(-30, 10);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.moveTo(-16, 3);
  ctx.lineTo(10, -4);
  ctx.lineTo(20, 1);
  ctx.lineTo(8, 7);
  ctx.lineTo(-10, 7);
  ctx.closePath();
  ctx.fill();
  // Neck and head, reaching forward and down like a crane in flight.
  ctx.beginPath();
  ctx.moveTo(12, -3);
  ctx.lineTo(27, -11);
  ctx.lineTo(31, -8);
  ctx.lineTo(20, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8843c'; // the beak
  ctx.beginPath();
  ctx.moveTo(30, -9);
  ctx.lineTo(39, -6.5);
  ctx.lineTo(30, -5);
  ctx.closePath();
  ctx.fill();
  // Near wing (bright, in front), its tip rising and falling with the flap.
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(-13, -24 - wing);
  ctx.lineTo(12, -7);
  ctx.closePath();
  ctx.fill();
  // Fold lines, so it reads as folded paper.
  ctx.strokeStyle = PAPER_LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(12, -7);
  ctx.moveTo(-16, 3);
  ctx.lineTo(8, 7);
  ctx.stroke();
  ctx.restore();
}

/** A star-stamp: a perforated parchment square with a glowing star — the mail to collect. */
function drawStamp(ctx, item, time) {
  const pulse = 1 + Math.sin(time * 4 + item.phase) * 0.07;
  const gold = item.kind === KIND_GOLD;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.scale(pulse, pulse);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, item.r * 2.1);
  glow.addColorStop(0, gold ? 'rgba(255, 211, 77, 0.5)' : 'rgba(127, 212, 255, 0.45)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-item.r * 2.1, -item.r * 2.1, item.r * 4.2, item.r * 4.2);
  ctx.fillStyle = gold ? '#ffedb0' : '#eaf7ff';
  const s = item.r;
  ctx.beginPath();
  ctx.roundRect(-s, -s, s * 2, s * 2, 4);
  ctx.fill();
  ctx.strokeStyle = gold ? '#c9930a' : '#5aa7cf';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3]);
  ctx.stroke();
  ctx.setLineDash([]);
  drawStar(ctx, 0, 0, s * 0.62, gold ? '#f5a623' : '#2f9be8');
  ctx.restore();
}

/** A five-point star path filled at (x, y). */
function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** A storm cloud: overlapping bruise-dark puffs with a pale underlit rim — clearly a hazard. */
function drawCloud(ctx, item, time) {
  const drift = Math.sin(time * 0.9 + item.phase) * 3;
  ctx.save();
  ctx.translate(item.x, item.y + drift);
  ctx.fillStyle = '#39406b';
  const puffs = [
    [-0.55, 0.1, 0.62], [-0.2, -0.22, 0.78], [0.22, -0.12, 0.85], [0.55, 0.12, 0.6], [0, 0.22, 0.8],
  ];
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px * item.r * 1.5, py * item.r, pr * item.r, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(150, 140, 220, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, item.r * 0.52, item.r * 1.05, item.r * 0.22, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();
}

/** A night crow: a black silhouette with beating wings and one amber eye. */
function drawCrow(ctx, item, time) {
  const flap = Math.sin(time * 9 + item.phase) * 8;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.fillStyle = '#11131f';
  ctx.beginPath(); // rear wing
  ctx.moveTo(0, 0);
  ctx.lineTo(-14, -10 - flap * 0.6);
  ctx.lineTo(4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); // body
  ctx.ellipse(0, 0, 17, 8, -0.1, 0, 6.29);
  ctx.fill();
  ctx.beginPath(); // head
  ctx.arc(-15, -4, 6.5, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#2a2d3d'; // beak
  ctx.beginPath();
  ctx.moveTo(-20, -5);
  ctx.lineTo(-28, -2.5);
  ctx.lineTo(-20, -1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#11131f'; // front wing
  ctx.beginPath();
  ctx.moveTo(2, 1);
  ctx.lineTo(-8, -16 - flap);
  ctx.lineTo(12, -5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb02e'; // the eye
  ctx.beginPath();
  ctx.arc(-16.5, -5.5, 1.6, 0, 6.29);
  ctx.fill();
  ctx.restore();
}

/** Every item in the sky, by kind. A hazard the crane is closing on gets a faint mint ring at
 *  graze distance, so the risk is readable before it is taken: inside the ring pays, inside
 *  the sprite hurts. */
function drawItems(ctx, state) {
  for (const item of state.items) {
    if (item.kind === KIND_CLOUD || item.kind === KIND_CROW) {
      const dist = Math.hypot(item.x - CRANE.x, item.y - state.crane.y);
      const grazeEdge = item.r + CRANE.hitRadius + 30;
      if (!item.grazed && dist < grazeEdge + 46 && state.mode === 'play') {
        ctx.save();
        ctx.strokeStyle = `rgba(127, 255, 196, ${0.25 + 0.15 * Math.sin(state.time * 6)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.arc(item.x, item.y, grazeEdge, 0, 6.29);
        ctx.stroke();
        ctx.restore();
      }
      if (item.kind === KIND_CLOUD) drawCloud(ctx, item, state.time);
      else drawCrow(ctx, item, state.time);
    } else {
      drawStamp(ctx, item, state.time);
    }
  }
}

/** A small paper heart for each life, top-left corner — the arcade lives counter. */
function drawLives(ctx, state) {
  for (let i = 0; i < state.lives; i += 1) {
    const x = 30 + i * 34;
    const y = 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ff6b8a';
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-14, -2, -9, -13, 0, -6);
    ctx.bezierCurveTo(9, -13, 14, -2, 0, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(230, 238, 255, 0.75)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 16, 56);
}

/** The HUD: score across the top centre, wave top-right, chain meter under the score. */
function drawHud(ctx, state) {
  drawLives(ctx, state);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 38);
  ctx.fillStyle = 'rgba(230, 238, 255, 0.75)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width / 2, 54);

  const mult = multiplierFor(state.chain);
  if (mult > 1) {
    ctx.fillStyle = GOLD;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(`×${mult} CHAIN ${state.chain}`, VIEW.width / 2, 76);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width - 18, 36);
  ctx.fillStyle = 'rgba(230, 238, 255, 0.75)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(state.gust && state.gust.dir !== 0 ? 'GUST BLOWING' : 'NIGHT SHIFT', VIEW.width - 18, 54);
}

/** Floating score notes, rising and fading. */
function drawPopups(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = '800 16px system-ui, sans-serif';
  for (const popup of state.popups) {
    const alpha = Math.max(0, Math.min(1, popup.life));
    ctx.fillStyle =
      popup.tone === 'gold' ? `rgba(255, 211, 77, ${alpha})`
      : popup.tone === 'graze' ? `rgba(127, 255, 196, ${alpha})`
      : popup.tone === 'hit' ? `rgba(255, 107, 138, ${alpha})`
      : popup.tone === 'gust' ? `rgba(190, 200, 255, ${alpha})`
      : `rgba(190, 235, 255, ${alpha})`;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
}

/** The wave banner across the middle of the sky. */
function drawBanner(ctx, state) {
  if (!state.banner) return;
  const { text, sub, life } = state.banner;
  const alpha = Math.max(0, Math.min(1, life / 0.6));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 60);
  ctx.fillStyle = 'rgba(230, 238, 255, 0.85)';
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText(sub, VIEW.width / 2, VIEW.height / 2 - 32);
  ctx.restore();
}

/** The title screen: the game's name big, how to play, and the call to start. */
function drawTitle(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('CRANE POST', VIEW.width / 2, 150);
  ctx.fillStyle = 'rgba(230, 238, 255, 0.92)';
  ctx.font = '500 19px system-ui, sans-serif';
  ctx.fillText('a starlit delivery run', VIEW.width / 2, 182);
  ctx.font = '400 16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(230, 238, 255, 0.8)';
  ctx.fillText('Collect the star-stamps. Graze the storm clouds to raise your ×multiplier.', VIEW.width / 2, 356);
  ctx.fillText('One touch of cloud or crow tears a life away.', VIEW.width / 2, 380);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 17px system-ui, sans-serif';
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) ctx.fillText('CLICK or press SPACE to fly  ·  ↑ ↓ / W S / mouse to steer', VIEW.width / 2, 424);
}

/** The game-over panel: final score up front, the run's story under it, instant restart. */
function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.fillStyle = 'rgba(16, 22, 52, 0.95)';
  ctx.strokeStyle = 'rgba(255, 211, 77, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-230, -138, 460, 276, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b8a';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 0, -82);
  ctx.fillStyle = 'rgba(230, 238, 255, 0.8)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', 0, -48);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(String(state.score), 0, 8);
  ctx.fillStyle = 'rgba(230, 238, 255, 0.9)';
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText(`reached wave ${state.wave} · ${state.stamps} stamps delivered · best chain ×${multiplierFor(state.bestChain)}`, 0, 48);
  ctx.fillStyle = GOLD;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('CLICK or press SPACE to fly again', 0, 96);
  ctx.restore();
}

/** Draw one whole frame of the world, whatever mode it is in. */
export function drawGame(ctx, state) {
  drawSky(ctx, state);
  drawItems(ctx, state);
  drawCrane(ctx, state);
  drawHud(ctx, state);
  drawPopups(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === MODE_TITLE) drawTitle(ctx, state);
  if (state.mode === MODE_OVER) drawGameOver(ctx, state);
}
