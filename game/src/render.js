// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is drawn with flat shapes and canvas text: the turkey, the farmer, the
// farmyard parallax, the kitchen, the HUD and the panels. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import { ESCAPE_DISTANCE, FIELD, FONT, GATE_START_PERCENT, LIVES, PALETTE, PLAYER } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_FLAME, KIND_HAYBALE, KIND_HAYSTACK, KIND_KNIFE, KIND_PIE, KIND_PUDDLE } from './world.js';
import { distancePercent, STAGES } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const finalLabel = cachedLabel('Score ');
  let shakeMag = 0;
  /** Parallax offsets, in pixels of scrolled world. */
  let farScroll = 0;
  let nearScroll = 0;
  let lastElapsed = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  /** Text with a dark shadow behind it, so it reads over a bright sky. */
  function textShadowed(value, x, y, size, color, align) {
    text(value, x + 2, y + 2, size, 'rgba(23,19,16,0.85)', align);
    text(value, x, y, size, color, align);
  }

  function drawHeart(x, y, size, filled) {
    context.fillStyle = filled ? '#ff5a4e' : '#5a4030';
    context.beginPath();
    context.moveTo(x, y + size * 0.35);
    context.bezierCurveTo(x - size, y - size * 0.4, x - size * 0.45, y - size, x, y - size * 0.35);
    context.bezierCurveTo(x + size * 0.45, y - size, x + size, y - size * 0.4, x, y + size * 0.35);
    context.closePath();
    context.fill();
  }

  /** The turkey: a flat brown body under a fan of tail feathers, a pale head, red wattle and
   *  a beak, with legs that run and a body that squashes when it lands and stretches when it
   *  jumps. `runPhase` is the leg cycle, `squash` is 1 at rest. */
  function drawTurkey(player, runPhase) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const squash = player.squash;
    const stretchY = squash > 1 ? 1.12 : squash < 1 ? 0.9 : 1;
    const wideX = squash > 1 ? 0.92 : squash < 1 ? 1.08 : 1;
    context.save();
    context.translate(cx, base);
    context.scale(wideX, stretchY);
    context.translate(-cx, -base);
    // Tail fan, five feathers.
    for (let i = -2; i <= 2; i += 1) {
      context.fillStyle = PALETTE.tail[Math.abs(i) % 3];
      context.save();
      context.translate(cx, base - 16);
      context.rotate((i * Math.PI) / 9);
      context.beginPath();
      context.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx, base - 22, 30, 24, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = '#6f3f24';
    context.beginPath();
    context.ellipse(cx - 6, base - 20, 16, 10, -0.4, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle, eye.
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(cx + 22, base - 52, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 32, base - 54);
    context.lineTo(cx + 46, base - 50);
    context.lineTo(cx + 32, base - 46);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(cx + 26, base - 44, 6, 12);
    context.fillStyle = '#222';
    context.beginPath();
    context.arc(cx + 26, base - 55, 2.5, 0, Math.PI * 2);
    context.fill();
    // Legs, running in place.
    const legSwing = Math.sin(runPhase) * 10;
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx - 8, base - 4);
    context.lineTo(cx - 8 + legSwing, base + 2);
    context.moveTo(cx + 8, base - 4);
    context.lineTo(cx + 8 - legSwing, base + 2);
    context.stroke();
    context.restore();
  }

  /** The farmer: straw hat, blue shirt, overalls, boots and a pitchfork, mid-stride. */
  function drawFarmer(farmer, runPhase) {
    const f = farmer.farmer;
    if (f.x + f.width < -20) return;
    const cx = f.x + f.width / 2;
    const base = FIELD.groundY;
    const legSwing = Math.sin(runPhase * 1.4) * 12;
    // Legs and boots.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(cx - 10, base - 52);
    context.lineTo(cx - 10 + legSwing, base);
    context.moveTo(cx + 10, base - 52);
    context.lineTo(cx + 10 - legSwing, base);
    context.stroke();
    // Overalls and shirt.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(cx - 22, base - 96, 44, 48);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(cx - 24, base - 112, 48, 22);
    // Arms, one holding the pitchfork.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(cx + 20, base - 104);
    context.lineTo(cx + 38, base - 78);
    context.moveTo(cx - 20, base - 104);
    context.lineTo(cx - 36, base - 80);
    context.stroke();
    // Pitchfork.
    context.strokeStyle = '#8a8f96';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx + 38, base - 130);
    context.lineTo(cx + 44, base - 40);
    context.moveTo(cx + 32, base - 130);
    context.lineTo(cx + 38, base - 112);
    context.moveTo(cx + 44, base - 130);
    context.lineTo(cx + 50, base - 112);
    context.stroke();
    // Head and straw hat.
    context.fillStyle = '#e8b98a';
    context.beginPath();
    context.arc(cx, base - 122, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(cx, base - 130, 24, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(cx - 12, base - 146, 24, 16);
    // "!" when he is about to catch the turkey.
    if (f.alert > 0) {
      context.fillStyle = PALETTE.danger;
      context.beginPath();
      context.arc(cx + 34, base - 168, 16, 0, Math.PI * 2);
      context.fill();
      text('!', cx + 34, base - 156, 26, '#fff', 'center');
    }
  }

  function drawFence(o) {
    context.fillStyle = '#8a5a2e';
    context.fillRect(o.x, o.y + 8, o.width, 10);
    context.fillRect(o.x, o.y + 34, o.width, 10);
    context.fillRect(o.x + 4, o.y, 8, o.height);
    context.fillRect(o.x + o.width - 12, o.y, 8, o.height);
  }

  function drawFlame(o) {
    const flicker = 1 + Math.sin(o.phase * 2) * 0.12;
    for (let i = 0; i < 3; i += 1) {
      context.fillStyle = PALETTE.flame[i];
      context.beginPath();
      const w = (o.width / 2) * (1 - i * 0.22) * flicker;
      const h = o.height * (1 - i * 0.2) * flicker;
      context.ellipse(o.x + o.width / 2, o.y + o.height - h / 2, w, h / 2, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = '#3a3a3a';
    context.fillRect(o.x - 4, o.y + o.height - 8, o.width + 8, 8);
  }

  function drawHaybale(o) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#b98f2e';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 3, o.height / 3, 0, 0, Math.PI * 2);
    context.stroke();
  }

  function drawHaystack(o) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.moveTo(o.x, o.y + o.height);
    context.quadraticCurveTo(o.x + o.width / 2, o.y - 14, o.x + o.width, o.y + o.height);
    context.closePath();
    context.fill();
    context.strokeStyle = '#b98f2e';
    context.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      context.beginPath();
      context.moveTo(o.x + (o.width * i) / 4, o.y + o.height);
      context.quadraticCurveTo(o.x + (o.width * i) / 4, o.y + 30, o.x + o.width / 2, o.y + 8);
      context.stroke();
    }
  }

  function drawPuddle(o) {
    context.fillStyle = '#4a90c2';
    context.beginPath();
    context.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2 + 4, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#7fb8dd';
    context.beginPath();
    context.ellipse(o.x + o.width / 2 - 14, o.y + o.height / 2, o.width / 5, 3, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawKnife(k) {
    if (k.state === 'warn') {
      // A glint on the ground where the knife is about to fall.
      const pulse = 0.5 + 0.5 * Math.sin(k.warnTimer * 18);
      context.fillStyle = `rgba(255, 90, 78, ${0.35 + pulse * 0.4})`;
      context.beginPath();
      context.moveTo(k.x + k.width / 2, FIELD.groundY - 26);
      context.lineTo(k.x + k.width / 2 - 14, FIELD.groundY);
      context.lineTo(k.x + k.width / 2 + 14, FIELD.groundY);
      context.closePath();
      context.fill();
      return;
    }
    const handle = k.height * 0.3;
    context.fillStyle = PALETTE.handle;
    context.fillRect(k.x + k.width * 0.4, k.y, k.width * 0.2, handle);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(k.x, k.y + handle);
    context.lineTo(k.x + k.width, k.y + handle);
    context.lineTo(k.x + k.width / 2, k.y + k.height);
    context.closePath();
    context.fill();
  }

  function drawPickup(p) {
    const bob = Math.sin(p.bob) * 4;
    if (p.kind === KIND_CORN) {
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(p.x + p.width / 2, p.y + p.height / 2 + bob, p.width / 3, p.height / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7a9a3a';
      context.fillRect(p.x + p.width / 2 - 2, p.y + p.height + bob - 4, 4, 8);
    } else if (p.kind === KIND_FEATHER) {
      context.save();
      context.translate(p.x + p.width / 2, p.y + p.height / 2 + bob);
      context.rotate(Math.sin(p.bob * 0.7) * 0.3);
      context.fillStyle = PALETTE.feather;
      context.beginPath();
      context.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#c9962e';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, -14);
      context.lineTo(0, 16);
      context.stroke();
      context.restore();
    } else if (p.kind === KIND_PIE) {
      context.fillStyle = '#e07840';
      context.beginPath();
      context.moveTo(p.x, p.y + p.height + bob);
      context.lineTo(p.x + p.width, p.y + p.height + bob);
      context.lineTo(p.x + p.width / 2, p.y + bob);
      context.closePath();
      context.fill();
      context.fillStyle = '#f6d9a8';
      context.fillRect(p.x + 4, p.y + p.height - 8 + bob, p.width - 8, 6);
    }
  }

  function drawParticles(particles) {
    for (const p of particles.parts) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      context.globalAlpha = alpha;
      context.fillStyle = p.color;
      if (p.shape === 'feather') {
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.life * 6);
        context.beginPath();
        context.ellipse(0, 0, p.size / 2, p.size, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
      } else {
        context.beginPath();
        context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  function drawBackground(state, elapsed) {
    const stage = STAGES[state.stage];
    context.fillStyle = PALETTE.sky[stage.sky];
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun and clouds, drifting slowly.
    context.fillStyle = '#fff3c4';
    context.beginPath();
    context.arc(1080, 110, 42, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.85)';
    const cloudX = (elapsed * 12) % (FIELD.width + 300) - 150;
    for (const [cx, cy, s] of [[cloudX, 90, 1], [cloudX + 420, 150, 0.7], [cloudX + 820, 70, 0.9]]) {
      context.beginPath();
      context.ellipse(cx, cy, 70 * s, 20 * s, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills and the barn silhouette, scrolling at a third of the world. The offsets
    // advance with the world's own clock, so they freeze when the game is paused.
    const dt = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
    lastElapsed = elapsed;
    farScroll = (farScroll + state.scrollSpeed * 0.33 * dt) % 640;
    context.fillStyle = '#7a9a4a';
    for (let x = -farScroll; x < FIELD.width; x += 640) {
      context.beginPath();
      context.ellipse(x + 160, FIELD.groundY, 340, 90, 0, Math.PI, 0);
      context.fill();
    }
    context.fillStyle = '#8a4a2e';
    const barnX = 900 - farScroll;
    context.fillRect(barnX, FIELD.groundY - 120, 150, 120);
    context.beginPath();
    context.moveTo(barnX - 12, FIELD.groundY - 120);
    context.lineTo(barnX + 75, FIELD.groundY - 170);
    context.lineTo(barnX + 162, FIELD.groundY - 120);
    context.closePath();
    context.fill();
    // Near fence posts, scrolling with the world.
    nearScroll = (nearScroll + state.scrollSpeed * dt) % 160;
    context.fillStyle = '#6b4a2f';
    for (let x = -nearScroll; x < FIELD.width; x += 160) {
      context.fillRect(x, FIELD.groundY - 46, 8, 46);
    }
    // Ground.
    context.fillStyle = PALETTE.ground[stage.sky];
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.grass[stage.sky];
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Grass tufts, scrolling with the world.
    context.strokeStyle = PALETTE.grass[stage.sky];
    context.lineWidth = 3;
    for (let x = -nearScroll; x < FIELD.width; x += 90) {
      context.beginPath();
      context.moveTo(x + 20, FIELD.groundY + 2);
      context.lineTo(x + 16, FIELD.groundY - 8);
      context.moveTo(x + 26, FIELD.groundY + 2);
      context.lineTo(x + 30, FIELD.groundY - 8);
      context.stroke();
    }
  }

  /** The forest finish gate: two pines and a FOREST arch. It scrolls in from the right
   * edge once the turkey passes GATE_START_PERCENT and reaches the turkey exactly at
   * 100%, so the win is a visible moment, not an invisible threshold. Purely decorative
   * — it never collides with anything. */
  function drawFinishGate(state) {
    const percent = distancePercent(state.distance);
    if (state.stage !== STAGES.length - 1 || percent < GATE_START_PERCENT) return;
    const span = ESCAPE_DISTANCE * ((100 - GATE_START_PERCENT) / 100);
    const travelled = state.distance - ESCAPE_DISTANCE * (GATE_START_PERCENT / 100);
    const gateX = FIELD.width - (travelled / span) * (FIELD.width - PLAYER.x);
    const base = FIELD.groundY;
    // Two pines.
    for (const dx of [-78, 78]) {
      const cx = gateX + dx;
      context.fillStyle = '#2e5d33';
      context.beginPath();
      context.moveTo(cx, base - 168);
      context.lineTo(cx - 34, base - 96);
      context.lineTo(cx + 34, base - 96);
      context.closePath();
      context.fill();
      context.fillStyle = '#3a7040';
      context.beginPath();
      context.moveTo(cx, base - 128);
      context.lineTo(cx - 26, base - 66);
      context.lineTo(cx + 26, base - 66);
      context.closePath();
      context.fill();
      context.fillStyle = '#5a3a22';
      context.fillRect(cx - 5, base - 66, 10, 66);
    }
    // Wooden arch beam and the FOREST sign.
    context.fillStyle = '#6b4a2f';
    context.fillRect(gateX - 92, base - 176, 184, 14);
    context.fillStyle = PALETTE.panel;
    context.fillRect(gateX - 52, base - 164, 104, 34);
    context.strokeStyle = PALETTE.corn;
    context.lineWidth = 2;
    context.strokeRect(gateX - 52, base - 164, 104, 34);
    text('FOREST', gateX, base - 140, 20, PALETTE.corn, 'center');
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    textShadowed(scoreLabel(Math.floor(state.score)), 24, 18, 28, PALETTE.text, 'left');
    const percent = Math.floor(distancePercent(state.distance));
    // Distance bar across the top centre.
    const barX = 430;
    const barW = 420;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    context.fillRect(barX, 22, barW, 20);
    context.fillStyle = '#ffd23e';
    context.fillRect(barX, 22, (barW * percent) / 100, 20);
    context.strokeStyle = PALETTE.text;
    context.lineWidth = 2;
    context.strokeRect(barX, 22, barW, 20);
    text(`${percent}% to the forest`, barX + barW / 2, 24, 17, '#171310', 'center');
    textShadowed(STAGES[state.stage].name, barX + barW / 2, 48, 17, PALETTE.text, 'center');
    if (state.stage === STAGES.length - 1) {
      textShadowed('FINAL CHASE!', barX + barW / 2, 70, 17, PALETTE.danger, 'center');
    }
    const firstHeart = FIELD.width - 24 - LIVES * 30;
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(firstHeart + life * 30 + 12, 34, 13, life < state.lives);
    }
    textShadowed(bestLabel(best), FIELD.width - 24, 58, 17, PALETTE.text, 'right');
    // Stage banner, fading in the middle of the screen.
    if (state.bannerTimer > 0) {
      const alpha = Math.min(1, state.bannerTimer);
      context.globalAlpha = alpha;
      textShadowed(state.banner, FIELD.width / 2, 150, 44, PALETTE.text, 'center');
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.corn;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming — and you are the dinner.',
    'Outrun the farmer, jump the fences, dodge the knives,',
    'hide in the haystacks and reach the forest to escape.',
    '← → run  •  Space jump  •  ↓ hide  •  P pause  •  M mute',
    '',
  ];
  const PAUSED_LINES = ['The farmer will wait for you.'];
  const OVER_LINES = ['', ''];
  const WIN_LINES = ['', '', ''];

  /** Paint one frame: the farm, the farmer, the field, the HUD or a panel for the screen. */
  function draw(state, screen, best, farmer, particles, elapsed) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (shakeMag > 0.2) {
      context.setTransform(view.scale, 0, 0, view.scale, view.x + (Math.random() - 0.5) * shakeMag, view.y + (Math.random() - 0.5) * shakeMag);
      shakeMag *= 0.88;
    } else {
      context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
      shakeMag = 0;
    }
    drawBackground(state, elapsed);
    drawFinishGate(state);
    const runPhase = elapsed * 11;
    drawFarmer(farmer, runPhase);
    for (const o of state.obstacles) {
      if (!o.active) continue;
      if (o.kind === KIND_FENCE) drawFence(o);
      else if (o.kind === KIND_FLAME) drawFlame(o);
      else if (o.kind === KIND_HAYBALE) drawHaybale(o);
      else if (o.kind === KIND_HAYSTACK) drawHaystack(o);
      else if (o.kind === KIND_PUDDLE) drawPuddle(o);
    }
    for (const k of state.knives) {
      if (!k.active) continue;
      drawKnife(k);
    }
    for (const p of state.pickups) {
      if (!p.active) continue;
      drawPickup(p);
    }
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, runPhase);
    }
    drawParticles(particles);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('Turkey Run', TITLE_LINES, 'Press Space or click to run');
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(Math.floor(state.score));
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Caught for dinner!', OVER_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_WIN) {
      WIN_LINES[0] = 'You reached the forest — Thanksgiving is cancelled!';
      WIN_LINES[1] = finalLabel(Math.floor(state.score));
      WIN_LINES[2] = bestLabel(best);
      drawPanel('Escaped!', WIN_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    addShake(amount) {
      shakeMag = Math.min(18, shakeMag + amount);
    },
  };
}
