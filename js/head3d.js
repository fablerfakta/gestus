// Gestus – the "planes of the head" model (CC0, mint.gg) driven by the same 51 ARKit face values as the simple head.
// The expressions move a set of handle points on the simple head (brows, lids, cheeks, nose, lips, jaw);
// every vertex of the model follows the handles near it, like muscles pulling the skin. Drawn with WebGL.
import { headShape } from './face3d.js';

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
export const meshHeadReady = (name = 'real') => !!MESHES[name];
export function loadMeshHead(name = 'real') {
  if (LOADING[name]) return LOADING[name];
  LOADING[name] = fetch(`assets/head-${name}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('head'))))
    .then((buf) => { MESHES[name] = build(buf); dispatchEvent(new Event('gestus-head-ready')); })
    .catch(() => { LOADING[name] = null; });
  return LOADING[name];
}

function build(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(0, true);
  const HANDLES = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))).handles;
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
  return { nv, nt, P, I, region, flag, names, H, WI, WW, rest: headShape(() => 0, null) };
}

// deformed vertex positions for an expression
function deform(m, V, marks, look) {
  const cur = headShape(V, marks);
  const D = m.names.map((n) => {
    const a = cur[n], b = m.rest[n];
    if (!a || !b) return [0, 0, 0];
    const f = GROUP(base(n))[1];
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

// ---------- WebGL ----------
let gl = null, prog = null, buf = null, glCanvas = null, data = null;
function initGL() {
  if (gl) return gl;
  glCanvas = document.createElement('canvas');
  gl = glCanvas.getContext('webgl', { antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
  if (!gl) return null;
  const vs = 'attribute vec3 p; attribute vec3 c; uniform vec2 s; varying vec3 vc; void main(){ vc = c; gl_Position = vec4(p.x / s.x * 2.0 - 1.0, 1.0 - p.y / s.y * 2.0, p.z, 1.0); }';
  const fs = 'precision mediump float; varying vec3 vc; void main(){ gl_FragColor = vec4(vc, 1.0); }';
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
    if (fl === 2) return [96, 52, 50]; // inside of the mouth: a soft dark red, not black
    if (fl === 3 || fl === 4) return [74, 78, 82]; // dark grey iris
    if (fl >= 6) return [58, 34, 22]; // pupil: dark brown
    const kind = m.region[i] === 5 ? 'eyeball' : null;
    let c = tone(n, kind);
    if (fl === 1) c = c.map((v, k) => v * LIP[k]);
    return c;
  };
  const W = ctx.canvas.width, Hh = ctx.canvas.height;
  if (glCanvas.width !== W || glCanvas.height !== Hh) { glCanvas.width = W; glCanvas.height = Hh; }
  const need = nt * 3 * 6;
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
      data[o++] = c[0] / 255; data[o++] = c[1] / 255; data[o++] = c[2] / 255;
    }
  }
  gl.viewport(0, 0, W, Hh);
  gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, need), gl.DYNAMIC_DRAW);
  const pl = gl.getAttribLocation(prog, 'p'), cl = gl.getAttribLocation(prog, 'c');
  gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(cl); gl.vertexAttribPointer(cl, 3, gl.FLOAT, false, 24, 12);
  gl.uniform2f(gl.getUniformLocation(prog, 's'), W, Hh);
  gl.drawArrays(gl.TRIANGLES, 0, nt * 3);
  ctx.drawImage(glCanvas, 0, 0);
  return true;
}
