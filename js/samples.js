// Gestus – example takes, one per mode.
// Body motions are authored as keyframed joint angles on the skeleton, then turned into
// tracker-style landmarks, so they run through exactly the same pipeline as a real recording.
import { BONES, BONE_INDEX, q, v, restOffsets, END_SITES, synthLandmarks, fk, twoBoneIK } from './solver.js';
import { makeHand, rotateHand, newHandsRaw, pushHands } from './hands.js';
import { FACE_INDEX, FACE_NAMES, newFaceRaw, pushFaceSample, packFaceRaw } from './face.js';

const D = Math.PI / 180;
const STD = { hipHalf: 0.1, shoulderHalf: 0.19, torso: 0.5, neck: 0.1, head: 0.12, upperArm: 0.29, foreArm: 0.26, hand: 0.09, thigh: 0.44, shin: 0.42, ankle: 0.07, foot: 0.2 };
const ease = (x) => x * x * (3 - 2 * x);

// keys: [{ t, pose: { Bone: [x, y, z] degrees }, root: [x, y, z] meters, hands: { L: curls, R: curls } }]
function sampleKeys(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const u = b.t > a.t ? ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))) : 0;
  const pose = {};
  for (const [name] of BONES) {
    const pa = a.pose[name] || [0, 0, 0], pb = b.pose[name] || [0, 0, 0];
    pose[name] = [0, 1, 2].map((k) => pa[k] + (pb[k] - pa[k]) * u);
  }
  const ra = a.root || [0, 0, 0], rb = b.root || [0, 0, 0];
  const root = [0, 1, 2].map((k) => ra[k] + (rb[k] - ra[k]) * u);
  const hands = {};
  for (const s of ['L', 'R']) {
    const ha = a.hands?.[s] || [0.15, 0.1, 0.1, 0.12, 0.15], hb = b.hands?.[s] || [0.15, 0.1, 0.1, 0.12, 0.15];
    hands[s] = ha.map((c, k) => c + (hb[k] - c) * u);
  }
  return { pose, root, hands };
}

const euler = ([x, y, z]) => q.mul(q.mul(q.axisAngle([0, 1, 0], y * D), q.axisAngle([1, 0, 0], x * D)), q.axisAngle([0, 0, 1], z * D));

function worldFromLocal(pose, facing) {
  const W = new Array(BONES.length);
  BONES.forEach(([name, parent], i) => {
    const local = euler(pose[name]);
    W[i] = parent ? q.mul(W[BONE_INDEX[parent]], local) : q.mul(facing, local);
  });
  return W;
}

