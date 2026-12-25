// Cảnh 6: hạt sáng ghép tên cô ấy + trái tim, pháo hoa và vé hẹn.
import * as THREE from 'three';
import { rand, pine, mesh, std, moon } from './common.js';
import { glowTexture } from '../textures.js';
import { Morph, shapes } from '../particles.js';
import { LOW } from '../engine.js';
import { boom, chime } from '../audio.js';
import { CONFIG } from '../config.js';

function createFireworks() {
  const max = LOW ? 1400 : 3200, per = LOW ? 110 : 200;
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3), base = new Float32Array(max * 3);
  const vel = new Float32Array(max * 3), life = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.6, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  }));
  points.frustumCulled = false;
  let cursor = 0;
  const c = new THREE.Color(), v = new THREE.Vector3();

  return {
    points,
    burst(at = new THREE.Vector3(rand(-16, 16), rand(1, 13), rand(-16, -6))) {
      c.setHSL(Math.random(), 0.95, 0.6).multiplyScalar(2.2);
      for (let k = 0; k < per; k++) {
        const i = cursor = (cursor + 1) % max;
        v.randomDirection().multiplyScalar(rand(6, 9));
        at.toArray(pos, i * 3); v.toArray(vel, i * 3); c.toArray(base, i * 3);
        life[i] = rand(1.2, 2.1);
      }
      boom();
    },
    clear() { life.fill(0); col.fill(0); geo.attributes.color.needsUpdate = true; },
    update(dt) {
      const drag = Math.exp(-dt * 1.6);
      for (let i = 0; i < max; i++) {
        const k = i * 3;
        life[i] = Math.max(0, life[i] - dt);
        const fade = Math.min(1, life[i]) * (life[i] < 0.6 && Math.random() < 0.3 ? 0.2 : 1);
        for (let a = 0; a < 3; a++) col[k + a] = base[k + a] * fade;
        if (!life[i]) continue;
        vel[k] *= drag; vel[k + 1] = vel[k + 1] * drag - 3 * dt; vel[k + 2] *= drag;
        for (let a = 0; a < 3; a++) pos[k + a] += vel[k + a] * dt;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

export function createFinale(app) {
  const group = new THREE.Group();
  const cloud = new Morph(LOW ? 5000 : 11000, 0.17);
  const fireworks = createFireworks();
  const hill = mesh(new THREE.SphereGeometry(80, 64, 32), std(0x17284a, { roughness: 1 }), 0, -92, -12);
  group.add(cloud.points, fireworks.points, hill, moon(-13, 24, -60, 3));
  for (let i = 0; i < 70; i++) {
    const x = rand(-34, 34), z = rand(-26, 6);
    const y = -92 + Math.sqrt(80 * 80 - x * x - (z + 12) ** 2);
    const t = pine(rand(0.8, 2.2));
    t.position.set(x, y - 0.2, z);
    group.add(t);
  }

  let time = 0, next = 0, step = 0, active = false;

  return {
    group,
    palette: { top: 0x010310, bottom: 0x1a1b52, fog: 0x0a0f30, aurora: 1 },
    async enter() {
      time = 0; step = 0; next = 4.5; active = true;
      fireworks.clear();
      cloud.set(shapes.burst(cloud.n, 30));
      app.view([0, 2, 0], [0, -0.08, 1], 12, 10.5, 1.5);
      await document.fonts.load('700 220px "Dancing Script"', CONFIG.herName);
      if (active) { cloud.to(shapes.nameInHeart(cloud.n, CONFIG.herName), 4.2); chime(); }
    },
    exit() { active = false; app.hideVoucher(); },
    update(t, dt) {
      time += dt;
      cloud.update(t);
      cloud.points.rotation.y = Math.sin(t * 0.35) * 0.16;
      cloud.points.scale.setScalar(1 + 0.018 * Math.max(0, Math.sin(t * 5.2)) ** 6); // nhịp tim
      if (time > next) { fireworks.burst(); next = time + rand(0.35, 1.3); }
      if (step === 0 && time > 6) { step = 1; app.caption('Giáng sinh an lành nhé, bé iu ❤', 5); }
      if (step === 1 && time > 9.5) {
        step = 2;
        app.view([0, -4, 0], [0, -0.08, 1], 15, 10.5, 1, false); // nâng tên lên trên tấm vé
        app.showVoucher(CONFIG.voucher, {
          accept: () => { for (let i = 0; i < 6; i++) setTimeout(() => active && fireworks.burst(), i * 180); },
          replay: app.restart,
        });
      }
      fireworks.update(dt);
    },
    tap(ray) { fireworks.burst(ray.ray.at(rand(24, 34), new THREE.Vector3())); },
  };
}
