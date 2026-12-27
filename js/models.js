// Every jet, creature, obstacle and pick-up is built here from shapes. Things face away from the camera (-z).
import * as THREE from '../vendor/three.min.js';
import { Kit, SHAPE as S, BOULDERS, COLUMNS, assemble, material, lathe, wing, bent, plate } from './kit.js';
import { glowDot, texture } from './textures.js';
import { RADIUS, RAMP, middle } from './tunnel.js';
import { palmTop, onlyUnderground } from './world.js';

const PI = Math.PI, both = [-1, 1];
const glowMats = new Map();
export function glowMat(color, power = 1.6, opacity = 1) {
  const key = color + power + opacity;
  if (!glowMats.has(key)) glowMats.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), transparent: opacity < 1, opacity, depthWrite: opacity === 1 }));
  return glowMats.get(key);
}
const flameGeo = new THREE.ConeGeometry(0.5, 1, 12, 4, true).translate(0, 0.5, 0).rotateX(PI / 2);

// ---- Jets ----
const JET = {
  night(k) { // a tired old jet: stubby, patched and rusty
    k.add('rust', lathe([[-1.7, 0.3], [-1.62, 0.44], [-0.9, 0.56], [0.4, 0.58], [1.3, 0.46], [1.62, 0.4], [1.55, 0.3]]), '#7f8fd0');
    k.add('chrome', lathe([[-1.8, 0.2], [-1.7, 0.34], [-1.58, 0.42], [-1.5, 0.3]]), '#4a4640');
    k.add('smooth', S.ball, '#0a0a10', [0, 0, -1.6], [0.56, 0.56, 0.3]);
    k.add('glass', S.ball, '#26304a', [0, 0.44, -0.55], [0.55, 0.5, 1]);
    k.add('rust', S.box, '#66729f', [0, 0.52, 0.05], [0.4, 0.2, 0.7]);
    for (const s of both) {
      k.add('rust', wing([s * 0.4, -0.08, -0.55, 1.25], [s * 1.95, -0.02 + (s > 0 ? 0.07 : -0.04), -0.3, 0.95], 0.13), s > 0 ? '#7886c8' : '#6b6a70');
      k.add('rust', wing([s * 0.25, 0.1, 1.0, 0.6], [s * 0.95, 0.12, 1.15, 0.42], 0.12), '#7a5a48');
      k.add('rust', S.tube, '#6d4a38', [s * 1.98, 0, 0.1], [0.24, 0.9, 0.24], [PI / 2, 0, 0]);
    }
    k.add('rust', wing([0, 0.4, 0.85, 0.8], [0.02, 1.15, 1.2, 0.5], 0.13), '#7886c8', [0, 0, 0]);
    k.add('planks', S.box, '#9a7d58', [0.42, 0.3, 0.55], [0.06, 0.34, 0.5], [0, 0, -0.75]);
    k.add('chrome', S.tube, '#59534e', [-0.3, 0.52, 0.7], [0.12, 0.45, 0.12], [0.5, 0, 0.3]);
    return { flames: [[0, 0, 1.5, 0.3]], fire: '#ff9a4a' };
  },
  air(k) { // a slim white racer with long thin wings
    k.add('paint', lathe([[-2.9, 0.01], [-2.5, 0.1], [-1.6, 0.27], [-0.4, 0.38], [0.8, 0.34], [1.8, 0.22], [2.1, 0.18]]), '#f4fbfa');
    k.add('glass', S.ball, '#0e4a44', [0, 0.26, -0.95], [0.4, 0.38, 1.5]);
    for (const s of both) {
      k.add('paint', wing([s * 0.25, 0.02, -0.35, 1.3], [s * 2.75, 0.22, 1.15, 0.34], 0.07), '#eef9f7');
      k.add('paint', wing([s * 2.7, 0.2, 1.12, 0.4], [s * 2.85, 0.75, 1.5, 0.22], 0.08), '#2fe6b4');
      k.add('paint', wing([s * 0.2, 0.08, -1.75, 0.45], [s * 0.95, 0.12, -1.4, 0.2], 0.07), '#2fe6b4');
      k.add('paint', wing([s * 0.3, 0.12, 1.25, 0.85], [s * 0.62, 0.95, 1.85, 0.4], 0.07), '#2fe6b4');
      k.add('glow', S.box, '#2fe6b4', [s * 1.2, 0.13, 0.42], [1.3, 0.015, 0.05], [0, s * -0.54, s * 0.08], { power: 1.8 });
      k.add('smooth', S.ball, '#17303a', [s * 0.33, -0.05, -0.55], [0.2, 0.3, 0.5]);
    }
    return { flames: [[0, 0, 2.05, 0.2]], fire: '#7affdc' };
  },
  wood(k) { // a wooden biplane with a propeller
    k.add('planks', lathe([[-1.75, 0.34], [-1.65, 0.46], [-0.6, 0.48], [0.6, 0.36], [2.0, 0.14], [2.15, 0.02]]), '#c98f55');
    k.add('chrome', lathe([[-1.95, 0.02], [-1.9, 0.14], [-1.75, 0.4], [-1.45, 0.49], [-1.4, 0.46]]), '#d8a24a');
    k.add('smooth', S.tube, '#1c120c', [0, 0.42, -0.1], [0.5, 0.14, 0.6]);
    k.add('skin', S.ball, '#6b3d22', [0, 0.52, 0.1], [0.36, 0.42, 0.3]);
    k.add('glass', plate([[-0.26, 0], [0.26, 0], [0.2, 0.3], [-0.2, 0.3]], 0.03), '#bfd8e0', [0, 0.52, -0.5], 1, [1.1, 0, 0]);
    for (const s of both) {
      k.add('planks', wing([s * 0.02, 1.02, -1.0, 0.95], [s * 2.35, 1.1, -0.95, 0.85], 0.09), '#b9793e');
      k.add('planks', wing([s * 0.3, -0.2, -0.85, 0.9], [s * 2.15, -0.12, -0.8, 0.8], 0.09), '#b9793e');
      for (const x of [0.75, 1.8]) for (const z of [-0.75, -0.3]) k.add('bark', S.tube, '#6e4524', [s * x, 0.44, z], [0.07, 1.2, 0.07]);
      k.add('planks', wing([s * 0.1, 0.06, 1.45, 0.65], [s * 0.95, 0.08, 1.6, 0.42], 0.09), '#e2b679');
      k.add('chrome', S.tube, '#3a3029', [s * 0.55, -0.82, -0.7], [0.5, 0.14, 0.5], [0, 0, PI / 2]);
      k.add('bark', S.tube, '#6e4524', [s * 0.42, -0.52, -0.7], [0.08, 0.65, 0.08], [0, 0, s * 0.4]);
    }
    k.add('planks', wing([0, 0.12, 1.4, 0.75], [0, 0.85, 1.7, 0.42], 0.1), '#e2b679');
    return { flames: [], prop: [0, 0, -1.95] };
  },
  water(k) { // a blue seaplane, part submarine
    k.add('paint', lathe([[-2.2, 0.02], [-2.1, 0.22], [-1.6, 0.44], [-0.6, 0.56], [0.6, 0.5], [1.6, 0.26], [2.0, 0.16]]), '#1668d8');
    k.add('paint', S.ball, '#dff3ff', [0, -0.22, -0.25], [0.86, 0.72, 3.1]);
    k.add('glass', S.ball, '#0c3a5e', [0, 0.32, -1.05], [0.72, 0.62, 1.3]);
    for (const x of [-0.5, 0.5]) for (const z of [-0.15, 0.35, 0.85]) k.add('glow', S.dot, '#9ff4ff', [x * (1.08 - z * 0.12), 0.12, z], 0.17, [0, 0, 0], { power: 1.2 });
    for (const s of both) {
      k.add('paint', wing([s * 0.3, 0.42, -0.55, 1.15], [s * 2.35, 0.5, -0.05, 0.6], 0.1), '#2a86f5');
      k.add('paint', lathe([[-1.35, 0.02], [-1.2, 0.15], [-0.6, 0.25], [0.6, 0.22], [1.2, 0.05]]), '#e9f8ff', [s * 1.35, -0.62, 0.1]);
      k.add('paint', S.box, '#1668d8', [s * 1.35, -0.1, 0.05], [0.09, 0.9, 0.5]);
      k.add('chrome', S.tube, '#7fa6c4', [s * 1.35, 0.5, 0.2], [0.42, 0.9, 0.42], [PI / 2, 0, 0]);
      k.add('paint', wing([s * 0.15, 0.1, 1.35, 0.6], [s * 1.0, 0.3, 1.7, 0.36], 0.09), '#6ff0e0');
    }
    k.add('paint', plate([[0, 0], [0.55, 0.55], [0.75, 1.2], [0.1, 0.95]], 0.07), '#6ff0e0', [0, 0.3, 0.85], 1, [0, 0, PI / 2]);
    return { flames: [[1.35, 0.5, 0.65, 0.2], [-1.35, 0.5, 0.65, 0.2]], fire: '#8ff6ff' };
  },
  fire(k) { // black and orange, wings swept forward, two big engines
    k.add('paint', lathe([[-2.6, 0.01], [-2.0, 0.17], [-1.1, 0.36], [0.4, 0.42], [1.5, 0.34]]), '#231a1c');
    k.add('glass', S.ball, '#7a2a08', [0, 0.3, -0.85], [0.46, 0.42, 1.25]);
    for (const s of both) {
      k.add('paint', wing([s * 0.3, 0, 0.1, 1.35], [s * 2.45, 0.12, -1.05, 0.5], 0.08), '#e8430f');
      k.add('paint', wing([s * 1.35, 0.07, -0.42, 0.5], [s * 2.5, 0.15, -1.1, 0.26], 0.09), '#ffb020');
      k.add('paint', S.box, '#2b2022', [s * 0.5, -0.08, -0.15], [0.44, 0.44, 1.5]);
      k.add('smooth', S.box, '#050505', [s * 0.5, -0.08, -0.92], [0.34, 0.34, 0.05]);
      k.add('chrome', lathe([[0.4, 0.3], [1.3, 0.33], [1.85, 0.27], [1.75, 0.2]]), '#5b4a48', [s * 0.45, -0.02, 0]);
      k.add('glow', S.tube, '#ff5a10', [s * 0.45, -0.02, 1.76], [0.42, 0.05, 0.42], [PI / 2, 0, 0], { power: 3 });
      k.add('paint', wing([s * 0.45, 0.25, 0.75, 0.95], [s * 0.85, 1.1, 1.5, 0.45], 0.08), '#e8430f');
      for (let i = 0; i < 3; i++) k.add('glow', S.cone, '#ff7a12', [s * (0.9 + i * 0.45), 0.12 + i * 0.02, 0.05 - i * 0.28], [0.13, 0.55 - i * 0.08, 0.03], [PI / 2, 0, s * -0.4], { power: 1.7 });
    }
    k.add('glow', S.cone, '#ff9a1f', [0, 0.02, -2.25], [0.2, 0.75, 0.2], [-PI / 2, 0, 0], { power: 1.4 });
    return { flames: [[0.45, 0, 1.75, 0.34], [-0.45, 0, 1.75, 0.34]], fire: '#ff6a14' };
  },
  ice(k) { // clear ice with a rotor on top and icicles below
    k.add('ice', S.ball, '#e6f9ff', [0, 0.02, -0.75], [1.15, 1.1, 1.8]);
    k.add('paint', S.ball, '#f4fcff', [0, -0.12, 0.1], [0.92, 0.75, 1.9]);
    k.add('paint', lathe([[0.4, 0.34], [1.2, 0.18], [2.3, 0.09]]), '#cfefff');
    k.add('chrome', S.tube, '#9fc6da', [0, 0.72, -0.05], [0.16, 0.5, 0.16]);
    for (const s of both) {
      k.add('ice', wing([s * 0.35, -0.02, -0.3, 0.85], [s * 1.75, 0.02, 0.1, 0.4], 0.11), '#a8e6ff');
      for (let i = 0; i < 4; i++) k.add('ice', S.spike, '#c9f3ff', [s * (0.65 + i * 0.34), -0.3 - (i % 2) * 0.05, 0.22], [0.13, 0.5 + (i % 2) * 0.22, 0.13], [PI, 0, 0]);
      k.add('ice', S.gem, '#8fdcff', [s * 1.8, 0.05, 0.25], [0.16, 0.32, 0.36]);
      k.add('chrome', bent([[s * 0.5, -0.75, -1.1], [s * 0.52, -0.82, -0.5], [s * 0.52, -0.82, 0.9]], 0.05, 0.05, 6), '#b9d6e4');
      k.add('chrome', S.tube, '#b9d6e4', [s * 0.45, -0.6, 0.1], [0.06, 0.5, 0.06], [0, 0, s * 0.3]);
      k.add('ice', wing([s * 0.05, 0.05, 1.8, 0.45], [s * 0.6, 0.08, 1.95, 0.28], 0.1), '#a8e6ff');
    }
    k.add('ice', S.gem, '#8fdcff', [0, 0.35, 2.1], [0.07, 0.62, 0.34]);
    for (const [x, y, z] of [[0.2, 0.5, 0.35], [-0.24, 0.48, 0.55], [0, 0.5, 0.75]]) k.add('ice', S.gem, '#bff0ff', [x, y, z], [0.13, 0.32, 0.13], [0.2, 0, x * -1.5]);
    return { flames: [[0, -0.05, 1.1, 0.12]], fire: '#dff8ff', rotor: [0, 0.98, -0.05] };
  },
  magic(k) { // a purple moon-shaped wing with golden stars
    k.add('paint', lathe([[-2.0, 0.01], [-1.6, 0.2], [-0.7, 0.42], [0.4, 0.4], [1.3, 0.14]]), '#7a1fd6');
    k.add('glass', S.ball, '#ff8af0', [0, 0.28, -0.6], [0.55, 0.5, 1.15]);
    for (const s of both) {
      k.add('paint', wing([s * 0.2, 0, -0.95, 1.9], [s * 1.5, 0.05, -0.55, 1.35], 0.1), '#8a2be8');
      k.add('paint', wing([s * 1.5, 0.05, -0.55, 1.35], [s * 2.35, 0.3, -1.15, 0.7], 0.1), '#9d42f5');
      k.add('paint', wing([s * 2.35, 0.3, -1.15, 0.7], [s * 2.55, 0.62, -1.75, 0.12], 0.1), '#ffc93a');
      k.add('chrome', bent([[s * 0.4, 0.1, -0.98], [s * 1.5, 0.1, -0.6], [s * 2.3, 0.34, -1.16], [s * 2.55, 0.62, -1.75]], 0.055, 0.03, 7), '#ffc93a');
      k.add('glow', star(0.24, 0.05), '#ffe27a', [s * 1.25, 0.2, 0.05], 1, [-PI / 2, 0, 0.3], { power: 1.5 });
      k.add('glow', star(0.15, 0.05), '#ff9df2', [s * 1.85, 0.27, -0.25], 1, [-PI / 2, 0, 0], { power: 1.5 });
      k.add('paint', wing([s * 0.2, 0.2, 0.6, 0.7], [s * 0.55, 0.95, 1.15, 0.3], 0.09), '#ffc93a');
    }
    k.add('chrome', S.ring, '#ffc93a', [0, 0, 1.15], [0.62, 0.62, 0.8]);
    k.add('glow', S.ball, '#d77bff', [0, 0, 1.15], 0.5, [0, 0, 0], { power: 2.4 });
    return { flames: [[0, 0, 1.2, 0.3]], fire: '#d46bff', orbs: true };
  },
  dragon(k) { // a real dragon
    k.add('scales', lathe([[-1.2, 0.3], [-0.7, 0.52], [0.1, 0.62], [0.9, 0.46], [1.5, 0.28]]), '#b8141a', [0, 0, 0], 1, [0, 0, 0], { uv: [5, 4] });
    k.add('scales', S.ball, '#e9a52f', [0, -0.2, -0.05], [0.9, 0.86, 2.2], [0, 0, 0], { uv: [3, 2] });
    k.add('scales', bent([[0, 0.05, -0.95], [0, 0.32, -1.45], [0, 0.42, -1.95]], 0.38, 0.28, 14), '#b8141a', [0, 0, 0], 1, [0, 0, 0], { uv: [2, 3] });
    k.add('scales', S.ball, '#c4181c', [0, 0.45, -2.15], [0.68, 0.58, 0.85], [0, 0, 0], { uv: [3, 3] });
    k.add('scales', S.ball, '#c4181c', [0, 0.38, -2.68], [0.44, 0.3, 0.8], [0, 0, 0], { uv: [3, 2] });
    k.add('scales', S.ball, '#8f0f14', [0, 0.18, -2.55], [0.36, 0.16, 0.75], [0.15, 0, 0]);
    k.add('scales', bent([[0, 0, 1.3], [0.12, 0.1, 2.0], [-0.12, 0.2, 2.7], [0.05, 0.42, 3.3]], 0.3, 0.05, 12), '#b8141a', [0, 0, 0], 1, [0, 0, 0], { uv: [5, 2] });
    k.add('chrome', S.gem, '#ffc22e', [0.05, 0.46, 3.4], [0.24, 0.07, 0.4]);
    for (let i = 0; i < 11; i++) k.add('chrome', S.spike, '#ffc22e', [0, 0.66 - Math.max(0, i - 4) * 0.055 - (i < 2 ? 0.02 : 0), -1.55 + i * 0.36], [0.1, 0.42 - Math.abs(i - 4) * 0.03, 0.24], [0.5, 0, 0]);
    for (const s of both) {
      k.add('chrome', bent([[s * 0.2, 0.66, -2.05], [s * 0.36, 0.95, -1.8], [s * 0.42, 1.08, -1.35]], 0.1, 0.02, 8), '#ffd873');
      k.add('chrome', bent([[s * 0.28, 0.4, -1.95], [s * 0.5, 0.46, -1.75], [s * 0.6, 0.56, -1.5]], 0.07, 0.01, 7), '#ffd873');
      k.add('glow', S.dot, '#ffe14a', [s * 0.25, 0.56, -2.42], [0.14, 0.12, 0.18], [0, 0, 0], { power: 2.6 });
      k.add('smooth', S.dot, '#1a0304', [s * 0.28, 0.56, -2.48], [0.05, 0.11, 0.08]);
      for (let i = 0; i < 4; i++) k.add('smooth', S.spike, '#fff6e0', [s * 0.15, 0.24, -2.94 + i * 0.13], [0.05, 0.13, 0.05], [PI, 0, 0]);
      k.add('glow', S.dot, '#ff7a1a', [s * 0.09, 0.45, -3.03], 0.07, [0, 0, 0], { power: 2.5 });
      // wings: long bones with skin stretched between them
      const tips = [[2.75, 0.55, -0.55], [2.55, 0.35, 0.75], [1.75, 0.2, 1.3], [0.8, 0.12, 1.25]], elbow = [1.35, 0.72, -0.75];
      k.add('scales', bent([[s * 0.35, 0.25, -0.45], [s * 0.85, 0.6, -0.7], [s * elbow[0], elbow[1], elbow[2]]], 0.14, 0.09, 9), '#b8141a');
      for (const t of tips) k.add('scales', bent([[s * elbow[0], elbow[1], elbow[2]], [s * (elbow[0] + t[0]) / 2, (elbow[1] + t[1]) / 2 + 0.1, (elbow[2] + t[2]) / 2], [s * t[0], t[1], t[2]]], 0.07, 0.025, 7), '#8f0f14');
      k.add('skin', skin(s, elbow, [...tips, [0.35, 0.1, 0.9]], [0.35, 0.2, -0.35]), '#f08a24');
      k.add('chrome', S.spike, '#ffc22e', [s * elbow[0], elbow[1] + 0.1, elbow[2] - 0.12], [0.1, 0.35, 0.1], [-0.8, 0, 0]);
      for (const z of [0.55]) { k.add('scales', S.limb, '#b8141a', [s * 0.42, -0.42, z], [0.26, 0.28, 0.3], [0.9, 0, 0]); for (let i = -1; i < 2; i++) k.add('chrome', S.spike, '#ffd873', [s * 0.42 + i * 0.09, -0.62, z + 0.32], [0.06, 0.2, 0.06], [2.2, 0, 0]); }
    }
    return { flames: [[0.24, -0.08, 1.2, 0.22], [-0.24, -0.08, 1.2, 0.22]], fire: '#ff5a14' };
  },
  enemy(k) { // the enemy plane
    k.add('paint', lathe([[-2.3, 0.01], [-1.6, 0.24], [-0.4, 0.42], [0.8, 0.4], [1.7, 0.3]]), '#1b1b22');
    k.add('glass', S.ball, '#c80f2e', [0, 0.28, -0.7], [0.45, 0.4, 1.2]);
    for (const s of both) {
      k.add('paint', wing([s * 0.3, 0, -0.5, 1.7], [s * 2.3, -0.1, 0.9, 0.35], 0.08), '#23232c');
      k.add('glow', S.box, '#ff1f3f', [s * 1.35, 0.02, 0.18], [2.3, 0.03, 0.06], [0, s * -0.6, s * -0.05], { power: 2 });
      k.add('paint', wing([s * 0.3, 0.15, 0.8, 0.9], [s * 0.85, 0.95, 1.5, 0.35], 0.08), '#c80f2e');
    }
    return { flames: [[0, 0, 1.65, 0.32]], fire: '#ff2e4d' };
  },
};
function skin(s, elbow, edge, root) { // the stretched skin of a dragon wing
  const pos = [], uv = [], tri = (...v) => { for (const p of v) { pos.push(s * p[0], p[1], p[2]); uv.push(p[0], p[2]); } };
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i], b = edge[i + 1], n = 5;
    const at = (t) => { const k = Math.sin(t * PI) * 0.24; return [0, 1, 2].map((j) => { const m = a[j] + (b[j] - a[j]) * t; return m + (elbow[j] - m) * k; }); };
    for (let j = 0; j < n; j++) { const p = at(j / n), q = at((j + 1) / n); tri(elbow, p, q); tri(elbow, q, p); }
  }
  const l = edge.at(-1); tri(elbow, l, root); tri(elbow, root, l);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
