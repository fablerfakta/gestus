// Gestus – drive a character's own rig (Tripo, Meshy, Mixamo …) with the captured motion.
// The motion is solved on Gestus' inner skeleton; every recognised bone of the character is turned the same way,
// starting from the character's own rest pose (T-pose or A-pose).
import { m4, worldMatrices, rotationOfMatrix } from './glb.js';
import { q, v, skelOf } from './solver.js';

const FINGER = /thumb|index|middle|ring|pinky|little|finger|digit/;
function sideOf(raw) {
  const n = raw.replace(/^.*[:|]/, '');
  if (/^left|left$|(^|[^a-z])l([^a-z]|$)|^l(?=[A-Z_.\s-])|[_.\s-]l$/i.test(n) || /Left/.test(n)) return 'L';
  if (/^right|right$|(^|[^a-z])r([^a-z]|$)|^r(?=[A-Z_.\s-])|[_.\s-]r$/i.test(n) || /Right/.test(n)) return 'R';
  return 'C';
}
function core(raw) {
  return raw.toLowerCase().replace(/^.*[:|]/, '').replace(/mixamorig|cc_base_|def[-_]|bip0?1|armature/g, '')
    .replace(/left|right/g, '').replace(/(^|[_.\s-])[lr](?=[_.\s-]|$)/g, '$1').replace(/[_.\s-]/g, '');
}
function classify(name) {
  const c = core(name);
  if (FINGER.test(c) || /end$|top$|nub$|tip$/.test(c)) return null;
  if (/toe/.test(c)) return 'toe';
  if (/foot|ankle/.test(c)) return 'foot';
  if (/upleg|upperleg|thigh/.test(c)) return 'thigh';
  if (/lowerleg|calf|shin|knee|^leg\d*$/.test(c)) return 'shin';
  if (/hand|wrist/.test(c)) return 'hand';
  if (/forearm|lowerarm|elbow/.test(c)) return 'forearm';
  if (/upperarm|uparm|^arm\d*$/.test(c)) return 'upperarm';
  if (/shoulder|clavicle|collar/.test(c)) return 'clavicle';
  if (/head/.test(c)) return 'head';
  if (/neck/.test(c)) return 'neck';
  if (/hips|pelvis/.test(c)) return 'hips';
  if (/spine|chest|torso|abdomen|^back/.test(c)) return 'spine';
  return null;
}
const GESTUS_OF = {
  upperarm: 'Arm', forearm: 'ForeArm', hand: 'Hand', thigh: 'UpLeg', shin: 'Leg', foot: 'Foot', toe: 'ToeBase',
};

// Find the character's bones. Returns { map: {GestusBone: nodeIndex}, spines: [nodeIndex…], found, total }.
export function mapRig(model) {
  const joints = new Set(); model.skins.forEach((s) => s.joints.forEach((j) => joints.add(j)));
  const depth = (i) => { let d = 0; while (model.nodes[i].parent >= 0) { i = model.nodes[i].parent; d++; } return d; };
  const cand = {};
  for (const i of joints) {
    const n = model.nodes[i], cls = classify(n.name); if (!cls) continue;
    const side = sideOf(n.name);
    const key = ['hips', 'spine', 'neck', 'head'].includes(cls) ? cls : side + cls;
    (cand[key] ||= []).push(i);
  }
  for (const k of Object.keys(cand)) cand[k].sort((a, b) => depth(a) - depth(b));
  const map = {};
  const first = (k) => cand[k]?.[0];
  if (first('hips') !== undefined) map.Hips = first('hips');
  const spines = (cand.spine || []).filter((i) => map.Hips === undefined || depth(i) > depth(map.Hips));
  if (spines.length) { map.Spine = spines[0]; map.Spine1 = spines[spines.length - 1]; }
  if (first('neck') !== undefined) map.Neck = first('neck');
  if (first('head') !== undefined) map.Head = first('head');
  for (const s of ['L', 'R']) {
    const side = s === 'L' ? 'Left' : 'Right';
    for (const [cls, g] of Object.entries(GESTUS_OF)) if (first(s + cls) !== undefined) map[side + g] = first(s + cls);
  }
  // no hip bone by name: the joint that both thighs hang from
  if (map.Hips === undefined && map.LeftUpLeg !== undefined) map.Hips = model.nodes[map.LeftUpLeg].parent;
  const total = 17;
  const found = ['Hips', 'Spine1', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'Spine'].filter((k) => map[k] !== undefined).length;
  return { map, spines, found, total };
}

