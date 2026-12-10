// Gestus – editing: trim, retime (time keys, holds, easing), joint keys (additive layer), locks (IK).
// Pure functions. Frames: "o" = output frame (after retime), "s" = source frame (in the processed take).
import { q, v, fk, twoBoneIK, LEGS, HUMAN, skelOf, makeSkel } from './solver.js';

const DEG = Math.PI / 180;
const BACKWARD = new Set(['sword', 'katana', 'rapier', 'racket', 'badminton', 'pingpong', 'golf', 'bat', 'axe']);
export const EASES = ['linear', 'in', 'out', 'inout'];
const EASE = {
  linear: (u) => u,
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
  inout: (u) => u * u * (3 - 2 * u),
};
const smooth = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

export const ARMS = {
  L: { up: 'LeftArm', mid: 'LeftForeArm', end: 'LeftHand' },
  R: { up: 'RightArm', mid: 'RightForeArm', end: 'RightHand' },
};
export const LOCK_PARTS = {
  LeftFoot: { ...LEGS.L, hint: [0, 0, 1] }, RightFoot: { ...LEGS.R, hint: [0, 0, 1] },
  LeftHand: { ...ARMS.L, hint: [0, 0, -1] }, RightHand: { ...ARMS.R, hint: [0, 0, -1] },
};

export function defaultEdits(n) {
  return {
    keys: [{ o: 0, s: 0, ease: 'linear' }, { o: Math.max(1, n - 1), s: Math.max(1, n - 1), ease: 'linear' }],
    poseKeys: [], locks: [], rootKeys: [],
  };
}
export const clone = (e) => JSON.parse(JSON.stringify(e));
export const outCount = (e) => Math.round(e.keys[e.keys.length - 1].o) + 1;

// output frame -> source frame
export function mapTime(e, o) {
  const K = e.keys;
  if (o <= K[0].o) return K[0].s;
  for (let i = 0; i < K.length - 1; i++) {
    const a = K[i], b = K[i + 1];
    if (o <= b.o) {
      const u = b.o > a.o ? (o - a.o) / (b.o - a.o) : 0;
      return a.s + (b.s - a.s) * (EASE[a.ease] || EASE.linear)(u);
    }
  }
  return K[K.length - 1].s;
}
// source frame -> first output frame that reaches it (for drawing markers)
export function outOf(e, s) {
  const n = outCount(e);
  let best = 0, bd = Infinity;
  for (let o = 0; o < n; o++) { const d = Math.abs(mapTime(e, o) - s); if (d < bd) { bd = d; best = o; } }
  return best;
}

// ---------- timing operations (each mutates e) ----------
export function addTimeKey(e, o) {
  o = Math.round(o);
  const K = e.keys;
  if (K.some((k) => Math.round(k.o) === o)) return K.findIndex((k) => Math.round(k.o) === o);
  const i = K.findIndex((k) => k.o > o);
  if (i <= 0) return -1;
  K.splice(i, 0, { o, s: mapTime(e, o), ease: K[i - 1].ease });
  return i;
}
export function moveKey(e, i, o) {
  const K = e.keys;
  if (i <= 0) return;
  const lo = K[i - 1].o + 1;
  const hi = i < K.length - 1 ? K[i + 1].o - 1 : Infinity;
  const no = Math.round(Math.min(hi, Math.max(lo, o)));
  if (i === K.length - 1) K[i].o = no; // moving the end changes the total length
  else K[i].o = no;
}
export function deleteKey(e, i) { if (i > 0 && i < e.keys.length - 1) e.keys.splice(i, 1); }
export function setEase(e, i, ease) { if (e.keys[i]) e.keys[i].ease = ease; }
export function addHold(e, o, n) {
  o = Math.round(o);
  const s = mapTime(e, o);
  let i = addTimeKey(e, o);
  if (i < 0) i = 0;
  const K = e.keys;
  for (let j = i + 1; j < K.length; j++) K[j].o += n;
  K.splice(i + 1, 0, { o: o + n, s, ease: K[i].ease });
  K[i].ease = 'linear';
}
export function scaleSpeed(e, factor) {
  for (const k of e.keys) k.o = Math.round(k.o * factor);
  for (let i = 1; i < e.keys.length; i++) if (e.keys[i].o <= e.keys[i - 1].o) e.keys[i].o = e.keys[i - 1].o + 1;
}
export function trimStart(e, o) {
  const s = mapTime(e, o);
  const K = e.keys.filter((k) => k.o > o);
  const first = { o, s, ease: e.keys[Math.max(0, e.keys.findIndex((k) => k.o > o) - 1)].ease };
  e.keys = [first, ...K].map((k) => ({ ...k, o: k.o - o }));
  if (e.keys.length < 2) e.keys.push({ o: 1, s: s + 1, ease: 'linear' });
}
export function trimEnd(e, o) {
  const s = mapTime(e, o);
  const K = e.keys.filter((k) => k.o < o);
  e.keys = [...K, { o, s, ease: 'linear' }];
}
export function resetTiming(e, n) { e.keys = defaultEdits(n).keys; }
// keep edits valid after the processed take changed length (e.g. new frame rate)
export function rescaleEdits(e, ratio) {
  for (const k of e.keys) { k.o = Math.round(k.o * ratio); k.s *= ratio; }
  for (const p of e.poseKeys) { p.s *= ratio; p.falloff = Math.round(p.falloff * ratio); }
  for (const l of e.locks) { l.s0 *= ratio; l.s1 *= ratio; }
  for (const r of e.rootKeys || []) { r.s *= ratio; r.falloff = Math.round(r.falloff * ratio); }
}

