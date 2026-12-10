// Gestus – lightweight 3D skeleton viewer on a 2D canvas (no libraries).
import { fk, q, v, skelOf, isFinger } from './solver.js';
import { PROP_HOLD } from './edit.js';
import { HAND_LINKS, handPoints } from './hands.js';
import { headMesh, headShape, planeTone, faceDetail, fillDetailed, SMOOTH_KIND, cornerNormal, toneRGB, meshOf, meshSmooth } from './face3d.js';
import { drawMeshHead, meshHeadReady, loadMeshHead } from './head3d.js';
const HEAD = headMesh();

const SIDE = (name) => (name.startsWith('Left') ? 'L' : name.startsWith('Right') ? 'R' : 'C');
// left side yellow, right side blue, the middle light
const COLORS = { L: '#f2b84b', R: '#4f95f0', C: '#F4ECD3' };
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
    this.yaw = -0.5; this.pitch = 0.15; this.zoom = 0.55;
    this.solved = null; this.frame = 0; this.showPoints = true; this.showHands = false;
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

  // look at the middle of where the figure moves, so a take that travels stays in the picture
  _pathCenter() {
    const S = this.solved;
    if (!S?.roots?.length) return [0, 0.85, 0];
    if (S._viewCenter) return S._viewCenter;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const r of S.roots) { x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[0]); z0 = Math.min(z0, r[2]); z1 = Math.max(z1, r[2]); }
    return (S._viewCenter = [(x0 + x1) / 2, 0.85, (z0 + z1) / 2]);
  }
  resetView() { this.yaw = this.frontView ? 0 : -0.5; this.pitch = this.frontView ? 0 : 0.15; this.zoom = this.frontView ? 1 : 0.55; this.panX = 0; this.panY = 0; this.draw(); }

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
        if (bone.joint) {
          if (bone.moved) this.onDragEnd?.();
          else {
            // two taps on the same joint within a moment: joint group
            const now = performance.now(), dbl = this._lastTap && this._lastTap.id === bone.joint && now - this._lastTap.t < 380;
            this._lastTap = dbl ? null : { id: bone.joint, t: now };
            this._jointTapAt = now;
            if (dbl && this.onDoubleJoint) this.onDoubleJoint(bone.joint); else this.onPickJoint?.(bone.joint);
          }
        }
        else if (bone.seg !== undefined && !bone.moved) this.onPick?.(bone.seg);
        bone = null;
      }
      pts.delete(e.pointerId); lastDist = 0; lastMid = null; if (pts.size === 1) last = [...pts.values()][0];
    };
    this.c.addEventListener('pointerup', up);
    this.c.addEventListener('pointercancel', up);
    this.c.addEventListener('contextmenu', (e) => e.preventDefault());
    this.c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.lockToVideo && this.onViewTransform) { this.onViewTransform({ k: Math.exp(-e.deltaY * 0.001), cx: e.clientX, cy: e.clientY }); return; } this.zoom = Math.max(0.4, Math.min(6, this.zoom * Math.exp(-e.deltaY * 0.001))); this.draw(); }, { passive: false });
    this.c.addEventListener('dblclick', () => { if (performance.now() - (this._jointTapAt || 0) < 600) return; this.resetView(); });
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
    let best = null, bd = 22 * (this.dpr || 1);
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
    this.target = handsOnly ? [0, 1.0, 0.15] : (this.solved?.viewTarget || (this.frontView ? [0, 0.85, 0] : this._pathCenter()));
    this.zoomMul = handsOnly ? 5 : (this.solved?.viewZoom || 1);
    // the user's own character takes over the picture
    if (this.char && this.solved && !handsOnly && this.char.active()) { this._drawChar(); return; }
    this.char?.hide?.();
    // floor grid
    ctx.lineWidth = 1 * this.dpr;
    ctx.strokeStyle = 'rgba(239,232,220,0.12)';
    // the floor is centred under the figure (where it moves), not at the world origin
    const gx = Math.round(((this.target && !this.frontView) ? this.target[0] : 0) / 0.25) * 0.25;
    const gz = Math.round(((this.target && !this.frontView) ? this.target[2] : 0) / 0.25) * 0.25;
    for (let i = -5; i <= 5; i++) {
      const a = this._project([gx + i * 0.25, 0, gz - 1.25]), b = this._project([gx + i * 0.25, 0, gz + 1.25]);
      const d = this._project([gx - 1.25, 0, gz + i * 0.25]), e = this._project([gx + 1.25, 0, gz + i * 0.25]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(d[0], d[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
    }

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
    // fingers are real joints of the rig, shown (and pickable) when 'Show hands with fingers' is on
    const hideFingers = !(this.showHands && sk.human);
    const hidden = (name) => hideFingers && isFinger(name);
    sk.bones.forEach(([name, parent], i) => {
      if (!parent || hidden(name)) return;
      // shoulders go straight out from the base of the neck, like real shoulders
      const from = sk.human && (name === 'LeftArm' || name === 'RightArm') ? pos[I.Neck] : pos[I[parent]];
      segs.push([from, pos[i], name, I[parent]]);
    });
    for (const name of Object.keys(S.ends)) if (I[name] !== undefined && !hidden(name)) segs.push([pos[I[name]], tipOf(name), name, I[name]]);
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
    this._joints = sk.bones.map(([name], i) => ({ id: name, w: pos[i], p: this._project(pos[i]) })).filter((j) => !hidden(j.id));
    for (const name of Object.keys(S.ends)) {
      if (I[name] === undefined || hidden(name)) continue;
      const w = tipOf(name);
      this._joints.push({ id: 'end:' + name, w, p: this._project(w) });
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (this.style === 'detailed') this._drawDetailed(S, sk, pos, W, L, proj, tipOf);
    else {
      proj.sort((s1, s2) => (s1[0][2] + s1[1][2]) - (s2[0][2] + s2[1][2]));
      const headItem = sk.human && S.ends.Head ? this._headEgg(pos[I.Head], tipOf('Head'), W[I.Head], false) : null;
      let headDone = !headItem;
      const propItem = I.Prop !== undefined ? this._propItem(S, pos[I.Prop], tipOf('Prop'), W[I.Prop]) : null;
      for (const [a, b, n, owner] of proj) {
        // the head itself is drawn as a head shape (in depth order)
        if (!headDone && (a[2] + b[2]) / 2 > headItem.z) { headItem.draw(); headDone = true; }
        if (headItem && n === 'Head' && owner === I.Head) continue;
        // the prop is drawn as the real thing (sword, racket …), not as a bone
        if (n === 'Prop') { if (owner === I.Prop && propItem) propItem.draw(); continue; }
        const col = n === 'Prop' ? '#d9d2c5' : COLORS[SIDE(n)];
        // squash & stretch: a stretched bone gets thinner, a squashed one thicker
        const thick = (L && owner >= 0 ? 1 / Math.sqrt(Math.max(0.2, L[owner])) : 1) * (isFinger(n) ? 0.45 : 1);
        this._bone(a, b, col, thick, n === 'Prop', isFinger(n));
      }
      if (!headDone) headItem.draw();
    }
    // joints: rig-style rings with a cross (like joints in Maya); the selected one is filled amber
    const rigLook = this.style !== 'detailed';
    for (const j of this._joints) {
      const s = j.p, sel = this.editable && (j.id === this.highlightId || (this.groupIds && this.groupIds.has(j.id)));
      if (!this.editable && j.id.startsWith('end:')) continue;
      if (rigLook && !sel) {
        const name = j.id.startsWith('end:') ? j.id.slice(4) : j.id;
        const col = name === 'Prop' ? '#d9d2c5' : COLORS[SIDE(name)];
        const r = (isFinger(name) ? (this.editable ? 2.6 : 2) : (this.editable ? 6 : 4.5)) * this.dpr;
        ctx.fillStyle = 'rgba(14,33,36,0.55)'; ctx.strokeStyle = col; ctx.lineWidth = 1.4 * this.dpr;
        ctx.beginPath(); ctx.arc(s[0], s[1], r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 1 * this.dpr; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(s[0] - r, s[1]); ctx.lineTo(s[0] + r, s[1]); ctx.moveTo(s[0], s[1] - r); ctx.lineTo(s[0], s[1] + r); ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.fillStyle = sel ? '#f2b84b' : '#0E2124';
      const fz = isFinger(j.id.replace(/^end:/, '')) ? 0.5 : 1;
      ctx.beginPath(); ctx.arc(s[0], s[1], (sel ? 6.5 : this.editable ? 4.5 : 2.5) * fz * this.dpr, 0, Math.PI * 2); ctx.fill();
      if (this.editable) { ctx.strokeStyle = sel ? '#ffffff' : 'rgba(239,232,220,0.7)'; ctx.lineWidth = (sel ? 2 : 1.2) * this.dpr; ctx.stroke(); }
      if (sel) { ctx.strokeStyle = 'rgba(242,184,75,0.55)'; ctx.lineWidth = 2 * this.dpr; ctx.beginPath(); ctx.arc(s[0], s[1], 12 * this.dpr, 0, Math.PI * 2); ctx.stroke(); }
    }
  }

  // a bone drawn like in a 3D program's rig: a long pyramid from the parent joint, pointing at the child
  _bone(a, b, col, thick = 1, thin = false, small = false) {
    const { ctx } = this;
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ux = dx / len, uy = dy / len, px = -uy, py = ux;
    const w = Math.max((small ? 1.2 : 3) * this.dpr, Math.min(12 * this.dpr, len * 0.18) * (small ? thick : 1)) * (small ? 1 : thick) * (thin ? 0.6 : 1);
    const m = [a[0] + ux * w * 1.2, a[1] + uy * w * 1.2]; // widest point just outside the joint ring
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(m[0] + px * w, m[1] + py * w);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(m[0] - px * w, m[1] - py * w);
    ctx.closePath();
    ctx.fillStyle = col; ctx.globalAlpha = 0.28; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = col; ctx.lineWidth = 1.5 * this.dpr; ctx.stroke();
    // the centre line, so the bone still reads clearly when it points at the camera
    ctx.globalAlpha = 0.6; ctx.lineWidth = 1 * this.dpr;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.globalAlpha = 1;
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
  // the skeleton's head: the planar head from Face Mode, turned with the head bone
  _headEgg(baseW, tipW, R, hi) {
    const { ctx } = this;
    const sc = v.len(v.sub(tipW, baseW)) * 0.95;
    const W = {}, P = {};
    // a face take added to the body take: the head shows its expressions
    const face = this.faceAt ? this.faceAt(this.frame | 0) : null;
    const shapeP = face ? headShape(face.V, face.marks) : HEAD.P;
    for (const [n, p] of Object.entries(shapeP)) {
      W[n] = v.add(baseW, q.rotate(R, [p[0] * sc, (p[1] + 0.8) * sc, (p[2] - 0.05) * sc]));
      P[n] = this._project(W[n]);
    }
    const center = v.add(baseW, q.rotate(R, [0, 0.8 * sc, -0.05 * sc]));
    const eye = this.viewAxis(), light = v.norm([-0.65, 0.45, 0.62]);
    // the planes-of-the-head model (with its own muscles), unless the simple head is chosen
    if (meshOf()) {
      loadMeshHead(meshOf());
      if (meshHeadReady(meshOf())) {
        const place = (p) => v.add(baseW, q.rotate(R, [p[0] * sc, (p[1] + 0.8) * sc, (p[2] - 0.05) * sc]));
        return { z: this._project(center)[2] + 0.01, draw: () => {
          drawMeshHead(meshOf(), ctx, face ? face.V : () => 0, face ? face.marks : null, face?.look || null, place, (p) => this._project(p),
            (n, kind) => toneRGB(n, kind, light, 0.45), meshSmooth());
        } };
      }
    }
    const faces = [], vN = {}, detail = 0; // the low-poly head is drawn flat
    for (const { ids, kind, side } of HEAD.polys) {
      const w = ids.map((n) => W[n]);
      const c = v.scale(w.reduce((a, p) => v.add(a, p), [0, 0, 0]), 1 / w.length);
      let n = [0, 0, 0];
      for (let i = 0; i < w.length; i++) n = v.add(n, v.cross(v.sub(w[i], c), v.sub(w[(i + 1) % w.length], c)));
      n = v.norm(n);
      if (v.dot(n, v.sub(c, center)) < 0) n = v.scale(n, -1);
      if (detail && SMOOTH_KIND(kind)) for (const k of ids) vN[k] = v.add(vN[k] || [0, 0, 0], n);
      const bias = kind === 'lid' ? 0.04 : kind === 'eyeball' ? 0.03 : kind === 'mouth' ? -0.02 : 0;
      if (kind !== 'eyeball' && kind !== 'lid' && kind !== 'mouth' && kind !== 'ear' && v.dot(n, eye) < -0.05) continue;
      const pts = ids.map((k) => P[k]);
      faces.push({ pts, ids, kind, n, w, z: pts.reduce((a, p) => a + p[2], 0) / pts.length + bias * sc, fill: planeTone(n, kind, light, 0.45, !detail), iris: kind === 'eyeball' && face?.look ? face.look(side) : null });
    }
    faces.sort((a, b) => a.z - b.z);
    return { z: this._project(center)[2] + 0.01, draw: () => {
      ctx.lineJoin = 'round';
      for (const f of faces) {
        if (detail && SMOOTH_KIND(f.kind)) {
          fillDetailed(ctx, f.w, f.ids.map((k) => cornerNormal(f.n, vN[k], detail)), (p) => this._project(p), (n) => planeTone(n, f.kind, light, 0.45, false), detail);
          continue;
        }
        ctx.beginPath(); f.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.fillStyle = f.fill; ctx.fill();
        if (!detail || hi) { ctx.strokeStyle = hi ? 'rgba(255,255,255,0.9)' : 'rgba(44,24,14,0.7)'; ctx.lineWidth = (hi ? 1.4 : 0.9) * this.dpr; ctx.stroke(); }
        if (f.iris) {
          // iris follows where the eyes look
          const xs = f.pts.map((p) => p[0]), ys = f.pts.map((p) => p[1]);
          const w = Math.max(...xs) - Math.min(...xs), ex = (Math.min(...xs) + Math.max(...xs)) / 2, ey = (Math.min(...ys) + Math.max(...ys)) / 2;
          ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(12,18,40,0.8)';
          ctx.beginPath(); ctx.arc(ex + f.iris[0] * w * 0.28, ey + f.iris[1] * w * 0.18, w * 0.15, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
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
    const L2 = Math.hypot(t[0] - g[0], t[1] - g[1]) || 1, ang = Math.atan2(t[1] - g[1], t[0] - g[0]);
    const guard = (u, w, col, wid = 0.025) => { const c = at(u); line([c[0] - nx * w * k, c[1] - ny * w * k], [c[0] + nx * w * k, c[1] + ny * w * k], wid, col); };
    const ring = (u, rLong, rShort, col, wid) => { const c = at(u); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5 * this.dpr, wid * k); ctx.beginPath(); ctx.ellipse(c[0], c[1], L2 * rLong, rShort * k, ang, 0, Math.PI * 2); ctx.stroke(); return c; };
    const disc = (u, rLong, rShort, col) => { const c = at(u); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(c[0], c[1], L2 * rLong, rShort * k, ang, 0, Math.PI * 2); ctx.fill(); };
    return { z: (g[2] + t[2]) / 2 + 0.005, draw: () => {
      const metal = hi ? '#ffffff' : '#cfd6dc', wood = hi ? '#ffffff' : '#a9794a', dark = '#3a3128', gold = '#b8963e', red = hi ? '#ffffff' : '#c8553d';
      ctx.lineCap = 'round';
      // with both hands the grip is long enough for the second hand
      const two = S.prop?.hand === 'B' ? (PROP_HOLD[kind]?.two ?? -0.1) : 0;
      if (two < 0) line(at(two - 0.045), at(0), kind === 'pingpong' || kind === 'stick' || kind === 'axe' || kind === 'spear' || kind === 'hockey' ? 0.032 : 0.03, kind === 'bat' || kind === 'pingpong' || kind === 'stick' || kind === 'axe' ? wood : dark);
      switch (kind) {
        case 'sword': // long sword: cross guard, broad straight blade
          line(at(-0.12), at(0.02), 0.035, dark); guard(0.02, 0.09, gold);
          line(at(0.03), at(0.97), 0.045, metal); line(at(0.9), at(1), 0.02, metal); break;
        case 'katana': { // long wrapped grip, round guard, slim slightly curved blade
          line(at(-0.25), at(0.0), 0.032, dark); disc(0.01, 0.03, 0.05, gold);
          ctx.strokeStyle = metal; ctx.lineWidth = Math.max(1.5 * this.dpr, 0.03 * k);
          const s0 = at(0.03), e = at(1), m = at(0.55);
          ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.quadraticCurveTo(m[0] + nx * 0.05 * k, m[1] + ny * 0.05 * k, e[0], e[1]); ctx.stroke(); break; }
        case 'dagger': // short blade
          line(at(-0.2), at(0.05), 0.03, dark); guard(0.05, 0.05, gold);
          line(at(0.06), at(0.92), 0.04, metal); line(at(0.85), at(1), 0.015, metal); break;
        case 'rapier': // thin long blade, cup guard
          line(at(-0.1), at(0.02), 0.028, dark); disc(0.03, 0.025, 0.055, gold); guard(0.04, 0.07, gold, 0.012);
          line(at(0.05), at(1), 0.016, metal); break;
        case 'golf':
          line(at(-0.05), at(0.25), 0.03, dark); line(at(0.25), at(1), 0.014, metal);
          { const e = at(1); ctx.fillStyle = metal; ctx.beginPath(); ctx.ellipse(e[0] + nx * 0.04 * k, e[1] + ny * 0.04 * k, 0.06 * k, 0.025 * k, Math.atan2(ny, nx), 0, Math.PI * 2); ctx.fill(); } break;
        case 'racket': { // tennis
          line(at(-0.05), at(0.42), 0.03, dark);
          ring(0.72, 0.29, 0.12, metal, 0.018); ctx.strokeStyle = 'rgba(207,214,220,0.35)'; ctx.lineWidth = 1; ctx.stroke(); break; }
        case 'badminton': // long thin shaft, small oval head
          line(at(-0.05), at(0.28), 0.028, dark); line(at(0.28), at(0.68), 0.008, metal);
          ring(0.84, 0.16, 0.075, metal, 0.012); break;
        case 'pingpong': // short handle, round red paddle
          line(at(-0.1), at(0.38), 0.032, wood); disc(0.7, 0.32, 0.075, red); break;
        case 'hockey': { // long shaft and a blade bent sideways at the end
          line(at(-0.05), at(0.92), 0.03, wood);
          const e = at(0.92); line(e, [e[0] + nx * 0.28 * k, e[1] + ny * 0.28 * k], 0.045, dark); break; }
        case 'axe': { // handle and a head on one side near the top
          line(at(-0.05), at(1), 0.035, wood);
          const h = at(0.86); ctx.fillStyle = metal; ctx.beginPath();
          ctx.moveTo(h[0], h[1]); ctx.lineTo(...at(0.98)); ctx.lineTo(at(1.0)[0] + nx * 0.17 * k, at(1.0)[1] + ny * 0.17 * k);
          ctx.lineTo(at(0.8)[0] + nx * 0.17 * k, at(0.8)[1] + ny * 0.17 * k); ctx.closePath(); ctx.fill(); break; }
        case 'spear': { // long shaft and a leaf-shaped point
          line(at(-0.15), at(0.9), 0.028, wood);
          const b0 = at(0.88), m = at(0.93), e = at(1); ctx.fillStyle = metal; ctx.beginPath();
          ctx.moveTo(b0[0], b0[1]); ctx.lineTo(m[0] + nx * 0.035 * k, m[1] + ny * 0.035 * k); ctx.lineTo(e[0], e[1]); ctx.lineTo(m[0] - nx * 0.035 * k, m[1] - ny * 0.035 * k); ctx.closePath(); ctx.fill(); break; }
        case 'bat':
          for (let i = 0; i < 6; i++) line(at(-0.08 + i * 0.18), at(0.1 + i * 0.18), 0.03 + i * 0.008, wood); break;
        default:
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