// Foot plants: while a foot carries weight it is locked to the floor where it landed (IK on the leg),
// and it rolls off smoothly when it lifts again. plants: [{ side: 'Left'|'Right', from, to }] in seconds.
function plantFeet(S, plants, fps, facing) {
  if (!plants.length) return;
  const N = S.world.length;
  const pos0 = fk(S.world[0], S.offsets, S.roots[0]);
  const fwd = q.rotate(facing, [0, 0, 1]);
  const BLEND = 0.12; // seconds to roll into / out of a plant
  for (const { side, from, to, x, z, toe } of plants) {
    const leg = { up: side + 'UpLeg', mid: side + 'Leg', end: side + 'Foot' };
    const ie = BONE_INDEX[leg.end];
    const f0 = Math.min(N - 1, Math.round(from * fps)), f1 = Math.min(N - 1, Math.round(to * fps));
    const p0 = fk(S.world[f0], S.offsets, S.roots[f0]);
    // the floor: where this foot stood in the first frame; the sole flat, turned the way it landed
    // x / z (optional): where on the floor the foot should land, in world metres, so the feet never cross
    const target = [x ?? p0[ie][0], pos0[ie][1], z ?? p0[ie][2]];
    const yaw = (Wq) => { const d = q.rotate(Wq, [0, 0, 1]); return Math.atan2(d[0], d[2]); };
    // toe (optional): the foot's turn in degrees from the start stance (+ = towards the body's left, −z)
    const turn = toe !== undefined ? toe * Math.PI / 180 : yaw(S.world[f0][ie]) - yaw(S.world[0][ie]);
    const flat = q.mul(q.axisAngle([0, 1, 0], turn), S.world[0][ie]);
    const knee = q.rotate(q.axisAngle([0, 1, 0], turn), fwd); // knee over the toes
    const bf = Math.round(BLEND * fps);
    for (let f = Math.max(0, f0 - bf); f <= Math.min(N - 1, f1 + bf); f++) {
      // weight: 0 = free (keyframed), 1 = locked
      const w = f < f0 ? 1 - (f0 - f) / (bf + 1) : f > f1 ? 1 - (f - f1) / (bf + 1) : 1;
      if (w <= 0) continue;
      const W = S.world[f], pos = fk(W, S.offsets, S.roots[f]);
      const s = w * w * (3 - 2 * w);
      const tgt = v.add(pos[ie], v.scale(v.sub(target, pos[ie]), s));
      twoBoneIK(W, S.offsets, S.roots[f], leg, tgt, knee);
      W[ie] = q.slerp(W[ie], flat, s);
      // toes follow the foot
      for (const [name, parent] of BONES) if (parent === leg.end) W[BONE_INDEX[name]] = W[ie];
    }
  }
}

// Build a raw recording from keyframes. extra(t, frame) can add per-frame offsets (e.g. waving).
function buildBodyRaw(keys, { seconds, fps = 30, facingDeg = 0, kind = 'body', withHands = false, extra, plants = [] } = {}) {
  const n = Math.round(seconds * fps);
  const offsets = restOffsets(STD), ends = END_SITES(STD);
  const facing = q.axisAngle([0, 1, 0], facingDeg * D);
  const S = { measures: STD, offsets, ends, world: [], roots: [] };
  const handFrames = [];
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    const k = sampleKeys(keys, t);
    if (extra) extra(t, k);
    const W = worldFromLocal(k.pose, facing);
    S.world.push(W);
    S.roots.push(v.add(offsets.Hips, q.rotate(facing, k.root)));
    if (withHands) {
      // fingers follow the skeleton's hand bones
      handFrames.push({
        L: rotateHand(makeHand('L', k.hands.L, 0.2), W[BONE_INDEX.LeftHand]),
        R: rotateHand(makeHand('R', k.hands.R, 0.2), W[BONE_INDEX.RightHand]),
      });
    }
  }
  plantFeet(S, plants, fps, facing);
  const syn = synthLandmarks(S);
  const aspect = 9 / 16, s = 2.2;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  const raw = { kind, times: [], world: new Float32Array(n * 99), vis: new Float32Array(n * 33).fill(1), hip: new Float32Array(n * 2), scale: new Float32Array(n).fill(s), aspect };
  for (let i = 0; i < n; i++) {
    raw.times.push((i / fps) * 1000);
    for (let c = 0; c < 99; c++) raw.world[i * 99 + c] = syn.landmarks[i * 99 + c] + rnd() * 0.004;
    raw.hip[i * 2] = 0.5 + syn.root[i * 3] / (aspect * s);
    raw.hip[i * 2 + 1] = 0.55 + syn.root[i * 3 + 1] / s;
  }
  if (withHands) {
    const h = newHandsRaw();
    for (const fr of handFrames) pushHands(h, fr);
    raw.hands = Float32Array.from(h.hands);
    raw.handsPresent = Float32Array.from(h.handsPresent);
  }
  return raw;
}

