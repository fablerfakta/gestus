// Gestus – four-legged rig (cat, dog, horse) for rotoscoping animals.
// Animals can't be tracked by the camera models, so the rig is posed by hand over the video
// (drag joints, keyframes, timing) and exported as BVH.
import { makeSkel, q, v, fk, twoBoneIK } from './solver.js';

const BONES = [
  ['Hips', null],
  ['Spine', 'Hips'], ['Chest', 'Spine'], ['Neck', 'Chest'], ['Head', 'Neck'],
  ['Tail1', 'Hips'], ['Tail2', 'Tail1'], ['Tail3', 'Tail2'],
  ['LeftUpperArm', 'Chest'], ['LeftForeArm', 'LeftUpperArm'], ['LeftPastern', 'LeftForeArm'], ['LeftFrontPaw', 'LeftPastern'],
  ['RightUpperArm', 'Chest'], ['RightForeArm', 'RightUpperArm'], ['RightPastern', 'RightForeArm'], ['RightFrontPaw', 'RightPastern'],
  ['LeftThigh', 'Hips'], ['LeftShin', 'LeftThigh'], ['LeftHock', 'LeftShin'], ['LeftHindPaw', 'LeftHock'],
  ['RightThigh', 'Hips'], ['RightShin', 'RightThigh'], ['RightHock', 'RightShin'], ['RightHindPaw', 'RightHock'],
];

// sizes in meters
export const ANIMALS = {
  cat: { body: 0.3, u: 0.09, f: 0.1, p: 0.045, pb: 0.02, t: 0.11, sh: 0.12, m: 0.075, neck: 0.07, head: 0.09, tail: 0.3, sw: 0.04, hw: 0.04, toe: 0.03, w: 0.5 },
  dog: { body: 0.6, u: 0.16, f: 0.17, p: 0.07, pb: 0.03, t: 0.18, sh: 0.19, m: 0.1, neck: 0.16, head: 0.2, tail: 0.32, sw: 0.07, hw: 0.065, toe: 0.05, w: 1 },
  horse: { body: 1.05, u: 0.38, f: 0.45, p: 0.28, pb: 0.07, t: 0.5, sh: 0.48, m: 0.36, neck: 0.75, head: 0.55, tail: 0.6, sw: 0.18, hw: 0.17, toe: 0.09, w: 2.2 },
};

function offsetsFor(a) {
  const hindDrop = 0.75 * a.t + 0.8 * a.sh + a.m + a.pb;
  const hipsY = hindDrop + 0.02 * a.w;
  const frontDrop = 0.85 * a.u + a.f + a.p + a.pb;
  const chestY = frontDrop + 0.05 * a.w;
  const rise = (chestY - hipsY) / 2;
  const O = {
    Hips: [0, hipsY, -a.body / 2],
    Spine: [0, rise, a.body / 2], Chest: [0, rise, a.body / 2],
    Neck: [0, 0.05 * a.w, 0.06 * a.w], Head: [0, a.neck * 0.75, a.neck * 0.66],
    Tail1: [0, 0.03 * a.w, -0.05 * a.w], Tail2: [0, 0.02 * a.w, -a.tail / 3], Tail3: [0, 0, -a.tail / 3],
  };
  for (const [side, s] of [['Left', 1], ['Right', -1]]) {
    O[side + 'UpperArm'] = [s * a.sw, -0.05 * a.w, 0.01 * a.w];
    O[side + 'ForeArm'] = [0, -0.85 * a.u, -0.5 * a.u];
    O[side + 'Pastern'] = [0, -a.f, 0.02 * a.w];
    O[side + 'FrontPaw'] = [0, -a.p, 0.01 * a.w];
    O[side + 'Thigh'] = [s * a.hw, -0.02 * a.w, 0];
    O[side + 'Shin'] = [0, -0.75 * a.t, 0.65 * a.t];
    O[side + 'Hock'] = [0, -0.8 * a.sh, -0.6 * a.sh];
    O[side + 'HindPaw'] = [0, -a.m, 0.01 * a.w];
  }
  return O;
}
function endsFor(a) {
  return {
    Head: [0, -0.02 * a.w, a.head], Tail3: [0, -0.02 * a.w, -a.tail / 3],
    LeftFrontPaw: [0, -a.pb, a.toe], RightFrontPaw: [0, -a.pb, a.toe],
    LeftHindPaw: [0, -a.pb, a.toe], RightHindPaw: [0, -a.pb, a.toe],
  };
}

const DRAG = { Hips: { move: true }, Spine: { move: true }, Tail1: { move: true }, LeftThigh: { move: true }, RightThigh: { move: true },
  Chest: { rotate: 'Spine' }, Neck: { rotate: 'Chest' }, Head: { rotate: 'Neck' }, 'end:Head': { rotate: 'Head' },
  Tail2: { rotate: 'Tail1' }, Tail3: { rotate: 'Tail2' }, 'end:Tail3': { rotate: 'Tail3' } };
