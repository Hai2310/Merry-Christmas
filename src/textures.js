import * as THREE from 'three';

function make(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let glow;
export function glowTexture() {
  return (glow ||= make(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,0.85)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }));
}

export function glowSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  s.scale.setScalar(size);
  return s;
}

export function textTexture(text, { font = '700 130px "Dancing Script"', color = '#fff4d6', shadow = '#ff9d3c', w = 1024, h = 256 } = {}) {
  return make(w, h, (g) => {
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    const scale = Math.min(1, (w - 60) / g.measureText(text).width);
    g.translate(w / 2, h / 2); g.scale(scale, scale);
    g.shadowColor = shadow; g.shadowBlur = 28; g.fillStyle = color;
    g.fillText(text, 0, 0); g.fillText(text, 0, 0);
  });
}

/** Ảnh Polaroid viền vàng. `img` là ảnh thật, hoặc null để vẽ tranh minh hoạ tạm. */
export function polaroidTexture(img, caption, index) {
  return make(512, 620, (g, w, h) => {
    g.fillStyle = '#f3ead8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9a93c'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    const x = 34, y = 34, s = w - 68;
    if (img) {
      const k = Math.max(s / img.width, s / img.height);
      const sw = s / k, sh = s / k;
      g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, s, s);
    } else {
      const palette = [['#0d2a52', '#1f6b63'], ['#4a1230', '#c2485a'], ['#2a1a55', '#c98a3d'], ['#08313a', '#3d7fb8']][index % 4];
      const gr = g.createLinearGradient(0, y, 0, y + s);
      gr.addColorStop(0, palette[0]); gr.addColorStop(1, palette[1]);
      g.fillStyle = gr; g.fillRect(x, y, s, s);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '190px serif'; g.fillText(['🎄', '❤️', '⛄', '🎁', '✨', '🦌'][index % 6], w / 2, y + s * 0.45);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '26px "Be Vietnam Pro"';
      g.fillText('ảnh của hai bạn ở đây', w / 2, y + s - 40);
    }
    g.fillStyle = '#4a3420'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 52px "Dancing Script"';
    g.fillText(caption, w / 2, (y + s + h) / 2 - 4, w - 70);
  });
}