// ---------- Body Mode: an overhand throw, filmed from the side ----------
// relaxed stance: feet a little apart, knees softly bent, soles flat on the floor
const STANCE = {
  LeftUpLeg: [-7, 0, 7], RightUpLeg: [-7, 0, -7], LeftFoot: [-7, 0, -7], RightFoot: [-7, 0, 7],
  LeftLeg: [14, 0, 0], RightLeg: [14, 0, 0], LeftArm: [0, 0, -72], RightArm: [0, 0, 72],
  LeftForeArm: [0, -15, 0], RightForeArm: [0, 15, 0],
};
const P = (o) => ({ ...STANCE, ...o });

export function makeThrowRaw() {
  const keys = [
    { t: 0, pose: P({}), root: [0, 0, 0] },
    { t: 0.5, pose: P({}), root: [0, 0, 0] },
    // wind-up: turn away, lift front knee, ball hand goes back
    { t: 1.1, root: [0, 0, -0.05], pose: P({
      Hips: [0, -40, 0], Spine: [-5, -10, 0], Spine1: [-5, -15, 0], Neck: [0, 25, 0], Head: [0, 35, 0],
      LeftUpLeg: [-65, 10, 5], LeftLeg: [85, 0, 0], LeftFoot: [15, 0, 0], RightUpLeg: [0, 0, -5], RightLeg: [15, 0, 0],
      LeftArm: [0, -55, -20], LeftForeArm: [0, -40, 0],
      RightArm: [0, 30, 20], RightForeArm: [0, 25, 0],
    }) },
    // stride and cock the arm
    { t: 1.45, root: [0, -0.06, 0.28], pose: P({
      Hips: [0, -45, 0], Spine: [0, -10, 0], Spine1: [0, -15, 0], Neck: [0, 30, 0], Head: [0, 35, 0],
      LeftUpLeg: [-40, 0, 5], LeftLeg: [30, 0, 0], LeftFoot: [10, 0, 0],
      RightUpLeg: [25, 0, -5], RightLeg: [30, 0, 0], RightFoot: [-15, 0, 0],
      LeftArm: [0, -75, -5], LeftForeArm: [0, -15, 0],
      RightArm: [0, 10, -20], RightForeArm: [0, 0, -105],
    }) },
    // release: hips and chest whip round, arm comes over the top
    { t: 1.68, root: [0, -0.08, 0.32], pose: P({
      Hips: [10, 25, 0], Spine: [15, 15, 0], Spine1: [15, 25, 0], Neck: [0, -15, 0], Head: [0, -25, 0],
      LeftUpLeg: [-35, 0, 5], LeftLeg: [20, 0, 0], LeftFoot: [15, 0, 0],
      RightUpLeg: [30, 0, -5], RightLeg: [55, 0, 0], RightFoot: [-35, 0, 0],
      LeftArm: [0, 35, -60], LeftForeArm: [0, -70, 0],
      RightArm: [0, -75, -45], RightForeArm: [0, -10, -25],
    }) },
    // just after release: the throwing arm whips out fully straight towards the target
    { t: 1.82, root: [0, -0.08, 0.38], pose: P({
      Hips: [15, 40, 0], Spine: [20, 15, 0], Spine1: [20, 22, 0], Neck: [-5, -18, 0], Head: [-5, -28, 0],
      LeftUpLeg: [-32, 0, 5], LeftLeg: [22, 0, 0], LeftFoot: [12, 0, 0],
      RightUpLeg: [10, 0, -5], RightLeg: [60, 0, 0], RightFoot: [-30, 0, 0],
      LeftArm: [0, 45, -65], LeftForeArm: [0, -60, 0],
      RightArm: [0, 0, -30], RightForeArm: [0, 0, 0], RightHand: [0, 0, 0],
    }) },
    // follow-through: the straight arm keeps going, down and across the body; back leg comes through
    { t: 2.05, root: [0, -0.06, 0.45], pose: P({
      Hips: [20, 50, 0], Spine: [20, 15, 0], Spine1: [15, 20, 0], Neck: [-10, -20, 0], Head: [-10, -30, 0],
      LeftUpLeg: [-30, 0, 5], LeftLeg: [25, 0, 0], LeftFoot: [10, 0, 0],
      RightUpLeg: [-10, 0, -5], RightLeg: [62, 0, 0], RightFoot: [-20, 0, 0],
      LeftArm: [0, 45, -70], LeftForeArm: [0, -55, 0],
      RightArm: [0, 50, -5], RightForeArm: [0, -5, 0],
    }) },
    // the arm settles, still long, before it relaxes
    { t: 2.35, root: [0, -0.04, 0.55], pose: P({
      Hips: [10, 35, 0], Spine: [12, 10, 0], Spine1: [10, 12, 0], Neck: [-5, -12, 0], Head: [-5, -18, 0],
      LeftUpLeg: [-25, 0, 5], LeftLeg: [20, 0, 0], RightUpLeg: [-20, 0, -5], RightLeg: [45, 0, 0], RightFoot: [-10, 0, 0],
      LeftArm: [0, 30, -72], LeftForeArm: [0, -40, 0],
      RightArm: [0, 80, 40], RightForeArm: [0, -10, 0],
    }) },
    // recover
    { t: 2.8, root: [0, 0, 0.68], pose: P({ Hips: [0, 10, 0], Spine1: [0, 5, 0] }) },
    { t: 3.4, root: [0, 0, 0.68], pose: P({}) },
  ];
  // throw towards image right: the thrower stands side-on to the camera
  // which foot carries the weight when: the back (right) foot until it pushes off after the release,
  // the front (left, yellow) foot from the moment the stride lands; the right foot then steps through and lands
  const plants = [
    // the stride foot lands to the left of the body's line (body left = −z) and the back foot comes through
    // and lands to the right of it, a little ahead – a wide, balanced stance with no crossed feet
    { side: 'Left', from: 0, to: 0.55 }, { side: 'Left', from: 1.42, to: 3.6, z: -0.15, toe: 25 },
    { side: 'Right', from: 0, to: 1.6 }, { side: 'Right', from: 2.75, to: 3.6, x: 0.72, z: 0.17, toe: -10 },
  ];
  return buildBodyRaw(keys, { seconds: 3.6, facingDeg: 90, plants });
}

