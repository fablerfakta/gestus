// Gestus – lightweight 3D skeleton viewer on a 2D canvas (no libraries).
import { fk, q, v, skelOf } from './solver.js';
import { HAND_LINKS, handPoints } from './hands.js';

const SIDE = (name) => (name.startsWith('Left') ? 'L' : name.startsWith('Right') ? 'R' : 'C');
const COLORS = { L: '#f2b84b', R: '#5fc3d6', C: '#efe8dc' };
// thickness (meters) of each drawn segment in the detailed figure; a segment is named after the bone it ends at
const HUMAN_W = {
  Spine: 0.24, Spine1: 0.26, Neck: 0.26, Head: 0.09,
  LeftArm: 0.08, RightArm: 0.08, LeftForeArm: 0.095, RightForeArm: 0.095, LeftHand: 0.075, RightHand: 0.075,
  LeftUpLeg: 0.13, RightUpLeg: 0.13, LeftLeg: 0.15, RightLeg: 0.15, LeftFoot: 0.1, RightFoot: 0.1, LeftToeBase: 0.08, RightToeBase: 0.08,
};

export class Viewer {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.yaw = -0.5; this.pitch = 0.15; this.zoom = 1;
    this.solved = null; this.frame = 0; this.showPoints = true;
    this._bindInput();
    this._resize = () => this.resize();
    window.addEventListener('resize', this._resize);
    this.resize();
  }

  setSolved(solved) { this.solved = solved; this.frame = 0; this.draw(); }

  resize() {
    // layout size (not affected by a zoom transform on the parent)
    const r = { width: this.c.offsetWidth || this.c.getBoundingClientRect().width, height: this.c.offsetHeight || this.c.getBoundingClientRect().height };
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.c.width = Math.max(1, Math.round(r.width * dpr));
    this.c.height = Math.max(1, Math.round(r.height * dpr));
    this.dpr = dpr;
    this.draw();
  }

  resetView() { this.yaw = this.frontView ? 0 : -0.5; this.pitch = this.frontView ? 0 : 0.15; this.zoom = 1; this.panX = 0; this.panY = 0; this.draw(); }

  _bindInput() {
    const pts = new Map();
    let last = null, lastDist = 0, lastMid = null;
    let bone = null; // { i, start, moved, prev }
    const px = (e) => { const r = this.c.getBoundingClientRect(), k = this.c.width / (r.width || 1); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    this.c.addEventListener('pointerdown', (e) => {
      this.c.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY];
      bone = null;
      if (this.editable && pts.size === 1) {
        const [x, y] = px(e);
        const j = this.pickJoint(x, y);
        if (j) bone = { joint: j.id, startW: j.w, startP: [x, y], start: [e.clientX, e.clientY], moved: false };
        else {
          const hit = this.pickBone(x, y);
          if (hit >= 0) bone = { seg: hit, start: [e.clientX, e.clientY], moved: false };
        }
      }
    });
    this.c.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (bone && bone.joint && pts.size === 1) {
        if (!bone.moved && Math.hypot(e.clientX - bone.start[0], e.clientY - bone.start[1]) < 5) return;
        if (!bone.moved) { bone.moved = true; this.onJointDragStart?.(bone.joint); }
        // move the joint in the plane facing the camera
        const [x, y] = px(e);
        const f = this._scaleAt(bone.startW);
        const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
        const right = [cy, 0, sy], up = [sp * sy, cp, -sp * cy];
        const dx = (x - bone.startP[0]) / f, dy = -(y - bone.startP[1]) / f;
        const target = v.add(bone.startW, v.add(v.scale(right, dx), v.scale(up, dy)));
        const cur = this._joints?.find((jj) => jj.id === bone.joint)?.w || bone.startW;
        this.onDragJoint?.(bone.joint, cur, target);
        return;
      }
      if (bone && bone.seg !== undefined && !bone.moved && Math.hypot(e.clientX - bone.start[0], e.clientY - bone.start[1]) < 5) return;
      bone = null;
      if (this.lockToVideo && this.onViewTransform) {
        // locked to the video: gestures zoom and move the whole picture (video and rig together)
        if (pts.size === 1) { this.onViewTransform({ dx: e.clientX - last[0], dy: e.clientY - last[1] }); last = [e.clientX, e.clientY]; }
        else if (pts.size === 2) {
          const [a, b] = [...pts.values()];
          const d = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          this.onViewTransform({ k: lastDist ? d / lastDist : 1, cx: mid[0], cy: mid[1], dx: lastMid ? mid[0] - lastMid[0] : 0, dy: lastMid ? mid[1] - lastMid[1] : 0 });
          lastDist = d; lastMid = mid;
        }
        return;
      }
      if (pts.size === 1 && (e.shiftKey || e.buttons === 2 || e.buttons === 4)) {
        // shift / right / middle mouse button: pan
        this.panX = (this.panX || 0) + (e.clientX - last[0]) * this.dpr;
        this.panY = (this.panY || 0) + (e.clientY - last[1]) * this.dpr;
        last = [e.clientX, e.clientY];
      } else if (pts.size === 1) {
        const dx = e.clientX - last[0], dy = e.clientY - last[1];
        last = [e.clientX, e.clientY];
        this.yaw += dx * 0.01;
        this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + dy * 0.01));
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (lastDist) this.zoom = Math.max(0.4, Math.min(6, this.zoom * d / lastDist));
        lastDist = d;
        // two fingers also pan the view
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (lastMid) { this.panX = (this.panX || 0) + (mid[0] - lastMid[0]) * this.dpr; this.panY = (this.panY || 0) + (mid[1] - lastMid[1]) * this.dpr; }
        lastMid = mid;
      }
      this.draw();
    });
    const up = (e) => {
      if (bone) {
        if (bone.joint) { if (bone.moved) this.onDragEnd?.(); else this.onPickJoint?.(bone.joint); }
        else if (bone.seg !== undefined && !bone.moved) this.onPick?.(bone.seg);
        bone = null;
      }
      pts.delete(e.pointerId); lastDist = 0; lastMid = null; if (pts.size === 1) last = [...pts.values()][0];
    };
    this.c.addEventListener('pointerup', up);
    this.c.addEventListener('pointercancel', up);
    this.c.addEventListener('contextmenu', (e) => e.preventDefault());
    this.c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.lockToVideo && this.onViewTransform) { this.onViewTransform({ k: Math.exp(-e.deltaY * 0.001), cx: e.clientX, cy: e.clientY }); return; } this.zoom = Math.max(0.4, Math.min(6, this.zoom * Math.exp(-e.deltaY * 0.001))); this.draw(); }, { passive: false });
    this.c.addEventListener('dblclick', () => this.resetView());
  }

  // Line the view up with a video shown behind it: world point p lands on canvas pixel (sx, sy)
  // and one meter (at that depth) is pxPerMeter canvas pixels.
  alignTo(p, sx, sy, pxPerMeter) {
    this.yaw = 0; this.pitch = 0; this.panX = 0; this.panY = 0; this.zoom = 1;
    this.target = this.target || [0, 0.85, 0];
    const base = Math.min(this.c.width, this.c.height) * 1.9 / (4 - (p[2] - this.target[2]));
    this.zoom = Math.max(0.2, Math.min(8, pxPerMeter / base));
    const pr = this._project(p);
    this.panX = sx - pr[0]; this.panY = sy - pr[1];
    this.draw();
  }

  // the camera, for drawing the user's character with WebGL in the same place
  camera() {
    return { yaw: this.yaw, pitch: this.pitch, target: this.target || [0, 0.85, 0], panX: this.panX || 0, panY: this.panY || 0, centerY: this.centerY || 0.55, dist: 4,
      F: Math.min(this.c.width, this.c.height) * 1.9 * this.zoom * (this.zoomMul || 1) };
  }

  // world direction pointing from the scene towards the viewer
  viewAxis() {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    return [-cp * sy, sp, cp * cy];
  }

  // pixels per meter at the depth of world point p
  _scaleAt(p) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const t = this.target || [0, 0.85, 0];
    const x0 = p[0] - t[0], y0 = p[1] - t[1], z0 = p[2] - t[2];
    const z1 = -sy * x0 + cy * z0, z2 = sp * y0 + cp * z1;
    return (Math.min(this.c.width, this.c.height) * 1.9 * this.zoom * (this.zoomMul || 1)) / (4 - z2);
  }

  // nearest joint (or tip) to a canvas pixel position
  pickJoint(x, y) {
    let best = null, bd = 20 * (this.dpr || 1);
    for (const j of this._joints || []) {
      const d = Math.hypot(j.p[0] - x, j.p[1] - y);
      if (d < bd) { bd = d; best = j; }
    }
    return best;
  }

  // nearest bone segment (owner bone index) to a canvas pixel position, or -1
  pickBone(x, y) {
    let best = -1, bd = 26 * (this.dpr || 1);
    for (const sg of this._segs || []) {
      const [ax, ay] = sg.a, [bx, by] = sg.b;
      const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2));
      const d = Math.hypot(x - (ax + vx * t), y - (ay + vy * t));
      if (d < bd) { bd = d; best = sg.owner; }
    }
    return best;
  }


  _project(p) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x0 = p[0] - this.target[0], y0 = p[1] - this.target[1], z0 = p[2] - this.target[2];
    const x1 = cy * x0 + sy * z0, z1 = -sy * x0 + cy * z0;
    const y2 = cp * y0 - sp * z1, z2 = sp * y0 + cp * z1;
    const dist = 4;
    const f = (Math.min(this.c.width, this.c.height) * 1.9 * this.zoom * (this.zoomMul || 1)) / (dist - z2);
    return [this.c.width / 2 + x1 * f + (this.panX || 0), this.c.height * (this.centerY || 0.55) - y2 * f + (this.panY || 0), z2];
  }

  draw() {
    const { ctx, c } = this;
    ctx.clearRect(0, 0, c.width, c.height);
    const handsOnly = !!this.solved?.handsOnly;
    this.target = handsOnly ? [0, 1.0, 0.15] : (this.solved?.viewTarget || [0, 0.85, 0]);
    this.zoomMul = handsOnly ? 5 : (this.solved?.viewZoom || 1);
    // the user's own character takes over the picture
    if (this.char && this.solved && !handsOnly && this.char.active()) { this._drawChar(); return; }
    this.char?.hide?.();
    // floor grid
    ctx.lineWidth = 1 * this.dpr;
    ctx.strokeStyle = 'rgba(239,232,220,0.12)';
    for (let i = -4; i <= 4; i++) {
      const a = this._project([i * 0.25, 0, -1]), b = this._project([i * 0.25, 0, 1]);
      const d = this._project([-1, 0, i * 0.25]), e = this._project([1, 0, i * 0.25]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
    }
    // facing arrow
    const fa = this._project([0, 0, 0.35]), fb = this._project([0, 0, 0.55]);
    ctx.strokeStyle = 'rgba(242,184,75,0.35)'; ctx.lineWidth = 2 * this.dpr;
    ctx.beginPath(); ctx.moveTo(fa[0], fa[1]); ctx.lineTo(fb[0], fb[1]); ctx.stroke();

    const S = this.solved;
    if (!S) return;
    if (S.handsOnly) {
      const f = Math.max(0, Math.min(this.frame | 0, S.frameCount - 1));
      const hp = S.handPos ? S.handPos.subarray(f * 6, f * 6 + 6) : null;
      const at = (i, def) => (hp ? [hp[i], 1.0 + hp[i + 1], 0.15 + hp[i + 2]] : def);
      this._drawHand(handPoints(S.hands, f, 'L'), at(0, [0.15, 1.0, 0.15]), COLORS.L);
      this._drawHand(handPoints(S.hands, f, 'R'), at(3, [-0.15, 1.0, 0.15]), COLORS.R);
      return;
    }
    const f = Math.max(0, Math.min(this.frame | 0, S.world.length - 1));
    const sk = skelOf(S), I = sk.index;
    const W = S.world[f];
    const L = S.lens ? S.lens[f] : null;
    const pos = fk(W, S.offsets, S.roots[f], L, sk);
    const tipOf = (name) => { const i = I[name], e = S.ends[name]; return v.add(pos[i], q.rotate(W[i], L ? v.scale(e, L[i]) : e)); };

    if (this.showPoints && S.frames && S.frames[f]) {
      ctx.fillStyle = 'rgba(239,232,220,0.28)';
      const P = S.frames[f], r = S.roots[f];
      for (let i = 11; i < (S.upper ? 23 : 33); i++) {
        const p = this._project(v.add(P[i], r));
        ctx.beginPath(); ctx.arc(p[0], p[1], 2.2 * this.dpr, 0, Math.PI * 2); ctx.fill();
      }
    }

    // segments: [from, to, colour name, owner bone index]
    const segs = [];
    sk.bones.forEach(([name, parent], i) => {
      if (!parent) return;
      // shoulders go straight out from the base of the neck, like real shoulders
      const from = sk.human && (name === 'LeftArm' || name === 'RightArm') ? pos[I.Neck] : pos[I[parent]];
      segs.push([from, pos[i], name, I[parent]]);
    });
    for (const name of Object.keys(S.ends)) if (I[name] !== undefined) segs.push([pos[I[name]], tipOf(name), name, I[name]]);
    if (sk.human) {
      // feet: draw the heel too, so the whole sole rests on the floor
      for (const side of ['Left', 'Right']) {
        const fi = I[side + 'Foot'], ti = I[side + 'ToeBase'];
        const heel = v.add(pos[fi], q.rotate(W[fi], [0, -S.measures.ankle, -0.05]));
        segs.push([pos[fi], heel, side + 'Foot', fi]);
        segs.push([heel, tipOf(side + 'ToeBase'), side + 'Foot', fi]);
      }
    }
    const proj = segs.map(([a, b, n, owner]) => [this._project(a), this._project(b), n, owner, a, b]);
    this._segs = proj.map(([pa, pb, , owner]) => ({ a: pa, b: pb, owner }));
    this._joints = sk.bones.map(([name], i) => ({ id: name, w: pos[i], p: this._project(pos[i]) }));
    for (const name of Object.keys(S.ends)) {
      if (I[name] === undefined) continue;
      const w = tipOf(name);
      this._joints.push({ id: 'end:' + name, w, p: this._project(w) });
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (this.style === 'detailed') this._drawDetailed(S, sk, pos, W, L, proj, tipOf);
    else {
      proj.sort((s1, s2) => (s1[0][2] + s1[1][2]) - (s2[0][2] + s2[1][2]));
      const headItem = sk.human && S.ends.Head ? this._headEgg(pos[I.Head], tipOf('Head'), W[I.Head], I.Head === this.highlight) : null;
      let headDone = !headItem;
      for (const [a, b, n, owner] of proj) {
        // the head itself is drawn as a head shape (in depth order)
        if (!headDone && (a[2] + b[2]) / 2 > headItem.z) { headItem.draw(); headDone = true; }
        if (headItem && n === 'Head' && owner === I.Head) continue;
        const hi = owner === this.highlight && this.highlight >= 0;
        ctx.strokeStyle = hi ? '#ffffff' : n === 'Prop' ? '#d9d2c5' : COLORS[SIDE(n)];
        // squash & stretch: a stretched bone gets thinner, a squashed one thicker
        const thick = L && owner >= 0 ? 1 / Math.sqrt(Math.max(0.2, L[owner])) : 1;
        ctx.lineWidth = (n === 'Prop' ? 3.5 : hi ? 8 : 5) * thick * this.dpr;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      if (!headDone) headItem.draw();
    }
    for (const p of pos) {
      const s = this._project(p);
      ctx.fillStyle = '#1b1712';
      ctx.beginPath(); ctx.arc(s[0], s[1], (this.editable ? 4.5 : 2.5) * this.dpr, 0, Math.PI * 2); ctx.fill();
      if (this.editable) { ctx.strokeStyle = 'rgba(239,232,220,0.7)'; ctx.lineWidth = 1.2 * this.dpr; ctx.stroke(); }
    }
    if (S.hands && sk.human) {
      for (const [side, bone] of [['L', 'LeftHand'], ['R', 'RightHand']]) {
        const P = handPoints(S.hands, f, side);
        const at = pos[I[bone]];
        this._drawHand(P, v.sub(at, P[0]), COLORS[side], this.style === 'detailed' ? 3 : 1.6);
      }
    }
  }

  _drawChar() {
    const { ctx } = this, S = this.solved;
    const f = Math.max(0, Math.min(this.frame | 0, S.world.length - 1));
    const joints = this.char.render(f, this.camera(), this.c.width, this.c.height) || [];
    this._segs = [];
    this._joints = joints.map((j) => ({ id: j.id, w: j.w, p: this._project(j.w) }));
    const at = Object.fromEntries(this._joints.map((j) => [j.id, j.p]));
    if (this.charSkeleton) {
      const LINKS = [['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Neck'], ['Neck', 'Head'], ['Spine1', 'LeftArm'], ['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'],
        ['Spine1', 'RightArm'], ['RightArm', 'RightForeArm'], ['RightForeArm', 'RightHand'], ['Hips', 'LeftUpLeg'], ['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot'], ['LeftFoot', 'LeftToeBase'],
        ['Hips', 'RightUpLeg'], ['RightUpLeg', 'RightLeg'], ['RightLeg', 'RightFoot'], ['RightFoot', 'RightToeBase']];
      ctx.lineCap = 'round'; ctx.lineWidth = 2.5 * this.dpr;
      for (const [a, b] of LINKS) {
        if (!at[a] || !at[b]) continue;
        ctx.strokeStyle = b.startsWith('Left') ? 'rgba(242,184,75,0.85)' : b.startsWith('Right') ? 'rgba(95,195,214,0.85)' : 'rgba(239,232,220,0.85)';
        ctx.beginPath(); ctx.moveTo(at[a][0], at[a][1]); ctx.lineTo(at[b][0], at[b][1]); ctx.stroke();
      }
    }
    if (this.editable) {
      for (const j of this._joints) {
        const hi = j.id === this.highlightId;
        ctx.fillStyle = hi ? '#ffffff' : 'rgba(27,23,18,0.85)';
        ctx.beginPath(); ctx.arc(j.p[0], j.p[1], (hi ? 6 : 4.5) * this.dpr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(239,232,220,0.9)'; ctx.lineWidth = 1.4 * this.dpr; ctx.stroke();
      }
    }
  }

  // Detailed figure: limbs with volume, a torso, a head and a shaped prop.
  _drawDetailed(S, sk, pos, W, L, proj, tipOf) {
    const { ctx } = this, I = sk.index;
    const widths = sk.widths || HUMAN_W;
    const items = [];
    const fill = (n) => ({ L: '#c99636', R: '#3f9aac', C: '#d8cfc0' })[SIDE(n)];
    const edge = (n) => COLORS[SIDE(n)];
    // the human trunk is drawn as one torso shape instead of spine segments
    const skip = sk.human ? new Set(['Spine', 'Spine1', 'Neck']) : new Set();
    for (const [a, b, n, owner, wa, wb] of proj) {
      if (n === 'Prop' || skip.has(n)) continue;
      if (n === 'Head' && sk.human && owner === I.Head) continue; // the head itself is the oval below
      const hi = owner === this.highlight && this.highlight >= 0;
      const thick = L && owner >= 0 ? 1 / Math.sqrt(Math.max(0.2, L[owner])) : 1;
      const wm = (widths[n] ?? 0.06) * thick;
      const px = wm * this._scaleAt(v.mid(wa, wb));
      items.push({ z: (a[2] + b[2]) / 2, draw: () => {
        ctx.strokeStyle = hi ? '#ffffff' : edge(n); ctx.lineWidth = px + 2.5 * this.dpr;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.strokeStyle = hi ? '#f4efe6' : fill(n); ctx.lineWidth = Math.max(1, px - 1.5 * this.dpr);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      } });
    }
    if (sk.human) {
      // torso: shoulders down to hips
      // torso: shoulders, a narrower waist, hips
      const sideOf = (bone, k) => v.add(pos[I[bone]], q.rotate(W[I[bone]], [k, 0, 0]));
      const quad = [pos[I.LeftArm], sideOf('Spine1', 0.13), sideOf('Hips', 0.13), sideOf('Hips', -0.13), sideOf('Spine1', -0.13), pos[I.RightArm]].map((p) => this._project(p));
      const round = 0.07 * this._scaleAt(pos[I.Spine1]);
      const hi = [I.Hips, I.Spine, I.Spine1, I.Neck].includes(this.highlight);
      items.push({ z: quad.reduce((s, p) => s + p[2], 0) / quad.length - 0.02, draw: () => {
        ctx.fillStyle = hi ? '#f4efe6' : '#d8cfc0'; ctx.strokeStyle = hi ? '#fff' : COLORS.C;
        ctx.beginPath(); quad.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.lineWidth = round + 2.5 * this.dpr; ctx.stroke(); ctx.fill();
        ctx.strokeStyle = hi ? '#f4efe6' : '#d8cfc0'; ctx.lineWidth = Math.max(1, round - 1.5 * this.dpr); ctx.stroke();
        // neck
        const n0 = this._project(pos[I.Neck]), n1 = this._project(pos[I.Head]), nw = 0.09 * this._scaleAt(pos[I.Neck]);
        ctx.strokeStyle = COLORS.C; ctx.lineWidth = nw + 2.5 * this.dpr; ctx.beginPath(); ctx.moveTo(n0[0], n0[1]); ctx.lineTo(n1[0], n1[1]); ctx.stroke();
        ctx.strokeStyle = '#d8cfc0'; ctx.lineWidth = nw - 1.5 * this.dpr; ctx.stroke();
      } });
    }
    // head
    if (I.Head !== undefined && S.ends.Head) {
      const h0 = pos[I.Head], h1 = tipOf('Head');
      const c = sk.human ? v.lerp(h0, h1, 0.55) : v.lerp(h0, h1, 0.4);
      const r = (sk.headR ?? 0.85) * v.len(v.sub(h1, h0)) * this._scaleAt(c);
      const pc = this._project(c), p1 = this._project(h1);
      items.push({ z: pc[2] + 0.01, draw: () => {
        const hi = I.Head === this.highlight;
        ctx.fillStyle = hi ? '#f4efe6' : '#d8cfc0'; ctx.strokeStyle = hi ? '#fff' : COLORS.C; ctx.lineWidth = 2 * this.dpr;
        ctx.beginPath();
        if (sk.human) ctx.ellipse(pc[0], pc[1], r * 0.82, r, Math.atan2(p1[1] - pc[1], p1[0] - pc[0]) + Math.PI / 2, 0, Math.PI * 2);
        else ctx.ellipse(pc[0], pc[1], r, r * 0.62, Math.atan2(p1[1] - pc[1], p1[0] - pc[0]), 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      } });
    }
    if (I.Prop !== undefined) items.push(this._propItem(S, pos[I.Prop], tipOf('Prop'), W[I.Prop]));
    items.sort((a, b) => a.z - b.z);
    for (const it of items) it.draw();
  }

  // stick figure head: a low-poly ball (octahedron, a little egg-shaped) that turns with the head
  _headEgg(baseW, tipW, R, hi) {
    const { ctx } = this;
    const up = v.sub(tipW, baseW), L = v.len(up) * 2.1;
    const at = (x, y, z) => v.add(baseW, q.rotate(R, [x * L, y * L, z * L]));
    // a low-poly head (about 20 planes): rounded back of the skull, a hint of a chin, a ridge down the middle of the face
    const R0 = [[0, 0.8, 0.33], [0.3, 0.78, 0.2], [0.3, 0.76, -0.3], [0, 0.8, -0.42], [-0.3, 0.76, -0.3], [-0.3, 0.78, 0.2]]; // upper skull
    const R1 = [[0, 0.47, 0.44], [0.4, 0.45, 0.18], [0.38, 0.45, -0.33], [0, 0.45, -0.52], [-0.38, 0.45, -0.33], [-0.4, 0.45, 0.18]]; // eyes / widest
    const R2 = [[0, 0.1, 0.37], [0.27, 0.15, 0.13], [0.25, 0.22, -0.25], [0, 0.2, -0.32], [-0.25, 0.22, -0.25], [-0.27, 0.15, 0.13]]; // jaw
    const pts = [[0, 1.0, -0.05], ...R0, ...R1, ...R2, [0, -0.06, 0.3]];
    const V = pts.map(([x, y, z]) => at(x, y, z));
    const TOP = 0, A = (i) => 1 + (i % 6), B = (i) => 7 + (i % 6), C = (i) => 13 + (i % 6), CHIN = 19;
    const F = [];
    for (let i = 0; i < 6; i++) F.push([TOP, A(i), A(i + 1)]);
    for (let i = 0; i < 6; i++) F.push([A(i), B(i), B(i + 1), A(i + 1)]);
    for (let i = 0; i < 6; i++) F.push([B(i), C(i), C(i + 1), B(i + 1)]);
    F.push([C(5), C(0), CHIN], [C(0), C(1), CHIN], [C(1), C(2), C(3), C(4), C(5), CHIN]);
    const P = V.map((p) => this._project(p));
    const center = at(0, 0.4, 0), cz = this._project(center)[2];
    const light = v.norm([-0.5, 0.6, 0.65]);
    const eye = this.viewAxis();
    const faces = [];
    for (const f of F) {
      const [a, b, c] = f.map((i) => V[i]);
      let n = v.norm(v.cross(v.sub(b, a), v.sub(c, a)));
      const mid = v.scale(v.add(v.add(a, b), c), 1 / 3);
      if (v.dot(n, v.sub(mid, center)) < 0) n = v.scale(n, -1);
      if (v.dot(n, eye) <= 0.02) continue; // faces turned away
      const d = Math.max(0, v.dot(n, light));
      faces.push({ pts: f.map((i) => P[i]), z: f.reduce((s, i) => s + P[i][2], 0) / f.length, d });
    }
    faces.sort((a, b) => a.z - b.z);
    return { z: cz + 0.01, draw: () => {
      ctx.lineJoin = 'round';
      for (const fc of faces) {
        const k = 0.5 + 0.5 * fc.d;
        const base = hi ? [255, 255, 255] : [239, 232, 220];
        ctx.fillStyle = `rgb(${base.map((c) => Math.round(c * k)).join(',')})`;
        ctx.beginPath(); fc.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1b1712'; ctx.lineWidth = 1.6 * this.dpr; ctx.stroke();
      }
    } };
  }

  // a prop (stick, sword, golf club …) held in the hand
  _propItem(S, gripW, tipW, R) {
    const { ctx } = this;
    const kind = S.prop?.kind || 'stick';
    const g = this._project(gripW), t = this._project(tipW);
    const k = this._scaleAt(v.mid(gripW, tipW));
    const at = (u) => [g[0] + (t[0] - g[0]) * u, g[1] + (t[1] - g[1]) * u];
    const side = q.rotate(R, [1, 0, 0]);
    const sp = this._project(v.add(gripW, v.scale(side, 0.1)));
    let nx = sp[0] - g[0], ny = sp[1] - g[1]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const line = (a, b, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5 * this.dpr, w * k); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
    const hi = this.highlight >= 0 && skelOf(S).index.Prop === this.highlight;
    return { z: (g[2] + t[2]) / 2 + 0.005, draw: () => {
      const metal = hi ? '#ffffff' : '#cfd6dc', wood = hi ? '#ffffff' : '#a9794a', dark = '#3a3128';
      if (kind === 'sword') {
        line(at(-0.12), at(0.02), 0.035, dark);
        const gd = at(0.02); line([gd[0] - nx * 0.09 * k, gd[1] - ny * 0.09 * k], [gd[0] + nx * 0.09 * k, gd[1] + ny * 0.09 * k], 0.025, '#b8963e');
        line(at(0.03), at(0.97), 0.045, metal); line(at(0.9), at(1), 0.02, metal);
      } else if (kind === 'golf') {
        line(at(-0.05), at(0.25), 0.03, dark); line(at(0.25), at(1), 0.014, metal);
        const e = at(1); ctx.fillStyle = metal; ctx.beginPath(); ctx.ellipse(e[0] + nx * 0.04 * k, e[1] + ny * 0.04 * k, 0.06 * k, 0.025 * k, Math.atan2(ny, nx), 0, Math.PI * 2); ctx.fill();
      } else if (kind === 'racket') {
        line(at(-0.05), at(0.42), 0.03, dark);
        const c = at(0.72); const a = Math.atan2(t[1] - g[1], t[0] - g[0]);
        ctx.strokeStyle = metal; ctx.lineWidth = Math.max(2, 0.018 * k); ctx.beginPath(); ctx.ellipse(c[0], c[1], Math.hypot(t[0] - g[0], t[1] - g[1]) * 0.29, 0.12 * k, a, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(207,214,220,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      } else if (kind === 'bat') {
        for (let i = 0; i < 6; i++) line(at(-0.08 + i * 0.18), at(0.1 + i * 0.18), 0.03 + i * 0.008, wood);
      } else {
        line(at(-0.1), at(1), 0.035, wood);
      }
    } };
  }

  _drawHand(P, offset, color, scaleWidth = 3) {
    const { ctx } = this;
    ctx.strokeStyle = color; ctx.lineWidth = scaleWidth * this.dpr; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of HAND_LINKS) {
      const A = this._project(v.add(P[a], offset)), B = this._project(v.add(P[b], offset));
      ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]);
    }
    ctx.stroke();
  }
}

// Draw MediaPipe 2D landmarks over the camera image.
const LINKS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32], [15, 19], [16, 20], [0, 7], [0, 8]];
export function drawOverlay(ctx, lms, w, h) {
  ctx.clearRect(0, 0, w, h);
  if (!lms) return;
  ctx.lineWidth = Math.max(2, w / 220);
  ctx.lineCap = 'round';
  for (const [a, b] of LINKS) {
    const A = lms[a], B = lms[b];
    if ((A.visibility ?? 1) < 0.3 || (B.visibility ?? 1) < 0.3) continue;
    const side = a % 2 === 1 && b % 2 === 1 ? 'L' : a % 2 === 0 && b % 2 === 0 && a > 10 ? 'R' : 'C';
    ctx.strokeStyle = COLORS[side];
    ctx.beginPath(); ctx.moveTo(A.x * w, A.y * h); ctx.lineTo(B.x * w, B.y * h); ctx.stroke();
  }
}