function star(r, thick) {
  const sh = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.45 : r, a = PI / 2 + i * PI / 5; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelSize: r * 0.07, bevelThickness: r * 0.08, bevelSegments: 3 });
  return g.translate(0, 0, -thick / 2);
}

const jetCache = {};
export function makeJet(jet) {
  const c = (jetCache[jet.id] ||= (() => { const k = new Kit(), info = JET[jet.id](k); return { baked: k.bake(), info }; })());
  const g = assemble(c.baked), { info } = c;
  g.userData.flames = info.flames.map(([x, y, z, r]) => {
    const f = new THREE.Group();
    f.add(new THREE.Mesh(flameGeo, glowMat(info.fire, 2.2, 0.55)), new THREE.Mesh(flameGeo, glowMat('#fff3d0', 2.6, 0.9)));
    f.children[1].scale.set(0.5, 0.5, 0.55);
    f.position.set(x, y, z); f.userData.r = r * 2;
    g.add(f);
    return f;
  });
  if (info.prop) {
    const p = new Kit().add('planks', S.box, '#8a5a30', [0, 0, 0], [2.1, 0.2, 0.06]).add('chrome', S.cone, '#d8a24a', [0, 0, -0.12], [0.3, 0.35, 0.3], [-PI / 2, 0, 0]).build();
    p.position.fromArray(info.prop); g.add(p); g.userData.prop = p;
  }
  if (info.rotor) {
    const p = new Kit().add('ice', S.box, '#dff7ff', [0, 0, 0], [4.6, 0.04, 0.26]).add('ice', S.box, '#dff7ff', [0, 0.02, 0], [0.26, 0.04, 4.6]).add('chrome', S.dot, '#9fc6da', [0, 0.04, 0], 0.3).build();
    p.position.fromArray(info.rotor); g.add(p); g.userData.rotor = p;
  }
  if (info.orbs) {
    const p = new THREE.Group();
    for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(S.dot, glowMat(['#ffe27a', '#ff9df2', '#8df0ff'][i], 2.2)); o.scale.setScalar(0.2); o.position.set(Math.cos(i * 2.1) * 1, Math.sin(i * 2.1) * 1, 1.1); p.add(o); }
    g.add(p); g.userData.orbs = p;
  }
  return g;
}
export function runJet(jet, time, dt, boost, hovering) { // flames, propellers and so on
  for (const f of jet.userData.flames) { const r = f.userData.r, n = 0.85 + Math.random() * 0.3; f.scale.set(r, r, r * (boost ? 6 : 2.7) * n); }
  if (jet.userData.prop) jet.userData.prop.rotation.z += dt * 34;
  if (jet.userData.rotor) jet.userData.rotor.rotation.y += dt * (hovering ? 36 : 18);
  if (jet.userData.orbs) jet.userData.orbs.rotation.z += dt * 2.6;
}