// ---------- joint keys (additive layer on top of the capture) ----------
const eulerQ = ([x, y, z]) => q.mul(q.mul(q.axisAngle([0, 1, 0], y * DEG), q.axisAngle([1, 0, 0], x * DEG)), q.axisAngle([0, 0, 1], z * DEG));
export function quatToEulerYXZ(a) {
  const [x, y, z, w] = a;
  const m13 = 2 * (x * z + y * w), m23 = 2 * (y * z - x * w), m33 = 1 - 2 * (x * x + y * y);
  const m21 = 2 * (x * y + z * w), m22 = 1 - 2 * (x * x + z * z), m11 = 1 - 2 * (y * y + z * z), m12 = 2 * (x * y - z * w);
  const ex = Math.asin(Math.max(-1, Math.min(1, -m23)));
  let ey, ez;
  if (Math.abs(m23) < 0.9999999) { ey = Math.atan2(m13, m33); ez = Math.atan2(m21, m22); }
  else { ey = Math.atan2(-(2 * (x * z - y * w)), m11); ez = 0; void m12; }
  return [ex / D, ey / D, ez / D];
}
export function layerAt(e, bone, s) {
  const K = e.poseKeys.filter((k) => k.bone === bone).sort((a, b) => a.s - b.s);
  if (!K.length) return null;
  const qa = (k) => eulerQ(k.rot);
  if (s <= K[0].s) {
    const k = K[0], w = k.falloff > 0 ? smooth(1 - (k.s - s) / k.falloff) : (s === k.s ? 1 : 0);
    return w > 0 ? q.slerp(q.id(), qa(k), w) : null;
  }
  const L = K[K.length - 1];
  if (s >= L.s) {
    const w = L.falloff > 0 ? smooth(1 - (s - L.s) / L.falloff) : (s === L.s ? 1 : 0);
    return w > 0 ? q.slerp(q.id(), qa(L), w) : null;
  }
  for (let i = 0; i < K.length - 1; i++) {
    if (s >= K[i].s && s <= K[i + 1].s) return q.slerp(qa(K[i]), qa(K[i + 1]), smooth((s - K[i].s) / (K[i + 1].s - K[i].s || 1)));
  }
  return null;
}
// set (or create) the key for bone at source frame s
export function setPoseKey(e, bone, s, rot, falloff) {
  let k = e.poseKeys.find((p) => p.bone === bone && Math.abs(p.s - s) < 0.5);
  if (!k) { k = { bone, s, rot: [0, 0, 0], falloff }; e.poseKeys.push(k); }
  k.rot = rot.map((x) => Math.round(x * 10) / 10);
  k.falloff = falloff;
  return k; // k.len (squash & stretch) is kept as it is
}
export function poseKeyAt(e, bone, s) { return e.poseKeys.find((p) => p.bone === bone && Math.abs(p.s - s) < 0.5) || null; }
export function deletePoseKey(e, bone, s) { e.poseKeys = e.poseKeys.filter((p) => !(p.bone === bone && Math.abs(p.s - s) < 0.5)); }

// ---------- position keys for the whole body (moves the hips; used for rotoscoping) ----------
export function rootAt(e, s) {
  const K = (e.rootKeys || []).slice().sort((a, b) => a.s - b.s);
  if (!K.length) return [0, 0, 0];
  const fade = (k, dist) => (k.falloff > 0 ? smooth(1 - dist / k.falloff) : (dist === 0 ? 1 : 0));
  if (s <= K[0].s) return v.scale(K[0].pos, fade(K[0], K[0].s - s));
  const L = K[K.length - 1];
  if (s >= L.s) return v.scale(L.pos, fade(L, s - L.s));
  for (let i = 0; i < K.length - 1; i++) {
    if (s >= K[i].s && s <= K[i + 1].s) return v.lerp(K[i].pos, K[i + 1].pos, smooth((s - K[i].s) / (K[i + 1].s - K[i].s || 1)));
  }
  return [0, 0, 0];
}
export function setRootKey(e, s, pos, falloff) {
  e.rootKeys ||= [];
  let k = e.rootKeys.find((p) => Math.abs(p.s - s) < 0.5);
  if (!k) { k = { s, pos: [0, 0, 0], falloff }; e.rootKeys.push(k); }
  k.pos = pos.map((x) => Math.round(x * 1000) / 1000);
  k.falloff = falloff;
}
export function deleteRootKey(e, s) { e.rootKeys = (e.rootKeys || []).filter((p) => Math.abs(p.s - s) >= 0.5); }
export const rootKeyAt = (e, s) => (e.rootKeys || []).find((p) => Math.abs(p.s - s) < 0.5) || null;

