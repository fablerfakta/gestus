// Gestus – app controller
import { t, apply, setLang, getLang } from './i18n.js';
import { processRaw, frameExtras } from './process.js';
import { solveTake, toBVH, toGestusJSON } from './solver.js';
import { Viewer, drawOverlay } from './viewer.js';
import * as ED from './edit.js';
import { Timeline } from './timeline.js';
import { BONE_INDEX, BONES } from './solver.js';
import { makeThrowRaw, makeUpperRaw, makeHandSignsRaw, makeFaceShowRaw, makeRotoRaw } from './samples.js';
import { saveTake, getTake, deleteTake, listTakes } from './store.js';
import { readHands, newHandsRaw, pushHands, drawHandsOverlay } from './hands.js';
import { readFaceResult, newFaceRaw, pushFaceSample, packFaceRaw, processFace, toFaceJSON, toFaceCSV, FaceViewer, drawFaceOverlay } from './face.js';

const MP_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELS = {
  lite: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  full: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
  heavy: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task',
};
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const $ = (s) => document.querySelector(s);
const el = {
  stage: $('#stage'), intro: $('#intro'), cam: $('#cam'), video: $('#video'), overlay: $('#overlay'),
  view: $('#view3d'), faceView: $('#faceView'), modeBody: $('#modeBody'), modeUpper: $('#modeUpper'), modeHands: $('#modeHands'), modeFace: $('#modeFace'), faceHint: $('#faceHint'), qualityWrap: $('#qualityWrap'), count: $('#countdown'), recBadge: $('#recBadge'), status: $('#status'),
  camBtn: $('#camBtn'), flipBtn: $('#flipBtn'), recBtn: $('#recBtn'), importBtn: $('#importBtn'), fileIn: $('#fileIn'),
  sampleBtn: $('#sampleBtn'), rotoBtn: $('#rotoBtn'), rotoIn: $('#rotoIn'), refVideo: $('#refVideo'), refBtn: $('#refBtn'),
  refOpts: $('#refOpts'), refOpacity: $('#refOpacity'), refOpacityVal: $('#refOpacityVal'),
  posSliders: $('#posSliders'), px: $('#px'), py: $('#py'), pz: $('#pz'), pxVal: $('#pxVal'), pyVal: $('#pyVal'), pzVal: $('#pzVal'), quality: $('#quality'), countSel: $('#countSel'),
  progress: $('#progress'), progressBar: $('#progressBar'), progressLabel: $('#progressLabel'), cancelBtn: $('#cancelBtn'),
  transport: $('#transport'), playBtn: $('#playBtn'), scrub: $('#scrub'), timeLabel: $('#timeLabel'), resetViewBtn: $('#resetViewBtn'), pointsBtn: $('#pointsBtn'),
  takePanel: $('#takePanel'), editPanel: $('#editPanel'), timelineCv: $('#timeline'),
  undoBtn: $('#undoBtn'), trimInBtn: $('#trimInBtn'), trimOutBtn: $('#trimOutBtn'),
  addKeyBtn: $('#addKeyBtn'), holdBtn: $('#holdBtn'), holdLen: $('#holdLen'), slowerBtn: $('#slowerBtn'), fasterBtn: $('#fasterBtn'), resetTimingBtn: $('#resetTimingBtn'),
  keyTools: $('#keyTools'), keyLabel: $('#keyLabel'), easeSel: $('#easeSel'), keyLeft: $('#keyLeft'), keyRight: $('#keyRight'), delKeyBtn: $('#delKeyBtn'),
  jointDock: $('#jointDock'), sliders: $('#sliders'), pickHint: $('#pickHint'), boneSel: $('#boneSel'), rx: $('#rx'), ry: $('#ry'), rz: $('#rz'), falloff: $('#falloff'),
  rxVal: $('#rxVal'), ryVal: $('#ryVal'), rzVal: $('#rzVal'), falloffVal: $('#falloffVal'), delPoseKeyBtn: $('#delPoseKeyBtn'), prevPoseKey: $('#prevPoseKey'), nextPoseKey: $('#nextPoseKey'),
  lockSec: $('#lockSec'), lockPart: $('#lockPart'), lockBtn: $('#lockBtn'), lockList: $('#lockList'),
  treadOpts: $('#treadOpts'), treadmill: $('#treadmill'), beltKmh: $('#beltKmh'), beltInfo: $('#beltInfo'), saveBar: $('#saveBar'), saveBtn: $('#saveBtn'), discardBtn: $('#discardBtn'), takeName: $('#takeName'), smooth: $('#smooth'), smoothVal: $('#smoothVal'), fpsSel: $('#fpsSel'),
  rootXZ: $('#rootXZ'), rootY: $('#rootY'), plant: $('#plant'), swapLR: $('#swapLR'), bodyOpts: $('#bodyOpts'), faceOpts: $('#faceOpts'),
  expUnity: $('#expUnity'), expBvh: $('#expBvh'), expCsv: $('#expCsv'), delBtn: $('#delBtn'),
  library: $('#library'), langBtn: $('#langBtn'), toast: $('#toast'),
};

const viewer = new Viewer(el.view);
const faceViewer = new FaceViewer(el.faceView);
const timeline = new Timeline(el.timelineCv, {
  onSeek: (o) => { stopPlayback(); el.scrub.value = o; drawFrame(o); updateTime(o); syncJointSliders(); drawTimeline(); },
  onSelectKey: () => drawTimeline(),
  onDragStart: () => pushUndo(),
  onMoveKey: (i, o) => { ED.moveKey(state.current.edits, i, o); refresh(); },
  onDragEnd: () => persist(),
});
const state = {
  mode: 'body', landmarker: null, modelKey: null, loading: null, faceLm: null, faceLoading: null, handLm: null, handLoading: null,
  stream: null, facing: 'user', running: false,
  recording: false, raw: null, tsCounter: 0,
  current: null, solved: null, playing: false, playStart: 0, playFrom: 0,
  cancelImport: false, wakeLock: null, undo: [], pendingLock: null, base: null,
};

