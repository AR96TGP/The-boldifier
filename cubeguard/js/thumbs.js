// Small offscreen renders of blueprints for the tray.
import * as THREE from './three.module.min.js';
import { GRID } from './data.js';
import { buildGeometry } from './blueprint.js';

let r = null, scene, cam, mesh;
const cache = new Map();

function init() {
  const canvas = document.createElement('canvas');
  r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(160, 160, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc3ad, 1.35));
  const d = new THREE.DirectionalLight(0xffffff, 1.3); d.position.set(-4, 8, 6); scene.add(d);
  cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(mesh);
}

export function thumb(cubes) {
  const key = JSON.stringify(cubes);
  if (cache.has(key)) return cache.get(key);
  if (!r) init();
  mesh.geometry.dispose();
  mesh.geometry = buildGeometry(cubes, { gap: 0.05 });
  const H = (GRID - 1) / 2;
  mesh.position.set(-H, 0, -H);
  // frame the object
  const bb = mesh.geometry.boundingBox;
  const c = new THREE.Vector3(); bb.getCenter(c); c.add(mesh.position);
  const size = bb.getSize(new THREE.Vector3()).length();
  const dist = Math.max(3, size * 1.9);
  cam.position.set(c.x + dist * 0.62, c.y + dist * 0.62, c.z + dist * 0.72);
  cam.lookAt(c);
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