// ---------- evaluation ----------
function sampleBase(S, s) {
  const N = S.world.length;
  const c = Math.min(N - 1, Math.max(0, s));
  const i = Math.min(N - 2, Math.floor(c)), u = N > 1 ? c - i : 0;
  const j = Math.min(N - 1, i + 1);
  const W = S.world[i].map((qa, b) => q.slerp(qa, S.world[j][b], u));
  const root = v.lerp(S.roots[i], S.roots[j], u);
  return { W, root, i: u < 0.5 ? i : j };
}
function applyLayer(e, W, s, sk) {
  if (!e.poseKeys.length) return W;
  const out = new Array(W.length);
  sk.bones.forEach(([name, parent], b) => {
    const pb = parent ? sk.index[parent] : -1;
    let local = parent ? q.mul(q.inv(W[pb]), W[b]) : W[b];
    const d = layerAt(e, name, s);
    if (d) local = q.mul(local, d);
    out[b] = parent ? q.mul(out[pb], local) : local;
  });
  return out;
}
// squash & stretch: length factor of a bone at source frame s (1 = normal)
export function lenAt(e, bone, s) {
  const K = e.poseKeys.filter((k) => k.bone === bone && k.len !== undefined && k.len !== 1).length
    ? e.poseKeys.filter((k) => k.bone === bone).sort((a, b) => a.s - b.s) : null;
  if (!K) return 1;
  const L = (k) => (k.len ?? 1);
  const fade = (k, dist) => (k.falloff > 0 ? smooth(1 - dist / k.falloff) : (dist === 0 ? 1 : 0));
  if (s <= K[0].s) return 1 + (L(K[0]) - 1) * fade(K[0], K[0].s - s);
  const Z = K[K.length - 1];
  if (s >= Z.s) return 1 + (L(Z) - 1) * fade(Z, s - Z.s);
  for (let i = 0; i < K.length - 1; i++) if (s >= K[i].s && s <= K[i + 1].s) return L(K[i]) + (L(K[i + 1]) - L(K[i])) * smooth((s - K[i].s) / (K[i + 1].s - K[i].s || 1));
  return 1;
}
export function setLenKey(e, bone, s, len, falloff) {
  let k = e.poseKeys.find((p) => p.bone === bone && Math.abs(p.s - s) < 0.5);
  if (!k) {
    const lq = layerAt(e, bone, s);
    k = { bone, s, rot: lq ? quatToEulerYXZ(lq).map((x) => Math.round(x * 10) / 10) : [0, 0, 0], falloff };
    e.poseKeys.push(k);
  }
  k.len = Math.round(Math.max(0.2, Math.min(4, len)) * 1000) / 1000;
}
const hasStretch = (e) => e.poseKeys.some((k) => k.len !== undefined && k.len !== 1);
function lensAt(e, s, sk) { return sk.bones.map(([n]) => lenAt(e, n, s)); }

function poseAt(S, e, s) {
  const sk = skelOf(S);
  const b = sampleBase(S, s);
  return { W: applyLayer(e, b.W, s, sk), root: v.add(b.root, rootAt(e, s)), i: b.i, lens: hasStretch(e) ? lensAt(e, s, sk) : null };
}

// ---------- what each joint does, per skeleton ----------
// Joint ids are bone names, or 'end:Bone' for tips (head top, hand, toes).
const HUMAN_DRAG = {
  Hips: { move: true }, Spine: { move: true }, LeftUpLeg: { move: true }, RightUpLeg: { move: true },
  Spine1: { rotate: 'Spine' }, Neck: { rotate: 'Spine1' }, Head: { rotate: 'Neck' }, 'end:Head': { rotate: 'Head' },
  LeftArm: { rotate: 'Spine1' }, RightArm: { rotate: 'Spine1' },
  LeftForeArm: { mid: 'LA' }, RightForeArm: { mid: 'RA' }, LeftHand: { end: 'LA' }, RightHand: { end: 'RA' },
  'end:LeftHand': { rotate: 'LeftHand' }, 'end:RightHand': { rotate: 'RightHand' },
  LeftLeg: { mid: 'LL' }, RightLeg: { mid: 'RL' }, LeftFoot: { end: 'LL' }, RightFoot: { end: 'RL' },
  LeftToeBase: { rotate: 'LeftFoot' }, RightToeBase: { rotate: 'RightFoot' }, 'end:LeftToeBase': { rotate: 'LeftFoot' }, 'end:RightToeBase': { rotate: 'RightFoot' },
  Prop: { rotate: 'Prop' }, 'end:Prop': { rotate: 'Prop' },
};
// fingers: dragging a joint turns the bone that leads up to it (the knuckle turns the hand)
for (const side of ['Left', 'Right']) {
  for (const fg of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
    const b = (j) => `${side}Hand${fg}${j}`;
    HUMAN_DRAG[b(1)] = { rotate: `${side}Hand` };
    HUMAN_DRAG[b(2)] = { rotate: b(1) };
    HUMAN_DRAG[b(3)] = { rotate: b(2) };
    HUMAN_DRAG['end:' + b(3)] = { rotate: b(3) };
  }
}
const HUMAN_RIG = {
  drag: HUMAN_DRAG,
  chains: { LA: { ...ARMS.L, hint: [0, 0, -1] }, RA: { ...ARMS.R, hint: [0, 0, -1] }, LL: { ...LEGS.L, hint: [0, 0, 1] }, RL: { ...LEGS.R, hint: [0, 0, 1] } },
  legs: ['LL', 'RL'],
  locks: LOCK_PARTS,
};
const rigOf = (sk) => sk.rig || HUMAN_RIG;
export function lockParts(S) { return rigOf(skelOf(S)).locks; }

