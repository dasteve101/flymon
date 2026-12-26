// The flying part: steering, obstacles, catching, power-ups and crashing.
import * as THREE from '../vendor/three.min.js';
import { JETS, POWERS, LEVELS, MAX_SHIELDS, LEVEL_BONUS } from './data.js';
import { CREATURES, isEvolved, creatureName, crashesFor } from './creatures.js';
import { buildLevel, birdOffset, catchRange, sideCreek, SIDE_HALF, BOUNDS } from './level.js';
import { save, store, addCreature } from './save.js';
import { play, engineSound } from './sound.js';
import * as M from './models.js';

const clamp = THREE.MathUtils.clamp;
const VIEW = 260; // how far ahead things appear
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const input = { x: 0, y: 0, hover: false };

export const game = {
  mode: 'menu', // menu, fly, paused, out, won
  on: {},       // the screens plug in here: toast, over, won, caught
};

let renderer, scene, camera, sky, stars, hemi, sun, water, waterTex, bed, banks, sea, fogColor, waterFog;
let course, theme, root, jetModel, jet, partnerModel, rival, portal, coinMesh, orbTemplate, shadow, bubble, bubble2, tintMat;
let friends = [];
let bits, propPool = [], props = new Map();
let live = { boxes: [], creatures: [], birds: [], powers: [], balls: [], shots: [], bolts: [] };
let next = {};
let p, time = 0, shake = 0;
const tmp = new THREE.Object3D(), color = new THREE.Color();

export function initGame(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffffff', 90, VIEW);
  camera = new THREE.PerspectiveCamera(66, 1, 0.1, 900);
  hemi = new THREE.HemisphereLight('#ffffff', '#77719a', 2);
  sun = new THREE.DirectionalLight('#fff4dd', 2);
  sun.position.set(-4, 8, 5);
  scene.add(hemi, sun);

  sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -2;
  const pts = [];
  for (let i = 0; i < 700; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(560);
    pts.push(v.x, Math.abs(v.y) + 20, v.z);
  }
  stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
    new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false }));
  stars.renderOrder = -1;
  scene.add(sky, stars);

  waterTex = new THREE.CanvasTexture(waveCanvas());
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(3, 60);
  water = new THREE.Mesh(new THREE.PlaneGeometry(36, 720), new THREE.MeshLambertMaterial({ map: waterTex, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  water.rotation.x = -Math.PI / 2;
  bed = new THREE.Mesh(new THREE.PlaneGeometry(36, 720), new THREE.MeshLambertMaterial());
  bed.rotation.x = -Math.PI / 2; bed.position.y = -9.5;
  const bankMat = new THREE.MeshLambertMaterial();
  banks = [-1, 1].map((s) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 11, 720), bankMat);
    m.position.y = -4.9;
    return m;
  });
  sea = new THREE.Mesh(new THREE.PlaneGeometry(1000, 720), new THREE.MeshLambertMaterial());
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0.1;
  scene.add(water, bed, sea, ...banks);

  coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 14).rotateX(Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#ffc91f', emissive: '#ffae00', emissiveIntensity: 0.45 }), 160);
  coinMesh.frustumCulled = false;
  scene.add(coinMesh);

  shadow = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.3, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  const bubbleGeo = new THREE.IcosahedronGeometry(1, 2);
  bubble = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ color: '#6ff5ff', transparent: true, opacity: 0.22, depthWrite: false }));
  bubble2 = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.25, depthWrite: false }));
  scene.add(shadow, bubble, bubble2);

  const bitMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 240);
  bitMesh.frustumCulled = false;
  bits = { mesh: bitMesh, list: Array.from({ length: 240 }, () => ({ life: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), size: 0 })), i: 0 };
  for (let i = 0; i < 240; i++) bitMesh.setColorAt(i, color.set('#fff'));
  scene.add(bitMesh);

  tintMat = new THREE.MeshLambertMaterial({ flatShading: true });
  resize();
  addEventListener('resize', resize);
  showMenu(save.level);
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.8 ? 84 : 66;
  camera.updateProjectionMatrix();
}

function waveCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round';
  for (const [x, y, w] of [[8, 20, 40], [70, 40, 46], [20, 72, 34], [78, 98, 36], [4, 112, 30]]) {
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 9, x + w, y); g.stroke();
  }
  return c;
}