// Everything needed to pose the character from a Gestus skeleton.
export const RIG_BONES = ['Hips', 'Spine', 'Spine1', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
// opts: { map: {GestusBone: nodeIndex or -1 (none)}, facing: 'auto' | 'front' | 'back', rootScale: 1 }
export function prepareRig(model, S, opts = {}) {
  const auto = mapRig(model);
  const map = { ...auto.map };
  for (const [b, ni] of Object.entries(opts.map || {})) { if (ni === -1 || ni === null) delete map[b]; else if (model.nodes[ni]) map[b] = ni; }
  // spine bones between the lower and the upper spine bone follow a blend of the two
  let spines = auto.spines;
  if (map.Spine !== undefined && map.Spine1 !== undefined) {
    const chain = []; let i = map.Spine1;
    while (i >= 0 && i !== map.Spine) { chain.unshift(i); i = model.nodes[i].parent; }
    spines = i === map.Spine ? [map.Spine, ...chain] : [map.Spine, map.Spine1];
  }
  const found = ['Hips', 'Spine1', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'Spine'].filter((k) => map[k] !== undefined).length, total = 17;
  const rest = worldMatrices(model);
  const restRot = rest.map((m) => rotationOfMatrix(m));
  const pos = rest.map((m) => [m[12], m[13], m[14]]);
  // a character facing -Z: turn the motion round to match it
  const autoFlip = map.LeftArm !== undefined && map.RightArm !== undefined && pos[map.LeftArm][0] < pos[map.RightArm][0];
  const flip = opts.facing === 'back' ? true : opts.facing === 'front' ? false : autoFlip;
  const Y = flip ? [0, 1, 0, 0] : [0, 0, 0, 1];
  // the Gestus bone a character bone follows, and the bone it points at (for the rest direction)
  const CHILD = { Hips: 'Spine', Spine: 'Spine1', Spine1: 'Neck', Neck: 'Head', LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', RightArm: 'RightForeArm', RightForeArm: 'RightHand',
    LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', LeftFoot: 'LeftToeBase', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot', RightFoot: 'RightToeBase' };
  const off = S.offsets, ends = S.ends;
  const gestusDir = (b) => {
    const c = CHILD[b];
    let d = c && off[c] ? off[c] : ends[b] || (b.endsWith('Hand') ? [b.startsWith('Left') ? 1 : -1, 0, 0] : [0, 1, 0]);
    if (b === 'Hips') d = [0, 1, 0];
    return q.rotate(Y, v.norm(d));
  };
  const charDir = (b, ni) => {
    const c = CHILD[b];
    let to = c && map[c] !== undefined ? pos[map[c]] : null;
    if (!to) {
      // a hand points at the middle of its fingers; other end bones at their first child
      const kids = model.nodes[ni].children;
      if (b.endsWith('Hand') && kids.length) to = v.scale(kids.reduce((a, kk) => v.add(a, pos[kk]), [0, 0, 0]), 1 / kids.length);
      else if (kids.length) to = pos[kids[0]];
    }
    if (!to || v.len(v.sub(to, pos[ni])) < 1e-6) return null;
    return v.norm(v.sub(to, pos[ni]));
  };
  // per mapped bone: char world = (Y·W·Y⁻¹) · align · charRest
  const bones = [];
  for (const [b, ni] of Object.entries(map)) {
    const cd = charDir(b, ni), gd = gestusDir(b);
    const align = cd ? q.fromUnitVectors(cd, gd) : [0, 0, 0, 1];
    bones.push({ b, ni, align });
  }
  // spine bones between Spine and Spine1 follow a blend of the two
  const mids = spines.slice(1, -1).map((ni, k, arr) => ({ ni, t: (k + 1) / (arr.length + 1) }));
  const hipRestY = (map.Hips !== undefined ? pos[map.Hips][1] : 1) || 1;
  const legs = S.measures ? (S.measures.thigh || 0) + (S.measures.shin || 0) + (S.measures.ankle || 0) : 0;
  const gestusHipY = legs > 0.3 ? legs : 0.9;
  const kBody = hipRestY / gestusHipY; // character meters per Gestus meter
  const k = kBody;
  const rootScale = opts.rootScale ?? 1;
  return { model, map, auto: auto.map, bones, mids, restRot, rest, pos, flip, autoFlip, Y, k, rootScale, found, total, gIndex: skelOf(S).index, hipRest: map.Hips !== undefined ? pos[map.Hips] : [0, hipRestY, 0] };
}

// Pose for one frame: local rotations and the hip translation, in the model's node space.
export function poseCharacter(R, W, root) {
  const { model, map, bones, mids, restRot, Y, k } = R;
  const Yi = q.inv(Y);
  const toChar = (qa) => q.mul(q.mul(Y, qa), Yi);
  const worldRot = new Array(model.nodes.length);
  const want = {};
  for (const { b, ni, align } of bones) {
    const gi = R.gIndex?.[b];
    const Wb = W[gi];
    if (!Wb) continue;
    want[ni] = q.norm(q.mul(q.mul(toChar(Wb), align), restRot[ni]));
  }
  if (mids.length && map.Spine !== undefined && map.Spine1 !== undefined && want[map.Spine] && want[map.Spine1]) {
    const a = q.mul(want[map.Spine], q.inv(restRot[map.Spine])), c = q.mul(want[map.Spine1], q.inv(restRot[map.Spine1]));
    for (const { ni, t } of mids) want[ni] = q.mul(q.slerp(a, c, t), restRot[ni]);
  }
  const rot = {};
  for (const i of model.order) {
    const n = model.nodes[i];
    const parentWorld = n.parent >= 0 ? worldRot[n.parent] : [0, 0, 0, 1];
    if (want[i]) { worldRot[i] = want[i]; rot[i] = q.norm(q.mul(q.inv(parentWorld), want[i])); }
    else worldRot[i] = q.mul(parentWorld, n.r);
  }
  // the hips move like the captured hips, scaled to the character's size
  const trans = {};
  if (map.Hips !== undefined) {
    const p = q.rotate(Y, root);
    // height follows the character's size; moving around can be scaled (root motion)
    const rs = R.rootScale ?? 1;
    const target = [R.hipRest[0] + p[0] * k * rs, R.hipRest[1] + (p[1] * k - R.hipRest[1]) * rs, R.hipRest[2] + p[2] * k * rs];
    const n = model.nodes[map.Hips];
    if (n.parent >= 0) {
      // into the parent's space (parents keep their rest pose)
      const PW = worldMatrices(model, rot)[n.parent];
      trans[map.Hips] = m4.apply(m4.invert(PW), target);
    } else trans[map.Hips] = target;
  }
  return { rot, trans };
}

// World positions of the character's joints that match Gestus joints (for picking and dragging).
export function charJoints(R, Wm) {
  const out = [];
  for (const [b, ni] of Object.entries(R.map)) out.push({ id: b, w: [Wm[ni][12], Wm[ni][13], Wm[ni][14]] });
  return out;
}
