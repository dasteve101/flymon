// Joins lots of simple shapes into one model, so the game can draw detailed things quickly.
import * as THREE from '../vendor/three.min.js';
import { texture, leaves } from './textures.js';

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...o });
const bumpy = (name, o = {}, bump = 1) => { const t = texture(name); return std({ map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(bump, bump), ...o }); };
// Leaves are lit the same from both sides, so the back of a leaf is not black.
export function lightBothSides(m) {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  return m;
}
const leafy = (name, o = {}) => lightBothSides(std({ map: leaves(name), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, ...o }));

const MATS = {
  rock: () => bumpy('rock'), strata: () => bumpy('strata'), blocks: () => bumpy('blocks'), planks: () => bumpy('planks', { roughness: 0.8 }),
  bark: () => bumpy('bark'), coral: () => bumpy('rock', { roughness: 0.6 }, 0.7),
  skin: () => bumpy('skin', { roughness: 0.55 }, 0.6), scales: () => bumpy('scales', { roughness: 0.38, metalness: 0.25 }),
  paint: () => bumpy('metal', { roughness: 0.28, metalness: 0.45 }, 0.8), rust: () => bumpy('rust', { roughness: 0.75, metalness: 0.4 }),
  chrome: () => std({ roughness: 0.18, metalness: 1 }), smooth: () => std({ roughness: 0.35 }),
  glass: () => std({ roughness: 0.04, metalness: 0.9, transparent: true, opacity: 0.88 }),
  ice: () => std({ roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.82 }),
  person: () => std({ roughness: 0.6 }),
  eye: () => std({ roughness: 0.08 }),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
  leaf: () => leafy('cluster'), frond: () => leafy('frond'), feather: () => leafy('feather'),
};
const mats = {};
export const material = (name) => (mats[name] ||= MATS[name]());

// Surfaces that are wrapped by world size, so big things don't get stretched textures.
const WRAP = { rock: 7, strata: 11, blocks: 6.5, planks: 6, coral: 4 };

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), C = new THREE.Vector3();
const colA = new THREE.Color(), colB = new THREE.Color();

export class Kit {
  parts = {};
  // o.fade: a second colour the shape fades to towards its bottom. o.power: how brightly it glows. o.uv: texture repeats.
  add(kind, geo, color, pos = [0, 0, 0], size = 1, turn = [0, 0, 0], o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), src = g.attributes.position;
    colA.set(color).multiplyScalar(o.power || 1); if (o.fade) colB.set(o.fade).multiplyScalar(o.power || 1);
    let lo = 0, hi = 1;
    if (o.fade) { g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; }
    for (let i = 0; i < n; i++) {
      let k = 1;
      if (o.fade) { k = Math.min(1, Math.max(0, ((src.getY(i) - lo) / (hi - lo) - 0.15) / 0.6)); k = k * k * (3 - 2 * k); }
      col[i * 3] = o.fade ? colB.r + (colA.r - colB.r) * k : colA.r;
      col[i * 3 + 1] = o.fade ? colB.g + (colA.g - colB.g) * k : colA.g;
      col[i * 3 + 2] = o.fade ? colB.b + (colA.b - colB.b) * k : colA.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const s = typeof size === 'number' ? [size, size, size] : size;
    g.applyMatrix4(m4.compose(P.fromArray(pos), q.setFromEuler(e.set(...turn)), C.fromArray(s)));
    if (o.uv) { const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * o.uv[0], uv.getY(i) * o.uv[1]); }
    else if (WRAP[kind]) {
      const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, k = 1 / WRAP[kind];
      for (let i = 0; i < n; i++) {
        const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
        if (ay > ax && ay > az) uv.setXY(i, p.getX(i) * k, p.getZ(i) * k);
        else if (ax > az) uv.setXY(i, p.getZ(i) * k, p.getY(i) * k);
        else uv.setXY(i, p.getX(i) * k, p.getY(i) * k);
      }
    }
    (this.parts[kind] ||= []).push(g);
    return this;
  }
  bake() { // one shape for each surface
    return Object.entries(this.parts).map(([kind, list]) => {
      const geo = list.length === 1 ? list[0] : THREE.mergeGeometries(list);
      geo.computeBoundingSphere();
      return [kind, geo];
    });
  }
  build() { return assemble(this.bake()); }
}
export function assemble(baked, group = new THREE.Group()) {
  for (const [kind, geo] of baked) {
    const m = new THREE.Mesh(geo, material(kind));
    m.castShadow = kind !== 'glow' && kind !== 'glass'; m.receiveShadow = kind !== 'glow';
    m.userData.keep = kind === 'eye';
    group.add(m);
  }
  return group;
}

