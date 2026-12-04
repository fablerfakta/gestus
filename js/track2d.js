// Gestus – follow user-placed markers through a video (pyramidal Lucas–Kanade optical flow).
// Pure image maths on grayscale frames; frame grabbing uses a <video> + canvas.

export const MARKERS = [
  'head', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lHand', 'rHand',
  'lHip', 'rHip', 'lKnee', 'rKnee', 'lFoot', 'rFoot',
];
export const MARKER_LINKS = [
  ['head', 'lShoulder'], ['head', 'rShoulder'], ['lShoulder', 'rShoulder'],
  ['lShoulder', 'lElbow'], ['lElbow', 'lHand'], ['rShoulder', 'rElbow'], ['rElbow', 'rHand'],
  ['lShoulder', 'lHip'], ['rShoulder', 'rHip'], ['lHip', 'rHip'],
  ['lHip', 'lKnee'], ['lKnee', 'lFoot'], ['rHip', 'rKnee'], ['rKnee', 'rFoot'],
];
export const MI = Object.fromEntries(MARKERS.map((m, i) => [m, i]));
const WORK_H = 360; // tracking resolution (frame height in pixels)

// ---------- image pyramid ----------
function toGray(data, w, h) {
  const g = new Float32Array(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2];
  return { g, w, h };
}
function half(img) {
  const w = Math.max(1, img.w >> 1), h = Math.max(1, img.h >> 1), g = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = (2 * y) * img.w + 2 * x;
    g[y * w + x] = (img.g[a] + img.g[a + 1] + img.g[a + img.w] + img.g[a + img.w + 1]) / 4;
  }
  return { g, w, h };
}
export function pyramid(img, levels = 3) { const p = [img]; for (let i = 1; i < levels; i++) p.push(half(p[i - 1])); return p; }
function sample(img, x, y) {
  x = Math.min(img.w - 1.001, Math.max(0, x)); y = Math.min(img.h - 1.001, Math.max(0, y));
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * img.w + x0;
  return (img.g[i] * (1 - fx) + img.g[i + 1] * fx) * (1 - fy) + (img.g[i + img.w] * (1 - fx) + img.g[i + img.w + 1] * fx) * fy;
}

// Track one point from pyramid A to pyramid B. (x, y) in level-0 pixels. Returns [x, y, err].
export function lkTrack(A, B, x, y, R = 7, iters = 12) {
  const L = A.length;
  let gx = 0, gy = 0; // flow guess at the current level
  for (let l = L - 1; l >= 0; l--) {
    const a = A[l], b = B[l], s = 1 / (1 << l);
    const px = x * s, py = y * s;
    // gradients and structure tensor of the patch in A
    let Gxx = 0, Gxy = 0, Gyy = 0;
    const n = (2 * R + 1) * (2 * R + 1);
    const Ix = new Float32Array(n), Iy = new Float32Array(n), Ia = new Float32Array(n);
    let k = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++, k++) {
      const cx = px + dx, cy = py + dy;
      Ix[k] = (sample(a, cx + 1, cy) - sample(a, cx - 1, cy)) / 2;
      Iy[k] = (sample(a, cx, cy + 1) - sample(a, cx, cy - 1)) / 2;
      Ia[k] = sample(a, cx, cy);
      Gxx += Ix[k] * Ix[k]; Gxy += Ix[k] * Iy[k]; Gyy += Iy[k] * Iy[k];
    }
    const det = Gxx * Gyy - Gxy * Gxy;
    if (det < 1e-3) { gx *= 2; gy *= 2; continue; }
    let vx = 0, vy = 0;
    for (let it = 0; it < iters; it++) {
      let bx = 0, by = 0; k = 0;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++, k++) {
        const diff = Ia[k] - sample(b, px + dx + gx + vx, py + dy + gy + vy);
        bx += diff * Ix[k]; by += diff * Iy[k];
      }
      const ex = (Gyy * bx - Gxy * by) / det, ey = (Gxx * by - Gxy * bx) / det;
      vx += ex; vy += ey;
      if (ex * ex + ey * ey < 0.0009) break;
    }
    gx += vx; gy += vy;
    if (l > 0) { gx *= 2; gy *= 2; }
  }
  // residual error (mean absolute difference) at level 0
  let err = 0;
  const a = A[0], b = B[0];
  for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) err += Math.abs(sample(a, x + dx, y + dy) - sample(b, x + gx + dx, y + gy + dy));
  return [x + gx, y + gy, err / (((R + 1) * (R + 1)) || 1)];
}