const CHAINS = {};
for (const [side, c] of [['Left', 'L'], ['Right', 'R']]) {
  CHAINS[c + 'F'] = { up: side + 'UpperArm', mid: side + 'ForeArm', end: side + 'Pastern', hint: [0, 0, -1] };
  CHAINS[c + 'H'] = { up: side + 'Thigh', mid: side + 'Shin', end: side + 'Hock', hint: [0, 0, 1] };
  Object.assign(DRAG, {
    [side + 'UpperArm']: { rotate: 'Chest' }, [side + 'ForeArm']: { mid: c + 'F' }, [side + 'Pastern']: { end: c + 'F' },
    [side + 'FrontPaw']: { rotate: side + 'Pastern' }, ['end:' + side + 'FrontPaw']: { rotate: side + 'FrontPaw' },
    [side + 'Shin']: { mid: c + 'H' }, [side + 'Hock']: { end: c + 'H' },
    [side + 'HindPaw']: { rotate: side + 'Hock' }, ['end:' + side + 'HindPaw']: { rotate: side + 'HindPaw' },
  });
}
const RIG = {
  drag: DRAG, chains: CHAINS, legs: ['LF', 'RF', 'LH', 'RH'],
  locks: { LeftFrontPaw: CHAINS.LF, RightFrontPaw: CHAINS.RF, LeftHindPaw: CHAINS.LH, RightHindPaw: CHAINS.RH },
};

function widthsFor(a) {
  const k = a.body / 0.6;
  const W = { Spine: 0.15, Chest: 0.17, Neck: 0.12, Head: 0.08, Tail1: 0.045, Tail2: 0.035, Tail3: 0.028 };
  for (const s of ['Left', 'Right']) Object.assign(W, {
    [s + 'UpperArm']: 0.08, [s + 'ForeArm']: 0.065, [s + 'Pastern']: 0.05, [s + 'FrontPaw']: 0.04,
    [s + 'Thigh']: 0.09, [s + 'Shin']: 0.08, [s + 'Hock']: 0.055, [s + 'HindPaw']: 0.04,
  });
  for (const n of Object.keys(W)) W[n] *= k;
  if (a === ANIMALS.horse) { W.Neck *= 1.3; W.Head *= 1.3; }
  return W;
}

const D = Math.PI / 180;
const rx = (deg) => q.axisAngle([1, 0, 0], deg * D);
const ry = (deg) => q.axisAngle([0, 1, 0], deg * D);
const FACE_RIGHT = ry(90); // stands side-on, facing right in the picture