// ---- Creatures ----
// Bodies: size, head [x, y, z, size], face [y, z], top of head, side, back, eye gap
const BODY = {
  round: { s: [1.5, 1.42, 1.4], face: [0.16, -0.62], top: 0.66, side: 0.7, back: 0.64, gap: 0.27 },
  egg: { s: [1.25, 1.75, 1.2], face: [0.36, -0.53], top: 0.84, side: 0.58, back: 0.52, gap: 0.24 },
  cube: { s: [1.32, 1.28, 1.24], face: [0.14, -0.6], top: 0.62, side: 0.66, back: 0.62, gap: 0.28 },
  star: { s: [1.05, 1.05, 0.8], face: [0.06, -0.38], top: 0.95, side: 0.5, back: 0.36, gap: 0.2 },
  long: { s: [0.95, 0.95, 1.2], head: [0, 0.32, -0.9, 1.05], face: [0.42, -1.36], top: 0.8, side: 0.42, back: 1.7, gap: 0.24 },
  bird: { s: [1.15, 1.12, 1.6], head: [0, 0.58, -0.68, 0.94], face: [0.68, -1.1], top: 1.02, side: 0.5, back: 0.75, gap: 0.22 },
  quad: { s: [1.05, 0.98, 1.75], head: [0, 0.55, -0.95, 1.1], face: [0.6, -1.44], top: 1.06, side: 0.5, back: 0.84, gap: 0.26 },
  shell: { s: [1.7, 1.15, 1.8], head: [0, 0, -1.08, 0.92], face: [0.08, -1.49], top: 0.42, side: 0.82, back: 0.88, gap: 0.22 },
};
// Some creatures change their whole body as they grow.
const GROWS = { round: ['round', 'egg', 'quad', 'quad'], cube: ['cube', 'cube', 'quad', 'quad'], egg: ['egg', 'egg', 'egg', 'egg'] };
const cubeGeo = (() => { // a cube with soft corners
  const g = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = v.clone().normalize().multiplyScalar(0.66); v.lerp(r, 0.3); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
})();
const shift = (hex, h, s, l) => '#' + new THREE.Color(hex).offsetHSL(h, s, l).getHexString();