// ---------- grabbing frames from a video ----------
export class FrameGrabber {
  constructor(video) {
    this.v = video;
    this.c = document.createElement('canvas');
    this.ctx = this.c.getContext('2d', { willReadFrequently: true });
  }
  async grab(time) {
    const v = this.v;
    await new Promise((res) => {
      if (Math.abs(v.currentTime - time) < 1e-4 && v.readyState >= 2) return res();
      const done = () => { v.removeEventListener('seeked', done); res(); };
      v.addEventListener('seeked', done);
      v.currentTime = time;
    });
    const h = WORK_H, w = Math.round(WORK_H * v.videoWidth / v.videoHeight);
    if (this.c.width !== w) { this.c.width = w; this.c.height = h; }
    this.ctx.drawImage(v, 0, 0, w, h);
    return pyramid(toGray(this.ctx.getImageData(0, 0, w, h).data, w, h), 3);
  }
}

// ---------- marker data ----------
// markers = { fps, count, pts: Float32Array(count * M * 2) normalised 0..1 (NaN = not set), keys: { "frame:marker": [x, y] } }
export function newMarkers(duration, fps = 30) {
  const count = Math.max(2, Math.round(duration * fps));
  return { fps, count, pts: new Float32Array(count * MARKERS.length * 2).fill(NaN), keys: {} };
}
export const getPt = (mk, f, m) => [mk.pts[(f * MARKERS.length + m) * 2], mk.pts[(f * MARKERS.length + m) * 2 + 1]];
export function setPt(mk, f, m, x, y) { mk.pts[(f * MARKERS.length + m) * 2] = x; mk.pts[(f * MARKERS.length + m) * 2 + 1] = y; }
export function setKey(mk, f, m, x, y) { mk.keys[`${f}:${m}`] = [x, y]; setPt(mk, f, m, x, y); }

// Track all markers forward from frame `from` to the end. onProgress(f) can return false to stop.
export async function trackForward(video, mk, from, onProgress) {
  const g = new FrameGrabber(video);
  const M = MARKERS.length;
  let prev = await g.grab(from / mk.fps);
  const W = prev[0].w, H = prev[0].h;
  for (let f = from + 1; f < mk.count; f++) {
    const cur = await g.grab(f / mk.fps);
    for (let m = 0; m < M; m++) {
      const key = mk.keys[`${f}:${m}`];
      if (key) { setPt(mk, f, m, key[0], key[1]); continue; }
      const [x0, y0] = getPt(mk, f - 1, m);
      if (!Number.isFinite(x0)) continue;
      const [x, y] = lkTrack(prev, cur, x0 * W, y0 * H);
      setPt(mk, f, m, Math.min(1, Math.max(0, x / W)), Math.min(1, Math.max(0, y / H)));
    }
    prev = cur;
    if (onProgress && onProgress(f) === false) return false;
  }
  return true;
}

// Track backwards from frame `from` to the start (keys on earlier frames are respected).
export async function trackBackward(video, mk, from, onProgress) {
  const g = new FrameGrabber(video);
  const M = MARKERS.length;
  let prev = await g.grab(from / mk.fps);
  const W = prev[0].w, H = prev[0].h;
  for (let f = from - 1; f >= 0; f--) {
    const cur = await g.grab(f / mk.fps);
    for (let m = 0; m < M; m++) {
      const key = mk.keys[`${f}:${m}`];
      if (key) { setPt(mk, f, m, key[0], key[1]); continue; }
      const [x0, y0] = getPt(mk, f + 1, m);
      if (!Number.isFinite(x0)) continue;
      const [x, y] = lkTrack(prev, cur, x0 * W, y0 * H);
      setPt(mk, f, m, Math.min(1, Math.max(0, x / W)), Math.min(1, Math.max(0, y / H)));
    }
    prev = cur;
    if (onProgress && onProgress(f) === false) return false;
  }
  return true;
}

