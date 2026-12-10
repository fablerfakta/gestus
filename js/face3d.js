import { drawMeshHead, meshHeadReady, loadMeshHead } from './head3d.js';
// Gestus – planar head (like a sculptor's planes-of-the-head study) driven by the 51 ARKit face values.
// Flat-shaded polygons on a 2D canvas: x = the character's left (viewer's right), y = up, z = towards the viewer.

// one half of the head (x >= 0); names without a side are on the middle line
const MID = {
  top: [0, 1.12, 0.05], fhTop: [0, 0.92, 0.52], glab: [0, 0.42, 0.74], bridge: [0, 0.2, 0.78], tip: [0, -0.1, 0.98],
  nbase: [0, -0.2, 0.86], lipTop: [0, -0.29, 0.86], lipUpMid: [0, -0.385, 0.87], lipLoMid: [0, -0.395, 0.86], lipLoBot: [0, -0.5, 0.82],
  chinTop: [0, -0.6, 0.79], chinBot: [0, -0.8, 0.7], chinUnder: [0, -0.9, 0.45], neckF: [0, -1.08, 0.32],
  backTop: [0, 0.85, -0.62], back: [0, 0.15, -0.72], backLow: [0, -0.35, -0.52], neckB: [0, -1.08, -0.3],
};
const SIDE = {
  crown: [0.46, 1.06, 0.02], fhSide: [0.44, 0.86, 0.46], temple1: [0.64, 0.7, 0.12], temple2: [0.66, 0.36, 0.2],
  browIn: [0.13, 0.43, 0.72], browMid: [0.31, 0.46, 0.67], browOut: [0.5, 0.42, 0.56], crease: [0.3, 0.35, 0.62],
  eyeIn: [0.12, 0.24, 0.63], lidUp: [0.3, 0.3, 0.62], eyeOut: [0.47, 0.24, 0.53], lidLo: [0.3, 0.165, 0.61],
  noseSide: [0.09, 0.18, 0.72], wing: [0.17, -0.12, 0.78], nostril: [0.1, -0.2, 0.82],
  cheekHi: [0.48, 0.06, 0.56], cheekIn: [0.24, 0.06, 0.68], cheekLo: [0.4, -0.36, 0.56], zyg: [0.66, 0.06, 0.2],
  lipPeak: [0.09, -0.29, 0.855], lipUpOut: [0.18, -0.335, 0.8], lipLoOut: [0.19, -0.455, 0.77], corner: [0.25, -0.395, 0.74], lipUpEdge: [0.11, -0.38, 0.85], lipLoEdge: [0.11, -0.4, 0.84], lipLoB: [0.13, -0.5, 0.8],
  chinSide: [0.2, -0.78, 0.62], jawMid: [0.42, -0.64, 0.36], jawAng: [0.6, -0.38, 0.0],
  ear1: [0.67, 0.2, 0.0], ear2: [0.78, 0.18, -0.08], ear3: [0.77, -0.08, -0.1], ear4: [0.67, -0.17, -0.04],
  backSide: [0.55, 0.55, -0.5], backSideLow: [0.5, -0.05, -0.5], neckS: [0.36, -0.72, -0.2], neckSL: [0.34, -1.08, -0.05], neckSF: [0.3, -1.08, 0.22], neckFU: [0.2, -0.95, 0.3],
};
// polygons of one half: [vertex names, kind]
const FACES = [
  [['top', 'crown', 'fhSide', 'fhTop']], [['crown', 'temple1', 'fhSide']],
  [['fhTop', 'fhSide', 'browOut', 'browMid', 'browIn', 'glab']], [['fhSide', 'temple1', 'temple2', 'browOut']],
  [['browIn', 'browMid', 'crease', 'eyeIn']], [['browMid', 'browOut', 'eyeOut', 'crease']],
  [['glab', 'browIn', 'eyeIn', 'noseSide', 'bridge']],
  [['eyeIn', 'lidLo', 'cheekIn', 'noseSide']], [['lidLo', 'eyeOut', 'cheekHi', 'cheekIn']],
  [['browOut', 'temple2', 'zyg', 'cheekHi', 'eyeOut']],
  [['bridge', 'noseSide', 'wing', 'tip']], [['tip', 'wing', 'nostril', 'nbase']],
  [['noseSide', 'cheekIn', 'wing']], [['cheekIn', 'cheekHi', 'cheekLo', 'corner', 'wing']],
  [['nbase', 'nostril', 'wing', 'corner', 'lipUpOut', 'lipPeak', 'lipTop']],
  [['lipTop', 'lipPeak', 'lipUpOut', 'corner', 'lipUpEdge', 'lipUpMid'], 'lip'],
  [['lipLoMid', 'lipLoEdge', 'corner', 'lipLoOut', 'lipLoB', 'lipLoBot'], 'lip'],
  [['lipLoBot', 'lipLoB', 'chinSide', 'chinBot', 'chinTop']],
  [['corner', 'cheekLo', 'jawMid', 'chinSide', 'lipLoB', 'lipLoOut']], [['cheekLo', 'cheekHi', 'zyg', 'jawAng', 'jawMid']],
  [['chinBot', 'chinSide', 'jawMid', 'neckFU', 'chinUnder']], [['jawMid', 'jawAng', 'neckS', 'neckFU']],
  [['chinUnder', 'neckFU', 'neckSF', 'neckF']], [['neckFU', 'neckS', 'neckSL', 'neckSF']],
  [['temple1', 'backSide', 'ear2', 'ear1', 'temple2']], [['temple2', 'ear1', 'ear4', 'jawAng', 'zyg']],
  [['ear4', 'ear3', 'backSideLow', 'neckS', 'jawAng']], [['ear2', 'backSide', 'backSideLow', 'ear3']],
  [['ear1', 'ear2', 'ear3', 'ear4'], 'ear'],
  [['crown', 'top', 'backTop', 'backSide']], [['crown', 'backSide', 'temple1']],
  [['backTop', 'back', 'backSideLow', 'backSide']], [['back', 'backLow', 'neckS', 'backSideLow']], [['backLow', 'neckB', 'neckSL', 'neckS']],
  [['lipUpMid', 'lipUpEdge', 'corner', 'lipLoEdge', 'lipLoMid'], 'mouth'],
  [['eyeIn', 'lidUp0', 'eyeOut', 'lidLo'], 'eyeball'],
  [['eyeIn', 'crease', 'eyeOut', 'lidUp'], 'lid'],
];
const JAW = new Set(['lipLoMid', 'lipLoBot', 'chinTop', 'chinBot', 'chinUnder', 'lipLoEdge', 'lipLoB', 'lipLoOut', 'chinSide', 'jawMid']);
const NECK = new Set(['neckF', 'neckB', 'neckS', 'neckSL', 'neckSF', 'neckFU']);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function rotX(p, a, c = [0, 0, 0]) { const y = p[1] - c[1], z = p[2] - c[2], s = Math.sin(a), k = Math.cos(a); return [p[0], c[1] + y * k - z * s, c[2] + y * s + z * k]; }
function euler(p, yaw, pitch, roll) {
  // roll (z), then pitch (x), then yaw (y)
  let [x, y, z] = p;
  let s = Math.sin(roll), c = Math.cos(roll); [x, y] = [x * c - y * s, x * s + y * c];
  s = Math.sin(pitch); c = Math.cos(pitch); [y, z] = [y * c - z * s, y * s + z * c];
  s = Math.sin(yaw); c = Math.cos(yaw); [x, z] = [x * c + z * s, -x * s + z * c];
  return [x, y, z];
}

