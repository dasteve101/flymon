// The flying part: steering, obstacles, catching, power-ups and crashing.
import * as THREE from '../vendor/three.min.js';
import { JETS, POWERS, LEVELS, MAX_SHIELDS, LEVEL_BONUS, CATCH_COINS, WILD_FROM, DOUBLES } from './data.js';
import { CREATURES, formOf, creatureName, crashesFor } from './creatures.js';
import { buildLevel, birdOffset, catchRange, sideCreek, SIDE_HALF, BOUNDS } from './level.js';
import { save, store, team } from './save.js';
import { mix, mixed, powerOf } from './powers.js';
import { play, engineSound } from './sound.js';
import { initWorld, setWorld, moveWorld, render, watchSpeed, setMouths, VIEW } from './world.js';
import { middle, fillTunnel, tunnelWay, PAST, ROOM, RAMP, TOP, KEEP } from './tunnel.js';
import { USES, GHOST_SECONDS, RUSH_SECONDS, BUILD_WAIT } from './magic.js';
import * as M from './models.js';
import { shirtPrint } from './shirt.js';

const clamp = THREE.MathUtils.clamp;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const input = { x: 0, y: 0, hover: false };

export const game = {
  mode: 'menu', // menu, fly, paused, out, won
  on: {},       // the screens plug in here: toast, over, won, caught
};

let scene, camera;
let course, theme, root, jetModel, twinModel, jet, partnerModel, rival, portal, coinMesh, orbTemplate, shadow, bubbles, tintMat;
let friends = [], flock = [], person = null, tunnels = [], walls = [], builds = 0, ghostMat = null;
let bits;
let live = { boxes: [], creatures: [], birds: [], powers: [], balls: [], shots: [], bolts: [] };
let next = {};
let p, time = 0, shake = 0;
const look = new THREE.Vector3(), tmp = new THREE.Object3D(), color = new THREE.Color();

export function initGame(canvas) {
  ({ scene, camera } = initWorld(canvas));

  const rim = new THREE.TorusGeometry(0.6, 0.09, 8, 26), face = new THREE.CylinderGeometry(0.58, 0.58, 0.1, 26).rotateX(Math.PI / 2);
  const mark = new THREE.OctahedronGeometry(0.27, 0).scale(1, 1.25, 0.42);
  coinMesh = new THREE.InstancedMesh(THREE.mergeGeometries([rim, face, mark].map((g) => (g.index ? g.toNonIndexed() : g))),
    new THREE.MeshStandardMaterial({ color: '#ffc230', metalness: 0.95, roughness: 0.24, emissive: '#c97800', emissiveIntensity: 0.38 }), 480);
  coinMesh.castShadow = true;
  coinMesh.frustumCulled = false;
  scene.add(coinMesh);

  shadow = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 2;
  scene.add(shadow);
  // Shields: up to three glassy shells, one inside the other.
  bubbles = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(['#4fe9ff', '#7fb4ff', '#d59bff'][i]) } },
      vertexShader: 'varying float r; void main(){ vec3 n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); r=1.-abs(dot(n,normalize(-p.xyz))); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'varying float r; uniform vec3 c; void main(){ gl_FragColor=vec4(c*(pow(r,4.)*.75+.012),1.); }',
    }));
    m.scale.set(2.9 + i * 0.35, 1.6 + i * 0.3, 3.1 + i * 0.35);
    scene.add(m);
    return m;
  });

  const bitMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial(), 240);
  bitMesh.frustumCulled = false;
  bits = { mesh: bitMesh, list: Array.from({ length: 240 }, () => ({ life: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), size: 0 })), i: 0 };
  for (let i = 0; i < 240; i++) bitMesh.setColorAt(i, color.set('#fff'));
  scene.add(bitMesh);

  tintMat = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  showMenu(save.level);
}

// Frees the memory of a one-off model.
const drop = (model) => model.traverse((o) => o.geometry?.dispose());

function clearRun() {
  if (root) scene.remove(root);
  root = new THREE.Group();
  scene.add(root);
  for (const b of live.boxes) drop(b.model);
  live = { boxes: [], creatures: [], birds: [], powers: [], balls: [], shots: [], bolts: [] };
  next = { boxes: 0, creatures: 0, birds: 0, powers: 0, coins: 0 };
  rival = null; person = null; partnerModel = null; portal = null; friends = []; flock = []; tunnels = []; walls = []; builds = 0; setMouths([]);
}

function setup(index, below = false) {
  clearRun();
  course = buildLevel(index, below);
  theme = LEVELS[index];
  setWorld(theme, course);
  jet = JETS.find((j) => j.id === save.jet) || JETS[0];
  jetModel = M.makeJet(jet);
  twinModel = M.makeJet(jet);
  twinModel.visible = false;
  root.add(jetModel, twinModel);
  tintMat.color.set(jet.color); tintMat.emissive.set(jet.color);
  orbTemplate = M.makeOrb(jet.color);
  // Everything picked on the Combine screen. When the jet is gone you keep the mixed creature powers.
  const picked = mixed(save), pairs = picked.creatures.map((id) => [CREATURES[id], save.owned[id]]);
  const mods = mix(picked.jets, pairs);
  p = {
    mods, pairs, jetCrashCoins: mods.crashCoins, left: { smash: 0, birds: 0, block: 0, rescue: 0 }, luck: 0, grow: 0, bonus: 0,
    below, tun: null, mine: false, uses: { ...USES }, ghost: 0, buildWait: 0, turboFull: 1, push: 0, warn: 0, cave: 0, x: 0, y: below ? -4 : 7, vx: 0, vy: 0, d: 0, speed: course.speed, bank: 0, tilt: 0,
    shields: 0, chances: mods.chances, doubles: mods.buttons.includes('double') ? DOUBLES : 0, twin: false,
    roll: 0, rollWait: 0, rollDir: 1, safe: 1.5, magnet: 0, star: 0, turbo: 0, fuel: 1, hovering: false,
    riding: false, hp: 0, team: save.julius ? team() : [], rider: null, ballWait: 0, coins: 0, caught: 0, lane: null, trail: [],
  };
  gain(mods);
}
// Powers you get once, at the start or when you jump onto a creature.
function gain(m) {
  p.shields = Math.min(MAX_SHIELDS, p.shields + m.shields);
  for (const k in p.left) p.left[k] += m[k];
  p.turbo = Math.max(p.turbo, m.rocket);

}

