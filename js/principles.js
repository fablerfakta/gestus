// Gestus – animation principles as commands ("höger arm anticipation follow-through").
// Everything is written as ordinary joint keys / time keys, so the result can be adjusted by hand afterwards.
import { q, v, fk, skelOf } from './solver.js';
import * as ED from './edit.js';

const PARTS = {
  rightArm: ['RightArm', 'RightForeArm', 'RightHand'],
  leftArm: ['LeftArm', 'LeftForeArm', 'LeftHand'],
  rightLeg: ['RightUpLeg', 'RightLeg', 'RightFoot'],
  leftLeg: ['LeftUpLeg', 'LeftLeg', 'LeftFoot'],
  head: ['Neck', 'Head'],
  spine: ['Spine', 'Spine1', 'Neck', 'Head'],
};
PARTS.body = [...PARTS.spine, ...PARTS.rightArm, ...PARTS.leftArm];
// chains for overlap (a bone lags behind the one before it)
const CHAINS = {
  rightArm: [PARTS.rightArm], leftArm: [PARTS.leftArm], rightLeg: [PARTS.rightLeg], leftLeg: [PARTS.leftLeg],
  head: [PARTS.head], spine: [PARTS.spine], body: [PARTS.spine, PARTS.rightArm, PARTS.leftArm],
};

// ---------- reading what the user wrote ----------
const has = (s, re) => re.test(s);
export function parseCommand(text) {
  // punctuation becomes space, but not a decimal comma/point (0,5 s)
  const s = ` ${text.toLowerCase().replace(/[,.;!?](?!\d)/g, ' ')} `;
  const cmd = { ops: [], part: null, size: 1, frames: null, percent: null, at: null, range: null };
  if (has(s, /(höger|right)\s*-?\s*arm|högerarm/)) cmd.part = 'rightArm';
  else if (has(s, /(vänster|left)\s*-?\s*arm|vänsterarm/)) cmd.part = 'leftArm';
  else if (has(s, /(höger|right)\s*-?\s*(ben|leg)|högerben/)) cmd.part = 'rightLeg';
  else if (has(s, /(vänster|left)\s*-?\s*(ben|leg)|vänsterben/)) cmd.part = 'leftLeg';
  else if (has(s, /\b(huvud|huvudet|head|nacke|neck)\b/)) cmd.part = 'head';
  else if (has(s, /\b(rygg|ryggen|överkropp|bål|torso|spine|back)\b/)) cmd.part = 'spine';
  else if (has(s, /(hela kroppen|whole body|full body|\bkropp(en)?\b|\bbody\b)/)) cmd.part = 'body';

  if (has(s, /anticip|förväntan|uppladdning|wind.?up/)) cmd.ops.push('anticipation');
  if (has(s, /follow.?through|followthrough|efterföljd|uppföljning|overshoot/)) cmd.ops.push('follow');
  if (has(s, /overlap|överlapp|drag\b|släpa/)) cmd.ops.push('overlap');
  if (has(s, /exagg|överdriv|förstärk|starkare|bigger/)) cmd.ops.push('exaggerate');
  if (has(s, /dämpa|mindre rörelse|tone down|subtil/)) cmd.ops.push('tonedown');
  if (has(s, /line of action|lineofaction|rörelselinje|action line/)) cmd.ops.push('line');
  const sq = has(s, /squash|tryck(a)? ihop|platta/), st = has(s, /stretch|sträck/);
  if (sq && st) cmd.ops.push('squashStretch'); else if (sq) cmd.ops.push('squash'); else if (st) cmd.ops.push('stretch');
  // the app's easing follows the curve names (ease in = starts slowly); the classic "slow in" means slowing into the pose
  if (has(s, /(ease|slow)\s*-?\s*in\s*-?\s*(and\s*|&\s*|-\s*|och\s*)?(ease\s*|slow\s*)?out/)) cmd.ops.push('easeInOut');
  else if (has(s, /ease\s*-?\s*in\b|slow\s*-?\s*out\b/)) cmd.ops.push('easeIn');
  else if (has(s, /ease\s*-?\s*out\b|slow\s*-?\s*in\b/)) cmd.ops.push('easeOut');
  if (has(s, /moving hold/)) cmd.ops.push('movingHold');
  else if (has(s, /\b(hold|håll|frys|freeze)\b/)) cmd.ops.push('hold');
  if (has(s, /långsammare|slower|slow down|sakta ner/)) cmd.ops.push('slower');
  if (has(s, /snabbare|faster|speed up/)) cmd.ops.push('faster');

  if (has(s, /\b(liten|lite|litet|små|subtle|small|little|slight|svag)\b/)) cmd.size = 0.55;
  if (has(s, /\b(stor|stort|mycket|big|large|strong|kraftig|mer|more)\b/)) cmd.size = 1.7;
  const fr = s.match(/(\d+)\s*(frames?|f\b|rutor)/);
  if (fr) cmd.frames = +fr[1];
  const pc = s.match(/(\d+)\s*%/);
  if (pc) cmd.percent = +pc[1];
  const sec = (x) => +x.replace(',', '.');
  const between = s.match(/(mellan|between|från|from)\s+(\d+(?:[.,]\d+)?)\s*s?\s+(och|and|till|to|-)\s+(\d+(?:[.,]\d+)?)\s*s/);
  if (between) cmd.range = [sec(between[2]), sec(between[4])];
  else {
    const at = s.match(/(vid|at|på)\s+(\d+(?:[.,]\d+)?)\s*s(ek)?\b/);
    if (at) cmd.at = sec(at[2]);
    else {
      const lenS = s.match(/(\d+(?:[.,]\d+)?)\s*s(ek|ekunder?|econds?)?\b/);
      if (lenS && cmd.ops.includes('hold')) cmd.holdSec = sec(lenS[1]);
    }
  }
  return cmd;
}