function setTheme(index) {
  theme = LEVELS[index];
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.1, theme.sky[0]); grad.addColorStop(0.46, theme.sky[1]); grad.addColorStop(0.5, theme.fog); grad.addColorStop(1, theme.fog);
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  sky.material.map?.dispose();
  sky.material.map = new THREE.CanvasTexture(c);
  sky.material.map.colorSpace = THREE.SRGBColorSpace;
  sky.material.needsUpdate = true;
  stars.visible = !!theme.night;
  fogColor = new THREE.Color(theme.fog);
  waterFog = new THREE.Color(theme.water).multiplyScalar(0.55);
  scene.fog.color.copy(fogColor);
  hemi.intensity = 2.1 * theme.light; sun.intensity = 2.1 * theme.light;
  water.material.color.set(theme.water);
  bed.material.color.set(theme.water).multiplyScalar(0.5);
  banks[0].material.color.set(theme.ground);
  const land = theme.prop === 'island' ? 52 : 300; // islands have sea on the far side
  banks.forEach((b, i) => { b.scale.x = land; b.position.x = (i ? 1 : -1) * (17.5 + land / 2); });
  sea.visible = land < 300;
  sea.material.color.set(theme.water);
  props.forEach((m) => scene.remove(m));
  props.clear();
  let seed = index * 97 + 5;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 5; i++) rnd();
  propPool = Array.from({ length: 12 }, () => M.makeProp(theme.prop, rnd));
}

function clearRun() {
  if (root) scene.remove(root);
  root = new THREE.Group();
  scene.add(root);
  live = { boxes: [], creatures: [], birds: [], powers: [], balls: [], shots: [], bolts: [] };
  next = { boxes: 0, creatures: 0, birds: 0, powers: 0, coins: 0 };
  rival = null; partnerModel = null; portal = null; friends = [];
}

function setup(index) {
  clearRun();
  setTheme(index);
  course = buildLevel(index);
  jet = JETS.find((j) => j.id === save.jet) || JETS[0];
  jetModel = M.makeJet(jet);
  root.add(jetModel);
  tintMat.color.set(jet.color); tintMat.emissive.set(jet.color);
  orbTemplate = M.makeOrb(jet.color);
  p = {
    x: 0, y: 7, vx: 0, vy: 0, d: 0, speed: course.speed, bank: 0, tilt: 0,
    shields: jet.id === 'dragon' ? 1 : 0, regrow: jet.id === 'dragon' ? 2 : 0, regrowIn: 0,
    safe: 1.5, magnet: 0, star: 0, turbo: 0, fuel: 1, hovering: false,
    riding: false, hp: 0, ballWait: 0, coins: 0, caught: 0, lane: null,
  };
  if (save.partner !== null) {
    partnerModel = M.makeCreature(CREATURES[save.partner], isEvolved(save.owned[save.partner]));
    root.add(partnerModel);
  }
}

// Pretend friends. They fly along the safe way ahead of you, and nothing hurts them.
const FRIEND_LOOKS = [
  { id: 'friend', body: '#2fae62', trim: '#c8ff5a' }, { id: 'friend', body: '#e85fa8', trim: '#ffe0f2' }, { id: 'friend', body: '#ff9a2e', trim: '#fff0b0' },
];
function makeFriends() {
  return FRIEND_LOOKS.slice(0, save.friends).map((look, i) => {
    const model = M.makeJet(look), label = M.makeLabel(save.names[i] || `Friend ${i + 1}`, look.trim);
    model.scale.setScalar(0.8);
    root.add(model, label);
    return { model, label, rel: 13 + i * 9, slot: [-1.7, 1.7, 0][i], x: 0, y: 7 };
  });
}
function drawFriends(dt) {
  friends.forEach((f, i) => {
    const d = p.d + f.rel, lane = p.lane && d < p.lane.to ? p.lane : null;
    const at = lane ? { x: sideCreek(lane, d), y: 7 + i } : course.path(d);
    const k = 1 - Math.exp(-dt * 12), old = f.x;
    f.x += (at.x + f.slot * (lane ? 1.6 : 1) - f.x) * k;
    f.y += (at.y + Math.sin(time * 1.6 + i * 2) * 0.4 - f.y) * k;
    f.model.position.set(f.x, f.y, -d);
    f.model.rotation.z += ((old - f.x) * 3 - f.model.rotation.z) * Math.min(1, dt * 6);
    f.label.position.set(f.x, f.y + 1.7, -d);
  });
}

export function showMenu(index) {
  setup(index);
  game.mode = 'menu';
  engineSound(0);
}
export function refreshMenu() { if (game.mode === 'menu') setup(save.level); }

export function startLevel(index) {
  setup(index);
  save.level = index; store();
  course.shortcuts.forEach((s) => root.add(makeSideCreek(s)));
  friends = makeFriends();
  portal = makePortal();
  root.add(portal);
  input.x = input.y = 0; input.hover = false;
  game.mode = 'fly';
}

// The side creek is a strip of water lying on the land, with a sandy edge.
function makeSideCreek(s) {
  const g = new THREE.Group();
  const strip = (half, y, material, uv) => {
    const pos = [], tex = [], idx = [], n = 90;
    for (let i = 0; i <= n; i++) {
      const d = s.from - 4 + (s.to - s.from + 8) * i / n, c = sideCreek(s, d);
      const edge = [c - half, c + half].map((x) => (s.side > 0 ? Math.max(x, 17.4) : Math.min(x, -17.4)));
      pos.push(edge[0], y, -d, edge[1], y, -d);
      tex.push(0, d / 12, uv, d / 12);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, material));
  };
  const own = waterTex.clone();
  own.repeat.set(1, 1); own.offset.set(0, 0);
  strip(8.6, 0.68, new THREE.MeshLambertMaterial({ color: new THREE.Color(theme.ground).multiplyScalar(0.72) }), 1);
  strip(7.4, 0.78, new THREE.MeshLambertMaterial({ color: theme.water, map: own }), 1.2);
  for (const back of [1.6, 0.8]) {
    const sign = M.makeSign(s.side);
    sign.position.set(s.side * 7, 12.5, -(s.from - course.speed * (back - 0.8)));
    g.add(sign);
  }
  return g;
}

