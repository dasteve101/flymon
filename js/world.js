// The world around you: sky, sun, clouds, land, water, trees, and how nicely it is all drawn.
import * as THREE from '../vendor/three.min.js';
import { texture, waterNormals, leaves } from './textures.js';
import { Kit, lightBothSides, SHAPE, BOULDERS, COLUMNS, bent, bumps, hash } from './kit.js';
import { sideCreek } from './level.js';
import { RADIUS, RAMP, TOP, DEEP, middle } from './tunnel.js';

export const VIEW = 280;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

let renderer, scene, camera, composer, bloom, water, calmWater, under, sun, hemi, sky, skyScene, pmrem, envMap;
let ground, tuftMesh, course, theme;
let quality = 2; // 2 best, 1 good, 0 fastest
const chunks = new Map(), props = new Map();
let prefabs = [];
const fog = new THREE.Color(), deepFog = new THREE.Color();

const SKY = `
  varying vec3 dir; uniform vec3 top, low, sunDir, sunColor, cloudColor; uniform float night, clouds, t;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+vec2(3.1,1.7); a*=.5; } return s; }
  void main(){
    vec3 d=normalize(dir); float y=max(d.y,0.);
    vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.62));
    float s=max(dot(d,sunDir),0.);
    c+=sunColor*(pow(s,6.)*.18+pow(s,48.)*.35)*(1.-night*.6);
    c+=sunColor*smoothstep(.9988,.9994,s)*mix(9.,1.6,night);
    if(night>.5){ vec2 g=vec2(atan(d.x,d.z)*70.,d.y*90.); float r=h(floor(g)); vec2 o=fract(g)-.5;
      c+=vec3(1.,.96,.9)*step(.965,r)*smoothstep(.22,.02,length(o))*(.6+.9*h(floor(g)+9.))*smoothstep(.04,.25,d.y); }
    if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.15+t*.012; float f=fbm(p+fbm(p*1.7)*.5);
      float a=smoothstep(1.-clouds,1.-clouds+.34,f)*smoothstep(.015,.2,d.y);
      float lit=smoothstep(.2,.9,f-fbm(p+sunDir.xz*.22)+.55);
      c=mix(c,mix(cloudColor*.62,cloudColor,lit)+sunColor*pow(s,10.)*.35,a*.92); }
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function initWorld(canvas) {
  const phone = matchMedia('(pointer: coarse)').matches;
  quality = phone ? 1 : 2;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#fff', 70, VIEW);
  camera = new THREE.PerspectiveCamera(66, 1, 0.3, 1500);
  camera.layers.enable(1); // small things on layer 1 are left out of the water's reflection
  sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 62, bottom: -62, near: 1, far: 260 });
  hemi = new THREE.HemisphereLight('#fff', '#666', 0.5);
  scene.add(sun, sun.target, hemi);

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, fragmentShader: SKY,
    vertexShader: 'varying vec3 dir; void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color() }, cloudColor: { value: new THREE.Color() }, night: { value: 0 }, clouds: { value: 0.5 }, t: { value: 0 } },
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 20), skyMat);
  sky.renderOrder = -5;
  scene.add(sky);
  skyScene = new THREE.Scene();
  skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), skyMat));
  skyScene.userData.floor = new THREE.Mesh(new THREE.CircleGeometry(39, 24), new THREE.MeshBasicMaterial());
  skyScene.userData.floor.rotation.x = -Math.PI / 2; skyScene.userData.floor.position.y = -1.5;
  skyScene.add(skyScene.userData.floor);
  pmrem = new THREE.PMREMGenerator(renderer);

  // Water: the best picture has a real mirror image in it, the fast one only reflects the sky.
  const normals = waterNormals(), plane = new THREE.PlaneGeometry(760, 760);
  water = new THREE.Water(plane, { textureWidth: 512, textureHeight: 512, waterNormals: normals, sunDirection: new THREE.Vector3(), sunColor: '#fff', waterColor: '#fff', distortionScale: 2.2, fog: true, alpha: 0.93 });
  water.material.uniforms.size.value = 3.2;
  water.material.transparent = true;
  calmWater = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ normalMap: normals.clone(), normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.86 }));
  calmWater.material.normalMap.repeat.set(60, 60);
  calmWater.receiveShadow = true;
  under = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, normalMap: calmWater.material.normalMap, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.55, emissiveIntensity: 0.6 }));
  for (const w of [water, calmWater, under]) { w.rotation.x = -Math.PI / 2; scene.add(w); }

  const tex = texture('ground'), sand = texture('sand');
  ground = { jungle: tex, desert: sand, island: sand };
  tuftMesh = lightBothSides(new THREE.MeshStandardMaterial({ map: leaves('tuft'), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }));

  composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.5, 1.0);
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  resize();
  addEventListener('resize', resize);
  return { scene, camera, renderer };
}

export function resize() {
  const ratio = Math.min(devicePixelRatio, [1, 1.5, 2][quality]);
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(ratio);
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.8 ? 84 : 66;
  camera.updateProjectionMatrix();
}
export function setQuality(q) {
  quality = q;
  renderer.shadowMap.enabled = sun.castShadow = q > 0;
  const size = q > 1 ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  scene.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  resize();
}
export const getQuality = () => quality;
// If the picture is not smooth on this computer or phone, make it simpler until it is.
let slow = 0, seen = 0;
export function watchSpeed(ms) {
  if (ms > 400) return;
  seen++;
  slow = Math.max(0, slow + (ms > 27 ? 1 : -1.5));
  if (seen > 40 && slow > 50 && quality > 0) { setQuality(quality - 1); slow = 0; seen = 0; }
}

// ---- Holes in the creek bed where tunnels go in and come out ----
const caveFog = new THREE.Color('#1d1030');
const mouths = { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }; // distance, direction, x, 1 if used
let holes = [];
export function setMouths(tunnels) {
  holes = tunnels.flatMap((t) => [[t.from, 1, t.x], ...(t.wall ? [] : [[t.to, -1, middle(t, t.to).x]])]).sort((a, b) => a[0] - b[0]);
}
function nearHoles(d) { // there is only room for eight at a time
  const near = holes.filter((h) => h[0] > d - 90);
  mouths.value.forEach((v, i) => (near[i] ? v.set(...near[i], 1) : v.set(0, 0, 0, 0)));
}
const WHERE = ['#include <project_vertex>', '#include <project_vertex>\n spot = (modelMatrix * vec4(transformed, 1.)).xyz;'];
function cutHoles(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.mouths = mouths;
    sh.vertexShader = 'varying vec3 spot;\n' + sh.vertexShader.replace(...WHERE);
    sh.fragmentShader = 'varying vec3 spot; uniform vec4 mouths[8];\n' + sh.fragmentShader.replace('void main() {', `void main() {
      if (spot.y < -1.) for (int i = 0; i < 8; i++) {
        vec4 h = mouths[i]; float s = (-spot.z - h.x) * h.y;
        if (h.w > .5 && s > 0. && s < ${RAMP.toFixed(1)}) {
          float y = mix(${TOP.toFixed(1)}, ${DEEP.toFixed(1)}, smoothstep(0., ${RAMP.toFixed(1)}, s));
          if (length(vec2(spot.x - h.z, spot.y - y)) < ${(RADIUS + 0.15).toFixed(2)}) discard;
        }
      }`);
  };
  return m;
}
export function onlyUnderground(m) { // the part of a tunnel that would stick up out of the creek bed is left out
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 spot;\n' + sh.vertexShader.replace(...WHERE);
    sh.fragmentShader = 'varying vec3 spot;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (spot.y > -9.1) discard;');
  };
  return m;
}

// ---- The shape of the land ----
export function height(x, d) {
  let edge = Math.abs(x) - 17.2;
  for (const s of course.shortcuts) if (d > s.from - 12 && d < s.to + 12) edge = Math.min(edge, Math.abs(x - sideCreek(s, d)) - 7.6);
  const wob = bumps(x * 0.11 + 50, d * 0.11);
  edge += (wob - 0.5) * 3.2;
  if (edge < 0) return mix(-9.8 + bumps(x * 0.3, d * 0.3) * 1.2, -0.35, smooth(-3.6, 0, edge));
  const n = bumps(x * 0.035 + 9, d * 0.035), fine = bumps(x * 0.2, d * 0.2);
  const shore = -0.35 + smooth(0, 5, edge) * 1.5 + fine * 0.5 * smooth(2, 8, edge);
  const away = smooth(6, 70, edge);
  if (theme.prop === 'jungle') return shore + away * (n * 24 + wob * 3);
  if (theme.prop === 'desert') { const c = n * 3.4, step = Math.floor(c) + smooth(0.62, 0.95, c - Math.floor(c)); return shore + smooth(10, 40, edge) * step * 9.5 + (1 - away) * wob * 1.4; }
  return shore + wob * 1.6 * smooth(4, 14, edge) - smooth(56, 84, Math.abs(x) + n * 14) * 9;
}
const LAND = {
  jungle: { dry: '#5d8f38', lush: '#2f6428', cliff: '#6d6248', shore: '#7b6844', deep: '#4b5a42' },
  desert: { dry: '#dda868', lush: '#c98a4c', cliff: '#b05a36', shore: '#b98a5a', deep: '#7d7355' },
  island: { dry: '#f0dcae', lush: '#7fa552', cliff: '#c9b489', shore: '#dcc394', deep: '#8fae9c' },
};
const XS = [];
for (let x = -190; x < 190; ) { XS.push(x); const a = Math.abs(x + 0.1); x += a > 110 ? 20 : a > 62 ? 9 : a > 24 ? 2.6 : a > 11 ? 1.5 : 5; }
XS.push(190);
const LONG = 48, ROWS = 16;

function makeChunk(k) {
  const pos = [], nor = [], uv = [], col = [], idx = [], w = XS.length, L = LAND[theme.prop];
  const c = Object.fromEntries(Object.entries(L).map(([n, v]) => [n, new THREE.Color(v)])), out = new THREE.Color(), nn = new THREE.Vector3();
  for (let r = 0; r <= ROWS; r++) {
    const d = (k + r / ROWS) * LONG;
    for (const x of XS) {
      const y = height(x, d), sx = height(x + 0.7, d) - y, sz = height(x, d + 0.7) - y;
      nn.set(-sx, 0.7, sz).normalize();
      pos.push(x, y, -d); nor.push(nn.x, nn.y, nn.z); uv.push(x / 9, d / 9);
      const v = bumps(x * 0.09 + 3, d * 0.09);
      out.copy(c.dry).lerp(c.lush, theme.prop === 'island' ? smooth(3, 5, y) * v : smooth(0.3, 0.75, v));
      out.lerp(c.cliff, smooth(0.86, 0.66, nn.y));
      out.lerp(c.shore, smooth(1.25, 0.25, y)); out.lerp(c.deep, smooth(-0.2, -3, y));
      col.push(out.r, out.g, out.b);
    }
  }
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < w - 1; i++) { const a = r * w + i; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const group = new THREE.Group(), mesh = new THREE.Mesh(g, theme.landMat);
  mesh.receiveShadow = true;
  group.add(mesh);

  // grass and small stones near the water
  const count = theme.prop === 'jungle' ? 240 : theme.prop === 'island' ? 70 : 46, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMesh, count), stones = new THREE.InstancedMesh(BOULDERS[k & 3], theme.stoneMat, 14);
  let n = 0, ns = 0;
  for (let i = 0; i < count + 60 && n < count; i++) {
    const h1 = hash(k * 91 + i, 1), h2 = hash(k * 57 + i, 2), h3 = hash(k * 33 + i, 3);
    const x = (h3 < 0.5 ? -1 : 1) * (17.5 + h1 * h1 * 45), d = (k + h2) * LONG, y = height(x, d);
    if (y < 0.35) continue;
    const size = 0.9 + hash(i, k) * 1.3;
    if (i % 17 === 0 && ns < 14) { stones.setMatrixAt(ns++, m.compose(p.set(x, y, -d), q.setFromAxisAngle(up, h2 * 6), s.set(size * 0.6, size * 0.45, size * 0.6))); continue; }
    tufts.setMatrixAt(n, m.compose(p.set(x, y - 0.12, -d), q.setFromAxisAngle(up, h2 * 6), s.set(size, size * (0.7 + h1 * 0.6), size)));
    tufts.setColorAt(n++, out.set(theme.prop === 'desert' ? '#b59a58' : theme.prop === 'island' ? '#86b04c' : hash(i, 8) < 0.5 ? '#5c9a35' : '#83b545').multiplyScalar(0.8 + h3 * 0.35));
  }
  tufts.count = n; stones.count = ns;
  tufts.layers.set(1); stones.layers.set(1);
  tufts.receiveShadow = stones.receiveShadow = stones.castShadow = true;
  group.add(tufts, stones);
  group.userData.drop = () => { g.dispose(); tufts.dispose(); stones.dispose(); };
  return group;
}
const tuftGeo = (() => {
  const a = new THREE.PlaneGeometry(1.6, 1.3).translate(0, 0.62, 0), n = a.attributes.normal;
  const b = a.clone().rotateY(Math.PI / 2);
  for (const g of [a, b]) { const nn = g.attributes.normal; for (let i = 0; i < n.count; i++) nn.setXYZ(i, 0, 1, 0); }
  return THREE.mergeGeometries([a, b]);
})();

// ---- Trees and other big things on the land ----
function leafBall(kit, x, y, z, r, flat, count, colors, rnd) {
  for (let i = 0; i < count; i++) {
    const a = rnd() * 6.28, u = rnd() * 1.7 - 0.7, w = Math.sqrt(Math.max(0, 1 - u * u)), k = 0.55 + rnd() * 0.45;
    const p = [x + Math.cos(a) * w * r * k, y + u * r * flat * k, z + Math.sin(a) * w * r * k], size = r * (0.75 + rnd() * 0.45);
    kit.add('leaf', SHAPE.card, colors[Math.floor(rnd() * colors.length)], p, [size, size, 1], [rnd() * 1.4 - 0.7 - 0.5, a + rnd(), rnd() * 6]);
    // light the leaves as if the whole crown were one round shape
    const g = kit.parts.leaf.at(-1), nn = g.attributes.normal, col = g.attributes.color, l = Math.hypot(p[0] - x, (p[1] - y) / flat, p[2] - z) || 1, shade = 0.62 + 0.38 * Math.max(0, (p[1] - y) / (r * flat) * 0.6 + 0.5);
    for (let j = 0; j < nn.count; j++) { nn.setXYZ(j, (p[0] - x) / l, (p[1] - y) / l / flat + 0.35, (p[2] - z) / l); col.setXYZ(j, col.getX(j) * shade, col.getY(j) * shade, col.getZ(j) * shade); }
  }
}
export function frondGeo(len, wide, droop) { // a palm leaf that bends down
  const g = new THREE.PlaneGeometry(wide, len, 2, 7).translate(0, len / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / len, a = 0.5 - t * droop, side = Math.abs(p.getX(i)) / wide;
    p.setXYZ(i, p.getX(i), Math.sin(a) * t * len * 0.9 - side * wide * 0.35, -Math.cos(a * 0.8) * t * len);
  }
  g.computeVertexNormals();
  return g;
}
export function palmTop(kit, x, y, z, size, rnd, colors = ['#5f9a35', '#79ad42', '#4b8230']) {
  for (let i = 0; i < 12; i++) kit.add('frond', frondGeo(size * (0.85 + rnd() * 0.3), size * 0.42, i % 2 ? 1.5 : 1.0), colors[i % 3], [x, y, z], 1, [0, i * Math.PI / 6 + rnd() * 0.3, 0]);
}
function makePrefabs(type) {
  let seed = 77;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const list = [];
  const GREEN = ['#4d8a2c', '#3d7424', '#639c38', '#2f6320'];
  for (let i = 0; i < 9; i++) {
    const k = new Kit();
    if (type === 'jungle') {
      if (i < 6) {
        const h = 13 + rnd() * 9, lx = (rnd() - 0.5) * 4, lz = (rnd() - 0.5) * 4;
        k.add('bark', bent([[0, -1.5, 0], [lx * 0.1, h * 0.35, lz * 0.2], [lx, h, lz]], 0.95, 0.42, 12), '#8a6a4a', [0, 0, 0], 1, [0, 0, 0], { uv: [h / 3, 2] });
        for (let j = 0; j < 5; j++) { const a = j * 1.26 + rnd(); k.add('bark', bent([[Math.cos(a) * 0.4, 1.8, Math.sin(a) * 0.4], [Math.cos(a) * 1.1, 0.5, Math.sin(a) * 1.1], [Math.cos(a) * 2.3, -0.8, Math.sin(a) * 2.3]], 0.42, 0.16, 7, 6), '#7d5f42', [0, 0, 0], 1, [0, 0, 0], { uv: [1.5, 1] }); }
        for (let j = 0; j < 3; j++) { const a = j * 2.1 + rnd(), ex = lx + Math.cos(a) * 3.4, ez = lz + Math.sin(a) * 3.4; k.add('bark', bent([[lx * 0.6, h * 0.66, lz * 0.6], [lx + Math.cos(a) * 1.8, h * 0.86, lz + Math.sin(a) * 1.8], [ex, h * 0.98, ez]], 0.3, 0.12, 7, 6), '#8a6a4a', [0, 0, 0], 1, [0, 0, 0], { uv: [2, 1] }); leafBall(k, ex, h + 0.4, ez, 3.4, 0.62, 13, GREEN, rnd); }
        leafBall(k, lx, h + 2.6, lz, 4.6, 0.62, 24, GREEN, rnd);
        for (let j = 0; j < 4; j++) { const a = rnd() * 6.28, r = 2 + rnd() * 2.4, x = lx + Math.cos(a) * r, z = lz + Math.sin(a) * r, len = 4 + rnd() * 5; k.add('bark', bent([[x, h, z], [x + 0.2, h - len * 0.5, z], [x - 0.1, h - len, z + 0.2]], 0.07, 0.05, 5, 5), '#5d7a35'); }
      } else if (i === 6) palmTop(k, 0, 0.2, 0, 4.6, rnd, ['#3f7d2c', '#5b9a3a', '#2f6724']);
      else if (i === 7) { k.add('bark', bent([[0, -1, 0], [0.5, 5, 0], [1.6, 10, 0]], 0.42, 0.28, 9), '#9a8060', [0, 0, 0], 1, [0, 0, 0], { uv: [5, 1] }); palmTop(k, 1.6, 10, 0, 5, rnd); }
      else { k.add('rock', BOULDERS[1], '#7d8468', [0, 0.8, 0], [2.6, 2, 2.4]); k.add('rock', BOULDERS[2], '#6f7a5c', [2.2, 0.3, 1], [1.4, 1.2, 1.4]); leafBall(k, -1.8, 1, 1.4, 1.7, 0.8, 12, GREEN, rnd); }
    } else if (type === 'desert') {
      if (i < 4) {
        const c = '#5f8a4c', rib = ribbed(), arm = (s, y, up) => { k.add('skin', bent([[0, y, 0], [s * 1.3, y + 0.1, 0], [s * 1.6, y + 0.8, 0], [s * 1.6, y + up, 0]], 0.42, 0.36, 12, 10), c); k.add('skin', SHAPE.ball, c, [s * 1.6, y + up, 0], 0.74); };
        const h = 5.5 + rnd() * 3; k.add('skin', rib, c, [0, h / 2 - 0.5, 0], [0.72, h + 1, 0.72]); k.add('skin', SHAPE.ball, c, [0, h, 0], [1.4, 1.2, 1.4]);
        if (i > 0) arm(1, h * 0.42, 1.8 + rnd()); if (i > 1) arm(-1, h * 0.3, 2.4 + rnd());
        for (let j = 0; j < 4; j++) k.add('smooth', SHAPE.dot, '#ff8fb0', [Math.cos(j * 1.6) * 0.35, h + 0.55, Math.sin(j * 1.6) * 0.35], 0.34);
      } else if (i < 7) {
        const h = 11 + rnd() * 16, r = 4 + rnd() * 3; k.add('strata', COLUMNS[i % 3], '#cf8a5e', [0, h / 2 - 2, 0], [r, h + 3, r * 0.9]); k.add('strata', BOULDERS[i % 4], '#c67f55', [0, h - 1, 0], [r * 1.05, 2.4, r]);
        for (let j = 0; j < 4; j++) { const a = j * 1.6 + rnd(); k.add('rock', BOULDERS[j], '#b3603c', [Math.cos(a) * r * 1.15, 0.4, Math.sin(a) * r * 1.15], 1 + rnd() * 1.4); }
      } else { k.add('rock', BOULDERS[i % 4], '#bd7347', [0, 0.7, 0], [2.6, 1.8, 2.2]); k.add('rock', BOULDERS[2], '#a9613b', [2.4, 0.3, 0.6], 1.3); k.add('rock', BOULDERS[0], '#c98253', [-2, 0.2, 1], 0.9); }
    } else if (i < 6) {
      const lean = 1.4 + rnd() * 3.4, h = 9 + rnd() * 4;
      k.add('bark', bent([[0, -1.5, 0], [lean * 0.15, h * 0.35, 0], [lean * 0.55, h * 0.72, 0], [lean, h, 0]], 0.5, 0.27, 10, 18), '#b39a78', [0, 0, 0], 1, [0, 0, 0], { uv: [9, 1] });
      palmTop(k, lean, h, 0, 5.4, rnd);
      for (let j = 0; j < 4; j++) k.add('skin', SHAPE.ball, '#6b4a2c', [lean + Math.cos(j * 1.6) * 0.45, h - 0.4, Math.sin(j * 1.6) * 0.45], 0.62);
    } else if (i === 6) {
      k.add('planks', SHAPE.box, '#b98d5c', [0, 1.9, 0], [4.6, 3.4, 4]);
      const roof = new THREE.ConeGeometry(4.2, 2.8, 24, 4); k.add('bark', roof, '#c9a860', [0, 4.9, 0], 1, [0, 0, 0], { uv: [10, 1] }); k.add('bark', new THREE.CylinderGeometry(4.2, 4.5, 0.7, 24, 1, true), '#b4934f', [0, 3.2, 0], 1, [0, 0, 0], { uv: [14, 0.3] });
      k.add('smooth', SHAPE.box, '#241a16', [0, 1.4, 2.02], [1.2, 2.4, 0.06]); k.add('glow', SHAPE.dot, '#ffc36b', [0.95, 2.7, 2.15], 0.3, [0, 0, 0], { power: 2.2 });
      for (const s of [-1, 1]) for (const z of [-1.8, 1.8]) k.add('bark', SHAPE.tube, '#8a6a48', [s * 2.2, 0, z], [0.3, 5, 0.3]);
    } else { k.add('rock', BOULDERS[i % 4], '#8b8f92', [0, 0.6, 0], [2.6, 2, 2.2]); k.add('rock', BOULDERS[3], '#7a8084', [2.3, 0.2, 0.8], 1.3); if (i === 7) palmTop(k, -2.6, 0.2, 1, 2.6, rnd, ['#6aa03a', '#85b84a', '#558a33']); }
    list.push(k.build());
  }
  return list;
}
function ribbed() {
  const g = new THREE.CylinderGeometry(1, 1, 1, 48, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.cos(a * 12) * 0.07; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
  g.computeVertexNormals();
  return g;
}

// ---- Light and weather for each level ----
export function setWorld(level, newCourse) {
  course = newCourse;
  const changed = theme?.name !== level.name;
  for (const c of chunks.values()) { scene.remove(c); c.userData.drop(); }
  chunks.clear();
  for (const m of props.values()) scene.remove(m);
  props.clear();
  if (!changed) return;
  const sameLand = theme?.prop === level.prop;
  if (!sameLand) { for (const m of prefabs) m.traverse((o) => o.geometry?.dispose()); }
  theme = { ...level };
  const g = ground[theme.prop];
  theme.landMat = cutHoles(new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, vertexColors: true, roughness: 0.95 }));
  const r = texture('rock');
  theme.stoneMat = new THREE.MeshStandardMaterial({ map: r.map, normalMap: r.normalMap, roughness: 0.9, color: { jungle: '#7f866d', desert: '#b5683f', island: '#93979a' }[theme.prop] });
  if (!sameLand) prefabs = makePrefabs(theme.prop);

  const dir = new THREE.Vector3(...theme.sun).normalize(), u = sky.material.uniforms;
  u.top.value.set(theme.sky[0]); u.low.value.set(theme.sky[1]); u.sunDir.value.copy(dir); u.sunColor.value.set(theme.sunColor);
  u.cloudColor.value.set(theme.cloud[0]); u.clouds.value = theme.cloud[1]; u.night.value = theme.night ? 1 : 0;
  skyScene.userData.floor.material.color.set(theme.ground).lerp(new THREE.Color('#6d6f78'), 0.7).multiplyScalar(theme.night ? 0.22 : 0.5);
  envMap?.dispose();
  envMap = pmrem.fromScene(skyScene, 0.02, 0.1, 100);
  scene.environment = envMap.texture;
  scene.environmentIntensity = theme.night ? 1.5 : 0.75;
  renderer.toneMappingExposure = theme.night ? 1.25 : 0.95;
  fog.set(theme.sky[1]); deepFog.set(theme.water).multiplyScalar(0.42);
  sun.color.set(theme.sunColor); sun.intensity = theme.light * 3.4;
  sun.userData.dir = dir;
  hemi.color.set(theme.sky[1]); hemi.groundColor.set(theme.ground).lerp(new THREE.Color('#77777c'), 0.75); hemi.intensity = theme.night ? 0.8 : 0.35;
  const w = water.material.uniforms;
  w.sunDirection.value.copy(dir); w.sunColor.value.set(theme.sunColor).multiplyScalar(theme.night ? 0.35 : 0.8); w.waterColor.value.set(theme.water).multiplyScalar(0.55);
  calmWater.material.color.set(theme.water).multiplyScalar(0.7);
  under.material.color.set(theme.water); under.material.emissive.set(theme.water);
}

export function moveWorld(d, time, focus) {
  const z = -d;
  nearHoles(d);
  // land
  const first = Math.floor((d - 60) / LONG), last = Math.floor((d + VIEW) / LONG);
  for (const [k, c] of chunks) if (k < first || k > last) { scene.remove(c); c.userData.drop(); chunks.delete(k); }
  let budget = chunks.size ? 1 : 99; // one new piece at a time keeps it smooth
  for (let k = first; k <= last && budget; k++) if (!chunks.has(k)) { const c = makeChunk(k); scene.add(c); chunks.set(k, c); budget--; }
  // trees
  const gap = theme.prop === 'jungle' ? 7 : 9, a = Math.floor((d - 40) / gap), b = Math.floor((d + VIEW) / gap);
  for (const [k, m] of props) if (k < a * 2 || k > b * 2 + 1) { scene.remove(m); props.delete(k); }
  for (let s = a; s <= b; s++) for (const side of [0, 1]) {
    const k = s * 2 + side;
    if (props.has(k)) continue;
    const h1 = hash(k, 5), h2 = hash(k, 6), dd = s * gap + h1 * 4, m = prefabs[Math.floor(hash(k, 7) * prefabs.length)].clone();
    const reach = theme.prop === 'island' ? 34 : 62;
    let x = (side ? 1 : -1) * (23 + h2 * h2 * reach);
    for (const c of course.shortcuts) if (dd > c.from - 14 && dd < c.to + 14 && Math.sign(x) === c.side) {
      const mid = Math.abs(sideCreek(c, dd));
      if (Math.abs(Math.abs(x) - mid) < 13.5) x = c.side * (mid + 13.5 + h2 * 16);
    }
    const y = height(x, dd);
    m.position.set(x, y - 0.4, -dd); m.rotation.y = h1 * 6.28; m.scale.setScalar(0.8 + h2 * 0.5);
    m.visible = y > 0.4;
    scene.add(m); props.set(k, m);
  }
  // water, sky and sun
  const below = camera.position.y < 0.05;
  water.visible = !below && quality > 1; calmWater.visible = !below && quality < 2; under.visible = below;
  for (const w of [water, calmWater, under]) w.position.set(0, 0, z - 180);
  water.material.uniforms.time.value = time * 0.7;
  const nm = calmWater.material.normalMap; nm.offset.set(time * 0.01, (-(z - 180) / 760 * 60 + time * 0.03) % 1);
  sky.position.copy(camera.position); sky.visible = !below; sky.material.uniforms.t.value = time;
  scene.fog.color.copy(below ? deepFog : fog); scene.fog.near = below ? 3 : 60; scene.fog.far = below ? 85 : VIEW - 10;
  if (focus.cave > 0) { scene.fog.color.lerp(caveFog, focus.cave); scene.fog.near += (14 - scene.fog.near) * focus.cave; scene.fog.far += (125 - scene.fog.far) * focus.cave; }
  renderer.setClearColor(scene.fog.color);
  const cx = Math.round(focus.x / 4) * 4, cz = Math.round((z - 40) / 4) * 4;
  sun.target.position.set(cx, 4, cz); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 120);
}
export function render() { if (quality > 1) composer.render(); else renderer.render(scene, camera); }
