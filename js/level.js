// Builds the layout of a level. No graphics here, so it can be tested on its own.
// "d" is the distance flown, x is left/right, y is height (the water is at y = 0).
import { LEVELS, POWERS } from './data.js';
import { CREATURES } from './creatures.js';

export const SECONDS = 75;
export const BOUNDS = { x: 13, yMin: 1.4, yMax: 16.5, dive: -7.5 };

const PATH_AT = [0.3, 0.5, 0.4, 0.6, 0.35]; // where the path starts in levels 1 to 5
export const SIDE_X = 36;   // how far away the side creek is
export const SIDE_HALF = 5; // how far you can steer in it

// The middle of a side creek at distance d.
export function sideCreek(s, d) {
  const k = clamp(Math.min(d - s.from, s.to - d) / s.ramp, 0, 1);
  return s.side * (11 + (SIDE_X - 11) * k * k * (3 - 2 * k));
}

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function buildLevel(index) {
  const L = LEVELS[index];
  const rng = makeRng(7919 * (index + 1));
  const rand = (a, b) => a + rng() * (b - a);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const speed = L.speed;
  const length = speed * SECONDS;

  // One safe point per row of obstacles. Obstacles are always built around it,
  // so there is always a way through.
  const points = [{ d: -100, x: 0, y: 7 }, { d: speed * 2.5, x: 0, y: 7 }];
  const boxes = [];
  const box = (d, x, y, hx, hy, hd, kind, extra) => boxes.push({ d, x, y, hx, hy, hd, kind, ...extra });
  const span = (d, x0, x1, y0, y1, hd, kind, extra) =>
    box(d, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, hd, kind, extra);

  // Paths: a side creek with no obstacles that leaves the main one and joins it again.
  // There are five in the game, one in each level but the last. Each is a sixth of its level.
  const ramp = speed * 1.3;
  const shortcuts = PATH_AT.slice(index, index + 1).map((at) => {
    const from = Math.round(length * at), side = rng() < 0.5 ? -1 : 1;
    return { from, to: from + length / 6, ramp, side };
  });
  const quiet = (d) => shortcuts.some((s) => (d > s.from - speed * 0.7 && d < s.from + ramp * 0.75)
    || (d > s.to - ramp * 0.75 && d < s.to + speed * 0.9));

  let up = true;
  let last = '';
  for (let d = speed * 4; d < length - speed * 2.5; d += speed * L.gap) {
    const prev = points[points.length - 1];
    const reachX = 10 * L.gap, reachY = 7.5 * L.gap;
    // Stay in the middle where a shortcut opens, so going in is always your own choice.
    const fork = shortcuts.some((s) => d > s.from - speed * 1.7 && d < s.from + speed * 2);
    const wide = fork ? 4 : 10;
    const x = clamp(prev.x + rand(-reachX, reachX), -wide, wide);
    const y = clamp(up ? prev.y + rand(0.55, 1) * reachY : prev.y - rand(0.55, 1) * reachY, 3.6, 13.6);
    if (up ? y > 11 : y < 6) up = !up; else if (rng() < 0.45) up = !up;
    points.push({ d, x, y });
    if (quiet(d)) continue;

    const room = 3 - index * 0.1;
    const options = ['pillars', 'pillars', 'floaters', 'gate'];
    if (y > 7.5) options.push('low', 'low', 'low');
    if (y < 9.5) options.push('high', 'high', 'high');
    if (index >= 1) options.push('slot', 'slider');
    if (index >= 3) options.push('gate', 'slider');
    let type = pick(options);
    if (type === last) type = pick(options);
    last = type;

    if (type === 'low' || type === 'slot') span(d, -17, 17, -1, y - room, 1.6, 'wall', { trim: 'top' });
    if (type === 'high' || type === 'slot') span(d, -17, 17, y + room, 25, 1.6, 'wall', { trim: 'bottom' });
    if (type === 'gate') {
      const w = 4.6 - index * 0.2, h = room + 0.3;
      span(d, -17, x - w, -1, 25, 1.4, 'wall', { trim: 'right', hole: [y - h, y + h] });
      span(d, x + w, 17, -1, 25, 1.4, 'wall', { trim: 'left', hole: [y - h, y + h] });
      span(d, x - w, x + w, -1, y - h, 1.4, 'wall', { trim: 'top' });
      span(d, x - w, x + w, y + h, 25, 1.4, 'wall', { trim: 'bottom' });
    }
    if (type === 'pillars') {
      for (let px = -15 + rand(0, 3); px <= 15.5; px += rand(5.2, 7.5)) {
        const r = rand(1.2, 2);
        if (Math.abs(px - x) > r + room + 0.4) {
          const top = rng() < 0.35 ? rand(9, 15) : 25;
          span(d + rand(-4, 4), px - r, px + r, -10, top, r, 'pillar');
        }
      }
    }
    if (type === 'floaters') {
      for (let i = 0; i < 12 + index * 2; i++) {
        const r = rand(1.2, 2.3);
        const fx = rand(-14, 14), fy = rand(2.2, 17);
        if (Math.abs(fx - x) > r + room || Math.abs(fy - y) > r + room) {
          box(d + rand(-5, 5), fx, fy, r, r, r, 'rock', { spin: rand(-1, 1) });
        }
      }
    }
    if (type === 'slider') {
      const side = x > 0 ? -1 : 1;
      const near = x + side * (room + 2.6), far = side * 14;
      const amp = Math.abs(far - near) / 2;
      box(d, (near + far) / 2, 8, 2, 18, 1.6, 'slider',
        { baseX: (near + far) / 2, amp, rate: 1.1 + index * 0.18, phase: rand(0, 6.28) });
      if (Math.abs(-side * 14 - x) > room + 2.5) span(d, -side * 14 - 1.6, -side * 14 + 1.6, -10, 25, 1.6, 'pillar');
    }
  }
  const lastPoint = points[points.length - 1];
  points.push({ d: Math.max(length - speed * 0.8, lastPoint.d + speed), x: 0, y: 8 }, { d: length + 1000, x: 0, y: 8 });
  boxes.sort((a, b) => a.d - b.d);

  // The safe route. Flat close to each row, smooth in between.
  function path(d) {
    let lo = 0, hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid].d <= d) lo = mid; else hi = mid;
    }
    const a = points[lo], b = points[hi];
    const t = clamp(((d - a.d) / (b.d - a.d) - 0.12) / 0.76, 0, 1);
    const s = t * t * (3 - 2 * t);
    return { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
  }

  // Coins: a trail along the safe route, with gaps in it.
  const coins = [];
  const step = length / 440;
  for (let d = speed * 2, i = 0; d < length - speed; d += step, i++) {
    if (i % 13 < 9) coins.push({ d, ...path(d) });
  }
  // A line of coins down each path.
  for (const s of shortcuts) {
    for (let d = s.from + ramp * 0.7, i = 0; d < s.to - ramp * 0.5; d += step, i++) {
      if (i % 11 < 8) coins.push({ d, x: sideCreek(s, d), y: 7 + Math.sin(i * 0.16) * 2.5, side: true });
    }
  }
  // Secret coins under the water for the Water Jet.
  for (let d = speed * 6; d < length - speed * 5; d += speed * 5) {
    const cx = rand(-7, 7);
    for (let i = 0; i < 14; i++) coins.push({ d: d + i * step, x: cx + Math.sin(i * 0.5) * 4, y: -4.5 });
  }
  coins.sort((a, b) => a.d - b.d);

  const blocked = (d, x, y, m) => boxes.some((b) => Math.abs(b.d - d) < b.hd + m + 1
    && Math.abs(b.x - x) < b.hx + (b.amp || 0) + m && Math.abs(b.y - y) < b.hy + m);

  // 60 power-ups, always a little off the safe route.
  const deck = shuffle(Object.entries(POWERS).flatMap(([type, p]) => Array(p.count).fill(type)));
  const powers = deck.map((type, i) => {
    const base = speed * 3.2 + (i + 0.5) * (length - speed * 5.5) / deck.length;
    let spot;
    for (let tries = 0; tries < 80; tries++) {
      const d = base + rand(-0.3, 0.3) * speed;
      spot = { d, x: rand(-12, 12), y: rand(2.6, 15.5) };
      const p = path(d);
      const off = Math.hypot(spot.x - p.x, spot.y - p.y);
      if (off > 3 && off < 10 && !blocked(d, spot.x, spot.y, 1.5)) break;
    }
    return { type, ...spot };
  }).sort((a, b) => a.d - b.d);

  // Four of every kind of creature that lives here.
  const species = CREATURES.filter((c) => c.level === index);
  const herd = [];
  for (let k = 0; k < 4; k++) herd.push(...shuffle(species.slice()));
  const creatures = herd.map((c, i) => ({
    id: c.id,
    d: speed * 4 + (i + rand(0.1, 0.9)) * (length - speed * 9) / herd.length,
    ox: rand(-5, 5), oy: rand(-1, 3), phase: rand(0, 6.28),
  })).sort((a, b) => a.d - b.d);

  const birds = [];
  const flock = 10 + index * 5;
  for (let i = 0; i < flock; i++) {
    birds.push({
      d: speed * 6 + (i + rng()) * (length - speed * 10) / flock,
      x: index === 5 ? 0 : rand(-7, 7), y: index === 5 ? 9 : rand(5, 12), t: rand(0, 10),
    });
  }
  return { index, speed, length, boxes, coins, powers, creatures, birds, path, points, shortcuts };
}