function makePortal() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11, 0.9, 10, 40), M.mat('#ffd52e', { glow: 0.7 }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(10.8, 40), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float t;
      void main(){ float r=length(v), a=atan(v.y,v.x);
        float s=.5+.5*sin(a*4.+r*11.-t*5.);
        vec3 c=mix(vec3(.36,.12,.85),vec3(.25,.95,1.),s); c=mix(vec3(1.),c,smoothstep(0.,.45,r));
        gl_FragColor=vec4(c,.92); }`,
  }));
  g.add(ring, disc);
  g.userData.disc = disc;
  g.position.set(0, 8.5, -course.length);
  return g;
}

// ---- Little flying bits for crashes, coins and catches ----
function burst(x, y, d, col, n, power = 9, size = 0.35) {
  for (let i = 0; i < n; i++) {
    const k = bits.i = (bits.i + 1) % bits.list.length, b = bits.list[k];
    b.life = b.max = 0.5 + Math.random() * 0.5;
    b.pos.set(x, y, -d);
    b.vel.randomDirection().multiplyScalar(power * (0.4 + Math.random()));
    b.vel.z -= p.speed * 0.6;
    b.size = size * (0.5 + Math.random());
    bits.mesh.setColorAt(k, color.set(col));
  }
  bits.mesh.instanceColor.needsUpdate = true;
}

const toast = (text, tone) => game.on.toast?.(text, tone);

// ---- Throwing ----
function nearestCreature() {
  let best = null, dist = Infinity;
  if (p.lane) return null; // creatures stay on the main creek
  for (const c of live.creatures) {
    if (c.taken || c.d < p.d) continue;
    const k = Math.hypot(c.d - p.d, c.x - p.x, c.y - p.y);
    if (k < dist) { best = c; dist = k; }
  }
  return best && { c: best, dist };
}

export function throwBall() {
  if (game.mode !== 'fly' || p.ballWait > 0) return;
  const target = nearestCreature();
  if (!target || target.dist > 150) { toast('No creature near', 'dull'); play('no'); p.ballWait = 0.3; return; }
  const [near, far] = catchRange(course.speed);
  const result = target.dist < near ? 'close' : target.dist > far ? 'far' : 'hit';
  p.ballWait = 0.45;
  play('throw');
  const model = orbTemplate.clone();
  root.add(model);
  if (result === 'hit') target.c.taken = true;
  live.balls.push({ model, target: target.c, result, t: 0, x: p.x, y: p.y, rel: 1 });
}

function finishThrow(b) {
  if (b.result !== 'hit') {
    play('miss');
    toast(b.result === 'far' ? 'Too far away!' : 'Too close!', 'bad');
    return;
  }
  const c = b.target, kind = CREATURES[c.id];
  root.remove(c.model);
  c.gone = true;
  burst(c.x, c.y, c.d, jet.color, 26, 12);
  burst(c.x, c.y, c.d, '#ffffff', 10, 8);
  play('catch');
  const isNew = addCreature(c.id);
  p.caught++;
  if (!save.caught.includes(c.id)) save.caught.push(c.id);
  toast(isNew ? `New! You caught ${kind.name}!` : `${creatureName(kind, save.owned[c.id])} grew to level ${save.owned[c.id]}`, 'good');
  if (!partnerModel) {
    partnerModel = M.makeCreature(kind, isEvolved(save.owned[c.id]));
    root.add(partnerModel);
  }
  const here = CREATURES.filter((k) => k.level === course.index);
  if (!save.bonus.includes(course.index) && here.every((k) => save.caught.includes(k.id))) {
    save.bonus.push(course.index);
    save.coins += LEVEL_BONUS;
    p.coins += LEVEL_BONUS;
    play('win');
    toast(`You caught them all! +${LEVEL_BONUS} coins`, 'good');
  }
  store();
}

// ---- Crashing ----
function crash() {
  if (p.safe > 0 || game.mode !== 'fly') return false;
  shake = 1;
  if (p.shields > 0) {
    p.shields--;
    p.safe = 1.6;
    burst(p.x, p.y, p.d, '#6ff5ff', 34, 14);
    play('shield');
    toast('Your shield broke!', 'bad');
    if (p.regrow > 0 && !p.riding) p.regrowIn = 1;
    return true;
  }
  play('crash');
  burst(p.x, p.y, p.d, '#ff8a1f', 40, 16, 0.5);
  burst(p.x, p.y, p.d, '#3a3a4a', 20, 12, 0.6);
  if (!p.riding && save.partner !== null) {
    const lvl = save.owned[save.partner];
    p.riding = true;
    p.hp = crashesFor(lvl);
    p.safe = 2.5;
    p.y = Math.max(p.y, BOUNDS.yMin + 1);
    jetModel.visible = false;
    toast(`Jump! You're riding ${creatureName(CREATURES[save.partner], lvl)}!`, 'good');
    return true;
  }
  if (p.riding) {
    p.hp--;
    if (p.hp > 0) { p.safe = 2.2; toast('One more crash left!', 'bad'); return true; }
  }
  const change = jet.id === 'wood' ? 5 : -Math.min(1, save.coins);
  save.coins += change;
  const percent = Math.min(99, Math.floor(p.d / course.length * 100)), best = furthest(percent);
  store();
  game.mode = 'out';
  jetModel.visible = false;
  if (partnerModel) partnerModel.visible = false;
  engineSound(0);
  setTimeout(() => { if (game.mode === 'out') game.on.over?.({ change, coins: p.coins, caught: p.caught, index: course.index, percent, best }); }, 900);
  return true;
}