// Edited skeleton take (body / upper body / animal).
export function applyEdits(S, e) {
  const sk = skelOf(S), rig = rigOf(sk), I = sk.index;
  const M = outCount(e);
  const world = [], roots = [], frames = [], src = [];
  const stretch = hasStretch(e);
  const lens = stretch ? [] : null;
  for (let o = 0; o < M; o++) {
    const s = mapTime(e, o);
    const p = poseAt(S, e, s);
    world.push(p.W); roots.push(p.root); frames.push(S.frames ? S.frames[p.i] : null); src.push(s);
    if (stretch) lens.push(p.lens);
  }
  // locks: keep a hand or foot where it was at the start of the lock
  const BL = 3;
  for (const lk of e.locks) {
    const chain = rig.locks[lk.part];
    if (!chain) continue;
    const start = poseAt(S, e, lk.s0);
    const ie = I[chain.end];
    const target = fk(start.W, S.offsets, start.root, start.lens, sk)[ie];
    const endRots = sk.desc[chain.end].map((n) => start.W[I[n]]);
    for (let o = 0; o < M; o++) {
      const s = src[o];
      const w = s < lk.s0 ? 1 - (lk.s0 - s) / (BL + 1) : s > lk.s1 ? 1 - (s - lk.s1) / (BL + 1) : 1;
      if (w <= 0) continue;
      const ww = smooth(w);
      const W = world[o];
      const cur = fk(W, S.offsets, roots[o], lens ? lens[o] : null, sk)[ie];
      const hint = q.rotate(W[I[sk.root]], chain.hint || [0, 0, 1]);
      twoBoneIK(W, S.offsets, roots[o], chain, v.lerp(cur, target, ww), hint, sk);
      sk.desc[chain.end].forEach((n, k) => { W[I[n]] = q.slerp(W[I[n]], endRots[k], ww); });
    }
  }
  holdProp(S, world, roots);
  let hands = null;
  if (S.hands) {
    hands = new Float32Array(M * 126);
    const N = S.hands.length / 126;
    for (let o = 0; o < M; o++) {
      const s = Math.min(N - 1, Math.max(0, src[o])), i = Math.min(N - 2, Math.floor(s)), u = s - i, j = Math.min(N - 1, i + 1);
      for (let c = 0; c < 126; c++) hands[o * 126 + c] = S.hands[i * 126 + c] + (S.hands[j * 126 + c] - S.hands[i * 126 + c]) * u;
    }
  }
  return { ...S, world, roots, frames, hands, src, lens, edited: true };
}

// Retime plain channels (face values, hands) – width numbers per frame.
export function retimeChannels(data, width, e) {
  const M = outCount(e), N = data.length / width;
  const out = new Float32Array(M * width);
  for (let o = 0; o < M; o++) {
    const s = Math.min(N - 1, Math.max(0, mapTime(e, o))), i = Math.min(N - 2, Math.floor(s)), u = s - i, j = Math.min(N - 1, i + 1);
    for (let c = 0; c < width; c++) out[o * width + c] = data[i * width + c] + (data[j * width + c] - data[i * width + c]) * u;
  }
  return out;
}

// ---------- moving joints directly (IK-style) ----------
function rotateSubtree(sk, W, name, R) { for (const n of sk.desc[name]) W[sk.index[n]] = q.mul(R, W[sk.index[n]]); }

// Write pose keys so that the listed bones get exactly the world rotations in Wnew.
export function keysFromWorld(S, e, s, Wnew, bones, falloff) {
  const sk = skelOf(S);
  const base = sampleBase(S, s).W;
  for (const name of bones) {
    const b = sk.index[name], parent = sk.bones[b][1];
    let d;
    if (parent) {
      const pb = sk.index[parent];
      d = q.mul(q.inv(q.mul(q.inv(base[pb]), base[b])), q.mul(q.inv(Wnew[pb]), Wnew[b]));
    } else d = q.mul(q.inv(base[b]), Wnew[b]);
    setPoseKey(e, name, s, quatToEulerYXZ(q.norm(d)), falloff);
  }
}

