// Paints every texture in the game: bark, rock, stone blocks, leaves and so on. No image files needed.
import * as THREE from '../vendor/three.min.js';

const SIZE = 256;
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// Smooth random bumps that repeat without a seam. Values are roughly 0 to 1.
function noise(cx, cy, octaves = 4, n = SIZE) {
  const out = new Float32Array(n * n);
  let amp = 0.5;
  for (let o = 0; o < octaves; o++, amp *= 0.5, cx *= 2, cy *= 2) {
    const grid = Float32Array.from({ length: cx * cy }, rnd);
    for (let y = 0; y < n; y++) {
      const gy = y / n * cy, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy), y1 = (y0 + 1) % cy;
      for (let x = 0; x < n; x++) {
        const gx = x / n * cx, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % cx;
        const a = grid[y0 * cx + x0], b = grid[y0 * cx + x1], c = grid[y1 * cx + x0], d = grid[y1 * cx + x1];
        out[y * n + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
      }
    }
  }
  return out;
}

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function finish(c, colour) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function normalFrom(h, strength, n = SIZE) {
  const c = canvas(n), g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * strength;
    const dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    d[i] = (-dx * l * 0.5 + 0.5) * 255; d[i + 1] = (dy * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return finish(c);
}
// make(x, y, i) gives [brightness 0-1, height]. The model's own colour is multiplied on top.
function surface(strength, make) {
  const c = canvas(SIZE), g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE), d = img.data, h = new Float32Array(SIZE * SIZE);
  for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i++) {
    const [v, height, r = 1, gg = 1, b = 1] = make(x, y, i);
    h[i] = height;
    d[i * 4] = v * r * 255; d[i * 4 + 1] = v * gg * 255; d[i * 4 + 2] = v * b * 255; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return { map: finish(c, true), normalMap: normalFrom(h, strength) };
}

const MAKERS = {
  bark() {
    const a = noise(18, 3, 4), b = noise(6, 6, 4);
    return surface(9, (x, y, i) => { const r = Math.abs(a[i] - 0.47) * 3.2; return [0.42 + Math.min(1, r) * 0.5 + b[i] * 0.14, Math.min(1, r) + b[i] * 0.3]; });
  },
  rock() {
    const a = noise(4, 4, 6), b = noise(5, 5, 5);
    return surface(11, (x, y, i) => { const crack = Math.min(1, Math.abs(b[i] - 0.48) * 14); return [0.5 + a[i] * 0.55 - (1 - crack) * 0.22, a[i] * 1.2 + crack * 0.16]; });
  },
  strata() {
    const a = noise(3, 14, 4), b = noise(6, 6, 5), w = noise(3, 3, 3);
    return surface(6, (x, y, i) => { const band = Math.sin((y / SIZE * 5 + w[i] * 2.2) * Math.PI * 2) * (0.3 + w[i]); return [0.62 + band * 0.07 + a[i] * 0.3 + b[i] * 0.12 - 0.06, band * 0.12 + a[i] * 0.8 + b[i] * 0.35]; });
  },
  blocks() {
    const a = noise(8, 8, 5), moss = noise(4, 4, 4), tint = Array.from({ length: 64 }, rnd);
    return surface(9, (x, y, i) => {
      const row = Math.floor(y / 64), sx = (x + (row % 2) * 48) % SIZE, col = Math.floor(sx / 85.34);
      const ex = Math.min(sx % 85.34, 85.34 - sx % 85.34), ey = Math.min(y % 64, 64 - y % 64), e = Math.min(1, Math.min(ex, ey) / 5);
      const m = Math.max(0, moss[i] - 0.52) * 4.5;
      return [(0.6 + tint[row * 8 + col] * 0.22 + a[i] * 0.28) * (0.45 + e * 0.55), e * 0.75 + a[i] * 0.45, 1 - m * 0.3, 1, 1 - m * 0.45];
    });
  },
  planks() {
    const a = noise(3, 40, 4), b = noise(3, 8, 4);
    return surface(6, (x, y, i) => { const e = Math.min(1, Math.min(y % 32, 32 - y % 32) / 2.5); return [(0.5 + a[i] * 0.42 + b[i] * 0.2 + (Math.floor(y / 32) % 3) * 0.05) * (0.5 + e * 0.5), e * 0.5 + a[i] * 0.45]; });
  },
  ground() {
    const a = noise(32, 32, 3), b = noise(4, 4, 5);
    return surface(5, (x, y, i) => [0.52 + a[i] * 0.42 + b[i] * 0.3, a[i] * 0.8 + b[i] * 0.5]);
  },
  sand() {
    const a = noise(48, 48, 2), w = noise(4, 4, 4);
    return surface(3.4, (x, y, i) => { const r = Math.sin((y / SIZE * 14 + w[i] * 4) * Math.PI * 2); return [0.76 + a[i] * 0.2 + r * 0.045 + w[i] * 0.08, r * 0.3 + a[i] * 0.4 + w[i] * 0.6]; });
  },
  skin() {
    const a = noise(40, 40, 3), b = noise(6, 6, 3);
    return surface(1.5, (x, y, i) => [0.86 + a[i] * 0.14 + b[i] * 0.1, a[i]]);
  },
  scales() {
    const a = noise(20, 20, 3);
    return surface(3, (x, y, i) => {
      const row = Math.floor(y / 16), px = (x + (row % 2) * 8) % 16 - 8, py = y % 16;
      const r = Math.hypot(px / 8.5, (py - 2) / 14);
      return [0.66 + (1 - Math.min(1, r)) * 0.3 + a[i] * 0.1, Math.max(0, 1 - r) * 1.3];
    });
  },
  metal() {
    const a = noise(30, 30, 3), b = noise(4, 4, 4);
    return surface(2.6, (x, y, i) => {
      const lx = Math.min(x % 128, 128 - x % 128), ly = Math.min(y % 85.34, 85.34 - y % 85.34), e = Math.min(1, Math.min(lx, ly) / 1.6);
      const rivet = Math.hypot(x % 16 - 8, Math.min(ly, 20) - 6) < 1.7 ? 1 : 0;
      return [(0.86 + a[i] * 0.07 + b[i] * 0.12) * (0.6 + e * 0.4), e * 0.8 + rivet * 0.45 + a[i] * 0.05];
    });
  },
  rust() {
    const a = noise(8, 8, 5), b = noise(3, 3, 5);
    return surface(5, (x, y, i) => {
      const e = Math.min(1, Math.min(x % 64, 64 - x % 64, y % 64, 64 - y % 64) / 2), k = Math.min(1, Math.max(0, (b[i] - 0.45) * 7));
      return [(0.8 + a[i] * 0.2) * (0.55 + e * 0.45), e * 0.6 + a[i] * k * 1.2, 1 + k * 0.25 - k * 0.1, 1 - k * 0.42, 1 - k * 0.72];
    });
  },
};
const made = {};
export const texture = (name) => (made[name] ||= MAKERS[name]());