function buildCreature(c, form) {
  const k = new Kit(), wings = [];
  const type = GROWS[c.body]?.[form] || c.body, b = BODY[type];
  const c1 = [c.c1, shift(c.c1, 0.01, 0.06, -0.05), shift(c.c1, 0.03, 0.1, -0.1), shift(c.c1, -0.03, 0.12, -0.14)][form];
  const c2 = [c.c2, c.c2, shift(c.c2, 0.02, 0.1, 0), shift(c.c2, -0.02, 0.15, 0.06)][form];
  const belly = shift(c2, 0, 0, 0.06), hide = type === 'shell' || type === 'long' || c.wings === 'bat' ? 'scales' : 'skin';
  const uv = hide === 'scales' ? { uv: [4, 3] } : { uv: [2, 2] };
  const shine = form === 3 ? ['glow', { power: 1.35 }] : form ? ['chrome', {}] : ['skin', {}];
  const bit = (geo, pos, size, turn) => k.add(shine[0], geo, c2, pos, size, turn, shine[1]);
  const [fy, fz] = b.face, hz = b.head ? b.head[2] : 0, hy = b.top;

  // body
  if (type === 'cube') k.add('skin', cubeGeo, c1, [0, 0, 0], b.s, [0, 0, 0], { fade: belly, ...uv });
  else if (type === 'star') {
    k.add('skin', S.ball, c1, [0, 0, 0], b.s);
    const n = form < 2 ? 5 : form === 2 ? 6 : 8;
    for (let i = 0; i < n; i++) { const a = PI / 2 + i * PI * 2 / n; k.add('skin', S.cone, c1, [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0], [0.62, 1, 0.46], [0, 0, a - PI / 2]); if (form) bit(S.cone, [Math.cos(a + PI / n) * 0.72, Math.sin(a + PI / n) * 0.72, 0.16], [0.3, 0.7 + form * 0.18, 0.24], [0, 0, a + PI / n - PI / 2]); }
  } else if (type === 'long') {
    const n = 5 + form, r = 0.5;
    const pts = Array.from({ length: n }, (_, i) => [Math.sin(i * 1.1) * 0.2, 0.18 - i * 0.03 + Math.sin(i * 1.3) * 0.14, -0.8 + i * (2.6 / (n - 1))]);
    k.add('scales', bent(pts, r, 0.16, 16, 26), c1, [0, 0, 0], 1, [0, 0, 0], { uv: [8, 3] });
    for (let i = 1; i < n; i++) k.add('skin', S.ball, belly, [pts[i][0], pts[i][1] - 0.13, pts[i][2]], [0.7 - i * 0.07, 0.6 - i * 0.05, 0.5]);
  } else k.add(hide, S.ball, c1, [0, 0, 0], b.s, [0, 0, 0], { fade: type === 'shell' ? c1 : belly, ...uv });
  if (type === 'round' || type === 'egg') k.add('skin', S.ball, belly, [0, -0.2, -0.15], [b.s[0] * 0.74, b.s[1] * 0.68, b.s[2] * 0.84]);
  if (type === 'bird' || type === 'quad') k.add('skin', S.ball, belly, [0, -0.13, -0.14], [b.s[0] * 0.8, b.s[1] * 0.84, b.s[2] * 0.92]);
  if (type === 'shell') {
    k.add('scales', S.ball, c2, [0, 0.16, 0.06], [1.55, 1.2, 1.66], [0, 0, 0], { uv: [3, 2] });
    for (const [x, z] of [[0, 0], [0.42, -0.32], [-0.42, -0.32], [0.42, 0.42], [-0.42, 0.42]]) bit(form > 1 ? S.spike : S.dot, [x, 0.74 - Math.abs(x) * 0.42 + (form > 1 ? 0.12 : 0), z], form > 1 ? [0.26, 0.5, 0.26] : [0.36, 0.16, 0.4], [z * 0.6, 0, -x * 0.8]);
  }
  if (b.head) k.add(hide, S.ball, c1, b.head.slice(0, 3), [b.head[3], b.head[3] * 0.94, b.head[3]], [0, 0, 0], uv);
  if (type === 'quad' && b.head) { k.add('skin', S.ball, belly, [0, fy - 0.2, fz + 0.12], [0.5, 0.36, 0.42]); k.add('smooth', S.dot, '#1b1420', [0, fy - 0.1, fz - 0.09], [0.15, 0.1, 0.08]); }

  // legs, feet and arms
  if (type === 'quad' || type === 'shell') {
    const w = type === 'shell' ? 0.62 : 0.36;
    for (const s of both) for (const z of [-0.52, 0.55]) {
      k.add(hide, S.limb, c1, [s * w, -0.56, z], [0.34 + form * 0.03, 0.34, 0.36]);
      k.add('skin', S.ball, belly, [s * w, -0.88, z - 0.07], [0.42, 0.26, 0.5]);
      if (form) for (let i = -1; i < 2; i++) k.add('smooth', S.spike, '#f6efe0', [s * w + i * 0.11, -0.9, z - 0.32], [0.07, 0.17, 0.07], [-PI / 2, 0, 0]);
    }
  } else if (type !== 'long' && type !== 'star') {
    for (const s of both) {
      k.add('skin', S.ball, belly, [s * 0.32, -b.s[1] / 2 - 0.04, -0.18], [0.44, 0.28, 0.62]);
      if (type !== 'bird' && (form || type === 'egg')) k.add('skin', S.limb, c1, [s * (b.side + 0.06), -0.12, -0.24], [0.24, 0.26 + form * 0.03, 0.24], [0.7, 0, s * 0.6]);
    }
  }

  // face: shiny eyes that look at you
  const es = [1, 0.92, 0.84, 0.84][form], iris = form === 3 ? c2 : shift(c.c2, 0, 0.1, -0.12);
  for (const s of both) {
    const x = s * b.gap, y = fy + 0.08;
    k.add('eye', S.ball, '#ffffff', [x, y, fz + 0.07], [0.4 * es, 0.46 * es, 0.26]);
    k.add('eye', S.ball, iris, [x * 0.96, y, fz - 0.015], [0.27 * es, 0.33 * es, 0.14]);
    k.add('eye', S.ball, '#08060c', [x * 0.95, y, fz - 0.05], [0.16 * es, 0.23 * es, 0.1]);
    k.add('eye', S.dot, '#ffffff', [x * 0.95 + 0.05, y + 0.07, fz - 0.095], 0.07);
    if (form) k.add('eye', S.limb, shift(c1, 0, 0, -0.18), [x, y + 0.23 * es, fz + 0.0], [0.07, 0.17, 0.09], [0, 0, PI / 2 + s * (0.2 + form * 0.12)]);
    else k.add('skin', S.ball, '#ff93a6', [s * (b.gap + 0.19), fy - 0.15, fz + 0.12], [0.18, 0.11, 0.1]);
  }
  if (type === 'bird') { k.add('smooth', S.cone, '#ffab2b', [0, fy - 0.12, fz - 0.17], [0.27, 0.46 + form * 0.08, 0.22], [-PI / 2, 0, 0]); k.add('smooth', S.cone, '#e08a17', [0, fy - 0.2, fz - 0.08], [0.2, 0.3, 0.12], [-PI / 2, 0, 0]); }
  else {
    k.add('eye', bent([[-0.12, fy - 0.17, fz + 0.02], [0, fy - 0.24, fz - 0.03], [0.12, fy - 0.17, fz + 0.02]], 0.022, 0.022, 6, 8), '#2a0f1c');
    if (form > 1) for (const s of both) k.add('eye', S.spike, '#fffaf0', [s * 0.1, fy - 0.26, fz], [0.06, 0.15, 0.06], [PI, 0, 0]);
  }

  // ears, horns and crests get bigger with each form
  const big = 1 + form * 0.28;
  for (const s of both) {
    if (c.ears === 'point') { k.add('skin', S.cone, c1, [s * 0.35, hy + 0.12 * big, hz], [0.4, 0.75 * big, 0.24], [0, 0, -s * 0.3]); k.add('skin', S.cone, belly, [s * 0.35, hy + 0.09 * big, hz - 0.07], [0.22, 0.54 * big, 0.17], [0, 0, -s * 0.3]); }
    if (c.ears === 'floppy') k.add('skin', S.ball, c2, [s * (b.head ? 0.56 : b.side), hy - 0.3, hz], [0.27, 0.85 * big, 0.46], [0, 0, s * 0.38]);
    if (c.ears === 'horn') bit(bent([[0, 0, 0], [s * 0.12, 0.3 * big, 0.02], [s * 0.1, 0.62 * big, 0.2]], 0.13, 0.02, 9), [s * 0.3, hy - 0.08, hz], 1);
    if (c.ears === 'antenna') { k.add('smooth', bent([[0, 0, 0], [s * 0.08, 0.3, 0], [s * 0.26, 0.55 * big, -0.08]], 0.035, 0.025, 6), shift(c1, 0, 0, -0.15), [s * 0.2, hy - 0.05, hz]); k.add('glow', S.dot, c2, [s * 0.46, hy - 0.05 + 0.55 * big, hz - 0.08], 0.2 + form * 0.03, [0, 0, 0], { power: 1.2 + form * 0.4 }); }
    if (form > 1 && c.ears !== 'horn') bit(S.cone, [s * 0.5, hy - 0.05, hz + 0.16], [0.16, 0.45 + form * 0.12, 0.16], [0.5, 0, -s * 0.9]);
  }
  if (c.ears === 'leaf') for (const r of form > 1 ? [-1, -0.5, 0, 0.5, 1] : [-0.6, 0, 0.6]) k.add('skin', S.gem, r ? c2 : shift(c2, 0, 0, 0.08), [r * 0.52, hy + 0.2 * big - Math.abs(r) * 0.1, hz], [0.16, 0.45 * big, 0.06], [0, 0, -r]);
  if (c.ears === 'crest') for (let i = 0; i < 3 + form; i++) bit(S.cone, [0, hy + 0.14 - i * i * 0.025, hz - 0.2 + i * 0.22], [0.13, (0.62 - i * 0.06) * big, 0.3], [0.5 + i * 0.12, 0, 0]);

  // back spikes, shoulders, mane, crown and halo for the grown-up forms
  if (form > 0 && type !== 'star' && type !== 'shell') for (let i = 0; i < 2 + form; i++) bit(S.spike, [0, (type === 'long' ? 0.62 : b.s[1] / 2 + 0.08) - i * i * 0.02, (type === 'long' ? 0 : -0.15) + i * 0.3], [0.2, 0.42 + form * 0.07, 0.3], [0.55, 0, 0]);
  if (form > 1) for (const s of both) { k.add('chrome', S.ball, c2, [s * (b.side + 0.02), 0.2, -0.2], [0.34, 0.42, 0.5]); bit(S.spike, [s * (b.side + 0.22), 0.32, -0.2], [0.18, 0.45, 0.18], [0, 0, -s * 1]); }
  if (form > 1 && b.head) for (let i = 0; i < 11; i++) { const a = -0.5 + i * (PI + 1) / 10, r = b.head[3] * 0.52; k.add('skin', S.cone, form === 3 ? c2 : shift(c1, 0.02, 0, -0.1), [Math.cos(a) * r, b.head[1] + Math.sin(a) * r, hz + 0.24], [0.26, 0.62, 0.2], [0.55, 0, a - PI / 2]); }
  if (form === 3) {
    k.add('chrome', S.ring, '#ffd257', [0, hy + 0.1, hz], [0.36, 0.36, 0.5], [PI / 2, 0, 0]);
    for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; k.add('chrome', S.cone, '#ffd257', [Math.cos(a) * 0.36, hy + 0.25, hz + Math.sin(a) * 0.36], [0.13, i % 2 ? 0.3 : 0.42, 0.1]); }
    k.add('glow', S.gem, c2, [0, b.head ? -0.02 : -0.32, b.head ? -b.s[2] / 2 + 0.02 : -b.s[2] / 2], [0.16, 0.22, 0.1], [0, 0, 0], { power: 2.2 });
  }

  // tail
  const tz = b.back, tl = 1 + form * 0.22;
  if (c.tail === 'thin') { k.add('skin', bent([[0, 0, 0], [0.1, 0.2, 0.4 * tl], [-0.1, 0.55, 0.75 * tl]], 0.1, 0.05, 8), c1, [0, 0.05, tz - 0.1]); bit(form > 1 ? S.gem : S.ball, [-0.1, 0.62, tz + 0.7 * tl], form > 1 ? [0.16, 0.26, 0.16] : 0.28); }
  if (c.tail === 'puff') { k.add('skin', BOULDERS[2], c2, [0, 0.12, tz + 0.22], 0.36 * tl); if (form > 1) for (const s of both) k.add('skin', BOULDERS[1], c2, [s * 0.4, 0.05, tz + 0.2], 0.27 * tl); }
  if (c.tail === 'spike') for (let i = 0; i < 3 + form; i++) bit(S.spike, [0, 0.1 + i * 0.04, tz + i * 0.22], [0.36 - i * 0.05, 0.42, 0.36 - i * 0.05], [PI / 2, 0, 0]);
  if (c.tail === 'flame') { k.add('glow', S.cone, '#ff5a10', [0, 0.25, tz + 0.4], [0.42 * tl, 1.1 * tl, 0.42 * tl], [1.15, 0, 0], { power: 1.8 }); k.add('glow', S.cone, '#ffd23f', [0, 0.2, tz + 0.28], [0.25 * tl, 0.75 * tl, 0.46 * tl], [1.15, 0, 0], { power: 2.2 }); }
  if (c.tail === 'fin') for (const s of both) bit(S.gem, [s * 0.24 * tl, 0.1, tz + 0.32], [0.17 * tl, 0.06, 0.52 * tl], [0, s * 0.55, 0]);

  // wings: some creatures have them from the start, everyone has them in the last form
  const wt = c.wings !== 'none' ? c.wings : type === 'bird' ? 'feather' : form === 3 ? (c.tail === 'puff' || c.ears === 'leaf' ? 'feather' : 'bat') : null;
  const w = [0.75, 0.95, 1.15, 1.35][form] * (c.wings === 'none' ? 0.85 : 1);
  if (wt) for (const s of both) {
    const wk = new Kit();
    if (wt === 'bat') {
      const e = [0.75, 0.4, -0.3], tips = [[1.7, 0.35, -0.15], [1.45, 0.1, 0.65], [0.8, 0, 0.8]];
      wk.add('scales', bent([[0, 0, 0], [s * 0.4, 0.28, -0.2], [s * e[0], e[1], e[2]]], 0.09, 0.06, 7), c1);
      for (const t of tips) wk.add('scales', bent([[s * e[0], e[1], e[2]], [s * (e[0] + t[0]) / 2, (e[1] + t[1]) / 2 + 0.05, (e[2] + t[2]) / 2], [s * t[0], t[1], t[2]]], 0.045, 0.015, 6), c1);
      wk.add('skin', skin(s, e, [...tips, [0.05, 0, 0.5]], [0.05, 0, 0]), c2);
    } else if (wt === 'feather') {
      wk.add('skin', S.ball, c1, [s * 0.45, 0.03, -0.12], [1.0, 0.2, 0.34], [0, s * 0.1, 0]);
      for (let i = 0; i < 6; i++) wk.add('skin', S.ball, i % 2 ? c2 : shift(c2, 0, 0, -0.06), [s * (0.32 + i * 0.2), -0.02 - i * 0.004, 0.2 - i * 0.045], [0.26, 0.05, 0.86 - i * 0.04], [0, s * (0.12 + i * 0.13), 0]);
    } else for (const [z, l] of [[-0.05, 1.3], [0.35, 0.95]]) wk.add('ice', S.ball, shift(c2, 0, 0, 0.25), [s * l * 0.52, 0.12, z], [l, 0.03, 0.46], [0, -s * z * 0.9, s * 0.25]);
    wings.push([wk.bake(), [s * b.side * 0.8, 0.22, 0.1], s, w]);
  }
  // where a person sits: on its back behind the head, or on top if it is all head
  const seat = { long: [0.62, -0.25], quad: [0.5, 0.1], bird: [0.55, 0.22], shell: [0.78, 0.1], star: [0.95, 0.12], cube: [0.64, 0.3], round: [0.62, 0.32], egg: [0.76, 0.3] }[type];
  return { baked: k.bake(), wings, seat, size: [1, 1.1, 1.2, 1.3][form] };
}
const creatureCache = new Map();
export function makeCreature(c, form) {
  const key = c.id * 4 + form;
  if (!creatureCache.has(key)) creatureCache.set(key, buildCreature(c, form));
  const { baked, wings, seat, size } = creatureCache.get(key), root = new THREE.Group(), g = assemble(baked);
  g.scale.setScalar(size);
  root.add(g);
  root.userData.seat = seat.map((v) => v * size);
  root.userData.wings = wings.map(([w, at, s, k]) => { const m = assemble(w); m.position.fromArray(at); m.scale.setScalar(k); g.add(m); return [m, s]; });
  return root;
}