// ---------- helpers ----------
function toast(msg, ms = 2600) {
  el.toast.textContent = msg; el.toast.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { el.toast.hidden = true; }, ms);
}
function setStatus(msg, ok) { el.status.textContent = msg || ''; el.status.dataset.ok = ok ? '1' : '0'; el.status.hidden = !msg; }
function show(mode) { // 'intro' | 'cam' | 'view'
  const face = state.current?.kind === 'face';
  el.intro.hidden = mode !== 'intro';
  el.cam.hidden = mode !== 'cam';
  el.view.hidden = mode !== 'view' || face;
  el.faceView.hidden = mode !== 'view' || !face;
  el.transport.hidden = mode !== 'view';
  el.timelineCv.hidden = mode !== 'view';
  el.stage.classList.toggle('editing', mode === 'view');
  const k = state.current?.kind;
  el.jointDock.hidden = !(mode === 'view' && (k === 'body' || k === 'upper'));
  el.pickHint.hidden = el.jointDock.hidden;
  viewer.centerY = mode === 'view' ? 0.47 : 0.55;
  if (mode === 'view') requestAnimationFrame(() => timeline.resize());
  if (typeof refUrl !== 'undefined') showReference();
  el.pointsBtn.hidden = el.resetViewBtn.hidden = face;
  if (mode === 'view') requestAnimationFrame(() => (face ? faceViewer.resize() : viewer.resize()));
}
function setMode(m) {
  if (state.recording) return;
  state.mode = m;
  for (const [k, b] of [['body', el.modeBody], ['upper', el.modeUpper], ['hands', el.modeHands], ['face', el.modeFace]]) {
    b.classList.toggle('on', m === k); b.setAttribute('aria-pressed', m === k);
  }
  el.qualityWrap.hidden = m === 'face' || m === 'hands';
  try { localStorage.setItem('gestus.mode', m); } catch {}
  if (state.running) { stopCamera(); if (m === 'face') state.facing = 'user'; startCamera(); }
  // while an example is showing, switching mode shows that mode's example
  else if (state.current?.example && state.current.unsaved && state.current.kind !== m) showExample();
}
function beep(freq = 880, dur = 0.09) {
  try {
    const ac = beep.ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = freq; g.gain.value = 0.15;
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch {}
}
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const safeName = (s) => (s || 'take').trim().replace(/[^\p{L}\p{N} _-]+/gu, '').replace(/\s+/g, '_') || 'take';
const fmtTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

// ---------- tracking ----------
async function getLandmarker() {
  const key = el.quality.value;
  if (state.landmarker && state.modelKey === key) return state.landmarker;
  if (state.loading && state.loading.key === key) return state.loading.p;
  setStatus(t('loadingModel'));
  const p = (async () => {
    const { FilesetResolver, PoseLandmarker } = await import(`${MP_URL}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${MP_URL}/wasm`);
    const make = (delegate) => PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODELS[key], delegate },
      runningMode: 'VIDEO', numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    let lm;
    try { lm = await make('GPU'); } catch { lm = await make('CPU'); }
    if (state.landmarker) try { state.landmarker.close(); } catch {}
    state.landmarker = lm; state.modelKey = key; state.tsCounter = 0;
    return lm;
  })();
  state.loading = { key, p };
  try { const lm = await p; setStatus(''); return lm; }
  catch (e) { console.error(e); setStatus(''); toast(t('modelFail'), 5000); throw e; }
  finally { state.loading = null; }
}

async function getFaceLandmarker() {
  if (state.faceLm) return state.faceLm;
  if (state.faceLoading) return state.faceLoading;
  setStatus(t('loadingModel'));
  state.faceLoading = (async () => {
    const { FilesetResolver, FaceLandmarker } = await import(`${MP_URL}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${MP_URL}/wasm`);
    const make = (delegate) => FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: FACE_MODEL, delegate },
      runningMode: 'VIDEO', numFaces: 1,
      outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
    });
    try { return await make('GPU'); } catch { return await make('CPU'); }
  })();
  try { state.faceLm = await state.faceLoading; setStatus(''); return state.faceLm; }
  catch (e) { console.error(e); setStatus(''); toast(t('modelFail'), 5000); throw e; }
  finally { state.faceLoading = null; }
}
async function getHandLandmarker() {
  if (state.handLm) return state.handLm;
  if (state.handLoading) return state.handLoading;
  setStatus(t('loadingModel'));
  state.handLoading = (async () => {
    const { FilesetResolver, HandLandmarker } = await import(`${MP_URL}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${MP_URL}/wasm`);
    const make = (delegate) => HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: HAND_MODEL, delegate },
      runningMode: 'VIDEO', numHands: 2,
      minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    try { return await make('GPU'); } catch { return await make('CPU'); }
  })();
  try { state.handLm = await state.handLoading; setStatus(''); return state.handLm; }
  catch (e) { console.error(e); setStatus(''); toast(t('modelFail'), 5000); throw e; }
  finally { state.handLoading = null; }
}
async function getTracker() {
  if (state.mode === 'face') return getFaceLandmarker();
  if (state.mode === 'hands') return getHandLandmarker();
  if (state.mode === 'upper') { await getLandmarker(); return getHandLandmarker(); }
  return getLandmarker();
}

function detectHands(source, stepMs, poseImg) {
  state.tsCounter += Math.max(1, Math.round(stepMs));
  let out = null;
  const r = state.handLm.detectForVideo(source, state.tsCounter);
  if (r) out = readHands(r, poseImg);
  return out;
}

function detectFace(source, stepMs) {
  state.tsCounter += Math.max(1, Math.round(stepMs));
  let out = null;
  // Face/Hand Landmarker return their result directly (no callback form)
  const r = state.faceLm.detectForVideo(source, state.tsCounter);
  if (r) out = readFaceResult(r);
  return out;
}
function detectAny(src, ms) {
  if (state.mode === 'face') return detectFace(src, ms);
  if (state.mode === 'hands') { const h = detectHands(src, ms); return h && (h.L || h.R) ? { hands: h } : null; }
  const res = detect(src, ms);
  if (state.mode === 'upper' && res) res.hands = detectHands(src, 1, res.img);
  return res;
}
const tracker = () => ({ face: state.faceLm, hands: state.handLm, upper: state.landmarker && state.handLm, body: state.landmarker })[state.mode];
function pushAny(raw, time, res) {
  if (raw.kind === 'face') return pushFaceSample(raw, time, res);
  if (raw.kind === 'hands') { raw.times.push(time); return pushHands(raw, res.hands); }
  pushSample(raw, time, res);
  if (raw.kind === 'upper') pushHands(raw, res.hands);
}
function newRawFor(mode, aspect) {
  if (mode === 'face') return newFaceRaw();
  if (mode === 'hands') return { kind: 'hands', times: [], ...newHandsRaw() };
  if (mode === 'upper') return { ...newRaw(aspect), kind: 'upper', ...newHandsRaw() };
  return newRaw(aspect);
}
const packAny = (raw) => (raw.kind === 'face' ? packFaceRaw(raw) : packRaw(raw));