// ---------- Upper Body Mode: clap, wave, thumbs up (seated, facing the camera) ----------
const OPEN = [0.05, 0, 0, 0, 0], RELAX = [0.2, 0.15, 0.15, 0.2, 0.25], THUMB = [0, 1, 1, 1, 1];
export function makeUpperRaw() {
  const legs = { LeftUpLeg: [-7, 0, 5], RightUpLeg: [-7, 0, -5], LeftLeg: [14, 0, 0], RightLeg: [14, 0, 0], LeftFoot: [-7, 0, -5], RightFoot: [-7, 0, 5] };
  const rest = { ...legs, LeftArm: [0, -20, -70], RightArm: [0, 20, 70], LeftForeArm: [0, -55, 0], RightForeArm: [0, 55, 0] };
  const clapOpen = { ...legs, LeftArm: [0, -50, -45], RightArm: [0, 50, 45], LeftForeArm: [0, -45, 0], RightForeArm: [0, 45, 0], LeftHand: [-80, -20, 0], RightHand: [-80, 20, 0] };
  const clapShut = { ...legs, LeftArm: [0, -62, -45], RightArm: [0, 62, 45], LeftForeArm: [0, -62, 0], RightForeArm: [0, 62, 0], LeftHand: [-80, -25, 0], RightHand: [-80, 25, 0] };
  const wave = { ...legs, LeftArm: [0, -20, -70], LeftForeArm: [0, -55, 0], RightArm: [0, 10, -50], RightForeArm: [0, 0, -55], RightHand: [-90, 0, 0] };
  const thumbs = { ...legs, LeftArm: [0, -40, -60], RightArm: [0, 40, 60], LeftForeArm: [0, -70, 0], RightForeArm: [0, 70, 0], LeftHand: [-90, 0, -10], RightHand: [-90, 0, 10] };
  const keys = [
    { t: 0, pose: rest },
    { t: 0.4, pose: clapOpen, hands: { L: OPEN, R: OPEN } },
    { t: 0.6, pose: clapShut, hands: { L: OPEN, R: OPEN } },
    { t: 0.8, pose: clapOpen, hands: { L: OPEN, R: OPEN } },
    { t: 1.0, pose: clapShut, hands: { L: OPEN, R: OPEN } },
    { t: 1.2, pose: clapOpen, hands: { L: OPEN, R: OPEN } },
    { t: 1.7, pose: wave, hands: { L: RELAX, R: OPEN } },
    { t: 3.1, pose: wave, hands: { L: RELAX, R: OPEN } },
    { t: 3.6, pose: thumbs, hands: { L: THUMB, R: THUMB } },
    { t: 4.4, pose: thumbs, hands: { L: THUMB, R: THUMB } },
    { t: 5.0, pose: rest },
  ];
  return buildBodyRaw(keys, {
    seconds: 5.2, kind: 'upper', withHands: true,
    extra: (t, k) => {
      // the wave itself, and a little head nod
      const w = Math.max(0, Math.min(1, (t - 1.7) / 0.3)) * Math.max(0, Math.min(1, (3.1 - t) / 0.3));
      k.pose.RightForeArm[1] += 28 * Math.sin(t * 2 * Math.PI * 1.6) * w;
      k.pose.Head = [8 * Math.sin(t * 2.2), 10 * Math.sin(t * 0.9), 0];
    },
  });
}