// ---- The person who rides the creatures ----
// Sits at 0,0,0 facing forwards. The sleeves match the colour of your jet.
const personCache = {};
const SKIN = '#ffcfae', HAIR = '#e9bd55', BROW = '#a67c33', SHIRT = '#f6f1e4';
// How wide the body is at each height
const TORSO = [[0.001, 0], [0.15, 0.01], [0.155, 0.1], [0.14, 0.18], [0.165, 0.32], [0.185, 0.43], [0.165, 0.51], [0.1, 0.565], [0.055, 0.585]];
// A curved patch that sits just outside the shirt, for the picture. from: which way it faces
function patch(from) {
  const lo = 0.085, hi = 0.45, half = 1.3, at = (y) => { const i = TORSO.findIndex((t) => t[1] >= y), [r0, y0] = TORSO[i - 1], [r1, y1] = TORSO[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); };
  const points = Array.from({ length: 13 }, (_, i) => { const y = lo + (hi - lo) * i / 12; return new THREE.Vector2(at(y) + 0.005, y); });
  const g = new THREE.LatheGeometry(points, 24, from - half, half * 2);
  g.scale(1.12, 1, 0.74);
  return g;
}
const patches = [];
export function makePerson(jacket, print) {
  const baked = (personCache[jacket] ||= (() => {
    const cloth = { uv: [6, 6] }, dark = shift(jacket, 0, -0.1, -0.16), jeans = '#2c4468';
    const body = new Kit(), head = new Kit();
    // t-shirt: narrow waist, wide shoulders, flatter from front to back
    const torso = new THREE.LatheGeometry(TORSO.map(([r, y]) => new THREE.Vector2(r, y)), 44);
    body.add('skin', torso, SHIRT, [0, 0, 0], [1.12, 1, 0.74], [0, 0, 0], cloth);
    body.add('skin', S.ring, shift(SHIRT, 0, 0, -0.08), [0, 0.05, 0], [0.163, 0.112, 0.28], [PI / 2, 0, 0]); // hem
    body.add('skin', S.fatRing, dark, [0, 0.575, 0.005], [0.075, 0.07, 0.11], [PI / 2 - 0.15, 0, 0]); // collar
    body.add('person', S.tube, SKIN, [0, 0.61, 0], [0.105, 0.13, 0.11]);
    for (const s of both) {
      body.add('skin', S.ball, jacket, [s * 0.185, 0.485, 0], [0.17, 0.16, 0.16], [0, 0, 0], cloth);
      body.add('skin', bent([[s * 0.2, 0.48, 0], [s * 0.255, 0.4, -0.018], [s * 0.281, 0.335, -0.037]], 0.079, 0.076, 10), jacket, [0, 0, 0], 1, [0, 0, 0], cloth); // short sleeves
      body.add('person', bent([[s * 0.2, 0.48, 0], [s * 0.285, 0.3, -0.05], [s * 0.27, 0.215, -0.17]], 0.06, 0.05, 12), SKIN);
      body.add('person', bent([[s * 0.272, 0.22, -0.16], [s * 0.21, 0.18, -0.3], [s * 0.118, 0.163, -0.425]], 0.051, 0.034, 12), SKIN);
      body.add('person', S.ball, SKIN, [s * 0.108, 0.162, -0.44], [0.075, 0.06, 0.1], [0, s * 0.6, 0]);
      for (let i = 0; i < 4; i++) body.add('person', S.limb, SKIN, [s * (0.128 - i * 0.022), 0.137, -0.478 - i * 0.004], [0.021, 0.026, 0.021], [0.9, 0, 0]);
      body.add('skin', S.ball, jeans, [s * 0.085, 0.03, 0.02], [0.2, 0.18, 0.23], [0, 0, 0], cloth);
      body.add('skin', bent([[s * 0.09, 0.03, 0], [s * 0.26, 0.045, -0.13], [s * 0.36, -0.01, -0.24]], 0.098, 0.076, 12), jeans, [0, 0, 0], 1, [0, 0, 0], cloth);
      body.add('skin', S.ball, jeans, [s * 0.365, -0.015, -0.245], 0.158, [0, 0, 0], cloth);
      body.add('skin', bent([[s * 0.367, -0.02, -0.24], [s * 0.4, -0.2, -0.17], [s * 0.4, -0.37, -0.1]], 0.076, 0.055, 12), jeans, [0, 0, 0], 1, [0, 0, 0], cloth);
      body.add('smooth', S.tube, '#4a2c1a', [s * 0.4, -0.4, -0.095], [0.125, 0.13, 0.13]);                 // boots
      body.add('smooth', S.ball, '#4a2c1a', [s * 0.405, -0.46, -0.15], [0.12, 0.1, 0.26]);
      body.add('smooth', S.box, '#17120f', [s * 0.405, -0.505, -0.145], [0.105, 0.028, 0.235]);
    }
    // head
    head.add('person', S.ball, SKIN, [0, 0.13, 0], [0.205, 0.265, 0.235]);
    head.add('person', S.ball, SKIN, [0, 0.06, -0.03], [0.155, 0.15, 0.17]);
    head.add('person', S.ball, shift(SKIN, 0, 0, 0.02), [0, 0.105, -0.122], [0.036, 0.055, 0.05]);
    head.add('skin', S.ball, '#d5806f', [0, 0.05, -0.108], [0.066, 0.018, 0.02]);
    for (const s of both) {
      head.add('person', S.ball, SKIN, [s * 0.104, 0.115, 0.008], [0.028, 0.068, 0.046]);
      head.add('eye', S.dot, '#ffffff', [s * 0.042, 0.138, -0.1], [0.042, 0.027, 0.026]);
      head.add('eye', S.dot, '#3a2415', [s * 0.041, 0.138, -0.111], [0.02, 0.022, 0.012]);
      head.add('eye', S.limb, BROW, [s * 0.043, 0.168, -0.106], [0.01, 0.036, 0.012], [0, 0, PI / 2 + s * 0.12]);
    }
    // hair: a cap with lots of locks over it
    head.add('skin', S.ball, HAIR, [0, 0.163, 0.022], [0.226, 0.232, 0.236], [0, 0, 0], { uv: [8, 2] });
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399, u = 0.98 - i / 46 * 1.05, r = Math.sqrt(1 - u * u), front = Math.sin(a) * r < -0.45;
      if (front && u < 0.42) continue; // keep the face clear
      const at = [Math.cos(a) * r * 0.106, 0.165 + u * 0.112, 0.022 + Math.sin(a) * r * 0.112];
      head.add('skin', S.ball, shift(HAIR, 0, 0, (i % 4) * 0.018), at, [0.05, 0.026, 0.092], [Math.sin(a) * r * 0.9 + 0.35, -a * 0.12, Math.cos(a) * 0.8]);
    }
    const scarf = new Kit().add('skin', bent([[0, 0, 0], [0.02, 0.03, 0.16], [-0.03, 0.0, 0.34], [0.03, 0.05, 0.52]], 0.034, 0.05, 8, 14), '#e23a2e', [0, 0, 0], [1.3, 0.45, 1]);
    return [body.bake(), head.bake(), scarf.bake()];
  })());
  const g = assemble(baked[0]), head = assemble(baked[1]), scarf = assemble(baked[2]);
  head.position.set(0, 0.64, -0.012); scarf.position.set(0.03, 0.585, 0.07);
  g.add(head, scarf);
  if (print) for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(patches[i] ||= patch(i * PI), print); m.receiveShadow = true; g.add(m); } // back and front
  g.userData.head = head; g.userData.scarf = scarf;
  g.scale.setScalar(1.45);
  return g;
}
export function movePerson(g, time, turn, climb) { // leans into turns and looks where you are going
  g.rotation.set(-0.3 - climb * 0.15, 0, -turn * 0.28);
  g.position.y = g.userData.seat + Math.sin(time * 9) * 0.015;
  g.userData.head.rotation.set(0.24 + climb * 0.35, -turn * 0.5, turn * 0.12);
  g.userData.scarf.rotation.set(Math.sin(time * 11) * 0.16 + 0.1, Math.sin(time * 8) * 0.25, 0);
}