// Run detection and copy the result (MediaPipe frees its buffers after the callback).
function detect(source, stepMs) {
  state.tsCounter += Math.max(1, Math.round(stepMs));
  let out = null;
  state.landmarker.detectForVideo(source, state.tsCounter, (r) => {
    if (r.landmarks && r.landmarks[0] && r.worldLandmarks && r.worldLandmarks[0]) {
      out = {
        img: r.landmarks[0].map((p) => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility })),
        world: r.worldLandmarks[0].map((p) => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility ?? 1 })),
      };
    }
  });
  return out;
}

function newRaw(aspect) { return { times: [], world: [], vis: [], hip: [], scale: [], aspect }; }
function pushSample(raw, time, res) {
  const ex = frameExtras(res.img, res.world, raw.aspect);
  raw.times.push(time);
  for (let i = 0; i < 33; i++) {
    const w = res.world[i];
    raw.world.push(w.x, w.y, w.z);
    raw.vis.push(res.img[i].visibility ?? 1);
  }
  raw.hip.push(ex.hx, ex.hy);
  raw.scale.push(ex.scale);
}
function packRaw(raw) {
  const out = { kind: raw.kind || 'body', times: raw.times.slice() };
  if (raw.world) Object.assign(out, {
    world: Float32Array.from(raw.world), vis: Float32Array.from(raw.vis),
    hip: Float32Array.from(raw.hip), scale: Float32Array.from(raw.scale), aspect: raw.aspect,
  });
  if (raw.hands) { out.hands = Float32Array.from(raw.hands); out.handsPresent = Float32Array.from(raw.handsPresent); }
  return out;
}

// ---------- camera ----------
async function startCamera() {
  try {
    await getTracker();
  } catch { return; }
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: state.facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false,
    });
  } catch (e) { console.error(e); toast(t('camFail'), 5000); return; }
  el.video.srcObject = state.stream;
  el.video.classList.toggle('mirror', state.facing === 'user');
  el.overlay.classList.toggle('mirror', state.facing === 'user');
  await el.video.play();
  show('cam');
  stopPlayback();
  state.running = true;
  el.camBtn.dataset.t = 'camOff'; el.camBtn.textContent = t('camOff');
  el.recBtn.disabled = false; el.flipBtn.disabled = false;
  try { state.wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
  loop();
}

function stopCamera() {
  if (state.recording) stopRecording();
  state.running = false;
  state.stream?.getTracks().forEach((tr) => tr.stop());
  state.stream = null;
  el.camBtn.dataset.t = 'camOn'; el.camBtn.textContent = t('camOn');
  el.recBtn.disabled = true; el.flipBtn.disabled = true;
  setStatus('');
  try { state.wakeLock?.release(); } catch {}
  state.wakeLock = null;
  show(state.current ? 'view' : 'intro');
}

let lastFrameTime = 0;
function loop() {
  if (!state.running) return;
  const v = el.video;
  const next = () => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop));
  if (v.readyState >= 2 && tracker()) {
    const now = performance.now();
    const res = detectAny(v, lastFrameTime ? now - lastFrameTime : 33);
    lastFrameTime = now;
    const w = v.videoWidth, h = v.videoHeight;
    if (el.overlay.width !== w) { el.overlay.width = w; el.overlay.height = h; }
    const ctx = el.overlay.getContext('2d');
    const m = state.mode;
    if (m === 'face') drawFaceOverlay(ctx, res?.pts, w, h);
    else {
      drawOverlay(ctx, m === 'hands' ? null : res?.img, w, h);
      if (m !== 'body') drawHandsOverlay(ctx, res?.hands, w, h);
    }
    const okKey = { face: 'faceOk', hands: 'handsOk', upper: 'bodyOk', body: 'bodyOk' }[m];
    const noKey = { face: 'noFace', hands: 'noHands', upper: 'noBody', body: 'noBody' }[m];
    if (!state.recording) setStatus(res ? t(okKey) : t(noKey), !!res);
    if (state.recording && res) pushAny(state.raw, now, res);
  }
  next();
}

async function startRecording() {
  const secs = +el.countSel.value;
  el.recBtn.disabled = true;
  for (let s = secs; s > 0; s--) {
    el.count.textContent = s; el.count.hidden = false;
    beep(660);
    await new Promise((r) => setTimeout(r, 1000));
    if (!state.running) { el.count.hidden = true; el.recBtn.disabled = false; return; }
  }
  el.count.hidden = true;
  beep(1046, 0.18);
  state.raw = newRawFor(state.mode, el.video.videoWidth / el.video.videoHeight);
  state.recording = true;
  el.recBadge.hidden = false;
  el.recBtn.disabled = false;
  el.recBtn.classList.add('recording');
  el.recBtn.dataset.t = 'stop'; el.recBtn.textContent = t('stop');
  setStatus('');
}

async function stopRecording() {
  state.recording = false;
  el.recBadge.hidden = true;
  el.recBtn.classList.remove('recording');
  el.recBtn.dataset.t = 'record'; el.recBtn.textContent = t('record');
  beep(520, 0.12);
  const raw = state.raw; state.raw = null;
  if (!raw || raw.times.length < 10) { toast(t('tooShort')); return; }
  await createTake(packAny(raw));
  stopCamera();
}

