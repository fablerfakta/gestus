// Gestus – the "planes of the head" model (CC0, mint.gg) driven by the same 51 ARKit face values as the simple head.
// The expressions move a set of handle points on the simple head (brows, lids, cheeks, nose, lips, jaw);
// every vertex of the model follows the handles near it, like muscles pulling the skin. Drawn with WebGL.
import { headShape } from './face3d.js';
import { loadRB, rbReady, drawRB } from './rbhead.js';

// handle points come with each model file (same space as the simple head: x = the character's left, y = up, z = forward)
const JAW = new Set(['lipLoMid', 'lipLoBot', 'chinTop', 'chinBot', 'lipLoEdge', 'lipLoB', 'lipLoOut', 'chinSide', 'jawMid']);
const base = (n) => n.replace(/(Left|Right)$/, '');
// how far a handle reaches (old-head units) and how much of the simple head's movement it gets
const GROUP = (b) =>
  /^lid/.test(b) ? [0.07, 0.5] : /^(brow|crease)/.test(b) ? [0.13, 0.6] : /^eye/.test(b) ? [0.08, 0.5]
  : /^(lip|corner)/.test(b) ? [0.1, 1] : /^chin|^jaw/.test(b) ? [0.22, 1] : /^(wing|nostril|tip|nbase|noseSide|bridge|glab)/.test(b) ? [0.09, 0.8]
  : [0.15, 0.85];