// Turn 2D markers into a body recording (landmarks in the image plane, for the normal pipeline).
export function markersToRaw(mk, aspect) {
  const M = MARKERS.length, n = mk.count;
  const P = (f, name) => { const [x, y] = getPt(mk, f, MI[name]); return [x * aspect, y]; }; // height units
  // scale: torso (shoulders to hips) is about 0.5 m
  const torso = [];
  for (let f = 0; f < n; f += Math.max(1, n >> 5)) {
    const s = P(f, 'lShoulder'), t = P(f, 'rShoulder'), a = P(f, 'lHip'), b = P(f, 'rHip');
    const l = Math.hypot((s[0] + t[0] - a[0] - b[0]) / 2, (s[1] + t[1] - a[1] - b[1]) / 2);
    if (Number.isFinite(l) && l > 0) torso.push(l);
  }
  torso.sort((a, b) => a - b);
  const scale = 0.5 / (torso[torso.length >> 1] || 0.25); // meters per height unit
  const raw = { kind: 'body', times: [], world: new Float32Array(n * 99), vis: new Float32Array(n * 33).fill(1), hip: new Float32Array(n * 2), scale: new Float32Array(n).fill(scale), aspect };
  void M;
  for (let f = 0; f < n; f++) {
    const get = (name) => P(f, name);
    const hipC = [(get('lHip')[0] + get('rHip')[0]) / 2, (get('lHip')[1] + get('rHip')[1]) / 2];
    // MediaPipe world coords: x = image right, y = down, z = towards/away (0 here: flat)
    const W = (p, z = 0) => [(p[0] - hipC[0]) * scale, (p[1] - hipC[1]) * scale, z];
    const pts = new Array(33);
    const head = get('head'), ls = get('lShoulder'), rs = get('rShoulder');
    const shW = Math.max(0.02, Math.hypot(ls[0] - rs[0], ls[1] - rs[1]));
    pts[0] = W(head, -0.1);
    for (let i = 1; i <= 6; i++) pts[i] = W(head, -0.08);
    pts[9] = pts[10] = W([head[0], head[1] + shW * 0.12], -0.09);
    pts[7] = W([head[0] + shW * 0.25, head[1]], 0.0);   // left ear (person's left = image right)
    pts[8] = W([head[0] - shW * 0.25, head[1]], 0.0);
    const map = { 11: 'lShoulder', 12: 'rShoulder', 13: 'lElbow', 14: 'rElbow', 15: 'lHand', 16: 'rHand', 23: 'lHip', 24: 'rHip', 25: 'lKnee', 26: 'rKnee', 27: 'lFoot', 28: 'rFoot' };
    for (const [i, name] of Object.entries(map)) pts[i] = W(get(name));
    for (const [w, e, idx, pinky, thumb] of [[15, 13, 19, 17, 21], [16, 14, 20, 18, 22]]) {
      const d = [pts[w][0] - pts[e][0], pts[w][1] - pts[e][1]];
      const l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l];
      pts[idx] = [pts[w][0] + u[0] * 0.08, pts[w][1] + u[1] * 0.08, -0.02];
      pts[pinky] = [pts[w][0] + u[0] * 0.07, pts[w][1] + u[1] * 0.07, 0.02];
      pts[thumb] = [pts[w][0] + u[0] * 0.04, pts[w][1] + u[1] * 0.04, -0.04];
    }
    for (const [ank, heel, toe] of [[27, 29, 31], [28, 30, 32]]) {
      pts[heel] = [pts[ank][0], pts[ank][1] + 0.06, 0.05];
      pts[toe] = [pts[ank][0], pts[ank][1] + 0.07, -0.15];
    }
    for (let i = 0; i < 33; i++) for (let c = 0; c < 3; c++) raw.world[f * 99 + i * 3 + c] = pts[i][c];
    raw.times.push((f / mk.fps) * 1000);
    raw.hip[f * 2] = hipC[0] / aspect; raw.hip[f * 2 + 1] = hipC[1];
  }
  return raw;
}
