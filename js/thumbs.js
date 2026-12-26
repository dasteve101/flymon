// Small pictures of jets and creatures for the hangar and the store.
import * as THREE from '../vendor/three.min.js';
import { makeJet, makeCreature } from './models.js';
let renderer, scene, camera;
const cache = new Map();

function setup() {
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(256, 256, false);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a86b0', 2.4));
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
export const creaturePic = (c, evolved) => shoot(`c${c.id}${evolved}`, () => makeCreature(c, evolved), new THREE.Vector3(-0.55, 0.3, -1));
export const jetPic = (jet) => shoot(`j${jet.id}`, () => {
  const m = makeJet(jet);
  m.userData.flames.forEach((f) => { f.visible = false; });
  return m;
}, new THREE.Vector3(-0.8, 0.55, -1));