// ---------- helpers ----------
const local = (sk, W, b) => { const p = sk.bones[b][1]; return p ? q.mul(q.inv(W[sk.index[p]]), W[b]) : W[b]; };
const angleOf = (a) => 2 * Math.acos(Math.min(1, Math.abs(a[3])));
function qpow(a, t) {
  const w = a[3] < 0 ? [-a[0], -a[1], -a[2], -a[3]] : a;
  const ang = 2 * Math.acos(Math.min(1, w[3]));
  if (ang < 1e-5) return q.id();
  return q.axisAngle([w[0], w[1], w[2]], ang * t);
}
const layer = (e, bone, s) => ED.layerAt(e, bone, s) || q.id();
const setLayer = (e, bone, s, ql) => ED.setPoseKey(e, bone, s, ED.quatToEulerYXZ(q.norm(ql)), 0);

// motion of a set of bones (angular speed per frame) on the edited take
function speeds(E, bones) {
  const sk = skelOf(E), M = E.world.length, out = new Float32Array(M);
  const ids = bones.map((n) => sk.index[n]).filter((i) => i !== undefined);
  for (let o = 1; o < M; o++) {
    let sum = 0;
    for (const b of ids) sum += angleOf(q.mul(q.inv(local(sk, E.world[o - 1], b)), local(sk, E.world[o], b)));
    out[o] = sum;
  }
  return out;
}
// the main movement: the fastest moment and the frames around it while it is still clearly moving
function findMove(E, bones, lo, hi) {
  const sp = speeds(E, bones);
  let peak = lo + 1, best = -1;
  for (let o = Math.max(1, lo); o <= hi; o++) if (sp[o] > best) { best = sp[o]; peak = o; }
  if (best < 0.004) return null;
  let a = peak, b = peak;
  while (a > lo && sp[a - 1] > best * 0.25) a--;
  while (b < hi && sp[b + 1] > best * 0.25) b++;
  return { a: Math.max(0, a - 1), b, peak, speed: best };
}
function pickPart(E, lo, hi) {
  let best = null;
  for (const p of ['rightArm', 'leftArm', 'rightLeg', 'leftLeg', 'spine']) {
    const m = findMove(E, PARTS[p], lo, hi);
    if (m && (!best || m.speed > best.m.speed)) best = { p, m };
  }
  return best?.p || 'body';
}

// ---------- the principles ----------
// Anchor keys keep what is already there at that moment, so a change stays local in time.
function anchor(e, bone, s) { setLayer(e, bone, s, layer(e, bone, s)); }