// which bone the sliders should show when a joint is grabbed
export function boneForJoint(id, S) {
  const rig = rigOf(skelOf(S));
  const d = rig.drag[id]; if (!d) return null;
  if (d.move) return skelOf(S).root;
  if (d.rotate) return d.rotate;
  const c = rig.chains[d.mid || d.end];
  return d.mid ? c.up : c.end;
}

// Squash & stretch: the bone that ends at the joint turns towards the target and changes length to reach it.
export function stretchJoint(S, E, e, o, s, id, jointPos, target, falloff, mode = '') {
  const sk = skelOf(S), rig = rigOf(sk);
  const W = E.world[o].slice(), root = E.roots[o], lens = E.lens ? E.lens[o] : null;
  const pos = fk(W, S.offsets, root, lens, sk);
  let bone, restLen;
  if (id.startsWith('end:')) { bone = id.slice(4); restLen = v.len(S.ends[bone] || [0, 0.05, 0]); }
  else {
    const b = sk.index[id], parent = sk.bones[b]?.[1];
    if (!parent || rig.drag[id]?.move) return dragJoint(S, E, e, o, s, sk.root, jointPos, target, falloff);
    bone = parent; restLen = v.len(S.offsets[id]);
  }
  const base = pos[sk.index[bone]];
  const a = v.sub(jointPos, base), t = v.sub(target, base);
  if (v.len(a) < 1e-5 || v.len(t) < 1e-5 || restLen < 1e-5) return;
  // only the length changes (the bone keeps its direction): how far along the bone the finger is
  const cur = lens ? lens[sk.index[bone]] || 1 : 1;
  let len = Math.max(0.05, v.dot(t, v.norm(a))) / v.len(a) * cur;
  // squash only shortens, stretch only lengthens (from where the bone is now)
  if (mode === 'squash') len = Math.max(0.2, Math.min(cur, len));
  else if (mode === 'stretch') len = Math.min(3, Math.max(cur, len));
  setLenKey(e, bone, s, len, falloff);
  return bone;
}

// Turn bone `bone` about its own joint so the point `jointPos` (anywhere below it) moves towards `target` (joint groups).
export function rotateBoneToward(S, E, e, o, s, bone, jointPos, target, falloff) {
  const sk = skelOf(S), I = sk.index;
  if (I[bone] === undefined) return;
  const W = E.world[o].slice(), pos = fk(W, S.offsets, E.roots[o], E.lens ? E.lens[o] : null, sk);
  const base = pos[I[bone]], a = v.sub(jointPos, base), b = v.sub(target, base);
  if (v.len(a) < 1e-5 || v.len(b) < 1e-5) return;
  rotateSubtree(sk, W, bone, q.fromUnitVectors(v.norm(a), v.norm(b)));
  keysFromWorld(S, e, s, W, [bone], falloff);
}

// Move joint `id` to world point `target` on frame o (source frame s). Changes e (keys) in place.
export function dragJoint(S, E, e, o, s, id, jointPos, target, falloff) {
  const sk = skelOf(S), rig = rigOf(sk), I = sk.index;
  const d = rig.drag[id]; if (!d) return;
  const W = E.world[o].slice(), root = E.roots[o];
  const pos = fk(W, S.offsets, root, E.lens ? E.lens[o] : null, sk);
  const fwd = (hint) => q.rotate(W[I[sk.root]], hint || [0, 0, 1]);
  if (d.move) {
    // move the whole body, but keep the feet (paws) where they are (the legs bend)
    const delta = v.sub(target, jointPos);
    setRootKey(e, s, v.add(rootAt(e, s), delta), falloff);
    const newRoot = v.add(root, delta);
    const bones = [];
    for (const k of rig.legs) {
      const leg = rig.chains[k];
      twoBoneIK(W, S.offsets, newRoot, leg, pos[I[leg.end]], fwd(leg.hint), sk);
      bones.push(leg.up, leg.mid, leg.end);
    }
    keysFromWorld(S, e, s, W, bones, falloff);
    return;
  }
  if (d.rotate) {
    const base = pos[I[d.rotate]];
    const a = v.sub(jointPos, base), b = v.sub(target, base);
    if (v.len(a) < 1e-5 || v.len(b) < 1e-5) return;
    rotateSubtree(sk, W, d.rotate, q.fromUnitVectors(v.norm(a), v.norm(b)));
    keysFromWorld(S, e, s, W, [d.rotate], falloff);
    return;
  }
  const chain = rig.chains[d.mid || d.end];
  const iu = I[chain.up], im = I[chain.mid], ie = I[chain.end];
  const bones = [chain.up, chain.mid, chain.end];
  if (d.end) {
    twoBoneIK(W, S.offsets, root, chain, target, fwd(chain.hint), sk);
  } else {
    // move the elbow / knee, keeping the hand / foot where it is
    const A = pos[iu], K = pos[im], Ep = pos[ie];
    const l1 = v.len(v.sub(K, A)), l2 = v.len(v.sub(Ep, K));
    const AE = v.sub(Ep, A);
    const dd = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, v.len(AE)));
    const dir = v.norm(AE);
    let pole = v.perp(v.sub(target, A), dir);
    if (v.len(pole) < 1e-5) return;
    pole = v.norm(pole);
    const aa = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - aa * aa));
    const K2 = v.add(A, v.add(v.scale(dir, aa), v.scale(pole, h)));
    const endRots = sk.desc[chain.end].map((n) => W[I[n]]);
    const r1 = q.fromUnitVectors(v.norm(v.sub(K, A)), v.norm(v.sub(K2, A)));
    rotateSubtree(sk, W, chain.up, r1);
    const E1 = v.add(K2, q.rotate(r1, v.sub(Ep, K)));
    const r2 = q.fromUnitVectors(v.norm(v.sub(E1, K2)), v.norm(v.sub(v.add(A, v.scale(dir, dd)), K2)));
    rotateSubtree(sk, W, chain.mid, r2);
    sk.desc[chain.end].forEach((n, k) => { W[I[n]] = endRots[k]; });
  }
  keysFromWorld(S, e, s, W, bones, falloff);
}

