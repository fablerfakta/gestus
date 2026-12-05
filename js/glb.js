// Gestus – read a rigged character from a .glb file (glTF 2.0, binary) and write it back with an animation.
// No libraries: only what a skinned character needs (nodes, skins, meshes, base colour textures).

// ---------- 4x4 matrices (column-major, like glTF) ----------
export const m4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  },
  trs(t, r, s) {
    const [x, y, z, w] = r, [sx, sy, sz] = s;
    const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
    return [
      (1 - 2 * (yy + zz)) * sx, 2 * (xy + wz) * sx, 2 * (xz - wy) * sx, 0,
      2 * (xy - wz) * sy, (1 - 2 * (xx + zz)) * sy, 2 * (yz + wx) * sy, 0,
      2 * (xz + wy) * sz, 2 * (yz - wx) * sz, (1 - 2 * (xx + yy)) * sz, 0,
      t[0], t[1], t[2], 1,
    ];
  },
  apply(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; },
  invert(m) {
    const a = m, o = new Array(16);
    const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4];
    const b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
    const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12];
    const b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return m4.id();
    det = 1 / det;
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * det; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * det;
    o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * det; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * det;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * det; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * det;
    o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * det; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * det;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * det; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * det;
    o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * det; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * det;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * det; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * det;
    o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * det; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * det;
    return o;
  },
  // translation, rotation (quaternion x,y,z,w), scale of a matrix without shear
  decompose(m) {
    const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
    const r = rotOf([m[0] / sx, m[1] / sx, m[2] / sx], [m[4] / sy, m[5] / sy, m[6] / sy], [m[8] / sz, m[9] / sz, m[10] / sz]);
    return { t: [m[12], m[13], m[14]], r, s: [sx, sy, sz] };
  },
};
function rotOf(x, y, z) {
  const m00 = x[0], m01 = y[0], m02 = z[0], m10 = x[1], m11 = y[1], m12 = z[1], m20 = x[2], m21 = y[2], m22 = z[2];
  const tr = m00 + m11 + m22;
  let o;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); o = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); o = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); o = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); o = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]; }
  const l = Math.hypot(...o) || 1; return o.map((c) => c / l);
}
export const rotationOfMatrix = (m) => m4.decompose(m).r;

// ---------- reading ----------
export function parseGLB(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not-glb');
  let off = 12, json = null, bin = null;
  while (off < dv.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    const chunk = new Uint8Array(buf, off + 8, len);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(chunk));
    else if (type === 0x004e4942) bin = chunk;
    off += 8 + len;
  }
  if (!json) throw new Error('no-json');
  return { json, bin };
}
const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
export function readAccessor(g, bin, i, asFloat = false) {
  const a = g.json.accessors[i];
  const T = COMP[a.componentType], n = NCOMP[a.type], count = a.count;
  const out = new (asFloat ? Float32Array : T)(count * n);
  if (a.bufferView === undefined) return out;
  const bv = g.json.bufferViews[a.bufferView];
  const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const es = T.BYTES_PER_ELEMENT, stride = bv.byteStride || es * n;
  const dv = new DataView(bin.buffer, bin.byteOffset + base);
  const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
  const norm = a.normalized && asFloat ? ({ 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1) : 1;
  for (let k = 0; k < count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](k * stride + c * es, true) / norm;
  return out;
}

// A character: nodes (rest pose), skins, meshes ready to draw.
export async function loadCharacter(buf) {
  const g = parseGLB(buf), J = g.json, bin = g.bin;
  const nodes = (J.nodes || []).map((n, i) => {
    let t = n.translation || [0, 0, 0], r = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
    if (n.matrix) ({ t, r, s } = m4.decompose(n.matrix));
    return { i, name: n.name || `node${i}`, t: t.slice(), r: r.slice(), s: s.slice(), parent: -1, children: n.children || [], mesh: n.mesh, skin: n.skin };
  });
  nodes.forEach((n) => n.children.forEach((c) => { nodes[c].parent = n.i; }));
  // parents before children
  const order = [];
  const visit = (i) => { order.push(i); nodes[i].children.forEach(visit); };
  nodes.forEach((n) => { if (n.parent < 0) visit(n.i); });
  const skins = (J.skins || []).map((s) => ({
    joints: s.joints,
    ibm: s.inverseBindMatrices !== undefined ? readAccessor(g, bin, s.inverseBindMatrices, true) : null,
  }));
  // textures
  const images = await Promise.all((J.images || []).map(async (im) => {
    try {
      if (im.bufferView === undefined) return null;
      const bv = J.bufferViews[im.bufferView];
      const blob = new Blob([bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength)], { type: im.mimeType || 'image/png' });
      return await createImageBitmap(blob, { imageOrientation: 'none' });
    } catch { return null; }
  }));
  const materials = (J.materials || []).map((m) => {
    const p = m.pbrMetallicRoughness || {};
    const tex = p.baseColorTexture ? J.textures?.[p.baseColorTexture.index] : null;
    return { color: p.baseColorFactor || [1, 1, 1, 1], image: tex && tex.source !== undefined ? images[tex.source] : null };
  });
  const prims = [];
  nodes.forEach((n) => {
    if (n.mesh === undefined) return;
    for (const p of J.meshes[n.mesh].primitives) {
      if (p.mode !== undefined && p.mode !== 4) continue; // triangles only
      const A = p.attributes;
      if (A.POSITION === undefined) continue;
      const prim = {
        node: n.i, skin: n.skin,
        pos: readAccessor(g, bin, A.POSITION, true),
        nrm: A.NORMAL !== undefined ? readAccessor(g, bin, A.NORMAL, true) : null,
        uv: A.TEXCOORD_0 !== undefined ? readAccessor(g, bin, A.TEXCOORD_0, true) : null,
        joints: A.JOINTS_0 !== undefined ? readAccessor(g, bin, A.JOINTS_0, true) : null,
        weights: A.WEIGHTS_0 !== undefined ? readAccessor(g, bin, A.WEIGHTS_0, true) : null,
        index: p.indices !== undefined ? readAccessor(g, bin, p.indices) : null,
        material: materials[p.material] || { color: [0.85, 0.82, 0.78, 1], image: null },
      };
      if (prim.index && !(prim.index instanceof Uint32Array) && !(prim.index instanceof Uint16Array)) prim.index = Uint32Array.from(prim.index);
      prims.push(prim);
    }
  });
  return { gltf: g, nodes, order, skins, prims, animated: J.animations?.length || 0 };
}

