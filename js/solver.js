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
// fingers: three joints each (Mixamo names), appended so the body bones keep their indices
export const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
for (const side of ['Left', 'Right']) {
  for (const fg of FINGERS) {
    BONES.push([`${side}Hand${fg}1`, `${side}Hand`], [`${side}Hand${fg}2`, `${side}Hand${fg}1`], [`${side}Hand${fg}3`, `${side}Hand${fg}2`]);
  }
}
export const isFinger = (name) => /Hand(Thumb|Index|Middle|Ring|Pinky)\d$/.test(name);
// a left hand in T-pose (fingers along +X, palm down, thumb forward), wrist at the origin,
// in units where wrist -> middle of the index/pinky knuckles = 1; MediaPipe landmark order per finger
const HAND_TEMPLATE = {
  Thumb: [[0.25, -0.06, 0.24], [0.48, -0.07, 0.42], [0.72, -0.07, 0.53], [0.92, -0.07, 0.6]],
  Index: [[1.0, 0, 0.22], [1.42, 0, 0.25], [1.68, 0, 0.26], [1.9, 0, 0.27]],
  Middle: [[1.02, 0, 0.05], [1.5, 0, 0.05], [1.8, 0, 0.05], [2.04, 0, 0.05]],
  Ring: [[0.97, 0, -0.11], [1.41, 0, -0.13], [1.68, 0, -0.14], [1.9, 0, -0.15]],
  Pinky: [[0.87, 0, -0.25], [1.2, 0, -0.29], [1.42, 0, -0.31], [1.6, 0, -0.32]],
};
const TEMPLATE_HAND_LEN = 0.93;
// MediaPipe hand landmark index of each finger's four points
const MP_FINGER = { Thumb: [1, 2, 3, 4], Index: [5, 6, 7, 8], Middle: [9, 10, 11, 12], Ring: [13, 14, 15, 16], Pinky: [17, 18, 19, 20] };
function fingerOffsets(m) {
  const k = (m.hand || 0.09) / TEMPLATE_HAND_LEN, o = {}, e = {};
  for (const [side, sx] of [['Left', 1], ['Right', -1]]) {
    for (const fg of FINGERS) {
      const P = HAND_TEMPLATE[fg].map(([x, y, z]) => [x * sx * k, y * k, z * k]);
      o[`${side}Hand${fg}1`] = P[0];
      o[`${side}Hand${fg}2`] = v.sub(P[1], P[0]);
      o[`${side}Hand${fg}3`] = v.sub(P[2], P[1]);
      e[`${side}Hand${fg}3`] = v.sub(P[3], P[2]);
    }
  }
  return { o, e };
}
// a relaxed hand: each finger joint bends a little towards the palm (local rotations, rest frame)
const RELAX = { Thumb: [6, 8, 8], Index: [10, 14, 10], Middle: [13, 17, 12], Ring: [16, 20, 14], Pinky: [19, 24, 16] };
function relaxedFingers(W) {
  for (const [side, sz] of [['Left', -1], ['Right', 1]]) {
    for (const fg of FINGERS) {
      let parent = W[BONE_INDEX[side + 'Hand']];
      for (let j = 0; j < 3; j++) {
        const a = RELAX[fg][j] * Math.PI / 180;
        // fingers curl about Z (towards the palm), the thumb about Y (across the palm)
        const local = fg === 'Thumb' ? q.axisAngle([0, 1, 0], -sz * a) : q.axisAngle([0, 0, 1], sz * a);
        parent = W[BONE_INDEX[`${side}Hand${fg}${j + 1}`]] = q.mul(parent, local);
      }
    }
  }
}
// fingers from captured hand landmarks: each bone turns (from its parent) to point along the measured direction
function capturedFingers(W, P, side) {
  const sx = side === 'Left' ? 1 : -1;
  for (const fg of FINGERS) {
    const T = HAND_TEMPLATE[fg], idx = MP_FINGER[fg];
    let parent = W[BONE_INDEX[side + 'Hand']];
    for (let j = 0; j < 3; j++) {
      const rest = v.sub(T[j + 1], T[j]); rest[0] *= sx;
      const d = v.sub(P[idx[j + 1]], P[idx[j]]);
      if (v.len(d) < 1e-6) { W[BONE_INDEX[`${side}Hand${fg}${j + 1}`]] = parent; continue; }
      const cur = q.rotate(parent, rest);
      parent = W[BONE_INDEX[`${side}Hand${fg}${j + 1}`]] = q.mul(q.fromUnitVectors(v.norm(cur), v.norm(d)), parent);
    }
  }
}
export const BONE_INDEX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

