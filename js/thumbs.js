// Small pictures of jets and creatures for the hangar and the store.
import * as THREE from '../vendor/three.min.js';
import { makeJet, makeCreature } from './models.js';
let renderer, scene, camera;
const cache = new Map();

function setup() {
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(256, 256, false);
  scene = new THREE.Scene();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // A simple photo studio, so shiny things have something to reflect.
  const studio = new THREE.Scene(), ball = new THREE.SphereGeometry(20, 24, 16), p = ball.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const v = 0.16 + Math.max(0, p.getY(i) / 20) * 0.75 + (Math.abs(p.getX(i) + 9) < 4 && p.getY(i) > 0 ? 3 : 0); col.push(v, v, v * 1.05); }
  ball.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  studio.add(new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.03).texture;
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.position.set(-3, 5, -5);
  scene.add(sun);
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
}
function shoot(key, build, from) {
  if (cache.has(key)) return cache.get(key);
  if (!renderer) setup();
  const model = build();
  scene.add(model);
  // Move the camera until the model just fills the picture.
  const middle = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
  const dir = from.clone().normalize(), v = new THREE.Vector3();
  let far = 9;
  for (let pass = 0; pass < 4; pass++) {
    camera.position.copy(middle).addScaledVector(dir, far);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
    const min = new THREE.Vector2(9, 9), max = new THREE.Vector2(-9, -9);
    model.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 2) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); min.min(v); max.max(v); }
    });
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const half = far * Math.tan(THREE.MathUtils.degToRad(15));
    middle.addScaledVector(right, (min.x + max.x) / 2 * half).addScaledVector(up, (min.y + max.y) / 2 * half);
    far *= Math.max(max.x - min.x, max.y - min.y) / 2 / 0.92;
  }
  camera.position.copy(middle).addScaledVector(dir, far);
  camera.lookAt(middle);
  renderer.render(scene, camera);
  scene.remove(model);
  const url = renderer.domElement.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
export const creaturePic = (c, form) => shoot(`c${c.id}-${form}`, () => makeCreature(c, form), new THREE.Vector3(-0.55, 0.3, -1));
export const jetPic = (jet) => shoot(`j${jet.id}`, () => {
  const m = makeJet(jet);
  m.userData.flames.forEach((f) => { f.visible = false; });
  return m;
}, new THREE.Vector3(-0.8, 0.55, -1));