// vertex positions for one frame (V(name) gives an ARKit value 0..1)
function shape(V, marks) {
  const P = {};
  for (const [n, p] of Object.entries(MID)) P[n] = p.slice();
  for (const [side, sx] of [['Left', 1], ['Right', -1]]) {
    const L = (n) => V(n + side);
    for (const [n, p] of Object.entries(SIDE)) {
      let [x, y, z] = p;
      const d = [0, 0, 0];
      if (n === 'browIn') { d[1] += 0.09 * V('browInnerUp') - 0.06 * L('browDown'); d[0] -= 0.02 * L('browDown'); }
      if (n === 'crease') { d[1] += 0.05 * V('browInnerUp') + 0.04 * L('browOuterUp') - 0.05 * L('browDown'); }
      if (n === 'browMid') { d[1] += 0.05 * V('browInnerUp') + 0.07 * L('browOuterUp') - 0.055 * L('browDown'); }
      if (n === 'browOut') { d[1] += 0.09 * L('browOuterUp') - 0.05 * L('browDown'); }
      if (n === 'lidUp') { d[1] += -0.135 * L('eyeBlink') + 0.04 * L('eyeWide') - 0.035 * L('eyeSquint'); d[2] += 0.01 * L('eyeBlink'); }
      if (n === 'lidLo') { d[1] += 0.035 * L('eyeSquint') + 0.03 * L('cheekSquint') + 0.02 * L('mouthSmile'); }
      if (n === 'cheekHi' || n === 'cheekIn') { d[1] += 0.04 * L('cheekSquint') + 0.065 * L('mouthSmile'); d[2] += 0.025 * L('mouthSmile'); }
      // a smile bunches the cheeks up into round apples
      if (n === 'cheekLo') { d[0] += 0.015 * L('mouthSmile'); d[1] += 0.04 * L('mouthSmile'); d[2] += 0.02 * L('mouthSmile'); }
      if (n === 'cheekLo' || n === 'cheekIn') { d[0] += 0.07 * V('cheekPuff'); d[2] += 0.05 * V('cheekPuff'); }
      if (n === 'wing' || n === 'nostril') { d[1] += 0.04 * L('noseSneer'); }
      if (n === 'corner') {
        d[0] += 0.05 * L('mouthSmile') + 0.06 * L('mouthStretch') + 0.03 * L('mouthDimple') - 0.09 * Math.max(V('mouthPucker'), V('mouthFunnel'));
        d[1] += 0.045 * L('mouthSmile') - 0.08 * L('mouthFrown') - 0.02 * L('mouthStretch');
        d[2] += -0.02 * L('mouthSmile') + 0.04 * V('mouthPucker');
      }
      if (n === 'lipPeak' || n === 'lipUpEdge') { d[1] += 0.05 * L('mouthUpperUp') + 0.028 * L('mouthSmile'); d[2] += 0.05 * Math.max(V('mouthPucker'), V('mouthFunnel')); d[0] -= 0.03 * V('mouthPucker'); }
      if (n === 'lipUpOut') { d[0] += 0.035 * L('mouthSmile') - 0.05 * V('mouthPucker'); d[1] += 0.04 * L('mouthSmile') + 0.03 * L('mouthUpperUp'); }
      if (n === 'lipLoOut') { d[0] += 0.035 * L('mouthSmile') - 0.05 * V('mouthPucker'); d[1] += 0.042 * L('mouthSmile') - 0.04 * L('mouthLowerDown'); }
      if (n === 'lipLoEdge' || n === 'lipLoB') { d[1] += 0.028 * L('mouthSmile') - 0.05 * L('mouthLowerDown'); d[2] += 0.05 * Math.max(V('mouthPucker'), V('mouthFunnel')); d[0] -= 0.03 * V('mouthPucker'); }
      x += sx * d[0]; y += d[1]; z += d[2];
      P[n + side] = [sx * x, y, z];
    }
    P['lidUp0' + side] = [sx * SIDE.lidUp[0], SIDE.lidUp[1] + 0.02, SIDE.lidUp[2] - 0.02];
  }
  // a smile lifts the middle of the lips too, so the mouth line stays a soft curve and never turns into a V
  { const smv = (V('mouthSmileLeft') + V('mouthSmileRight')) / 2; P.lipUpMid[1] += 0.022 * smv; P.lipLoMid[1] += 0.022 * smv; }
  // the whole mouth slides left / right
  const shift = 0.08 * (V('mouthLeft') - V('mouthRight'));
  for (const n of Object.keys(P)) if (/^(corner|lip)/.test(n)) P[n][0] += shift;
  // jaw: open, sideways, forward (lower lip and chin turn around the jaw hinge)
  const open = V('jawOpen') * 0.42 - V('mouthClose') * 0.1;
  const jx = 0.07 * (V('jawLeft') - V('jawRight')), jz = 0.05 * V('jawForward');
  for (const n of Object.keys(P)) {
    const base = n.replace(/(Left|Right)$/, '');
    if (!JAW.has(base)) continue;
    const r = rotX(P[n], Math.max(0, open), [0, -0.15, -0.15]);
    P[n] = [r[0] + jx, r[1], r[2] + jz];
  }
  // tracked points around the eyebrows and the mouth: they replace the coarse expression values there
  if (marks) {
    const K = 0.94; // the head's outer eye corners are 0.94 apart; the marks are measured in that distance
    const rest = { ...MID };
    for (const [n, p] of Object.entries(SIDE)) { rest[n + 'Left'] = p; rest[n + 'Right'] = [-p[0], p[1], p[2]]; }
    // the tracked movement already includes the jaw, so the points start from the face at rest
    for (const [n, d] of Object.entries(marks)) {
      const r = rest[n]; if (!r || !P[n]) continue;
      P[n] = [r[0] + d[0] * K, r[1] + d[1] * K, r[2] + d[2] * K * 0.6];
    }
  }
  // the upper lip can lift a little, but never up into the nose
  const LIP_TOP = { lipTop: -0.265, lipPeak: -0.265, lipUpOut: -0.305, lipUpEdge: -0.345, lipUpMid: -0.345 };
  for (const n of Object.keys(P)) {
    const max = LIP_TOP[n.replace(/(Left|Right)$/, '')];
    if (max !== undefined && P[n][1] > max) P[n][1] = max;
  }
  return P;
}