// ---------- flat (2D) figure ----------
// Presses the edited skeleton into the picture plane. Every bone keeps its full length and only turns
// around the axis towards the camera; the left side sits a little in front, the right side a little behind
// (layers), which suits cut-out animation in Blender.
const HUMAN_FLAT = {
  Hips: 'Spine', Spine: 'Spine1', Spine1: 'Neck', Neck: 'Head', Head: 'end:Head',
  LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', LeftHand: 'end:LeftHand',
  RightArm: 'RightForeArm', RightForeArm: 'RightHand', RightHand: 'end:RightHand',
  LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot',
  Prop: 'end:Prop',
};
const rotZ = (a) => q.axisAngle([0, 0, 1], a);
export function flatten(S, layer = 0.06) {
  const sk = skelOf(S), I = sk.index;
  // generic rule: each bone points at its first child (or its tip)
  const FLAT = sk.human ? HUMAN_FLAT : Object.fromEntries(sk.bones.map(([n]) => [n, sk.children[n] ? sk.children[n][0] : 'end:' + n]));
  const offsets = { ...S.offsets };
  for (const [n] of sk.bones) {
    const o = offsets[n]; if (!o) continue;
    // limbs straight off the trunk get a layer: left in front, right behind
    const par = sk.bones[I[n]][1];
    if (sk.human && par && (n.startsWith('Left') || n.startsWith('Right')) && !(par.startsWith('Left') || par.startsWith('Right'))) {
      offsets[n] = [o[0], o[1], n.startsWith('Left') ? layer : -layer];
    }
  }
  const restAng = {};
  for (const [b, c] of Object.entries(FLAT)) {
    if (I[b] === undefined) continue;
    const o = c.startsWith('end:') ? S.ends[c.slice(4)] : S.offsets[c];
    if (!o) continue;
    restAng[b] = Math.atan2(o[1], sk.human ? o[0] : o[2]);
  }
  const prev = {};
  const world = [], roots = [];
  for (let f = 0; f < S.world.length; f++) {
    const W = S.world[f], L = S.lens ? S.lens[f] : null;
    const pos = fk(W, S.offsets, S.roots[f], L, sk);
    const at = (id) => {
      if (!id.startsWith('end:')) return pos[I[id]];
      const n = id.slice(4), i = I[n];
      return v.add(pos[i], q.rotate(W[i], L ? v.scale(S.ends[n], L[i]) : S.ends[n]));
    };
    const F = sk.bones.map(() => q.id());
    for (const [b, c] of Object.entries(FLAT)) {
      if (restAng[b] === undefined) continue;
      const a = at(b), d = v.sub(at(c), a);
      let ang = Math.hypot(d[0], d[1]) > 1e-4 ? Math.atan2(d[1], d[0]) : prev[b];
      if (ang === undefined) ang = restAng[b];
      prev[b] = ang;
      // animals stand side-on: their rest pose points along +Z, so turn them to face the camera's side first
      const sideOn = !sk.human || b === 'Prop'; // rest pose points along +Z: turn it into the picture plane first
      F[I[b]] = sideOn ? q.mul(rotZ(ang - (b === 'Prop' ? 0 : restAng[b])), q.axisAngle([0, 1, 0], Math.PI / 2)) : rotZ(ang - restAng[b]);
    }
    if (sk.human) {
      // feet: sole flat in the picture plane, pointing left or right
      for (const side of ['Left', 'Right']) {
        const fi = I[side + 'Foot'];
        const fw = q.rotate(W[fi], [0, 0, 1]);
        let ang = Math.hypot(fw[0], fw[1]) > 0.05 ? Math.atan2(fw[1], fw[0]) : (prev[side + 'Foot'] ?? 0);
        prev[side + 'Foot'] = ang;
        const right = Math.cos(ang) >= 0;
        const turn = q.axisAngle([0, 1, 0], (right ? 90 : -90) * Math.PI / 180);
        F[fi] = q.mul(rotZ(right ? ang : ang - Math.PI), turn);
        F[I[side + 'ToeBase']] = F[fi];
      }
    }
    world.push(F);
    roots.push([S.roots[f][0], S.roots[f][1], 0]);
  }
  return { ...S, world, roots, offsets, flat: true, unflat: S, frames: null };
}