// ---------- video import ----------
async function importVideo(file, opts = {}) {
  try { await getTracker(); } catch {
    // rotoscoping still works without tracking: pose by hand against the video
    if (opts.roto) return rotoStill(file);
    return;
  }
  if (state.running) stopCamera();
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.src = URL.createObjectURL(file);
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; });
  const fps = 30, step = 1 / fps;
  const raw = newRawFor(state.mode, v.videoWidth / v.videoHeight);
  state.cancelImport = false;
  el.progress.hidden = false;
  const seek = (time) => new Promise((res) => { v.onseeked = () => res(); v.currentTime = time; });
  for (let time = 0; time < v.duration && !state.cancelImport; time += step) {
    await seek(time);
    const r = detectAny(v, step * 1000);
    if (r) pushAny(raw, time * 1000, r);
    const pct = Math.round((time / v.duration) * 100);
    el.progressBar.style.width = pct + '%';
    el.progressLabel.textContent = `${t('analysing')} ${pct}%`;
  }
  el.progress.hidden = true;
  URL.revokeObjectURL(v.src);
  if (state.cancelImport) return;
  const name = file.name.replace(/\.[^.]+$/, '');
  if (raw.times.length < 10) {
    // rotoscoping: nothing to track (e.g. an animal) – start from a still figure and pose by hand
    if (opts.roto) { toast(t('rotoNoBody'), 5000); return rotoStill(file); }
    toast(t('tooShort')); return;
  }
  // keep the video with the take so it can be shown behind the rig
  await createTake(packAny(raw), name, { video: file, roto: !!opts.roto });
}

// ---------- takes ----------
async function createTake(raw, name, extra = {}) {
  const n = (await listTakes()).length + 1;
  const kind = raw.kind || 'body', face = kind === 'face';
  const take = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    kind,
    name: name || `${t({ face: 'faceTake', hands: 'handsTake', upper: 'upperTake', body: 'take' }[kind])} ${n}`,
    created: Date.now(), raw, smoothing: face ? 0.3 : 0.5, fps: 30, rootXZ: true, rootY: true, swapLR: false,
    unsaved: true, // only stored when the user taps Save
    ...extra,
  };
  await openTake(take);
}

async function openTake(take) {
  state.current = take;
  el.saveBar.hidden = !take.unsaved;
  el.takeName.value = take.name;
  el.smooth.value = Math.round(take.smoothing * 100);
  el.smoothVal.textContent = el.smooth.value;
  el.fpsSel.value = String(take.fps);
  el.rootXZ.checked = take.rootXZ; el.rootY.checked = take.rootY; el.plant.checked = take.plant !== false; el.swapLR.checked = !!take.swapLR;
  const face = take.kind === 'face', k = take.kind || 'body';
  el.bodyOpts.hidden = k !== 'body'; el.faceOpts.hidden = !(face || k === 'hands'); el.faceHint.hidden = !face;
  el.expBvh.hidden = face || k === 'hands'; el.expCsv.hidden = !face;
  el.takePanel.hidden = false;
  el.editPanel.hidden = false;
  requestAnimationFrame(() => timeline.resize());
  el.lockSec.hidden = !(k === 'body' || k === 'upper');
  viewer.editable = k === 'body' || k === 'upper';
  el.treadOpts.hidden = k !== 'body';
  el.treadmill.checked = !!take.treadmill; el.beltKmh.value = take.beltKmh || '';
  fillLockParts(k);
  state.undo = []; state.pendingLock = null; timeline.selected = -1;
  setupReference(take);
  rebuild();
  show('view');
  play();
  renderLibrary();
}

function processed() {
  const c = state.current;
  if (c.kind === 'face') return processFace(c.raw, { fps: c.fps, smoothing: c.smoothing, swapLR: c.swapLR });
  return processRaw(c.raw, { fps: c.fps, smoothing: c.smoothing, swapHands: c.swapLR });
}

function rebuild() {
  const c = state.current;
  if (!c) return;
  try {
    c._take = processed();
    if (!c.edits) c.edits = ED.defaultEdits(c._take.frameCount);
    state.base = (c.kind === 'face' || c.kind === 'hands') ? c._take
      : solveTake(c._take, { rootXZ: c.rootXZ, rootY: c.rootY, plant: c.plant !== false, treadmill: !!c.treadmill, beltKmh: +c.beltKmh || null });
  } catch (e) { console.error(e); toast(t('tooShort')); return; }
  el.beltInfo.textContent = state.base?.beltMeasured ? `${t('measured')}: ${state.base.beltMeasured.toFixed(1)} km/h` : '';
  refresh(true);
}

// apply the edits (timing, joint keys, locks) to the processed take
function refresh(resetFrame = false) {
  const c = state.current; if (!c?._take) return;
  const e = c.edits;
  const M = ED.outCount(e);
  if (c.kind === 'face') {
    const head = ED.retimeChannels(c._take.head, 4, e);
    for (let i = 0; i < head.length; i += 4) { const l = Math.hypot(head[i], head[i + 1], head[i + 2], head[i + 3]) || 1; for (let k = 0; k < 4; k++) head[i + k] /= l; }
    c._out = { ...c._take, frameCount: M, values: ED.retimeChannels(c._take.values, c._take.names.length, e), head };
    faceViewer.setTake(c._out);
  } else if (c.kind === 'hands') {
    c._out = { kind: 'hands', fps: c._take.fps, frameCount: M, hands: ED.retimeChannels(c._take.hands, 126, e) };
    state.solved = { handsOnly: true, hands: c._out.hands, frameCount: M };
    viewer.setSolved(state.solved);
  } else {
    state.solved = ED.applyEdits(state.base, e);
    c._out = { fps: c._take.fps, frameCount: M };
    viewer.highlight = el.boneSel.value ? BONE_INDEX[el.boneSel.value] : -1;
    viewer.setSolved(state.solved);
  }
  c._out.fps = c._take.fps;
  el.scrub.max = M - 1;
  const f = resetFrame ? 0 : Math.min(+el.scrub.value, M - 1);
  el.scrub.value = f;
  drawFrame(f); updateTime(f);
  drawTimeline();
  syncJointSliders();
}

