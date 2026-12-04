// Gestus – hands: MediaPipe Hand Landmarker (21 points per hand).
// Stored per frame as 126 numbers: left hand 21*3, then right hand 21*3,
// in MediaPipe world coords (meters, x = image right, y = down, z = away from camera), origin at the hand.
import { smoothChannels } from './process.js';
import { q, v } from './solver.js';

export const HAND_LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];
const W = 63;

// Pick left/right hand from a HandLandmarker result.
// poseImg (optional) = pose image landmarks: hands are then matched to the nearest pose wrist (most reliable).
// Otherwise MediaPipe's handedness label is used; it assumes a mirrored selfie image, and our frames are not mirrored, so it is flipped.
export function readHands(r, poseImg) {
  const out = { L: null, R: null, imgL: null, imgR: null };
  const n = r.worldLandmarks?.length || 0;
  const cands = [];
  for (let i = 0; i < n; i++) {
    const w = r.worldLandmarks[i], img = r.landmarks[i];
    const label = r.handedness?.[i]?.[0]?.categoryName || r.handednesses?.[i]?.[0]?.categoryName;
    const flat = new Float32Array(W);
    w.forEach((p, j) => { flat[j * 3] = p.x; flat[j * 3 + 1] = p.y; flat[j * 3 + 2] = p.z; });
    cands.push({ flat, img: img.map((p) => ({ x: p.x, y: p.y })), side: label === 'Left' ? 'R' : 'L' });
  }
  if (poseImg && cands.length) {
    const lw = poseImg[15], rw = poseImg[16];
    const d = (c, p) => Math.hypot(c.img[0].x - p.x, c.img[0].y - p.y);
    if (cands.length === 1) cands[0].side = d(cands[0], lw) < d(cands[0], rw) ? 'L' : 'R';
    else {
      const a = d(cands[0], lw) + d(cands[1], rw), b = d(cands[0], rw) + d(cands[1], lw);
      cands[0].side = a <= b ? 'L' : 'R'; cands[1].side = a <= b ? 'R' : 'L';
    }
  }
  for (const c of cands) {
    if (c.side === 'L' && !out.L) { out.L = c.flat; out.imgL = c.img; }
    else if (c.side === 'R' && !out.R) { out.R = c.flat; out.imgR = c.img; }
  }
  return out;
}

export function newHandsRaw() { return { hands: [], handsPresent: [] }; }
export function pushHands(raw, h) {
  for (const side of ['L', 'R']) {
    const f = h?.[side];
    for (let i = 0; i < W; i++) raw.hands.push(f ? f[i] : NaN);
    raw.handsPresent.push(f ? 1 : 0);
  }
}

// A relaxed open hand (MediaPipe coords), used when a hand is never seen.
export function restHand(side, curl = 0) { return makeHand(side, [curl, curl, curl, curl, curl]); }

// Build a hand in MediaPipe world coords. curls: thumb, index, middle, ring, pinky (0 = straight, 1 = fist).
// The hand points along +X internally for the left hand (T-pose), palm down, index towards +Z.
export function makeHand(side, curls, spread = 0) {
  const P = new Array(21);
  P[0] = [0, 0, 0];
  const fingers = [
    { base: 5, mcp: [0.09, 0, 0.032], len: [0.045, 0.027, 0.022], fan: 0.12 },
    { base: 9, mcp: [0.092, 0, 0.01], len: [0.05, 0.031, 0.024], fan: 0.03 },
    { base: 13, mcp: [0.087, 0, -0.012], len: [0.046, 0.029, 0.023], fan: -0.07 },
    { base: 17, mcp: [0.08, 0, -0.032], len: [0.036, 0.022, 0.02], fan: -0.16 },
  ];
  fingers.forEach((fg, k) => {
    const c = curls[k + 1] * 1.45; // radians per joint at full curl
    P[fg.base] = fg.mcp;
    let pos = fg.mcp, ang = 0;
    const yaw = fg.fan * (1 + spread * 1.5);
    for (let j = 0; j < 3; j++) {
      ang += c * (j === 0 ? 0.9 : 1.1);
      const dir = [Math.cos(ang) * Math.cos(yaw), -Math.sin(ang), Math.cos(ang) * Math.sin(yaw)];
      pos = v.add(pos, v.scale(dir, fg.len[j]));
      P[fg.base + j + 1] = pos;
    }
  });
  // thumb
  const tc = curls[0];
  P[1] = [0.025, -0.012, 0.03];
  let pos = P[1];
  const tdirs = [[0.55, -0.25, 0.8], [0.75, -0.3, 0.6], [0.85, -0.35, 0.4]];
  const tl = [0.04, 0.032, 0.028];
  for (let j = 0; j < 3; j++) {
    const d0 = v.norm(tdirs[j]);
    const d1 = v.norm(v.lerp(d0, [0.3, -0.9, -0.3], tc * (0.4 + j * 0.2)));
    pos = v.add(pos, v.scale(d1, tl[j]));
    P[2 + j] = pos;
  }
  // centre the hand roughly like MediaPipe (origin near the palm centre), mirror for right hand, convert to MP coords
  const centre = v.scale(v.add(P[0], P[9]), 0.5);
  const flat = new Float32Array(W);
  for (let i = 0; i < 21; i++) {
    let p = v.sub(P[i], centre);
    if (side === 'R') p = [-p[0], p[1], p[2]];
    flat[i * 3] = p[0]; flat[i * 3 + 1] = -p[1]; flat[i * 3 + 2] = -p[2];
  }
  return flat;
}

