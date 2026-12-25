// Nhạc: ưu tiên file mp3 trong src/music/, nếu không có thì tự tổng hợp nhạc hộp
// (các giai điệu Giáng sinh đã thuộc phạm vi công cộng) + hiệu ứng âm thanh.
const files = Object.values(import.meta.glob('./music/*.{mp3,m4a,ogg,MP3}', { eager: true, query: '?url', import: 'default' }));

const SONGS = [
  // Silent Night
  { bpm: 92, notes: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:5 -:2' },
  // We Wish You a Merry Christmas
  { bpm: 132, notes: 'D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:3 -:2' },
  // Jingle Bells
  { bpm: 150, notes: 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4 -:3' },
];

const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const freq = (n) => 440 * 2 ** ((SEMI[n.slice(0, -1)] + (+n.slice(-1) + 1) * 12 - 69) / 12);

let ctx, master, wet, el, muted = false;

function bell(f, when, len, vol) {
  [[1, 1], [2, 0.35], [3.01, 0.12], [5.4, 0.04]].forEach(([mult, amp]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f * mult;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol * amp, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + len / mult ** 0.5);
    o.connect(g); g.connect(master); g.connect(wet);
    o.start(when); o.stop(when + len + 0.1);
  });
}

function playSongs() {
  let song = 0, i = 0, at = ctx.currentTime + 0.1;
  let list = SONGS[0].notes.split(' ');
  setInterval(() => {
    if (ctx.state !== 'running') return;
    if (at < ctx.currentTime) at = ctx.currentTime + 0.05;
    while (at < ctx.currentTime + 0.6) {
      const [n, d] = list[i].split(':');
      const beat = 60 / SONGS[song].bpm;
      if (n !== '-') {
        bell(freq(n) * 2, at, Math.max(1.2, +d * beat * 1.8), 0.09);
        if (+d >= 1.5) bell(freq(n) / 2, at, +d * beat * 2, 0.045);
      }
      at += +d * beat;
      if (++i >= list.length) { i = 0; song = (song + 1) % SONGS.length; list = SONGS[song].notes.split(' '); }
    }
  }, 150);
}

/** Phải gọi ngay trong sự kiện chạm/bấm để vượt chặn tự phát nhạc trên điện thoại. */
export function startAudio() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  master = ctx.createGain(); master.connect(ctx.destination);
  const reverb = ctx.createConvolver();
  const buf = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  reverb.buffer = buf;
  wet = ctx.createGain(); wet.gain.value = 0.5;
  wet.connect(reverb); reverb.connect(master);
  if (files.length) {
    el = new Audio(files[0]);
    el.loop = true; el.volume = 0.6;
    el.play().catch(() => playSongs());
  } else playSongs();
}

export function toggleMute() {
  muted = !muted;
  if (el) el.muted = muted;
  if (master) master.gain.value = muted ? 0 : 1;
  return muted;
}

export function chime() {
  if (!ctx) return;
  [1047, 1319, 1568, 2093, 2637].forEach((f, i) => bell(f, ctx.currentTime + i * 0.07, 1.4, 0.05));
}

export function boom() {
  if (!ctx) return;
  const now = ctx.currentTime;
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.9, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0.22;
  s.connect(f); f.connect(g); g.connect(master); g.connect(wet);
  s.start(now);
}