export function waterNormals() {
  const a = noise(6, 6, 5), b = noise(9, 9, 4), h = a.map((v, i) => Math.abs(v - 0.48) * -1.6 + b[i]);
  return (made.waterN ||= normalFrom(h, 7));
}

// ---- See-through pictures for leaves ----
function leafShape(g, x, y, len, wide, angle, fill, vein) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.4, -wide, len, 0); g.quadraticCurveTo(len * 0.4, wide, 0, 0);
  g.fillStyle = fill; g.fill();
  g.strokeStyle = vein; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.95, 0); g.stroke();
  g.restore();
}
const grey = (v) => `rgb(${v},${v},${v})`;
const LEAVES = {
  cluster() { // a bunch of broad leaves
    const c = canvas(256), g = c.getContext('2d');
    for (let i = 0; i < 95; i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 84, v = 95 + Math.floor(rnd() * 80 + i * 0.75);
      leafShape(g, 128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 26 + rnd() * 20, 8 + rnd() * 4, a + (rnd() - 0.5) * 2, grey(v), grey(Math.min(255, v + 25)));
    }
    return c;
  },
  frond() { // one long palm leaf: base at the bottom, tip at the top
    const c = canvas(128, 512), g = c.getContext('2d');
    for (let y = 20; y < 490; y += 9) {
      const k = Math.sin(Math.min(1, (y + 40) / 512) * Math.PI) * 0.75 + 0.25, len = 60 * k;
      for (const s of [-1, 1]) leafShape(g, 64, y, len, 5.5, s > 0 ? -0.62 : Math.PI + 0.62, grey(150 + Math.floor(rnd() * 80)), grey(120));
    }
    g.strokeStyle = grey(225); g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 14); g.stroke();
    return c;
  },
  tuft() { // grass
    const c = canvas(128), g = c.getContext('2d');
    for (let i = 0; i < 46; i++) {
      const x = 22 + rnd() * 84, lean = (x - 64) * 0.45 + (rnd() - 0.5) * 26, top = 8 + rnd() * 60, v = 120 + Math.floor(rnd() * 120);
      g.beginPath(); g.moveTo(x - 3, 128); g.quadraticCurveTo(x + lean * 0.3, 80, x + lean, top); g.quadraticCurveTo(x + lean * 0.3 + 4, 80, x + 3.5, 128);
      g.fillStyle = grey(v); g.fill();
    }
    return c;
  },
  feather() {
    const c = canvas(128, 256), g = c.getContext('2d');
    for (let i = 0; i < 7; i++) {
      g.beginPath(); const x = 9 + i * 16; g.ellipse(x, 128 - i * 9, 11, 118 - i * 9, 0, 0, 6.28);
      g.fillStyle = grey(180 + (i % 2) * 40); g.fill(); g.strokeStyle = grey(130); g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.moveTo(x, 10 + i * 3); g.lineTo(x, 240 - i * 18); g.stroke();
    }
    return c;
  },
};
export const leaves = (name) => (made['leaf' + name] ||= (() => { const t = finish(LEAVES[name](), true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; })());

export function glowDot() {
  return (made.dot ||= (() => {
    const c = canvas(64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return finish(c, true);
  })());
}
