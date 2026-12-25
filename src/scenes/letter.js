// Cảnh 5: đổi sang tông ấm — phong thư mở ra bên ánh nến.
import * as THREE from 'three';
import gsap from 'gsap';
import { R, rand, std, mesh, box } from './common.js';
import { glowSprite } from '../textures.js';
import { chime } from '../audio.js';
import { CONFIG } from '../config.js';

export function createLetter(app) {
  const group = new THREE.Group();
  const table = mesh(box(60, 1, 30, 0.2), std(0x3b1a0d, { roughness: 0.45, metalness: 0.15 }), 0, -5, -3);
  group.add(table);

  const flames = [];
  for (const [x, z, h] of [[-6.4, -2, 4.2], [-5, -3.4, 3], [6, -2.6, 4.8], [7.2, -0.6, 2.6]]) {
    group.add(mesh(new THREE.CylinderGeometry(0.42, 0.45, h, 24), std(0xbfa57e, { emissive: 0x2a1606 }), x, -4.5 + h / 2, z));
    const flame = glowSprite(0xffa63d, 1);
    flame.material.color.multiplyScalar(3);
    flame.position.set(x, -4.1 + h, z);
    const aura = glowSprite(0xff7a1f, 6, 0.28);
    aura.position.copy(flame.position);
    group.add(flame, aura);
    flames.push({ flame, aura, phase: R() * 9 });
  }
  const lamp = new THREE.PointLight(0xff9a45, 16, 40, 1.6);
  lamp.position.set(0, 3, 5);
  group.add(lamp);

  const bokeh = [];
  for (let i = 0; i < 60; i++) {
    const s = glowSprite([0xff9d3c, 0xffd27a, 0xff5a4a][i % 3], rand(0.6, 2.4), rand(0.1, 0.35));
    s.position.set(rand(-24, 24), rand(-4, 16), rand(-28, -12));
    s.userData.y = s.position.y;
    group.add(s);
    bokeh.push(s);
  }

  const env = new THREE.Group();
  const paper = std(0xb8945f, { roughness: 0.75 });
  const inside = std(0x8f1d2c, { roughness: 0.7 });
  const tri = (pts, mat, z) => {
    const m = mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)))), mat, 0, 0, z);
    mat.side = THREE.DoubleSide;
    return m;
  };
  env.add(mesh(new THREE.PlaneGeometry(8, 5), inside, 0, 0, -0.08));
  const card = mesh(box(7.2, 4.4, 0.05, 0.02), std(0xcfc3ae), 0, 0, -0.02);
  env.add(card);
  env.add(tri([[-4, 2.5], [0, -0.2], [-4, -2.5]], paper.clone(), 0.04));
  env.add(tri([[4, 2.5], [4, -2.5], [0, -0.2]], paper.clone(), 0.04));
  env.add(tri([[-4, -2.5], [0, 0.3], [4, -2.5]], std(0xc4a36c, { roughness: 0.75 }), 0.07));
  const flap = new THREE.Group();
  flap.add(tri([[-4, 0], [4, 0], [0, -2.9]], std(0xa8824f, { roughness: 0.75 }), 0));
  flap.position.set(0, 2.5, 0.1);
  const seal = mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.18, 28), std(0xb1121f, { roughness: 0.3, metalness: 0.3 }), 0, -2.7, 0.1);
  seal.rotation.x = Math.PI / 2;
  flap.add(seal);
  env.add(flap);
  group.add(env);

  let tl;
  return {
    group,
    palette: { top: 0x140604, bottom: 0x57210c, fog: 0x2a1006, aurora: 0 },
    enter() {
      tl?.kill();
      flap.rotation.x = 0; card.position.y = 0; env.position.set(0, -8, 0); env.rotation.set(-0.5, 0.6, 0);
      app.view([0, 0.6, 0], [0, 0.1, 1], 6.6, 5, 1.35);
      tl = gsap.timeline({ delay: 0.4 })
        .to(env.position, { y: -0.4, duration: 1.6, ease: 'back.out(1.2)' })
        .to(env.rotation, { x: 0, y: 0, duration: 1.6, ease: 'power3.out' }, '<')
        .to(flap.rotation, { x: -Math.PI * 0.98, duration: 1.1, ease: 'power2.inOut' }, '+=0.3')
        .add(chime)
        .to(card.position, { y: 2.9, duration: 1.2, ease: 'power2.out' })
        .add(() => app.showLetter(CONFIG.letter, app.next), '+=0.3');
    },
    exit() { tl?.kill(); app.hideLetter(); },
    update(t) {
      env.position.x = Math.sin(t * 0.7) * 0.08;
      for (const { flame, aura, phase } of flames) {
        const f = 1 + 0.14 * Math.sin(t * 11 + phase) * Math.sin(t * 7 + phase * 2);
        flame.scale.set(0.8 * f, 1.5 * f, 1);
        aura.material.opacity = 0.24 * f;
      }
      lamp.intensity = 15 + 2 * Math.sin(t * 9) * Math.sin(t * 4);
      bokeh.forEach((s, i) => (s.position.y = s.userData.y + Math.sin(t * 0.4 + i) * 0.8));
    },
  };
}