// How the birds move in each level. Returns how far a bird is from its middle spot at time t.
const LOOPS = {
  3: [[-6, 3], [6, 3], [-6, -3], [-6, 3]],             // side, diagonal down, up
  4: [[-5, 3.5], [5, 3.5], [5, -3.5], [-5, -3.5], [-5, 3.5]], // side, down, side, up
  5: [[-12, 5], [12, 5], [12, 2], [-12, 2], [-12, -1], [12, -1], [12, -4], [-12, -4], [-12, 5]], // all the way across, down one, across
};
export function birdOffset(level, t) {
  if (level === 0) return [0, 0];
  if (level === 1) return [0, Math.sin(t * 2.2) * 4];
  if (level === 2) return [Math.sin(t * 1.9) * 7, 0];
  const loop = LOOPS[level];
  let total = 0;
  for (let i = 1; i < loop.length; i++) total += Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]);
  let left = (t * (level === 5 ? 15 : 11)) % total;
  for (let i = 1; i < loop.length; i++) {
    const [ax, ay] = loop[i - 1], [bx, by] = loop[i];
    const len = Math.hypot(bx - ax, by - ay);
    if (left <= len) return [ax + (bx - ax) * left / len, ay + (by - ay) * left / len];
    left -= len;
  }
  return loop[0];
}

// The distance where a throw works. Closer or further than this always misses.
export const catchRange = (speed) => [17, 17 + 22 * Math.pow(speed / 40, 0.7)];