function drawTimeline() {
  const c = state.current; if (!c?.edits) return;
  const e = c.edits, M = ED.outCount(e);
  const keys = e.keys.map((k, i) => ({ o: k.o, hold: i < e.keys.length - 1 && Math.abs(e.keys[i + 1].s - k.s) < 1e-6 }));
  const bone = el.boneSel.value || null;
  const poseKeys = e.poseKeys.filter((p) => !bone || p.bone === bone).map((p) => ED.outOf(e, p.s));
  const locks = e.locks.map((l) => ({ o0: ED.outOf(e, l.s0), o1: ED.outOf(e, l.s1), color: l.part.endsWith('Foot') ? '#5fc3d6' : '#f2b84b' }));
  timeline.set({ count: M, fps: c._take.fps, keys, poseKeys, locks, pendingLock: state.pendingLock !== null ? ED.outOf(e, state.pendingLock) : null });
  timeline.setFrame(+el.scrub.value);
  // selected key tools
  const sel = timeline.selected;
  el.keyTools.hidden = !(sel > 0 && sel < e.keys.length);
  if (!el.keyTools.hidden) {
    el.easeSel.value = e.keys[sel - 1].ease || 'linear';
    el.keyLabel.textContent = `${t('key')} ${sel} · ${fmtTime(e.keys[sel].o / c._take.fps)}`;
    el.delKeyBtn.hidden = sel === e.keys.length - 1;
  }
  renderLocks();
}

const storable = (c) => Object.fromEntries(Object.entries(c).filter(([k]) => !k.startsWith('_')));
let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const c = state.current; if (!c || c.unsaved) return;
    await saveTake(storable(c)); renderLibrary();
  }, 400);
}

async function renderLibrary() {
  const takes = await listTakes();
  el.library.innerHTML = '';
  if (!takes.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = t('empty'); el.library.appendChild(p); return; }
  for (const tk of takes) {
    const b = document.createElement('button');
    b.className = 'take-item' + (state.current?.id === tk.id ? ' active' : '');
    const secs = (tk.raw.times[tk.raw.times.length - 1] - tk.raw.times[0]) / 1000;
    const nm = document.createElement('span'); nm.className = 'take-name'; nm.textContent = ({ face: '☺ ', hands: '✋ ', upper: '◐ ' }[tk.kind] || '') + tk.name;
    const meta = document.createElement('span'); meta.className = 'take-meta';
    meta.textContent = `${fmtTime(secs)} · ${new Date(tk.created).toLocaleDateString(getLang() === 'sv' ? 'sv-SE' : 'en-GB')}`;
    b.append(nm, meta);
    b.onclick = async () => { if (state.running) stopCamera(); openTake(await getTake(tk.id)); };
    el.library.appendChild(b);
  }
}

// ---------- playback ----------
function updateTime(f) {
  const c = state.current; if (!c?._out) return;
  el.timeLabel.textContent = `${fmtTime(f / c._out.fps)} · ${f + 1}/${c._out.frameCount}`;
  timeline.setFrame(f);
}
function play() {
  if (!state.current?._out) return;
  state.playing = true; el.playBtn.dataset.state = 'pause'; el.playBtn.setAttribute('aria-label', t('pause'));
  state.playFrom = +el.scrub.value >= +el.scrub.max ? 0 : +el.scrub.value;
  state.playStart = performance.now();
  requestAnimationFrame(tick);
}
function stopPlayback() { state.playing = false; el.playBtn.dataset.state = 'play'; el.playBtn.setAttribute('aria-label', t('play')); }
function tick(now) {
  if (!state.playing || !state.current?._out) return;
  const tk = state.current._out;
  const f = Math.floor(state.playFrom + (Math.max(0, now - state.playStart) / 1000) * tk.fps) % tk.frameCount;
  drawFrame(f);
  el.scrub.value = f; updateTime(f);
  requestAnimationFrame(tick);
}

// ---------- events ----------
el.camBtn.onclick = () => (state.running ? stopCamera() : startCamera());
el.flipBtn.onclick = async () => { state.facing = state.facing === 'user' ? 'environment' : 'user'; stopCamera(); await startCamera(); };
el.recBtn.onclick = () => (state.recording ? stopRecording() : startRecording());
el.importBtn.onclick = () => el.fileIn.click();
el.fileIn.onchange = () => { const f = el.fileIn.files[0]; el.fileIn.value = ''; if (f) importVideo(f); };
el.cancelBtn.onclick = () => { state.cancelImport = true; el.progress.hidden = true; };
async function showExample() {
  if (state.running) stopCamera();
  const sv = getLang() === 'sv';
  const ex = {
    body: [makeThrowRaw, sv ? 'Exempel – kast' : 'Example – throw'],
    upper: [makeUpperRaw, sv ? 'Exempel – klappa, vinka, tummen upp' : 'Example – clap, wave, thumbs up'],
    hands: [makeHandSignsRaw, sv ? 'Exempel – handtecken' : 'Example – hand signs'],
    face: [makeFaceShowRaw, sv ? 'Exempel – blinka, le, förvånad, arg, skratta' : 'Example – wink, smile, surprise, anger, laugh'],
  }[state.mode];
  await createTake(ex[0](), ex[1]);
  state.current.example = true;
}
el.sampleBtn.onclick = () => showExample();
el.quality.onchange = () => { try { localStorage.setItem('gestus.quality', el.quality.value); } catch {} if (state.running) getLandmarker(); };
el.countSel.onchange = () => { try { localStorage.setItem('gestus.countdown', el.countSel.value); } catch {} };

el.playBtn.onclick = () => (state.playing ? stopPlayback() : play());
function drawFrame(f) {
  syncReference(f);
  if (state.current?.kind === 'face') { faceViewer.frame = f; faceViewer.draw(); } else { viewer.frame = f; viewer.draw(); }
}
el.scrub.oninput = () => { stopPlayback(); drawFrame(+el.scrub.value); updateTime(+el.scrub.value); syncJointSliders(); };
el.resetViewBtn.onclick = () => viewer.resetView();
el.pointsBtn.onclick = () => { viewer.showPoints = !viewer.showPoints; el.pointsBtn.classList.toggle('on', viewer.showPoints); viewer.draw(); };