function anticipation(S, E, e, bones, mv, size, frames) {
  const sk = skelOf(S), M = E.world.length;
  const n = frames || Math.max(4, Math.min(14, Math.round((mv.b - mv.a) * 0.6)));
  const lag = Math.max(1, Math.round(n / 4));
  const k = 0.22 * size;
  const work = [];
  bones.forEach((name, i) => {
    const b = sk.index[name]; if (b === undefined) return;
    const d = q.mul(q.inv(local(sk, E.world[mv.a], b)), local(sk, E.world[mv.b], b));
    if (angleOf(d) < 0.02) return;
    const at = Math.min(M - 1, mv.a + Math.min(i, 2) * lag);
    work.push({ name, d, before: Math.max(0, at - n), at, after: Math.min(M - 1, at + Math.max(3, Math.round((mv.b - mv.a) * 0.6))) });
  });
  const src = (o) => ED.mapTime(e, o);
  for (const w of work) { anchor(e, w.name, src(w.before)); anchor(e, w.name, src(w.after)); }
  for (const w of work) setLayer(e, w.name, src(w.at), q.mul(layer(e, w.name, src(w.at)), qpow(w.d, -k)));
  return work.length;
}

function followThrough(S, E, e, bones, mv, size, frames) {
  const sk = skelOf(S), M = E.world.length;
  const n = frames || Math.max(4, Math.min(14, Math.round((mv.b - mv.a) * 0.7)));
  const lag = Math.max(1, Math.round(n / 4));
  const m = Math.max(2, Math.round((mv.b - mv.a) / 3));
  const work = [];
  bones.forEach((name, i) => {
    const b = sk.index[name]; if (b === undefined) return;
    const dEnd = q.mul(q.inv(local(sk, E.world[Math.max(0, mv.b - m)], b)), local(sk, E.world[mv.b], b));
    if (angleOf(dEnd) < 0.01) return;
    const j = Math.min(i, 2);
    const over = Math.min(M - 1, mv.b + Math.round(n * 0.5) + j * lag);
    const settle = Math.min(M - 1, mv.b + Math.round(n * 1.1) + j * lag);
    const rest = Math.min(M - 1, mv.b + Math.round(n * 1.8) + j * lag);
    if (over <= mv.b) return;
    work.push({ name, dEnd, j, over, settle, rest });
  });
  const src = (o) => ED.mapTime(e, o);
  for (const w of work) { anchor(e, w.name, src(mv.b)); anchor(e, w.name, src(w.rest)); }
  for (const w of work) {
    const amt = 0.55 * size * (1 + 0.45 * w.j); // the tip swings further than the root
    setLayer(e, w.name, src(w.over), q.mul(layer(e, w.name, src(w.over)), qpow(w.dEnd, amt)));
    if (w.settle < w.rest) setLayer(e, w.name, src(w.settle), q.mul(layer(e, w.name, src(w.settle)), qpow(w.dEnd, -0.12 * size)));
  }
  return work.length;
}

// each bone further out in a chain repeats the motion of its own a few frames later
function overlap(S, E, e, chains, mv, size, frames) {
  const sk = skelOf(S), M = E.world.length;
  const lag = frames || Math.max(1, Math.round(1.5 * size));
  const o0 = Math.max(0, mv.a - 2);
  // run until every delayed bone has caught up with itself (otherwise the end would snap)
  let o1 = Math.min(M - 1, mv.b + lag * 3 + 2);
  const caught = (o) => chains.every((chain) => chain.every((name, i) => {
    if (i === 0) return true;
    const b = sk.index[name]; if (b === undefined) return true;
    const from = Math.max(0, o - lag * Math.min(i, 3));
    return angleOf(q.mul(q.inv(local(sk, E.world[o], b)), local(sk, E.world[from], b))) < 0.035;
  }));
  while (o1 < M - 1 && !caught(o1)) o1++;
  const src = (o) => ED.mapTime(e, o);
  let count = 0;
  const plan = [];
  for (const chain of chains) chain.forEach((name, i) => {
    if (i === 0) return;
    const b = sk.index[name]; if (b === undefined) return;
    const delay = lag * Math.min(i, 3);
    for (let o = o0 + 1; o < o1; o++) {
      const from = Math.max(0, o - delay);
      const want = local(sk, E.world[from], b), now = local(sk, E.world[o], b);
      plan.push({ name, o, fix: q.mul(q.inv(now), want) });
    }
    plan.push({ name, o: o0, anchor: true }, { name, o: o1, anchor: true });
    count++;
  });
  for (const p of plan) if (p.anchor) anchor(e, p.name, src(p.o));
  const vals = plan.filter((p) => !p.anchor).map((p) => ({ ...p, cur: layer(e, p.name, src(p.o)) }));
  for (const p of vals) setLayer(e, p.name, src(p.o), q.mul(p.cur, p.fix));
  return count;
}

