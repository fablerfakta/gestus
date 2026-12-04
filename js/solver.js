// Gestus – skeleton solver and BVH export.
// Pure functions, no DOM: also runs in Node for testing.
//
// Input landmarks are MediaPipe "world landmarks":
//   meters, origin at hip centre, x = image right, y = down, z = away from camera.
// Internally we use a right-handed, Y-up frame with the character facing +Z
// and its LEFT side at +X (same as BVH / Mixamo):  P = (x, -y, -z).

export const LM = {
  nose: 0, lEar: 7, rEar: 8,
  lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16,
  lPinky: 17, rPinky: 18, lIndex: 19, rIndex: 20,
  lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28,
  lHeel: 29, rHeel: 30, lToe: 31, rToe: 32,
};

// ---------- vector / quaternion helpers ----------
export const v = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mid: (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  // component of a perpendicular to unit vector n
  perp: (a, n) => { const d = a[0] * n[0] + a[1] * n[1] + a[2] * n[2]; return [a[0] - n[0] * d, a[1] - n[1] * d, a[2] - n[2] * d]; },
};

export const q = {
  id: () => [0, 0, 0, 1],
  mul: (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ],
  inv: (a) => [-a[0], -a[1], -a[2], a[3]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2], a[3]) || 1; return [a[0] / l, a[1] / l, a[2] / l, a[3] / l]; },
  rotate: (a, p) => {
    const [x, y, z, w] = a;
    const ix = w * p[0] + y * p[2] - z * p[1];
    const iy = w * p[1] + z * p[0] - x * p[2];
    const iz = w * p[2] + x * p[1] - y * p[0];
    const iw = -x * p[0] - y * p[1] - z * p[2];
    return [
      ix * w + iw * -x + iy * -z - iz * -y,
      iy * w + iw * -y + iz * -x - ix * -z,
      iz * w + iw * -z + ix * -y - iy * -x,
    ];
  },
  axisAngle: (axis, ang) => { const s = Math.sin(ang / 2), n = v.norm(axis); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(ang / 2)]; },
  fromUnitVectors: (a, b) => {
    let r = v.dot(a, b) + 1;
    let c;
    if (r < 1e-6) { // opposite
      r = 0;
      c = Math.abs(a[0]) > Math.abs(a[2]) ? [-a[1], a[0], 0] : [0, -a[2], a[1]];
    } else c = v.cross(a, b);
    return q.norm([c[0], c[1], c[2], r]);
  },
  // Rotation whose local +Z = primary and local +Y = secondary (orthogonalised).
  frame: (primary, secondary) => {
    const z = v.norm(primary);
    let y = v.perp(secondary, z);
    if (v.len(y) < 1e-6) y = v.perp(Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], z);
    y = v.norm(y);
    const x = v.cross(y, z);
    return q.fromMatrix(x, y, z);
  },
  // columns x, y, z of a rotation matrix
  fromMatrix: (x, y, z) => {
    const m00 = x[0], m01 = y[0], m02 = z[0];
    const m10 = x[1], m11 = y[1], m12 = z[1];
    const m20 = x[2], m21 = y[2], m22 = z[2];
    const tr = m00 + m11 + m22;
    let o;
    if (tr > 0) {
      const s = 0.5 / Math.sqrt(tr + 1);
      o = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
    } else if (m00 > m11 && m00 > m22) {
      const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
      o = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
    } else if (m11 > m22) {
      const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
      o = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
    } else {
      const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
      o = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
    }
    return q.norm(o);
  },
  slerp: (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let bb = b;
    if (d < 0) { d = -d; bb = [-b[0], -b[1], -b[2], -b[3]]; }
    if (d > 0.9995) return q.norm([a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]);
    const th = Math.acos(d), s = Math.sin(th);
    const wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
    return [a[0] * wa + bb[0] * wb, a[1] * wa + bb[1] * wb, a[2] * wa + bb[2] * wb, a[3] * wa + bb[3] * wb];
  },
};