// Paints a creature one colour (its shape stays the same), or puts its own colours back.
export function paint(model, mat) {
  model.traverse((m) => {
    if (!m.isMesh || m.userData.keep) return;
    m.userData.own ||= m.material;
    m.material = mat || m.userData.own;
  });
}

const birdCache = {};
export function makeBird(color) {
  const c = (birdCache[color] ||= (() => {
    const k = new Kit(), dark = shift(color, 0, -0.05, -0.14);
    k.add('skin', lathe([[-0.95, 0.04], [-0.6, 0.2], [0, 0.38], [0.5, 0.33], [0.8, 0.2]]), color);
    k.add('skin', S.ball, color, [0, 0.22, 0.88], [0.52, 0.5, 0.58]);
    k.add('smooth', S.cone, '#f59a1f', [0, 0.18, 1.3], [0.18, 0.46, 0.16], [PI / 2, 0, 0]);
    for (const s of both) { k.add('eye', S.dot, '#0c0a12', [s * 0.2, 0.3, 1.02], 0.13); k.add('eye', S.dot, '#ffffff', [s * 0.235, 0.33, 1.06], 0.04); }
    for (const a of [-0.3, 0, 0.3]) k.add('skin', S.ball, dark, [Math.sin(a) * 0.35, 0, -1.2], [0.22, 0.05, 0.8], [0, -a, 0]);
    const w = both.map((s) => {
      const wk = new Kit();
      wk.add('skin', S.ball, color, [s * 0.65, 0.02, 0.12], [1.35, 0.14, 0.36]);
      for (let i = 0; i < 8; i++) wk.add('skin', S.ball, i > 4 ? dark : color, [s * (0.3 + i * 0.2), 0, -0.2 + i * 0.03], [0.24, 0.04, 0.78 - i * 0.03], [0, s * -(0.05 + i * 0.11), 0]);
      return wk.bake();
    });
    return { baked: k.bake(), w };
  })());
  const g = assemble(c.baked);
  g.userData.wings = both.map((s, i) => { const w = assemble(c.w[i]); w.position.set(s * 0.22, 0.12, 0); g.add(w); return [w, s]; });
  return g;
}
export function flap(model, t, speed = 14, size = 0.55) {
  for (const [w, s] of model.userData.wings) w.rotation.z = s * Math.sin(t * speed) * size;
}

const ARROW = plate([[0, -1.5], [1.25, 0], [0.55, 0], [0.55, 1.3], [-0.55, 1.3], [-0.55, 0], [-1.25, 0]].reverse(), 0.3);
const POWER = {
  magnet(k) {
    k.add('smooth', new THREE.TorusGeometry(0.72, 0.27, 16, 28, PI), '#e0141f', [0, 0, 0], 1, [0, 0, PI]);
    for (const s of both) { k.add('smooth', S.tube, '#e0141f', [s * 0.72, 0.28, 0], [0.54, 0.58, 0.54]); k.add('chrome', S.tube, '#f2f4f8', [s * 0.72, 0.78, 0], [0.55, 0.44, 0.55]); k.add('glow', S.gem, '#9fdcff', [s * 0.72, 1.25, 0], [0.09, 0.2, 0.09], [0, 0, 0], { power: 2 }); }
  },
  star(k) { k.add('chrome', star(1.15, 0.3), '#ffc21f'); k.add('glow', star(0.62, 0.52), '#ffe98a', [0, 0, 0], 1, [0, 0, 0], { power: 1.3 }); },
  turbo(k) { k.add('smooth', ARROW, '#ff5a10', [0, 0, 0], 1.05, [0.85, 0, 0]); k.add('glow', ARROW, '#ffd23f', [0, 0.14, 0.12], [0.6, 1, 0.66], [0.85, 0, 0], { power: 1.5 }); },
  shield(k) {
    k.add('ice', new THREE.CylinderGeometry(0.62, 1.05, 0.5, 8), '#9df6ff', [0, 0.5, 0]); k.add('ice', new THREE.ConeGeometry(1.05, 1.35, 8), '#7fe9ff', [0, -0.42, 0], 1, [PI, 0, 0]);
    k.add('glow', S.gem, '#c9fbff', [0, 0, 0], [0.32, 0.5, 0.32], [0, 0, 0], { power: 1.8 });
  },
};
const powerCache = {};
const halo = (color, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.45 })); s.scale.setScalar(size); return s; };
export function makePower(type, color) {
  const g = assemble((powerCache[type] ||= (() => { const k = new Kit(); POWER[type](k); return k.bake(); })()));
  g.add(halo(color, 4.6));
  return g;
}
export function makeOrb(color) { // the catching ball
  const k = new Kit();
  k.add('smooth', S.ball, color, [0, 0, 0], 0.95); k.add('chrome', S.ring, '#ffffff', [0, 0, 0], [0.48, 0.48, 0.7], [PI / 2, 0, 0]);
  k.add('chrome', S.ring, '#ffd257', [0, 0, -0.42], [0.15, 0.15, 0.3]); k.add('glow', S.dot, '#ffffff', [0, 0, -0.44], 0.2, [0, 0, 0], { power: 2.5 });
  const g = k.build(); g.add(halo(color, 2.4));
  return g;
}