// ---------- Hand Mode: playing in the air, then a heart ----------
// The heart: thumbs meet pointing down (the tip of the heart), the fingers arch over the top and meet in the middle.
function heartHand(side) {
  const sx = side === 'L' ? 1 : -1;
  const P = new Array(21);
  const p = (x, y, z = 0) => [x * sx, y, z];
  P[0] = p(0.095, -0.05);
  P[1] = p(0.075, -0.045, 0.01); P[2] = p(0.055, -0.06, 0.012); P[3] = p(0.032, -0.075, 0.01); P[4] = p(0.006, -0.088, 0.008);
  const finger = (base, z, s) => {
    P[base] = p(0.075 - 0.004 * s, -0.005 - 0.01 * s, z);
    P[base + 1] = p(0.088 - 0.006 * s, 0.045 - 0.012 * s, z);
    P[base + 2] = p(0.064 - 0.006 * s, 0.085 - 0.014 * s, z);
    P[base + 3] = p(0.022 - 0.004 * s, 0.075 - 0.016 * s, z);
  };
  finger(5, 0.0, 0); finger(9, -0.012, 1); finger(13, -0.024, 2); finger(17, -0.034, 3.2);
  return P;
}
export function makeHandSignsRaw(fps = 30) {
  const seconds = 7.5, n = Math.round(seconds * fps);
  const raw = { kind: 'hands', times: [], ...newHandsRaw() };
  const handPos = new Float32Array(n * 6);
  // piano: palms down, fingers pointing forward, thumbs inwards
  const pianoQ = { L: q.axisAngle([0, 1, 0], -90 * D), R: q.axisAngle([0, 1, 0], 90 * D) };
  const heart = { L: heartHand('L'), R: heartHand('R') };
  // flat MediaPipe hand -> internal points
  const toPts = (flat) => Array.from({ length: 21 }, (_, i) => [flat[i * 3], -flat[i * 3 + 1], -flat[i * 3 + 2]]);
  const toFlat = (P) => { const f = new Float32Array(63); P.forEach((p, i) => { f[i * 3] = p[0]; f[i * 3 + 1] = -p[1]; f[i * 3 + 2] = -p[2]; }); return f; };
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    const h = ease(Math.min(1, Math.max(0, (t - 4.2) / 1.1))); // 0 = playing, 1 = heart
    const frame = {}, pos = [];
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1;
      // fingers play one after another, like on a keyboard
      const curls = [0, 1, 2, 3, 4].map((k) => {
        const ph = t * 9 - k * 0.9 + (side === 'R' ? 2 : 0);
        return k === 0 ? 0.25 + 0.15 * Math.max(0, Math.sin(ph)) : 0.2 + 0.45 * Math.max(0, Math.sin(ph));
      });
      const centre = [sx * (0.1 + 0.015 * Math.sin(t * 2.3)), 0.03 + 0.015 * Math.sin(t * 4 + (sx > 0 ? 0 : 1.5)), 0.04];
      const piano = toPts(rotateHand(makeHand(side, curls, 0.1), pianoQ[side])).map((p) => v.add(p, centre));
      // blend the absolute positions, then store relative to the hand like the tracker does
      const abs = piano.map((p, k) => v.lerp(p, heart[side][k], h));
      const c = v.scale(v.add(abs[0], abs[9]), 0.5);
      pos.push(...c);
      frame[side] = toFlat(abs.map((p) => v.sub(p, c)));
    }
    raw.times.push(t * 1000);
    pushHands(raw, frame);
    handPos.set(pos, i * 6);
  }
  return { ...raw, hands: Float32Array.from(raw.hands), handsPresent: Float32Array.from(raw.handsPresent), handPos };
}