// two models: 'real' (a realistic bust, smooth) and 'planes' (a planes-of-the-head study); both CC0 from mint.gg
const MESHES = {}, LOADING = {};
export const meshHeadReady = (name = 'real') => (/^rb/.test(name) ? rbReady(name) : !!MESHES[name]);
export function loadMeshHead(name = 'real') {
  if (/^rb/.test(name)) return loadRB(name); // a Rocketbox head with its own ARKit shapes
  if (LOADING[name]) return LOADING[name];
  LOADING[name] = fetch(`assets/head-${name}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('head'))))
    .then((buf) => { MESHES[name] = build(buf); dispatchEvent(new Event('gestus-head-ready')); })
    .catch(() => { LOADING[name] = null; });
  return LOADING[name];
}

function build(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(0, true);
  const META = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))), HANDLES = META.handles;
  let o = 4 + jl;
  const nv = dv.getUint32(o, true), nt = dv.getUint32(o + 4, true);
  o += 8;
  const P = new Float32Array(buf.slice(o, o + nv * 12)); o += nv * 12;
  const I = new Uint16Array(buf.slice(o, o + nt * 6)); o += nt * 6;
  const region = new Uint8Array(buf.slice(o, o + nv)); o += nv;
  const flag = new Uint8Array(buf.slice(o, o + nv));
  const names = Object.keys(HANDLES), H = names.map((n) => HANDLES[n]);
  // per vertex: up to 6 handles and their weights
  const WI = new Int16Array(nv * 6).fill(-1), WW = new Float32Array(nv * 6);
  for (let i = 0; i < nv; i++) {
    const r = region[i];
    if (r === 5 && flag[i] < 3) continue; // the eyeball stays still
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    const c = [];
    names.forEach((n, h) => {
      const b = base(n);
      if (flag[i] >= 3) return; // irises: moved by the look direction only
      if (r === 2 ? !(JAW.has(b) || b === 'corner' || b === 'cheekLo') : JAW.has(b)) return;
      if (/^lid/.test(b) && r !== 3 && r !== 4) return;
      if (r === 3 && !/^(lidUp|brow|crease|eye)/.test(b)) return;
      if (r === 4 && !/^(lidLo|cheek|eye)/.test(b)) return;
      if (r === 3 && b === 'lidLo') return;
      if (r === 4 && b === 'lidUp') return;
      const [sig] = GROUP(b), d = Math.hypot(x - H[h][0], y - H[h][1], (z - H[h][2]) * 0.7);
      const w = Math.exp(-((d / sig) ** 2));
      if (w > 0.02) c.push([h, w]);
    });
    c.sort((a, b) => b[1] - a[1]);
    const top = c.slice(0, 6), sum = top.reduce((a, [, w]) => a + w, 0), k = sum > 1 ? 1 / sum : 1;
    top.forEach(([h, w], j) => { WI[i * 6 + j] = h; WW[i * 6 + j] = w * k; });
  }
  return { nv, nt, P, I, region, flag, names, H, WI, WW, eyes: META.eyes || null, rest: headShape(() => 0, null) };
}

// deformed vertex positions for an expression
function deform(m, V, marks, look) {
  const cur = headShape(V, marks);
  const D = m.names.map((n) => {
    const a = cur[n], b = m.rest[n];
    if (!a || !b) return [0, 0, 0];
    let f = GROUP(base(n))[1];
    if (m.eyes && /^lid/.test(base(n))) f *= 0.25;
    return [(a[0] - b[0]) * f, (a[1] - b[1]) * f, (a[2] - b[2]) * f];
  });
  const out = new Float32Array(m.nv * 3);
  const lL = look ? look('Left') : [0, 0], lR = look ? look('Right') : [0, 0];
  const lk = { 3: lL, 4: lR, 6: lL, 7: lR };
  for (let i = 0; i < m.nv; i++) {
    let x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2];
    for (let j = 0; j < 6; j++) {
      const h = m.WI[i * 6 + j]; if (h < 0) break;
      const w = m.WW[i * 6 + j], d = D[h];
      x += d[0] * w; y += d[1] * w; z += d[2] * w;
    }
    // a closing upper lid comes forward a little, so it covers the eyeball
    if (m.region[i] === 3) { const dy = y - m.P[i * 3 + 1]; if (dy < 0) z += -dy * 0.35; }
    const fl = m.flag[i];
    if (fl >= 3) { const [lx, ly] = lk[fl] || [0, 0]; x += lx * 0.045; y -= ly * 0.02; }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  return out;
}

// ---------- eyes: a white ball with iris and pupil that turns with the look, and lids outside it ----------
const D2R = Math.PI / 180;
const v3n = (p) => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
// triangles in head space: [[p0,p1,p2],[n0,n1,n2],[c0,c1,c2] (kind or rgb)]
function eyeTris(m, V, look) {
  const out = [];
  if (!m.eyes) return out;
  for (const side of ['Left', 'Right']) {
    const E = m.eyes[side]; if (!E) continue;
    const L = (n) => (V ? V(n + side) || 0 : 0);
    const [lx, ly] = look ? look(side) : [0, 0];
    const yaw = lx * 0.45, pitch = ly * 0.3 - 0.15, // at rest the iris sits a little high, its top under the upper lid
      cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const turn = ([x, y, z]) => { const y1 = y * cp - z * sp, z1 = y * sp + z * cp; return [x * cy + z1 * sy, y1, -x * sy + z1 * cy]; };
    const at = (u, r) => [E.c[0] + u[0] * r, E.c[1] + u[1] * r, E.c[2] + u[2] * r];
    // the ball: rings by angle from its front (pupil, iris, white)
    const TH = [0, 0.17, 0.175, 0.4, 0.46, 0.62, 0.9, 1.25, 1.6, 2.0], NA = 20;
    const ring = (th) => { const r = []; for (let k = 0; k < NA; k++) { const a = (2 * Math.PI * k) / NA; r.push(turn([Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), Math.cos(th)])); } return r; };
    const rings = TH.map(ring);
    for (let i = 0; i < TH.length - 1; i++) {
      const mid = (TH[i] + TH[i + 1]) / 2, kind = mid < 0.17 ? [84, 86, 90] : mid < 0.175 ? [70, 72, 76] : mid < 0.4 ? [156, 162, 166] : mid < 0.46 ? [100, 104, 108] : [214, 202, 186];
      for (let k = 0; k < NA; k++) {
        const a0 = rings[i][k], a1 = rings[i][(k + 1) % NA], b0 = rings[i + 1][k], b1 = rings[i + 1][(k + 1) % NA];
        out.push([[at(a0, E.r), at(b0, E.r), at(b1, E.r)], [a0, b0, b1], kind]);
        if (i > 0) out.push([[at(a0, E.r), at(b1, E.r), at(a1, E.r)], [a0, b1, a1], kind]);
      }
    }
    // lids: shells just outside the ball; the edge is where the lid stops (degrees above / below the middle)
    const blink = Math.min(1, L('eyeBlink')), wide = L('eyeWide'), squint = L('eyeSquint');
    let up = 24.5 + 12 * wide - 8 * squint, lo = -17.5 + 8 * squint + 15 * L('cheekSquint');
    up = up + (lo + 1 - up) * blink; if (up < lo + 1) up = lo + 1;
    const R = E.r * 1.07, AZ = 76, NAZ = 24;
    // the lids hug the ball more closely towards the corners, so they tuck in under the skin there
    const Rat = (A) => { const k = Math.min(1, Math.abs(A) / AZ); return E.r * (1.07 - 0.07 * k * k * k); };
    const u = (e, a) => [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
    const quad = (A, B, C, Dd, nA, nB, nC, nD, kind) => { out.push([[A, B, C], [nA, nB, nC], kind]); out.push([[A, C, Dd], [nA, nC, nD], kind]); };
    // the lids are fastened in the inner and outer corner: their edges curve from corner to corner
    // (the upper lid is highest a little towards the nose, the lower lid lowest a little towards the ear)
    const nasal = E.c[0] > 0 ? -1 : 1, AC = 64, cIn = -1, cOut = -3; // his eyes: open, almond-shaped, outer corners a touch lower
    const corner = (a) => { const t = (a * nasal + AC) / (2 * AC); return cIn + (cOut - cIn) * Math.min(1, Math.max(0, t)); };
    const arch = (a, peak) => { const x = (a - peak * nasal) / (AC + Math.abs(peak)); return Math.abs(x) >= 1 ? 0 : Math.pow(Math.cos(x * Math.PI / 2), 0.75); };
    const edgeOf = (a, upper) => {
      const c = corner(a), lo2 = c + (lo - c) * arch(a, -8), up2 = c + (up - c) * arch(a, 8);
      return upper ? Math.max(up2, lo2 + 0.6) : lo2;
    };
    const lid = (upper) => {
      const NE = 6, dir = upper ? 1 : -1, e1 = (upper ? 85 : 60) * dir;
      for (let k = 0; k < NAZ; k++) {
        const A0 = -AZ + (2 * AZ * k) / NAZ, A1 = -AZ + (2 * AZ * (k + 1)) / NAZ;
        const aa = A0 * D2R, ab = A1 * D2R, ea0 = edgeOf(A0, upper), eb0 = edgeOf(A1, upper), R0 = Rat(A0), R1 = Rat(A1);
        // the lid's skin, a shell in front of the ball
        for (let j = 0; j < NE; j++) {
          const f0 = j / NE, f1 = (j + 1) / NE;
          const p00 = u((ea0 + (e1 - ea0) * f0) * D2R, aa), p01 = u((eb0 + (e1 - eb0) * f0) * D2R, ab);
          const p10 = u((ea0 + (e1 - ea0) * f1) * D2R, aa), p11 = u((eb0 + (e1 - eb0) * f1) * D2R, ab);
          // away from its edge the lid sinks in towards the ball, so it disappears under the skin without a bump
          const s0 = 1 - 0.06 * f0 * f0, s1 = 1 - 0.06 * f1 * f1;
          quad(at(p00, R0 * s0), at(p10, R0 * s1), at(p11, R1 * s1), at(p01, R1 * s0), p00, p10, p11, p01, 'lid');
        }
        // the lid margin: its thick rounded edge turns in towards the ball, with the lash line on it
        const o0 = u(ea0 * D2R, aa), o1 = u(eb0 * D2R, ab), i0 = u((ea0 - dir * 1.5) * D2R, aa), i1 = u((eb0 - dir * 1.5) * D2R, ab);
        const dn = (p) => v3n([p[0], p[1] - dir * 0.8, p[2]]);
        quad(at(o0, R0), at(i0, E.r * 1.01), at(i1, E.r * 1.01), at(o1, R1), dn(o0), dn(i0), dn(i1), dn(o1), [92, 62, 50]);
        quad(at(o0, R0 * 1.003), at(u((ea0 + dir * 1.2) * D2R, aa), R0 * 1.003), at(u((eb0 + dir * 1.2) * D2R, ab), R1 * 1.003), at(o1, R1 * 1.003), o0, o0, o1, o1, [55, 36, 28]);
      }
    };
    lid(true);   // upper lid, from its edge up into the head
    lid(false);  // lower lid, from its edge down
  }
  return out;
}

// ---------- WebGL ----------
let gl = null, prog = null, buf = null, glCanvas = null, data = null;
function initGL() {
  if (gl) return gl;
  glCanvas = document.createElement('canvas');
  gl = glCanvas.getContext('webgl', { antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
  if (!gl) return null;
  const vs = 'attribute vec3 p; attribute vec3 c; attribute float hh; uniform vec2 s; varying vec3 vc; varying float vh; void main(){ vc = c; vh = hh; gl_Position = vec4(p.x / s.x * 2.0 - 1.0, 1.0 - p.y / s.y * 2.0, p.z, 1.0); }';
  // hair: shaved stubble, a darker tint with fine dark dots
  const fs = 'precision mediump float; varying vec3 vc; varying float vh; float hs(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec3 c = vc; float h = clamp(vh, 0.0, 1.0); if (h > 0.001) { float d = step(0.5, hs(floor(gl_FragCoord.xy / 1.5))); c = mix(c, c * vec3(0.84, 0.78, 0.72), h); c = mix(c, c * vec3(0.5, 0.38, 0.28), h * d * 0.75); } gl_FragColor = vec4(c, 1.0); }';
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  buf = gl.createBuffer();
  return gl;
}

const LIP = [1.0, 0.8, 0.86];
// draw the model. place(p) -> 3D point in the space the light is in; project(q) -> [x, y, depth] canvas pixels (bigger depth = closer)
// tone(normal, kind) -> [r, g, b] 0..255 (the same skin colours as the simple head); smooth: shared normals
export function drawMeshHead(name, ctx, V, marks, look, place, project, tone, smooth = false) {
  if (/^rb/.test(name)) return drawRB(name, ctx, V, place, project);
  const m = MESHES[name];
  if (!m || !initGL()) return false;
  const D = deform(m, V, marks, look);
  const Q = new Array(m.nv), S = new Float32Array(m.nv * 3);
  let zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < m.nv; i++) {
    const q = place([D[i * 3], D[i * 3 + 1], D[i * 3 + 2]]); Q[i] = q;
    const s = project(q); S[i * 3] = s[0]; S[i * 3 + 1] = s[1]; S[i * 3 + 2] = s[2];
    if (s[2] < zmin) zmin = s[2]; if (s[2] > zmax) zmax = s[2];
  }
  // face normals (pointing away from the head's centre)
  const nt = m.nt, FN = new Float32Array(nt * 3);
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < m.nv; i += 7) { cx += Q[i][0]; cy += Q[i][1]; cz += Q[i][2]; }
  const cnt = Math.ceil(m.nv / 7); cx /= cnt; cy /= cnt; cz /= cnt;
  for (let t = 0; t < nt; t++) {
    const a = Q[m.I[t * 3]], b = Q[m.I[t * 3 + 1]], c = Q[m.I[t * 3 + 2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (nx * (a[0] - cx) + ny * (a[1] - cy) + nz * (a[2] - cz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
    FN[t * 3] = nx; FN[t * 3 + 1] = ny; FN[t * 3 + 2] = nz;
  }
  let VN = null;
  if (smooth) {
    VN = new Float32Array(m.nv * 3);
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const i = m.I[t * 3 + k]; VN[i * 3] += FN[t * 3]; VN[i * 3 + 1] += FN[t * 3 + 1]; VN[i * 3 + 2] += FN[t * 3 + 2]; }
  }
  const colorOf = (i, n) => {
    const fl = m.flag[i];
    if (fl === 2) return tone(n, null).map((x) => x * 0.6); // inside of the mouth: skin colour in shadow
    if (fl === 8) return tone([0, 0, 1], null).map((x) => x * 0.72); // the cap under the neck: plain skin in soft shade
    if (fl === 3 || fl === 4) return [156, 162, 166]; // light blue-grey iris
    if (fl >= 6) return [84, 86, 90]; // pupil: grey
    const kind = m.region[i] === 5 && !m.eyes ? 'eyeball' : null;
    let c = tone(n, kind);
    return c;
  };
  const W = ctx.canvas.width, Hh = ctx.canvas.height;
  if (glCanvas.width !== W || glCanvas.height !== Hh) { glCanvas.width = W; glCanvas.height = Hh; }
  const ET = eyeTris(m, V, look);
  const need = (nt + ET.length) * 3 * 7;
  if (!data || data.length < need) data = new Float32Array(need);
  const zr = zmax - zmin || 1;
  let o = 0;
  for (let t = 0; t < nt; t++) {
    const flat = !smooth ? colorOf(m.I[t * 3], [FN[t * 3], FN[t * 3 + 1], FN[t * 3 + 2]]) : null;
    for (let k = 0; k < 3; k++) {
      const i = m.I[t * 3 + k];
      let c = flat;
      if (!c) { const l = Math.hypot(VN[i * 3], VN[i * 3 + 1], VN[i * 3 + 2]) || 1; c = colorOf(i, [VN[i * 3] / l, VN[i * 3 + 1] / l, VN[i * 3 + 2] / l]); }
      // the mouth inside and the irises sit a hair behind / in front, so the lips and lids decide
      data[o++] = S[i * 3]; data[o++] = S[i * 3 + 1]; data[o++] = 0.98 - 1.9 * (S[i * 3 + 2] - zmin) / zr;
      const fl = m.flag[i];
      data[o++] = c[0] / 255; data[o++] = c[1] / 255; data[o++] = c[2] / 255;
      data[o++] = fl === 9 ? 1 : fl === 10 ? 0.4 : 0; // how much hair
    }
  }
  // the eyes: placed like the rest of the head, shaded by the ball / lid normals
  for (const [pts, nrm, kind] of ET) {
    for (let k = 0; k < 3; k++) {
      const q = place(pts[k]), q2 = place([pts[k][0] + nrm[k][0] * 0.05, pts[k][1] + nrm[k][1] * 0.05, pts[k][2] + nrm[k][2] * 0.05]);
      let n = [q2[0] - q[0], q2[1] - q[1], q2[2] - q[2]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((x) => x / l);
      let c;
      if (Array.isArray(kind)) {
        // the ball is shaded so its roundness shows: darker towards its edges and in the shadow of the upper lid
        const t = tone(n, 'eyeball'); const sh = Math.min(1, (t[0] + t[1] + t[2]) / 600);
        const face = Math.pow(Math.max(0, n[2]), 0.8), up = Math.max(0, n[1]);
        const f = (0.8 + 0.25 * sh) * (0.42 + 0.58 * face) * (1 - 0.28 * up);
        c = kind.map((v) => v * f);
      }
      else c = tone(n, kind === 'eyeball' ? 'eyeball' : null);
      const sc = project(q);
      data[o++] = sc[0]; data[o++] = sc[1]; data[o++] = Math.max(-1, Math.min(1, 0.98 - 1.9 * (sc[2] - zmin) / zr));
      data[o++] = c[0] / 255; data[o++] = c[1] / 255; data[o++] = c[2] / 255; data[o++] = 0;
    }
  }

  gl.viewport(0, 0, W, Hh);
  gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, need), gl.DYNAMIC_DRAW);
  const pl = gl.getAttribLocation(prog, 'p'), cl = gl.getAttribLocation(prog, 'c'), hl = gl.getAttribLocation(prog, 'hh');
  gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(cl); gl.vertexAttribPointer(cl, 3, gl.FLOAT, false, 28, 12);
  if (hl >= 0) { gl.enableVertexAttribArray(hl); gl.vertexAttribPointer(hl, 1, gl.FLOAT, false, 28, 24); }
  gl.uniform2f(gl.getUniformLocation(prog, 's'), W, Hh);
  gl.drawArrays(gl.TRIANGLES, 0, (nt + ET.length) * 3);
  ctx.drawImage(glCanvas, 0, 0);
  return true;
}
