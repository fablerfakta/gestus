// Gestus – face mode: ARKit-style blendshapes from MediaPipe Face Landmarker.
import { smoothChannels } from './process.js';
import { q } from './solver.js';

// The 51 expression channels MediaPipe outputs (ARKit names, without "_neutral").
export const FACE_NAMES = [
  'browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight',
  'cheekPuff', 'cheekSquintLeft', 'cheekSquintRight',
  'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight',
  'eyeLookOutLeft', 'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight', 'eyeSquintLeft', 'eyeSquintRight',
  'eyeWideLeft', 'eyeWideRight',
  'jawForward', 'jawLeft', 'jawOpen', 'jawRight',
  'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel',
  'mouthLeft', 'mouthLowerDownLeft', 'mouthLowerDownRight', 'mouthPressLeft', 'mouthPressRight', 'mouthPucker',
  'mouthRight', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper',
  'mouthSmileLeft', 'mouthSmileRight', 'mouthStretchLeft', 'mouthStretchRight',
  'mouthUpperUpLeft', 'mouthUpperUpRight', 'noseSneerLeft', 'noseSneerRight',
];
export const FACE_INDEX = Object.fromEntries(FACE_NAMES.map((n, i) => [n, i]));
const NF = FACE_NAMES.length;

// index of the mirrored channel (Left <-> Right, jawLeft <-> jawRight, mouthLeft <-> mouthRight)
const MIRROR = FACE_NAMES.map((n) => {
  const m = n.endsWith('Left') ? n.slice(0, -4) + 'Right' : n.endsWith('Right') ? n.slice(0, -5) + 'Left' : n;
  return FACE_INDEX[m] ?? FACE_INDEX[n];
});