function smash(b) {
  b.broken = true;
  root.remove(b.model);
  for (let i = 0; i < 3; i++) burst(p.x + (i - 1) * 3, p.y + (Math.random() - 0.5) * 4, b.d, i === 1 ? theme.trim : theme.wall, 14, 16, 0.8);
  play('smash');
  shake = Math.max(shake, 0.5);
}

// Remembers how far you got in this level. True when it's further than ever before.
function furthest(percent) {
  const best = percent > (save.best[course.index] || 0);
  if (best) save.best[course.index] = percent;
  return best;
}

function win() {
  game.mode = 'won';
  const best = furthest(100);
  play('win');
  engineSound(0);
  const last = course.index === LEVELS.length - 1;
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, course.index + 2));
  if (last) save.finished = true;
  store();
  setTimeout(() => game.on.won?.({ index: course.index, coins: p.coins, caught: p.caught, last, percent: 100, best }), 700);
}

function getPower(type) {
  burst(p.x, p.y, p.d + 2, POWERS[type].color, 16, 10);
  play('power');
  if (type === 'shield') {
    if (p.shields < MAX_SHIELDS) { p.shields++; toast(p.shields === 2 ? 'Double shield!' : 'Shield on!', 'good'); }
    else toast('Shields are full', 'dull');
    return;
  }
  p[type] = POWERS[type].seconds;
  toast({ magnet: 'Magnet!', star: 'Double coins!', turbo: 'Turbo! Smash everything!' }[type], 'good');
}

// Turns waiting things into live ones as you get close.
function spawn(kind, ahead, make) {
  const list = course[kind];
  while (next[kind] < list.length && list[next[kind]].d < p.d + ahead) {
    const item = list[next[kind]++];
    const model = make(item);
    root.add(model);
    live[kind].push({ ...item, model });
  }
}
function sweep(kind) {
  live[kind] = live[kind].filter((o) => {
    if (o.gone || o.d < p.d - 14) { root.remove(o.model); return false; }
    return true;
  });
}

export function update(dt) {
  time += dt;
  if (game.mode === 'fly') fly(dt);
  else if (game.mode === 'won') { p.d += p.speed * dt; p.x *= 1 - dt * 3; p.y += (8.5 - p.y) * dt * 3; }
}

