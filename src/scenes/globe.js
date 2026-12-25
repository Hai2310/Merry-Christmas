// Cảnh 3: quả cầu tuyết "thế giới nhỏ" — nhà gỗ, người tuyết và hai đứa.
// Ý tưởng lấy cảm hứng từ talizen/christmas-snow-globe.
import * as THREE from 'three';
import gsap from 'gsap';
import { R, rand, std, mesh, box, pine, lights, moon } from './common.js';
import { glowSprite, glowTexture, textTexture } from '../textures.js';
import { LOW } from '../engine.js';
import { chime } from '../audio.js';
import { CONFIG } from '../config.js';

const RAD = 7;

function person(coat, scarf, hair, long) {
  const g = new THREE.Group();
  const skin = std(0xffd2b3);
  g.add(mesh(new THREE.CylinderGeometry(0.22, long ? 0.55 : 0.36, 1.05, 16), std(coat), 0, 0.72, 0));
  for (const s of [-0.16, 0.16]) g.add(mesh(new THREE.CapsuleGeometry(0.1, 0.18, 4, 8), std(0x1b1b24), s, 0.14, 0));
  const head = new THREE.Group();
  head.add(mesh(new THREE.SphereGeometry(0.38, 24, 18), skin));
  head.add(mesh(new THREE.SphereGeometry(0.41, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), std(hair), 0, 0.03, -0.02));
  head.add(mesh(new THREE.SphereGeometry(0.39, 20, 14), std(hair), 0, long ? -0.06 : 0.04, -0.1));
  for (const s of [-0.13, 0.13]) head.add(mesh(new THREE.SphereGeometry(0.045, 8, 8), std(0x241712), s, -0.01, 0.36));
  for (const s of [-0.21, 0.21]) head.add(mesh(new THREE.SphereGeometry(0.06, 8, 8), std(0xff8c8c), s, -0.11, 0.31));
  const hat = mesh(new THREE.ConeGeometry(0.32, 0.55, 20), std(0xc2102f), 0, 0.52, 0);
  hat.rotation.z = long ? 0.25 : -0.25;
  head.add(hat, mesh(new THREE.SphereGeometry(0.1, 10, 10), std(0xffffff), long ? -0.08 : 0.08, 0.8, 0));
  head.position.y = 1.55;
  const sc = mesh(new THREE.TorusGeometry(0.27, 0.1, 10, 24), std(scarf), 0, 1.23, 0);
  sc.rotation.x = Math.PI / 2;
  g.add(head, sc);
  g.userData.head = head;
  return g;
}