// From a MediaPipe result: Float32Array(NF) of scores in FACE_NAMES order + head quaternion.
export function readFaceResult(r) {
  const cats = r.faceBlendshapes?.[0]?.categories;
  if (!cats) return null;
  const vals = new Float32Array(NF);
  for (const c of cats) { const i = FACE_INDEX[c.categoryName]; if (i !== undefined) vals[i] = c.score; }
  let head = [0, 0, 0, 1];
  const m = r.facialTransformationMatrixes?.[0]?.data;
  if (m && m.length >= 16) {
    // column-major 4x4; columns 0..2 are the rotated axes
    head = q.fromMatrix(norm3([m[0], m[1], m[2]]), norm3([m[4], m[5], m[6]]), norm3([m[8], m[9], m[10]]));
  }
  const pts = r.faceLandmarks?.[0]?.map((p) => ({ x: p.x, y: p.y })) || null;
  return { vals, head, pts };
}
function norm3(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

export function newFaceRaw() { return { kind: 'face', times: [], vals: [], head: [] }; }
export function pushFaceSample(raw, time, res) {
  raw.times.push(time);
  for (let i = 0; i < NF; i++) raw.vals.push(res.vals[i]);
  // keep quaternion signs continuous
  let h = res.head;
  const n = raw.head.length;
  if (n >= 4) {
    const d = h[0] * raw.head[n - 4] + h[1] * raw.head[n - 3] + h[2] * raw.head[n - 2] + h[3] * raw.head[n - 1];
    if (d < 0) h = h.map((c) => -c);
  }
  raw.head.push(...h);
}
export function packFaceRaw(raw) {
  return { kind: 'face', times: raw.times.slice(), vals: Float32Array.from(raw.vals), head: Float32Array.from(raw.head) };
}

function resample(times, data, width, fps) {
  const n = times.length, t0 = times[0], step = 1000 / fps;
  const count = Math.max(1, Math.floor((times[n - 1] - t0) / step) + 1);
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

export function processFace(raw, { fps = 30, smoothing = 0.3, swapLR = false } = {}) {
  if (raw.times.length < 2) throw new Error('too-short');
  const V = resample(raw.times, raw.vals, NF, fps);
  const H = resample(raw.times, raw.head, 4, fps);
  let vals = smoothChannels(V.out, NF, V.count, fps, smoothing);
  const head = smoothChannels(H.out, 4, H.count, fps, Math.min(1, smoothing + 0.2));
  for (let f = 0; f < H.count; f++) {
    const o = f * 4, l = Math.hypot(head[o], head[o + 1], head[o + 2], head[o + 3]) || 1;
    for (let c = 0; c < 4; c++) head[o + c] /= l;
  }
  for (let i = 0; i < vals.length; i++) vals[i] = Math.min(1, Math.max(0, vals[i]));
  if (swapLR) {
    const sw = new Float32Array(vals.length);
    for (let f = 0; f < V.count; f++) for (let i = 0; i < NF; i++) sw[f * NF + i] = vals[f * NF + MIRROR[i]];
    vals = sw;
  }
  return { kind: 'face', fps, frameCount: V.count, names: FACE_NAMES, values: vals, head };
}

// head quaternion -> yaw / pitch / roll in degrees (for preview and export)
export function headAngles(h) {
  const z = q.rotate(h, [0, 0, 1]), y = q.rotate(h, [0, 1, 0]);
  const yaw = Math.atan2(z[0], z[2]);
  const pitch = Math.asin(Math.max(-1, Math.min(1, -z[1])));
  const roll = Math.atan2(-y[0], y[1]);
  const d = 180 / Math.PI;
  return [yaw * d, pitch * d, roll * d];
}

export function toFaceJSON(take, meta = {}) {
  const r4 = (n) => Math.round(n * 10000) / 10000;
  const head = [];
  for (let f = 0; f < take.frameCount; f++) {
    const a = headAngles(Array.from(take.head.subarray(f * 4, f * 4 + 4)));
    head.push(r4(a[0]), r4(a[1]), r4(a[2]));
  }
  return JSON.stringify({
    format: 'gestus-face',
    version: 1,
    name: meta.name || 'face',
    fps: take.fps,
    frameCount: take.frameCount,
    names: take.names,
    values: Array.from(take.values, r4),       // frameCount * names.length, 0..1
    headYawPitchRoll: head,                     // degrees per frame
  });
}

export function toFaceCSV(take) {
  const lines = [['time', ...take.names, 'headYaw', 'headPitch', 'headRoll'].join(',')];
  for (let f = 0; f < take.frameCount; f++) {
    const row = [(f / take.fps).toFixed(4)];
    for (let i = 0; i < NF; i++) row.push(take.values[f * NF + i].toFixed(4));
    row.push(...headAngles(Array.from(take.head.subarray(f * 4, f * 4 + 4))).map((x) => x.toFixed(2)));
    lines.push(row.join(','));
  }
  return lines.join('\n') + '\n';
}

// ---------- synthetic example ----------
export function makeFaceSampleRaw(seconds = 5, fps = 30) {
  const raw = newFaceRaw();
  const n = Math.round(seconds * fps);
  const bump = (t, a, b, c, d) => Math.min(1, Math.max(0, Math.min((t - a) / (b - a), (d - t) / (d - c))));
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    const v = new Float32Array(NF);
    const blink = Math.max(bump(t, 0.9, 1.0, 1.05, 1.15), bump(t, 3.4, 3.5, 3.55, 3.65));
    v[FACE_INDEX.eyeBlinkLeft] = v[FACE_INDEX.eyeBlinkRight] = blink;
    const smile = bump(t, 1.4, 1.9, 2.6, 3.0);
    v[FACE_INDEX.mouthSmileLeft] = v[FACE_INDEX.mouthSmileRight] = smile * 0.9;
    v[FACE_INDEX.cheekSquintLeft] = v[FACE_INDEX.cheekSquintRight] = smile * 0.5;
    const surprise = bump(t, 3.8, 4.1, 4.5, 4.8);
    v[FACE_INDEX.jawOpen] = surprise * 0.7;
    v[FACE_INDEX.browInnerUp] = surprise;
    v[FACE_INDEX.browOuterUpLeft] = v[FACE_INDEX.browOuterUpRight] = surprise * 0.8;
    v[FACE_INDEX.eyeWideLeft] = v[FACE_INDEX.eyeWideRight] = surprise * 0.7;
    const talk = bump(t, 0.1, 0.3, 0.7, 0.85) * (0.5 + 0.5 * Math.sin(t * 22));
    v[FACE_INDEX.jawOpen] = Math.max(v[FACE_INDEX.jawOpen], talk * 0.35);
    const look = Math.sin(t * 1.7);
    v[FACE_INDEX.eyeLookOutLeft] = v[FACE_INDEX.eyeLookInRight] = Math.max(0, look) * 0.6;
    v[FACE_INDEX.eyeLookInLeft] = v[FACE_INDEX.eyeLookOutRight] = Math.max(0, -look) * 0.6;
    const head = q.mul(q.axisAngle([0, 1, 0], 0.25 * Math.sin(t * 1.1)), q.axisAngle([0, 0, 1], 0.08 * Math.sin(t * 0.7)));
    pushFaceSample(raw, t * 1000, { vals: v, head });
  }
  return packFaceRaw(raw);
}

// ---------- preview ----------
export class FaceViewer {
  constructor(canvas) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.take = null; this.frame = 0;
    window.addEventListener('resize', () => this.resize());
  }
  setTake(take) { this.take = take; this.frame = 0; this.resize(); }
  resize() {
    const r = this.c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.c.width = Math.max(1, Math.round(r.width * dpr)); this.c.height = Math.max(1, Math.round(r.height * dpr));
    this.dpr = dpr; this.draw();
  }
  draw() {
    const { ctx, c, take } = this;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!take) return;
    const f = Math.max(0, Math.min(this.frame | 0, take.frameCount - 1));
    const V = (name) => take.values[f * NF + FACE_INDEX[name]];
    const [yaw, , roll] = headAngles(Array.from(take.head.subarray(f * 4, f * 4 + 4)));
    const W = c.width, H = c.height, s = Math.min(W, H * 0.62) / 2.2;
    const cx = W / 2 + Math.sin(yaw * Math.PI / 180) * s * 0.35, cy = H * 0.36;

    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(roll * Math.PI / 180);
    const ink = '#1b1712';
    // head
    ctx.fillStyle = '#efe8dc';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.8, s, 0, 0, Math.PI * 2); ctx.fill();
    const lw = Math.max(2, s * 0.035);
    ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.strokeStyle = ink; ctx.fillStyle = ink;
    const turn = Math.sin(yaw * Math.PI / 180) * s * 0.18;
    // eyes: character's left eye is on the viewer's right
    for (const side of ['Left', 'Right']) {
      const sx = side === 'Left' ? 1 : -1;
      const ex = sx * s * 0.32 + turn, ey = -s * 0.12;
      const open = Math.max(0.05, 1 - V('eyeBlink' + side) * 1.05 + V('eyeWide' + side) * 0.4 - V('eyeSquint' + side) * 0.3);
      const rx = s * 0.15, ry = s * 0.1 * open;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(ex, ey, rx, Math.max(1, ry), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (open > 0.2) {
        const lx = (V('eyeLookOut' + side) - V('eyeLookIn' + side)) * sx * rx * 0.55;
        const ly = (V('eyeLookDown' + side) - V('eyeLookUp' + side)) * ry * 0.6;
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(ex + lx, ey + ly, Math.min(ry, s * 0.055), 0, Math.PI * 2); ctx.fill();
      }
      // brow
      const up = V('browInnerUp') * 0.6 + V('browOuterUp' + side) * 0.6 - V('browDown' + side) * 0.7;
      const by = ey - s * 0.2 - up * s * 0.12;
      ctx.beginPath();
      ctx.moveTo(ex - sx * rx * 1.1, by + V('browDown' + side) * s * 0.06 - V('browInnerUp') * s * 0.06);
      ctx.lineTo(ex + sx * rx * 1.1, by - V('browOuterUp' + side) * s * 0.05);
      ctx.stroke();
    }
    // nose
    ctx.beginPath(); ctx.moveTo(turn * 1.3, -s * 0.02); ctx.lineTo(turn * 1.3 - s * 0.05, s * 0.18); ctx.lineTo(turn * 1.3 + s * 0.03, s * 0.2); ctx.stroke();
    // mouth
    const jaw = V('jawOpen'), smileL = V('mouthSmileLeft'), smileR = V('mouthSmileRight');
    const frownL = V('mouthFrownLeft'), frownR = V('mouthFrownRight');
    const pucker = Math.max(V('mouthPucker'), V('mouthFunnel'));
    const halfW = s * (0.26 + (smileL + smileR) * 0.06 + (V('mouthStretchLeft') + V('mouthStretchRight')) * 0.05 - pucker * 0.14);
    const mx = turn + (V('mouthLeft') - V('mouthRight')) * s * 0.08, my = s * 0.45;
    const lyL = my - (smileL - frownL) * s * 0.12, lyR = my - (smileR - frownR) * s * 0.12;
    const open = jaw * s * 0.35;
    ctx.fillStyle = '#6b2a22';
    ctx.beginPath();
    ctx.moveTo(mx + halfW, lyL);
    ctx.quadraticCurveTo(mx, my - s * 0.02 - (smileL + smileR) * s * 0.02, mx - halfW, lyR);
    ctx.quadraticCurveTo(mx, my + open + (smileL + smileR) * s * 0.06, mx + halfW, lyL);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // cheeks
    ctx.fillStyle = 'rgba(229,88,79,0.25)';
    for (const [side, sx] of [['Left', 1], ['Right', -1]]) {
      const a = V('cheekSquint' + side) + V('cheekPuff') * 0.8;
      if (a > 0.05) { ctx.beginPath(); ctx.arc(sx * s * 0.5 + turn, s * 0.25, s * 0.13 * (0.6 + a), 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();

    // strongest channels as bars
    const top = FACE_NAMES.map((n, i) => [n, take.values[f * NF + i]]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const bx = W * 0.1, bw = W * 0.8, rowH = Math.max(16, H * 0.042);
    let y = H * 0.72;
    ctx.font = `${Math.round(rowH * 0.62)}px system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    for (const [n, val] of top) {
      ctx.fillStyle = 'rgba(239,232,220,0.12)'; ctx.fillRect(bx, y, bw, rowH * 0.7);
      ctx.fillStyle = '#f2b84b'; ctx.fillRect(bx, y, bw * val, rowH * 0.7);
      ctx.fillStyle = '#efe8dc'; ctx.fillText(n, bx + 6 * this.dpr, y + rowH * 0.36);
      y += rowH;
    }
  }
}

// small dots for the live camera overlay
export function drawFaceOverlay(ctx, pts, w, h) {
  ctx.clearRect(0, 0, w, h);
  if (!pts) return;
  ctx.fillStyle = 'rgba(242,184,75,0.8)';
  const r = Math.max(1.2, w / 500);
  for (let i = 0; i < pts.length; i += 2) { ctx.fillRect(pts[i].x * w - r / 2, pts[i].y * h - r / 2, r, r); }
}