function fly(dt) {
  const L = course;
  for (const k of ['safe', 'magnet', 'star', 'turbo', 'ballWait']) p[k] = Math.max(0, p[k] - dt);
  if (p.regrowIn > 0 && (p.regrowIn -= dt) <= 0) {
    p.regrow--; p.shields = Math.min(MAX_SHIELDS, p.shields + 1);
    play('power'); toast('Your dragon shield grew back!', 'good');
  }

  // speed
  const canHover = jet.id === 'ice' && !p.riding;
  if (canHover && input.hover && p.fuel > 0.02 && !(p.hoverLock && !p.hovering)) { p.hovering = true; p.fuel = Math.max(0, p.fuel - dt / 4); if (p.fuel <= 0.02) p.hoverLock = true; }
  else { p.hovering = false; p.fuel = Math.min(1, p.fuel + dt / 9); if (p.fuel > 0.25) p.hoverLock = false; }
  const wasTurbo = p.wasTurbo;
  const want = p.hovering ? 0 : p.turbo > 0 ? L.speed * 2.1 : p.lane ? L.speed * 1.25 : L.speed;
  p.speed += (want - p.speed) * (1 - Math.exp(-dt * (p.hovering ? 9 : 5)));
  p.wasTurbo = p.turbo > 0;
  if (wasTurbo && !p.wasTurbo) p.safe = Math.max(p.safe, 1.2);
  const before = p.d;
  p.d += p.speed * dt;

  // steering
  const ix = input.x, iy = input.y;
  const quick = 1 + L.index * 0.07, grip = 1 - Math.exp(-dt * 9);
  p.vx += (ix * 22 * quick - p.vx) * grip;
  p.vy += (iy * 18 * quick - p.vy) * grip;
  const floor = jet.id === 'water' && !p.riding && !p.lane ? BOUNDS.dive : BOUNDS.yMin;
  const oldY = p.y;
  // Take a shortcut by being on its side of the creek when it opens.
  if (!p.lane) {
    const s = L.shortcuts.find((q) => before < q.from + q.ramp * 0.3 && p.d >= q.from + q.ramp * 0.3);
    if (s && p.x * s.side > 6 && p.y > 0) { p.lane = s; toast('You found the path!', 'good'); play('power'); }
  } else if (p.d >= p.lane.to) p.lane = null;
  if (p.lane) {
    const c = sideCreek(p.lane, p.d);
    p.x = clamp(p.x + p.vx * dt + c - sideCreek(p.lane, before), c - SIDE_HALF, c + SIDE_HALF);
  } else p.x = clamp(p.x + p.vx * dt, -BOUNDS.x, BOUNDS.x);
  p.y = clamp(p.y + p.vy * dt, floor, BOUNDS.yMax);
  if ((oldY > 0) !== (p.y > 0)) burst(p.x, 0.2, p.d, '#ffffff', 24, 11, 0.3);
  if (!p.lane && Math.abs(p.x) >= BOUNDS.x) p.vx = 0;

  // obstacles
  spawn('boxes', VIEW, (b) => M.makeBox(b, theme));
  for (const b of live.boxes) {
    if (b.kind === 'slider') b.x = b.baseX + Math.sin(time * b.rate + b.phase) * b.amp;
    if (b.broken || b.d + b.hd + 1.4 < before || b.d - b.hd - 1.6 > p.d) continue;
    const soft = b.kind === 'rock' ? 0.8 : b.kind === 'pillar' ? 0.94 : 1;
    if (Math.abs(b.x - p.x) < b.hx * soft + 1.15 && Math.abs(b.y - p.y) < b.hy * soft + 0.45) {
      if (p.turbo > 0) smash(b);
      else if (crash()) { smash(b); if (game.mode !== 'fly') return; }
    }
  }

  // creatures keep flying ahead of you, but slower than you
  const drift = Math.min(p.speed, L.speed);
  spawn('creatures', 170, (c) => { const m = M.makeCreature(CREATURES[c.id], false); m.rotation.y = Math.PI; return m; });
  for (const c of live.creatures) {
    if (c.taken) c.d += p.speed * dt; else c.d += drift * 0.45 * dt;
    const at = L.path(c.d);
    c.x = clamp(at.x + c.ox * 0.6 + Math.sin(time * 1.3 + c.phase), -12, 12);
    c.y = clamp(at.y + c.oy * 0.5 + Math.sin(time * 2 + c.phase) * 0.5, 2.2, 15);
  }
  const aim = nearestCreature(), [near, far] = catchRange(L.speed);
  p.inRange = !!aim && aim.dist >= near && aim.dist <= far;
  for (const c of live.creatures) {
    const on = c.taken || (p.inRange && aim.c === c);
    if (on !== !!c.tinted) { c.tinted = on; M.paint(c.model, on ? tintMat : null); }
  }

  // birds fly half as fast as you
  spawn('birds', 200, () => { const m = M.makeBird(theme.bird); m.rotation.y = Math.PI; return m; });
  for (const b of live.birds) {
    b.d += drift * 0.5 * dt; b.t += dt;
    const [ox, oy] = birdOffset(L.index, b.t);
    b.nx = b.x + ox; b.ny = Math.max(2, b.y + oy);
    if (Math.abs(b.d - p.d) < 1.9 && Math.hypot(b.nx - p.x, b.ny - p.y) < 1.75) {
      if (p.turbo > 0 || crash()) {
        b.gone = true; burst(b.nx, b.ny, b.d, theme.bird, 14, 10);
        if (game.mode !== 'fly') return;
      }
    }
  }

  // power-ups
  spawn('powers', 220, (o) => M.makePower(o.type));
  for (const o of live.powers) {
    if (!o.gone && Math.abs(o.d - p.d) < 2.2 + p.speed * dt && Math.hypot(o.x - p.x, o.y - p.y) < 2.6) { o.gone = true; getPower(o.type); }
  }

  // coins
  while (next.coins < L.coins.length && (L.coins[next.coins].d < p.d - 12 || L.coins[next.coins].taken)) next.coins++;
  for (let i = next.coins; i < L.coins.length; i++) {
    const c = L.coins[i];
    if (c.d > p.d + 75) break;
    if (c.taken) continue;
    if (p.magnet > 0 && c.d > p.d - 2 && Math.abs(c.x - p.x) < 24) {
      const k = 1 - Math.exp(-dt * 6);
      c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k; c.d += (p.d + 1 - c.d) * k * 0.5;
    }
    if (c.d > before - 1.6 && c.d < p.d + 1.8 && Math.abs(c.x - p.x) < 2.1 && Math.abs(c.y - p.y) < 1.8) {
      c.taken = true;
      const n = p.star > 0 ? 2 : 1;
      save.coins += n; p.coins += n;
      burst(c.x, c.y, p.d + 1, '#ffd52e', 3, 6, 0.2);
      play('coin');
    }
  }

  updateBalls(dt);
  updateRival(dt);
  if (game.mode !== 'fly') return;
  ['boxes', 'creatures', 'birds', 'powers'].forEach(sweep);
  engineSound(p.turbo > 0 ? 1.8 : 0.7 + Math.abs(p.vy) * 0.02);
  if (p.d >= L.length) win();
}