// world matrices for given local rotations (and an optional hip translation); others stay at rest
export function worldMatrices(model, rot = null, trans = null) {
  const W = new Array(model.nodes.length);
  for (const i of model.order) {
    const n = model.nodes[i];
    const L = m4.trs(trans && trans[i] ? trans[i] : n.t, rot && rot[i] ? rot[i] : n.r, n.s);
    W[i] = n.parent >= 0 ? m4.mul(W[n.parent], L) : L;
  }
  return W;
}

// ---------- writing: the same file with an animation added ----------
// frames: [{ rot: {nodeIndex: quat}, trans: {nodeIndex: vec3} }], all frames animate the same nodes
export function exportAnimatedGLB(model, frames, fps, name = 'Gestus') {
  const J = JSON.parse(JSON.stringify(model.gltf.json));
  const oldBin = model.gltf.bin || new Uint8Array(0);
  const pad4 = (n) => (n + 3) & ~3;
  const parts = [];
  let len = pad4(oldBin.byteLength);
  J.buffers = J.buffers && J.buffers.length ? J.buffers : [{ byteLength: 0 }];
  J.bufferViews ||= []; J.accessors ||= [];
  const addFloats = (arr, type, minmax = false) => {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    const bvIndex = J.bufferViews.length;
    J.bufferViews.push({ buffer: 0, byteOffset: len, byteLength: bytes.byteLength });
    parts.push({ at: len, bytes });
    len = pad4(len + bytes.byteLength);
    const acc = { bufferView: bvIndex, componentType: 5126, count: arr.length / NCOMP[type], type };
    if (minmax) { let mn = Infinity, mx = -Infinity; for (const x of arr) { mn = Math.min(mn, x); mx = Math.max(mx, x); } acc.min = [mn]; acc.max = [mx]; }
    J.accessors.push(acc);
    return J.accessors.length - 1;
  };
  const N = frames.length;
  const times = new Float32Array(N); for (let f = 0; f < N; f++) times[f] = f / fps;
  const tAcc = addFloats(times, 'SCALAR', true);
  const samplers = [], channels = [];
  const rotNodes = Object.keys(frames[0].rot).map(Number), trNodes = Object.keys(frames[0].trans || {}).map(Number);
  for (const ni of rotNodes) {
    const d = new Float32Array(N * 4);
    let prev = null;
    for (let f = 0; f < N; f++) {
      let r = frames[f].rot[ni];
      if (prev && prev[0] * r[0] + prev[1] * r[1] + prev[2] * r[2] + prev[3] * r[3] < 0) r = r.map((c) => -c); // keep signs continuous
      d.set(r, f * 4); prev = r;
    }
    samplers.push({ input: tAcc, output: addFloats(d, 'VEC4'), interpolation: 'LINEAR' });
    channels.push({ sampler: samplers.length - 1, target: { node: ni, path: 'rotation' } });
  }
  for (const ni of trNodes) {
    const d = new Float32Array(N * 3);
    for (let f = 0; f < N; f++) d.set(frames[f].trans[ni], f * 3);
    samplers.push({ input: tAcc, output: addFloats(d, 'VEC3'), interpolation: 'LINEAR' });
    channels.push({ sampler: samplers.length - 1, target: { node: ni, path: 'translation' } });
  }
  J.animations = [{ name, samplers, channels }];
  J.buffers[0].byteLength = len;
  delete J.buffers[0].uri;
  J.asset = { ...(J.asset || {}), generator: 'Gestus' };
  const bin = new Uint8Array(len);
  bin.set(oldBin, 0);
  for (const p of parts) bin.set(p.bytes, p.at);
  let jsonBytes = new TextEncoder().encode(JSON.stringify(J));
  const jl = pad4(jsonBytes.length);
  const jsonPadded = new Uint8Array(jl).fill(0x20); jsonPadded.set(jsonBytes);
  const total = 12 + 8 + jl + 8 + len;
  const out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4e4f534a, true); out.set(jsonPadded, 20);
  dv.setUint32(20 + jl, len, true); dv.setUint32(24 + jl, 0x004e4942, true); out.set(bin, 28 + jl);
  return out;
}