// ---- Shapes ----
export const SHAPE = {
  ball: new THREE.SphereGeometry(0.5, 20, 14), dot: new THREE.SphereGeometry(0.5, 10, 8),
  cone: new THREE.ConeGeometry(0.5, 1, 14), spike: new THREE.ConeGeometry(0.5, 1, 6),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 14), taper: new THREE.CylinderGeometry(0.32, 0.5, 1, 10),
  box: new THREE.BoxGeometry(1, 1, 1), limb: new THREE.CapsuleGeometry(0.5, 1, 5, 12),
  gem: new THREE.OctahedronGeometry(1, 0), ring: new THREE.TorusGeometry(1, 0.12, 10, 32), fatRing: new THREE.TorusGeometry(1, 0.26, 12, 28),
  card: new THREE.PlaneGeometry(1, 1),
};

export const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function bumps(x, y) { // smooth random hills, 0 to 1
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0), b = hash(x0 + 1, y0), c = hash(x0, y0 + 1), d = hash(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const hills = (x, y) => bumps(x, y) * 0.6 + bumps(x * 2.1 + 7, y * 2.1) * 0.28 + bumps(x * 4.3, y * 4.3 + 3) * 0.12;

// Pushes a shape's surface in and out so it looks natural.
export function rough(geo, amount, scale, id = 0) {
  const g = geo.clone(), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + (hills(v.x * scale + id * 13 + v.y * scale * 0.6, v.z * scale + v.y * scale * 0.8 + id * 5) - 0.5) * 2 * amount;
    p.setXYZ(i, v.x * k, v.y * (1 + (k - 1) * 0.6), v.z * k);
  }
  g.computeVertexNormals();
  return g;
}
export const BOULDERS = [0, 1, 2, 3].map((i) => rough(new THREE.SphereGeometry(1, 22, 16), 0.38, 1.5, i));
export const COLUMNS = [0, 1, 2].map((i) => rough(new THREE.CylinderGeometry(1, 1.06, 1, 20, 24, false), 0.0, 1, i)).map((g, id) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 0.86 + hills(Math.cos(a) * 1.4 + id * 9 + 5, Math.sin(a) * 1.4 + y * 14) * 0.26 - (Math.abs(y) > 0.49 ? 0.1 : 0);
    p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
});
// A smooth body from a list of [z, radius].
export function lathe(list, sides = 22) {
  const g = new THREE.LatheGeometry(list.map(([z, r]) => new THREE.Vector2(Math.max(0.001, r), z)), sides);
  g.rotateX(Math.PI / 2);
  return g;
}
// A real wing shape: thick at the front, thin at the back. Root and tip are [x, y, front z, length].
export function wing(root, tip, thick = 0.12) {
  const us = [0, 0.03, 0.1, 0.25, 0.45, 0.7, 1];
  const t = (u) => 5 * thick * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4);
  const loop = [...us.map((u) => [u, t(u)]), ...us.slice(1, -1).reverse().map((u) => [u, -t(u) * 0.6])];
  const pos = [], uv = [], ring = ([x, y, z, len]) => loop.map(([u, h]) => [x, y + h * len, z + u * len]);
  const A = ring(root), B = ring(tip), flip = tip[0] < root[0];
  const tri = (a, b, c) => { for (const v of flip ? [a, c, b] : [a, b, c]) { pos.push(...v); uv.push(v[0] * 0.5, v[2] * 0.5); } };
  for (let i = 0; i < loop.length; i++) { const j = (i + 1) % loop.length; tri(A[i], B[j], B[i]); tri(A[i], A[j], B[j]); }
  for (let i = 1; i < loop.length - 1; i++) tri(B[0], B[i + 1], B[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// A tube that bends through a list of points and gets thinner.
export function bent(points, r0, r1, sides = 10, steps = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, steps, 1, sides, false), p = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, c);
    const r = r0 + (r1 - r0) * i / steps;
    for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); }
  }
  return g;
}
// A flat shape with rounded edges, lying down. Points are [x, z].
export function plate(points, thick = 0.1) {
  const s = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2); g.translate(0, -thick / 2, 0);
  return g;
}