// Pretend friends. They fly behind you in the same jet as yours, going where you went, and nothing hurts them.
const FRIEND_SPOTS = [{ back: 3.6, side: -4.6 }, { back: 3.6, side: 4.6 }, { back: 1.2, side: 8.4 }];
function makeFriends() {
  return FRIEND_SPOTS.slice(0, save.friends).map((spot, i) => {
    const model = M.makeJet(jet), label = M.makeLabel(save.names[i] || `Friend ${i + 1}`, '#ffffff');
    model.scale.setScalar(0.82);
    root.add(model, label);
    return { ...spot, model, label, x: spot.side, y: 7, roll: 0 };
  });
}
function drawFriends(dt) {
  p.trail.push([p.d, p.x, p.y]);
  while (p.trail.length > 2 && p.trail[1][0] < p.d - 14) p.trail.shift();
  friends.forEach((f, i) => {
    const d = p.d - f.back, spot = p.trail.find((t) => t[0] >= d - 4) || [0, p.x, p.y];
    const mid = p.tun ? middle(p.tun, d).x : p.lane ? sideCreek(p.lane, d) : 0, room = p.tun ? 4 : p.lane ? 7 : 14.5;
    const side = i === 2 && p.x - mid > 3 ? -f.side : f.side; // the third friend picks the side with more room
    const k = 1 - Math.exp(-dt * 7), old = f.x;
    f.x += (clamp(spot[1] + side * (p.lane ? 0.8 : 1), mid - room, mid + room) - f.x) * k;
    f.y += (spot[2] - 0.5 + Math.sin(time * 1.7 + i * 2) * 0.3 - f.y) * k;
    f.roll += ((old - f.x) * 2.4 - f.roll) * Math.min(1, dt * 6);
    f.model.position.set(f.x, f.y, -d);
    f.model.rotation.z = f.roll;
    M.runJet(f.model, time, dt, p.turbo > 0, p.hovering);
    f.label.position.set(f.x, f.y + 1.15, -d);
  });
}

// ---- Tunnels ----
// Tunnels dug on earlier flights are still there, with more rocks in them every time.
function openTunnels(index) {
  for (const t of save.tunnels[index] || []) { t.age++; addTunnel({ ...t }); }
  store();
  setMouths(tunnels);
}
function addTunnel(t) {
  t.rocks = fillTunnel(t, course.speed);
  t.model = M.makeTunnel(t);
  root.add(t.model);
  if (!t.wall) { clearMouth(t.from, t.from + RAMP, t.x); clearMouth(t.to - RAMP, t.to, middle(t, t.to).x); }
  for (let d = t.from + RAMP, i = 0; d < t.to - (t.wall ? PAST + 6 : RAMP); d += 3.4, i++) if (i % 10 < 7) course.coins.push({ d, ...tunnelWay(t, t.rocks, d), t });
  course.coins.sort((a, b) => a.d - b.d);
  tunnels.push(t);
}
// Nothing stands in the way in or out.
function clearMouth(a, b, x) {
  const inWay = (o) => o.d > a - 6 && o.d < b && Math.abs(o.x - x) < o.hx + 6 && o.y - o.hy < -5 && o.hx < 12;
  course.boxes = [...course.boxes.slice(0, next.boxes), ...course.boxes.slice(next.boxes).filter((o) => !inWay(o))];
  for (const o of live.boxes) if (!o.broken && inWay(o)) { o.broken = true; root.remove(o.model); drop(o.model); }
}
function dig() {
  const no = (text) => { toast(text, 'dull'); play('no'); };
  if (p.tun) { if (!p.mine) no("You're already in a tunnel"); else if (p.d > p.tun.from + RAMP) goUp(); return; }
  if (p.lane) return no('Dig in the big creek');
  if (p.d + 110 > course.length) return no('Too close to the portal');
  const t = { from: p.d + 14, to: course.length + PAST, x: clamp(p.x, -4, 4), age: 0, wall: true };
  for (const o of tunnels) if (o.to > t.from - 10) { o.gone = true; o.model.visible = false; } // older ones wait until we know how long this one is
  clearMouth(t.from, t.from + RAMP, t.x);
  addTunnel(t);
  setMouths(tunnels.filter((o) => !o.gone));
  enter(t); p.mine = true;
  burst(t.x, -8, t.from, '#b04dff', 50, 14, 0.6); burst(t.x, -8, t.from, '#6b5140', 40, 12, 0.7);
  play('smash'); toast('Digging a tunnel!', 'good');
}
function enter(t) {
  const m = middle(t, p.d);
  Object.assign(p, { tun: t, mine: false, push: 0, warn: 0, tunAt: p.d, tunOff: Math.max(0, Math.hypot(p.x - m.x, p.y - m.y) - ROOM) });
}
// Ends the tunnel you are digging with a way up, just ahead of the jet.
function goUp() {
  const t = p.tun;
  if (!t?.wall || !p.mine) return;
  if (p.d + 60 > course.length) { toast('The portal is right here!', 'good'); return; }
  p.mine = false; t.wall = false; t.to = p.d + 50;
  t.rocks = t.rocks.filter((r) => { const keep = r.d < p.d + 6; if (!keep && r.model) { root.remove(r.model); drop(r.model); } return keep; });
  for (const c of course.coins) if (c.t === t && c.d > p.d + 8) c.taken = true;
  root.remove(t.model); drop(t.model);
  t.model = M.makeTunnel(t); root.add(t.model);
  clearMouth(t.to - RAMP, t.to, middle(t, t.to).x);
  keepTunnel(t);
  toast('Going up!', 'good'); play('power');
}
function keepTunnel(t) { // remembers it for your next flights
  const { from, to, x, age, wall } = t, apart = (o) => o.to < from - 10 || o.from > to + 10;
  for (const o of tunnels) if (o.gone && apart(o)) { o.gone = false; o.model.visible = true; }
  save.tunnels[course.index] = [...(save.tunnels[course.index] || []).filter(apart), { from, to, x, age, wall }].slice(-KEEP);
  store();
  setMouths(tunnels.filter((o) => !o.gone));
}
function flyTunnel(dt, before) {
  const t = p.tun, m = middle(t, p.d), old = middle(t, before);
  p.x += p.vx * dt + m.x - old.x; p.y += p.vy * dt + m.y - old.y;
  // slide in from wherever you were, then stay inside the walls
  const room = ROOM + p.tunOff * (1 - clamp((p.d - p.tunAt) / 26, 0, 1)), dx = p.x - m.x, dy = p.y - m.y, r = Math.hypot(dx, dy);
  if (r > room) { p.x = m.x + dx / r * room; p.y = m.y + dy / r * room; }
  if (t.wall) {
    if (!p.warn && course.length - p.d < p.speed * 5) { p.warn = 1; toast('The portal is in the tunnel!', 'good'); play('power'); }
    // push up against the roof to come out of a tunnel you are digging
    p.push = p.mine && input.y > 0 && dy > ROOM * 0.55 && p.d > t.from + RAMP ? p.push + dt : 0;
    if (p.push > 0.45) { p.push = 0; goUp(); }
  }
  for (const b of t.rocks) {
    if (b.d < p.d + 90 && b.d > p.d - 14 && !b.model) { b.model = M.makeCaveRock(b); b.in = 0; root.add(b.model); }
    if (b.model && b.d < p.d - 14) { root.remove(b.model); drop(b.model); b.model = null; b.broken = true; }
    if (b.model) b.in = Math.min(1, b.in + (b.d < p.d + 75 ? dt * 1.4 : 0));
  }
  if (p.d >= t.to) { p.tun = null; p.safe = Math.max(p.safe, 2.4); burst(p.x, p.y, p.d, '#b04dff', 24, 9); }
}
function findTunnel(before) {
  const t = tunnels.find((o) => !o.gone && before < o.from && p.d >= o.from && p.y < 0 && Math.abs(p.x - o.x) < 5.2);
  if (t) { enter(t); toast('You found a tunnel!', 'good'); play('power'); }
}

