// Một đám hạt sáng biến hình giữa nhiều hình dạng (cây thông, ngân hà, chữ, trái tim).
import * as THREE from 'three';
import gsap from 'gsap';
import { renderer } from './engine.js';
import { glowTexture } from './textures.js';

const R = Math.random;
const C = new THREE.Color();
const gauss = () => (R() + R() + R() - 1.5) / 1.5;

function build(n, fn) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    C.set(0xffffff);
    fn(i, i / n, p, C);
    p.toArray(pos, i * 3); C.toArray(col, i * 3);
  }
  return { pos, col };
}

export const shapes = {
  burst: (n, radius = 14) => build(n, (i, f, p, c) => {
    p.randomDirection().multiplyScalar(radius * Math.cbrt(R()));
    c.setHSL(0.11 + R() * 0.03, 0.9, 0.55 + R() * 0.2).multiplyScalar(1.5);
  }),

  tree: (n) => build(n, (i, f, p, c) => {
    const a = R() * Math.PI * 2;
    if (f < 0.74) {                       // tán lá, chia tầng
      const h = 1 - Math.sqrt(R());
      const layer = (h * 7) % 1;
      const r = (1 - h) * 6.6 * (1 - layer * 0.35) * (0.55 + 0.45 * Math.sqrt(R()));
      p.set(Math.cos(a) * r, h * 15 - 7 - (1 - layer) * 0.25, Math.sin(a) * r);
      c.setHSL(0.38 + R() * 0.07, 0.75, 0.18 + R() * 0.22);
      if (R() < 0.06) c.setHSL([0.0, 0.11, 0.58][i % 3], 0.95, 0.6).multiplyScalar(2.4);
    } else if (f < 0.88) {                // dải đèn vàng xoắn
      const h = R();
      const t = h * Math.PI * 11;
      const r = (1 - h) * 6.9 + 0.15;
      p.set(Math.cos(t) * r + gauss() * 0.12, h * 15 - 7, Math.sin(t) * r + gauss() * 0.12);
      c.setHSL(0.11, 1, 0.62).multiplyScalar(2);
    } else if (f < 0.93) {                // thân
      p.set(Math.cos(a) * 0.7, -7 - R() * 1.8, Math.sin(a) * 0.7);
      c.setHSL(0.07, 0.6, 0.22);
    } else {                              // quầng sáng dưới gốc
      const r = 2 + R() * 7;
      p.set(Math.cos(a) * r, -8.8 + gauss() * 0.15, Math.sin(a) * r);
      c.setHSL(0.11, 0.8, 0.4);
    }
  }),

  galaxy: (n) => build(n, (i, f, p, c) => {
    const arm = i % 4;
    const r = 3 + Math.pow(R(), 1.4) * 22;
    const a = arm * Math.PI / 2 + r * 0.28 + gauss() * 0.45;
    p.set(Math.cos(a) * r, gauss() * 1.6 - 4 + (R() < 0.12 ? R() * 16 : 0), Math.sin(a) * r);
    c.setHSL(r < 10 ? 0.11 : 0.6 + R() * 0.12, 0.85, 0.45 + R() * 0.3);
    if (R() < 0.08) c.multiplyScalar(2.5);
  }),

  /** Tên ghép từ hạt: vẽ chữ ra canvas rồi lấy mẫu điểm ảnh. */
  nameInHeart(n, text) {
    const W = 1200, H = 360;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.font = '700 220px "Dancing Script"';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const k = Math.min(1, (W - 80) / g.measureText(text).width);
    g.translate(W / 2, H / 2); g.scale(k, k);
    g.fillStyle = '#fff'; g.fillText(text, 0, 0);
    const data = g.getImageData(0, 0, W, H).data;
    const pts = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 140) pts.push(x, y);
    const m = pts.length / 2 || 1;
    return build(n, (i, f, p, c) => {
      if (f < 0.6) {                       // chữ
        const j = Math.floor(R() * m);
        p.set((pts[j * 2] - W / 2) / 62 + gauss() * 0.04, -(pts[j * 2 + 1] - H / 2) / 62 - 1 + gauss() * 0.04, gauss() * 0.15);
        c.setHSL(0.12, 1, 0.68).multiplyScalar(1.25);
      } else if (f < 0.93) {               // trái tim phía trên
        const t = R() * Math.PI * 2;
        const s = R() < 0.65 ? 1 : Math.sqrt(R());
        const hx = 16 * Math.sin(t) ** 3;
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        p.set(hx * 0.23 * s + gauss() * 0.08, hy * 0.23 * s + 6.2, gauss() * 0.7 * (1.2 - s));
        c.setHSL(0.96 + R() * 0.05, 0.95, 0.52).multiplyScalar(1.5);
      } else {                             // bụi sao xung quanh
        p.set(gauss() * 18, gauss() * 13 + 2, gauss() * 6 - 3);
        c.setHSL(0.6, 0.7, 0.7);
      }
    });
  },
};