el.takeName.oninput = () => { if (state.current) { state.current.name = el.takeName.value; persist(); } };
let rebuildTimer;
const debRebuild = () => { clearTimeout(rebuildTimer); rebuildTimer = setTimeout(() => { const was = state.playing; rebuild(); if (was) play(); }, 120); };
el.smooth.oninput = () => { el.smoothVal.textContent = el.smooth.value; if (!state.current) return; state.current.smoothing = el.smooth.value / 100; debRebuild(); persist(); };
el.fpsSel.onchange = () => {
  const c = state.current; if (!c) return;
  if (c.edits) ED.rescaleEdits(c.edits, +el.fpsSel.value / c.fps);
  c.fps = +el.fpsSel.value; debRebuild(); persist();
};
el.treadmill.onchange = () => { if (!state.current) return; state.current.treadmill = el.treadmill.checked; debRebuild(); persist(); };
el.beltKmh.onchange = () => { if (!state.current) return; state.current.beltKmh = +el.beltKmh.value || null; debRebuild(); persist(); };
el.rootXZ.onchange = () => { if (!state.current) return; state.current.rootXZ = el.rootXZ.checked; debRebuild(); persist(); };
el.rootY.onchange = () => { if (!state.current) return; state.current.rootY = el.rootY.checked; debRebuild(); persist(); };
el.plant.onchange = () => { if (!state.current) return; state.current.plant = el.plant.checked; debRebuild(); persist(); };
el.swapLR.onchange = () => { if (!state.current) return; state.current.swapLR = el.swapLR.checked; debRebuild(); persist(); };
el.modeBody.onclick = () => setMode('body');
el.modeUpper.onclick = () => setMode('upper');
el.modeHands.onclick = () => setMode('hands');
el.modeFace.onclick = () => setMode('face');

el.expUnity.onclick = () => {
  const c = state.current; if (!c?._take) return;
  const file = `${safeName(c.name)}.gestus.json`;
  if (c.kind === 'face') { download(file, toFaceJSON(c._out, { name: c.name }), 'application/json'); return; }
  if (c.kind === 'hands') { download(file, toGestusJSON(c._out, { name: c.name }), 'application/json'); return; }
  // body / upper body: landmarks are rebuilt from the edited skeleton, so Unity gets exactly what you see
  download(file, toGestusJSON(c._take, { name: c.name }, state.solved), 'application/json');
};
el.expBvh.onclick = () => {
  const c = state.current; if (!c?._take) return;
  download(`${safeName(c.name)}.bvh`, toBVH(c._take, {}, state.solved), 'text/plain');
};
el.expCsv.onclick = () => {
  const c = state.current; if (!c?._take || c.kind !== 'face') return;
  download(`${safeName(c.name)}.csv`, toFaceCSV(c._out), 'text/csv');
};
function closeTake() {
  setupReference(null);
  state.current = null; state.solved = null; stopPlayback();
  el.takePanel.hidden = true; el.saveBar.hidden = true; el.editPanel.hidden = true;
  show('intro');
  renderLibrary();
}
el.delBtn.onclick = async () => {
  const c = state.current; if (!c) return;
  if (c.unsaved) { closeTake(); return; }
  if (!confirm(t('confirmDelete'))) return;
  await deleteTake(c.id);
  closeTake();
};
el.saveBtn.onclick = async () => {
  const c = state.current; if (!c) return;
  delete c.unsaved;
  await saveTake(storable(c));
  el.saveBar.hidden = true;
  toast(t('saved'));
  renderLibrary();
};
el.discardBtn.onclick = () => closeTake();
el.langBtn.onclick = () => {
  setLang(getLang() === 'sv' ? 'en' : 'sv'); el.langBtn.textContent = getLang() === 'sv' ? 'EN' : 'SV';
  fillBones(); if (state.current) { fillLockParts(state.current.kind); drawTimeline(); }
  el.lockBtn.textContent = t(state.pendingLock === null ? 'lockFrom' : 'lockTo');
  renderLibrary();
};
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && state.running && !state.wakeLock) {
    try { state.wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
  }
});

// ---------- editing ----------
const BONE_LABELS = {
  Hips: ['Höft', 'Hips'], Spine: ['Rygg', 'Spine'], Spine1: ['Bröst', 'Chest'], Neck: ['Nacke', 'Neck'], Head: ['Huvud', 'Head'],
  LeftArm: ['Vänster överarm', 'Left upper arm'], LeftForeArm: ['Vänster underarm', 'Left forearm'], LeftHand: ['Vänster hand', 'Left hand'],
  RightArm: ['Höger överarm', 'Right upper arm'], RightForeArm: ['Höger underarm', 'Right forearm'], RightHand: ['Höger hand', 'Right hand'],
  LeftUpLeg: ['Vänster lår', 'Left thigh'], LeftLeg: ['Vänster underben', 'Left shin'], LeftFoot: ['Vänster fot', 'Left foot'],
  RightUpLeg: ['Höger lår', 'Right thigh'], RightLeg: ['Höger underben', 'Right shin'], RightFoot: ['Höger fot', 'Right foot'],
};
const label = (k) => BONE_LABELS[k][getLang() === 'sv' ? 0 : 1];
function fillBones() {
  const cur = el.boneSel.value;
  el.boneSel.innerHTML = '';
  const none = document.createElement('option'); none.value = ''; none.textContent = t('noJoint'); el.boneSel.appendChild(none);
  for (const k of Object.keys(BONE_LABELS)) { const o = document.createElement('option'); o.value = k; o.textContent = label(k); el.boneSel.appendChild(o); }
  el.boneSel.value = cur || '';
}
function fillLockParts(kind) {
  el.lockPart.innerHTML = '';
  const parts = kind === 'upper' ? ['LeftHand', 'RightHand'] : ['LeftFoot', 'RightFoot', 'LeftHand', 'RightHand'];
  for (const k of parts) { const o = document.createElement('option'); o.value = k; o.textContent = label(k); el.lockPart.appendChild(o); }
}
function pushUndo() {
  const c = state.current; if (!c) return;
  state.undo.push(ED.clone(c.edits));
  if (state.undo.length > 60) state.undo.shift();
}
function edit(fn) {
  const c = state.current; if (!c?.edits) return;
  pushUndo(); fn(c.edits); refresh(); persist();
}
const curFrame = () => +el.scrub.value;
const curSource = () => ED.mapTime(state.current.edits, curFrame());

