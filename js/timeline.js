// Gestus – timeline strip: seconds ruler, playhead, key positions (diamonds), joint keys (dots) and locks.
// Keys can be dragged; a tap on a key asks the app to open its menu.
const COL = { bg: '#0E2124', line: '#2B5257', amber: '#f2b84b', teal: '#5fc3d6', text: '#D9D3B8', dim: '#5F7D7C', red: '#e5584f', cream: '#F4ECD3' };

export class Timeline {
  constructor(canvas, cb) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.cb = cb;
    this.data = null; this.frame = 0; this.selected = -1; this.selectedPose = null; this.drag = null;
    // zoom: the visible window starts at frame v0 and shows span frames (pinch with two fingers)
    this.v0 = 0; this.span = 0; this.pts = new Map(); this.pinch = null;
    this._bind();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const r = this.c.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.c.width = Math.max(1, Math.round(r.width * this.dpr));
    this.c.height = Math.max(1, Math.round(r.height * this.dpr));
    this.draw();
  }
  // data: { count, fps, keys:[{o,hold}], poseKeys:[{o,s}], locks:[{o0,o1,color}], pendingLock: o|null }
  set(data) { this.data = data; this._clampView(); this.draw(); }
  setFrame(f) {
    this.frame = f;
    // keep the playhead in view when zoomed in
    if (this.span && (f < this.v0 || f > this.v0 + this.span)) { this.v0 = f - this.span * 0.15; this._clampView(); }
    this.draw();
  }
  _n() { return Math.max(1, (this.data?.count || 1) - 1); }
  _clampView() {
    const n = this._n();
    if (!this.span || this.span >= n) { this.span = 0; this.v0 = 0; return; }
    this.v0 = Math.max(0, Math.min(n - this.span, this.v0));
  }
  _view() { return this.span ? [this.v0, this.span] : [0, this._n()]; }

  _pad() { return 14 * (this.dpr || 1); }
  _x(o) { const pad = this._pad(), [v0, sp] = this._view(); return pad + ((o - v0) / sp) * (this.c.width - pad * 2); }
  _oRaw(x) { const pad = this._pad(), [v0, sp] = this._view(); return Math.round(v0 + ((x - pad) / (this.c.width - pad * 2)) * sp); }
  _o(x) { return Math.min(Math.max(1, (this.data?.count || 1) - 1), Math.max(0, this._oRaw(x))); }
  // a slim timeline: seconds along the top, keys and joint keys on one line, locks along the bottom edge
  _rows() { const d = this.dpr || 1, H = this.c.height, top = 10 * d; return { ruler: top, key: (top + H) / 2, mid: (top + H) / 2, lock: H - 1.5 * d }; }
  // canvas pixel -> CSS pixel relative to the canvas (for placing the menu)
  css(x, y) { return [x / (this.dpr || 1), y / (this.dpr || 1)]; }

  _hit(x, y) {
    const d = this.dpr || 1, R = this._rows();
    let best = null, bd = 10 * d;
    void y;
    this.data.keys.forEach((k, i) => { const dd = Math.abs(this._x(k.o) - x); if (i > 0 && dd < bd) { bd = dd; best = { type: 'time', i, o: k.o }; } });
    if (!best) {
      bd = 14 * d;
      for (const p of this.data.poseKeys) { const dd = Math.abs(this._x(p.o) - x); if (dd < bd) { bd = dd; best = { type: 'pose', s: p.s, o: p.o }; } }
    }
    return best;
  }

  _bind() {
    const pos = (e) => { const r = this.c.getBoundingClientRect(); return [(e.clientX - r.left) * this.dpr, (e.clientY - r.top) * this.dpr]; };
    const startPinch = () => {
      const [a, b] = [...this.pts.values()];
      const mid = (a[0] + b[0]) / 2, pad = this._pad(), [v0, sp] = this._view();
      this.pinch = { dist: Math.max(10, Math.abs(a[0] - b[0])), span: sp, f: v0 + ((mid - pad) / (this.c.width - pad * 2)) * sp };
    };
    const down = (e) => {
      if (!this.data) return;
      try { this.c.setPointerCapture(e.pointerId); } catch {}
      this.pts.set(e.pointerId, pos(e));
      if (this.pts.size === 2) {
        // second finger: zoom instead of moving keys / seeking
        if (this.drag?.moved) this.cb.onDragEnd?.();
        this.drag = null; startPinch(); return;
      }
      if (this.pts.size > 2 || this.pinch) return;
      const [x, y] = pos(e);
      const hit = this._hit(x, y);
      this.cb.onPointer?.();
      if (hit) {
        this.drag = { ...hit, x0: x, moved: false };
        if (hit.type === 'time') { this.selected = hit.i; this.selectedPose = null; this.cb.onSelectKey?.(hit.i); }
        else { this.selectedPose = hit.s; this.selected = -1; }
      } else { this.drag = { seek: true }; this.cb.onSeek?.(this._o(x)); }
      this.draw();
    };
    const move = (e) => {
      if (this.pts.has(e.pointerId)) this.pts.set(e.pointerId, pos(e));
      if (this.pinch && this.pts.size >= 2) {
        const [a, b] = [...this.pts.values()];
        const n = this._n(), pad = this._pad(), w = this.c.width - pad * 2;
        const dist = Math.max(10, Math.abs(a[0] - b[0])), mid = (a[0] + b[0]) / 2;
        const sp = Math.max(Math.min(8, n), Math.min(n, this.pinch.span * this.pinch.dist / dist));
        this.span = sp >= n ? 0 : sp;
        this.v0 = this.pinch.f - ((mid - pad) / w) * sp; // the frame between the fingers stays under them
        this._clampView(); this.draw();
        return;
      }
      if (!this.drag) return;
      const [x] = pos(e);
      if (this.drag.seek) { this.cb.onSeek?.(this._o(x)); return; }
      if (!this.drag.moved && Math.abs(x - this.drag.x0) < 6 * this.dpr) return;
      if (!this.drag.moved) { this.drag.moved = true; this.cb.onDragStart?.(); }
      if (this.drag.type === 'time') {
        // dragging past the end stretches the take: allow going beyond the current length
        this.cb.onMoveKey?.(this.drag.i, this._oRaw(x));
      } else {
        const o = this._o(x);
        if (o !== this.drag.o) { const s = this.cb.onMovePose?.(this.drag.s, o); if (s !== undefined) { this.drag.s = s; this.drag.o = o; this.selectedPose = s; } }
      }
    };
    const end = (e) => {
      this.pts.delete(e.pointerId);
      if (this.pinch) { if (!this.pts.size) this.pinch = null; return; }
      const d = this.drag; this.drag = null;
      if (!d || d.seek) return;
      if (d.moved) this.cb.onDragEnd?.();
      else {
        const R = this._rows();
        const [cx, cy] = this.css(this._x(d.o), d.type === 'time' ? R.key : R.mid);
        this.cb.onKeyMenu?.(d, cx, cy);
      }
    };
    const cancel = (e) => { this.pts.delete(e.pointerId); if (!this.pts.size) this.pinch = null; this.drag = null; };
    // The timeline is thin, so a pinch often lands a finger just above it on the 3D view.
    // Catch touches in a band around it (and any second finger while one is on it) before
    // the 3D view sees them, so pinching zooms the timeline at once and never turns the rig.
    const inZone = (e) => {
      if (this.c.hidden || !this.data) return false;
      const r = this.c.getBoundingClientRect();
      return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 34 && e.clientY <= r.bottom + 4;
    };
    const mine = (e) => {
      if (e.target === this.c) return true;
      const t = e.target;
      if (t.closest?.('button, a, input, select, textarea, dialog, .more-menu, .key-menu')) return false;
      return inZone(e) || (this.pts.size > 0 && e.pointerType === 'touch');
    };
    const grab = (e) => { if (e.target !== this.c) { e.stopPropagation(); e.preventDefault(); } };
    addEventListener('pointerdown', (e) => { if (!mine(e)) return; grab(e); down(e); }, true);
    addEventListener('pointermove', (e) => { if (!this.pts.has(e.pointerId)) return; grab(e); move(e); }, true);
    addEventListener('pointerup', (e) => { if (!this.pts.has(e.pointerId)) return; grab(e); end(e); }, true);
    addEventListener('pointercancel', (e) => { if (!this.pts.has(e.pointerId)) return; grab(e); cancel(e); }, true);
  }

  draw() {
    const { ctx, c } = this;
    const d = this.dpr || 1, W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    if (!this.data) return;
    const D = this.data, R = this._rows();
    ctx.fillStyle = 'rgba(9,24,27,0.82)';
    ctx.fillRect(0, 0, W, H);
    // seconds: each second is its own coloured band, with the number in a field of its own just above it
    const top = R.ruler;
    ctx.fillStyle = 'rgba(14,33,36,0.95)';
    ctx.fillRect(0, 0, W, top);
    if (D.fps) {
      const secs = (D.count - 1) / D.fps;
      ctx.font = `600 ${8 * d}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      const every = (this._x(D.fps) - this._x(0)) > 22 * d ? 1 : (this._x(D.fps) - this._x(0)) > 10 * d ? 2 : 5;
      for (let i = 0; i < Math.ceil(secs - 1e-6); i++) {
        const x0 = this._x(i * D.fps), x1 = this._x(Math.min(D.count - 1, (i + 1) * D.fps));
        ctx.fillStyle = i % 2 ? 'rgba(95,195,214,0.3)' : 'rgba(95,195,214,0.12)';
        ctx.fillRect(x0, top, x1 - x0, H - top);
        // the number stands where its second begins (on the border between two bands)
        if (i % every === 0) { ctx.fillStyle = COL.text; ctx.textAlign = 'left'; ctx.fillText(`${i} s`, x0 + 1.5 * d, top / 2 + 0.5 * d); }
      }
      ctx.textAlign = 'start';
      // zoomed in far enough: frame numbers instead of seconds
      const pxF = (this._x(1) - this._x(0));
      if (pxF > 6 * d) {
        ctx.fillStyle = '#0E2124'; ctx.fillRect(0, 0, W, top);
        const step = [1, 2, 5, 10].find((k) => pxF * k >= 16 * d) || 10;
        const [v0, sp] = this._view();
        ctx.font = `600 ${7.5 * d}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        for (let o = Math.max(0, Math.floor(v0 / step) * step); o <= Math.min(D.count - 1, v0 + sp + step); o += step) {
          const x = this._x(o);
          if (x < 0 || x > W) continue;
          ctx.fillStyle = o % D.fps === 0 ? COL.amber : COL.text;
          ctx.fillText(String(o), x, top / 2 + 0.5 * d);
        }
        // a clear light line for every frame on the ruler
        for (let o = Math.max(0, Math.floor(v0)); o <= Math.min(D.count - 1, v0 + sp + 1); o++) {
          const x = Math.round(this._x(o));
          ctx.fillStyle = 'rgba(244,236,211,0.28)'; ctx.fillRect(x, top, Math.max(1, 0.75 * d), H - top);
          ctx.fillStyle = 'rgba(244,236,211,0.8)'; ctx.fillRect(x, H - 5 * d, Math.max(1, 0.75 * d), 5 * d);
        }
        ctx.textAlign = 'start';
      }
    }
    // holds (two keys on the same source frame)
    ctx.fillStyle = 'rgba(242,184,75,0.25)';
    for (let i = 0; i < D.keys.length - 1; i++) if (D.keys[i].hold) {
      const a = this._x(D.keys[i].o), b = this._x(D.keys[i + 1].o);
      ctx.fillRect(a, R.mid - 5 * d, b - a, 10 * d);
    }
    // locks
    D.locks.forEach((l) => {
      const a = this._x(l.o0), b = this._x(Math.max(l.o0 + 1, l.o1));
      ctx.fillStyle = l.color || COL.teal;
      ctx.globalAlpha = 0.85; ctx.fillRect(a, R.lock - 1.5 * d, b - a, 3 * d); ctx.globalAlpha = 1;
    });
    if (D.pendingLock !== null && D.pendingLock !== undefined) {
      ctx.fillStyle = COL.red; const x = this._x(D.pendingLock);
      ctx.fillRect(x - 1 * d, R.lock - 6 * d, 2 * d, 6 * d);
    }
    // joint keys (dots)
    for (const p of D.poseKeys) {
      const sel = this.selectedPose !== null && Math.abs(p.s - this.selectedPose) < 0.5;
      ctx.fillStyle = sel ? COL.cream : COL.teal;
      ctx.beginPath(); ctx.arc(this._x(p.o), R.mid, (sel ? 4.5 : 3.5) * d, 0, Math.PI * 2); ctx.fill();
    }
    // key positions (diamonds)
    D.keys.forEach((k, i) => {
      const x = this._x(k.o), s = (i === this.selected ? 6 : 5) * d, y = R.key;
      ctx.fillStyle = i === this.selected ? COL.cream : COL.amber;
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fill();
    });
    // playhead
    const px = this._x(Math.min(this.frame, D.count - 1));
    ctx.fillStyle = COL.cream; ctx.fillRect(px - 1 * d, R.ruler, 2 * d, H - R.ruler);
  }
}