// ---------- Face Mode: a glance, a discovery, anger and a resigned head shake ----------
// He holds his head still, the eyes dart to the left, one brow goes up and the other down and the head lifts;
// then he turns his face to the left and looks at what he found, lowers his head and keeps looking at it
// from under raised brows with a smile, closes his eyes and shakes his head, resigned, and returns to the start.
export function makeFaceShowRaw(fps = 30) {
  const seconds = 8.6;
  const raw = newFaceRaw();
  const NF = FACE_NAMES.length;
  const ease = (u) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c); };
  // 0 before a, 1 from b to c, 0 again after d (soft in and out)
  const hold = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
  const set = (vals, name, x) => { vals[FACE_INDEX[name]] = Math.max(vals[FACE_INDEX[name]], Math.min(1, Math.max(0, x))); };
  const both = (vals, base, x) => { set(vals, base + 'Left', x); set(vals, base + 'Right', x); };
  const BACK = 7.0, END = 7.8; // the face returns to where it started
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps;
    const vals = new Float32Array(NF);
    // head: still, lifts a little (1.0), turns to the left (1.6), lowers (3.1), shakes (4.6–5.9), back to the start
    const lift = hold(t, 1.0, 1.4, 2.9, 3.4);
    const down = hold(t, 3.1, 3.6, BACK, END);
    const turn = hold(t, 1.6, 2.3, BACK, END);
    const shake = t > 4.6 && t < 6.6 ? Math.sin((t - 4.6) * Math.PI * 2 / 0.9) * hold(t, 4.6, 4.85, 6.25, 6.6) : 0; // slow
    const yaw = 0.42 * turn + 0.13 * shake;       // positive turns his face to the viewer's left
    const pitch = -0.09 * lift + 0.14 * down;     // negative lifts the head
    // the eyes: a quick glance to the left first (0.8), they stay on what he found while the head follows
    // once the face is back where it started he blinks, and the eyes go back to the start while the lids are shut (no jump when the take loops)
    const blinkEnd = hold(t, 7.95, 8.07, 8.15, 8.32);
    const gazeBack = 1 - ease((t - 8.07) / 0.07);
    const glance = hold(t, 0.8, 0.92, 99, 100) * gazeBack; // his eyes stay on what he found, also when the head turns back
    const look = glance * (1 - 0.55 * turn);      // as the head turns, the eyes need to turn less
    set(vals, 'eyeLookOutRight', look); set(vals, 'eyeLookInLeft', look);
    // looking up from under the lowered head; when he opens his eyes again he looks up at it once more
    const reopen = hold(t, 6.5, 6.8, 99, 100) * gazeBack;
    both(vals, 'eyeLookUp', Math.max(0.8 * down * (1 - hold(t, 4.4, 4.55, 6.4, 6.7)), reopen * (0.35 + 0.6 * down)));
    // discovery: one brow up, the other down
    const disc = hold(t, 1.0, 1.3, 2.9, 3.3);
    set(vals, 'browOuterUpRight', disc); set(vals, 'browInnerUp', disc * 0.35); set(vals, 'browDownLeft', disc * 0.8);
    // head lowered: he looks up at it with raised brows, and smiles
    const ang = hold(t, 3.1, 3.5, 4.35, 4.6);
    set(vals, 'browInnerUp', ang * 0.85); both(vals, 'browOuterUp', ang * 0.7);
    both(vals, 'mouthSmile', ang * 0.75); both(vals, 'cheekSquint', ang * 0.9); both(vals, 'eyeWide', ang * 0.35); // the smile pushes the lower lids up; no squint, the upper lids lift a little
    // resigned: eyes closed, inner brows up, mouth corners down, while he shakes his head
    const res = hold(t, 4.4, 4.6, 6.5, 6.9);
    // eyes closed, inner brows up, and the lips pressed together a little sourly
    both(vals, 'eyeBlink', res); both(vals, 'cheekSquint', res * 1.0); set(vals, 'browInnerUp', res * 0.6); both(vals, 'mouthFrown', res * 0.85);
    both(vals, 'mouthPress', res * 0.6); set(vals, 'mouthRollLower', res * 0.2); set(vals, 'mouthShrugUpper', res * 0.25);
    both(vals, 'eyeBlink', blinkEnd);
    const head = q.mul(q.axisAngle([0, 1, 0], -yaw), q.axisAngle([1, 0, 0], pitch));
    pushFaceSample(raw, t * 1000, { vals, head });
  }
  return packFaceRaw(raw);
}