const STAGGER = 0.45;

export class Morph {
  constructor(count, size = 0.24) {
    this.n = count;
    const geo = new THREE.BufferGeometry();
    const attr = () => new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    geo.setAttribute('position', attr());
    geo.setAttribute('aTo', attr());
    geo.setAttribute('aColFrom', attr());
    geo.setAttribute('aColTo', attr());
    geo.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count }, R), 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { mixT: { value: 1 }, time: { value: 0 }, size: { value: size }, height: { value: 800 }, opacity: { value: 1 }, map: { value: glowTexture() } },
      vertexShader: `
        attribute vec3 aTo, aColFrom, aColTo; attribute float aSeed;
        uniform float mixT, time, size, height; varying vec3 vCol; varying float vTw;
        void main(){
          float t = clamp(mixT*${1 + STAGGER} - aSeed*${STAGGER}, 0.0, 1.0);
          t = t*t*(3.0-2.0*t);
          vec3 p = mix(position, aTo, t);
          float sw = sin(t*3.14159);
          p += sw * 2.5 * vec3(sin(aSeed*40.0+time), cos(aSeed*23.0+time), sin(aSeed*61.0));
          p += 0.04*vec3(sin(time*1.3+aSeed*90.0), sin(time*1.7+aSeed*50.0), 0.0);
          vCol = mix(aColFrom, aColTo, t);
          vTw = 0.7 + 0.3*sin(time*2.5 + aSeed*120.0);
          vec4 mv = modelViewMatrix * vec4(p,1.0);
          gl_PointSize = size * (0.6 + aSeed*0.9) * height * 1.2 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D map; uniform float opacity; varying vec3 vCol; varying float vTw;
        void main(){ gl_FragColor = vec4(vCol*vTw, texture2D(map, gl_PointCoord).a*opacity); }`,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
  }

  set(shape) {
    const a = this.points.geometry.attributes;
    for (const [name, src] of [['position', shape.pos], ['aTo', shape.pos], ['aColFrom', shape.col], ['aColTo', shape.col]]) {
      a[name].array.set(src); a[name].needsUpdate = true;
    }
    this.mat.uniforms.mixT.value = 1;
  }

  to(shape, duration = 2.6) {
    const a = this.points.geometry.attributes;
    const mixT = this.mat.uniforms.mixT.value;
    const seed = a.aSeed.array;
    // chốt trạng thái đang hiển thị làm điểm xuất phát
    for (let i = 0; i < this.n; i++) {
      let t = Math.min(1, Math.max(0, mixT * (1 + STAGGER) - seed[i] * STAGGER));
      t = t * t * (3 - 2 * t);
      for (let k = i * 3; k < i * 3 + 3; k++) {
        a.position.array[k] += (a.aTo.array[k] - a.position.array[k]) * t;
        a.aColFrom.array[k] += (a.aColTo.array[k] - a.aColFrom.array[k]) * t;
      }
    }
    a.aTo.array.set(shape.pos);
    a.aColTo.array.set(shape.col);
    for (const name of ['position', 'aTo', 'aColFrom', 'aColTo']) a[name].needsUpdate = true;
    gsap.killTweensOf(this.mat.uniforms.mixT);
    gsap.fromTo(this.mat.uniforms.mixT, { value: 0 }, { value: 1, duration, ease: 'none' });
  }

  update(t) {
    this.mat.uniforms.time.value = t;
    this.mat.uniforms.height.value = renderer.domElement.height / 2;
  }
}