// MediaPipe world -> internal (right-handed, Y up, facing +Z, left = +X)
export function toInternal(x, y, z) { return [x, -y, -z]; }

// Frame landmarks: flat array (33*3) in MediaPipe coords -> array of 33 internal points
export function framePoints(flat, offset = 0) {
  const P = new Array(33);
  for (let i = 0; i < 33; i++) {
    const k = offset + i * 3;
    P[i] = toInternal(flat[k], flat[k + 1], flat[k + 2]);
  }
  return P;
}

// ---------- skeleton ----------
// BVH-style skeleton in T-pose. Names follow Mixamo so Blender / retargeting tools recognise them.
export const BONES = [
  // name, parent
  ['Hips', null],
  ['Spine', 'Hips'], ['Spine1', 'Spine'], ['Neck', 'Spine1'], ['Head', 'Neck'],
  ['LeftArm', 'Spine1'], ['LeftForeArm', 'LeftArm'], ['LeftHand', 'LeftForeArm'],
  ['RightArm', 'Spine1'], ['RightForeArm', 'RightArm'], ['RightHand', 'RightForeArm'],
  ['LeftUpLeg', 'Hips'], ['LeftLeg', 'LeftUpLeg'], ['LeftFoot', 'LeftLeg'], ['LeftToeBase', 'LeftFoot'],
  ['RightUpLeg', 'Hips'], ['RightLeg', 'RightUpLeg'], ['RightFoot', 'RightLeg'], ['RightToeBase', 'RightFoot'],
];
export const BONE_INDEX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

