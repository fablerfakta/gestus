// Gestus – draws the user's own character (skinned mesh) with WebGL2, with the same camera as the skeleton view.
import { m4 } from './glb.js';

const VS = `#version 300 es
in vec3 aPos; in vec3 aNrm; in vec2 aUv; in vec4 aJoints; in vec4 aWeights;
uniform mat4 uViewProj; uniform mat4 uModel; uniform bool uSkinned;
uniform highp sampler2D uBones;
out vec3 vNrm; out vec2 vUv;
mat4 bone(float i) {
  int r = int(i);
  return mat4(texelFetch(uBones, ivec2(0, r), 0), texelFetch(uBones, ivec2(1, r), 0), texelFetch(uBones, ivec2(2, r), 0), texelFetch(uBones, ivec2(3, r), 0));
}
void main() {
  mat4 M = uModel;
  if (uSkinned) {
    float s = aWeights.x + aWeights.y + aWeights.z + aWeights.w;
    vec4 w = s > 0.0 ? aWeights / s : vec4(1.0, 0.0, 0.0, 0.0);
    M = bone(aJoints.x) * w.x + bone(aJoints.y) * w.y + bone(aJoints.z) * w.z + bone(aJoints.w) * w.w;
  }
  vec4 p = M * vec4(aPos, 1.0);
  vNrm = normalize(mat3(M) * aNrm);
  vUv = aUv;
  gl_Position = uViewProj * p;
}`;
const FS = `#version 300 es
precision mediump float;
in vec3 vNrm; in vec2 vUv;
uniform vec4 uColor; uniform bool uTex; uniform sampler2D uImg;
out vec4 o;
void main() {
  vec4 c = uColor;
  if (uTex) c *= texture(uImg, vUv);
  vec3 n = normalize(vNrm);
  float d = max(dot(n, normalize(vec3(-0.5, 0.75, 0.6))), 0.0);
  float l = 0.42 + 0.58 * d;
  o = vec4(c.rgb * l, 1.0);
}`;
const LINE_VS = `#version 300 es
in vec3 aPos; uniform mat4 uViewProj; void main() { gl_Position = uViewProj * vec4(aPos, 1.0); }`;
const LINE_FS = `#version 300 es
precision mediump float; uniform vec4 uColor; out vec4 o; void main() { o = uColor; }`;

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

