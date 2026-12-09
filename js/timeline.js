// Gestus – timeline strip: seconds ruler, playhead, key positions (diamonds), joint keys (dots) and locks.
// Keys can be dragged; a tap on a key asks the app to open its menu.
const COL = { bg: '#0E2124', line: '#2B5257', amber: '#f2b84b', teal: '#5fc3d6', text: '#D9D3B8', dim: '#5F7D7C', red: '#e5584f', cream: '#F4ECD3' };

export class Timeline {
  constructor(canvas, cb) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.cb = cb;
    this.data = null; this.frame = 0; this.selected = -1; this.selectedPose = null; this.drag = null;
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
  set(data) { this.data = data; this.draw(); }
  setFrame(f) { this.frame = f; this.draw(); }

  _pad() { return 14 * (this.dpr || 1); }
  _x(o) { const pad = this._pad(), n = Math.max(1, (this.data?.count || 1) - 1); return pad + (o / n) * (this.c.width - pad * 2); }
  _oRaw(x) { const pad = this._pad(), n = Math.max(1, (this.data?.count || 1) - 1); return Math.round(((x - pad) / (this.c.width - pad * 2)) * n); }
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
    this.c.addEventListener('pointerdown', (e) => {
      if (!this.data) return;
      this.c.setPointerCapture(e.pointerId);
      const [x, y] = pos(e);
      const hit = this._hit(x, y);
      this.cb.onPointer?.();
      if (hit) {
        this.drag = { ...hit, x0: x, moved: false };
        if (hit.type === 'time') { this.selected = hit.i; this.selectedPose = null; this.cb.onSelectKey?.(hit.i); }
        else { this.selectedPose = hit.s; this.selected = -1; }
      } else { this.drag = { seek: true }; this.cb.onSeek?.(this._o(x)); }
      this.draw();
    });
    this.c.addEventListener('pointermove', (e) => {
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
    });
    const end = () => {
      const d = this.drag; this.drag = null;
      if (!d || d.seek) return;
      if (d.moved) this.cb.onDragEnd?.();
      else {
        const R = this._rows();
        const [cx, cy] = this.css(this._x(d.o), d.type === 'time' ? R.key : R.mid);
        this.cb.onKeyMenu?.(d, cx, cy);
      }
    };
    this.c.addEventListener('pointerup', end);
    this.c.addEventListener('pointercancel', () => { this.drag = null; });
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
