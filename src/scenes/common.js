import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glowSprite } from '../textures.js';

export const R = Math.random;
export const rand = (a, b) => a + R() * (b - a);

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

export const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);

const leaf = std(0x0e3b2a, { roughness: 0.85, emissive: 0x04140e });
const snowMat = std(0x9fb0d6, { roughness: 0.9 });
const cones = [0, 1, 2].map((i) => new THREE.ConeGeometry(1 - i * 0.22, 1.1, 9));

/** Cây thông nhỏ 3 tầng, phủ tuyết ngọn. Cao khoảng 2.4 đơn vị. */
export function pine(scale = 1) {
  const g = new THREE.Group();
  cones.forEach((geo, i) => g.add(mesh(geo, leaf, 0, 0.55 + i * 0.55, 0)));
  g.add(mesh(new THREE.ConeGeometry(0.22, 0.34, 9), snowMat, 0, 2.05, 0));
  g.scale.setScalar(scale);
  return g;
}

/** Chuỗi đèn lấp lánh: danh sách điểm → sprite phát sáng. */
export function lights(points, size = 0.35, colors = [0xffd27a, 0xff6b6b, 0x7ad7ff, 0x9dff9d]) {
  const g = new THREE.Group();
  points.forEach((p, i) => {
    const s = glowSprite(colors[i % colors.length], size);
    s.material.color.multiplyScalar(2);
    s.position.copy(p);
    s.userData.phase = R() * 6;
    g.add(s);
  });
  g.userData.twinkle = (t) => g.children.forEach((s) => (s.material.opacity = 0.65 + 0.35 * Math.sin(t * 3 + s.userData.phase)));
  return g;
}

export function moon(x, y, z, size = 5) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(size, 32, 20), new THREE.MeshBasicMaterial({ color: 0xfff1cf, fog: false })));
  const halo = glowSprite(0x9fb6ff, size * 8, 0.45);
  halo.material.fog = false;
  g.add(halo);
  g.position.set(x, y, z);
  return g;
}