// world position of a joint in an (edited) skeleton
export function jointWorld(S, o, id) {
  const sk = skelOf(S);
  const W = S.world[o], L = S.lens ? S.lens[o] : null;
  const pos = fk(W, S.offsets, S.roots[o], L, sk);
  if (!id.startsWith('end:')) return pos[sk.index[id]];
  const n = id.slice(4), i = sk.index[n];
  return v.add(pos[i], q.rotate(W[i], L ? v.scale(S.ends[n], L[i]) : S.ends[n]));
}

// ---------- props (stick, sword, golf club …) held in one hand ----------
export const PROPS = { stick: 1.4, sword: 0.95, katana: 1.0, dagger: 0.42, rapier: 1.1, golf: 1.05, bat: 0.85, racket: 0.68, badminton: 0.66, pingpong: 0.26, hockey: 1.5, axe: 0.75, spear: 2.0 };
// Adds a 'Prop' bone to the hand: it follows the hand, and its tip can be dragged like any joint.
// how each prop is held: tilt = degrees the prop leans from the thumb side towards the fingers
// (0 = fist grip like a sword; a racket lies in a handshake grip), two = where the second hand
// holds it with both hands (fraction of its length from the first hand, minus = towards the butt)
export const PROP_HOLD = {
  stick: { two: -0.1 }, sword: { two: -0.11 }, katana: { two: -0.2 }, dagger: { two: -0.25 }, rapier: { tilt: 55, index: [30, 35, 20], two: -0.1 },
  golf: { two: -0.09, both: true }, bat: { two: -0.11 }, racket: { tilt: 45, two: -0.14 }, badminton: { tilt: 45, two: -0.13 },
  pingpong: { tilt: 40, index: [4, 4, 2], two: -0.3 }, hockey: { two: 0.35 }, axe: { two: -0.13 }, spear: { two: 0.3 },
};
// fingers closed round a handle (left hand, degrees; the right hand is the mirror image)
const GRIP = { Index: [64, 81, 39], Middle: [73, 92, 44], Ring: [61, 87, 40], Pinky: [33, 62, 33] };
const GRIP_THUMB = [[13, 22, -24], [-12, 0, -3], [0, 2, -6]];
// the handle's centre line in the hand: near the base of the fingers, a little under the palm (in hand lengths)
const GRIP_AT = [0.978, -0.289, 0];
function gripFingers(W, I, side, hold) {
  const m = side === 'Left' ? 1 : -1;
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  for (const fg of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
    let parent = W[I[side + 'Hand']];
    for (let j = 0; j < 3; j++) {
      let local;
      if (fg === 'Thumb') { const [ay, ax, az] = GRIP_THUMB[j]; local = q.mul(q.mul(q.axisAngle(Y, m * ay * DEG), q.axisAngle(X, ax * DEG)), q.axisAngle(Z, m * az * DEG)); }
      else { const a = (fg === 'Index' && hold.index ? hold.index : GRIP[fg])[j]; local = q.axisAngle(Z, -m * a * DEG); }
      const b = I[`${side}Hand${fg}${j + 1}`]; if (b === undefined) break;
      parent = W[b] = q.mul(parent, local);
    }
  }
}
// both hands: the other hand closes round the prop further along it (the arm follows with IK)
function secondHand(sk, W, offsets, root, prop) {
  const I = sk.index, hold = PROP_HOLD[prop.kind] || {};
  const h = prop.handLen, R2 = q.mul(W[I.RightHand], q.axisAngle([0, 0, 1], Math.PI));
  const along = [0, 0, (hold.two ?? -0.1) * prop.len], g2 = [GRIP_AT[0] * h, GRIP_AT[1] * h, 0];
  let pos = fk(W, offsets, root, null, sk);
  let wrist = v.sub(v.add(pos[I.Prop], q.rotate(W[I.Prop], along)), q.rotate(R2, g2));
  // too far for the other arm: the holding hand comes in towards it, so both hands are on the prop
  const reach = 0.97 * (v.len(offsets.LeftForeArm) + v.len(offsets.LeftHand));
  const toW = v.sub(wrist, pos[I.LeftArm]), far = v.len(toW) - reach;
  if (far > 0) {
    const shift = v.scale(v.norm(toW), -far);
    twoBoneIK(W, offsets, root, ARMS.R, v.add(pos[I.RightHand], shift), q.rotate(W[I[sk.root]], [0, 0, -1]), sk);
    pos = fk(W, offsets, root, null, sk);
    wrist = v.sub(v.add(pos[I.Prop], q.rotate(W[I.Prop], along)), q.rotate(R2, g2));
  }
  twoBoneIK(W, offsets, root, ARMS.L, wrist, q.rotate(W[I[sk.root]], [0, 0, -1]), sk);
  W[I.LeftHand] = R2;
  gripFingers(W, I, 'Left', {});
}
export function holdProp(S, world, roots) {
  if (!S.prop || S.prop.hand !== 'B') return;
  const sk = skelOf(S);
  world.forEach((W, o) => secondHand(sk, W, S.offsets, roots[o], S.prop));
}
export function addProp(S, prop) {
  if (!prop || !PROPS[prop.kind] || skelOf(S) !== HUMAN) return S;
  const left = prop.hand === 'L', side = left ? 'Left' : 'Right', hand = side + 'Hand', sgn = left ? 1 : -1;
  const hold = PROP_HOLD[prop.kind] || {};
  const len = PROPS[prop.kind] * (prop.scale || 1);
  const skel = makeSkel([...HUMAN.bones, ['Prop', hand]], {
    id: 'human+prop', human: true,
    rig: { ...HUMAN_RIG, drag: { ...HUMAN_DRAG, Prop: { end: left ? 'LA' : 'RA' } } },
  });
  const I = skel.index, hi = I[hand];
  const handLen = (S.measures && S.measures.hand) || 0.08;
  // swords, rackets, clubs, bats and axes point backwards out of the hand; knives, staffs and spears forwards
  let tilt = q.axisAngle([0, 1, 0], -sgn * (hold.tilt || 0) * DEG);
  if (BACKWARD.has(prop.kind)) tilt = q.mul(q.axisAngle([1, 0, 0], Math.PI), tilt);
  // the prop's side (axe blade, hockey blade, club face …) faces the way the knuckles point, i.e. where you strike
  if (!left) tilt = q.mul(tilt, q.axisAngle([0, 0, 1], Math.PI));
  const P = { ...prop, len, handLen };
  const out = {
    ...S, skel,
    offsets: { ...S.offsets, Prop: [sgn * GRIP_AT[0] * handLen, GRIP_AT[1] * handLen, 0] },
    ends: { ...S.ends, Prop: [0, 0, len] },
    prop: P,
  };
  out.world = S.world.map((W0, o) => {
    const W = [...W0, null];
    gripFingers(W, I, side, hold);
    W[I.Prop] = q.mul(W[hi], tilt);
    if (prop.hand === 'B') secondHand(skel, W, out.offsets, S.roots[o], P);
    return W;
  });
  return out;
}