el.undoBtn.onclick = () => { const c = state.current; if (!c || !state.undo.length) return; c.edits = state.undo.pop(); refresh(); persist(); };
el.trimInBtn.onclick = () => edit((e) => { ED.trimStart(e, curFrame()); el.scrub.value = 0; });
el.trimOutBtn.onclick = () => edit((e) => ED.trimEnd(e, curFrame()));
el.addKeyBtn.onclick = () => edit((e) => { timeline.selected = ED.addTimeKey(e, curFrame()); });
el.holdBtn.onclick = () => edit((e) => ED.addHold(e, curFrame(), +el.holdLen.value));
el.slowerBtn.onclick = () => edit((e) => ED.scaleSpeed(e, 1.25));
el.fasterBtn.onclick = () => edit((e) => ED.scaleSpeed(e, 0.8));
el.resetTimingBtn.onclick = () => edit((e) => { ED.resetTiming(e, state.current._take.frameCount); timeline.selected = -1; });
el.easeSel.onchange = () => edit((e) => ED.setEase(e, timeline.selected - 1, el.easeSel.value));
el.keyLeft.onclick = () => edit((e) => ED.moveKey(e, timeline.selected, e.keys[timeline.selected].o - 1));
el.keyRight.onclick = () => edit((e) => ED.moveKey(e, timeline.selected, e.keys[timeline.selected].o + 1));
el.delKeyBtn.onclick = () => edit((e) => { ED.deleteKey(e, timeline.selected); timeline.selected = -1; });

// joint keys: moving a slider sets (or creates) a key for the chosen joint on this frame
function syncJointSliders() {
  const c = state.current;
  if (!c?.edits || el.jointDock.hidden) return;
  const s = curSource(), bone = el.boneSel.value;
  el.sliders.classList.toggle('off', !bone);
  el.posSliders.hidden = bone !== 'Hips';
  if (bone === 'Hips') {
    const r = ED.rootAt(c.edits, s);
    el.px.value = Math.round(r[0] * 100); el.py.value = Math.round(r[1] * 100); el.pz.value = Math.round(r[2] * 100);
    el.pxVal.textContent = el.px.value; el.pyVal.textContent = el.py.value; el.pzVal.textContent = el.pz.value;
  }
  if (!bone) { [el.rx, el.ry, el.rz].forEach((sl) => { sl.value = 0; }); el.rxVal.textContent = el.ryVal.textContent = el.rzVal.textContent = '0'; el.delPoseKeyBtn.disabled = true; return; }
  const lq = ED.layerAt(c.edits, bone, s);
  const eu = lq ? ED.quatToEulerYXZ(lq) : [0, 0, 0];
  const key = ED.poseKeyAt(c.edits, bone, s);
  [el.rx, el.ry, el.rz].forEach((sl, i) => { sl.value = Math.round(eu[i]); });
  el.rxVal.textContent = el.rx.value; el.ryVal.textContent = el.ry.value; el.rzVal.textContent = el.rz.value;
  if (key) el.falloff.value = key.falloff;
  el.falloffVal.textContent = el.falloff.value;
  el.delPoseKeyBtn.disabled = !key;
}
let sliderUndo = false;
for (const sl of [el.rx, el.ry, el.rz, el.falloff]) {
  sl.addEventListener('input', () => {
    const c = state.current; if (!c?.edits || !el.boneSel.value) return;
    if (!sliderUndo) { pushUndo(); sliderUndo = true; }
    stopPlayback();
    ED.setPoseKey(c.edits, el.boneSel.value, curSource(), [+el.rx.value, +el.ry.value, +el.rz.value], +el.falloff.value);
    el.rxVal.textContent = el.rx.value; el.ryVal.textContent = el.ry.value; el.rzVal.textContent = el.rz.value; el.falloffVal.textContent = el.falloff.value;
    refresh();
  });
  sl.addEventListener('change', () => { sliderUndo = false; persist(); });
}
el.boneSel.onchange = () => { refresh(); };
// ---------- reference video (rotoscoping) ----------
let refUrl = null;
function setupReference(take) {
  if (refUrl) { URL.revokeObjectURL(refUrl); refUrl = null; }
  el.refVideo.removeAttribute('src'); el.refVideo.load();
  const has = !!take?.video;
  el.refBtn.hidden = !has; el.refOpts.hidden = !has;
  state.refOn = has && !!take.roto;
  viewer.frontView = !!take?.roto;
  viewer.resetView();
  if (has) {
    refUrl = URL.createObjectURL(take.video);
    el.refVideo.src = refUrl;
    el.refOpacity.value = take.refOpacity ?? 60; el.refOpacityVal.textContent = el.refOpacity.value;
    el.refVideo.style.opacity = el.refOpacity.value / 100;
  }
  showReference();
  if (has && take.roto && take.raw?.hip) {
    // tracked rotoscoping: line the rig up with the person in the video
    const align = () => requestAnimationFrame(() => requestAnimationFrame(() => alignToVideo(take)));
    if (el.refVideo.readyState >= 1) align(); else el.refVideo.addEventListener('loadedmetadata', align, { once: true });
  }
}
function alignToVideo(take) {
  const S = state.solved; if (!S?.roots || !take.raw?.hip) return;
  const vw = el.refVideo.videoWidth, vh = el.refVideo.videoHeight; if (!vw || !vh) return;
  const cw = el.view.width, ch = el.view.height;
  const sc = Math.min(cw / vw, ch / vh), dw = vw * sc, dh = vh * sc; // object-fit: contain
  const ox = (cw - dw) / 2, oy = (ch - dh) / 2;
  const scale = [...take.raw.scale].filter(Number.isFinite).sort((a, b) => a - b)[take.raw.scale.length >> 1] || 2; // meters per video height
  const hx = take.raw.hip[0], hy = take.raw.hip[1];
  viewer.alignTo(S.roots[0], ox + hx * dw, oy + hy * dh, dh / scale);
}
function showReference() {
  const view = !el.view.hidden;
  el.refVideo.hidden = !(state.refOn && view);
  el.refBtn.classList.toggle('on', !!state.refOn);
}
function syncReference(f) {
  const c = state.current;
  if (!state.refOn || !c?.video || !c.edits || el.refVideo.readyState < 1) return;
  const t0 = (c.raw?.times?.[0] || 0) / 1000;
  const tt = t0 + ED.mapTime(c.edits, f) / c._take.fps;
  if (Math.abs(el.refVideo.currentTime - tt) > 0.5 / c._take.fps) el.refVideo.currentTime = Math.min(tt, (el.refVideo.duration || tt) - 0.001);
}
el.refBtn.onclick = () => { state.refOn = !state.refOn; showReference(); drawFrame(+el.scrub.value); };
el.refOpacity.oninput = () => {
  el.refOpacityVal.textContent = el.refOpacity.value; el.refVideo.style.opacity = el.refOpacity.value / 100;
  if (state.current) { state.current.refOpacity = +el.refOpacity.value; persist(); }
};
el.rotoBtn.onclick = () => el.rotoIn.click();
async function rotoStill(file) {
  if (state.mode !== 'body' && state.mode !== 'upper') setMode('body');
  const v = document.createElement('video');
  v.muted = true; v.preload = 'metadata'; v.src = URL.createObjectURL(file);
  const dur = await new Promise((res) => { v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(0); });
  URL.revokeObjectURL(v.src);
  if (!dur || !isFinite(dur)) { toast(t('tooShort')); return; }
  await createTake(makeRotoRaw(dur), file.name.replace(/\.[^.]+$/, ''), { video: file, roto: true });
}
el.rotoIn.onchange = () => {
  const file = el.rotoIn.files[0]; el.rotoIn.value = '';
  if (file) importVideo(file, { roto: true });
};