// make the movement bigger (p > 0) or smaller (p < 0) than it is
function exaggerate(S, E, e, bones, mv, p) {
  const sk = skelOf(S), M = E.world.length;
  const o0 = mv.a, o1 = mv.b, tail = Math.min(M - 1, o1 + Math.max(4, Math.round((o1 - o0) * 0.5)));
  const src = (o) => ED.mapTime(e, o);
  const plan = [];
  for (const name of bones) {
    const b = sk.index[name]; if (b === undefined) continue;
    const ref = local(sk, E.world[o0], b);
    for (let o = o0 + 2; o <= o1; o += 2) {
      const L = local(sk, E.world[o], b);
      const target = q.mul(ref, qpow(q.mul(q.inv(ref), L), 1 + p));
      plan.push({ name, o, fix: q.mul(q.inv(L), target) });
    }
    plan.push({ name, o: o0, anchor: true }, { name, o: tail, anchor: true });
  }
  for (const x of plan) if (x.anchor) anchor(e, x.name, src(x.o));
  const vals = plan.filter((x) => !x.anchor).map((x) => ({ ...x, cur: layer(e, x.name, src(x.o)) }));
  for (const x of vals) setLayer(e, x.name, src(x.o), q.mul(x.cur, x.fix));
  return bones.length;
}

// squash & stretch: the part gets shorter (squash) when it gathers itself and when the move lands,
// and longer (stretch) at the fastest moment; it is back to normal length a little later
function squashStretch(S, E, e, bones, mv, size, frames, which) {
  const sk = skelOf(S), M = E.world.length;
  const n = frames || Math.max(3, Math.min(10, Math.round((mv.b - mv.a) * 0.5)));
  const src = (o) => ED.mapTime(e, o);
  const sqA = 1 - 0.1 * size, sqB = 1 - 0.13 * size, st = 1 + 0.15 * size;
  const pts = [[Math.max(0, mv.a - n), 1], [Math.min(M - 1, mv.b + n + 2), 1]];
  if (which !== 'stretch') pts.push([mv.a, sqA], [Math.min(M - 1, mv.b + 1), sqB]);
  if (which !== 'squash') pts.push([mv.peak, st]);
  if (which === 'stretch') pts.push([mv.a, 1], [Math.min(M - 1, mv.b + 1), 1]);
  if (which === 'squash') pts.push([mv.peak, 1]);
  let count = 0;
  for (const name of bones) {
    if (sk.index[name] === undefined) continue;
    for (const [o, len] of pts) ED.setLenKey(e, name, src(o), len, 0);
    count++;
  }
  return count;
}

// line of action: bend the back and neck so the body continues the line of the supporting leg in one smooth curve
function lineOfAction(S, E, e, o, size) {
  const sk = skelOf(S), I = sk.index;
  const W = E.world[o].slice();
  const P = fk(W, S.offsets, E.roots[o], E.lens ? E.lens[o] : null, sk);
  const foot = P[I.LeftFoot][1] < P[I.RightFoot][1] ? P[I.LeftFoot] : P[I.RightFoot];
  const hips = P[I.Hips], head = P[I.Head];
  const leg = v.norm(v.sub(hips, foot)), body = v.norm(v.sub(head, hips));
  const R = q.fromUnitVectors(body, leg);
  const amt = Math.min(1, 0.85 * size);
  const bones = ['Spine', 'Spine1', 'Neck'];
  const part = qpow(R, amt / bones.length);
  for (const name of bones) for (const n of sk.desc[name]) W[I[n]] = q.mul(part, W[I[n]]);
  const s = ED.mapTime(e, o);
  const fall = Math.max(4, Math.round(E.world.length * 0.08));
  ED.keysFromWorld(S, e, s, W, bones, fall);
  return angleOf(R) * 180 / Math.PI;
}

