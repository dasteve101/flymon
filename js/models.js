// Every 3D model in the game is made from simple shapes here. Things face away from the camera (-z).
import * as THREE from '../vendor/three.min.js';

const mats = new Map();
export function mat(color, { glow = 0, opacity = 1, smooth = false } = {}) {
  const key = `${color}|${glow}|${opacity}|${smooth}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshLambertMaterial({
      color, flatShading: !smooth, transparent: opacity < 1, opacity,
      emissive: glow ? color : '#000000', emissiveIntensity: glow, side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide,
    }));
  }
  return mats.get(key);
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.IcosahedronGeometry(0.5, 2),
  rock: new THREE.DodecahedronGeometry(1, 0),
  cone: new THREE.ConeGeometry(0.5, 1, 7),
  spike: new THREE.ConeGeometry(0.5, 1, 4),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  pillar: new THREE.CylinderGeometry(1, 1.12, 1, 8),
  hex: new THREE.CylinderGeometry(1, 1.12, 1, 6),
  gem: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.22, 8, 24),
};
export const GEO = G;

function add(parent, geo, material, [x, y, z], [sx, sy, sz], [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function flat(points, thickness = 0.12) { // a flat shape lying on the x/z plane; points are [x, z]
  const s = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, -thickness / 2, 0);
  return g;
}
const mirror = (pts) => pts.map(([x, z]) => [-x, z]).reverse();
const WING = [[0.3, -0.7], [2.3, 0.7], [2.3, 1.15], [0.3, 0.95]];
const TAILWING = [[0.2, 1.1], [1.05, 1.75], [1.05, 2], [0.2, 1.85]];
const PARTS = {
  wingR: flat(WING), wingL: flat(mirror(WING)),
  tailR: flat(TAILWING, 0.09), tailL: flat(mirror(TAILWING), 0.09),
};
const BATPTS = [[0.2, -0.8], [1.5, -1.3], [2.9, -0.2], [2.3, 0.35], [1.8, 0.3], [1.5, 0.95], [1, 0.6], [0.3, 1.1]];
PARTS.batR = flat(BATPTS); PARTS.batL = flat(mirror(BATPTS));

PARTS.arrow = flat([[0, -1.5], [1.25, 0], [0.55, 0], [0.55, 1.3], [-0.55, 1.3], [-0.55, 0], [-1.25, 0]].reverse(), 0.4);

export function makeJet(jet) {
  const g = new THREE.Group();
  const body = mat(jet.body), trim = mat(jet.trim, { glow: 0.25 }), glass = mat('#0f2236', { glow: 0.15 });
  const flames = [];
  if (jet.id === 'dragon') {
    add(g, G.ball, body, [0, 0, 0], [1.05, 0.9, 3.2]);
    add(g, G.box, body, [0, 0.12, -1.75], [0.72, 0.55, 0.8]);
    add(g, G.box, body, [0, 0.02, -2.3], [0.5, 0.32, 0.6]);
    for (const s of [-1, 1]) {
      add(g, G.cone, trim, [s * 0.28, 0.6, -1.45], [0.2, 0.75, 0.2], [0.9, 0, s * -0.25]);
      add(g, G.ball, mat('#ffe14a', { glow: 1 }), [s * 0.33, 0.25, -1.95], [0.18, 0.18, 0.22]);
      add(g, G.cone, trim, [s * 0.14, -0.2, -2.5], [0.1, 0.22, 0.1], [Math.PI, 0, 0]);
      const wing = add(g, s > 0 ? PARTS.batR : PARTS.batL, trim, [0, 0.12, 0.1], [1, 1, 1], [0, 0, s * 0.16]);
      add(wing, G.box, body, [s * 1.4, 0.05, -0.75], [2.4, 0.16, 0.18], [0, s * 0.12, 0]);
    }
    for (let i = 0; i < 5; i++) add(g, G.spike, trim, [0, 0.5 - i * 0.03, -0.9 + i * 0.55], [0.22, 0.45, 0.35], [0.35, 0, 0]);
    add(g, G.cone, body, [0, 0.05, 2.1], [0.55, 1.6, 0.5], [Math.PI / 2, 0, 0]);
    add(g, G.gem, trim, [0, 0.05, 2.95], [0.32, 0.12, 0.35]);
    flames.push([0.32, 1.35], [-0.32, 1.35]);
  } else {
    add(g, G.ball, body, [0, 0, 0.1], [0.85, 0.75, 3.4]);
    add(g, G.cone, trim, [0, 0, -1.95], [0.5, 0.9, 0.45], [-Math.PI / 2, 0, 0]);
    add(g, G.ball, glass, [0, 0.32, -0.55], [0.5, 0.45, 1.15]);
    add(g, PARTS.wingR, body, [0, 0, 0], [1, 1, 1]);
    add(g, PARTS.wingL, body, [0, 0, 0], [1, 1, 1]);
    add(g, PARTS.tailR, trim, [0, 0.1, 0], [1, 1, 1]);
    add(g, PARTS.tailL, trim, [0, 0.1, 0], [1, 1, 1]);
    add(g, G.box, trim, [0, 0.62, 1.5], [0.1, 0.85, 0.65], [-0.35, 0, 0]);
    for (const s of [-1, 1]) add(g, G.box, trim, [s * 2.3, 0, 0.92], [0.12, 0.16, 0.75]);
    flames.push([0, 1.75]);
    if (jet.id === 'wood') {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(g, G.box, mat('#7d4a26'), [s * (0.7 + i * 0.5), 0.07, 0.45 + i * 0.12], [0.06, 0.04, 1 - i * 0.18]);
      g.userData.prop = add(g, G.box, mat('#6b3f20'), [0, 0, -2.45], [1.9, 0.18, 0.08]);
    }
    if (jet.id === 'ice') {
      add(g, G.cyl, trim, [0, 0.85, 0.1], [0.12, 0.6, 0.12]);
      g.userData.rotor = add(g, G.box, mat('#ffffff', { opacity: 0.75 }), [0, 1.15, 0.1], [4.2, 0.05, 0.26]);
      for (const s of [-1, 1]) add(g, G.cone, mat('#ffffff', { glow: 0.2 }), [s * 1.5, -0.25, 0.7], [0.22, 0.5, 0.22], [Math.PI, 0, 0]);
    }
    if (jet.id === 'water') {
      for (const s of [-1, 1]) {
        add(g, G.cyl, trim, [s * 0.95, -0.3, 0.4], [0.42, 1.7, 0.42], [Math.PI / 2, 0, 0]);
        add(g, G.ball, body, [s * 0.95, -0.3, -0.45], [0.42, 0.42, 0.6]);
      }
      add(g, G.spike, trim, [0, 0.55, 0.4], [0.12, 0.7, 0.9], [-0.4, 0, 0]);
    }
    if (jet.id === 'night') {
      add(g, G.gem, mat('#ffffff', { glow: 0.8 }), [1.4, 0.1, 0.5], [0.12, 0.04, 0.2]);
      add(g, G.gem, mat('#ffffff', { glow: 0.8 }), [-1.4, 0.1, 0.5], [0.12, 0.04, 0.2]);
    }
  }
  g.userData.flames = flames.map(([x, z]) => add(g, G.cone, mat(jet.id === 'ice' || jet.id === 'water' ? '#9ff4ff' : '#ffb52e', { glow: 1 }), [x, 0, z + 0.5], [0.4, 1.1, 0.4], [Math.PI / 2, 0, 0]));
  return g;
}

// ---- Creatures ----
const BODY = {
  round: { s: [1.5, 1.4, 1.4], head: null, face: [0, 0.15, -0.66], top: 0.62, side: 0.68, back: 0.65 },
  egg: { s: [1.25, 1.75, 1.2], head: null, face: [0, 0.35, -0.54], top: 0.8, side: 0.58, back: 0.5 },
  cube: { s: [1.3, 1.25, 1.2], head: null, face: [0, 0.12, -0.61], top: 0.6, side: 0.65, back: 0.6 },
  star: { s: [1, 1, 0.8], head: null, face: [0, 0.05, -0.42], top: 0.9, side: 0.5, back: 0.35 },
  long: { s: [0.95, 0.95, 1.2], head: [0, 0.3, -0.9, 1.0], face: [0, 0.4, -1.36], top: 0.72, side: 0.45, back: 2.1 },
  bird: { s: [1.15, 1.1, 1.6], head: [0, 0.55, -0.7, 0.9], face: [0, 0.65, -1.1], top: 0.95, side: 0.5, back: 0.75 },
  quad: { s: [1.05, 0.95, 1.7], head: [0, 0.5, -0.95, 1.05], face: [0, 0.55, -1.43], top: 0.95, side: 0.5, back: 0.8 },
  shell: { s: [1.7, 1.15, 1.8], head: [0, -0.05, -1.05, 0.85], face: [0, 0.03, -1.43], top: 0.35, side: 0.8, back: 0.85 },
};

export function makeCreature(c, evolved) {
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  const main = mat(c.c1), second = mat(c.c2), shine = evolved ? mat(c.c2, { glow: 0.55 }) : second;
  const b = BODY[c.body];
  const wingParts = [];
  const headZ = b.head ? b.head[2] : 0;

  if (c.body === 'cube') add(g, G.box, main, [0, 0, 0], b.s);
  else if (c.body === 'star') {
    add(g, G.ball, main, [0, 0, 0], b.s);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + i * Math.PI * 2 / 5;
      add(g, G.cone, i % 2 && evolved ? shine : main, [Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0], [0.62, 0.9, 0.45], [0, 0, a - Math.PI / 2]);
    }
    if (evolved) for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      add(g, G.cone, shine, [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.18], [0.35, 0.85, 0.3], [0, 0, a - Math.PI / 2]);
    }
  } else if (c.body === 'long') {
    const n = evolved ? 6 : 4;
    for (let i = 0; i < n; i++) add(g, G.ball, i % 2 ? second : main, [Math.sin(i * 0.9) * 0.18, Math.sin(i * 1.2) * 0.12, -0.35 + i * 0.55], [0.95 - i * 0.09, 0.9 - i * 0.09, 0.95 - i * 0.05]);
  } else add(g, G.ball, main, [0, 0, 0], b.s);

  if (c.body === 'round' || c.body === 'egg') add(g, G.ball, second, [0, -0.2, -0.16], [b.s[0] * 0.72, b.s[1] * 0.68, b.s[2] * 0.82]);
  if (c.body === 'bird') add(g, G.ball, second, [0, -0.15, -0.12], [0.85, 0.85, 1.4]);
  if (c.body === 'shell') {
    add(g, G.ball, second, [0, 0.16, 0.05], [1.5, 1.15, 1.6]);
    for (const [x, z] of [[0, 0], [0.42, -0.3], [-0.42, -0.3], [0.42, 0.4], [-0.42, 0.4]]) add(g, G.gem, main, [x, 0.72 - Math.abs(x) * 0.4, z], [0.2, 0.1, 0.24]);
  }
  if (b.head) add(g, G.ball, main, [b.head[0], b.head[1], b.head[2]], [b.head[3], b.head[3] * 0.92, b.head[3]]);

  // legs and feet
  if (c.body === 'quad' || c.body === 'shell') {
    const w = c.body === 'shell' ? 0.62 : 0.36;
    for (const s of [-1, 1]) for (const z of [-0.5, 0.52]) {
      add(g, G.cyl, main, [s * w, -0.55, z], [0.32, 0.6, 0.32]);
      add(g, G.ball, second, [s * w, -0.85, z - 0.06], [0.38, 0.22, 0.44]);
    }
  } else if (c.body !== 'long' && c.body !== 'star') {
    for (const s of [-1, 1]) add(g, G.ball, second, [s * 0.32, -b.s[1] / 2 - 0.03, -0.18], [0.42, 0.26, 0.58]);
  }

  // face
  const [, fy, fz] = b.face;
  for (const s of [-1, 1]) {
    const eye = add(g, G.ball, mat('#ffffff', { smooth: true, glow: 0.25 }), [s * 0.23, fy + 0.08, fz + 0.06], [0.34, evolved ? 0.32 : 0.4, 0.2]);
    const pupil = add(g, G.ball, mat('#14121f', { smooth: true }), [s * 0.21, fy + 0.07, fz - 0.02], [0.18, 0.24, 0.12]);
    eye.userData.keep = pupil.userData.keep = true;
    if (evolved) {
      const brow = add(g, G.box, mat('#14121f'), [s * 0.23, fy + 0.29, fz - 0.02], [0.34, 0.07, 0.1], [0, 0, s * 0.35]);
      brow.userData.keep = true;
    } else add(g, G.ball, mat('#ff8fa3'), [s * 0.4, fy - 0.14, fz + 0.1], [0.17, 0.1, 0.1]);
  }
  if (c.body === 'bird') add(g, G.spike, mat('#ffae2b'), [0, fy - 0.1, fz - 0.16], [0.28, 0.42, 0.22], [-Math.PI / 2, 0, 0]);
  else add(g, G.ball, mat('#3a1626'), [0, fy - 0.2, fz + 0.03], [0.2, 0.09, 0.1]);

  // ears, horns and crests
  const top = b.top, hz = headZ;
  for (const s of [-1, 1]) {
    if (c.ears === 'point') {
      add(g, G.cone, main, [s * 0.34, top + 0.12, hz], [0.36, 0.7, 0.22], [0, 0, -s * 0.28]);
      add(g, G.cone, second, [s * 0.34, top + 0.09, hz - 0.06], [0.2, 0.5, 0.16], [0, 0, -s * 0.28]);
    }
    if (c.ears === 'floppy') add(g, G.ball, second, [s * (b.head ? 0.52 : b.side), top - 0.28, hz], [0.26, 0.8, 0.42], [0, 0, s * 0.35]);
    if (c.ears === 'horn') add(g, G.cone, shine, [s * 0.32, top + 0.1, hz], [0.22, evolved ? 1 : 0.6, 0.22], [0.25, 0, -s * 0.4]);
    if (c.ears === 'antenna') {
      add(g, G.cyl, main, [s * 0.24, top + 0.18, hz], [0.07, 0.65, 0.07], [0, 0, -s * 0.35]);
      add(g, G.ball, shine, [s * 0.36, top + 0.52, hz], [0.24, 0.24, 0.24]);
    }
  }
  if (c.ears === 'leaf') for (const r of [-0.6, 0, 0.6]) add(g, G.gem, r ? second : shine, [r * 0.55, top + 0.2, hz], [0.15, 0.42, 0.08], [0, 0, -r]);
  if (c.ears === 'crest') for (let i = 0; i < 3; i++) add(g, G.spike, shine, [0, top + 0.12 - i * 0.05, hz - 0.18 + i * 0.26], [0.16, 0.55 - i * 0.08, 0.3], [0.5, 0, 0]);

  // wings
  const wingType = c.wings === 'none' && evolved && c.body === 'bird' ? 'feather' : c.wings;
  if (wingType !== 'none') for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(s * b.side * 0.8, 0.2, 0.1);
    g.add(w);
    const k = evolved ? 1.35 : 1;
    if (wingType === 'bat') add(w, s > 0 ? PARTS.batR : PARTS.batL, shine, [0, 0, 0], [0.55 * k, 0.7, 0.6 * k]);
    if (wingType === 'feather') for (let i = 0; i < 3; i++) add(w, G.ball, i === 1 ? shine : second, [s * (0.45 + i * 0.12) * k, -i * 0.05, -0.12 + i * 0.26], [(1.25 - i * 0.2) * k, 0.12, 0.42], [0, -s * (0.1 + i * 0.22), 0]);
    if (wingType === 'bug') for (let i = 0; i < 2; i++) add(w, G.ball, mat('#ffffff', { opacity: 0.6 }), [s * 0.6 * k, 0.12, i * 0.42 - 0.1], [1.25 * k, 0.06, 0.55], [0, -s * (0.35 * i - 0.1), s * 0.35]);
    wingParts.push([w, s]);
  }

  // tail
  const tz = b.back;
  if (c.tail === 'thin') { add(g, G.cyl, main, [0, 0.12, tz + 0.25], [0.13, 0.9, 0.13], [1.1, 0, 0]); add(g, G.ball, shine, [0, 0.36, tz + 0.65], [0.28, 0.28, 0.28]); }
  if (c.tail === 'puff') add(g, G.ball, second, [0, 0.12, tz + 0.18], [0.62, 0.62, 0.62]);
  if (c.tail === 'spike') for (let i = 0; i < 3; i++) add(g, G.spike, shine, [0, 0.12, tz + i * 0.26], [0.34 - i * 0.07, 0.5, 0.34 - i * 0.07], [Math.PI / 2, 0, 0]);
  if (c.tail === 'flame') { add(g, G.cone, mat('#ff8a1f', { glow: 0.8 }), [0, 0.22, tz + 0.35], [0.5, 1, 0.5], [1.2, 0, 0]); add(g, G.cone, mat('#ffe14a', { glow: 1 }), [0, 0.2, tz + 0.25], [0.28, 0.62, 0.52], [1.2, 0, 0]); }
  if (c.tail === 'fin') for (const s of [-1, 1]) add(g, G.gem, shine, [s * 0.2, 0.1, tz + 0.3], [0.13, 0.12, 0.5], [0, s * 0.5, 0]);

  if (evolved) { // grown-up creatures get back spikes and shoulder armour
    if (c.body !== 'star') for (let i = 0; i < 3; i++) {
      const long = c.body === 'long';
      add(g, G.spike, shine, [0, (long ? 0.5 : b.s[1] / 2 + 0.1) - i * 0.07, (long ? 0.3 : 0) + i * 0.36], [0.26, 0.55, 0.32], [0.5, 0, 0]);
    }
    for (const s of [-1, 1]) add(g, G.gem, shine, [s * (b.side + 0.04), 0.08, -0.25], [0.16, 0.3, 0.3], [0, 0, s * 0.5]);
    g.scale.setScalar(1.35);
  }
  root.userData.wings = wingParts;
  return root;
}

// Paints a creature one colour (its shape stays the same), or puts its own colours back.
export function paint(model, material) {
  model.traverse((m) => {
    if (!m.isMesh || m.userData.keep) return;
    if (!m.userData.own) m.userData.own = m.material;
    m.material = material || m.userData.own;
  });
}

export function makeBird(color) {
  const g = new THREE.Group();
  const m = mat(color, { glow: 0.15 }), beak = mat('#ff9d1f', { glow: 0.3 });
  add(g, G.ball, m, [0, 0, 0], [0.8, 0.75, 1.7]);
  add(g, G.ball, m, [0, 0.3, 0.75], [0.65, 0.62, 0.65]);
  add(g, G.spike, beak, [0, 0.25, 1.25], [0.28, 0.55, 0.22], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) add(g, G.ball, mat('#14121f'), [s * 0.22, 0.4, 0.98], [0.14, 0.16, 0.12]);
  g.userData.wings = [-1, 1].map((s) => {
    const w = new THREE.Group(); w.position.set(s * 0.25, 0.1, 0); g.add(w);
    add(w, G.gem, m, [s * 0.9, 0, 0], [0.95, 0.07, 0.48]);
    return [w, s];
  });
  add(g, G.gem, m, [0, 0, -0.95], [0.35, 0.07, 0.5]);
  return g;
}

export function makePower(type) {
  const g = new THREE.Group();
  if (type === 'magnet') {
    const red = mat('#ff3b3b', { glow: 0.35 }), white = mat('#ffffff', { glow: 0.4 });
    const arc = new THREE.TorusGeometry(0.75, 0.27, 8, 14, Math.PI);
    add(g, arc, red, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI]);
    for (const s of [-1, 1]) { add(g, G.cyl, red, [s * 0.75, 0.3, 0], [0.54, 0.6, 0.54]); add(g, G.cyl, white, [s * 0.75, 0.8, 0], [0.54, 0.42, 0.54]); }
  } else if (type === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.52 : 1.2, a = Math.PI / 2 + i * Math.PI / 5; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.3, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 1 });
    geo.translate(0, 0, -0.15);
    add(g, geo, mat('#ffd52e', { glow: 0.6 }), [0, 0, 0], [1, 1, 1]);
  } else if (type === 'turbo') { // an arrow pointing forward
    const m = mat('#ff7a1a', { glow: 0.6 }), y = mat('#ffe14a', { glow: 0.8 });
    const arrow = new THREE.Group();
    arrow.rotation.x = -0.75; // tipped back so you can see it from behind
    g.add(arrow);
    add(arrow, PARTS.arrow, m, [0, 0, 0], [1, 1, 1]);
    add(arrow, PARTS.arrow, y, [0, 0.16, 0.1], [0.55, 1, 0.62]);
  } else {
    add(g, G.gem, mat('#5ff2ff', { glow: 0.45, opacity: 0.88 }), [0, 0, 0], [0.95, 1.25, 0.95]);
    add(g, G.gem, mat('#ffffff', { glow: 0.8 }), [0, 0, 0], [0.4, 0.6, 0.4]);
  }
  return g;
}

export function makeOrb(color) { // the catching ball
  const g = new THREE.Group();
  add(g, G.ball, mat(color, { glow: 0.5 }), [0, 0, 0], [0.9, 0.9, 0.9]);
  add(g, G.torus, mat('#ffffff', { glow: 0.5 }), [0, 0, 0], [0.46, 0.46, 0.46], [Math.PI / 2, 0, 0]);
  add(g, G.gem, mat('#ffd52e', { glow: 0.8 }), [0, 0.42, 0], [0.18, 0.18, 0.18]);
  return g;
}

// ---- Obstacles ----
export function makeBox(b, level) {
  const g = new THREE.Group();
  const wall = mat(level.wall), trim = mat(level.trim, { glow: level.night ? 0.8 : 0.3 });
  const w = b.hx * 2, h = b.hy * 2, z = b.hd * 2;
  if (b.kind === 'rock') {
    if (level.prop === 'jungle') { // a floating clump of leaves with fruit on it
      add(g, G.rock, mat('#2f7d3c', { glow: level.night ? 0.25 : 0 }), [0, 0, 0], [b.hx, b.hx, b.hx]);
      for (const [x, y, q] of [[0.6, 0.5, 0.7], [-0.7, 0.2, 0.6], [0.1, -0.7, 0.8]]) add(g, G.ball, trim, [x * b.hx, y * b.hx, q * b.hx], [0.7, 0.7, 0.7]);
    } else if (level.prop === 'desert') {
      add(g, G.rock, wall, [0, 0, 0], [b.hx, b.hx, b.hx], [b.spin, b.spin * 2, 0]);
      add(g, G.rock, mat('#8a3f28'), [b.hx * 0.35, b.hx * 0.3, b.hx * 0.35], [b.hx * 0.6, b.hx * 0.6, b.hx * 0.6]);
    } else { // a spiky sea urchin
      add(g, G.ball, wall, [0, 0, 0], [b.hx * 1.5, b.hx * 1.5, b.hx * 1.5]);
      for (const [x, y, q] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const s = add(g, G.cone, trim, [x * b.hx * 0.8, y * b.hx * 0.8, q * b.hx * 0.8], [b.hx * 0.5, b.hx * 0.75, b.hx * 0.5]);
        s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, q));
      }
    }
    return g;
  }
  if (b.kind === 'pillar') {
    add(g, level.prop === 'island' ? G.hex : G.pillar, wall, [0, 0, 0], [b.hx * 0.98, h, b.hx * 0.98]);
    for (let y = -b.hy + 12; y < b.hy; y += 5) add(g, G.pillar, trim, [0, y, 0], [b.hx * 1.1, 0.35, b.hx * 1.1]);
    if (level.prop === 'jungle' && b.y + b.hy < 20) add(g, G.rock, mat('#2f7d3c'), [0, b.hy, 0], [b.hx * 1.15, b.hx * 0.7, b.hx * 1.15]);
    return g;
  }
  add(g, G.box, wall, [0, 0, 0], [w, h, z]);
  if (b.kind === 'slider') {
    for (let y = -14; y < 16; y += 3) add(g, G.box, trim, [0, y, 0], [w * 1.05, 0.6, z * 1.05], [0, 0, 0]);
    return g;
  }
  const t = 0.5;
  if (b.trim === 'top') add(g, G.box, trim, [0, b.hy - t / 2, 0], [w + 0.1, t, z + 0.5]);
  if (b.trim === 'bottom') add(g, G.box, trim, [0, -b.hy + t / 2, 0], [w + 0.1, t, z + 0.5]);
  if (b.hole) {
    const mid = (b.hole[0] + b.hole[1]) / 2 - b.y;
    const side = b.trim === 'left' ? -1 : 1;
    add(g, G.box, trim, [side * (b.hx - t / 2), mid, 0], [t, b.hole[1] - b.hole[0] + 1, z + 0.5]);
  }
  // rows of lines so big walls look built, not blank
  const line = mat('#' + new THREE.Color(level.wall).multiplyScalar(0.72).getHexString());
  for (let y = -b.hy + 2.6; y < b.hy - 1; y += 2.6) add(g, G.box, line, [0, y, 0], [w * 0.999, 0.16, z + 0.12]);
  return g;
}

// ---- Scenery beside the creek ----
export function makeProp(type, rnd) {
  const g = new THREE.Group();
  const kind = rnd();
  if (type === 'jungle') {
    const leaf = mat(['#2c7a3a', '#3f9a4d', '#58b04a'][Math.floor(rnd() * 3)]), light = mat('#7cc653');
    if (kind < 0.7) {
      const h = 9 + rnd() * 9;
      add(g, G.cyl, mat('#6d4a2e'), [0, h / 2, 0], [1.3, h, 1.3]);
      add(g, G.rock, leaf, [0, h, 0], [4, 2.6, 4], [0, rnd() * 3, 0]);
      add(g, G.rock, light, [1.4, h + 1.8, 0.4], [2.6, 1.8, 2.6]);
      add(g, G.rock, leaf, [-2, h - 1.8, 1], [2.2, 1.4, 2.2]);
      for (let i = 0; i < 3; i++) add(g, G.cyl, light, [-2.6 + i * 2.4, h - 4, 1.6], [0.16, 5, 0.16]); // hanging vines
    } else for (let i = 0; i < 5; i++) add(g, G.gem, i % 2 ? light : leaf, [Math.cos(i * 1.26) * 1.3, 1.6, Math.sin(i * 1.26) * 1.3], [0.5, 2.6, 0.9], [Math.sin(i * 1.26) * 0.7, 0, -Math.cos(i * 1.26) * 0.7]);
  } else if (type === 'desert') {
    if (kind < 0.55) {
      const c = mat('#4b8f52');
      add(g, G.cyl, c, [0, 3, 0], [1.3, 6, 1.3]); add(g, G.ball, c, [0, 6, 0], [1.3, 1.3, 1.3]);
      add(g, G.cyl, c, [1.2, 3.2, 0], [1.6, 0.8, 0.8]); add(g, G.cyl, c, [1.8, 4.2, 0], [0.8, 2.4, 0.8]);
      add(g, G.cyl, c, [-1.7, 3.3, 0], [0.8, 2, 0.8]); add(g, G.cyl, c, [-1.1, 2.6, 0], [1.4, 0.8, 0.8]);
    } else {
      const h = 6 + rnd() * 13;
      add(g, G.pillar, mat('#b85a36'), [0, h / 2, 0], [4, h, 4]); add(g, G.pillar, mat('#e09a5a'), [0, h * 0.8, 0], [4.12, h * 0.12, 4.12]);
      add(g, G.rock, mat('#a04c2f'), [3.6, 1, 1.5], [2, 1.6, 2]);
    }
  } else if (kind < 0.75) { // a leaning palm tree
    const lean = 0.5 + rnd();
    for (let i = 0; i < 5; i++) add(g, G.cyl, mat(i % 2 ? '#a9794a' : '#8f6239'), [lean * i * i * 0.13, 1 + i * 1.9, 0], [0.9 - i * 0.07, 2.1, 0.9 - i * 0.07], [0, 0, -lean * i * 0.13]);
    const x = lean * 2.6, y = 9.8;
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7;
      const frond = add(g, G.gem, mat(i % 2 ? '#3fa556' : '#5cc25a'), [x + Math.cos(a) * 2.2, y - 0.5, Math.sin(a) * 2.2], [2.6, 0.18, 0.75], [0, -a, -0.35]);
      frond.rotation.order = 'YXZ';
    }
    for (let i = 0; i < 3; i++) add(g, G.ball, mat('#6b4326'), [x + Math.cos(i * 2.1) * 0.6, y - 0.6, Math.sin(i * 2.1) * 0.6], [0.8, 0.8, 0.8]);
  } else if (kind < 0.88) { // a beach hut
    add(g, G.box, mat('#d8a868'), [0, 1.8, 0], [4.4, 3.4, 4]);
    add(g, G.spike, mat('#a8763c'), [0, 4.9, 0], [8, 3.4, 8], [0, Math.PI / 4, 0]);
    add(g, G.box, mat('#3b2a4a'), [0, 1.3, 2.05], [1.2, 2.4, 0.1]);
  } else for (let i = 0; i < 3; i++) add(g, G.rock, mat(i ? '#8797a5' : '#6d7f8f'), [(i - 1) * 2.4, 0.8 + rnd(), rnd() * 2], [1.8 + rnd(), 1.6 + rnd() * 1.6, 1.8], [rnd(), rnd() * 3, 0]);
  g.scale.setScalar(0.8 + rnd() * 0.5);
  return g;
}

// A glowing arrow that points into a path.
export function makeSign(side) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) add(g, PARTS.arrow, mat('#ffe14a', { glow: 0.9 }), [side * i * 2.4, 0, 0], [0.9, 1, 0.8], [0, 0, 0]).rotation.set(Math.PI / 2, 0, side * -Math.PI / 2, 'ZXY');
  return g;
}

export function flap(model, t, speed = 14, size = 0.55) {
  for (const [w, s] of model.userData.wings) w.rotation.z = s * Math.sin(t * speed) * size;
}

// A name that floats over a friend's jet.
export function makeLabel(text, colour) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = "44px 'Lilita One', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 11; g.strokeStyle = '#16123a'; g.strokeText(text, 128, 34, 244);
  g.fillStyle = colour; g.fillText(text, 128, 34, 244);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, fog: false }));
  s.scale.set(5, 1.25, 1);
  return s;
}