// ---- Obstacles ----
const STYLE = {
  jungle: { wall: ['blocks', '#a3a58c'], pillar: ['bark', '#8f7050'], rock: ['rock', '#8b9276'], trim: '#79a83c' },
  desert: { wall: ['blocks', '#d99a62'], pillar: ['strata', '#cf7446'], rock: ['rock', '#c47a4c'], trim: '#e8b04a' },
  island: { wall: ['planks', '#b8936a'], pillar: ['rock', '#9aa0a3'], rock: ['rock', '#8c9296'], trim: '#e8664f' },
};
const coralColors = ['#ff6f7d', '#ff9a4a', '#b86bff', '#ffd05a', '#3fd0b8'];
export function makeBox(b, level) {
  const k = new Kit(), st = STYLE[level.prop], w = b.hx * 2, h = b.hy * 2, z = b.hd * 2, id = Math.abs(Math.round(b.d * 7 + b.x * 3)) % 97;
  const lit = level.night ? ['glow', { power: 1.1 }] : ['smooth', {}];
  if (b.kind === 'coral') {
    const col = coralColors[id % 5];
    k.add('coral', COLUMNS[id % 3], col, [0, 0, 0], [b.hx, h, b.hx]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + id, y = b.hy - 0.4 - (i % 3) * 1.1; k.add('coral', bent([[Math.cos(a) * b.hx * 0.6, y - 0.8, Math.sin(a) * b.hx * 0.6], [Math.cos(a) * b.hx * 1.1, y, Math.sin(a) * b.hx * 1.1], [Math.cos(a) * b.hx * 1.0, y + 0.9, Math.sin(a) * b.hx * 1.0]], 0.24, 0.12, 8, 7), coralColors[(id + i) % 5]); }
    k.add('coral', BOULDERS[id & 3], col, [0, b.hy - 0.2, 0], [b.hx * 1.05, 0.5, b.hx * 1.05]);
    return k.build();
  }
  if (b.kind === 'reef') {
    k.add('rock', S.box, '#6f8580', [0, -0.3, 0], [w, h - 0.6, z]);
    for (let x = -b.hx + 1; x < b.hx; x += 1.9) { k.add('rock', BOULDERS[Math.round(x + id) & 3], '#78908a', [x, b.hy - 0.75, 0], [1.4, 0.75, 1.6]); k.add('coral', BOULDERS[Math.round(x * 3) & 3], coralColors[Math.abs(Math.round(x * 7)) % 5], [x + 0.7, b.hy - 0.4, 0.9], [0.45, 0.4, 0.45]); }
    return k.build();
  }
  if (b.kind === 'rock') {
    const r = b.hx;
    if (level.prop === 'desert' && id % 3 === 0) { // a hot air balloon
      const c = ['#d8323a', '#2f7fd0', '#f2b632', '#7a3fb8'][id % 4], g = new THREE.SphereGeometry(1, 24, 18), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const q = 1 + y * 0.35; p.setXYZ(i, p.getX(i) * q, y * 1.12, p.getZ(i) * q); } }
      g.computeVertexNormals();
      k.add('skin', g, c, [0, r * 0.1, 0], [r, r * 0.95, r]);
      for (let i = 0; i < 6; i++) k.add('skin', new THREE.TorusGeometry(1, 0.035, 6, 30), '#fff2d8', [0, r * 0.1, 0], [r * 1.01, r * 0.95, r], [0, i * PI / 6, 0]);
      k.add('planks', S.box, '#8a5a30', [0, -r * 1.5, 0], [r * 0.5, r * 0.36, r * 0.5]);
      for (const s of both) for (const q of both) k.add('bark', bent([[s * r * 0.4, -r * 0.8, q * r * 0.4], [s * r * 0.3, -r * 1.1, q * r * 0.3], [s * r * 0.23, -r * 1.4, q * r * 0.23]], 0.03, 0.03, 5, 3), '#6e4a28');
      return k.build();
    }
    k.add(st.rock[0], BOULDERS[id & 3], st.rock[1], [0, 0, 0], r * 1.05, [0, id, 0]);
    if (level.prop === 'jungle') { // a mossy boulder hanging on vines
      k.add('skin', BOULDERS[(id + 1) & 3], '#5f8f34', [0, r * 0.32, 0], [r * 0.98, r * 0.8, r * 0.98], [0, id, 0], { uv: [3, 3] });
      for (const s of both) k.add('bark', bent([[s * r * 0.5, r * 0.6, 0], [s * r * 0.2, r + 4, 0.1], [s * 0.1, 27 - b.y, 0]], 0.09, 0.07, 6, 8), '#5d7a35');
      for (let i = 0; i < 4; i++) k.add('leaf', S.card, '#5d9a35', [Math.cos(i * 1.6) * r * 0.7, r * 0.55, Math.sin(i * 1.6) * r * 0.7], [r * 1.1, r * 1.1, 1], [-0.7, i * 1.6, 0]);
    } else if (level.prop === 'island') { // a sea rock covered in shells and spikes
      for (let i = 0; i < 14; i++) { const u = 1 - (i + 0.5) / 7, a = i * 2.4, q = Math.sqrt(1 - u * u), dir = new THREE.Vector3(Math.cos(a) * q, u, Math.sin(a) * q), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); k.add(lit[0], S.cone, st.trim, dir.multiplyScalar(r * 1.08).toArray(), [r * 0.2, r * 0.55, r * 0.2], [e.x, e.y, e.z], lit[1]); }
    }
    return k.build();
  }
  if (b.kind === 'pillar') {
    const top = b.y + b.hy < 20;
    if (level.prop === 'jungle') {
      k.add('bark', COLUMNS[id % 3], st.pillar[1], [0, 0, 0], [b.hx * 1.02, h, b.hx * 1.02], [0, id, 0], { uv: [3, h / 7] });
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + id, y = 9.4 - b.hy; k.add('bark', bent([[Math.cos(a) * b.hx * 0.6, y + 4.5, Math.sin(a) * b.hx * 0.6], [Math.cos(a) * b.hx * 1.1, y + 1.5, Math.sin(a) * b.hx * 1.1], [Math.cos(a) * b.hx * 1.7, y - 1, Math.sin(a) * b.hx * 1.7]], 0.5, 0.25, 7, 6), st.pillar[1], [0, 0, 0], 1, [0, 0, 0], { uv: [2, 1] }); }
      k.add('leaf', bent(Array.from({ length: 16 }, (_, i) => [Math.cos(i * 0.9 + id) * b.hx * 1.04, 10.5 - b.hy + i * (h - 11) / 16, Math.sin(i * 0.9 + id) * b.hx * 1.04]), 0.13, 0.1, 5, 60), '#5f9a35');
      for (let i = 0; i < 9; i++) { const a = i * 0.9 + id; k.add('leaf', S.card, i % 2 ? '#5f9a35' : '#4a7f2a', [Math.cos(a) * b.hx * 1.12, 11 - b.hy + i * (h - 12) / 9, Math.sin(a) * b.hx * 1.12], 1.5, [0, -a + PI / 2, i]); }
      if (top) { k.add('planks', S.tube, '#c79a62', [0, b.hy, 0], [b.hx * 1.7, 0.1, b.hx * 1.7]); }
    } else {
      k.add(st.pillar[0], COLUMNS[id % 3], st.pillar[1], [0, 0, 0], [b.hx * 1.05, h, b.hx * 1.05], [0, id, 0]);
      if (top) k.add(st.pillar[0], BOULDERS[id & 3], st.pillar[1], [0, b.hy - 0.2, 0], [b.hx * 1.02, 0.9, b.hx * 1.02]);
      k.add(st.pillar[0], BOULDERS[(id + 1) & 3], st.pillar[1], [b.hx * 0.6, 10 - b.hy, 0.3], [b.hx * 0.9, 1.1, b.hx * 0.9]);
      if (level.prop === 'island' && top) palmTop(k, 0, b.hy + 0.3, 0, 2.4, () => (id % 7) / 7, ['#6aa03a', '#85b84a', '#558a33']);
    }
    return k.build();
  }
  if (b.kind === 'slider') { // a moving stone tower with lit bands
    k.add('blocks', S.box, st.wall[1], [0, 0, 0], [w * 0.94, h, z * 0.94]);
    for (let y = 11 - b.hy; y < b.hy; y += 3.4) { k.add('chrome', S.box, '#d8a24a', [0, y, 0], [w * 1.04, 0.5, z * 1.04]); for (const s of both) k.add('glow', S.gem, st.trim, [s * w * 0.27, y, z * 0.52], [0.26, 0.26, 0.12], [0, 0, 0], { power: 1.8 }); }
    return k.build();
  }
  // walls: blocks or planks, with a rounded edge where you fly past
  k.add(st.wall[0], S.box, st.wall[1], [0, 0, 0], [w, h, z]);
  const edge = (x, y, len, upright) => {
    k.add(st.wall[0] === 'planks' ? 'bark' : 'blocks', S.tube, shift(st.wall[1], 0, 0.02, 0.05), [x, y, 0], [0.75, len, z + 0.55], [0, 0, upright ? 0 : PI / 2]);
    k.add(lit[0], S.box, st.trim, [x, y, z / 2 + 0.3], upright ? [0.26, len, 0.1] : [len, 0.26, 0.1], [0, 0, 0], lit[1]);
  };
  if (b.trim === 'top') edge(0, b.hy - 0.3, w, false);
  if (b.trim === 'bottom') edge(0, -b.hy + 0.3, w, false);
  if (b.hole) edge((b.trim === 'left' ? -1 : 1) * (b.hx - 0.3), (b.hole[0] + b.hole[1]) / 2 - b.y, b.hole[1] - b.hole[0] + 0.8, true);
  if (w > 12 && level.prop !== 'island') for (const s of both) { // carved supports at both ends
    k.add('blocks', S.box, shift(st.wall[1], 0, 0, -0.05), [s * (b.hx - 1.6), 0, 0], [2, h * 0.998, z + 0.7]);
  }
  if (level.prop === 'island') for (let x = -b.hx + 1; x < b.hx; x += 4.2) k.add('bark', S.tube, '#8a6f52', [x, 0, z / 2 + 0.05], [0.6, h * 0.996, 0.6], [0, 0, 0], { uv: [2, h / 5] });
  if (level.prop === 'jungle') for (let i = 0; i < w / 1.7; i++) { // leaves growing over the stones
    const x = -b.hx + 0.6 + i * 1.7, y = b.trim === 'top' ? b.hy - 0.7 - (i * 7 % 3) * 0.5 : b.trim === 'bottom' ? -b.hy + 1.5 + (i * 7 % 5) : (i * 5 % 9) / 9 * h - b.hy;
    k.add('leaf', S.card, i % 2 ? '#5b9433' : '#477a28', [x, y, z / 2 + 0.36], [1.9, 1.9, 1], [-0.25, 0, i * 1.3]);
  }
  return k.build();
}