// ---- The Magic Jet's other buttons ----
// Builds something across the creek. Only you can fly through it, and it clears whatever was standing there.
function build() {
  if (p.buildWait > 0) return;
  p.buildWait = BUILD_WAIT;
  const d = p.d + 46, kind = builds++ % 3, t = p.tun;
  const at = t ? { ...middle(t, d), w: 12, h: 12 } : { x: p.lane ? sideCreek(p.lane, d) : 0, y: 4, w: p.lane ? 15 : 34, h: 27 };
  for (const b of t ? t.rocks : course.boxes.slice(next.boxes)) if (!b.model && Math.abs(b.d - d) < 7 && Math.abs(b.x - at.x) < at.w / 2 + b.hx) b.broken = b.gone = true;
  if (!t) course.boxes = course.boxes.filter((b) => !b.gone);
  for (const b of t ? t.rocks : live.boxes) if (b.model && !b.broken && Math.abs(b.d - d) < 7 && Math.abs(b.x - at.x) < at.w / 2 + b.hx) { b.broken = true; root.remove(b.model); drop(b.model); }
  const model = M.makeBuilding(kind, at.w, at.h);
  model.position.set(at.x, at.y, -d); root.add(model);
  walls.push({ d, model, h: at.h, y: at.y, t: 0 });
  for (let i = 0; i < 5; i++) burst(at.x + (i - 2) * at.w / 5, at.y, d, '#c79bff', 10, 12, 0.4);
  play('evolve'); toast(['Magic wall!', 'Magic castle!', 'Magic rainbow!'][kind], 'good');
}
function updateWalls(dt, before) {
  walls = walls.filter((w) => {
    w.t = Math.min(1, w.t + dt * 2.5);
    w.model.scale.y = 0.05 + 0.95 * w.t; w.model.position.y = w.y - w.h / 2 * (1 - w.model.scale.y); // it rises out of the ground
    if (before < w.d && p.d >= w.d) { burst(p.x, p.y, p.d + 2, '#e3c8ff', 40, 13, 0.35); play('power'); }
    const r = rival;
    if (r?.model && !r.done && r.hp > 0 && !p.tun && p.d + r.rel > w.d - 1 && p.d + r.rel < w.d + 6) { r.hp = 0; beatRival('The enemy plane hit it!'); }
    for (const b of live.birds) if (!b.gone && Math.abs(b.d - w.d) < 1.5) { b.gone = true; burst(b.nx ?? b.x, b.ny ?? b.y, b.d, theme.bird, 14, 10); }
    for (const q of live.shots) if (Math.abs(p.d + q.rel - w.d) < 1.5) q.rel = -99;
    if (w.d > p.d - 14) return true;
    root.remove(w.model); return false;
  });
}
function use(kind) { // for powers that only work a few times. True when there is one left
  if (p.uses[kind] > 0) { p.uses[kind]--; return true; }
  toast('All used up', 'dull'); play('no');
  return false;
}
function rush() {
  if (p.turbo > 10) return;
  if (!use('rush')) return;
  p.turbo = p.turboFull = RUSH_SECONDS;
  play('win'); toast('Super Turbo!', 'good');
}
function ghost() {
  if (p.ghost > 0 || !use('ghost')) return;
  p.ghost = GHOST_SECONDS; p.safe = Math.max(p.safe, GHOST_SECONDS);
  burst(p.x, p.y, p.d, '#ffffff', 30, 9); play('shield'); toast('Ghost! Fly through everything!', 'good');
}
function rain() {
  if (!use('rain')) return;
  const add = [], t = p.tun && p.d > p.tun.from + 20 ? p.tun : null;
  for (let i = 0; i < 90; i++) {
    const d = p.d + 34 + i * 1.3, m = t ? middle(t, d) : { x: p.lane ? sideCreek(p.lane, d) : 0, y: 0 };
    if (d > course.length - 4 || (t && d > t.to - RAMP)) break;
    const wide = t ? 3 : p.lane ? 4 : 11, y = t ? m.y + Math.random() * 5 - 2.5 : p.y < 0 ? -1.8 - Math.random() * 4 : 2.5 + Math.random() * 11;
    add.push({ d, x: m.x + (Math.random() * 2 - 1) * wide, y: y + (t ? 0 : 24), land: y, ...(t ? { t } : {}) });
  }
  p.falling = [...(p.falling || []), ...add];
  course.coins = [...course.coins.slice(0, next.coins), ...[...course.coins.slice(next.coins), ...add].sort((a, b) => a.d - b.d)];
  play('coin'); toast('Coin rain!', 'good');
}

// The special buttons: roll for the Wooden Jet, double for the Fire Jet. (Hovering is held down instead.)
export function usePower(kind = p.mods.buttons.find((b) => b !== 'hover')) {
  if (game.mode !== 'fly' || p.riding || !p.mods.buttons.includes(kind)) return;
  if (kind === 'roll' && p.rollWait <= 0) {
    p.roll = 0.75; p.rollWait = 0.9; p.zip = Math.sign(input.x); p.rollDir = (p.zip || Math.sign(p.vx)) > 0 ? -1 : 1;
    play('throw');
  }
  if (kind === 'tunnel') dig();
  if (kind === 'build') build();
  if (kind === 'rush') rush();
  if (kind === 'ghost') ghost();
  if (kind === 'rain') rain();
  if (kind === 'double') {
    if (p.twin) toast('You already have two jets', 'dull');
    else if (p.doubles <= 0) { toast('No doubles left', 'dull'); play('no'); }
    else { p.doubles--; p.twin = true; burst(p.x + 2, p.y, p.d, '#ff7a12', 26, 10); play('power'); toast('Two jets!', 'good'); }
  }
}