const LIGHT = norm([-0.65, 0.45, 0.62]);
// warm skin tone between amber and terracotta
const LIT = [228, 172, 122], DARK = [84, 44, 26];
function tone(n, kind) { return toneWith(n, kind, LIGHT); }
// the same skin colours as numbers 0..255 (for the model head)
export function toneRGB(n, kind, L = LIGHT, lift = 0) {
  let d = Math.max(0, dot(n, L)); d = lift + (1 - lift) * d;
  if (kind === 'eyeball') return [0, 1, 2].map((i) => DARK[i] + (LIT[i] + 30 - DARK[i]) * (0.55 + 0.45 * d));
  return [0, 1, 2].map((i) => DARK[i] + (LIT[i] - DARK[i]) * d);
}
function toneWith(n, kind, L, lift = 0, flat = true) {
  let d = Math.max(0, dot(n, L));
  if (flat) d = Math.round(d * 4) / 4;
  d = lift + (1 - lift) * d; // lift: lighter shadows (the small head on the body) // few flat tones, like a plaster study
  let c = [0, 1, 2].map((i) => Math.round(DARK[i] + (LIT[i] - DARK[i]) * d));
  if (kind === 'lip') c = c.map((v, i) => Math.round(v * [1.0, 0.8, 0.86][i]));
  if (kind === 'mouth') c = [14, 14, 26];
  if (kind === 'eyeball') c = [0, 1, 2].map((i) => Math.round(DARK[i] + (LIT[i] + 30 - DARK[i]) * (0.55 + 0.45 * d)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}


// ---------- face detail: low poly (the planes) … smooth ----------
// 2 = the realistic head (smooth), 5 = the same head in low poly (flat facets). Kept between visits.
// 2 = the realistic head; 5 = the low-poly planar head drawn here
// 2 = the realistic head, 5 = low poly; the others are Microsoft Rocketbox heads (MIT licence, their own ARKit shapes)
export const RB_FILES = { 101: 'rb01', 103: 'rb03', 105: 'rb05', 107: 'rb07', 201: 'rbf01', 202: 'rbf02', 203: 'rbf03', 230: 'rbfp2' };
export const RB_HEADS = Object.keys(RB_FILES).map(Number);
export const meshOf = (d = DETAIL) => (d === 2 ? 'real' : RB_FILES[d] || null);
export const meshSmooth = (d = DETAIL) => d === 2 || d > 100;
// low poly is the default; the choice is remembered
let DETAIL = 101; // the first Rocketbox head
export const faceDetail = () => DETAIL;
// set to false to switch the realistic head off (low-poly head only)
const REAL_HEAD = true;
// only the Rocketbox heads are offered
export function setFaceDetail(n) { n = n | 0; DETAIL = RB_HEADS.includes(n) ? n : 101; try { localStorage.setItem('gestus.faceDetail2', String(DETAIL)); } catch {} }
const SUB = [0, 2, 3, 5];
// how much the corners take the neighbours' normals (0 = flat planes, 1 = fully smooth)
const BLEND = [0, 0.4, 0.7, 1];
export const cornerNormal = (faceN, vertN, level = DETAIL) => (vertN ? norm(add(faceN.map((x) => x * (1 - BLEND[level])), norm(vertN).map((x) => x * BLEND[level]))) : faceN);
// kinds that are skin and share normals with their neighbours (eyes, mouth and lids keep their own)
export const SMOOTH_KIND = (kind) => !kind || kind === 'lip' || kind === 'ear';
// one polygon split into small triangles, each shaded by a normal blended from the corners
// pts: 3D points (any space), vn: normal per corner, toScreen(p) -> [x, y], tone(n) -> css colour
export function fillDetailed(ctx, pts, vn, toScreen, tone, level = DETAIL) {
  const k = SUB[level] || 2, m = pts.length;
  const c = pts.reduce((a, p) => add(a, p), [0, 0, 0]).map((x) => x / m);
  const nc = norm(vn.reduce((a, p) => add(a, p), [0, 0, 0]));
  const lerp3 = (A, B, C, u, w) => [0, 1, 2].map((i) => A[i] * (1 - u - w) + B[i] * u + C[i] * w);
  for (let e = 0; e < m; e++) {
    const A = c, B = pts[e], C = pts[(e + 1) % m], nA = nc, nB = vn[e], nC = vn[(e + 1) % m];
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k - i; j++) {
        const tri = [[i, j], [i + 1, j], [i, j + 1]];
        const tris = [tri];
        if (j < k - i - 1) tris.push([[i + 1, j], [i + 1, j + 1], [i, j + 1]]);
        for (const t of tris) {
          const P2 = t.map(([a, b]) => toScreen(lerp3(A, B, C, a / k, b / k)));
          const ua = (t[0][0] + t[1][0] + t[2][0]) / (3 * k), wa = (t[0][1] + t[1][1] + t[2][1]) / (3 * k);
          const col = tone(norm(lerp3(nA, nB, nC, ua, wa)));
          ctx.beginPath(); ctx.moveTo(P2[0][0], P2[0][1]); ctx.lineTo(P2[1][0], P2[1][1]); ctx.lineTo(P2[2][0], P2[2][1]); ctx.closePath();
          ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 0.8; ctx.fill(); ctx.stroke();
        }
      }
    }
  }
}

