import '@fontsource/dancing-script/600.css';
import '@fontsource/dancing-script/700.css';
import '@fontsource/be-vietnam-pro/300.css';
import '@fontsource/be-vietnam-pro/500.css';
import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { CONFIG } from './config.js';
import { scene, camera, controls, composer, bloom, sky, fitDistance, resize, updateEnvironment } from './engine.js';
import { startAudio, toggleMute, chime } from './audio.js';
import { createGift } from './scenes/gift.js';
import { createTunnel } from './scenes/tunnel.js';
import { createGlobe } from './scenes/globe.js';
import { createTree } from './scenes/tree.js';
import { createLetter } from './scenes/letter.js';
import { createFinale } from './scenes/finale.js';

const $ = (s) => document.querySelector(s);
let scenes = [], index = -1, busy = false, lastView = null, captionTimer;

/* ---------- giao diện dùng chung cho các cảnh ---------- */
const app = {
  view(target, dir, rv, rh, from = 1.5, jump = true, min = 0) {
    lastView = [target, dir, rv, rh, 1, false, min];
    const t = new THREE.Vector3(...target), d = new THREE.Vector3(...dir).normalize();
    const dist = Math.max(fitDistance(rv, rh), min);
    controls.minDistance = dist * 0.55;
    controls.maxDistance = dist * Math.max(from, 1.35);
    const at = (k) => d.clone().multiplyScalar(dist * k).add(t);
    if (jump) controls.setLookAt(...at(from), ...target, false);
    controls.setLookAt(...at(1), ...target, true);
  },
  pose(pos, look) {
    controls.minDistance = 0.01;
    controls.maxDistance = 500;
    controls.setLookAt(pos.x, pos.y, pos.z, look.x, look.y, look.z, false);
  },
  next: () => go(index + 1),
  restart: () => go(0),
  caption(text, secs = 0) {
    const el = $('#caption');
    clearTimeout(captionTimer);
    gsap.killTweensOf(el);
    if (!text) return void gsap.to(el, { opacity: 0, duration: 0.3 });
    el.textContent = text;
    gsap.fromTo(el, { opacity: 0, y: 18, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.8 });
    if (secs) captionTimer = setTimeout(() => gsap.to(el, { opacity: 0, scale: 1.08, duration: 0.6 }), (secs - 0.7) * 1000);
  },
  actions(list) {
    $('#actions').replaceChildren(...list.map(({ label, run, ghost }) => {
      const b = document.createElement('button');
      b.className = ghost ? 'btn ghost' : 'btn';
      b.textContent = label;
      b.onclick = run;
      return b;
    }));
  },
  showIntro(cfg, open) {
    $('#intro-title').textContent = cfg.intro.title;
    $('#intro-name').textContent = cfg.herName;
    $('#intro-btn').textContent = cfg.intro.button;
    $('#intro-hint').textContent = cfg.intro.hint;
    $('#intro-btn').onclick = open;
    $('#intro').hidden = false;
    gsap.killTweensOf('#intro');
    gsap.fromTo('#intro', { opacity: 0 }, { opacity: 1, duration: 1.4 });
  },
  hideIntro() {
    gsap.killTweensOf('#intro');
    gsap.to('#intro', { opacity: 0, duration: 0.4, onComplete: () => ($('#intro').hidden = true) });
  },
  showLetter(letter, done) {
    const el = $('#letter'), body = el.querySelector('.body'), btn = el.querySelector('button');
    el.querySelector('h2').textContent = letter.title;
    el.querySelector('.sign').textContent = letter.sign;
    body.replaceChildren(...letter.body.map((line) => {
      const p = document.createElement('p');
      for (const word of line.split(' ')) {
        const s = document.createElement('span');
        s.textContent = word + ' ';
        p.append(s);
      }
      return p;
    }));
    el.hidden = false;
    el.scrollTop = 0;
    const tl = gsap.timeline()
      .fromTo(el, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.9 })
      .fromTo(body.querySelectorAll('span'), { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.11 })
      .fromTo([el.querySelector('.sign'), btn], { opacity: 0 }, { opacity: 1, duration: 0.8 });
    el.onclick = () => tl.progress(1);
    btn.onclick = (e) => { e.stopPropagation(); done(); };
  },
  hideLetter() { $('#letter').hidden = true; },
  showVoucher(v, { accept, replay }) {
    const el = $('#voucher'), ok = el.querySelector('.accept');
    el.querySelector('h2').textContent = v.title;
    el.querySelector('ul').replaceChildren(...v.lines.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    el.querySelector('.when').textContent = v.when;
    ok.textContent = 'Nhận lời hẹn 💝';
    ok.onclick = () => { ok.textContent = 'Hẹn rồi nhé ❤'; chime(); accept(); };
    el.querySelector('.replay').onclick = replay;
    el.hidden = false;
    app.caption('');
    gsap.fromTo(el, { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 1.1, ease: 'back.out(1.3)' });
  },
  hideVoucher() { $('#voucher').hidden = true; },
};