// ---------- walking on a treadmill (in place, belt carries the feet back) ----------
export function makeTreadmillRaw() {
  const keys = [];
  const cyc = 1.1; // seconds per step cycle
  for (let i = 0; i <= 5; i++) {
    const t0 = i * cyc;
    // left foot forward / right back, then swap
    keys.push({ t: t0, pose: P({ LeftUpLeg: [-22, 0, 3], LeftLeg: [5, 0, 0], RightUpLeg: [18, 0, -3], RightLeg: [10, 0, 0], RightFoot: [-15, 0, 0],
      LeftArm: [0, 25, -75], RightArm: [0, 25, 75], Spine1: [0, -6, 0] }) });
    keys.push({ t: t0 + cyc * 0.25, pose: P({ LeftUpLeg: [0, 0, 3], LeftLeg: [5, 0, 0], RightUpLeg: [-25, 0, -3], RightLeg: [60, 0, 0], Spine1: [0, 0, 0] }) });
    keys.push({ t: t0 + cyc * 0.5, pose: P({ RightUpLeg: [-22, 0, -3], RightLeg: [5, 0, 0], LeftUpLeg: [18, 0, 3], LeftLeg: [10, 0, 0], LeftFoot: [-15, 0, 0],
      LeftArm: [0, -25, -75], RightArm: [0, -25, 75], Spine1: [0, 6, 0] }) });
    keys.push({ t: t0 + cyc * 0.75, pose: P({ RightUpLeg: [0, 0, -3], RightLeg: [5, 0, 0], LeftUpLeg: [-25, 0, 3], LeftLeg: [60, 0, 0], Spine1: [0, 0, 0] }) });
  }
  return buildBodyRaw(keys, { seconds: 5 * cyc, facingDeg: 90 });
}

// ---------- rotoscoping: a still, relaxed figure for the whole length of a video ----------
export function makeRotoRaw(seconds) {
  return buildBodyRaw([{ t: 0, pose: P({}), root: [0, 0, 0] }], { seconds: Math.max(1, seconds) });
}