// A skeleton description: bones (name, parent), index, children, descendants.
// The human skeleton is the default; animals and props make their own.
export function makeSkel(bones, extra = {}) {
  const index = Object.fromEntries(bones.map((b, i) => [b[0], i]));
  const children = {};
  bones.forEach(([n, p]) => { if (p) (children[p] ||= []).push(n); });
  const desc = {};
  const d = (n) => (desc[n] ||= [n, ...(children[n] || []).flatMap(d)]);
  bones.forEach(([n]) => d(n));
  return { bones, index, children, desc, root: bones[0][0], ...extra };
}
export const HUMAN = makeSkel(BONES, { id: 'human', human: true });
export const skelOf = (S) => (S && S.skel) || HUMAN;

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
    // a slight S-curve seen from the side: the lower back curves in (svank), the upper back out
    Spine: [0, 0.3 * t, -0.05 * t], Spine1: [0, 0.35 * t, 0.08 * t], Neck: [0, 0.35 * t, -0.03 * t], Head: [0, m.neck, 0],
    LeftArm: [m.shoulderHalf, 0.35 * t, 0], LeftForeArm: [m.upperArm, 0, 0], LeftHand: [m.foreArm, 0, 0],
    RightArm: [-m.shoulderHalf, 0.35 * t, 0], RightForeArm: [-m.upperArm, 0, 0], RightHand: [-m.foreArm, 0, 0],
    LeftUpLeg: [m.hipHalf, 0, 0], LeftLeg: [0, -m.thigh, 0], LeftFoot: [0, -m.shin, 0], LeftToeBase: [0, -m.ankle, m.foot * 0.5],
    RightUpLeg: [-m.hipHalf, 0, 0], RightLeg: [0, -m.thigh, 0], RightFoot: [0, -m.shin, 0], RightToeBase: [0, -m.ankle, m.foot * 0.5],
    ...fingerOffsets(m).o,
  };
}
export const END_SITES = (m) => ({
  Head: [0, m.head, 0], LeftHand: [m.hand, 0, 0], RightHand: [-m.hand, 0, 0],
  LeftToeBase: [0, 0, m.foot * 0.25], RightToeBase: [0, 0, m.foot * 0.25],
  ...fingerOffsets(m).e,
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

  // hands: the pointing direction is blended with the forearm (calmer wrist),
  // but the twist always comes from the hand itself (index - pinky), never from the forearm
  const hand = (wrist, index, pinky, foreArm, restDir) => {
    const measured = v.norm(v.sub(v.mid(index, pinky), wrist));
    const fore = q.rotate(foreArm, restDir);
    const dir = v.norm(v.lerp(fore, measured, handWeight));
    // if the knuckle line is (almost) along the hand, fall back to the forearm's side axis
    const side = v.perp(v.norm(v.sub(index, pinky)), dir), fb = v.perp(q.rotate(foreArm, Z), dir);
    const w = Math.min(1, Math.max(0, (v.len(side) - 0.25) / 0.35));
    const sideMix = v.add(v.scale(v.norm(fb), 1 - w), v.scale(v.norm(side), w));
    return q.mul(q.frame(dir, sideMix), q.inv(q.frame(restDir, Z)));
  };
  W[BONE_INDEX.LeftHand] = hand(P[15], P[19], P[17], lfa, X);
  W[BONE_INDEX.RightHand] = hand(P[16], P[20], P[18], rfa, NX);

  if (opts.upper) {
    // legs are not tracked here: a relaxed stance with softly bent knees and flat feet
    const thigh = q.axisAngle(X, -7 * Math.PI / 180), shin = q.axisAngle(X, 7 * Math.PI / 180);
    for (const side of ['Left', 'Right']) {
      W[BONE_INDEX[side + 'UpLeg']] = thigh; W[BONE_INDEX[side + 'Leg']] = shin;
      W[BONE_INDEX[side + 'Foot']] = q.id(); W[BONE_INDEX[side + 'ToeBase']] = q.id();
    }
    relaxedFingers(W);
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
  relaxedFingers(W);
  return W;
}

// Forward kinematics: world joint positions for drawing.
// lens (optional): length factor per bone index (squash & stretch); it scales the offsets of that bone's children.
export function fk(world, offsets, rootPos, lens = null, sk = HUMAN) {
  const pos = new Array(sk.bones.length);
  sk.bones.forEach(([name, parent], i) => {
    if (!parent) { pos[i] = rootPos; return; }
    const pi = sk.index[parent];
    const o = lens && lens[pi] !== 1 ? v.scale(offsets[name], lens[pi]) : offsets[name];
    pos[i] = v.add(pos[pi], q.rotate(world[pi], o));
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
    if (take.hands && take.hands.length >= (f + 1) * 126) {
      for (const [side, o] of [['Left', 0], ['Right', 63]]) {
        const P = [];
        for (let i = 0; i < 21; i++) { const b = f * 126 + o + i * 3; P.push([take.hands[b], -take.hands[b + 1], -take.hands[b + 2]]); }
        if (P.some((p) => p[0] || p[1] || p[2])) capturedFingers(W, P, side);
      }
    }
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
  const S = { measures: m, offsets, ends, world, roots, frames, hands: take.hands || null, upper, fps: take.fps };
  if (!upper && (opts.ground ?? true)) groundAndPlant(S, { jumps: useRootY, plant: opts.plant ?? true, treadmill: !!opts.treadmill, beltKmh: opts.beltKmh });
  return S;
}

// ---------- floor contact ----------
export const LEGS = {
  L: { up: 'LeftUpLeg', mid: 'LeftLeg', end: 'LeftFoot', toe: 'LeftToeBase' },
  R: { up: 'RightUpLeg', mid: 'RightLeg', end: 'RightFoot', toe: 'RightToeBase' },
};

// lowest point of a foot (heel, toe tip) for one frame
function footLow(W, pos, S, leg) {
  const fi = BONE_INDEX[leg.end], ti = BONE_INDEX[leg.toe];
  const heel = v.add(pos[fi], q.rotate(W[fi], [0, -S.measures.ankle, -0.05]));
  const tip = v.add(pos[ti], q.rotate(W[ti], S.ends[leg.toe]));
  return Math.min(heel[1], tip[1], pos[ti][1]);
}

// Two-bone IK: move the end joint of up->mid->end to target (world rotations W are changed in place).
export function twoBoneIK(W, offsets, root, leg, target, bendHint, sk = HUMAN) {
  const I = sk.index;
  const iu = I[leg.up], im = I[leg.mid], ie = I[leg.end];
  const kids = sk.desc[leg.up].map((n) => I[n]);
  const midKids = new Set(sk.desc[leg.mid].map((n) => I[n]));
  const endKids = sk.desc[leg.end].map((n) => I[n]);
  const endRots = endKids.map((i) => W[i]);
  const pos = fk(W, offsets, root, null, sk);
  const A = pos[iu], K = pos[im], E = pos[ie];
  const l1 = v.len(v.sub(K, A)), l2 = v.len(v.sub(E, K));
  const AT = v.sub(target, A);
  const d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, v.len(AT)));
  const dir = v.norm(AT);
  let pole = v.perp(v.sub(K, A), dir);
  if (v.len(pole) < 1e-5) pole = v.perp(bendHint, dir);
  pole = v.norm(pole);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const K2 = v.add(A, v.add(v.scale(dir, a), v.scale(pole, h)));
  const E2 = v.add(A, v.scale(dir, d));
  const d1 = q.fromUnitVectors(v.norm(v.sub(K, A)), v.norm(v.sub(K2, A)));
  for (const i of kids) W[i] = q.mul(d1, W[i]);
  const E1 = v.add(K2, q.rotate(d1, v.sub(E, K)));
  const d2 = q.fromUnitVectors(v.norm(v.sub(E1, K2)), v.norm(v.sub(E2, K2)));
  for (const i of kids) if (midKids.has(i)) W[i] = q.mul(d2, W[i]);
  // keep the foot's (hand's, paw's) own orientation
  endKids.forEach((i, k) => { W[i] = endRots[k]; });
  void ie;
}

// 1) put the feet on the floor (y = 0) while still allowing jumps,
// 2) lock a foot in place while it stands still on the floor.
export function groundAndPlant(S, { jumps = true, plant = true, treadmill = false, beltKmh = null } = {}) {
  const N = S.world.length;
  if (N < 2) return;
  const restY = S.offsets.Hips[1];
  // hip height that puts the lowest foot point on the floor
  const geo = new Array(N), img = new Array(N);
  for (let f = 0; f < N; f++) {
    const r = [S.roots[f][0], restY, S.roots[f][2]];
    const pos = fk(S.world[f], S.offsets, r);
    const low = Math.min(footLow(S.world[f], pos, S, LEGS.L), footLow(S.world[f], pos, S, LEGS.R));
    geo[f] = restY - low;
    img[f] = S.roots[f][1] - restY; // camera-based up/down (relative to first frame)
  }
  // airborne = camera says the hips rose more than the legs explain
  const air = new Array(N);
  for (let f = 0; f < N; f++) air[f] = jumps ? Math.max(0, (img[f] - img[0]) - (geo[f] - geo[0]) - 0.03) : 0;
  for (let pass = 0; pass < 2; pass++) for (let f = 1; f < N - 1; f++) air[f] = (air[f - 1] + 2 * air[f] + air[f + 1]) / 4;
  for (let f = 0; f < N; f++) S.roots[f] = [S.roots[f][0], geo[f] + air[f], S.roots[f][2]];
  const fps = S.fps || 30;
  if (treadmill) walkOffTreadmill(S, fps, beltKmh);
  if (!plant) return;

  for (const side of ['L', 'R']) {
    const leg = LEGS[side], ie = BONE_INDEX[leg.end];
    const ank = [], low = [];
    for (let f = 0; f < N; f++) {
      const pos = fk(S.world[f], S.offsets, S.roots[f]);
      ank.push(pos[ie]); low.push(footLow(S.world[f], pos, S, leg));
    }
    // contact = near the floor and (almost) not moving sideways
    const contact = new Array(N).fill(false);
    for (let f = 0; f < N; f++) {
      const a = ank[Math.max(0, f - 1)], b = ank[Math.min(N - 1, f + 1)];
      const speed = Math.hypot(b[0] - a[0], b[2] - a[2]) * fps / ((Math.min(N - 1, f + 1) - Math.max(0, f - 1)) || 1);
      contact[f] = low[f] < 0.05 && speed < 0.45;
    }
    // intervals (fill short gaps, drop very short contacts)
    const iv = [];
    for (let f = 0; f < N;) {
      if (!contact[f]) { f++; continue; }
      let e = f;
      while (e + 1 < N && (contact[e + 1] || (e + 3 < N && contact[e + 2]) || (e + 3 < N && contact[e + 3]))) e++;
      if (e - f >= 2) iv.push([f, e]);
      f = e + 1;
    }
    const BL = 4; // blend frames
    const weight = new Array(N).fill(0), target = new Array(N).fill(null);
    for (const [a, b] of iv) {
      const tgt = [ank[a][0], ank[a][1] - Math.max(0, low[a]), ank[a][2]];
      for (let f = Math.max(0, a - BL); f <= Math.min(N - 1, b + BL); f++) {
        const w = f < a ? 1 - (a - f) / (BL + 1) : f > b ? 1 - (f - b) / (BL + 1) : 1;
        if (w > weight[f]) { weight[f] = w; target[f] = tgt; }
      }
    }
    for (let f = 0; f < N; f++) {
      if (!target[f] || weight[f] <= 0) continue;
      const cur = ank[f];
      const w = weight[f] * weight[f] * (3 - 2 * weight[f]);
      const t = v.lerp(cur, target[f], w);
      twoBoneIK(S.world[f], S.offsets, S.roots[f], leg, t, q.rotate(S.world[f][BONE_INDEX.Hips], [0, 0, 1]));
    }
  }
}

// Treadmill: the stance foot is carried backwards by the belt. Move the body forwards by the
// same amount so the walk travels over the ground (the feet are then locked by the planting step).
function walkOffTreadmill(S, fps, beltKmh) {
  const N = S.world.length;
  const ank = { L: [], R: [] }, low = { L: [], R: [] };
  for (let f = 0; f < N; f++) {
    const pos = fk(S.world[f], S.offsets, S.roots[f]);
    for (const side of ['L', 'R']) {
      ank[side].push(pos[BONE_INDEX[LEGS[side].end]]);
      low[side].push(footLow(S.world[f], pos, S, LEGS[side]));
    }
  }
  const belt = new Array(N).fill(null);
  // stance foot = the one whose ankle is lowest (a swinging foot's toe can dip lower than the stance heel)
  const minAnk = Math.min(...ank.L.map((p) => p[1]), ...ank.R.map((p) => p[1]));
  for (let f = 1; f < N - 1; f++) {
    const side = ank.L[f][1] <= ank.R[f][1] ? 'L' : 'R';
    if (ank[side][f][1] > minAnk + 0.05 || Math.min(low.L[f], low.R[f]) > 0.06) continue;
    const a = ank[side][f - 1], b = ank[side][f + 1];
    const vel = [(b[0] - a[0]) * fps / 2, (b[2] - a[2]) * fps / 2];
    // the belt always carries the stance foot backwards; ignore samples that move forwards
    const fwd = q.rotate(S.world[f][BONE_INDEX.Hips], [0, 0, 1]);
    if (vel[0] * fwd[0] + vel[1] * fwd[2] < 0) belt[f] = vel;
  }
  // fill gaps, then smooth strongly (the belt speed is nearly constant)
  let last = null;
  for (let f = 0; f < N; f++) { if (belt[f]) last = belt[f]; else belt[f] = last; }
  last = null;
  for (let f = N - 1; f >= 0; f--) { if (belt[f]) last = belt[f]; else belt[f] = last || [0, 0]; }
  const win = Math.round(fps * 0.6);
  const sm = belt.map((_, f) => {
    let x = 0, z = 0, c = 0;
    for (let k = Math.max(0, f - win); k <= Math.min(N - 1, f + win); k++) { x += belt[k][0]; z += belt[k][1]; c++; }
    return [x / c, z / c];
  });
  const meas = sm.reduce((acc, b) => acc + Math.hypot(b[0], b[1]), 0) / N;
  S.beltMeasured = meas * 3.6; // km/h
  if (beltKmh > 0) {
    // user-given speed along the walking direction (opposite of the measured belt direction)
    let dx = 0, dz = 0;
    for (const b of sm) { dx += b[0]; dz += b[1]; }
    let l = Math.hypot(dx, dz);
    if (l < 1e-6) { const fwd = q.rotate(S.world[0][BONE_INDEX.Hips], [0, 0, 1]); dx = -fwd[0]; dz = -fwd[2]; l = Math.hypot(dx, dz) || 1; }
    const sp = beltKmh / 3.6;
    for (let f = 0; f < N; f++) sm[f] = [dx / l * sp, dz / l * sp];
  }
  let ox = 0, oz = 0;
  for (let f = 0; f < N; f++) {
    S.roots[f] = [S.roots[f][0] + ox, S.roots[f][1], S.roots[f][2] + oz];
    ox -= sm[f][0] / fps; oz -= sm[f][1] / fps;
  }
}

// ---------- landmarks from a (corrected) skeleton, for the Unity importer ----------
// Returns { landmarks: Float32Array(N*99), root: Float32Array(N*3) } in MediaPipe world coords.
export function synthLandmarks(S) {
  const N = S.world.length, m = S.measures;
  const L = new Float32Array(N * 99), R = new Float32Array(N * 3);
  const noseRot = q.axisAngle(X, 10 * Math.PI / 180);
  for (let f = 0; f < N; f++) {
    const W = S.world[f], pos = fk(W, S.offsets, S.roots[f], S.lens ? S.lens[f] : null);
    const P = (b) => pos[BONE_INDEX[b]];
    const rot = (b, o) => v.add(P(b), q.rotate(W[BONE_INDEX[b]], o));
    const pts = new Array(33);
    const Hd = W[BONE_INDEX.Head];
    const earC = v.add(P('Head'), q.rotate(Hd, [0, m.head * 0.45, 0]));
    pts[7] = v.add(earC, q.rotate(Hd, [0.075, 0, 0]));
    pts[8] = v.add(earC, q.rotate(Hd, [-0.075, 0, 0]));
    pts[0] = v.add(earC, q.rotate(Hd, q.rotate(noseRot, [0, 0, 0.1])));
    for (const [i, o] of [[1, [0.02, 0.02, 0.085]], [2, [0.035, 0.02, 0.085]], [3, [0.05, 0.02, 0.08]], [4, [-0.02, 0.02, 0.085]], [5, [-0.035, 0.02, 0.085]], [6, [-0.05, 0.02, 0.08]], [9, [0.02, -0.04, 0.09]], [10, [-0.02, -0.04, 0.09]]]) pts[i] = v.add(earC, q.rotate(Hd, o));
    pts[11] = P('LeftArm'); pts[12] = P('RightArm');
    pts[13] = P('LeftForeArm'); pts[14] = P('RightForeArm');
    pts[15] = P('LeftHand'); pts[16] = P('RightHand');
    pts[19] = rot('LeftHand', [0.08, 0, 0.02]); pts[17] = rot('LeftHand', [0.07, 0, -0.02]); pts[21] = rot('LeftHand', [0.04, 0, 0.04]);
    pts[20] = rot('RightHand', [-0.08, 0, 0.02]); pts[18] = rot('RightHand', [-0.07, 0, -0.02]); pts[22] = rot('RightHand', [-0.04, 0, 0.04]);
    pts[23] = P('LeftUpLeg'); pts[24] = P('RightUpLeg');
    pts[25] = P('LeftLeg'); pts[26] = P('RightLeg');
    pts[27] = P('LeftFoot'); pts[28] = P('RightFoot');
    for (const [side, heel, toe] of [['Left', 29, 31], ['Right', 30, 32]]) {
      pts[heel] = rot(side + 'Foot', [0, -m.ankle, -0.05]);
      pts[toe] = v.add(pts[heel], q.rotate(W[BONE_INDEX[side + 'Foot']], [0, 0, m.foot + 0.05]));
    }
    const hipC = v.mid(pts[23], pts[24]);
    for (let i = 0; i < 33; i++) {
      const p = v.sub(pts[i], hipC);
      L[f * 99 + i * 3] = p[0]; L[f * 99 + i * 3 + 1] = -p[1]; L[f * 99 + i * 3 + 2] = -p[2];
    }
    const r = v.sub(hipC, [0, S.offsets.Hips[1], 0]);
    R[f * 3] = r[0]; R[f * 3 + 1] = -r[1]; R[f * 3 + 2] = -r[2];
  }
  return { landmarks: L, root: R };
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

export function toBVH(take, opts = {}, solved = null) {
  const S = solved || solveTake(take, opts);
  const cm = 100;
  const f2 = (n) => (Math.abs(n) < 5e-5 ? '0.0000' : n.toFixed(4));
  const sk = skelOf(S);
  const children = sk.children, ROOT = sk.root;
  const stretch = !!S.lens;
  const lines = ['HIERARCHY'];
  const write = (name, depth) => {
    const ind = '  '.repeat(depth);
    const o = name === ROOT ? [0, 0, 0] : S.offsets[name];
    const pos6 = name === ROOT || stretch;
    lines.push(`${ind}${name === ROOT ? 'ROOT' : 'JOINT'} ${name}`);
    lines.push(`${ind}{`);
    lines.push(`${ind}  OFFSET ${o.map((c) => f2(c * cm)).join(' ')}`);
    lines.push(`${ind}  CHANNELS ${pos6 ? '6 Xposition Yposition Zposition ' : '3 '}Zrotation Xrotation Yrotation`);
    for (const c of children[name] || []) write(c, depth + 1);
    if (!children[name]) {
      const e = S.ends[name] || [0, 0.05, 0];
      lines.push(`${ind}  End Site`, `${ind}  {`, `${ind}    OFFSET ${e.map((c) => f2(c * cm)).join(' ')}`, `${ind}  }`);
    }
    lines.push(`${ind}}`);
  };
  write(ROOT, 0);
  // order of channels = depth-first order of write()
  const order = [];
  const walk = (n) => { order.push(n); for (const c of children[n] || []) walk(c); };
  walk(ROOT);
  lines.push('MOTION', `Frames: ${S.world.length}`, `Frame Time: ${(1 / take.fps).toFixed(6)}`);
  for (let f = 0; f < S.world.length; f++) {
    const W = S.world[f];
    const vals = S.roots[f].map((c) => c * cm);
    for (const name of order) {
      const i = sk.index[name];
      const parent = sk.bones[i][1];
      if (stretch && parent) {
        const k = S.lens[f] ? S.lens[f][sk.index[parent]] : 1;
        vals.push(...S.offsets[name].map((c) => c * k * cm));
      }
      const local = parent ? q.mul(q.inv(W[sk.index[parent]]), W[i]) : W[i];
      vals.push(...quatToEulerZXY(local));
    }
    lines.push(vals.map(f2).join(' '));
  }
  return lines.join('\n') + '\n';
}

// hand landmarks (MediaPipe order, 21 per hand, origin at the wrist, MediaPipe axes) rebuilt from the finger joints,
// so edited fingers reach Unity too. Per frame: left hand 21*3, then right hand 21*3.
export function handsFromSkeleton(S) {
  const N = S.world.length, out = new Float32Array(N * 126);
  for (let f = 0; f < N; f++) {
    const W = S.world[f], L = S.lens ? S.lens[f] : null, pos = fk(W, S.offsets, S.roots[f], L);
    const tip = (n) => { const i = BONE_INDEX[n], e = S.ends[n]; return v.add(pos[i], q.rotate(W[i], L ? v.scale(e, L[i]) : e)); };
    ['Left', 'Right'].forEach((side, h) => {
      const wrist = pos[BONE_INDEX[side + 'Hand']];
      const P = [wrist];
      for (const fg of FINGERS) for (let j = 1; j <= 4; j++) P.push(j < 4 ? pos[BONE_INDEX[`${side}Hand${fg}${j}`]] : tip(`${side}Hand${fg}3`));
      P.forEach((p, i) => { const d = v.sub(p, wrist), b = f * 126 + h * 63 + i * 3; out[b] = d[0]; out[b + 1] = -d[1]; out[b + 2] = -d[2]; });
    });
  }
  return out;
}

// ---------- Gestus JSON (for the Unity importer) ----------
export function toGestusJSON(take, meta = {}, solved = null) {
  const round = (a) => Array.from(a, (n) => Math.round(n * 10000) / 10000);
  // with a solved (floor-corrected) skeleton, export landmarks rebuilt from it so Unity gets the same result
  if (solved && take.landmarks) take = { ...take, ...synthLandmarks(solved), frameCount: solved.world.length, hands: solved.offsets?.LeftHandIndex1 ? handsFromSkeleton(solved) : (solved.hands || take.hands) };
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
