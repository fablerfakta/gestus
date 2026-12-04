// Gestus – synthetic example recording (wave, squat, sway) so the app can be tried without a camera.
import { v, q } from './solver.js';

const D = Math.PI / 180;
const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

// internal coords: Y up, facing +Z, left = +X, origin hip centre
function pose(t) {
  const P = new Array(33).fill(null).map(() => [0, 0, 0]);
  const squat = smooth(1.6, 2.3, t) * (1 - smooth(2.9, 3.6, t));
  const a1 = 55 * D * squat, a2 = -45 * D * squat;
  const lean = 25 * D * squat;
  const L = 0.42;
  const drop = L * (2 - Math.cos(a1) - Math.cos(a2));

  // legs (hips are the origin, so the feet rise when squatting)
  for (const [side, hip, knee, ankle, heel, toe] of [[1, 23, 25, 27, 29, 31], [-1, 24, 26, 28, 30, 32]]) {
    P[hip] = [0.1 * side, 0, 0];
    P[knee] = v.add(P[hip], v.scale([0.02 * side, -Math.cos(a1), Math.sin(a1)], L));
    P[ankle] = v.add(P[knee], v.scale([0, -Math.cos(a2), Math.sin(a2)], L));
    P[heel] = v.add(P[ankle], [0, -0.06, -0.05]);
    P[toe] = v.add(P[ankle], [0.01 * side, -0.07, 0.15]);
  }

  // upper body, then lean it forward around the hip centre
  const up = [];
  const shY = 0.5;
  up[11] = [0.18, shY, 0]; up[12] = [-0.18, shY, 0];
  // left arm hangs and swings a little
  const sw = 10 * D * Math.sin(t * 2.4);
  up[13] = v.add(up[11], v.scale([0.08, -Math.cos(sw), Math.sin(sw)], 0.28));
  up[15] = v.add(up[13], v.scale([0.05, -Math.cos(sw + 20 * D), Math.sin(sw + 20 * D)], 0.25));
  // right arm waves
  const raise = smooth(0.2, 0.8, t) * (1 - smooth(3.6, 4.2, t));
  const ua = v.norm(v.lerp([-0.1, -1, 0], [-0.75, 0.65, 0.1], raise));
  up[14] = v.add(up[12], v.scale(ua, 0.28));
  const phi = (25 * Math.sin(t * 2 * Math.PI * 1.4)) * D * raise;
  const fa = v.norm(v.lerp([-0.05, -1, 0.1], [-Math.sin(phi), Math.cos(phi), 0.15], raise));
  up[16] = v.add(up[14], v.scale(fa, 0.25));
  // hands
  for (const [w, idx, pinky, thumb, f, s] of [[15, 19, 17, 21, v.norm(v.sub(up[15], up[13])), 1], [16, 20, 18, 22, fa, -1]]) {
    up[idx] = v.add(up[w], v.add(v.scale(f, 0.08), [0, 0, 0.025]));
    up[pinky] = v.add(up[w], v.add(v.scale(f, 0.07), [0, 0, -0.025]));
    up[thumb] = v.add(up[w], v.add(v.scale(f, 0.04), [0.01 * s, 0, 0.04]));
  }
  // head (turns a little)
  const yaw = 15 * D * Math.sin(t * 1.3);
  const hq = q.axisAngle([0, 1, 0], yaw);
  const neck = [0, shY, 0];
  const hp = (o) => v.add(neck, q.rotate(hq, o));
  up[0] = hp([0, 0.15, 0.1]);
  up[1] = hp([0.02, 0.18, 0.085]); up[2] = hp([0.035, 0.18, 0.085]); up[3] = hp([0.05, 0.18, 0.08]);
  up[4] = hp([-0.02, 0.18, 0.085]); up[5] = hp([-0.035, 0.18, 0.085]); up[6] = hp([-0.05, 0.18, 0.08]);
  up[7] = hp([0.075, 0.165, -0.01]); up[8] = hp([-0.075, 0.165, -0.01]);
  up[9] = hp([0.02, 0.12, 0.09]); up[10] = hp([-0.02, 0.12, 0.09]);
  const lq = q.axisAngle([1, 0, 0], lean);
  for (let i = 0; i <= 22; i++) if (up[i]) P[i] = q.rotate(lq, up[i]);

  const sway = 0.12 * Math.sin(t * 1.1) * (1 - squat);
  return { P, drop, sway };
}

export function makeSampleRaw(seconds = 4.5, fps = 30) {
  const n = Math.round(seconds * fps);
  const aspect = 9 / 16, s = 2.2;
  const times = [], world = new Float32Array(n * 99), vis = new Float32Array(n * 33).fill(1);
  const hip = new Float32Array(n * 2), scale = new Float32Array(n).fill(s);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    times.push(t * 1000 + rnd() * 6);
    const { P, drop, sway } = pose(t);
    for (let j = 0; j < 33; j++) {
      // internal -> MediaPipe world (x, -y, -z) plus a little tracker noise
      world[i * 99 + j * 3] = P[j][0] + rnd() * 0.006;
      world[i * 99 + j * 3 + 1] = -P[j][1] + rnd() * 0.006;
      world[i * 99 + j * 3 + 2] = -P[j][2] + rnd() * 0.01;
    }
    hip[i * 2] = 0.5 + sway / (aspect * s);
    hip[i * 2 + 1] = 0.55 + drop / s;
  }
  times.sort((a, b) => a - b);
  return { times, world, vis, hip, scale, aspect };
}