// Solved animal take: rest pose (or the example walk) for every frame. Same shape as a solved human take.
export function solveAnimal(kind, frameCount, fps, { walk = false } = {}) {
  const a = ANIMALS[kind] || ANIMALS.dog;
  const skel = makeSkel(BONES, { id: 'animal', animal: kind, rig: RIG, widths: widthsFor(a), headR: 0.42 });
  const offsets = offsetsFor(a), ends = endsFor(a);
  const world = [], roots = [];
  const I = skel.index;
  // walk: footfalls in Muybridge's order (hind, then the fore on the same side, a quarter stride apart),
  // each paw planted on the floor while it carries the body and lifted forward in an arc in between
  const restW = BONES.map((_, i) => (i === 0 ? FACE_RIGHT : null));
  BONES.forEach(([, p], i) => { if (p) restW[i] = restW[I[p]]; });
  const root0 = q.rotate(FACE_RIGHT, offsets.Hips);
  const rest = fk(restW, { ...offsets, Hips: [0, 0, 0] }, root0, null, skel);
  const legLen = 0.75 * a.t + 0.8 * a.sh + a.m;
  const S = legLen * 0.55, H = legLen * 0.14, DUTY = 0.65;
  const LEGS = [
    { chain: RIG.chains.RH, foot: 0, flex: 'RightHock', flexDeg: -25 },
    { chain: RIG.chains.RF, foot: 0.25, flex: 'RightPastern', flexDeg: 70 },
    { chain: RIG.chains.LH, foot: 0.5, flex: 'LeftHock', flexDeg: -25 },
    { chain: RIG.chains.LF, foot: 0.75, flex: 'LeftPastern', flexDeg: 70 },
  ];
  const ease = (u) => u * u * (3 - 2 * u);
  for (let f = 0; f < frameCount; f++) {
    const local = {};
    const t = (f / fps) * 2 * Math.PI;
    if (walk) {
      local.Neck = rx(3 * Math.sin(t * 2.6));
      local.Tail1 = q.mul(rx(-25), ry(14 * Math.sin(t * 1.3)));
      local.Tail2 = ry(12 * Math.sin(t * 1.3 - 0.6));
      local.Tail3 = ry(10 * Math.sin(t * 1.3 - 1.2));
    } else {
      local.Tail1 = rx(-20);
    }
    const W = new Array(BONES.length);
    BONES.forEach(([n, p], i) => {
      const l = local[n] || q.id();
      W[i] = p ? q.mul(W[I[p]], l) : q.mul(FACE_RIGHT, l);
    });
    let root = root0;
    if (walk) {
      const ph = (f / fps) * (kind === 'horse' ? 0.9 : 1.3);
      root = v.add(root0, [0, -0.012 * a.w * Math.cos(ph * 4 * Math.PI), 0]);
      for (const L of LEGS) {
        const p = ph - L.foot - Math.floor(ph - L.foot);
        let x, lift = 0, flex = 0;
        if (p < DUTY) x = S * (0.5 - p / DUTY);
        else { const u = (p - DUTY) / (1 - DUTY); x = S * (-0.5 + ease(u)); lift = H * Math.sin(Math.PI * u); flex = Math.sin(Math.PI * u); }
        const target = v.add(rest[I[L.chain.end]], [x, lift, 0]);
        twoBoneIK(W, { ...offsets, Hips: [0, 0, 0] }, root, L.chain, target, q.rotate(FACE_RIGHT, L.chain.hint), skel);
        if (flex) {
          // fold the paw while it swings forward
          const fi = I[L.flex], kids = skel.desc[L.flex].slice(1).map((n) => I[n]);
          const locals = kids.map((k) => q.mul(q.inv(W[I[skel.bones[k][1]]]), W[k]));
          W[fi] = q.mul(W[fi], rx(L.flexDeg * flex));
          kids.forEach((k, j) => { W[k] = q.mul(W[I[skel.bones[k][1]]], locals[j]); });
        }
      }
    }
    world.push(W);
    roots.push(root);
  }
  // stand on the floor: lift or lower the body so the lowest paw touches y = 0
  const O0 = { ...offsets, Hips: [0, 0, 0] };
  for (let f = 0; f < frameCount; f++) {
    const W = world[f];
    const pos = fk(W, O0, roots[f], null, skel);
    let low = Infinity;
    for (const n of ['LeftFrontPaw', 'RightFrontPaw', 'LeftHindPaw', 'RightHindPaw']) {
      const tip = v.add(pos[I[n]], q.rotate(W[I[n]], ends[n]));
      low = Math.min(low, tip[1], pos[I[n]][1]);
    }
    roots[f] = [roots[f][0], roots[f][1] - low, roots[f][2]];
  }
  // frame the animal: how tall and how long it is in the first frame
  const p0 = fk(world[0], { ...offsets, Hips: [0, 0, 0] }, roots[0], null, skel);
  const pts = [...p0, ...Object.keys(ends).map((n) => v.add(p0[I[n]], q.rotate(world[0][I[n]], ends[n])))];
  const top = Math.max(...pts.map((p) => p[1]));
  const len = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]));
  const midX = (Math.max(...pts.map((p) => p[0])) + Math.min(...pts.map((p) => p[0]))) / 2;
  return {
    skel, offsets: { ...offsets, Hips: [0, 0, 0] }, ends, world, roots, frames: null, hands: null,
    measures: {}, animal: kind, fps,
    viewTarget: [midX, top * 0.45, 0], viewZoom: Math.min(3, 1.6 / Math.max(top, len * 0.85)),
  };
}

export const ANIMAL_LABELS = {
  Hips: ['Bäcken', 'Pelvis'], Spine: ['Rygg', 'Back'], Chest: ['Bröstkorg', 'Chest'], Neck: ['Hals', 'Neck'], Head: ['Huvud', 'Head'], 'end:Head': ['Nos', 'Muzzle'],
  Tail1: ['Svansrot', 'Tail base'], Tail2: ['Svans', 'Tail'], Tail3: ['Svansspets', 'Tail tip'], 'end:Tail3': ['Svansspets', 'Tail tip'],
  LeftUpperArm: ['Vänster bog', 'Left shoulder'], RightUpperArm: ['Höger bog', 'Right shoulder'],
  LeftForeArm: ['Vänster armbåge', 'Left elbow'], RightForeArm: ['Höger armbåge', 'Right elbow'],
  LeftPastern: ['Vänster framknä', 'Left wrist'], RightPastern: ['Höger framknä', 'Right wrist'],
  LeftFrontPaw: ['Vänster framtass', 'Left front paw'], RightFrontPaw: ['Höger framtass', 'Right front paw'],
  'end:LeftFrontPaw': ['Vänster framtass', 'Left front paw'], 'end:RightFrontPaw': ['Höger framtass', 'Right front paw'],
  LeftThigh: ['Vänster höft', 'Left hip'], RightThigh: ['Höger höft', 'Right hip'],
  LeftShin: ['Vänster knä', 'Left knee'], RightShin: ['Höger knä', 'Right knee'],
  LeftHock: ['Vänster has', 'Left hock'], RightHock: ['Höger has', 'Right hock'],
  LeftHindPaw: ['Vänster baktass', 'Left hind paw'], RightHindPaw: ['Höger baktass', 'Right hind paw'],
  'end:LeftHindPaw': ['Vänster baktass', 'Left hind paw'], 'end:RightHindPaw': ['Höger baktass', 'Right hind paw'],
};
