// Gestus – combine a front take with a side view of the same motion (a second camera).
// One camera has to guess depth; a camera from the side sees it directly. The two recordings are
// synced by matching how hands and feet move up and down (the same in both views), then the
// depth of every point is taken from the side view.
// Raw takes: { times: ms[], world: Float32Array(N*99) MediaPipe world coords (x right, y down, z away) }

const LIMBS = [13, 14, 15, 16, 25, 26, 27, 28];

function sampler(raw) {
  const T = raw.times, N = T.length;
  return (tms, lm, axis) => {
    if (tms < T[0] || tms > T[N - 1]) return NaN;
    let lo = 0, hi = N - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= tms) lo = m; else hi = m; }
    const u = T[hi] > T[lo] ? (tms - T[lo]) / (T[hi] - T[lo]) : 0;
    const a = raw.world[lo * 99 + lm * 3 + axis], b = raw.world[hi * 99 + lm * 3 + axis];
    return a + (b - a) * u;
  };
}

function corr(xs, ys) {
  const n = xs.length; if (n < 8) return 0;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
  mx /= n; my /= n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const a = xs[i] - mx, b = ys[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  return sxx > 1e-9 && syy > 1e-9 ? sxy / Math.sqrt(sxx * syy) : 0;
}

// Returns { world, offsetMs, sign, score } or null when the two takes don't match.
export function mergeSideView(front, side) {
  const F = sampler(front), Sd = sampler(side);
  const f0 = front.times[0], f1 = front.times[front.times.length - 1];
  const s0 = side.times[0], s1 = side.times[side.times.length - 1];
  const step = 1000 / 30;
  const grid = []; for (let t = f0; t <= f1; t += step) grid.push(t);
  const fy = LIMBS.map((lm) => grid.map((t) => F(t, lm, 1)));
  const need = Math.max(45, grid.length * 0.4);
  // the side view resampled on the same 30 fps grid (fast lookup while searching)
  const sgrid = []; for (let t = s0; t <= s1; t += step) sgrid.push(t);
  const sy = LIMBS.map((lm) => sgrid.map((t) => Sd(t, lm, 1)));
  // side time = front time + tau; the two phones were started within ±20 s of each other
  let best = null;
  const lo = Math.max(s0 - f1 + need * step, s0 - f0 - 20000), hi = Math.min(s1 - f0 - need * step, s0 - f0 + 20000);
  for (let tau = lo; tau <= hi; tau += step) {
    let sum = 0, cnt = 0;
    const shift = Math.round((f0 + tau - s0) / step);
    for (let k = 0; k < LIMBS.length; k++) {
      const xs = [], ys = [];
      for (let i = 0; i < grid.length; i++) {
        const j = i + shift; if (j < 0 || j >= sgrid.length) continue;
        const b = sy[k][j];
        if (Number.isFinite(b) && Number.isFinite(fy[k][i])) { xs.push(fy[k][i]); ys.push(b); }
      }
      if (xs.length >= need) { sum += corr(xs, ys); cnt++; }
    }
    const score = cnt ? sum / cnt : -1;
    if (!best || score > best.score) best = { tau: s0 + shift * step - f0, score };
  }
  if (!best || best.score < 0.45) return null;
  // which side was the second camera on? side x follows front depth, side depth follows front x (mirrored)
  let ev = 0;
  for (const lm of LIMBS) {
    const fz = [], sx = [], fx = [], sz = [];
    for (const t of grid) {
      const a = Sd(t + best.tau, lm, 0); if (!Number.isFinite(a)) continue;
      fz.push(F(t, lm, 2)); sx.push(a); fx.push(F(t, lm, 0)); sz.push(Sd(t + best.tau, lm, 2));
    }
    ev += corr(sx, fz) - corr(sz, fx);
  }
  const sign = ev >= 0 ? 1 : -1;
  const world = Float32Array.from(front.world);
  for (let i = 0; i < front.times.length; i++) {
    const ts = front.times[i] + best.tau;
    for (let lm = 0; lm < 33; lm++) {
      const x = Sd(ts, lm, 0);
      if (Number.isFinite(x)) world[i * 99 + lm * 3 + 2] = sign * x;
    }
  }
  return { world, offsetMs: best.tau, sign, score: best.score };
}