export function createGlobe(app) {
  const group = new THREE.Group();
  const world = new THREE.Group();
  group.add(world, moon(-30, 14, -55, 3.5));

  const snowWhite = std(0xc3cfe8, { roughness: 0.95 });
  const hill = mesh(new THREE.SphereGeometry(RAD - 0.15, 48, 24, 0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.36), snowWhite);
  const floor = mesh(new THREE.CircleGeometry(6.15, 48), snowWhite, 0, -2.98, 0);
  floor.rotation.x = -Math.PI / 2;
  world.add(hill, floor);

  // nhà gỗ
  const house = new THREE.Group();
  house.add(mesh(box(3, 2, 2.4), std(0x7a3f22), 0, 1, 0));
  const roofShape = new THREE.Shape([new THREE.Vector2(-1.85, 0), new THREE.Vector2(1.85, 0), new THREE.Vector2(0, 1.5)]);
  const roof = mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 2.8, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.08 }), snowWhite, 0, 1.95, -1.4);
  const warm = std(0xffc765, { emissive: 0xffa630, emissiveIntensity: 1.8 });
  house.add(roof, mesh(box(0.6, 0.6, 0.08), warm, -0.85, 1.15, 1.22), mesh(box(0.6, 0.6, 0.08), warm, 0.85, 1.15, 1.22),
    mesh(box(0.65, 1.2, 0.1), std(0x3f1d10), 0, 0.6, 1.22), mesh(box(0.45, 1.2, 0.45), std(0x8d2f2a), 0.9, 2.9, -0.4));
  const winGlow = glowSprite(0xffab45, 5, 0.45);
  winGlow.position.set(0, 1.2, 1.8);
  house.add(winGlow);
  house.position.set(-0.4, -3, -2.6);
  world.add(house);

  for (const [x, z, s] of [[-4.4, -1.2, 1.9], [3.6, -2.6, 2.1], [4.8, 0.2, 1.3], [-3.2, -3.7, 1.4], [-5, 1.6, 0.9], [2.2, -4.4, 1.2]]) {
    const t = pine(s);
    t.position.set(x, -3, z);
    world.add(t);
  }

  const man = new THREE.Group();
  [[0.75, 0.6], [0.52, 1.6], [0.36, 2.3]].forEach(([r, y]) => man.add(mesh(new THREE.SphereGeometry(r, 24, 18), snowWhite, 0, y, 0)));
  const nose = mesh(new THREE.ConeGeometry(0.08, 0.45, 8), std(0xff7a1a), 0, 2.3, 0.52);
  nose.rotation.x = Math.PI / 2;
  man.add(nose, mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 20), std(0x151520), 0, 2.78, 0));
  for (const s of [-0.13, 0.13]) man.add(mesh(new THREE.SphereGeometry(0.05, 8, 8), std(0x111111), s, 2.42, 0.32));
  man.position.set(3.7, -3, 2);
  man.rotation.y = -0.5;
  world.add(man);

  const couple = new THREE.Group();
  const him = person(0x1f3a6e, 0x2f8f6a, 0x1b120e, false);
  const her = person(0xc7264a, 0xfff0d8, 0x3a1f12, true);
  him.position.x = -0.52; her.position.x = 0.52;
  him.userData.head.rotation.z = -0.1; her.userData.head.rotation.z = 0.16;
  couple.add(him, her);
  couple.position.set(-0.3, -3, 2.4);
  world.add(couple);

  const bulbs = [];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    bulbs.push(new THREE.Vector3(Math.cos(a) * 5.9, -2.7 + Math.sin(i * 1.9) * 0.12, Math.sin(a) * 5.9));
  }
  const bulbGroup = lights(bulbs, 0.55);
  world.add(bulbGroup);

  // tuyết trong quả cầu
  const n = LOW ? 450 : 900;
  const flakes = new Float32Array(n * 3), speed = new Float32Array(n);
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    p.randomDirection().multiplyScalar(6.6 * Math.cbrt(R())).toArray(flakes, i * 3);
    speed[i] = rand(0.3, 0.9);
  }
  const flakeGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  const flakePts = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ size: 0.17, map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  flakePts.frustumCulled = false;
  world.add(flakePts);

  // vỏ kính: viền fresnel + đốm phản chiếu
  const glass = mesh(new THREE.SphereGeometry(RAD, 64, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 n, v; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); n = normalize(normalMatrix*normal); v = -mv.xyz; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 n, v; void main(){
      vec3 N = normalize(n), V = normalize(v);
      float f = pow(1.0 - abs(dot(N,V)), 3.0);
      vec3 H = normalize(V + normalize(vec3(-0.5,0.7,0.6)));
      float s = pow(max(dot(N,H),0.0), 90.0);
      gl_FragColor = vec4(vec3(0.45,0.65,1.0)*f*0.9 + vec3(s)*0.8, 1.0); }`,
  }));
  world.add(glass);

  const wood = std(0x4a2414, { roughness: 0.35, metalness: 0.2 });
  const gold = std(0xe9b84a, { metalness: 1, roughness: 0.25, emissive: 0x2a1c00 });
  world.add(mesh(new THREE.CylinderGeometry(5.6, 6.3, 2.2, 64), wood, 0, -7.2, 0));
  for (const [r, y] of [[5.55, -6.1], [6.35, -8.3]]) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.18, 12, 100), gold, 0, y, 0);
    ring.rotation.x = Math.PI / 2;
    world.add(ring);
  }
  const plate = mesh(new THREE.CylinderGeometry(6.05, 6.25, 1.1, 48, 1, true, -0.62, 1.24),
    new THREE.MeshBasicMaterial({ map: textTexture(CONFIG.globePlate, { font: '600 88px "Dancing Script"', w: 1024, h: 150, color: '#ffe3a3', shadow: '#000' }), transparent: true }), 0, -7.3, 0);
  world.add(plate);

  const neon = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture(CONFIG.globeTitle, { color: '#fff1f4', shadow: '#ff3d6e' }), transparent: true, depthWrite: false }));
  neon.material.color.setScalar(1.35);
  neon.scale.set(14, 3.5, 1);
  neon.position.y = 9.2;
  group.add(neon);

  const hearts = [];
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.35).bezierCurveTo(-0.6, 0.05, -0.35, 0.55, 0, 0.22).bezierCurveTo(0.35, 0.55, 0.6, 0.05, 0, -0.35);
  const heartGeo = new THREE.ShapeGeometry(heartShape);
  const heartMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4d7d).multiplyScalar(1.6), side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const h = mesh(heartGeo, heartMat);
    h.visible = false;
    world.add(h);
    hearts.push(h);
  }

  let swirl = 0, spin = 0;
  function shake() {
    swirl = 1;
    chime();
    hearts.forEach((h, i) => {
      gsap.killTweensOf([h.position, h.scale]);
      h.visible = true;
      h.position.set(-0.3 + rand(-0.6, 0.6), -0.9, 2.4);
      gsap.to(h.position, { x: `+=${rand(-2, 2)}`, y: rand(1.5, 4.5), duration: rand(1.6, 2.8), delay: i * 0.06, ease: 'power1.out' });
      gsap.fromTo(h.scale, { x: 0.9, y: 0.9, z: 0.9 }, { x: 0, y: 0, z: 0, duration: 2.6, delay: i * 0.06, ease: 'power3.in' });
    });
    gsap.fromTo(couple.position, { y: -3 }, { y: -2.45, duration: 0.25, yoyo: true, repeat: 3, ease: 'power1.out' });
  }

  return {
    group,
    orbit: true,
    palette: { top: 0x040818, bottom: 0x24306e, fog: 0x101c46, aurora: 0.45 },
    enter() {
      app.view([0, -0.6, 0], [0.12, 0.2, 1], 12.8, 7.6, 1.8);
      app.actions([{ label: '❄️ Lắc quả cầu', run: shake }, { label: 'Đi tiếp →', run: app.next }]);
      app.caption('Chạm vào quả cầu để lắc · kéo để xoay', 4);
      swirl = 0.6;
    },
    update(t, dt) {
      swirl *= Math.exp(-dt * 0.7);
      spin += dt * swirl * 5;
      const a = flakeGeo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        a[k + 1] -= speed[i] * dt * (1 - swirl * 2);
        const c = Math.cos(swirl * dt * 6), s = Math.sin(swirl * dt * 6), x = a[k], z = a[k + 2];
        a[k] = x * c - z * s; a[k + 2] = x * s + z * c;
        if (a[k + 1] < -3 || x * x + a[k + 1] ** 2 + z * z > 46) {
          const y = rand(1, 5.5), r = Math.sqrt(R() * (43 - y * y)), q = R() * 6.28;
          a[k] = Math.cos(q) * r; a[k + 1] = y; a[k + 2] = Math.sin(q) * r;
        }
      }
      flakeGeo.attributes.position.needsUpdate = true;
      world.position.y = Math.sin(t * 0.8) * 0.18;
      couple.rotation.z = Math.sin(t * 1.6) * 0.03;
      neon.material.opacity = 0.88 + 0.12 * Math.sin(t * 5) * Math.sin(t * 1.7);
      bulbGroup.userData.twinkle(t);
    },
    tap(ray) { if (ray.intersectObject(glass).length) shake(); },
  };
}
