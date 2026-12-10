// Gestus – Microsoft Rocketbox heads (MIT licence). Each head comes with its own 52 ARKit blendshapes,
// so the face values drive the model directly: blinks, gaze, brows, cheeks, mouth and jaw are the model's own.
// Files per head: assets/rb/<name>.bin (mesh, uv, shapes), <name>.jpg (skin), <name>_hair.webp (hair and lashes, with alpha).

const MODELS = {}, LOADING = {};
export const rbReady = (name) => !!MODELS[name];
export function loadRB(name) {
  if (LOADING[name]) return LOADING[name];
  const img = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  LOADING[name] = Promise.all([
    fetch(`assets/rb/${name}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('rb')))),
    img(`assets/rb/${name}.jpg`), img(`assets/rb/${name}_hair.webp`),
  ]).then(([buf, skin, hair]) => { MODELS[name] = parse(buf); MODELS[name].skin = skin; MODELS[name].hair = hair; dispatchEvent(new Event('gestus-head-ready')); })
    .catch(() => { LOADING[name] = null; });
  return LOADING[name];
}

function parse(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(0, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl)));
  let o = 4 + jl; o += (4 - (o % 4)) % 4;
  const nv = meta.nv, nt = meta.nt;
  const P = new Float32Array(buf, o, nv * 3); o += nv * 12;
  const UV = new Float32Array(buf, o, nv * 2); o += nv * 8;
  const G = new Uint16Array(buf, o, nv); o += nv * 2;
  const K = new Uint8Array(buf, o, nv); o += nv; o += (4 - (o % 4)) % 4;
  const I = new Uint16Array(buf, o, nt * 3); o += nt * 6; o += (4 - (o % 4)) % 4;
  const shapes = [];
  for (const [name, n] of meta.shapes) {
    const idx = new Uint16Array(buf, o, n); o += n * 2; o += (4 - (o % 4)) % 4;
    const d = new Float32Array(buf, o, n * 3); o += n * 12;
    shapes.push({ name, idx, d });
  }
  let ng = 0; for (let i = 0; i < nv; i++) ng = Math.max(ng, G[i] + 1);
  return { nv, nt, P, UV, G, K, I, ng, shapes, tex: null };
}

let gl = null, prog = null, vbuf = null, ibuf = null, cnv = null, data = null, gpos = null, gnrm = null;
function initGL() {
  if (gl) return gl;
  cnv = document.createElement('canvas');
  gl = cnv.getContext('webgl', { antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
  if (!gl) return null;
  const vs = 'attribute vec3 p; attribute vec2 t; attribute vec3 n; attribute float k; uniform vec2 s; varying vec2 vt; varying vec3 vn; varying float vk;'
    + ' void main(){ vt = t; vn = n; vk = k; gl_Position = vec4(p.x / s.x * 2.0 - 1.0, 1.0 - p.y / s.y * 2.0, p.z, 1.0); }';
  // soft light from the upper left in front, a little fill from the right, so the skin texture keeps its own colour
  const fs = 'precision mediump float; varying vec2 vt; varying vec3 vn; varying float vk; uniform sampler2D skin; uniform sampler2D hair;'
    + ' void main(){ vec3 n = normalize(vn); vec4 c = vk > 0.5 ? texture2D(hair, vt) : texture2D(skin, vt);'
    + ' if (vk > 0.5 && c.a < 0.4) discard;'
    + ' float l = 0.62 + 0.55 * max(0.0, dot(n, normalize(vec3(-0.45, 0.55, 0.75)))) + 0.15 * max(0.0, dot(n, normalize(vec3(0.8, 0.1, 0.4))));'
    + ' gl_FragColor = vec4(c.rgb * l, 1.0); }';
  const sh = (ty, src) => { const x = gl.createShader(ty); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  vbuf = gl.createBuffer(); ibuf = gl.createBuffer();
  return gl;
}
function texOf(m) {
  if (m.tex && m.tex.gl === gl) return m.tex;
  const mk = (img) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  };
  m.tex = { gl, skin: mk(m.skin), hair: mk(m.hair) };
  return m.tex;
}

// draw one frame. V(name) -> ARKit value 0..1; place(p) turns a point of the head (head space) into light space;
// project(q) -> [x, y, depth] canvas pixels (bigger depth = closer)
export function drawRB(name, ctx, V, place, project) {
  const m = MODELS[name]; if (!m || !initGL()) return false;
  const { nv, nt, P, UV, G, K, I } = m;
  // the shape: rest + every ARKit shape at its weight
  const X = new Float32Array(P);
  for (const s of m.shapes) {
    const w = Math.max(0, Math.min(1, V(s.name) || 0)); if (w < 0.002) continue;
    const { idx, d } = s;
    for (let j = 0; j < idx.length; j++) { const i = idx[j] * 3; X[i] += d[j * 3] * w; X[i + 1] += d[j * 3 + 1] * w; X[i + 2] += d[j * 3 + 2] * w; }
  }
  // placed (turned) points, their screen position, and smooth normals shared across uv seams
  if (!gpos || gpos.length < nv * 3) { gpos = new Float32Array(nv * 3); }
  if (!gnrm || gnrm.length < m.ng * 3) gnrm = new Float32Array(m.ng * 3); else gnrm.fill(0, 0, m.ng * 3);
  const S = new Float32Array(nv * 3);
  let zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < nv; i++) {
    const q = place([X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]);
    gpos[i * 3] = q[0]; gpos[i * 3 + 1] = q[1]; gpos[i * 3 + 2] = q[2];
    const sc = project(q); S[i * 3] = sc[0]; S[i * 3 + 1] = sc[1]; S[i * 3 + 2] = sc[2];
    if (sc[2] < zmin) zmin = sc[2]; if (sc[2] > zmax) zmax = sc[2];
  }
  for (let t = 0; t < nt; t++) {
    const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
    const ux = gpos[b * 3] - gpos[a * 3], uy = gpos[b * 3 + 1] - gpos[a * 3 + 1], uz = gpos[b * 3 + 2] - gpos[a * 3 + 2];
    const vx = gpos[c * 3] - gpos[a * 3], vy = gpos[c * 3 + 1] - gpos[a * 3 + 1], vz = gpos[c * 3 + 2] - gpos[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { const g = G[v] * 3; gnrm[g] += nx; gnrm[g + 1] += ny; gnrm[g + 2] += nz; }
  }
  const W = ctx.canvas.width, H = ctx.canvas.height;
  if (cnv.width !== W || cnv.height !== H) { cnv.width = W; cnv.height = H; }
  const need = nv * 9;
  if (!data || data.length < need) data = new Float32Array(need);
  const zr = zmax - zmin || 1;
  for (let i = 0; i < nv; i++) {
    const o = i * 9, g = G[i] * 3;
    let nx = gnrm[g], ny = gnrm[g + 1], nz = gnrm[g + 2]; const l = Math.hypot(nx, ny, nz) || 1;
    data[o] = S[i * 3]; data[o + 1] = S[i * 3 + 1]; data[o + 2] = 0.98 - 1.9 * (S[i * 3 + 2] - zmin) / zr;
    data[o + 3] = UV[i * 2]; data[o + 4] = UV[i * 2 + 1];
    data[o + 5] = nx / l; data[o + 6] = ny / l; data[o + 7] = nz / l; data[o + 8] = K[i];
  }
  const tx = texOf(m);
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbuf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, need), gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  const at = (nm, n, off) => { const l = gl.getAttribLocation(prog, nm); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, off); };
  at('p', 3, 0); at('t', 2, 12); at('n', 3, 20); at('k', 1, 32);
  gl.uniform2f(gl.getUniformLocation(prog, 's'), W, H);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.skin); gl.uniform1i(gl.getUniformLocation(prog, 'skin'), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx.hair); gl.uniform1i(gl.getUniformLocation(prog, 'hair'), 1);
  gl.drawElements(gl.TRIANGLES, nt * 3, gl.UNSIGNED_SHORT, 0);
  ctx.drawImage(cnv, 0, 0);
  return true;
}