// With the magic code, all your creatures go where you go: in the air, under the water and into tunnels.
const under = () => p.y < 0;
function makeFlock() {
  if (p.team.length) shirtPrint(); // get the rider's shirt ready before it is needed
  return p.team.map((id, i) => {
    const model = M.makeCreature(CREATURES[id], formOf(save.owned[id]));
    // only the first few get shadows and reflections, so a big flock still runs smoothly
    if (i > 5) model.traverse((o) => { o.castShadow = false; o.layers.set(1); });
    root.add(model);
    return { id, model, x: p.x + (i % 2 ? 5 : -5), y: p.y + 1, seed: i * 1.7 };
  });
}
function drawFlock(dt) {
  const n = flock.length, size = n > 24 ? 0.34 : n > 10 ? 0.44 : 0.58, gap = size * 3.2, wide = n > 24 ? 5 : 4;
  const mid = p.lane ? sideCreek(p.lane, p.d) : 0, room = p.lane ? 9 : 17;
  flock.forEach((f, i) => { // two groups, one on each side, so you can always see ahead
    const side = i % 2 ? 1 : -1, k = i >> 1, col = k % wide, row = Math.floor(k / wide);
    let x = clamp(p.x + side * (3.3 + col * gap), mid - room, mid + room), y;
    if (p.tun) { // a tunnel only has room for a few
      const m = middle(p.tun, p.d + 2.6);
      f.model.visible = i < 4;
      x = clamp(p.x + side * 2.8, m.x - 3.6, m.x + 3.6); y = clamp(p.y + (i < 2 ? 1.6 : -1.4), m.y - 3, m.y + 3);
    } else {
      f.model.visible = true;
      y = under() ? Math.max(-8.2, Math.min(-1.3, p.y + 1.1) - row * gap * 0.75 - (col % 2) * 0.35) : Math.max(1.6, p.y + 1.1) + row * gap * 0.85 + (col % 2) * 0.35;
    }
    const ease = 1 - Math.exp(-dt * (6 - Math.min(3, k * 0.25))), old = f.x;
    f.x += (x - f.x) * ease;
    f.y += (y + Math.sin(time * 2.6 + f.seed) * 0.22 - f.y) * ease;
    f.model.position.set(f.x, f.y, -p.d - 2.6 + col * 0.9 + row * 0.5);
    f.model.rotation.set(p.tilt * 0.6, 0, clamp((old - f.x) * 3, -0.6, 0.6));
    f.model.scale.setScalar(size);
    M.flap(f.model, time + f.seed, 9);
  });
}
const attacker = () => (p.tun ? null : p.riding ? p.rider : p.team[0] ?? null);
const jetZaps = () => !p.tun && attacker() === null && p.mods.hunter > 0; // or the jet does it, with a zapping power // the creature that fights the enemy plane

export function showMenu(index) {
  setup(index);
  const ids = team();
  if (ids.length) {
    const id = ids[0];
    partnerModel = M.makeCreature(CREATURES[id], formOf(save.owned[id]));
    root.add(partnerModel);
  }
  game.mode = 'menu';
  engineSound(0);
}
export function refreshMenu() { if (game.mode === 'menu') showMenu(save.level); }

// below: stay under the water for the whole flight
export function startLevel(index, below = false) {
  setup(index, below);
  save.level = index; store();
  course.shortcuts.forEach((s) => root.add(makeSigns(s)));
  openTunnels(index);
  friends = makeFriends();
  flock = makeFlock();
  portal = makePortal();
  root.add(portal);
  input.x = input.y = 0; input.hover = false;
  game.mode = 'fly';
}

// Arrows that show where a path starts.
function makeSigns(s) {
  const g = new THREE.Group();
  for (const back of [1.7, 0.8]) {
    const sign = M.makeSign(s.side);
    sign.position.set(s.side * 7.5, p.below ? -2.6 : 12.5, -(s.from - course.speed * (back - 0.8)));
    if (p.below) sign.scale.multiplyScalar(0.5);
    g.add(sign);
  }
  return g;
}