// draw the head for one frame. V(name) -> value, angles in degrees
export function drawPlanarHead(ctx, W, H, V, yawDeg, pitchDeg, rollDeg, look, marks = null) {
  if (meshOf()) {
    loadMeshHead(meshOf());
    if (meshHeadReady(meshOf())) {
      const yaw = yawDeg * Math.PI / 180, pitch = pitchDeg * Math.PI / 180, roll = rollDeg * Math.PI / 180;
      // centred in the picture: the model runs from the collar (y ≈ -1.0) to the crown (y ≈ 1.28)
      const s = Math.min(W / 3.1, H / 4.4), cx = W / 2, cy = H * 0.5 + 0.14 * s;
      // the head turns on top of the neck; the bottom of the neck stays put (a fixed point)
      const PIV = [0, -0.55, -0.1];
      const place = (p) => {
        const w = Math.min(1, Math.max(0, (p[1] + 0.98) / 0.45)), k = w * w * (3 - 2 * w);
        return add(euler(sub(p, PIV), yaw * k, pitch * k, roll * k), PIV);
      };
      const ok = drawMeshHead(meshOf(), ctx, V, marks, look, place,
        (p) => { const f = 1 / (1 - p[2] * 0.09); return [cx + p[0] * s * f, cy - p[1] * s * f, p[2]]; },
        (n, kind) => toneRGB(n, kind), meshSmooth());
      if (ok) return;
    }
    // the chosen face is still loading: show nothing rather than the old low-poly head
    if (/^rb/.test(meshOf())) return;
  }
  const P = shape(V, marks);
  const yaw = yawDeg * Math.PI / 180, pitch = pitchDeg * Math.PI / 180, roll = rollDeg * Math.PI / 180;
  // a little smaller and lower, so the buttons along the top of the picture never cover the head
  // same size and place as the realistic head, so both faces sit centred alike
  const s = Math.min(W / 3.1, H / 4.4);
  const cx = W / 2, cy = H * 0.5 + 0.14 * s;
  const R = {};
  for (const [n, p] of Object.entries(P)) {
    const k = NECK.has(n.replace(/(Left|Right)$/, '')) ? 0.25 : 1;
    R[n] = euler(p, yaw * k, pitch * k, roll * k);
  }
  const proj = (p) => { const f = 1 / (1 - p[2] * 0.09); return [cx + p[0] * s * f, cy - p[1] * s * f]; };
  const polys = [], vN = {};
  for (const [names, kind] of FACES) {
    for (const side of ['Left', 'Right']) {
      const keys = names.map((n) => (R[n] ? n : n + side));
      const pts = keys.map((n) => R[n]);
      if (pts.some((p) => !p)) continue;
      const c = pts.reduce((a, p) => add(a, p), [0, 0, 0]).map((v) => v / pts.length);
      let nrm = [0, 0, 0];
      for (let i = 0; i < pts.length; i++) nrm = add(nrm, cross(sub(pts[i], c), sub(pts[(i + 1) % pts.length], c)));
      nrm = norm(nrm);
      const out = sub(c, euler([0, 0.05, -0.05], yaw, pitch, roll));
      if (dot(nrm, out) < 0) nrm = nrm.map((v) => -v);
      if (SMOOTH_KIND(kind)) for (const k of keys) vN[k] = add(vN[k] || [0, 0, 0], nrm);
      // eyes and lids sit just in front of their socket, the mouth just behind the lips
      const bias = kind === 'lid' ? 0.04 : kind === 'eyeball' ? 0.03 : kind === 'mouth' ? -0.02 : kind === 'ear' ? 0.01 : 0;
      if (kind !== 'eyeball' && kind !== 'mouth' && kind !== 'lid' && kind !== 'ear' && nrm[2] < -0.05) { if (names.every((n) => MID[n])) break; continue; } // back faces
      polys.push({ pts: pts.map(proj), p3: pts, keys, nrm, z: c[2] + bias, fill: tone(nrm, kind), kind, side });
      // a mid-line polygon only once
      if (names.every((n) => MID[n])) break;
    }
  }
  polys.sort((a, b) => a.z - b.z);
  ctx.lineJoin = 'round';
  for (const p of polys) {
    if (false && SMOOTH_KIND(p.kind)) {
      // more polygons / smooth: small triangles shaded by blended corner normals, no plane edges
      fillDetailed(ctx, p.p3, p.keys.map((k) => cornerNormal(p.nrm, vN[k])), proj, (n) => toneWith(n, p.kind, LIGHT, 0, false));
      continue;
    }
    ctx.beginPath(); p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
    ctx.fillStyle = p.fill; ctx.fill();
    // edges between the planes
    { ctx.strokeStyle = 'rgba(44,24,14,0.75)'; ctx.lineWidth = Math.max(1, s * 0.006); ctx.stroke(); }
    if (p.kind === 'eyeball' && look) {
      // iris follows where the eyes look
      const [lx, ly] = look(p.side);
      const xs = p.pts.map((q) => q[0]), ys = p.pts.map((q) => q[1]);
      const ex = (Math.min(...xs) + Math.max(...xs)) / 2, ey = (Math.min(...ys) + Math.max(...ys)) / 2;
      const w = Math.max(...xs) - Math.min(...xs);
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(12,18,40,0.8)';
      ctx.beginPath(); ctx.arc(ex + lx * w * 0.28, ey + ly * w * 0.18, w * 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

// The same head as a mesh for the body skeleton: neutral face, neck left out (the skeleton has its own neck).
export function headMesh() {
  const P = shape(() => 0, null);
  const polys = [];
  for (const [names, kind] of FACES) {
    for (const side of ['Left', 'Right']) {
      const ids = names.map((n) => (P[n] ? n : n + side));
      if (ids.some((n) => !P[n] || NECK.has(n.replace(/(Left|Right)$/, '')))) { if (names.every((n) => MID[n])) break; continue; }
      polys.push({ ids, kind, side });
      if (names.every((n) => MID[n])) break;
    }
  }
  return { P, polys };
}
export function planeTone(n, kind, light, lift = 0, flat = true) { return toneWith(n, kind, light, lift, flat); }
// vertex positions for an expression (for the body skeleton's head)
export function headShape(V, marks = null) { return shape(V, marks); }
