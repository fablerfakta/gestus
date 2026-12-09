import { drawPlanarHead } from './face3d.js';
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
  const L = r.faceLandmarks?.[0];
  const pts = L?.map((p) => ({ x: p.x, y: p.y })) || null;
  const raw3 = L ? L.map((p) => [p.x, p.y, p.z]) : null;
  return { vals, head, pts, raw3 };
}

// Points around the eyebrows and the mouth that the planar head follows directly (MediaPipe face mesh indices).
// Left / Right = the person's own left and right.
export const FACE_MARKS = [
  ['browInLeft', 336], ['browMidLeft', 334], ['browOutLeft', 300], ['browInRight', 107], ['browMidRight', 105], ['browOutRight', 70],
  ['lipTop', 0], ['lipUpMid', 13], ['lipLoMid', 14], ['lipLoBot', 17],
  ['lipPeakLeft', 267], ['lipPeakRight', 37], ['lipUpOutLeft', 270], ['lipUpOutRight', 40],
  ['cornerLeft', 291], ['cornerRight', 61], ['lipUpEdgeLeft', 311], ['lipUpEdgeRight', 81],
  ['lipLoEdgeLeft', 402], ['lipLoEdgeRight', 178], ['lipLoOutLeft', 321], ['lipLoOutRight', 91], ['lipLoBLeft', 314], ['lipLoBRight', 84],
];
const NM = FACE_MARKS.length;
const MARK_MIRROR = FACE_MARKS.map(([n]) => {
  const m = n.endsWith('Left') ? n.slice(0, -4) + 'Right' : n.endsWith('Right') ? n.slice(0, -5) + 'Left' : n;
  return FACE_MARKS.findIndex(([k]) => k === m);
});
// the marks in the face's own frame: x = towards the person's left, y = up, z = out of the face;
// one unit = the distance between the outer eye corners
function faceLocal(P, aspect) {
  const at = (i) => [P[i][0] * aspect, P[i][1], P[i][2] * aspect];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const o = at(168), xr = sub(at(263), at(33)), iod = Math.hypot(...xr) || 1;
  const ex = xr.map((c) => c / iod);
  const u = sub(at(10), at(152)), uu = sub(u, ex.map((c) => c * dot(u, ex))), ul = Math.hypot(...uu) || 1;
  const ey = uu.map((c) => c / ul);
  const ez = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
  const out = new Array(NM * 3);
  FACE_MARKS.forEach(([, i], k) => { const d = sub(at(i), o); out[k * 3] = dot(d, ex) / iod; out[k * 3 + 1] = dot(d, ey) / iod; out[k * 3 + 2] = dot(d, ez) / iod; });
  return out;
}
function norm3(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

export function newFaceRaw(aspect = 16 / 9) { return { kind: 'face', times: [], vals: [], head: [], marks: [], aspect }; }
export function pushFaceSample(raw, time, res) {
  raw.times.push(time);
  if (raw.marks && res.raw3 && res.raw3.length > 400) raw.marks.push(...faceLocal(res.raw3, raw.aspect || 16 / 9));
  else if (raw.marks) raw.marks = null; // only when every sample has them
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
  const out = { kind: 'face', times: raw.times.slice(), vals: Float32Array.from(raw.vals), head: Float32Array.from(raw.head) };
  if (raw.marks && raw.marks.length === raw.times.length * NM * 3) out.marks = Float32Array.from(raw.marks);
  return out;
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
  let marks = null;
  if (raw.marks && raw.marks.length === raw.times.length * NM * 3) {
    const M = resample(raw.times, raw.marks, NM * 3, fps);
    marks = smoothChannels(M.out, NM * 3, M.count, fps, Math.min(1, smoothing + 0.1));
    // movement relative to the face at rest (the middle value of each point over the take)
    for (let c = 0; c < NM * 3; c++) {
      const col = []; for (let f = 0; f < M.count; f++) col.push(marks[f * NM * 3 + c]);
      col.sort((a, b) => a - b); const med = col[col.length >> 1];
      for (let f = 0; f < M.count; f++) marks[f * NM * 3 + c] -= med;
    }
    if (swapLR) {
      const sw = new Float32Array(marks.length);
      for (let f = 0; f < M.count; f++) for (let k = 0; k < NM; k++) {
        const j = MARK_MIRROR[k];
        sw[(f * NM + k) * 3] = -marks[(f * NM + j) * 3]; sw[(f * NM + k) * 3 + 1] = marks[(f * NM + j) * 3 + 1]; sw[(f * NM + k) * 3 + 2] = marks[(f * NM + j) * 3 + 2];
      }
      marks = sw;
    }
  }
  return { kind: 'face', fps, frameCount: V.count, names: FACE_NAMES, values: vals, head, marks };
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

// one frame of a face take as the planar head wants it (blendshape lookup, marks, where the eyes look)
export function faceFrame(take, f) {
  f = Math.max(0, Math.min(f | 0, take.frameCount - 1));
  const V = (name) => take.values[f * NF + FACE_INDEX[name]];
  const look = (side) => {
    const sx = side === 'Left' ? 1 : -1;
    return [(V('eyeLookOut' + side) - V('eyeLookIn' + side)) * sx, V('eyeLookDown' + side) - V('eyeLookUp' + side)];
  };
  const marks = take.marks ? Object.fromEntries(FACE_MARKS.map(([n], k) => [n, Array.from(take.marks.subarray((f * NM + k) * 3, (f * NM + k) * 3 + 3))])) : null;
  return { V, look, marks };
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
    // the picture can change height without a window resize (a page opens under it): keep the drawing in proportion
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(this.c);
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
    const [yaw, pitch, roll] = headAngles(Array.from(take.head.subarray(f * 4, f * 4 + 4)));
    const look = (side) => {
      const sx = side === 'Left' ? 1 : -1;
      return [(V('eyeLookOut' + side) - V('eyeLookIn' + side)) * sx, V('eyeLookDown' + side) - V('eyeLookUp' + side)];
    };
    const marks = take.marks ? Object.fromEntries(FACE_MARKS.map(([n], k) => [n, Array.from(take.marks.subarray((f * NM + k) * 3, (f * NM + k) * 3 + 3))])) : null;
    drawPlanarHead(ctx, c.width, c.height, V, yaw, pitch, roll, look, marks);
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