// ---------- run a command ----------
// S = base take, E = edited take (ED.applyEdits), e = edits (changed in place), o = current output frame, fps
export const TIMING_OPS = ['slower', 'faster', 'hold', 'movingHold', 'easeIn', 'easeOut', 'easeInOut'];
// Run only timing ops, or only pose ops, per call: the app applies timing first, refreshes, then the pose ops.
export function runCommand(cmd, { S, E, e, o, fps, kind }) {
  const done = [];
  if (!cmd.ops.length) return { ok: false, reason: 'unknown' };
  const M = ED.outCount(e);
  let lo = 0, hi = M - 1;
  if (cmd.range) { lo = Math.max(0, Math.round(cmd.range[0] * fps)); hi = Math.min(M - 1, Math.round(cmd.range[1] * fps)); }
  else if (cmd.at !== null) { const c = Math.round(cmd.at * fps); lo = Math.max(0, c - Math.round(fps * 0.6)); hi = Math.min(M - 1, c + Math.round(fps * 0.6)); }
  const body = kind !== 'face' && E && E.world;
  const bodyOps = ['anticipation', 'follow', 'overlap', 'exaggerate', 'tonedown', 'line', 'squashStretch', 'squash', 'stretch'];
  if (!body && cmd.ops.some((x) => bodyOps.includes(x))) return { ok: false, reason: 'bodyOnly' };

  const part = body ? (cmd.part || pickPart(E, lo, hi)) : null;
  const bones = part ? PARTS[part] : null;
  const mv = body ? findMove(E, bones, lo, hi) : null;
  const at = cmd.at !== null ? Math.min(M - 1, Math.round(cmd.at * fps)) : o;

  // timing first, so pose changes land on the right frames afterwards (they are made on E from before)
  for (const op of cmd.ops) {
    if (op === 'slower') { ED.scaleSpeed(e, 1 + 0.25 * cmd.size); done.push(op); }
    if (op === 'faster') { ED.scaleSpeed(e, 1 / (1 + 0.25 * cmd.size)); done.push(op); }
    if (op === 'hold' || op === 'movingHold') {
      const n = cmd.frames || (cmd.holdSec ? Math.round(cmd.holdSec * fps) : Math.round(fps * 0.4 * cmd.size));
      ED.addHold(e, at, n); done.push(op);
    }
    if (op === 'easeIn' || op === 'easeOut' || op === 'easeInOut') {
      const a = mv ? mv.a : Math.max(0, at - Math.round(fps * 0.3)), b = mv ? mv.b : Math.min(M - 1, at + Math.round(fps * 0.3));
      const ka = ED.addTimeKey(e, a); ED.addTimeKey(e, b);
      ED.setEase(e, ka, op === 'easeIn' ? 'in' : op === 'easeOut' ? 'out' : 'inout');
      done.push(op);
    }
  }
  const timingChanged = done.length > 0;
  if (body) {
    for (const op of cmd.ops) {
      if (op === 'line') { lineOfAction(S, E, e, at, cmd.size); done.push(op); continue; }
      if (!mv) continue;
      if (op === 'anticipation' && anticipation(S, E, e, bones, mv, cmd.size, cmd.frames)) done.push(op);
      if (op === 'follow' && followThrough(S, E, e, bones, mv, cmd.size, cmd.frames)) done.push(op);
      if (op === 'overlap' && overlap(S, E, e, CHAINS[part], mv, cmd.size, cmd.frames)) done.push(op);
      if (op === 'exaggerate') { exaggerate(S, E, e, bones, mv, cmd.percent !== null ? cmd.percent / 100 : 0.3 * cmd.size); done.push(op); }
      if (op === 'squashStretch' || op === 'squash' || op === 'stretch') {
        if (squashStretch(S, E, e, bones, mv, cmd.size, cmd.frames, op === 'squashStretch' ? 'both' : op)) done.push(op);
      }
      if (op === 'tonedown') { exaggerate(S, E, e, bones, mv, -(cmd.percent !== null ? cmd.percent / 100 : 0.3 * cmd.size)); done.push(op); }
    }
  }
  if (!done.length) return { ok: false, reason: mv || !body ? 'unknown' : 'noMove', part };
  const usedPart = done.some((x) => ['anticipation', 'follow', 'overlap', 'exaggerate', 'tonedown', 'squashStretch', 'squash', 'stretch'].includes(x));
  return { ok: true, done, part: usedPart ? part : null, mv, timingChanged };
}