// Glowing arrows that point into a path.
export function makeSign(side) {
  const k = new Kit();
  for (let i = 0; i < 3; i++) k.add('glow', plate([[-0.9, -1.1], [0.1, -1.1], [0.95, 0], [0.1, 1.1], [-0.9, 1.1], [-0.05, 0]].map(([x, z]) => [x * side, z])[side > 0 ? 'slice' : 'reverse'](), 0.2), '#ffd23f', [side * i * 1.9, 0, 0], 1.1, [PI / 2, 0, 0], { power: 1.5 });
  return k.build();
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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
  s.scale.set(2.8, 0.7, 1);
  return s;
}
export { material };

// ---- Tunnels ----
let caveMat;
const GEMS = ['#b04dff', '#5fe0ff', '#ff6ad5', '#8dff6a'];
export function makeTunnel(t) {
  const g = new THREE.Group(), SIDES = 18, pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), end = t.to;
  if (!caveMat) { const r = texture('rock'); caveMat = onlyUnderground(new THREE.MeshStandardMaterial({ map: r.map, normalMap: r.normalMap, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: '#4a2a6a', emissiveIntensity: 0.6 })); }
  const bump = (a, d) => 1 + Math.sin(a * 3 + d * 0.31) * 0.035 + Math.sin(a * 5 - d * 0.17) * 0.03;
  let rows = 0;
  for (let d = t.from; ; d = Math.min(end, d + 3)) {
    const at = middle(t, d);
    for (let i = 0; i <= SIDES; i++) {
      const a = i / SIDES * PI * 2, r = RADIUS * bump(i % SIDES / SIDES * PI * 2, d);
      pos.push(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, -d); uv.push(i / SIDES * 6, d / 7);
      c.set('#8b7396').multiplyScalar(0.62 + Math.sin(i * 1.7 + d * 0.23) * 0.13); col.push(c.r, c.g, c.b);
    }
    if (rows++) for (let i = 0; i < SIDES; i++) { const k = (rows - 2) * (SIDES + 1) + i, n = k + SIDES + 1; idx.push(k, k + 1, n, k + 1, n + 1, n); }
    if (d >= end) break;
  }
  if (t.wall) { // solid rock at the end
    const k = pos.length / 3, at = middle(t, end), first = k - SIDES - 1;
    pos.push(at.x, at.y, -end + 1.5); uv.push(3, end / 7); col.push(0.3, 0.2, 0.34);
    for (let i = 0; i < SIDES; i++) idx.push(first + i, first + i + 1, k);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const tube = new THREE.Mesh(geo, caveMat); tube.frustumCulled = false;
  g.add(tube);
  // glowing gems in the walls
  const k = new Kit();
  for (let d = t.from + RAMP, i = 0; d < end - (t.wall ? 0 : RAMP); d += 9, i++) {
    const a = i * 2.4, at = middle(t, d), x = at.x + Math.cos(a) * (RADIUS - 0.3), y = at.y + Math.sin(a) * (RADIUS - 0.3);
    for (let j = 0; j < 3; j++) k.add('glow', S.spike, GEMS[(i + j) % 4], [x, y, -d - j * 0.5], [0.4, 1.5 - j * 0.4, 0.4], [0, 0, a + PI / 2 + (j - 1) * 0.5], { power: 0.9 });
  }
  if (k.parts.glow) g.add(k.build());
  // a magic ring round each way in and out
  const ring = (d, x) => { const r = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.28, 10, 48), glowMat('#b04dff', 1.8)); r.position.set(x, -4.2, -d); g.add(r); };
  ring(t.from, t.x); if (!t.wall) ring(end, middle(t, end).x);
  g.traverse((o) => { o.castShadow = false; });
  return g;
}
export function makeCaveRock(b) {
  const k = new Kit(), id = Math.round(b.d) & 3, wide = b.hx > b.hy, long = wide ? b.hx : b.hy;
  for (let i = -2; i <= 2; i++) {
    const s = i / 2 * (long - 1.5), size = 2.5 - Math.abs(i) * 0.25, thick = (wide ? b.hy : b.hx) * 1.02;
    k.add('rock', BOULDERS[(i + 2 + id) & 3], i % 2 ? '#8a749b' : '#75638a', [wide ? s : 0, wide ? 0 : s, (i % 2) * 0.3], wide ? [size * 0.75, thick, 1.5] : [thick, size * 0.75, 1.5], [0, i, 0]);
    k.add('glow', S.spike, GEMS[(i + 2 + id) % 4], [(wide ? s : -b.out[0] * thick * 0.7), (wide ? -b.out[1] * thick * 0.7 : s), 1], [0.35, 1.3, 0.35], [0, 0, wide ? (b.out[1] > 0 ? PI : 0) : b.out[0] * PI / 2], { power: 0.9 });
  }
  return k.build();
}

// ---- Things the Magic Jet builds: a wall, a castle or a rainbow ----
const brick = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(1, 1, 16);
let buildMat;
const RAINBOW = ['#8f5bff', '#4d7dff', '#35d6ff', '#4be37a', '#ffe14d', '#ff9a3d', '#ff5a6e'];
export function makeBuilding(kind, wide, high) {
  buildMat ||= new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.8, depthWrite: false, roughness: 0.35, emissive: '#4a1fa0', emissiveIntensity: 0.25 });
  const g = new THREE.Group(), cols = Math.round(wide / 2.6), w = wide / cols, rows = Math.round(high / 1.7), h = high / rows, list = [], c = new THREE.Color(), o = new THREE.Object3D();
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    if (kind === 1 && r === rows - 1 && i % 2) continue; // gaps along the top of a castle
    list.push([(i + 0.5) * w - wide / 2, (r + 0.5) * h - high / 2, kind === 2 ? RAINBOW[Math.floor(r / rows * 7)] : (i + r) % 2 ? '#b77bff' : '#8a4dff']);
  }
  const m = new THREE.InstancedMesh(brick, buildMat, list.length);
  list.forEach(([x, y, col], i) => { o.position.set(x, y, 0); o.scale.set(w * 0.93, h * 0.9, 1.4); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(col)); });
  m.frustumCulled = false;
  g.add(m);
  if (kind === 1) for (const s of [-1, 1]) { // pointed towers
    const top = new THREE.Mesh(cone, glowMat('#ff6ad5', 1.1)); top.scale.set(wide * 0.09, high * 0.25, wide * 0.09); top.position.set(s * wide * 0.4, high * 0.62, 0); g.add(top);
  }
  return g;
}
