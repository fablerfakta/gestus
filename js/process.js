// Gestus – turn a raw recording into an even-framerate take.
import { processHands } from './hands.js';
// Pure functions (runs in Node for tests).
//
// raw = {
//   times: number[] (ms), world: Float32Array(n*99) MediaPipe world landmarks,
//   vis: Float32Array(n*33), hip: Float32Array(n*2) normalised image hip centre,
//   scale: Float32Array(n) meters per image-height unit, aspect: width/height
// }

function median(a) {
  const s = Array.from(a).filter(Number.isFinite).sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 1;
}

// hold landmarks the tracker is unsure about
function holdLowVisibility(raw, minVis = 0.3) {
  const n = raw.times.length;
  const w = Float32Array.from(raw.world);
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < 33; j++) {
      if (raw.vis[i * 33 + j] < minVis) {
        for (let c = 0; c < 3; c++) w[i * 99 + j * 3 + c] = w[(i - 1) * 99 + j * 3 + c];
      }
    }
  }
  return w;
}

function resample(times, data, width, fps) {
  const n = times.length;
  const t0 = times[0], t1 = times[n - 1];
  const step = 1000 / fps;
  const count = Math.max(1, Math.floor((t1 - t0) / step) + 1);
  const out = new Float32Array(count * width);
  let k = 0;
  for (let f = 0; f < count; f++) {
    const t = t0 + f * step;
    while (k < n - 2 && times[k + 1] < t) k++;
    const ta = times[k], tb = times[Math.min(k + 1, n - 1)];
    const u = tb > ta ? Math.min(1, Math.max(0, (t - ta) / (tb - ta))) : 0;
    const a = k * width, b = Math.min(k + 1, n - 1) * width;
    for (let c = 0; c < width; c++) out[f * width + c] = data[a + c] + (data[b + c] - data[a + c]) * u;
  }
  return { count, out };
}

// One Euro filter run forwards then backwards (no lag).
export function smoothChannels(data, width, count, fps, amount) {
  if (!amount || count < 3) return data;
  const minCutoff = 10 * (1 - amount) ** 2 + 0.3;
  const beta = 0.5 * (1 - amount) + 0.05;
  const dCutoff = 1;
  const dt = 1 / fps;
  const alpha = (cut) => { const tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); };
  const aD = alpha(dCutoff);
  const pass = (src, dir) => {
    const dst = new Float32Array(src.length);
    for (let c = 0; c < width; c++) {
      let xPrev = null, dxPrev = 0;
      for (let s = 0; s < count; s++) {
        const f = dir > 0 ? s : count - 1 - s;
        const x = src[f * width + c];
        if (xPrev === null) { xPrev = x; dst[f * width + c] = x; continue; }
        const dx = (x - xPrev) / dt;
        const edx = dxPrev + aD * (dx - dxPrev);
        dxPrev = edx;
        const a = alpha(minCutoff + beta * Math.abs(edx));
        const y = xPrev + a * (x - xPrev);
        xPrev = y;
        dst[f * width + c] = y;
      }
    }
    return dst;
  };
  return pass(pass(data, 1), -1);
}

export function processRaw(raw, { fps = 30, smoothing = 0.5, swapHands = false } = {}) {
  if (raw.kind === 'hands') {
    if (raw.times.length < 2) throw new Error('too-short');
    const H = processHands(raw.times, raw.hands, fps, smoothing * 0.7, swapHands);
    const out = { kind: 'hands', fps, frameCount: H.count, hands: H.hands };
    // optional: where the two hands are relative to each other (examples), 6 numbers per frame
    if (raw.handPos) {
      const n = raw.times.length, t0 = raw.times[0], step = 1000 / fps, hp = new Float32Array(H.count * 6);
      let k = 0;
      for (let f = 0; f < H.count; f++) {
        const t = t0 + f * step;
        while (k < n - 2 && raw.times[k + 1] < t) k++;
        const ta = raw.times[k], tb = raw.times[Math.min(k + 1, n - 1)], u = tb > ta ? Math.min(1, Math.max(0, (t - ta) / (tb - ta))) : 0;
        for (let c = 0; c < 6; c++) hp[f * 6 + c] = raw.handPos[k * 6 + c] + (raw.handPos[Math.min(k + 1, n - 1) * 6 + c] - raw.handPos[k * 6 + c]) * u;
      }
      out.handPos = hp;
    }
    return out;
  }
  const n = raw.times.length;
  if (n < 2) throw new Error('too-short');
  const world = holdLowVisibility(raw);
  const s = median(raw.scale);
  const rootRaw = new Float32Array(n * 3);
  const hx0 = raw.hip[0], hy0 = raw.hip[1];
  for (let i = 0; i < n; i++) {
    rootRaw[i * 3] = (raw.hip[i * 2] - hx0) * raw.aspect * s;
    rootRaw[i * 3 + 1] = (raw.hip[i * 2 + 1] - hy0) * s;
    rootRaw[i * 3 + 2] = 0;
  }
  const L = resample(raw.times, world, 99, fps);
  const R = resample(raw.times, rootRaw, 3, fps);
  const take = {
    kind: raw.kind || 'body',
    fps,
    frameCount: L.count,
    landmarks: smoothChannels(L.out, 99, L.count, fps, smoothing),
    root: smoothChannels(R.out, 3, R.count, fps, Math.min(1, smoothing + 0.2)),
  };
  if (raw.kind === 'upper') take.root.fill(0);
  if (raw.hands) take.hands = processHands(raw.times, raw.hands, fps, smoothing * 0.7, swapHands).hands;
  return take;
}

// Per-frame helper used while recording: hip centre (image) and meters-per-image-height scale.
export function frameExtras(img, world, aspect) {
  // img / world: arrays of 33 {x,y,z}
  const hx = (img[23].x + img[24].x) / 2, hy = (img[23].y + img[24].y) / 2;
  const sx = (img[11].x + img[12].x) / 2, sy = (img[11].y + img[12].y) / 2;
  const imgLen = Math.hypot((sx - hx) * aspect, sy - hy);
  const wh = [(world[23].x + world[24].x) / 2, (world[23].y + world[24].y) / 2, (world[23].z + world[24].z) / 2];
  const ws = [(world[11].x + world[12].x) / 2, (world[11].y + world[12].y) / 2, (world[11].z + world[12].z) / 2];
  const worldLen = Math.hypot(ws[0] - wh[0], ws[1] - wh[1], ws[2] - wh[2]);
  return { hx, hy, scale: imgLen > 1e-4 ? worldLen / imgLen : NaN };
}