export class CharView {
  constructor(canvas) {
    this.c = canvas;
    this.gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!this.gl) throw new Error('no-webgl2');
    const gl = this.gl;
    this.prog = compile(gl, VS, FS);
    this.lineProg = compile(gl, LINE_VS, LINE_FS);
    this.boneTex = gl.createTexture();
    this.grid = this._gridBuffer();
    this.model = null;
  }
  setModel(model) {
    const gl = this.gl;
    for (const d of this.draws || []) { gl.deleteVertexArray(d.vao); d.tex && gl.deleteTexture(d.tex); }
    this.model = model;
    this.draws = model ? model.prims.map((p) => this._upload(p)) : [];
  }
  _upload(p) {
    const gl = this.gl, prog = this.prog;
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const attr = (name, data, size) => {
      const loc = gl.getAttribLocation(prog, name); if (loc < 0) return;
      if (!data) { gl.disableVertexAttribArray(loc); gl.vertexAttrib4f(loc, 0, 0, 0, 0); return; }
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    attr('aPos', p.pos, 3);
    attr('aNrm', p.nrm || flatNormals(p), 3);
    attr('aUv', p.uv, 2);
    attr('aJoints', p.joints, 4);
    attr('aWeights', p.weights, 4);
    let count = p.pos.length / 3, indexType = null;
    if (p.index) {
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      const idx = p.index instanceof Uint16Array ? p.index : Uint32Array.from(p.index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      count = idx.length; indexType = idx instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
    }
    gl.bindVertexArray(null);
    let tex = null;
    if (p.material.image && p.uv) {
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.material.image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    return { vao, count, indexType, tex, color: p.material.color, skinned: p.skin !== undefined && !!p.joints, node: p.node, skin: p.skin };
  }
  _gridBuffer() {
    const gl = this.gl, pts = [];
    for (let i = -4; i <= 4; i++) { pts.push(i * 0.25, 0, -1, i * 0.25, 0, 1, -1, 0, i * 0.25, 1, 0, i * 0.25); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.lineProg, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return { vao, count: pts.length / 3 };
  }
  resize(w, h) { if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } }
  clear() { const gl = this.gl; gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  // world: node world matrices; cam: the skeleton view's camera (see Viewer.camera())
  render(world, cam, { grid = true } = {}) {
    const gl = this.gl;
    this.clear();
    if (!this.model) return;
    const VP = viewProj(cam, this.c.width, this.c.height);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (grid) {
      gl.useProgram(this.lineProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uViewProj'), false, VP);
      gl.uniform4f(gl.getUniformLocation(this.lineProg, 'uColor'), 0.11, 0.1, 0.09, 0.12);
      gl.bindVertexArray(this.grid.vao); gl.drawArrays(gl.LINES, 0, this.grid.count);
    }
    gl.useProgram(this.prog);
    const U = (n) => gl.getUniformLocation(this.prog, n);
    gl.uniformMatrix4fv(U('uViewProj'), false, VP);
    gl.uniform1i(U('uBones'), 1); gl.uniform1i(U('uImg'), 0);
    let lastSkin = -2;
    for (const d of this.draws) {
      if (d.skinned && d.skin !== lastSkin) {
        const sk = this.model.skins[d.skin], n = sk.joints.length;
        const data = new Float32Array(n * 16);
        for (let j = 0; j < n; j++) {
          const ibm = sk.ibm ? Array.from(sk.ibm.subarray(j * 16, j * 16 + 16)) : m4.id();
          data.set(m4.mul(world[sk.joints[j]], ibm), j * 16);
        }
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.boneTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, n, 0, gl.RGBA, gl.FLOAT, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        lastSkin = d.skin;
      }
      gl.uniform1i(U('uSkinned'), d.skinned ? 1 : 0);
      gl.uniformMatrix4fv(U('uModel'), false, world[d.node] || m4.id());
      gl.uniform4fv(U('uColor'), d.color);
      gl.uniform1i(U('uTex'), d.tex ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, d.tex);
      gl.bindVertexArray(d.vao);
      if (d.indexType) gl.drawElements(gl.TRIANGLES, d.count, d.indexType, 0); else gl.drawArrays(gl.TRIANGLES, 0, d.count);
    }
    gl.bindVertexArray(null);
  }
}

function flatNormals(p) {
  const n = new Float32Array(p.pos.length);
  for (let i = 0; i < n.length; i += 3) n[i + 1] = 1;
  return n;
}

// The skeleton view's projection (Viewer._project) as a 4x4 clip-space matrix.
function viewProj(cam, W, H) {
  const { yaw, pitch, target, F, panX, panY, centerY, dist } = cam;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // view: x1 = cy*x0 + sy*z0; y2 = cp*y0 - sp*(-sy*x0 + cy*z0); z2 = sp*y0 + cp*(-sy*x0 + cy*z0)
  const R = [ // column-major rows: x1, y2, z2
    cy, sp * sy, -cp * sy, 0,
    0, cp, sp, 0,
    sy, -sp * cy, cp * cy, 0,
    0, 0, 0, 1,
  ];
  const T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -target[0], -target[1], -target[2], 1];
  const n = 0.05, f = 60, kx = (2 * panX) / W, ky = 1 - 2 * centerY - (2 * panY) / H;
  // d = dist - z2; clip.x = 2F/W*x1 + kx*d; clip.y = 2F/H*y2 + ky*d; clip.w = d
  const A = (f + n) / (f - n), B = (2 * f * n) / (f - n);
  const P = [
    (2 * F) / W, 0, 0, 0,
    0, (2 * F) / H, 0, 0,
    -kx, -ky, -A, -1,
    kx * dist, ky * dist, A * dist - B, dist,
  ];
  return new Float32Array(m4.mul(P, m4.mul(R, T)));
}