function makePortal() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11, 0.9, 20, 80), new THREE.MeshStandardMaterial({ color: '#ffc230', metalness: 1, roughness: 0.22, emissive: '#ff9a00', emissiveIntensity: 0.35 }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(10.8, 40), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float t;
      void main(){ float r=length(v), a=atan(v.y,v.x);
        float s=.5+.5*sin(a*4.+r*11.-t*5.);
        vec3 c=mix(vec3(.36,.12,.85),vec3(.25,.95,1.),s); c=mix(vec3(1.),c,smoothstep(0.,.45,r));
        gl_FragColor=vec4(c*(1.1+.5*s),.94); }`,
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
function throwRange() { // how close and how far a throw works
  const [near, far] = catchRange(course.speed), more = (far - near) * p.mods.aim / 2;
  return [near - more, far + more];
}
function nearestCreature() {
  let best = null, dist = Infinity;
  if (p.lane || p.tun) return null; // creatures stay on the main creek
  for (const c of live.creatures) {
    if (c.taken || c.d < p.d) continue;
    const k = Math.hypot(c.d - p.d, c.x - p.x, c.y - p.y);
    if (k < dist) { best = c; dist = k; }
  }
  return best && { c: best, dist };
}

export function throwBall() {
  if (game.mode !== 'fly' || p.ballWait > 0) return;
  if (course.index < WILD_FROM) { toast('Wild creatures are in levels 4, 5 and 6', 'dull'); p.ballWait = 0.3; return; }
  const target = nearestCreature();
  if (!target || target.dist > 150) { toast('No creature near', 'dull'); play('no'); p.ballWait = 0.3; return; }
  const [near, far] = throwRange();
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
  p.caught++;
  if (!save.caught.includes(c.id)) save.caught.push(c.id);
  const n = (CATCH_COINS + p.mods.catch) * (p.star > 0 ? 2 : 1);
  save.coins += n; p.coins += n;
  toast(`You caught ${kind.names[0]}! +${n} coins`, 'good');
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
// Some powers save you from one kind of thing, a few times each flight.
function saved(kind, text) {
  if (p.left[kind] <= 0 || p.safe > 0) return false;
  p.left[kind]--;
  p.safe = 0.7;
  shake = Math.max(shake, 0.4);
  play('shield'); toast(text, 'good');
  return true;
}
function crash() {
  const hit = takeHit();
  if (hit && game.mode === 'fly') p.safe += p.mods.after;
  return hit;
}
function takeHit() {
  if (p.safe > 0 || game.mode !== 'fly') return false;
  shake = 1;
  if (p.shields > 0) {
    p.shields--;
    p.safe = 1.6;
    burst(p.x, p.y, p.d, '#6ff5ff', 34, 14);
    play('shield');
    toast('Your shield broke!', 'bad');
    return true;
  }
  if (p.twin && !p.riding) { // the other jet takes over
    p.twin = false; p.safe = 1.8;
    play('crash'); burst(p.x + 2.4, p.y, p.d, '#ff7a12', 40, 15, 0.5);
    toast('Your other jet took over!', 'bad');
    return true;
  }
  if (p.chances > 1 && !p.riding) {
    p.chances--; p.safe = 2;
    play('crash'); burst(p.x, p.y, p.d, '#6fd6ff', 40, 15, 0.45);
    toast(p.chances === 1 ? 'Last chance!' : `${p.chances} chances left!`, 'bad');
    return true;
  }
  play('crash');
  burst(p.x, p.y, p.d, '#ff8a1f', 40, 16, 0.5);
  burst(p.x, p.y, p.d, '#3a3a4a', 20, 12, 0.6);
  if (p.riding && --p.hp > 0) {
    p.safe = 2.2;
    toast(`${creatureName(CREATURES[p.rider], save.owned[p.rider])} has ${p.hp === 1 ? 'one chance' : `${p.hp} chances`} left!`, 'bad');
    return true;
  }
  if (!under() && !p.team.length && p.left.rescue > 0) {
    p.left.rescue--; p.safe = 2.2;
    toast('Rescued!', 'good');
    return true;
  }
  // Every creature is one more life. They only crash, and they are all back for the next flight.
  if (p.team.length) {
    const id = p.team.shift(), lvl = save.owned[id];
    if (partnerModel) root.remove(partnerModel);
    partnerModel = flock.shift().model; // the next one swoops in to carry you
    partnerModel.traverse((o) => { o.castShadow = o.isMesh; o.layers.set(0); });
    p.rider = id;
    person = M.makePerson(jet.color, shirtPrint());
    [person.userData.seat, person.position.z] = partnerModel.userData.seat;
    partnerModel.add(person);
    p.riding = true;
    p.safe = 2.5;
    // the creature you ride uses its own power, on top of the mixed ones
    const own = p.pairs.some(([c]) => c.id === id) ? [] : [[CREATURES[id], lvl]], mine = mix([], own);
    p.mods = mix([], [...p.pairs, ...own]);
    p.hp = crashesFor(lvl) + mine.chances - 1;
    gain(mine);
    jetModel.visible = false;
    toast(`Jump! You're riding ${creatureName(CREATURES[id], lvl)}!`, 'good');
    return true;
  }
  const change = p.jetCrashCoins; // crashing never costs anything
  save.coins += change;
  const percent = Math.min(99, Math.floor(p.d / course.length * 100)), best = furthest(percent);
  store();
  if (p.mine && p.d > p.tun.from + RAMP) { p.tun.wall = false; p.tun.to = p.d + 50; keepTunnel(p.tun); }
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
  drop(b.model);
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
  if (p.mine) keepTunnel(p.tun);
  const best = furthest(100);
  play('win');
  engineSound(0);
  p.bonus = p.mods.finish; save.coins += p.bonus; p.coins += p.bonus;
  const last = course.index === LEVELS.length - 1;
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, course.index + 2));
  if (last) save.finished = true;
  store();
  setTimeout(() => game.on.won?.({ index: course.index, coins: p.coins, caught: p.caught, last, bonus: p.bonus, percent: 100, best }), 700);
}

function getPower(type) {
  burst(p.x, p.y, p.d + 2, POWERS[type].color, 16, 10);
  play('power');
  if (type === 'shield') {
    if (p.shields < MAX_SHIELDS) { p.shields++; toast(['', 'Shield on!', 'Double shield!', 'Triple shield!'][p.shields], 'good'); }
    else toast('Shields are full', 'dull');
    return;
  }
  const full = POWERS[type].seconds + p.mods.longer[type];
  if (type === 'turbo' && full > p.turbo) p.turboFull = full;
  p[type] = Math.max(p[type], full);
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
    if (o.gone || o.d < p.d - 14) { root.remove(o.model); if (kind === 'boxes' && !o.broken) drop(o.model); return false; }
    return true;
  });
}

export function update(dt) {
  time += dt;
  if (game.mode === 'fly') fly(dt);
  else if (game.mode === 'won') {
    p.d += p.speed * dt;
    if (p.tun) { const m = middle(p.tun, p.d); p.d = Math.min(p.d, course.length + 24); p.x += (m.x - p.x) * dt * 4; p.y += (m.y - p.y) * dt * 4; }
    else { p.x *= 1 - dt * 3; p.y += (8.5 - p.y) * dt * 3; }
  }
}

