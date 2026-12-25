// Cảnh 2: bay theo đường cong qua rừng thông và các vòng ánh sao, lời dẫn hiện dần.
import * as THREE from 'three';
import { rand, pine, lights, mesh, std } from './common.js';
import { glowSprite, glowTexture } from '../textures.js';
import { LOW } from '../engine.js';
import { CONFIG } from '../config.js';

export function createTunnel(app) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(
    [[0, 0, 0], [6, 1, -30], [-7, 2.5, -62], [5, -0.5, -95], [-3, 1.5, -128], [0, 2, -160]].map((p) => new THREE.Vector3(...p)));

  // vòng xoáy hạt sáng quanh đường bay
  const n = LOW ? 3000 : 7000;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = i / n;
    curve.getPointAt(u, p);
    const a = u * 90 + (i % 3) * 2.094 + rand(-0.25, 0.25);
    const r = 5.2 + rand(-0.6, 1.4);
    pos.set([p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z + rand(-0.8, 0.8)], i * 3);
    c.setHSL(i % 3 === 0 ? 0.11 : 0.55 + rand(0, 0.12), 0.9, 0.62).multiplyScalar(rand(0.8, 2)).toArray(col, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  group.add(new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.42, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  })));

  const bulbs = [];
  for (let i = 0; i < (LOW ? 80 : 150); i++) {
    const u = rand(0, 1);
    curve.getPointAt(u, p);
    const side = i % 2 ? 1 : -1;
    const t = pine(rand(2, 4.5));
    t.position.set(p.x + side * rand(9, 24), -10, p.z + rand(-3, 3));
    group.add(t);
    if (i % 3 === 0) bulbs.push(new THREE.Vector3(t.position.x - side, -10 + t.scale.y * rand(1, 2), t.position.z + 1));
  }
  const bulbGroup = lights(bulbs, 0.8);
  const ground = mesh(new THREE.PlaneGeometry(200, 260), std(0x101d38, { roughness: 1 }), 0, -10, -90);
  ground.rotation.x = -Math.PI / 2;
  const portal = glowSprite(0xffe2a0, 20);
  portal.material.color.multiplyScalar(2);
  portal.position.copy(curve.getPointAt(1)).add(new THREE.Vector3(0, 0, -8));
  group.add(bulbGroup, ground, portal);

  const LINE = 3.4;
  const duration = CONFIG.tunnelLines.length * LINE + 2;
  let elapsed = 0, shown = -1, done = false;
  const at = new THREE.Vector3(), look = new THREE.Vector3();

  return {
    group,
    palette: { top: 0x01020a, bottom: 0x0b1e4d, fog: 0x081433, aurora: 0.25 },
    enter() {
      elapsed = 0; shown = -1; done = false;
      app.actions([{ label: 'Bỏ qua →', run: app.next, ghost: true }]);
    },
    exit() { app.caption(''); },
    update(t, dt) {
      elapsed += dt;
      const k = Math.min(1, elapsed / duration);
      const u = 0.5 * k + 0.5 * k * k * (3 - 2 * k);
      curve.getPointAt(u * 0.96, at);
      curve.getPointAt(Math.min(1, u * 0.96 + 0.05), look);
      app.pose(at, look);
      const line = Math.floor((elapsed - 0.6) / LINE);
      if (line !== shown && line >= 0 && line < CONFIG.tunnelLines.length) {
        shown = line;
        app.caption(CONFIG.tunnelLines[line], LINE);
      }
      portal.scale.setScalar(18 + 24 * u * u + Math.sin(t * 3));
      bulbGroup.userData.twinkle(t);
      if (k >= 1 && !done) { done = true; app.next(); }
    },
  };
}