/* ---------- đạo diễn chuyển cảnh ---------- */
const fog = new THREE.Color();
function paint({ top, bottom, fog: f, aurora }, duration) {
  const tween = (color, hex) => {
    const c = new THREE.Color(hex);
    gsap.to(color, { r: c.r, g: c.g, b: c.b, duration });
  };
  tween(sky.uniforms.top.value, top);
  tween(sky.uniforms.bottom.value, bottom);
  tween(scene.fog.color, fog.set(f).getHex());
  gsap.to(sky.uniforms.aurora, { value: aurora, duration });
}

function swap(i) {
  const prev = scenes[index];
  if (prev) { prev.exit?.(); prev.group.visible = false; }
  index = i;
  const s = scenes[i];
  s.group.visible = true;
  app.caption('');
  app.actions([]);
  gsap.killTweensOf('#intro');
  $('#intro').hidden = true;
  controls.enabled = !!s.orbit;
  controls.minPolarAngle = s.orbit ? 0.95 : 0;
  controls.maxPolarAngle = s.orbit ? 1.72 : Math.PI;
  controls.setFocalOffset(0, 0, 0, false);
  lastView = null;
  document.body.dataset.scene = s.name;
  [...$('#dots').children].forEach((d, k) => d.classList.toggle('on', k === i));
  s.enter();
}

function go(i) {
  if (busy || i === index || !scenes[i]) return;
  busy = true;
  gsap.timeline()
    .to('#flash', { opacity: 1, duration: 0.7, ease: 'power2.in' })
    .to(bloom, { intensity: 3.6, duration: 0.7, ease: 'power2.in' }, 0)
    .add(() => { swap(i); paint(scenes[i].palette, 0.1); })
    .to('#flash', { opacity: 0, duration: 1.2, ease: 'power2.out' }, '+=0.15')
    .to(bloom, { intensity: 1.1, duration: 1.4, ease: 'power2.out' }, '<')
    .add(() => (busy = false), '-=0.6');
}

if (import.meta.env.DEV) window.__gsap = gsap; // để script kiểm thử tua nhanh

/* ---------- khởi động ---------- */
async function boot() {
  const sample = JSON.stringify(CONFIG) + 'ảnh của hai bạn ở đây';
  await Promise.all(['600 40px "Dancing Script"', '700 40px "Dancing Script"', '300 20px "Be Vietnam Pro"']
    .map((f) => document.fonts.load(f, sample))).catch(() => {});

  const makers = { gift: createGift, tunnel: createTunnel, globe: createGlobe, tree: createTree, letter: createLetter, finale: createFinale };
  scenes = Object.entries(makers).map(([name, make]) => {
    const s = make(app);
    s.name = name;
    s.group.visible = false;
    scene.add(s.group);
    return s;
  });
  $('#dots').replaceChildren(...scenes.map(() => document.createElement('i')));
  controls.smoothTime = 0.9;
  controls.draggingSmoothTime = 0.18;

  resize();
  addEventListener('resize', () => {
    resize();
    if (lastView) app.view(...lastView);
  });

  // ?scene=1..6 để xem thử từng cảnh khi chỉnh sửa
  const start = Math.min(scenes.length, Math.max(1, +new URLSearchParams(location.search).get('scene') || 1)) - 1;
  swap(start);
  paint(scenes[start].palette, 0.01);
  addEventListener('pointerdown', startAudio, { once: true });
  $('#mute').onclick = () => ($('#mute').textContent = toggleMute() ? '🔇' : '🔊');

  const canvas = $('#gl'), ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), tilt = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
  canvas.addEventListener('pointerup', (e) => {
    if (!down || busy || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    scenes[index].tap?.(ray);
  });
  addEventListener('pointermove', (e) => tilt.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));

  const clock = new THREE.Timer();
  const offset = new THREE.Vector2();
  function frame(now) {
    requestAnimationFrame(frame);
    clock.update(now);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
    const s = scenes[index];
    s.update(t, dt);
    if (!s.orbit) {
      offset.lerp(tilt, 0.04);
      controls.setFocalOffset(offset.x * 1.6, offset.y * 1.0, 0, false);
    }
    controls.update(dt);
    camera.updateMatrixWorld();
    updateEnvironment(t);
    composer.render(dt);
  }
  requestAnimationFrame(frame);
  $('#loading').remove();
}

boot();