// whole-body position keys (shown when the hips are picked)
for (const sl of [el.px, el.py, el.pz]) {
  sl.addEventListener('input', () => {
    const c = state.current; if (!c?.edits) return;
    if (!sliderUndo) { pushUndo(); sliderUndo = true; }
    stopPlayback();
    ED.setRootKey(c.edits, curSource(), [+el.px.value / 100, +el.py.value / 100, +el.pz.value / 100], +el.falloff.value);
    el.pxVal.textContent = el.px.value; el.pyVal.textContent = el.py.value; el.pzVal.textContent = el.pz.value;
    refresh();
  });
  sl.addEventListener('change', () => { sliderUndo = false; persist(); });
}

// pick and drag joints directly in the 3D view
const pickable = (i) => { const n = BONES[i][0]; return n.endsWith('ToeBase') ? n.replace('ToeBase', 'Foot') : n; };
viewer.onPick = (i) => { el.boneSel.value = pickable(i); refresh(); };
// grab a joint and move it (IK): the limb bends, the joint goes where you drag
viewer.onPickJoint = (id) => { const b = ED.boneForJoint(id); if (b) { el.boneSel.value = b; refresh(); } };
viewer.onJointDragStart = (id) => {
  stopPlayback(); pushUndo();
  const b = ED.boneForJoint(id); if (b) el.boneSel.value = b;
};
viewer.onDragJoint = (id, cur, target) => {
  const c = state.current; if (!c?.edits || !state.solved?.world) return;
  ED.dragJoint(state.base, state.solved, c.edits, curFrame(), curSource(), id, cur, target, +el.falloff.value);
  refresh();
};
viewer.onDragEnd = () => persist();
el.delPoseKeyBtn.onclick = () => edit((e) => { ED.deletePoseKey(e, el.boneSel.value, curSource()); if (el.boneSel.value === 'Hips') ED.deleteRootKey(e, curSource()); });
const jumpPoseKey = (dir) => {
  const c = state.current; if (!c?.edits) return;
  const e = c.edits, here = curFrame();
  const os = e.poseKeys.filter((p) => p.bone === el.boneSel.value).map((p) => ED.outOf(e, p.s)).sort((a, b) => a - b);
  const o = dir > 0 ? os.find((x) => x > here) : [...os].reverse().find((x) => x < here);
  if (o === undefined) return;
  stopPlayback(); el.scrub.value = o; drawFrame(o); updateTime(o); syncJointSliders();
};
el.prevPoseKey.onclick = () => jumpPoseKey(-1);
el.nextPoseKey.onclick = () => jumpPoseKey(1);

// locks
el.lockBtn.onclick = () => {
  const c = state.current; if (!c?.edits) return;
  if (state.pendingLock === null) {
    state.pendingLock = curSource();
    el.lockBtn.textContent = t('lockTo');
  } else {
    const a = Math.min(state.pendingLock, curSource()), b = Math.max(state.pendingLock, curSource());
    state.pendingLock = null;
    el.lockBtn.textContent = t('lockFrom');
    if (b - a >= 1) edit((e) => e.locks.push({ part: el.lockPart.value, s0: a, s1: b }));
  }
  drawTimeline();
};
function renderLocks() {
  const c = state.current;
  el.lockList.innerHTML = '';
  if (!c?.edits) return;
  c.edits.locks.forEach((l, i) => {
    const row = document.createElement('div'); row.className = 'lock-item';
    const fps = c._take.fps, e = c.edits;
    const txt = document.createElement('span');
    txt.textContent = `${label(l.part)} · ${fmtTime(ED.outOf(e, l.s0) / fps)} – ${fmtTime(ED.outOf(e, l.s1) / fps)}`;
    const del = document.createElement('button'); del.className = 'danger small'; del.textContent = '✕'; del.setAttribute('aria-label', t('delete'));
    del.onclick = () => edit((ed) => ed.locks.splice(i, 1));
    row.append(txt, del);
    el.lockList.appendChild(row);
  });
}
fillBones();

// ---------- start ----------
try {
  el.quality.value = localStorage.getItem('gestus.quality') || 'full';
  el.countSel.value = localStorage.getItem('gestus.countdown') || '3';
  const saved = localStorage.getItem('gestus.mode');
  state.mode = ['body', 'upper', 'hands', 'face'].includes(saved) ? saved : 'body';
} catch {}
setMode(state.mode);
apply();
el.langBtn.textContent = getLang() === 'sv' ? 'EN' : 'SV';
show('intro');
// one-time cleanup: remove takes that were stored automatically before Save/Discard existed
(async () => {
  try {
    if (localStorage.getItem('gestus.cleanup1')) { renderLibrary(); return; }
    const cutoff = Date.UTC(2026, 11, 4, 16, 40); // Save/Discard went live 2026-12-04 17:40 Swedish time
    for (const tk of await listTakes()) if (tk.created < cutoff) await deleteTake(tk.id);
    localStorage.setItem('gestus.cleanup1', '1');
  } catch (e) { console.error(e); }
  renderLibrary();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
if (location.search.includes('debug')) window.__gestus = { viewer, state };
