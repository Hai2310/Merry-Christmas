// Điều khiển bằng cử chỉ tay. Cách phân loại nắm / xòe / chụm phỏng theo
// Timo8848/gesture-Christmas_tree-3d_with_photo (MIT) — xem THIRD_PARTY_NOTICES.md.
// Tuỳ chọn: hỏng mạng / từ chối camera chỉ tắt tính năng này, không ảnh hưởng web.
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';

let stream, landmarker, raf;

export async function startGestures(video, onGesture) {
  stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
  try {
    const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
    landmarker ||= await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(WASM), {
      baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1,
    });
  } catch (e) { stopGestures(); throw e; }
  video.srcObject = stream;
  await video.play();

  let last = -1, held = null, count = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (video.currentTime === last) return;
    last = video.currentTime;
    const lm = landmarker.detectForVideo(video, performance.now()).landmarks?.[0];
    if (!lm) return;
    const dist = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
    const size = dist(0, 9);
    if (size < 0.02) return;
    const ext = [8, 12, 16, 20].reduce((s, i) => s + dist(i, 0), 0) / 4 / size;
    const g = ext < 1.5 ? 'fist' : dist(4, 8) / size < 0.35 ? 'pinch' : ext > 1.7 ? 'open' : null;
    count = g === held ? count + 1 : 0;       // giữ vài khung hình mới tính, tránh nhấp nháy
    held = g;
    onGesture(count === 4 ? g : null, -(lm[9].x - 0.5) * 2);
  };
  loop();
}

export function stopGestures() {
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
