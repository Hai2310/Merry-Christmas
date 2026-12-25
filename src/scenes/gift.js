// Cảnh 1: hộp quà lơ lửng giữa đêm tuyết.
import * as THREE from 'three';
import gsap from 'gsap';
import { R, rand, std, mesh, box, pine, lights, moon } from './common.js';
import { glowSprite } from '../textures.js';
import { Morph, shapes } from '../particles.js';
import { LOW } from '../engine.js';
import { chime, boom, startAudio } from '../audio.js';
import { CONFIG } from '../config.js';

export function createGift(app) {
  const group = new THREE.Group();
  const gift = new THREE.Group();
  const red = new THREE.MeshPhysicalMaterial({ color: 0x9d0f2b, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15, emissive: 0x2a0008 });
  const gold = std(0xe9b84a, { metalness: 1, roughness: 0.22, emissive: 0x3a2500 });

  gift.add(mesh(box(4, 3.2, 4, 0.18), red), mesh(box(0.7, 3.24, 4.06), gold), mesh(box(4.06, 3.24, 0.7), gold));
  const lid = new THREE.Group();
  lid.add(mesh(box(4.4, 0.8, 4.4, 0.14), red), mesh(box(0.74, 0.84, 4.46), gold), mesh(box(4.46, 0.84, 0.74), gold));
  for (const side of [-1, 1]) {
    const loop = mesh(new THREE.TorusGeometry(0.75, 0.2, 14, 40), gold, side * 0.68, 0.9, 0);
    loop.rotation.z = -side * 0.55;
    loop.scale.set(1, 0.72, 1.5);
    lid.add(loop);
  }
  lid.add(mesh(new THREE.SphereGeometry(0.36, 20, 16), gold, 0, 0.62, 0));
  lid.position.y = 1.9;
  gift.add(lid);
  group.add(gift);

  const inner = glowSprite(0xffc46b, 9, 0);
  inner.position.y = 1.6;
  gift.add(inner);
  const halo = glowSprite(0xff8a5c, 11, 0.22);
  halo.position.set(0, 1, -3);
  group.add(halo);

  // vòng sáng dưới hộp
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc870).multiplyScalar(1.6), transparent: true, opacity: 0.7 });
  const rings = [3.8, 4.6, 5.6].map((r, i) => {
    const m = mesh(new THREE.TorusGeometry(r, 0.018, 6, 120), ringMat, 0, -3.4 - i * 0.12, 0);
    m.rotation.x = Math.PI / 2;
    group.add(m);
    return m;
  });

  // rừng thông nền + đèn
  const ground = mesh(new THREE.CircleGeometry(70, 48), std(0x12203c, { roughness: 1 }), 0, -5, 0);
  ground.rotation.x = -Math.PI / 2;
  group.add(ground, moon(12, 13, -50, 3));
  const bulbs = [];
  for (let i = 0; i < 60; i++) {
    const a = rand(Math.PI * 0.65, Math.PI * 2.35), d = rand(15, 34);
    const t = pine(rand(1.4, 3.4));
    t.position.set(Math.sin(a) * d, -5, Math.cos(a) * d - 4);
    group.add(t);
    if (i % 2 === 0) bulbs.push(t.position.clone().add(new THREE.Vector3(rand(-0.6, 0.6), t.scale.y * rand(0.6, 1.8), 0.9)));
  }
  const bulbGroup = lights(bulbs, 0.55);
  group.add(bulbGroup);

  const spray = new Morph(LOW ? 1600 : 3500, 0.2);
  spray.points.visible = false;
  group.add(spray.points);

  let opened = false;
  function open() {
    if (opened) return;
    opened = true;
    startAudio();
    app.hideIntro();
    gsap.timeline()
      .to(gift.rotation, { z: 0.09, duration: 0.07, repeat: 9, yoyo: true })
      .add(() => { chime(); boom(); })
      .to(lid.position, { y: 9, x: -3.5, duration: 1.1, ease: 'power3.out' })
      .to(lid.rotation, { x: -1.4, z: 1.1, duration: 1.1, ease: 'power2.out' }, '<')
      .to(inner.material, { opacity: 1, duration: 0.5 }, '<')
      .add(() => {
        spray.set(shapes.burst(spray.n, 0.6));
        spray.points.position.y = 1.5;
        spray.points.visible = true;
        spray.to(shapes.burst(spray.n, 22), 2.4);
      }, '<')
      .add(() => app.next(), '+=1.1');
  }

  return {
    group,
    palette: { top: 0x02040f, bottom: 0x132a63, fog: 0x0a1736, aurora: 0.12 },
    enter() {
      opened = false;
      gsap.killTweensOf([lid.position, lid.rotation, inner.material, gift.rotation]);
      lid.position.set(0, 1.9, 0); lid.rotation.set(0, 0, 0); gift.rotation.set(0, 0, 0);
      inner.material.opacity = 0;
      spray.points.visible = false;
      app.view([0, 0.6, 0], [0, 0.22, 1], 8, 4.6, 1.7);
      app.showIntro(CONFIG, open);
    },
    update(t, dt) {
      gift.position.y = Math.sin(t * 1.3) * 0.35;
      if (!opened) gift.rotation.y = t * 0.28;
      halo.material.opacity = 0.16 + 0.07 * Math.sin(t * 2);
      rings.forEach((r, i) => r.scale.setScalar(1 + 0.04 * Math.sin(t * 2 - i)));
      bulbGroup.userData.twinkle(t);
      spray.update(t);
    },
    tap(ray) { if (ray.intersectObject(gift, true).length) open(); },
  };
}
