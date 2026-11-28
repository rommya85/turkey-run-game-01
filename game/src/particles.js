// Short-lived particles for game feel: dust puffs at the turkey's feet, feathers bursting
// out on a hit, sparkles on a pickup. One fixed pool, allocated once, nothing after boot.
const POOL = 120;

export function createParticles() {
  const parts = [];
  for (let i = 0; i < POOL; i += 1) {
    parts.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#fff', gravity: 0, shape: 'dot' });
  }

  function spawn(x, y, vx, vy, life, size, color, gravity, shape) {
    for (let i = 0; i < POOL; i += 1) {
      const p = parts[i];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.life = life;
      p.maxLife = life;
      p.size = size;
      p.color = color;
      p.gravity = gravity;
      p.shape = shape;
      return;
    }
  }

  return {
    parts,
    dust(x, y, count, direction) {
      for (let i = 0; i < count; i += 1) {
        spawn(x + (Math.random() - 0.5) * 20, y - Math.random() * 6, -direction * (40 + Math.random() * 80), -20 - Math.random() * 50, 0.35 + Math.random() * 0.25, 3 + Math.random() * 4, '#c9a876', 0, 'dot');
      }
    },
    feathers(x, y, count) {
      const colors = ['#a0522d', '#d2691e', '#e8a33c', '#f3e2c7'];
      for (let i = 0; i < count; i += 1) {
        spawn(x, y, (Math.random() - 0.5) * 380, -80 - Math.random() * 260, 0.7 + Math.random() * 0.5, 5 + Math.random() * 5, colors[i % colors.length], 500, 'feather');
      }
    },
    sparkles(x, y, count, color) {
      for (let i = 0; i < count; i += 1) {
        spawn(x, y, (Math.random() - 0.5) * 160, -40 - Math.random() * 140, 0.4 + Math.random() * 0.3, 3 + Math.random() * 3, color, 120, 'dot');
      }
    },
    step(dt) {
      for (let i = 0; i < POOL; i += 1) {
        const p = parts[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },
    reset() {
      for (let i = 0; i < POOL; i += 1) parts[i].active = false;
    },
  };
}
