import * as THREE from 'three';
import CameraControls from 'camera-controls';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect,
  ToneMappingEffect, ToneMappingMode, SMAAEffect,
} from 'postprocessing';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { glowTexture } from './textures.js';

CameraControls.install({ THREE });

const coarse = matchMedia('(pointer: coarse)').matches;
export const LOW = coarse || (navigator.hardwareConcurrency || 4) <= 4;

const canvas = document.getElementById('gl');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.5 : 2));

export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x061024, 0.012);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

export const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
export const controls = new CameraControls(camera, canvas);
controls.mouseButtons.right = CameraControls.ACTION.NONE;
controls.mouseButtons.middle = CameraControls.ACTION.NONE;
controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY;
controls.touches.three = CameraControls.ACTION.NONE;

export const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
composer.addPass(new RenderPass(scene, camera));
export const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.72, luminanceSmoothing: 0.25, intensity: 1.1, radius: 0.72 });
composer.addPass(new EffectPass(camera, ...(LOW ? [] : [new SMAAEffect()]), bloom,
  new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  new VignetteEffect({ offset: 0.22, darkness: 0.6 })));

const hemi = new THREE.HemisphereLight(0x9db8ff, 0x1a1030, 0.9);
const sun = new THREE.DirectionalLight(0xfff0d0, 1.6);
sun.position.set(6, 12, 9);
scene.add(hemi, sun);

/* ---------- Bầu trời: gradient + cực quang ---------- */
export const sky = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    top: { value: new THREE.Color(0x02040f) },
    bottom: { value: new THREE.Color(0x10275a) },
    aurora: { value: 0 },
    time: { value: 0 },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform vec3 top, bottom; uniform float aurora, time; varying vec3 vDir;
    void main(){
      vec3 col = mix(bottom, top, smoothstep(-0.15, 0.65, vDir.y));
      float a = atan(vDir.x, vDir.z);
      float wave = sin(a*3.0 + time*0.25)*0.08 + sin(a*7.0 - time*0.4)*0.035;
      float band = exp(-pow((vDir.y - 0.28 - wave)*9.0, 2.0));
      float rays = 0.55 + 0.45*sin(a*40.0 + sin(a*9.0 + time)*3.0);
      col += aurora * band * rays * mix(vec3(0.05,0.55,0.35), vec3(0.35,0.12,0.6), smoothstep(0.2,0.45,vDir.y));
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), sky);
skyMesh.renderOrder = -10;
scene.add(skyMesh);

/* ---------- Sao ---------- */
const starCount = LOW ? 700 : 1600;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const v = new THREE.Vector3().randomDirection();
  v.y = Math.abs(v.y) * 0.95 - 0.05;
  v.multiplyScalar(250).toArray(starPos, i * 3);
}
const starGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starPos, 3));
export const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
  color: 0xdfe8ff, size: 1.5, map: glowTexture(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
}));
scene.add(stars);

/* ---------- Tuyết (chạy hoàn toàn trên GPU) ---------- */
const snowCount = LOW ? 900 : 2200;
const snowPos = new Float32Array(snowCount * 3);
for (let i = 0; i < snowPos.length; i++) snowPos[i] = Math.random();
const snowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
export const snow = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: {
    time: { value: 0 }, center: { value: new THREE.Vector3() }, opacity: { value: 0.8 },
    scale: { value: 1 }, map: { value: glowTexture() },
  },
  vertexShader: `
    uniform float time, scale; uniform vec3 center;
    void main(){
      vec3 box = vec3(60.0, 40.0, 60.0);
      vec3 p = position * box;
      p.y -= time * (1.2 + position.x*1.6);
      p.x += sin(time*0.6 + position.z*30.0)*0.9;
      p = center + mod(p - center + box*0.5, box) - box*0.5;
      vec4 mv = modelViewMatrix * vec4(p,1.0);
      gl_PointSize = min(14.0*scale, scale * (1.5 + position.y*3.0) * 30.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `uniform sampler2D map; uniform float opacity; void main(){ gl_FragColor = vec4(vec3(0.85,0.9,1.0)*0.7, texture2D(map, gl_PointCoord).a*opacity); }`,
});
const snowPoints = new THREE.Points(snowGeo, snow);
snowPoints.frustumCulled = false;
scene.add(snowPoints);

/** Khoảng cách camera để vật bán kính `radius` nằm trọn trong khung, cả dọc lẫn ngang. */
export function fitDistance(radiusV, radiusH = radiusV) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max(radiusV / t, radiusH / (t * camera.aspect));
}

export function resize() {
  const w = innerWidth, h = document.getElementById('app').clientHeight || innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  composer.setSize(w, h);
  snow.uniforms.scale.value = renderer.getPixelRatio() * h / 800;
}

export function updateEnvironment(t) {
  sky.uniforms.time.value = t;
  snow.uniforms.time.value = t;
  snow.uniforms.center.value.copy(camera.position);
  skyMesh.position.copy(camera.position);
  stars.position.copy(camera.position);
  stars.rotation.y = t * 0.004;
}