// Fill gaps (hold last seen / first seen / rest pose), resample and smooth.
export function processHands(times, hands, fps, smoothing, swapLR = false) {
  const n = times.length;
  const data = Float32Array.from(hands);
  for (let s = 0; s < 2; s++) {
    const off = s * W;
    let first = -1;
    for (let i = 0; i < n; i++) if (!Number.isNaN(data[i * 126 + off])) { first = i; break; }
    const fill = first < 0 ? restHand(s === 0 ? 'L' : 'R', 0.15) : data.slice(first * 126 + off, first * 126 + off + W);
    let last = fill;
    for (let i = 0; i < n; i++) {
      const o = i * 126 + off;
      if (Number.isNaN(data[o])) data.set(last, o); else last = data.slice(o, o + W);
    }
  }
  const t0 = times[0], step = 1000 / fps;
  const count = Math.max(1, Math.floor((times[n - 1] - t0) / step) + 1);
  const out = new Float32Array(count * 126);
  let k = 0;
  for (let f = 0; f < count; f++) {
    const t = t0 + f * step;
    while (k < n - 2 && times[k + 1] < t) k++;
    const ta = times[k], tb = times[Math.min(k + 1, n - 1)];
    const u = tb > ta ? Math.min(1, Math.max(0, (t - ta) / (tb - ta))) : 0;
    const a = k * 126, b = Math.min(k + 1, n - 1) * 126;
    for (let c = 0; c < 126; c++) out[f * 126 + c] = data[a + c] + (data[b + c] - data[a + c]) * u;
  }
  let res = smoothChannels(out, 126, count, fps, smoothing);
  if (swapLR) {
    const sw = new Float32Array(res.length);
    for (let f = 0; f < count; f++) { sw.set(res.subarray(f * 126 + W, f * 126 + 126), f * 126); sw.set(res.subarray(f * 126, f * 126 + W), f * 126 + W); }
    res = sw;
  }
  return { count, hands: res };
}

// Internal (Y up, facing +Z) points of one hand in one frame
export function handPoints(hands, f, side) {
  const o = f * 126 + (side === 'L' ? 0 : W), P = new Array(21);
  for (let i = 0; i < 21; i++) P[i] = [hands[o + i * 3], -hands[o + i * 3 + 1], -hands[o + i * 3 + 2]];
  return P;
}

export function drawHandsOverlay(ctx, res, w, h) {
  if (!res) return;
  ctx.lineWidth = Math.max(1.5, w / 400); ctx.lineCap = 'round';
  for (const [img, col] of [[res.imgL, '#f2b84b'], [res.imgR, '#5fc3d6']]) {
    if (!img) continue;
    ctx.strokeStyle = col;
    ctx.beginPath();
    for (const [a, b] of HAND_LINKS) { ctx.moveTo(img[a].x * w, img[a].y * h); ctx.lineTo(img[b].x * w, img[b].y * h); }
    ctx.stroke();
  }
}

// ---------- synthetic example ----------
export function makeHandsSampleRaw(seconds = 5, fps = 30) {
  const n = Math.round(seconds * fps);
  const times = [], raw = newHandsRaw();
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    times.push(t * 1000);
    const wave = (a) => 0.5 - 0.5 * Math.cos(Math.min(1, Math.max(0, a)) * Math.PI * 2);
    // left: counts 1..5 (fingers open one by one), right: opens and closes to a fist
    const k = Math.min(4, Math.floor(t));
    const left = [k >= 4 ? 0 : 0.9, k >= 0 ? 0 : 1, k >= 1 ? 0 : 1, k >= 2 ? 0 : 1, k >= 3 ? 0 : 1];
    const g = wave(t / 2.5);
    const right = [g * 0.8, g, g, g, g];
    // tilt hands a little so the preview shows them in 3D
    const L = rotateHand(makeHand('L', left, 0.3), q.axisAngle([0, 0, 1], 1.3));
    const R = rotateHand(makeHand('R', right, 0.2 * (1 - g)), q.axisAngle([0, 0, 1], -1.3 + 0.2 * Math.sin(t * 2)));
    pushHands(raw, { L, R });
  }
  return { kind: 'hands', times, hands: Float32Array.from(raw.hands), handsPresent: Float32Array.from(raw.handsPresent) };
}

// rotate a flat MP-coords hand by an internal-coords quaternion
export function rotateHand(flat, rot) {
  const out = new Float32Array(W);
  for (let i = 0; i < 21; i++) {
    const p = q.rotate(rot, [flat[i * 3], -flat[i * 3 + 1], -flat[i * 3 + 2]]);
    out[i * 3] = p[0]; out[i * 3 + 1] = -p[1]; out[i * 3 + 2] = -p[2];
  }
  return out;
}
