// The Magic Jet's tunnels: their shape, and what falls into them. No graphics here, so it can be tested on its own.
// A tunnel is { from, to, x, age }. from and to are distances along the level. age is how many flights ago it was dug.
// While it is still being dug it has wall: true, and it ends in solid rock just before the portal.
export const RADIUS = 6.5, ROOM = 4.5, RAMP = 42, TOP = -3, DEEP = -20;
export const DIG_SECONDS = 30, KEEP = 3; // how long you can stay down, and how many tunnels a level can have
const smooth = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

// The middle of the tunnel at distance d.
export function middle(t, d) {
  const down = smooth((d - t.from) / RAMP), up = t.wall ? 1 : smooth((t.to - d) / RAMP);
  const at = t.wall ? d : Math.min(d, t.to - 50), s = Math.max(0, at - t.from - RAMP);
  return { x: t.x + Math.sin(s / 46) * 4 * smooth(s / 70), y: TOP + (DEEP - TOP) * Math.min(down, up) };
}
export const wallAt = (level) => level.length - 120;

// Rocks in the tunnel. A new tunnel starts empty, and every flight after that there are more.
const SPOTS = [ // where the rock is, how big, and where there is room to fly past
  { x: 0, y: 3.6, hx: 5.2, hy: 3.2, go: [0, -2.4] }, { x: 0, y: -3.6, hx: 5.2, hy: 3.2, go: [0, 2.4] },
  { x: -3.6, y: 0, hx: 3.2, hy: 5.2, go: [2.5, 0] }, { x: 3.6, y: 0, hx: 3.2, hy: 5.2, go: [-2.5, 0] },
];
export function fillTunnel(t, speed) {
  let seed = Math.round(t.from * 13 + 7);
  const rnd = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
  const gap = Math.max(speed * 1.25, speed * (2.6 - t.age * 0.25)), rocks = [];
  const start = t.from + RAMP + (t.age ? 26 : speed * 7), end = (t.wall ? t.to : t.to - RAMP) - 24;
  let last = -1;
  for (let d = start; d < end; d += gap) {
    let k = Math.floor(rnd() * 4); if (k === last) k = (k + 1) % 4; last = k;
    const s = SPOTS[k], m = middle(t, d);
    rocks.push({ d, x: m.x + s.x, y: m.y + s.y, hx: s.hx, hy: s.hy, hd: 1.2, kind: 'cave', out: [Math.sign(s.x), Math.sign(s.y)], go: { x: m.x + s.go[0], y: m.y + s.go[1] } });
  }
  return rocks;
}
// The safe way through the rocks at distance d.
export function tunnelWay(t, rocks, d) {
  const i = rocks.findIndex((r) => r.d > d), a = i < 0 ? rocks[rocks.length - 1] : rocks[i - 1], b = rocks[i], m = middle(t, d);
  const off = (r) => { const c = middle(t, r.d); return [r.go.x - c.x, r.go.y - c.y]; };
  const A = a ? off(a) : [0, 0], B = b ? off(b) : [0, 0], from = a ? a.d + 3 : (b ? b.d - 30 : d), to = b ? b.d - 3 : from + 30;
  const k = smooth((d - from) / Math.max(1, to - from));
  return { x: m.x + A[0] + (B[0] - A[0]) * k, y: m.y + A[1] + (B[1] - A[1]) * k };
}