// ---------- moving, copying and pasting whole poses ----------
// move every key at source frame s (one bone, or all bones and the body position) to source frame s2
export function movePoseKeys(e, s, s2, bone = null) {
  const at = (k) => Math.abs(k.s - s) < 0.5 && (!bone || k.bone === bone);
  const moving = e.poseKeys.filter(at);
  const bones = new Set(moving.map((k) => k.bone));
  e.poseKeys = e.poseKeys.filter((k) => at(k) || !(bones.has(k.bone) && Math.abs(k.s - s2) < 0.5));
  for (const k of moving) k.s = s2;
  if (!bone) {
    const r = (e.rootKeys || []).filter((k) => Math.abs(k.s - s) < 0.5);
    if (r.length) { e.rootKeys = e.rootKeys.filter((k) => r.includes(k) || Math.abs(k.s - s2) >= 0.5); for (const k of r) k.s = s2; }
  }
}
export function deletePoseKeysAt(e, s, bone = null) {
  e.poseKeys = e.poseKeys.filter((k) => !(Math.abs(k.s - s) < 0.5 && (!bone || k.bone === bone)));
  if (!bone) e.rootKeys = (e.rootKeys || []).filter((k) => Math.abs(k.s - s) >= 0.5);
}
// the whole pose (rotations, body position, lengths) on output frame o of the edited take
export function copyPose(E, o) {
  const sk = skelOf(E);
  return { skel: sk.id, n: sk.bones.length, W: E.world[o].slice(), root: E.roots[o].slice(), lens: E.lens ? E.lens[o].slice() : null };
}
// make output frame o (source frame s) show the copied pose, with keys for every bone
export function pastePose(S, E, e, o, s, clip, falloff) {
  const sk = skelOf(S);
  if (!clip || clip.skel !== sk.id || clip.n !== sk.bones.length) return false;
  keysFromWorld(S, e, s, clip.W, sk.bones.map(([n]) => n), falloff);
  const cur = E.roots[o];
  setRootKey(e, s, v.add(rootAt(e, s), v.sub(clip.root, cur)), falloff);
  sk.bones.forEach(([n], i) => {
    const want = clip.lens ? clip.lens[i] : 1, now = lenAt(e, n, s);
    if (Math.abs(want - now) > 1e-3) setLenKey(e, n, s, want, falloff);
  });
  return true;
}
