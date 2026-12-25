// Cảnh 4: cây thông hạt ánh sáng ⇄ dải ngân hà ảnh Polaroid.
import * as THREE from 'three';
import gsap from 'gsap';
import { R, std, mesh } from './common.js';
import { glowSprite, polaroidTexture } from '../textures.js';
import { Morph, shapes } from '../particles.js';
import { LOW, camera, controls, fitDistance } from '../engine.js';
import { startGestures, stopGestures } from '../gestures.js';
import { chime } from '../audio.js';
import { CONFIG } from '../config.js';

const photoFiles = import.meta.glob('../photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' });

const loadImage = (url) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = url;
});

export function createTree(app) {
  const group = new THREE.Group();
  const cloud = new Morph(LOW ? 5000 : 11000, 0.17);
  group.add(cloud.points);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1.1;
    starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const star = mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1 }),
    std(0xffd56a, { emissive: 0xffb52e, emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.2 }), 0, 8.6, 0);
  const starGlow = glowSprite(0xffcf6e, 7, 0.55);
  starGlow.position.y = 8.6;
  group.add(star, starGlow);

  // quả châu bóng loáng trên cây
  const baubles = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.28, 20, 16);
  const mats = [0xe9b84a, 0xb3122f, 0xdfe8ff].map((c) => std(c, { metalness: 1, roughness: 0.18 }));
  for (let i = 0; i < 46; i++) {
    const h = (i + 0.5) / 52, a = i * 2.39996, r = (1 - h) * 6.2 + 0.2;
    baubles.add(mesh(geo, mats[i % 3], Math.cos(a) * r, h * 15 - 7, Math.sin(a) * r));
  }
  group.add(baubles);

  // ảnh kỷ niệm
  const photos = [];
  const plane = new THREE.PlaneGeometry(2.1, 2.1 * 620 / 512);
  async function loadPhotos() {
    await document.fonts.ready;
    const paths = Object.keys(photoFiles).sort();
    const list = paths.length ? paths : Array(8).fill(null);
    for (const [i, path] of list.entries()) {
      const name = path?.split('/').pop();
      const caption = CONFIG.captions[name] || CONFIG.defaultCaptions[i % CONFIG.defaultCaptions.length];
      const img = path ? await loadImage(photoFiles[path]) : null;
      const m = mesh(plane, new THREE.MeshBasicMaterial({ map: polaroidTexture(img, caption, i), color: 0xd4d4d4, side: THREE.DoubleSide }));
      m.userData = { i, caption, focus: 0, tilt: (R() - 0.5) * 0.22 };
      photos.push(m);
      group.add(m);
    }
  }
  loadPhotos();

  const state = { galaxy: 0 };
  let isGalaxy = false, focused = null, handOn = false, spin = 0, handX = 0;

  function setMode(galaxy) {
    focus(null);
    if (galaxy === isGalaxy) return;
    isGalaxy = galaxy;
    chime();
    cloud.to(galaxy ? shapes.galaxy(cloud.n) : shapes.tree(cloud.n), 2.4);
    gsap.to(state, { galaxy: galaxy ? 1 : 0, duration: 2.2, ease: 'power3.inOut', overwrite: true });
    gsap.to(star.scale, { x: galaxy ? 0 : 1, y: galaxy ? 0 : 1, z: galaxy ? 0 : 1, duration: 0.8 });
    baubles.visible = !galaxy;
    starGlow.visible = !galaxy;
    frame();
    buttons();
    app.caption(galaxy ? 'Chạm vào một tấm ảnh để xem gần' : '', 4);
  }

  function frame() {
    if (isGalaxy) app.view([0, 0, 0], [0, 0.22, 1], 10, 7, 1, false, 14);
    else app.view([0, 0.2, 0], [0, 0.14, 1], 10.2, 7.6, 1, false);
  }

  function focus(m) {
    if (focused === m) return;
    if (focused) gsap.to(focused.userData, { focus: 0, duration: 0.9, ease: 'power3.inOut' });
    focused = m;
    controls.enabled = !m;
    if (m) {
      gsap.to(m.userData, { focus: 1, duration: 1.1, ease: 'power3.inOut' });
      app.caption('');
      chime();
    } else app.caption('');
  }

  async function toggleHand() {
    const video = document.getElementById('webcam');
    if (handOn) { handOn = false; stopGestures(); video.hidden = true; return buttons(); }
    app.caption('Đang bật camera…', 3);
    try {
      await startGestures(video, (g, x) => {
        handX = x;
        if (g === 'fist') setMode(false);
        else if (g === 'open') setMode(true);
        else if (g === 'pinch' && photos.length) { setMode(true); focus(photos[Math.floor(R() * photos.length)]); }
      });
      handOn = true;
      video.hidden = false;
      app.caption('✊ tụ thành cây · ✋ bung ngân hà · 🤏 phóng ảnh', 6);
      buttons();
    } catch (e) {
      console.warn('gesture', e);
      app.caption('Không bật được camera — cứ chạm màn hình như thường nhé', 4);
    }
  }

  function buttons() {
    app.actions([
      { label: isGalaxy ? '🎄 Tụ thành cây' : '✨ Bung kỷ niệm', run: () => setMode(!isGalaxy) },
      { label: handOn ? '🖐 Tắt camera' : '🖐 Điều khiển bằng tay', run: toggleHand, ghost: true },
      { label: 'Mở thư →', run: app.next },
    ]);
  }

  const treePos = new THREE.Vector3(), galPos = new THREE.Vector3(), front = new THREE.Vector3();
  const qTilt = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);

  return {
    group,
    orbit: true,
    palette: { top: 0x020512, bottom: 0x0d2350, fog: 0x07122c, aurora: 0.3 },
    enter() {
      isGalaxy = false; state.galaxy = 0; focus(null);
      star.scale.setScalar(1); baubles.visible = starGlow.visible = true;
      cloud.set(shapes.burst(cloud.n, 26));
      cloud.to(shapes.tree(cloud.n), 3.2);
      app.view([0, 0.2, 0], [0, 0.14, 1], 10.2, 7.6, 1.9);
      buttons();
      app.caption('Bấm “Bung kỷ niệm” để xem ảnh của chúng mình', 5);
    },
    exit() {
      focus(null);
      if (handOn) toggleHand();
      controls.enabled = true;
    },
    update(t, dt) {
      spin += dt * (isGalaxy ? 0.09 : 0.14) * (focused ? 0 : 1);
      cloud.update(t);
      cloud.points.rotation.y = spin;
      baubles.rotation.y = spin;
      star.rotation.y = t * 0.8;
      starGlow.material.opacity = 0.45 + 0.15 * Math.sin(t * 3);
      if (handOn && isGalaxy && !focused) controls.rotate(-handX * dt * 0.8, 0, false);

      const n = photos.length || 1;
      for (const m of photos) {
        const { i, focus: f, tilt } = m.userData;
        const h = (i + 0.5) / n;
        const a = i * 2.39996 + spin;
        const r = (1 - h) * 5.6 + 1.7;
        treePos.set(Math.sin(a) * r, h * 12 - 6, Math.cos(a) * r);
        const ga = (i / n) * Math.PI * 2 + spin;
        const gr = 10.5 + (i % 3) * 1.6;
        galPos.set(Math.sin(ga) * gr, ((i % 5) - 2) * 1.7 + Math.sin(t + i) * 0.25, Math.cos(ga) * gr);
        m.position.lerpVectors(treePos, galPos, state.galaxy);
        const dist = fitDistance(2.4, 1.45);
        front.set(0, 0.3, -dist).applyQuaternion(camera.quaternion).add(camera.position);
        m.position.lerp(front, f);
        m.scale.setScalar(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.72, 1.15, state.galaxy), 1.25, f));
        m.quaternion.copy(camera.quaternion).multiply(qTilt.setFromAxisAngle(Z, tilt * (1 - f)));
        m.renderOrder = f > 0.01 ? 10 : 0;
        m.material.depthTest = f < 0.01;
        m.material.transparent = f > 0.01;
      }
    },
    tap(ray) {
      if (focused) return focus(null);
      const hit = ray.intersectObjects(photos)[0];
      if (hit) focus(hit.object);
    },
  };
}