function median(arr) {
  const s = arr.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

// Measure body proportions (meters) over a whole take.
export function measure(frames) {
  const d = (i, j) => frames.map((P) => v.len(v.sub(P[i], P[j])));
  const avg2 = (a, b) => (median(a) + median(b)) / 2;
  const torso = median(frames.map((P) => v.len(v.sub(v.mid(P[11], P[12]), v.mid(P[23], P[24])))));
  const head = median(frames.map((P) => v.len(v.sub(v.mid(P[7], P[8]), v.mid(P[11], P[12])))));
  return {
    hipHalf: median(d(23, 24)) / 2,
    shoulderHalf: median(d(11, 12)) / 2,
    torso,
    neck: head * 0.55,
    head: head * 0.6,
    upperArm: avg2(d(11, 13), d(12, 14)),
    foreArm: avg2(d(13, 15), d(14, 16)),
    hand: avg2(
      frames.map((P) => v.len(v.sub(v.mid(P[19], P[17]), P[15]))),
      frames.map((P) => v.len(v.sub(v.mid(P[20], P[18]), P[16]))),
    ),
    thigh: avg2(d(23, 25), d(24, 26)),
    shin: avg2(d(25, 27), d(26, 28)),
    ankle: Math.max(0.04, avg2(
      frames.map((P) => Math.abs(P[27][1] - P[29][1])),
      frames.map((P) => Math.abs(P[28][1] - P[30][1])),
    )),
    foot: avg2(d(29, 31), d(30, 32)),
  };
}

// Rest offsets (meters) of each bone relative to its parent, T-pose.
export function restOffsets(m) {
  const t = m.torso;
  return {
    Hips: [0, m.thigh + m.shin + m.ankle, 0],
    Spine: [0, 0.3 * t, 0], Spine1: [0, 0.35 * t, 0], Neck: [0, 0.35 * t, 0], Head: [0, m.neck, 0],
    LeftArm: [m.shoulderHalf, 0.35 * t, 0], LeftForeArm: [m.upperArm, 0, 0], LeftHand: [m.foreArm, 0, 0],
    RightArm: [-m.shoulderHalf, 0.35 * t, 0], RightForeArm: [-m.upperArm, 0, 0], RightHand: [-m.foreArm, 0, 0],
    LeftUpLeg: [m.hipHalf, 0, 0], LeftLeg: [0, -m.thigh, 0], LeftFoot: [0, -m.shin, 0], LeftToeBase: [0, -m.ankle, m.foot * 0.7],
    RightUpLeg: [-m.hipHalf, 0, 0], RightLeg: [0, -m.thigh, 0], RightFoot: [0, -m.shin, 0], RightToeBase: [0, -m.ankle, m.foot * 0.7],
  };
}
export const END_SITES = (m) => ({
  Head: [0, m.head, 0], LeftHand: [m.hand, 0, 0], RightHand: [-m.hand, 0, 0],
  LeftToeBase: [0, 0, m.foot * 0.35], RightToeBase: [0, 0, m.foot * 0.35],
});

const X = [1, 0, 0], NX = [-1, 0, 0], Y = [0, 1, 0], NY = [0, -1, 0], Z = [0, 0, 1], NZ = [0, 0, -1];
const HEAD_PITCH_FIX = q.axisAngle(X, -10 * Math.PI / 180); // nose sits a little below the ears

// Bend direction for a two-bone limb, with fallback when the limb is straight.
function bendDir(a, lower, fallback) {
  const an = v.norm(a);
  const ln = v.norm(lower);
  const p = v.perp(ln, an);
  const s = v.len(p);
  const fb = v.perp(fallback, an);
  const w = Math.min(1, Math.max(0, (s - 0.05) / 0.2));
  const mix = v.add(v.scale(v.norm(fb), 1 - w), v.scale(s > 1e-6 ? v.scale(p, 1 / s) : [0, 0, 0], w));
  return v.len(mix) > 1e-6 ? mix : fb;
}

function solveLimb(Pa, Pb, Pc, restPrimary, restBend, parentDelta) {
  const a = v.sub(Pb, Pa);
  const l = v.sub(Pc, Pb);
  const fallback = q.rotate(parentDelta, restBend);
  const b = bendDir(a, l, fallback);
  const upper = q.mul(q.frame(a, b), q.inv(q.frame(restPrimary, restBend)));
  const cur = q.rotate(upper, restPrimary);
  const lower = q.mul(q.fromUnitVectors(v.norm(cur), v.norm(l)), upper);
  return [upper, lower];
}

// Solve one frame. P = 33 internal points. Returns world rotations (array by BONES index).
export function solveFrame(P, opts = {}) {
  const handWeight = opts.handWeight ?? 0.6;
  const W = new Array(BONES.length);
  const hipC = v.mid(P[23], P[24]);
  const shC = v.mid(P[11], P[12]);
  const earC = v.mid(P[7], P[8]);
  const up = v.sub(shC, hipC);

  // torso: frame(primary = up, secondary = forward)
  const restTorso = q.frame(Y, Z);
  const fwdHips = v.cross(up, v.sub(P[24], P[23])); // up x right = forward (right is -X)
  // upper-body mode: hips stay upright and still (often hidden behind a desk)
  const dHips = opts.upper ? q.id() : q.mul(q.frame(up, fwdHips), q.inv(restTorso));
  const fwdChest = v.cross(up, v.sub(P[12], P[11]));
  const dChest = q.mul(q.frame(up, fwdChest), q.inv(restTorso));

  // head: primary = forward, secondary = up
  const rEar = v.sub(P[8], P[7]);
  const f0 = v.sub(P[0], earC);
  const headUp = v.cross(rEar, f0);
  let dHead = q.mul(q.frame(f0, headUp), q.inv(q.frame(Z, Y)));
  dHead = q.mul(dHead, HEAD_PITCH_FIX);

  W[BONE_INDEX.Hips] = dHips;
  W[BONE_INDEX.Spine] = q.slerp(dHips, dChest, 0.5);
  W[BONE_INDEX.Spine1] = dChest;
  W[BONE_INDEX.Neck] = q.slerp(dChest, dHead, 0.5);
  W[BONE_INDEX.Head] = dHead;

  // arms (rest: T-pose, elbows bend forward)
  const [lua, lfa] = solveLimb(P[11], P[13], P[15], X, Z, dChest);
  const [rua, rfa] = solveLimb(P[12], P[14], P[16], NX, Z, dChest);
  W[BONE_INDEX.LeftArm] = lua; W[BONE_INDEX.LeftForeArm] = lfa;
  W[BONE_INDEX.RightArm] = rua; W[BONE_INDEX.RightForeArm] = rfa;

  // hands: primary towards knuckles, secondary index - pinky (forward in T-pose)
  const lh = q.mul(q.frame(v.sub(v.mid(P[19], P[17]), P[15]), v.sub(P[19], P[17])), q.inv(q.frame(X, Z)));
  const rh = q.mul(q.frame(v.sub(v.mid(P[20], P[18]), P[16]), v.sub(P[20], P[18])), q.inv(q.frame(NX, Z)));
  W[BONE_INDEX.LeftHand] = q.slerp(lfa, lh, handWeight);
  W[BONE_INDEX.RightHand] = q.slerp(rfa, rh, handWeight);

  if (opts.upper) {
    for (const n of ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']) W[BONE_INDEX[n]] = q.id();
    return W;
  }
  // legs (rest: straight down, knees bend so the shin goes backwards)
  const [lul, ll] = solveLimb(P[23], P[25], P[27], NY, NZ, dHips);
  const [rul, rl] = solveLimb(P[24], P[26], P[28], NY, NZ, dHips);
  W[BONE_INDEX.LeftUpLeg] = lul; W[BONE_INDEX.LeftLeg] = ll;
  W[BONE_INDEX.RightUpLeg] = rul; W[BONE_INDEX.RightLeg] = rl;

  // feet: primary heel -> toe, secondary heel -> ankle (up)
  const restFoot = q.inv(q.frame(Z, Y));
  const lf = q.mul(q.frame(v.sub(P[31], P[29]), v.sub(P[27], P[29])), restFoot);
  const rf = q.mul(q.frame(v.sub(P[32], P[30]), v.sub(P[28], P[30])), restFoot);
  W[BONE_INDEX.LeftFoot] = lf; W[BONE_INDEX.LeftToeBase] = lf;
  W[BONE_INDEX.RightFoot] = rf; W[BONE_INDEX.RightToeBase] = rf;
  return W;
}

// Forward kinematics: world joint positions for drawing.
export function fk(world, offsets, rootPos) {
  const pos = new Array(BONES.length);
  BONES.forEach(([name, parent], i) => {
    if (!parent) { pos[i] = rootPos; return; }
    const pi = BONE_INDEX[parent];
    pos[i] = v.add(pos[pi], q.rotate(world[pi], offsets[name]));
  });
  return pos;
}

// ---------- whole take ----------
// take: { fps, frameCount, landmarks: Float32Array(N*99) (MediaPipe coords), root: Float32Array(N*3) (MediaPipe coords, relative) }
export function solveTake(take, opts = {}) {
  const N = take.frameCount;
  const frames = [];
  for (let f = 0; f < N; f++) frames.push(framePoints(take.landmarks, f * 99));
  const m = measure(frames);
  const offsets = restOffsets(m);
  const ends = END_SITES(m);
  const upper = opts.upper ?? take.kind === 'upper';
  opts = { ...opts, upper };
  const useRootXZ = !upper && (opts.rootXZ ?? true), useRootY = !upper && (opts.rootY ?? true);
  const world = [], roots = [];
  let prev = null;
  for (let f = 0; f < N; f++) {
    let W = solveFrame(frames[f], opts);
    if (prev) W = W.map((qq, i) => (v.dot(qq, prev[i]) + qq[3] * prev[i][3] < 0 ? qq.map((c) => -c) : qq));
    prev = W;
    world.push(W);
    const r = take.root ? toInternal(take.root[f * 3], take.root[f * 3 + 1], take.root[f * 3 + 2]) : [0, 0, 0];
    roots.push([
      offsets.Hips[0] + (useRootXZ ? r[0] : 0),
      offsets.Hips[1] + (useRootY ? r[1] : 0),
      offsets.Hips[2] + (useRootXZ ? r[2] : 0),
    ]);
  }
  return { measures: m, offsets, ends, world, roots, frames, hands: take.hands || null, upper };
}

// ---------- BVH ----------
function quatToEulerZXY(a) {
  const [x, y, z, w] = a;
  // rotation matrix elements (row, col) 1-based naming like three.js
  const m11 = 1 - 2 * (y * y + z * z), m12 = 2 * (x * y - z * w);
  const m21 = 2 * (x * y + z * w), m22 = 1 - 2 * (x * x + z * z);
  const m31 = 2 * (x * z - y * w), m32 = 2 * (y * z + x * w), m33 = 1 - 2 * (x * x + y * y);
  let ex, ey, ez;
  ex = Math.asin(Math.max(-1, Math.min(1, m32)));
  if (Math.abs(m32) < 0.9999999) { ey = Math.atan2(-m31, m33); ez = Math.atan2(-m12, m22); }
  else { ey = 0; ez = Math.atan2(m21, m11); }
  const d = 180 / Math.PI;
  return [ez * d, ex * d, ey * d]; // Z X Y order
}

export function toBVH(take, opts = {}) {
  const S = solveTake(take, opts);
  const cm = 100;
  const f2 = (n) => (Math.abs(n) < 5e-5 ? '0.0000' : n.toFixed(4));
  const children = {};
  BONES.forEach(([n, p]) => { if (p) (children[p] ||= []).push(n); });
  const lines = ['HIERARCHY'];
  const write = (name, depth) => {
    const ind = '  '.repeat(depth);
    const o = name === 'Hips' ? [0, 0, 0] : S.offsets[name];
    lines.push(`${ind}${name === 'Hips' ? 'ROOT' : 'JOINT'} ${name}`);
    lines.push(`${ind}{`);
    lines.push(`${ind}  OFFSET ${o.map((c) => f2(c * cm)).join(' ')}`);
    lines.push(`${ind}  CHANNELS ${name === 'Hips' ? '6 Xposition Yposition Zposition ' : '3 '}Zrotation Xrotation Yrotation`);
    for (const c of children[name] || []) write(c, depth + 1);
    if (!children[name]) {
      const e = S.ends[name] || [0, 0.05, 0];
      lines.push(`${ind}  End Site`, `${ind}  {`, `${ind}    OFFSET ${e.map((c) => f2(c * cm)).join(' ')}`, `${ind}  }`);
    }
    lines.push(`${ind}}`);
  };
  write('Hips', 0);
  // order of channels = depth-first order of write()
  const order = [];
  const walk = (n) => { order.push(n); for (const c of children[n] || []) walk(c); };
  walk('Hips');
  lines.push('MOTION', `Frames: ${take.frameCount}`, `Frame Time: ${(1 / take.fps).toFixed(6)}`);
  for (let f = 0; f < take.frameCount; f++) {
    const W = S.world[f];
    const vals = S.roots[f].map((c) => c * cm);
    for (const name of order) {
      const i = BONE_INDEX[name];
      const parent = BONES[i][1];
      const local = parent ? q.mul(q.inv(W[BONE_INDEX[parent]]), W[i]) : W[i];
      vals.push(...quatToEulerZXY(local));
    }
    lines.push(vals.map(f2).join(' '));
  }
  return lines.join('\n') + '\n';
}

// ---------- Gestus JSON (for the Unity importer) ----------
export function toGestusJSON(take, meta = {}) {
  const round = (a) => Array.from(a, (n) => Math.round(n * 10000) / 10000);
  return JSON.stringify({
    format: 'gestus',
    version: 1,
    mode: take.kind || 'body',
    name: meta.name || 'take',
    fps: take.fps,
    frameCount: take.frameCount,
    coordinateSystem: 'mediapipe-world: meters, origin hip centre, x = image right, y = down, z = away from camera',
    landmarks: take.landmarks ? round(take.landmarks) : [],
    root: round(take.root || new Float32Array(take.frameCount * 3)),
    // hands: per frame left hand 21*3 then right hand 21*3, MediaPipe world coords, origin at each hand
    hands: take.hands ? round(take.hands) : [],
  });
}
