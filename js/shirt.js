// The picture on the rider's shirt: six of the game's own creatures.
import * as THREE from '../vendor/three.min.js';
import { CREATURES } from './creatures.js';
import { creaturePic } from './thumbs.js';

const ON_SHIRT = [[8, 0], [2, 1], [6, 0], [7, 1], [1, 0], [29, 1]]; // creature number, form
let print;
export function shirtPrint() {
  if (print) return print;
  const canvas = document.createElement('canvas'), W = 256, H = 280;
  canvas.width = W * 3; canvas.height = H * 2;
  const ctx = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  ON_SHIRT.forEach(([id, form], i) => {
    const img = new Image();
    img.onload = () => { ctx.filter = 'saturate(1.5) contrast(1.1) drop-shadow(0 0 5px #1b1440)'; ctx.drawImage(img, (i % 3) * W + 2, Math.floor(i / 3) * H + 14, 252, 252); map.needsUpdate = true; };
    img.src = creaturePic(CREATURES[id], form);
  });
  return (print = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
}