function fly(dt) {
  const L = course;
  for (const k of ['safe', 'magnet', 'star', 'turbo', 'ballWait', 'ghost', 'buildWait']) p[k] = Math.max(0, p[k] - dt);
  p.roll = Math.max(0, p.roll - dt); p.rollWait = Math.max(0, p.rollWait - dt);
  const m = p.mods;
  if (m.magnet) p.magnet = Math.max(p.magnet, 0.001);

  // speed
  const canHover = m.buttons.includes('hover');
  if (canHover && input.hover && p.fuel > 0.02 && !(p.hoverLock && !p.hovering)) { p.hovering = true; p.fuel = Math.max(0, p.fuel - dt / 4); if (p.fuel <= 0.02) p.hoverLock = true; }
  else { p.hovering = false; p.fuel = Math.min(1, p.fuel + dt / 9); if (p.fuel > 0.25) p.hoverLock = false; }
  const wasTurbo = p.wasTurbo;
  const cruise = L.speed * (1 - m.calm);
  const want = p.hovering ? 0 : p.turbo > 0 ? L.speed * 2.8 : p.lane ? cruise * 1.25 : cruise;
  if (p.shields > 0) p.grow = 0;
  else if ((p.grow += dt) >= m.regrow) { p.grow = 0; p.shields = 1; play('power'); toast('A new shield grew!', 'good'); }
  p.speed += (want - p.speed) * (1 - Math.exp(-dt * (p.hovering ? 9 : 5)));
  p.wasTurbo = p.turbo > 0;
  if (wasTurbo && !p.wasTurbo) p.safe = Math.max(p.safe, 1.2);
  const before = p.d;
  p.d += p.speed * dt;

  // steering
  const ix = input.x, iy = input.y;
  const [sx, sy, answer] = m.steer, small = 1 - m.tiny;
  const quick = (1 + L.index * 0.05) * (1 + m.nimble), grip = 1 - Math.exp(-dt * answer);
  p.vx += (ix * sx * quick - p.vx) * grip;
  p.vy += (iy * sy * quick - p.vy) * grip;
  const floor = BOUNDS.dive;
  const zip = p.roll > 0 ? p.zip * 24 * (p.roll / 0.75) : 0; // the Wooden Jet's roll shoots it sideways
  const oldY = p.y;
  // Take a shortcut by being on its side of the creek when it opens.
  if (p.tun) ; else if (!p.lane) {
    const s = L.shortcuts.find((q) => before < q.from + q.ramp * 0.3 && p.d >= q.from + q.ramp * 0.3);
    if (s && p.x * s.side > 6) { p.lane = s; toast('You found the path!', 'good'); play('power'); }
  } else if (p.d >= p.lane.to) p.lane = null;
  if (p.tun) { flyTunnel(dt, before); if (game.mode !== 'fly') return; }
  else if (p.lane) {
    const c = sideCreek(p.lane, p.d);
    p.x = clamp(p.x + (p.vx + zip) * dt + c - sideCreek(p.lane, before), c - SIDE_HALF, c + SIDE_HALF);
  } else p.x = clamp(p.x + (p.vx + zip) * dt, -BOUNDS.x, BOUNDS.x);
  if (!p.tun && p.y > BOUNDS.dive - 1) p.y = clamp(p.y + p.vy * dt, floor, p.below ? -1.4 : BOUNDS.yMax);
  if (!p.tun && !p.lane) findTunnel(before);
  if ((oldY > 0) !== (p.y > 0)) burst(p.x, 0.2, p.d, '#ffffff', 24, 11, 0.3);
  if (!p.lane && Math.abs(p.x) >= BOUNDS.x) p.vx = 0;

  // obstacles
  spawn('boxes', VIEW, (b) => M.makeBox(b, theme));
  for (const b of p.tun ? p.tun.rocks : live.boxes) {
    if (b.kind === 'slider') b.x = b.baseX + Math.sin(time * b.rate + b.phase) * b.amp;
    if (b.broken || (b.kind === 'cave' && !b.model) || b.d + b.hd + 1.4 < before || b.d - b.hd - 1.6 > p.d) continue;
    const soft = b.kind === 'rock' ? 0.8 : b.kind === 'pillar' ? 0.94 : 1;
    if (Math.abs(b.x - p.x) < b.hx * soft + 1.15 * small && Math.abs(b.y - p.y) < b.hy * soft + 0.45 * small) {
      if (p.turbo > 0 || saved('smash', 'Smash power!')) smash(b);
      else if (crash()) { smash(b); if (game.mode !== 'fly') return; }
    }
  }

  // creatures keep flying ahead of you, but slower than you. You can't crash into them, only catch them
  const drift = Math.min(p.speed, L.speed);
  spawn('creatures', 170, (c) => { const m = M.makeCreature(CREATURES[c.id], 0); m.rotation.y = Math.PI; return m; });
  for (const c of live.creatures) {
    if (c.taken) c.d += p.speed * dt; else c.d += drift * 0.45 * dt;
    // in the air when you are in the air, in the water when you are under the water
    const wet = under() ? 1 : 0; c.wet = (c.wet ?? wet) + (wet - (c.wet ?? wet)) * Math.min(1, dt * 1.6);
    const air = L.path(c.d), sea = L.deep(c.d), sway = c.oy * 0.5 + Math.sin(time * 2 + c.phase) * 0.5;
    c.x = clamp(air.x + (sea.x - air.x) * c.wet + c.ox * 0.6 + Math.sin(time * 1.3 + c.phase), -12, 12);
    c.y = clamp(air.y + sway, 2.2, 15) * (1 - c.wet) + clamp(sea.y + sway, -6.8, -1.6) * c.wet;
  }
  const aim = nearestCreature(), [near, far] = throwRange();
  p.inRange = !!aim && aim.dist >= near && aim.dist <= far;
  for (const c of live.creatures) {
    const on = c.taken || (p.inRange && aim.c === c);
    if (on !== !!c.tinted) { c.tinted = on; M.paint(c.model, on ? tintMat : null); }
  }

  // birds fly half as fast as you
  spawn('birds', 200, () => { const m = M.makeBird(theme.bird); m.rotation.y = Math.PI; return m; });
  for (const b of live.birds) {
    b.d += drift * 0.5 * dt; b.t += dt * 0.65 * (1 - m.sleepy);
    const [ox, oy] = birdOffset(L.index, b.t);
    b.nx = b.x + ox; b.ny = Math.max(2, b.y + oy);
    if (Math.abs(b.d - p.d) < 1.9 && Math.hypot(b.nx - p.x, b.ny - p.y) < 1.75 * small) {
      if (p.turbo > 0 || saved('birds', 'It bounced off!') || crash()) {
        b.gone = true; burst(b.nx, b.ny, b.d, theme.bird, 14, 10);
        if (game.mode !== 'fly') return;
      }
    }
  }

  // power-ups
  spawn('powers', 220, (o) => M.makePower(o.type, POWERS[o.type].color));
  for (const o of live.powers) {
    if (m.fetch && o.d > p.d - 2 && o.d < p.d + 26 && Math.hypot(o.x - p.x, o.y - p.y) < m.fetch) { const k = 1 - Math.exp(-dt * 5); o.x += (p.x - o.x) * k; o.y += (p.y - o.y) * k; }
    if (!o.gone && Math.abs(o.d - p.d) < 2.2 + p.speed * dt && Math.hypot(o.x - p.x, o.y - p.y) < 2.6) { o.gone = true; getPower(o.type); }
  }

  // coins
  if (p.falling) p.falling = p.falling.filter((c) => { c.y += (c.land - c.y) * Math.min(1, dt * 2.2); return !c.taken && c.y - c.land > 0.05 && c.d > p.d; });
  while (next.coins < L.coins.length && (L.coins[next.coins].d < p.d - 12 || L.coins[next.coins].taken)) next.coins++;
  for (let i = next.coins; i < L.coins.length; i++) {
    const c = L.coins[i];
    if (c.d > p.d + 75) break;
    if (c.taken || (c.t || null) !== (p.tun && p.d > p.tun.from + 20 ? p.tun : null)) continue;
    if (c.d > p.d - 2 && (p.magnet > 0 ? Math.abs(c.x - p.x) < 24 : m.pull && Math.hypot(c.d - p.d, c.x - p.x, c.y - p.y) < m.pull)) {
      const k = 1 - Math.exp(-dt * 6);
      c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k; c.d += (p.d + 1 - c.d) * k * 0.5;
    }
    if (c.d > before - 1.6 && c.d < p.d + 1.8 && Math.abs(c.x - p.x) < 2.1 && Math.abs(c.y - p.y) < 1.8) {
      c.taken = true;
      let n = p.star > 0 ? 2 : 1;
      if ((p.luck += m.treasure) >= 1) { p.luck--; n *= 5; burst(c.x, c.y, p.d + 2, '#ffffff', 8, 9, 0.25); }
      save.coins += n; p.coins += n;
      burst(c.x, c.y, p.d + 1, '#ffd52e', 3, 6, 0.2);
      play('coin');
    }
  }

  updateBalls(dt);
  updateWalls(dt, before);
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
const boltGeo = new THREE.IcosahedronGeometry(1, 2);
function updateRival(dt) {
  const progress = p.d / course.length;
  if (!rival && progress > 0.18 && progress < 0.25) {
    const strong = CREATURES.filter((c) => c.level === course.index)[course.index + 2];
    const model = M.makeJet({ id: 'enemy' });
    const buddy = M.makeCreature(strong, formOf(theme.rival));
    buddy.scale.setScalar(0.8);
    buddy.visible = course.index >= WILD_FROM;
    root.add(model, buddy);
    rival = { model, buddy, hp: 3, rel: 130, t: 0, wait: 3, x: 0, y: 9, level: theme.rival };
    toast(buddy.visible ? `Enemy plane! Its creature is level ${theme.rival}` : `Enemy plane! It is level ${theme.rival}`, 'bad');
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
    const mine = jetZaps() ? Infinity : attacker() === null ? 0 : save.owned[attacker()], from = p.riding ? partnerModel : jetZaps() ? jetModel : flock[0]?.model;
    if (!leave && r.rel < 60 && (r.wait -= dt) <= 0) {
      if (mine) {
        r.wait = 2.6;
        const m = new THREE.Mesh(boltGeo, M.glowMat(jet.color, 2.6)); m.scale.set(0.3, 0.3, 0.9);
        root.add(m); live.bolts.push({ model: m, t: 0, x: from.position.x, y: from.position.y });
        play('zap');
        // Its creature only fights back if it is stronger than yours.
        if (r.level > mine) {
          const s = new THREE.Mesh(boltGeo, M.glowMat('#ff2e4d', 2.4)); s.scale.setScalar(0.7);
          root.add(s); live.shots.push({ model: s, rel: r.rel, from: r.rel, sx: r.x, sy: r.y, tx: p.x, ty: Math.max(p.y, 1.5) });
        }
      } else r.wait = 1;
    }
  }
  cleanShots(dt);
}
function beatRival(text) {
  const n = (50 + p.mods.hunter * 50) * (p.star > 0 ? 2 : 1);
  save.coins += n; p.coins += n;
  play('smash'); toast(`${text} +${n} coins`, 'good');
}
function cleanShots(dt) {
  live.bolts = live.bolts.filter((b) => {
    b.t += dt / 0.5;
    if (!rival || rival.done) { root.remove(b.model); return false; }
    b.model.position.set(b.x + (rival.x - b.x) * b.t, b.y + (rival.y - b.y) * b.t, -(p.d + rival.rel * b.t));
    if (b.t < 1) return true;
    root.remove(b.model);
    if (rival.hp > 0) {
      rival.hp -= formOf(save.owned[attacker()]) + 1 + p.mods.hunter;
      burst(rival.x, rival.y, p.d + rival.rel, jet.color, 16, 10);
      if (rival.hp <= 0) beatRival('Enemy plane beaten!');
    }
    return false;
  });
  live.shots = live.shots.filter((s) => {
    s.rel -= 16 * dt;
    const k = 1 - s.rel / s.from;
    const x = s.sx + (s.tx - s.sx) * k, y = s.sy + (s.ty - s.sy) * k;
    s.model.position.set(x, y, -(p.d + s.rel));
    s.model.rotation.x += dt * 8;
    const hit = Math.abs(s.rel) < 1.4 && Math.hypot(x - p.x, y - p.y) < 1.7 * (1 - p.mods.tiny) && (p.turbo > 0 || saved('block', 'Shot blocked!') || crash());
    if (hit || s.rel < -10) { root.remove(s.model); return false; }
    return true;
  });
}

// ---- Drawing ----
export function draw(dt) {
  const menu = game.mode === 'menu';
  const z = -p.d;
  watchSpeed(dt * 1000);
  p.bank += (-p.vx * 0.035 - p.bank) * Math.min(1, dt * 10);
  p.tilt += (p.vy * 0.022 - p.tilt) * Math.min(1, dt * 10);
  if ((p.ghost > 0) !== !!p.faded) { // see-through while you are a ghost
    p.faded = p.ghost > 0;
    ghostMat ||= new THREE.MeshStandardMaterial({ color: '#e6dcff', emissive: '#a58cff', emissiveIntensity: 0.5, transparent: true, opacity: 0.38, depthWrite: false });
    for (const m of [jetModel, twinModel]) M.paint(m, p.faded ? ghostMat : null);
  }
  const blink = p.safe > 0 && p.ghost <= 0 && p.d > 5 && game.mode === 'fly' && Math.floor(time * 14) % 2 === 0;

  if (menu) {
    const bob = Math.sin(time * 1.4) * 0.35;
    jetModel.position.set(0, 7 + bob, z);
    jetModel.rotation.set(0.04, 0, Math.sin(time * 0.9) * 0.14);
    if (partnerModel) { partnerModel.position.set(-3.8, 7.3 - bob, z + 1.6); partnerModel.scale.setScalar(0.8); partnerModel.rotation.set(0, 0, 0); }
    p.d += dt * 16;
  } else if (game.mode === 'fly' || game.mode === 'won' || game.mode === 'paused') {
    jetModel.position.set(p.x, p.y, z); jetModel.scale.setScalar(1 - p.mods.tiny);
    const spin = p.roll > 0 ? p.rollDir * (1 - p.roll / 0.75) * Math.PI * 2 : 0;
    jetModel.rotation.set(p.tilt, p.bank * 0.25, p.bank + spin);
    jetModel.visible = !p.riding && (!blink || p.roll > 0);
    twinModel.visible = p.twin && !p.riding;
    if (p.twin) { twinModel.position.set(p.x + (p.x > 0 ? -3.4 : 3.4), p.y + 0.5 + Math.sin(time * 4) * 0.15, z + 1.4); twinModel.rotation.copy(jetModel.rotation); twinModel.scale.setScalar(0.8 * (1 - p.mods.tiny)); }
    if (p.riding) {
      const m = partnerModel;
      m.position.set(p.x, p.y, z); m.rotation.set(p.tilt, 0, p.bank); m.scale.setScalar(1.05 * (1 - p.mods.tiny)); m.visible = !blink;
      M.movePerson(person, time, clamp(p.vx / 14, -1, 1), clamp(p.vy / 12, -1, 1));
    }
    drawFlock(dt);
  }
  if (partnerModel) M.flap(partnerModel, time, 9);
  M.runJet(jetModel, time, dt, p.turbo > 0, p.hovering);
  if (p.twin) M.runJet(twinModel, time, dt, p.turbo > 0, false);

  // live things
  for (const b of live.boxes) { b.model.position.set(b.x, b.y, -b.d); if (b.kind === 'rock') b.model.rotation.y += b.spin * dt * 0.6; }
  for (const t of tunnels) for (const b of t.rocks) if (b.model && !b.broken) b.model.position.set(b.x + b.out[0] * (1 - b.in) * 8, b.y + b.out[1] * (1 - b.in) * 8, -b.d);
  for (const c of live.creatures) {
    c.model.position.set(c.x, c.y, -c.d);
    c.model.visible = c.taken || c.d > p.d - 1.5; // don't block the view once you've passed it
    M.flap(c.model, time + c.phase, 11);
    c.model.rotation.z = Math.sin(time * 2.2 + c.phase) * 0.12;
    c.model.scale.setScalar(c.taken ? Math.max(0.3, c.model.scale.x - dt * 2.4) : 1.25);
  }
  for (const b of live.birds) { b.model.position.set(b.nx ?? b.x, b.ny ?? b.y, -b.d); M.flap(b.model, time + b.t, 12, 0.7); }
  for (const o of live.powers) { o.model.position.set(o.x, o.y + Math.sin(time * 2.5 + o.d) * 0.25, -o.d); o.model.rotation.y = o.type === 'star' || o.type === 'magnet' ? Math.sin(time * 2 + o.d) * 0.7 : time * 2 + o.d; }
  tintMat.emissiveIntensity = 0.75 + Math.sin(time * 16) * 0.35;
  if (rival?.model && !rival.done) {
    const r = rival;
    r.model.position.set(r.x, r.y, z - r.rel);
    if (r.hp > 0) r.model.rotation.z = Math.cos(r.t * 0.9) * -0.3;
    r.buddy.position.set(r.x - 3.6, r.y + 0.8, z - r.rel); M.flap(r.buddy, time, 10);
  }
  if (portal) {
    if (p.tun?.wall) { const m = middle(p.tun, course.length); portal.position.set(m.x, m.y, -course.length); portal.scale.setScalar(0.5); }
    else { portal.position.set(0, 8.5, -course.length); portal.scale.setScalar(1); }
    portal.children[0].rotation.z += dt; portal.userData.disc.material.uniforms.t.value = time; }

  let n = 0;
  if (!menu) for (let i = next.coins; i < course.coins.length && n < 480; i++) {
    const c = course.coins[i];
    if (c.d > p.d + 200) break;
    if (c.taken || c.t?.gone) continue;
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
  shadow.position.set(p.x, 0.16, z); shadow.scale.setScalar(clamp(1.35 - p.y * 0.04, 0.6, 1.4));
  bubbles.forEach((b, i) => { b.visible = !out && p.shields > i; b.position.copy(p.riding ? partnerModel.position : jetModel.position); });

  // camera
  shake = Math.max(0, shake - dt * 2.4);
  if (menu) {
    const wide = camera.aspect > 1;
    const a = Math.sin(time * 0.22) * 0.35 + 0.6;
    camera.position.set(Math.sin(a) * 6.6, 8.3, z - Math.cos(a) * 6.6);
    camera.lookAt(wide ? 0.4 : 0.6, wide ? 6 : 5.6, z);
  } else {
    const back = p.turbo > 0 ? 13.5 : 11;
    p.back = (p.back || 11) + (back - (p.back || 11)) * Math.min(1, dt * 4);
    const wob = calm ? 0 : shake * shake * 0.7;
    const mid0 = p.lane ? sideCreek(p.lane, p.d) : 0;
    const camX = mid0 + (p.x - mid0) * 0.82;
    p.camX = (p.camX ?? camX) + (camX - (p.camX ?? camX)) * (1 - Math.exp(-dt * 12));
    camera.position.set(p.camX + (Math.random() - 0.5) * wob, p.y * 0.86 + 3.1 - Math.min(1, Math.max(0, (1.2 - p.y) / 2.4)) * 1.9 + (Math.random() - 0.5) * wob, z + p.back);
    look.set(p.camX + (p.x - p.camX) * 0.4, p.y * 0.9 + 0.7, z - 16);
    if (p.tun) p.caveIn = p.tun;
    p.cave = clamp(p.cave + (p.tun && p.d > p.tun.from - 6 ? dt * 1.6 : -dt * 1.6), 0, 1);
    if (p.cave > 0) { // follow the bends of the tunnel, so the camera never goes through the wall
      const t = p.caveIn, here = middle(t, p.d), back2 = middle(t, p.d - p.back), on = middle(t, p.d + 14), k = p.cave * p.cave * (3 - 2 * p.cave);
      camera.position.lerp(tmp.position.set(back2.x + (p.x - here.x) * 0.6, back2.y + 1.7 + (p.y - here.y) * 0.5, camera.position.z), k);
      look.lerp(tmp.position.set(on.x + (p.x - here.x) * 0.5, on.y + (p.y - here.y) * 0.5, z - 14), k);
    }
    camera.lookAt(look);
  }
  moveWorld(p.d, time, { x: menu ? 0 : p.camX, cave: menu ? 0 : p.cave });
  render();
}

// What the screen needs to show.
export function status() {
  return { p, jet, course, tunnels, riderPower: p.riding ? powerOf(CREATURES[p.rider], save.owned[p.rider]) : null, levelCreatures: CREATURES.filter((c) => c.level === course.index), mode: game.mode, rival };
}