function updateBalls(dt) {
  live.balls = live.balls.filter((b) => {
    b.t += dt / 0.34;
    const c = b.target, k = Math.min(1, b.t);
    const reach = b.result === 'far' ? 0.55 : b.result === 'close' ? 2.4 : 1;
    const drop = b.result === 'far' ? k * k * 7 : 0, lift = b.result === 'close' ? k * 5 : Math.sin(k * Math.PI) * 1.5;
    b.model.position.set(b.x + (c.x - b.x) * k * reach, b.y + (c.y - b.y) * k * reach + lift - drop, -(p.d + (c.d - p.d) * k * reach));
    b.model.rotation.x -= dt * 16;
    if (b.t < 1) return true;
    root.remove(b.model);
    finishThrow(b);
    return false;
  });
}

// ---- The enemy plane ----
function updateRival(dt) {
  const progress = p.d / course.length;
  if (!rival && progress > 0.18 && progress < 0.25) {
    const strong = CREATURES.filter((c) => c.level === course.index)[course.index + 2];
    const model = M.makeJet({ id: 'rival', body: '#26262e', trim: '#ff2e4d', color: '#ff2e4d' });
    const buddy = M.makeCreature(strong, isEvolved(theme.rival));
    buddy.scale.setScalar(0.8);
    root.add(model, buddy);
    rival = { model, buddy, hp: 3, rel: 130, t: 0, wait: 3, x: 0, y: 9, level: theme.rival };
    toast(`Enemy plane! Its creature is level ${theme.rival}`, 'bad');
  }
  if (rival && !rival.done) {
    const r = rival;
    r.t += dt;
    const leave = progress > 0.85 || r.hp <= 0;
    r.rel += leave ? (r.hp <= 0 ? -10 : 60) * dt : (36 - r.rel) * dt * 1.2;
    const at = course.path(p.d + r.rel);
    r.x = at.x + Math.sin(r.t * 0.9) * 1.5;
    r.y = r.hp <= 0 ? r.y - dt * 14 : at.y + 1 + Math.sin(r.t * 1.7) * 0.6;
    if (r.hp <= 0) { r.model.rotation.z += dt * 9; if (Math.random() < 0.5) burst(r.x, r.y, p.d + r.rel, '#ff8a1f', 2, 5); }
    if (leave && (r.rel > 200 || r.y < -4)) { root.remove(r.model, r.buddy); rival = { done: true }; return cleanShots(dt); }
    const mine = save.partner === null ? 0 : save.owned[save.partner];
    if (!leave && r.rel < 60 && (r.wait -= dt) <= 0) {
      if (mine) {
        r.wait = 2.6;
        const m = new THREE.Mesh(M.GEO.gem, M.mat(jet.color, { glow: 0.9 })); m.scale.setScalar(0.4);
        root.add(m); live.bolts.push({ model: m, t: 0, x: partnerModel.position.x, y: partnerModel.position.y });
        play('zap');
        // Its creature only fights back if it is stronger than yours.
        if (r.level > mine) {
          const s = new THREE.Mesh(M.GEO.rock, M.mat('#ff2e4d', { glow: 1 })); s.scale.setScalar(0.7);
          root.add(s); live.shots.push({ model: s, rel: r.rel, from: r.rel, sx: r.x, sy: r.y, tx: p.x, ty: Math.max(p.y, 1.5) });
        }
      } else r.wait = 1;
    }
  }
  cleanShots(dt);
}
function cleanShots(dt) {
  live.bolts = live.bolts.filter((b) => {
    b.t += dt / 0.5;
    if (!rival || rival.done) { root.remove(b.model); return false; }
    b.model.position.set(b.x + (rival.x - b.x) * b.t, b.y + (rival.y - b.y) * b.t, -(p.d + rival.rel * b.t));
    if (b.t < 1) return true;
    root.remove(b.model);
    if (rival.hp > 0) {
      rival.hp -= isEvolved(save.owned[save.partner]) ? 2 : 1;
      burst(rival.x, rival.y, p.d + rival.rel, jet.color, 16, 10);
      if (rival.hp <= 0) {
        const n = p.star > 0 ? 100 : 50;
        save.coins += n; p.coins += n;
        play('smash'); toast(`Enemy plane beaten! +${n} coins`, 'good');
      }
    }
    return false;
  });
  live.shots = live.shots.filter((s) => {
    s.rel -= 24 * dt;
    const k = 1 - s.rel / s.from;
    const x = s.sx + (s.tx - s.sx) * k, y = s.sy + (s.ty - s.sy) * k;
    s.model.position.set(x, y, -(p.d + s.rel));
    s.model.rotation.x += dt * 8;
    const hit = Math.abs(s.rel) < 1.4 && Math.hypot(x - p.x, y - p.y) < 1.7 && (p.turbo > 0 || crash());
    if (hit || s.rel < -10) { root.remove(s.model); return false; }
    return true;
  });
}

