// Gestus – timeline strip: playhead, time keys (draggable), holds, joint keys and locks.
const COL = { bg: '#1b1712', line: '#3a3229', amber: '#f2b84b', teal: '#5fc3d6', text: '#a89d8d', red: '#e5584f', cream: '#efe8dc' };

export class Timeline {
  constructor(canvas, cb) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.cb = cb;
    this.data = null; this.frame = 0; this.selected = -1; this.drag = null;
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
  // data: { count, keys:[{o,ease,hold}], poseKeys:[o...], locks:[{o0,o1,label}], pendingLock: o|null }
  set(data) { this.data = data; this.draw(); }
  setFrame(f) { this.frame = f; this.draw(); }

  _x(o) { const pad = 14 * this.dpr, n = Math.max(1, (this.data?.count || 1) - 1); return pad + (o / n) * (this.c.width - pad * 2); }
  _o(x) { const pad = 14 * this.dpr, n = Math.max(1, (this.data?.count || 1) - 1); return Math.round(Math.min(n, Math.max(0, ((x - pad) / (this.c.width - pad * 2)) * n))); }

  _bind() {
    const pos = (e) => { const r = this.c.getBoundingClientRect(); return [(e.clientX - r.left) * this.dpr, (e.clientY - r.top) * this.dpr]; };
    this.c.addEventListener('pointerdown', (e) => {
      if (!this.data) return;
      this.c.setPointerCapture(e.pointerId);
      const [x, y] = pos(e);
      const H = this.c.height;
      // grab a time key (not the first one) near the pointer in the upper half
      let hit = -1, best = 16 * this.dpr;
      if (y < H * 0.62) this.data.keys.forEach((k, i) => { const d = Math.abs(this._x(k.o) - x); if (i > 0 && d < best) { best = d; hit = i; } });
      if (hit >= 0) { this.drag = { i: hit, moved: false }; this.selected = hit; this.cb.onSelectKey?.(hit); }
      else { this.drag = { seek: true }; this.cb.onSeek?.(this._o(x)); }
      this.draw();
    });
    this.c.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const [x] = pos(e);
      if (this.drag.seek) this.cb.onSeek?.(this._o(x));
      else {
        if (!this.drag.moved) { this.drag.moved = true; this.cb.onDragStart?.(); }
        // dragging past the end stretches the take: allow going beyond the current length
        const pad = 14 * this.dpr, n = Math.max(1, this.data.count - 1);
        const o = Math.round(((x - pad) / (this.c.width - pad * 2)) * n);
        this.cb.onMoveKey?.(this.drag.i, o);
      }
    });
    const end = () => { if (this.drag && !this.drag.seek && this.drag.moved) this.cb.onDragEnd?.(); this.drag = null; };
    this.c.addEventListener('pointerup', end);
    this.c.addEventListener('pointercancel', end);
  }

  draw() {
    const { ctx, c } = this;
    const d = this.dpr || 1, W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    if (!this.data) return;
    const D = this.data;
    const top = 8 * d, mid = H * 0.5, lockY = H - 12 * d;
    // track
    ctx.fillStyle = COL.line;
    ctx.fillRect(this._x(0), mid - 2 * d, this._x(D.count - 1) - this._x(0), 4 * d);
    // holds (two keys on the same source frame)
    ctx.fillStyle = 'rgba(242,184,75,0.25)';
    for (let i = 0; i < D.keys.length - 1; i++) if (D.keys[i].hold) {
      const a = this._x(D.keys[i].o), b = this._x(D.keys[i + 1].o);
      ctx.fillRect(a, mid - 8 * d, b - a, 16 * d);
    }
    // frame ticks every second
    ctx.fillStyle = COL.text; ctx.font = `${10 * d}px system-ui, sans-serif`; ctx.textBaseline = 'top';
    if (D.fps) for (let o = 0; o < D.count; o += D.fps) {
      const x = this._x(o);
      ctx.fillRect(x, mid + 6 * d, 1 * d, 5 * d);
      ctx.fillText(`${Math.round(o / D.fps)}s`, x + 2 * d, mid + 8 * d);
    }
    // locks
    D.locks.forEach((l) => {
      const a = this._x(l.o0), b = this._x(Math.max(l.o0 + 1, l.o1));
      ctx.fillStyle = l.color || COL.teal;
      ctx.globalAlpha = 0.85; ctx.fillRect(a, lockY - 3 * d, b - a, 6 * d); ctx.globalAlpha = 1;
    });
    if (D.pendingLock !== null && D.pendingLock !== undefined) {
      ctx.fillStyle = COL.red; const x = this._x(D.pendingLock);
      ctx.fillRect(x - 1 * d, lockY - 6 * d, 2 * d, 12 * d);
    }
    // joint keys
    ctx.fillStyle = COL.teal;
    for (const o of D.poseKeys) { ctx.beginPath(); ctx.arc(this._x(o), mid, 4.5 * d, 0, Math.PI * 2); ctx.fill(); }
    // time keys (diamonds)
    D.keys.forEach((k, i) => {
      const x = this._x(k.o), s = (i === this.selected ? 8 : 6) * d;
      ctx.fillStyle = i === this.selected ? COL.cream : COL.amber;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + s, top + s); ctx.lineTo(x, top + 2 * s); ctx.lineTo(x - s, top + s); ctx.closePath(); ctx.fill();
    });
    // playhead
    const px = this._x(Math.min(this.frame, D.count - 1));
    ctx.fillStyle = COL.cream; ctx.fillRect(px - 1 * d, 2 * d, 2 * d, H - 4 * d);
  }
}