// ---- Drawing ----
export function draw(dt) {
  const menu = game.mode === 'menu';
  const z = -p.d;
  p.bank += (-p.vx * 0.035 - p.bank) * Math.min(1, dt * 10);
  p.tilt += (p.vy * 0.022 - p.tilt) * Math.min(1, dt * 10);
  const blink = p.safe > 0 && p.d > 5 && game.mode === 'fly' && Math.floor(time * 14) % 2 === 0;

  if (menu) {
    const bob = Math.sin(time * 1.4) * 0.35;
    jetModel.position.set(0, 7 + bob, z);
    jetModel.rotation.set(0.04, 0, Math.sin(time * 0.9) * 0.14);
    if (partnerModel) { partnerModel.position.set(3.6, 7.2 - bob, z + 1); partnerModel.rotation.set(0, 0, 0); }
    p.d += dt * 16;
  } else if (game.mode === 'fly' || game.mode === 'won' || game.mode === 'paused') {
    jetModel.position.set(p.x, p.y, z);
    jetModel.rotation.set(p.tilt, p.bank * 0.25, p.bank);
    jetModel.visible = !p.riding && !blink;
    if (partnerModel) {
      const m = partnerModel;
      if (p.riding) { m.position.set(p.x, p.y, z); m.rotation.set(p.tilt, 0, p.bank); m.scale.setScalar(1.05); m.visible = !blink; }
      else {
        const side = p.x > 4 ? -1 : p.x < -4 ? 1 : (p.side || 1); p.side = side;
        const k = 1 - Math.exp(-dt * 5);
        m.position.x += (p.x + side * 3.6 - m.position.x) * k;
        m.position.y += (Math.max(p.y, 1.5) + 0.6 + Math.sin(time * 3) * 0.2 - m.position.y) * k;
        m.position.z = z + 1.2; m.scale.setScalar(0.62); m.rotation.set(p.tilt * 0.6, 0, p.bank * 0.7);
      }
    }
  }
  if (!menu) drawFriends(dt);
  if (partnerModel) M.flap(partnerModel, time, 9);
  jetModel.userData.flames.forEach((f) => f.scale.set(0.4, (p.turbo > 0 ? 2.8 : 1) + Math.random() * 0.4, 0.4));
  if (jetModel.userData.prop) jetModel.userData.prop.rotation.z += dt * 30;
  if (jetModel.userData.rotor) jetModel.userData.rotor.rotation.y += dt * (p.hovering ? 34 : 14);

  // live things
  for (const b of live.boxes) { b.model.position.set(b.x, b.y, -b.d); if (b.kind === 'rock') b.model.rotation.y += b.spin * dt * 0.6; }
  for (const c of live.creatures) {
    c.model.position.set(c.x, c.y, -c.d);
    M.flap(c.model, time + c.phase, 11);
    c.model.rotation.z = Math.sin(time * 2.2 + c.phase) * 0.12;
    c.model.scale.setScalar(c.taken ? Math.max(0.3, c.model.scale.x - dt * 2.4) : 1.25);
  }
  for (const b of live.birds) { b.model.position.set(b.nx ?? b.x, b.ny ?? b.y, -b.d); M.flap(b.model, time + b.t, 12, 0.7); }
  for (const o of live.powers) { o.model.position.set(o.x, o.y + Math.sin(time * 2.5 + o.d) * 0.25, -o.d); o.model.rotation.y = o.type === 'star' || o.type === 'magnet' ? Math.sin(time * 2 + o.d) * 0.7 : time * 2 + o.d; }
  tintMat.emissiveIntensity = 0.55 + Math.sin(time * 16) * 0.25;
  if (rival?.model && !rival.done) {
    const r = rival;
    r.model.position.set(r.x, r.y, z - r.rel);
    if (r.hp > 0) r.model.rotation.z = Math.cos(r.t * 0.9) * -0.3;
    r.buddy.position.set(r.x - 3.6, r.y + 0.8, z - r.rel); M.flap(r.buddy, time, 10);
  }
  if (portal) { portal.children[0].rotation.z += dt; portal.userData.disc.material.uniforms.t.value = time; }

  let n = 0;
  if (!menu) for (let i = next.coins; i < course.coins.length && n < 160; i++) {
    const c = course.coins[i];
    if (c.d > p.d + 230) break;
    if (c.taken) continue;
    tmp.position.set(c.x, c.y, -c.d); tmp.rotation.set(0, time * 3 + c.d * 0.08, 0); tmp.scale.setScalar(1); tmp.updateMatrix();
    coinMesh.setMatrixAt(n++, tmp.matrix);
  }
  coinMesh.count = n; coinMesh.instanceMatrix.needsUpdate = true;

  bits.list.forEach((b, i) => {
    if (b.life > 0) { b.life -= dt; b.pos.addScaledVector(b.vel, dt); b.vel.y -= 12 * dt; }
    tmp.position.copy(b.pos); tmp.rotation.set(b.life * 9, b.life * 7, 0); tmp.scale.setScalar(b.life > 0 ? b.size * b.life / b.max : 0); tmp.updateMatrix();
    bits.mesh.setMatrixAt(i, tmp.matrix);
  });
  bits.mesh.instanceMatrix.needsUpdate = true;

  const out = game.mode === 'out';
  shadow.visible = !menu && !out && p.y > 0.3;
  shadow.position.set(p.x, 0.12, z); shadow.scale.setScalar(clamp(1.35 - p.y * 0.04, 0.6, 1.4));
  bubble.visible = !out && p.shields > 0; bubble2.visible = !out && p.shields > 1;
  bubble.position.set(p.x, menu ? 7 : p.y, z); bubble2.position.copy(bubble.position);
  bubble.scale.set(2.9, 1.7, 3); bubble2.scale.set(3.3, 2, 3.4); bubble2.rotation.y = time;

  // scenery follows along
  const mid = menu ? z : z - 280;
  water.position.set(0, 0, mid); bed.position.z = mid; sea.position.z = mid; sea.visible = theme.prop === 'island' && camera.position.y > 0.2; banks.forEach((b) => { b.position.z = mid; });
  waterTex.offset.y = (-mid / 12) % 1;
  const first = Math.floor((p.d - 20) / 9), lastSlot = Math.floor((p.d + VIEW + 10) / 9);
  for (const [k, m] of props) if (k < first * 2 || k > lastSlot * 2 + 1) { scene.remove(m); props.delete(k); }
  for (let s = first; s <= lastSlot; s++) for (const side of [0, 1]) {
    const k = s * 2 + side;
    if (props.has(k)) continue;
    const h = Math.abs(Math.sin(k * 127.1) * 43758.5) % 1, h2 = Math.abs(Math.sin(k * 311.7) * 9871.3) % 1, dir = side ? 1 : -1;
    const m = propPool[Math.floor(h * propPool.length)].clone();
    const cut = course.shortcuts.find((q) => q.side === dir && s * 9 > q.from - 6 && s * 9 < q.to + 6);
    let x = 22 + h2 * h2 * (theme.prop === 'island' ? 38 : 60);
    if (cut) { // keep the side creek clear, with a few things on the strip of land in between
      const c = Math.abs(sideCreek(cut, s * 9));
      x = c > 33 && h < 0.35 ? 22 : c + 14 + h2 * (theme.prop === 'island' ? 8 : 40);
      if (x === 22) m.scale.multiplyScalar(0.55);
    }
    m.position.set(dir * x, 0.4, -s * 9);
    m.rotation.y = h * 6;
    scene.add(m); props.set(k, m);
  }

  // camera
  shake = Math.max(0, shake - dt * 2.4);
  if (menu) {
    const wide = camera.aspect > 1;
    const a = Math.sin(time * 0.22) * 0.35 + 0.6;
    camera.position.set(Math.sin(a) * 9, 8.8, z - Math.cos(a) * 9);
    camera.lookAt(wide ? 0.6 : 1, wide ? 6.6 : 6.4, z);
  } else {
    const back = p.turbo > 0 ? 13.5 : 11;
    p.back = (p.back || 11) + (back - (p.back || 11)) * Math.min(1, dt * 4);
    const wob = calm ? 0 : shake * shake * 0.7;
    const mid0 = p.lane ? sideCreek(p.lane, p.d) : 0;
    const camX = mid0 + (p.x - mid0) * 0.82;
    p.camX = (p.camX ?? camX) + (camX - (p.camX ?? camX)) * (1 - Math.exp(-dt * 12));
    camera.position.set(p.camX + (Math.random() - 0.5) * wob, p.y * 0.86 + (p.y < 0 ? 1.6 : 3.1) + (Math.random() - 0.5) * wob, z + p.back);
    camera.lookAt(p.camX + (p.x - p.camX) * 0.4, p.y * 0.9 + 0.7, z - 16);
  }
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  const under = camera.position.y < 0.2;
  scene.fog.color.copy(under ? waterFog : fogColor);
  scene.fog.near = under ? 8 : 90; scene.fog.far = under ? 95 : VIEW;
  sky.visible = !under; stars.visible = !under && !!theme.night;
  renderer.setClearColor(under ? waterFog : fogColor);
  renderer.render(scene, camera);
}

// What the screen needs to show.
export function status() {
  return { p, jet, course, levelCreatures: CREATURES.filter((c) => c.level === course.index), mode: game.mode, rival };
}
