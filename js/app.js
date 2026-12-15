// Gestus – app controller
import { t, apply, setLang, getLang } from './i18n.js';
import { processRaw, frameExtras } from './process.js';
import { solveTake, toBVH, toGestusJSON } from './solver.js';
import { Viewer, drawOverlay } from './viewer.js';
import * as ED from './edit.js';
import { Timeline } from './timeline.js';
import * as TR from './track2d.js';
import { skelOf, q } from './solver.js';
import { mergeSideView } from './twocam.js';
import { makeThrowRaw, makeUpperRaw, makeHandSignsRaw, makeFaceShowRaw, makeRotoRaw } from './samples.js';
import { saveTake, getTake, deleteTake, listTakes, saveChar, getChar, deleteChar } from './store.js';
import { loadCharacter, worldMatrices, exportAnimatedGLB } from './glb.js';
import { faceDetail, setFaceDetail, meshOf } from './face3d.js';
import { loadMeshHead } from './head3d.js';
import { prepareRig, poseCharacter, charJoints, RIG_BONES } from './charrig.js';
import { CharView } from './charview.js';
import { parseCommand, runCommand, TIMING_OPS } from './principles.js';
import { readHands, newHandsRaw, pushHands, drawHandsOverlay } from './hands.js';
import { readFaceResult, newFaceRaw, pushFaceSample, packFaceRaw, processFace, toFaceJSON, toFaceCSV, faceFrame, FACE_NAMES, FaceViewer, drawFaceOverlay } from './face.js';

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
  view: $('#view3d'), faceView: $('#faceView'), modeBody: $('#modeBody'), modeFace: $('#modeFace'), faceHint: $('#faceHint'), qualityWrap: $('#qualityWrap'), count: $('#countdown'), recBadge: $('#recBadge'), status: $('#status'),
  camBtn: $('#camBtn'), menuBtn: $('#menuBtn'), menu: $('#menu'), menuClose: $('#menuClose'), menuBackdrop: $('#menuBackdrop'),
  facingSel: $('#facingSel'), camFps: $('#camFps'), recBtn: $('#recBtn'), importBtn: $('#importBtn'), fileIn: $('#fileIn'),
  viewWrap: $('#viewWrap'), lockViewBtn: $('#lockViewBtn'), markerCv: $('#markerCv'), markSec: $('#markSec'), markModeBtn: $('#markModeBtn'), markTrackBtn: $('#markTrackBtn'),
  markApplyBtn: $('#markApplyBtn'), markResetBtn: $('#markResetBtn'), markInfo: $('#markInfo'),
  rotoCamBtn: $('#rotoCamBtn'), rotoFig: $('#rotoFig'), figSel: $('#figSel'), figWrap: $('#figWrap'),
  sampleBtn: $('#sampleBtn'), rotoBtn: $('#rotoBtn'), rotoIn: $('#rotoIn'), refVideo: $('#refVideo'), refBtn: $('#refBtn'),
  refOpts: $('#refOpts'), refOpacity: $('#refOpacity'), refOpacityVal: $('#refOpacityVal'),
  posSliders: $('#posSliders'), px: $('#px'), py: $('#py'), pz: $('#pz'), pxVal: $('#pxVal'), pyVal: $('#pyVal'), pzVal: $('#pzVal'), quality: $('#quality'), countSel: $('#countSel'),
  progress: $('#progress'), progressBar: $('#progressBar'), progressLabel: $('#progressLabel'), cancelBtn: $('#cancelBtn'),
  transport: $('#transport'), playBtn: $('#playBtn'), pauseBtn: $('#pauseBtn'), stopBtn: $('#stopBtn'), scrub: $('#scrub'), timeLabel: $('#timeLabel'), resetViewBtn: $('#resetViewBtn'), pointsBtn: $('#pointsBtn'),
  takePanel: $('#takePanel'), editPanel: $('#editPanel'), timelineCv: $('#timeline'),
  undoBtn: $('#undoBtn'), trimInBtn: $('#trimInBtn'), trimOutBtn: $('#trimOutBtn'),
  addKeyBtn: $('#addKeyBtn'), holdBtn: $('#holdBtn'), holdLen: $('#holdLen'), slowerBtn: $('#slowerBtn'), fasterBtn: $('#fasterBtn'), resetTimingBtn: $('#resetTimingBtn'),
  keyTools: $('#keyTools'), keyLabel: $('#keyLabel'), easeSel: $('#easeSel'), keyLeft: $('#keyLeft'), keyRight: $('#keyRight'), delKeyBtn: $('#delKeyBtn'),
  jointDock: $('#jointDock'), jointName: $('#jointName'), stretchBtn: $('#stretchBtn'), squashBtn: $('#squashBtn'), lenRow: $('#lenRow'), lenSl: $('#lenSl'), lenVal: $('#lenVal'), sliders: $('#sliders'), pickHint: $('#pickHint'), boneSel: $('#boneSel'), rx: $('#rx'), ry: $('#ry'), rz: $('#rz'), falloff: $('#falloff'),
  rxVal: $('#rxVal'), ryVal: $('#ryVal'), rzVal: $('#rzVal'), falloffVal: $('#falloffVal'), delPoseKeyBtn: $('#delPoseKeyBtn'), prevPoseKey: $('#prevPoseKey'), nextPoseKey: $('#nextPoseKey'),
  lockSec: $('#lockSec'), lockPart: $('#lockPart'), lockBtn: $('#lockBtn'), lockList: $('#lockList'),
  treadOpts: $('#treadOpts'), treadmill: $('#treadmill'), beltKmh: $('#beltKmh'), beltInfo: $('#beltInfo'), saveBar: $('#saveBar'), saveBtn: $('#saveBtn'), discardBtn: $('#discardBtn'), takeName: $('#takeName'), smooth: $('#smooth'), smoothVal: $('#smoothVal'), fpsSel: $('#fpsSel'),
  rootXZ: $('#rootXZ'), rootY: $('#rootY'), plant: $('#plant'), swapLR: $('#swapLR'), bodyOpts: $('#bodyOpts'), faceOpts: $('#faceOpts'),
  expUnity: $('#expUnity'), expBvh: $('#expBvh'), expGlb: $('#expGlb'), expCsv: $('#expCsv'), delBtn: $('#delBtn'),
  styleSel: $('#styleSel'), propWrap: $('#propWrap'), propSel: $('#propSel'), propHand: $('#propHand'),
  sideWrap: $('#sideWrap'), sideBtn: $('#sideBtn'), sideIn: $('#sideIn'), sideInfo: $('#sideInfo'),
  library: $('#library'), langSv: $('#langSv'), langEn: $('#langEn'), toast: $('#toast'),
};

const viewer = new Viewer(el.view);
const faceViewer = new FaceViewer(el.faceView);
const timeline = new Timeline(el.timelineCv, {
  onPointer: () => closeKeyMenu(),
  onSeek: (o) => { stopPlayback(); timeline.selectedPose = null; el.scrub.value = o; drawFrame(o); updateTime(o); syncJointSliders(); drawTimeline(); },
  onSelectKey: () => drawTimeline(),
  onDragStart: () => { stopPlayback(); pushUndo(); },
  onMoveKey: (i, o) => { ED.moveKey(state.current.edits, i, o); refresh(); },
  // drag a joint-key dot: all keys on that frame move together
  onMovePose: (s, o) => {
    const e = state.current.edits, s2 = ED.mapTime(e, o);
    ED.movePoseKeys(e, s, s2, el.boneSel.value || null);
    el.scrub.value = o; refresh();
    return s2;
  },
  onDragEnd: () => persist(),
  onKeyMenu: (hit, x, y) => openKeyMenu(hit, x, y),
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
// fixed smoothing of the captured curves (no setting for it)
const SMOOTH = { face: 0.3, body: 0.5 };
function show(mode) { // 'intro' | 'cam' | 'view'
  const face = state.current?.kind === 'face';
  el.intro.hidden = mode !== 'intro';
  el.cam.hidden = mode !== 'cam';
  el.view.hidden = mode !== 'view' || face;
  el.faceView.hidden = mode !== 'view' || !face;
  $('#faceKind').hidden = el.faceView.hidden;
  el.transport.hidden = mode !== 'view';
  el.timelineCv.hidden = mode !== 'view';
  el.stage.classList.toggle('editing', mode === 'view');
  const k = state.current?.kind;
  state.dockAllowed = mode === 'view' && (k === 'body' || k === 'upper');
  el.pickHint.hidden = !state.dockAllowed;
  el.jointDock.hidden = !(state.dockAllowed && el.boneSel.value);
  if (!el.jointDock.hidden && typeof syncJointSliders === 'function') syncJointSliders();
  viewer.centerY = mode === 'view' ? 0.47 : 0.55;
  if (mode === 'view') requestAnimationFrame(() => timeline.resize());
  if (typeof refUrl !== 'undefined') showReference();
  el.resetViewBtn.hidden = face;
  if (mode === 'view') requestAnimationFrame(() => (face ? faceViewer.resize() : viewer.resize()));
}
function setMode(m) {
  if (state.recording) return;
  // face mode always opens with the low-poly face
  if (m === 'face' && state.mode !== 'face') { try { syncFaceKind(); } catch {} }
  state.mode = m;
  for (const [k, b] of [['body', el.modeBody], ['face', el.modeFace]]) {
    b.classList.toggle('on', m === k); b.setAttribute('aria-pressed', m === k);
  }
  el.qualityWrap.hidden = m === 'face' || m === 'hands';
  $('#camPropWrap').hidden = !(m === 'body' || m === 'upper');
  try { localStorage.setItem('gestus.mode', m); } catch {}
  if (state.running) { if (m === 'face') { state.facing = 'user'; el.facingSel.value = 'user'; } getTracker().then(() => switchCamera(), () => {}); }
}
// Body mode / Face mode: show that mode's example rig at once; tap the same mode again to go back to the start text.
// A recording that is not saved yet is never thrown away by this.
async function modeClick(m) {
  if (state.recording) return;
  if (state.running) { setMode(m); return; }
  const c = state.current;
  const keep = c && c.unsaved && !c.example; // an unsaved recording: only switch mode
  if (keep) { setMode(m); return; }
  if (c && state.mode === m && c.kind === m) { closeTake(); return; }
  setMode(m);
  await showExample();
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
  // body mode follows the hands and fingers too
  await getLandmarker(); return getHandLandmarker();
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
  if ((state.mode === 'upper' || state.mode === 'body') && res && state.handLm) res.hands = detectHands(src, 1, res.img);
  return res;
}
const tracker = () => ({ face: state.faceLm, hands: state.handLm, upper: state.landmarker && state.handLm, body: state.landmarker && state.handLm })[state.mode];
function pushAny(raw, time, res) {
  if (raw.kind === 'face') return pushFaceSample(raw, time, res);
  if (raw.kind === 'hands') { raw.times.push(time); return pushHands(raw, res.hands); }
  pushSample(raw, time, res);
  if (raw.kind === 'upper' || raw.hands) pushHands(raw, res.hands);
}
function newRawFor(mode, aspect) {
  if (mode === 'face') return newFaceRaw(aspect);
  if (mode === 'hands') return { kind: 'hands', times: [], ...newHandsRaw() };
  if (mode === 'upper') return { ...newRaw(aspect), kind: 'upper', ...newHandsRaw() };
  return { ...newRaw(aspect), ...newHandsRaw() };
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
// ask for the camera; if the phone refuses the wished size/fps, try again with less, and explain a refusal clearly
async function openStream(facing) {
  const tries = [
    { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: +el.camFps.value || 30 } },
    { facingMode: facing },
    true,
  ];
  let last;
  for (const video of tries) {
    try { return await navigator.mediaDevices.getUserMedia({ video, audio: false }); }
    catch (e) { last = e; if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') break; }
  }
  throw last;
}
function camError(e) {
  console.error(e);
  const n = e?.name;
  const key = n === 'NotAllowedError' || n === 'SecurityError' ? 'camDenied' : n === 'NotReadableError' || n === 'AbortError' ? 'camBusy' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'camNone' : null;
  if (!key) { toast(t('camFail'), 5000); return; }
  $('#installDlg h3').textContent = t('camTitle');
  $('#installHow').innerHTML = t(key);
  $('#installDlg').showModal();
}
async function startCamera() {
  try {
    await getTracker();
  } catch { return; }
  try {
    state.stream = await openStream(state.facing);
  } catch (e) { camError(e); return; }
  el.video.srcObject = state.stream;
  el.video.classList.toggle('mirror', state.facing === 'user');
  el.overlay.classList.toggle('mirror', state.facing === 'user');
  await el.video.play();
  show('cam');
  stopPlayback();
  state.running = true;
  camUI();
  try { state.wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
  loop();
}

function stopCamera() {
  if (state.recording) stopRecording();
  state.running = false;
  state.stream?.getTracks().forEach((tr) => tr.stop());
  state.stream = null;
  camUI();
  setStatus('');
  try { state.wakeLock?.release(); } catch {}
  state.wakeLock = null;
  show(state.current ? 'view' : 'intro');
}

// switch to the other camera while the camera stays open (no flash of the start screen)
async function switchCamera() {
  if (!state.running) { await startCamera(); return; }
  if (state.recording) return;
  state.stream?.getTracks().forEach((tr) => tr.stop());
  try {
    state.stream = await openStream(state.facing);
  } catch (e) { camError(e); stopCamera(); return; }
  el.video.srcObject = state.stream;
  el.video.classList.toggle('mirror', state.facing === 'user');
  el.overlay.classList.toggle('mirror', state.facing === 'user');
  await el.video.play().catch(() => {});
  // keep the tracking loop going on the new stream
  const seen = state.loopAt;
  setTimeout(() => { if (state.running && state.loopAt === seen) loop(); }, 400);
}

let lastFrameTime = 0;
function loop() {
  if (!state.running) return;
  state.loopAt = performance.now();
  const v = el.video;
  const next = () => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop));
  if (state.recording) {
    const secs = (performance.now() - state.recStart) / 1000;
    el.recBadge.textContent = `REC ${fmtTime(secs).replace(/\.\d$/, '')}`;
  }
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
      drawHandsOverlay(ctx, res?.hands, w, h);
    }
    const okKey = { face: 'faceOk', hands: 'handsOk', upper: 'bodyOk', body: 'bodyOk' }[m];
    const noKey = { face: 'noFace', hands: 'noHands', upper: 'noBody', body: 'noBody' }[m];
    if (!state.recording) setStatus(res ? t(okKey) : t(noKey), !!res);
    if (state.recording && res) pushAny(state.raw, now - state.recStart, res);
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
  state.recStart = performance.now();
  state.recChunks = [];
  if (state.rotoRec && window.MediaRecorder) {
    const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
    try {
      state.recorder = new MediaRecorder(state.stream, type ? { mimeType: type } : undefined);
      state.recorder.ondataavailable = (ev) => { if (ev.data.size) state.recChunks.push(ev.data); };
      state.recorder.start(500);
    } catch (e) { console.error(e); state.recorder = null; }
  }
  state.recording = true;
  el.recBadge.hidden = false;
  el.recBtn.disabled = false;
  el.recBtn.classList.add('recording'); el.recBtn.setAttribute('aria-label', t('stop'));
  setStatus('');
}

async function stopRecording() {
  state.recording = false;
  el.recBadge.hidden = true; el.recBadge.textContent = 'REC';
  el.recBtn.classList.remove('recording'); el.recBtn.setAttribute('aria-label', t('record'));
  beep(520, 0.12);
  const raw = state.raw; state.raw = null;
  let video = null;
  if (state.recorder) {
    const rec = state.recorder; state.recorder = null;
    await new Promise((res) => { rec.onstop = res; rec.stop(); });
    video = new Blob(state.recChunks, { type: rec.mimeType || 'video/webm' });
  }
  const roto = !!state.rotoRec;
  state.rotoRec = false;
  if (!raw || raw.times.length < 10) { toast(t('tooShort')); return; }
  await createTake(packAny(raw), undefined, video ? { video, roto, flat: roto && el.rotoFig.value === '2d' } : {});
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
  // show the video being analysed, with the tracking drawn on top
  const prevCurrent = state.current;
  state.current = null; show('cam'); state.current = prevCurrent;
  el.video.hidden = true; el.overlay.classList.remove('mirror'); setStatus('');
  el.overlay.width = v.videoWidth; el.overlay.height = v.videoHeight;
  const octx = el.overlay.getContext('2d');
  const seek = (time) => new Promise((res) => { v.onseeked = () => res(); v.currentTime = time; });
  // no length limit; some recorded videos report no duration until they have been seeked to the end
  if (!isFinite(v.duration)) { await seek(1e7); await seek(0); }
  const end = isFinite(v.duration) ? v.duration : v.currentTime || 0;
  for (let time = 0; time < end && !state.cancelImport; time += step) {
    await seek(time);
    const r = detectAny(v, step * 1000);
    if (r) pushAny(raw, time * 1000, r);
    const w = el.overlay.width, h = el.overlay.height;
    if (state.mode === 'face') drawFaceOverlay(octx, r?.pts, w, h);
    else { drawOverlay(octx, state.mode === 'hands' ? null : r?.img, w, h); drawHandsOverlay(octx, r?.hands, w, h); }
    octx.globalCompositeOperation = 'destination-over';
    octx.drawImage(v, 0, 0, w, h);
    octx.globalCompositeOperation = 'source-over';
    const pct = Math.round((time / end) * 100);
    el.progressBar.style.width = pct + '%';
    el.progressLabel.textContent = `${opts.label || t('analysing')} ${pct}%`;
  }
  el.progress.hidden = true;
  el.video.hidden = false;
  URL.revokeObjectURL(v.src);
  if (state.cancelImport) { octx.clearRect(0, 0, el.overlay.width, el.overlay.height); show(state.current ? 'view' : 'intro'); return; }
  const name = file.name.replace(/\.[^.]+$/, '');
  if (opts.analyzeOnly) { show(state.current ? 'view' : 'intro'); return raw.times.length < 10 ? null : packAny(raw); }
  if (raw.times.length < 10) {
    // rotoscoping: nothing to track – start from a still figure and pose by hand
    if (opts.roto) { toast(t('rotoNoBody'), 5000); return rotoStill(file); }
    show(state.current ? 'view' : 'intro');
    toast(t('tooShort')); return;
  }
  // keep the video with the take so it can be shown behind the rig
  await createTake(packAny(raw), name, { video: file, roto: !!opts.roto, flat: !!opts.roto && el.rotoFig.value === '2d' });
}

// ---------- face from Face Mode on the body take ----------
// c.face = { takeId, offset }: offset = where (in seconds of the recorded body take) the face take starts.
// The face is looked up through the body's time map, so trimming, holds and speed changes move the face too.
function faceOutput(take) {
  const ft = processFace(take.raw, { fps: take.fps, smoothing: SMOOTH.face, swapLR: take.swapLR });
  const e = take.edits;
  if (!e) return ft;
  const M = ED.outCount(e);
  const head = ED.retimeChannels(ft.head, 4, e);
  for (let i = 0; i < head.length; i += 4) { const l = Math.hypot(head[i], head[i + 1], head[i + 2], head[i + 3]) || 1; for (let k = 0; k < 4; k++) head[i + k] /= l; }
  const marks = ft.marks ? ED.retimeChannels(ft.marks, ft.marks.length / ft.frameCount, e) : null;
  return { ...ft, frameCount: M, values: ED.retimeChannels(ft.values, ft.names.length, e), head, marks };
}
async function fillFaceSel() {
  const sel = $('#faceSel'), c = state.current;
  if (!c || c.kind !== 'body') return;
  const faces = (await listTakes()).filter((tk) => tk.kind === 'face');
  sel.innerHTML = '';
  sel.append(new Option(t(faces.length ? 'faceNoneSel' : 'faceNoSaved'), ''));
  for (const tk of faces) sel.append(new Option(tk.name, tk.id));
  sel.value = c.face?.takeId && faces.some((tk) => tk.id === c.face.takeId) ? c.face.takeId : '';
  await loadFaceTrack();
}
async function loadFaceTrack() {
  const c = state.current;
  state.faceTrack = null;
  if (c?.kind === 'body' && c.face?.takeId) {
    const tk = await getTake(c.face.takeId);
    if (state.current !== c) return;
    if (!tk) { toast(t('faceMissing')); }
    else { try { state.faceTrack = faceOutput(tk); } catch (err) { console.error(err); } }
  }
  showFaceSync();
  viewer.draw();
}
function showFaceSync() {
  const c = state.current, on = !!(state.faceTrack && c?.face);
  $('#faceSync').hidden = !on;
  if (!on) return;
  const o = c.face.offset || 0, a = Math.abs(o);
  $('#faceOffsetVal').textContent = `${o < 0 ? '−' : ''}${Math.floor(a / 60)}:${(a % 60).toFixed(1).padStart(4, '0')}`;
}
// face frame for an output frame of the body take
function faceIndexAt(f) {
  const c = state.current, ft = state.faceTrack;
  if (!ft || !c?.face || c.kind !== 'body' || !c.edits || !c._take) return -1;
  const src = ED.mapTime(c.edits, f) / c._take.fps;
  return Math.max(0, Math.min(ft.frameCount - 1, Math.round((src - (c.face.offset || 0)) * ft.fps)));
}
viewer.faceAt = (f) => { const i = faceIndexAt(f); return i < 0 ? null : faceFrame(state.faceTrack, i); };
$('#faceSel').onchange = async () => {
  const c = state.current; if (!c) return;
  const id = $('#faceSel').value;
  c.face = id ? { takeId: id, offset: c.face?.offset || 0 } : null;
  persist(); await loadFaceTrack();
};
function nudgeFace(frames) {
  const c = state.current; if (!c?.face || !c._take) return;
  c.face.offset = Math.round(((c.face.offset || 0) + frames / c._take.fps) * 1000) / 1000;
  showFaceSync(); viewer.draw(); persist();
}
$('#faceBack10').onclick = () => nudgeFace(-10);
$('#faceBack1').onclick = () => nudgeFace(-1);
$('#faceFwd1').onclick = () => nudgeFace(1);
$('#faceFwd10').onclick = () => nudgeFace(10);
$('#faceHere').onclick = () => {
  const c = state.current; if (!c?.face || !c._take) return;
  c.face.offset = Math.round(curSource() / c._take.fps * 1000) / 1000;
  showFaceSync(); viewer.draw(); persist();
};
// the face resampled onto the body's output frames, so it lines up frame for frame with the body export
function syncedFace() {
  const c = state.current, ft = state.faceTrack; if (!ft || !c?._out) return null;
  const M = ED.outCount(c.edits), NF = FACE_NAMES.length;
  const values = new Float32Array(M * NF), head = new Float32Array(M * 4);
  const nm = ft.marks ? ft.marks.length / ft.frameCount : 0, marks = nm ? new Float32Array(M * nm) : null;
  for (let f = 0; f < M; f++) {
    const i = faceIndexAt(f);
    values.set(ft.values.subarray(i * NF, i * NF + NF), f * NF);
    head.set(ft.head.subarray(i * 4, i * 4 + 4), f * 4);
    if (marks) marks.set(ft.marks.subarray(i * nm, i * nm + nm), f * nm);
  }
  return { kind: 'face', fps: c._take.fps, frameCount: M, names: FACE_NAMES, values, head, marks };
}
$('#expFaceUnity').onclick = () => {
  const c = state.current, sf = syncedFace(); if (!sf) return;
  download(`${safeName(c.name)}.face.gestus.json`, toFaceJSON(sf, { name: `${c.name} (face)` }), 'application/json');
};
$('#expFaceCsv').onclick = () => {
  const c = state.current, sf = syncedFace(); if (!sf) return;
  download(`${safeName(c.name)}.face.csv`, toFaceCSV(sf), 'text/csv');
};

// ---------- takes ----------
async function createTake(raw, name, extra = {}) {
  const n = (await listTakes()).length + 1;
  const kind = raw.kind || 'body', face = kind === 'face';
  const take = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    kind,
    name: name || `${t({ face: 'faceTake', hands: 'handsTake', upper: 'upperTake', body: 'take'}[kind])} ${n}`,
    created: Date.now(), raw, smoothing: face ? 0.3 : 0.5, fps: +el.camFps.value || 30, rootXZ: true, rootY: true, swapLR: false,
    unsaved: true, // only stored when the user taps Save
    // a prop chosen before recording follows the hand in the new take
    prop: (kind === 'body' || kind === 'upper') && $('#camProp').value ? { kind: $('#camProp').value, hand: $('#camPropHand').value } : null,
    ...extra,
  };
  await openTake(take);
}

async function openTake(take) {
  if (take.flat) take.flat = false; // the 2D rig is gone: older takes open with the 3D rig
  state.current = take;
  showSaveBar();
  el.takeName.value = take.name;
  el.smooth.value = Math.round(take.smoothing * 100);
  el.smoothVal.textContent = el.smooth.value;
  el.fpsSel.value = String(take.fps);
  el.rootXZ.checked = take.rootXZ; el.rootY.checked = take.rootY; el.plant.checked = take.plant !== false; el.swapLR.checked = !!take.swapLR;
  const face = take.kind === 'face', k = take.kind || 'body';
  const rigged = k === 'body' || k === 'upper';
  el.bodyOpts.hidden = k !== 'body'; el.faceOpts.hidden = !(face || k === 'hands'); el.faceHint.hidden = !face;
  el.expBvh.hidden = face || k === 'hands'; el.expCsv.hidden = !face;
  el.expUnity.hidden = false;
  $('#expVideo').hidden = !(face || k === 'body');
  el.propWrap.hidden = !(k === 'body' || k === 'upper');
  // settings differ per mode: fingers and figure only for the body rig
  $('#showHands').closest('label').hidden = !rigged;
  $('#styleWrap').closest('.row').hidden = !rigged;
  el.propSel.value = take.prop?.kind || ''; el.propHand.value = take.prop?.hand || el.propHand.value || 'R';
  el.sideWrap.hidden = k !== 'body' || !!take.flat;
  $('#sideOff').hidden = !take.twoCam;
  el.sideInfo.textContent = take.twoCam ? `✓ ${t('sideOn')}${take.camAngle ? ` · ${take.camAngle}°` : ''}` : '';
  el.takePanel.hidden = false;
  el.editPanel.hidden = false;
  $('#animSec').open = false; // folded until you open it
  requestAnimationFrame(() => timeline.resize());
  el.lockSec.hidden = !rigged;
  $('#faceSec').hidden = k !== 'body';
  state.faceTrack = null; fillFaceSel();
  el.figWrap.hidden = true; // the 2D rig is gone: everything uses the 3D rig
  el.figSel.value = take.flat ? '2d' : '3d';
  viewer.editable = rigged;
  el.treadOpts.hidden = k !== 'body';
  el.treadmill.value = take.treadmill === true ? 'forward' : (take.treadmill || ''); $('#beltWrap').hidden = el.treadmill.value !== 'forward'; el.beltKmh.value = take.beltKmh || '';
  fillLockParts(k);
  state.undo = []; state.pendingLock = null; timeline.selected = -1;
  selectJoint('');
  setupReference(take);
  rebuild();
  show('view');
  play();
  renderLibrary();
  showCharInfo();
}

function processed() {
  const c = state.current;
  if (c.kind === 'face') return processFace(c.raw, { fps: c.fps, smoothing: SMOOTH.face, swapLR: c.swapLR });
  return processRaw(c.raw, { fps: c.fps, smoothing: SMOOTH.body, swapHands: c.swapLR });
}

function rebuild() {
  const c = state.current;
  if (!c) return;
  try {
    c._take = processed();
    if (!c.edits) c.edits = ED.defaultEdits(c._take.frameCount);
    if (c.kind === 'face' || c.kind === 'hands') state.base = c._take;
    else state.base = ED.addProp(solveTake(c._take, { rootXZ: c.rootXZ, rootY: c.rootY, plant: c.plant !== false && c.treadmill !== 'place', treadmill: c.treadmill === true || c.treadmill === 'forward', beltKmh: +c.beltKmh || null }), c.prop);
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
    const marks = c._take.marks ? ED.retimeChannels(c._take.marks, c._take.marks.length / c._take.frameCount, e) : null;
    c._out = { ...c._take, frameCount: M, values: ED.retimeChannels(c._take.values, c._take.names.length, e), head, marks };
    faceViewer.setTake(c._out);
  } else if (c.kind === 'hands') {
    c._out = { kind: 'hands', fps: c._take.fps, frameCount: M, hands: ED.retimeChannels(c._take.hands, 126, e) };
    state.solved = { handsOnly: true, hands: c._out.hands, frameCount: M, handPos: c._take.handPos ? ED.retimeChannels(c._take.handPos, 6, e) : null };
    viewer.setSolved(state.solved);
  } else {
    state.edited = ED.applyEdits(state.base, e);
    // 2D rig: press the figure flat into the picture plane (left side in front, right side behind)
    state.solved = c.flat ? ED.flatten(state.edited) : state.edited;
    c._out = { fps: c._take.fps, frameCount: M };
    viewer.highlight = el.boneSel.value ? (skelOf(state.base).index[el.boneSel.value] ?? -1) : -1;
    viewer.highlightId = state.jointId || el.boneSel.value || null;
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
  const seen = new Map();
  for (const p of [...e.poseKeys.filter((k) => !bone || k.bone === bone), ...((!bone || bone === 'Hips') ? (e.rootKeys || []) : [])]) {
    const key = Math.round(p.s * 2);
    if (!seen.has(key)) seen.set(key, { s: p.s, o: ED.outOf(e, p.s) });
  }
  const poseKeys = [...seen.values()];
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
// "Keep this take?" sits at the bottom. For the example it only appears once you have changed something.
const untouchedExample = (c) => c?.unsaved && c.example && !c.changed;
function showSaveBar() {
  const c = state.current;
  // the save box: always there on the Save page; Släng for a new take, Radera for a saved one
  el.saveBar.hidden = !c;
  el.discardBtn.hidden = !c?.unsaved; el.delBtn.hidden = !c || !!c.unsaved;
  // a dot on ••• while there is something unsaved
  el.pointsBtn.classList.toggle('attn', !!(c?.unsaved && !untouchedExample(c)));
}
function persist() {
  const c0 = state.current;
  if (c0?.unsaved && c0.example && !c0.changed) { c0.changed = true; showSaveBar(); }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const c = state.current; if (!c || c.unsaved) return;
    await saveTake(storable(c)); renderLibrary();
  }, 400);
}

async function renderLibrary() {
  const takes = (await listTakes()).filter((tk) => tk.kind !== 'animal');
  el.library.innerHTML = '';
  if (!takes.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = t('empty'); el.library.appendChild(p); return; }
  for (const tk of takes) {
    const b = document.createElement('button');
    b.className = 'take-item' + (state.current?.id === tk.id ? ' active' : '');
    const secs = (tk.raw.times[tk.raw.times.length - 1] - tk.raw.times[0]) / 1000;
    const nm = document.createElement('span'); nm.className = 'take-name'; nm.textContent = ({ face: '☺ ', hands: '✋ ', upper: '◐ '}[tk.kind] || '') + tk.name;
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
  el.timeLabel.innerHTML = `${fmtTime(f / c._out.fps)}<small>${f + 1}</small>`;
  timeline.setFrame(f);
}
function play() {
  if (!state.current?._out) return;
  state.playing = true; el.playBtn.classList.add('on'); el.pauseBtn.classList.remove('on');
  state.playFrom = +el.scrub.value >= +el.scrub.max ? 0 : +el.scrub.value;
  state.playStart = performance.now();
  requestAnimationFrame(tick);
}
function stopPlayback() { state.playing = false; el.playBtn.classList.remove('on'); }
function tick(now) {
  if (!state.playing || !state.current?._out) return;
  const tk = state.current._out;
  const f = Math.floor(state.playFrom + (Math.max(0, now - state.playStart) / 1000) * tk.fps) % tk.frameCount;
  drawFrame(f);
  el.scrub.value = f; updateTime(f);
  requestAnimationFrame(tick);
}

// ---------- events ----------
// Camera: one button turns the camera on and off; the round button in the picture's corner flips front/back
function camUI() {
  el.camBtn.classList.toggle('on', state.running); el.camBtn.setAttribute('aria-pressed', String(state.running));
  $('#camPane').hidden = !state.running; // camera settings (fps …) while the camera is open
  document.body.classList.toggle('cam-on', !!state.running);
}
el.camBtn.onclick = async () => { if (state.running) stopCamera(); else { await startCamera(); camUI(); } };
$('#flipBtn').onclick = async () => {
  if (state.recording) return;
  const f = state.facing === 'user' ? 'environment' : 'user';
  state.facing = f; el.facingSel.value = f;
  try { localStorage.setItem('gestus.facing', f); } catch {}
  if (state.running) await switchCamera();
};
// ---------- menu (☰) ----------
function openMenu(on) {
  el.menu.hidden = !on; el.menuBackdrop.hidden = !on;
  document.body.classList.toggle('menu-open', on);
}
el.menuBtn.onclick = () => openMenu(true);
// the start screen's steps open that guide in the menu
function openGuide(id) {
  const p = document.getElementById(id), hb = document.querySelector(`#menu [data-open="${id}"]`);
  // guides can sit inside another guide (AI animation and the glossary live under Animera): keep those parents open
  const chain = []; for (let n = p; n; n = n.parentElement?.closest('.guide-text')) chain.push(n);
  document.querySelectorAll('#menu [data-open]').forEach((o) => { const q2 = document.getElementById(o.dataset.open); if (q2 && !chain.includes(q2) && q2.classList.contains('guide-text')) { q2.hidden = true; o.setAttribute('aria-expanded', 'false'); } });
  $('#guideBody').open = true;
  for (const n of chain) { n.hidden = false; document.querySelector(`#menu [data-open="${n.id}"]`)?.setAttribute('aria-expanded', 'true'); }
  openMenu(true);
  requestAnimationFrame(() => hb?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
document.querySelectorAll('.istep').forEach((b) => { b.onclick = () => openGuide(b.dataset.guide); });
// ---------- download the app (install as a PWA, works on any phone) ----------
let installEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
$('#installBtn').hidden = standalone();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { installEvt = null; $('#installBtn').hidden = true; toast(t('installDone')); });
$('#installBtn').onclick = async () => {
  if (installEvt) {
    installEvt.prompt();
    const r = await installEvt.userChoice.catch(() => null);
    if (r?.outcome === 'accepted') $('#installBtn').hidden = true;
    installEvt = null;
    return;
  }
  // no install prompt from the browser: show how to do it on this phone
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  $('#installDlg h3').textContent = t('installApp');
  $('#installHow').innerHTML = t(ios ? 'installIOS' : /Android|Mobile/.test(ua) ? 'installAndroid' : 'installDesktop');
  $('#installDlg').showModal();
};
$('#installOk').onclick = () => $('#installDlg').close();

for (const [btn, panel] of [['#openLibSet', '#libSet']]) {
  const b = $(btn), p = $(panel);
  b.onclick = () => { p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); };
}
document.querySelectorAll('#menu [data-open]').forEach((b) => {
  const p = document.getElementById(b.dataset.open);
  b.onclick = () => { p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); };
});
document.addEventListener('click', (e) => { const a = e.target.closest('.gloss-link'); if (!a) return; e.preventDefault(); openGuide('gGloss'); });
el.menuClose.onclick = el.menuBackdrop.onclick = () => openMenu(false);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openMenu(false); });
el.library.addEventListener('click', (e) => { if (e.target.closest('.take-item')) openMenu(false); });
// camera settings
el.facingSel.onchange = async () => {
  state.facing = el.facingSel.value;
  try { localStorage.setItem('gestus.facing', state.facing); } catch {}
  if (state.running) await switchCamera();
};
el.camFps.onchange = async () => {
  try { localStorage.setItem('gestus.camFps', el.camFps.value); } catch {}
  if (state.running) { stopCamera(); await startCamera(); }
};
el.recBtn.onclick = async () => {
  if (state.recording) { stopRecording(); return; }
  if (!state.running) { await startCamera(); camUI(); if (!state.running) return; }
  startRecording();
};
el.importBtn.onclick = () => { openMenu(false); el.fileIn.click(); };
el.fileIn.onchange = () => { const f = el.fileIn.files[0]; el.fileIn.value = ''; if (f) importVideo(f); };
el.cancelBtn.onclick = () => { state.cancelImport = true; el.progress.hidden = true; };
async function showExample() {
  if (state.running) stopCamera();
  const sv = getLang() === 'sv';
  const ex = {
    body: [makeThrowRaw, sv ? 'Exempel – kast' : 'Example – throw'],
    upper: [makeUpperRaw, sv ? 'Exempel – klappa, vinka, tummen upp' : 'Example – clap, wave, thumbs up'],
    hands: [makeHandSignsRaw, sv ? 'Exempel – spela i luften och forma ett hjärta' : 'Example – play in the air and make a heart'],
    face: [makeFaceShowRaw, sv ? 'Exempel – en upptäckt' : 'Example – a discovery'],
  }[state.mode];
  await createTake(ex[0](), ex[1]);
  state.current.example = true;
  showSaveBar();
}
el.sampleBtn.onclick = () => showExample();
el.quality.onchange = () => { try { localStorage.setItem('gestus.quality', el.quality.value); } catch {} if (state.running) getLandmarker(); };
el.countSel.onchange = () => { try { localStorage.setItem('gestus.countdown', el.countSel.value); } catch {} };

el.playBtn.onclick = () => play();
el.pauseBtn.onclick = () => stopPlayback();
el.stopBtn.onclick = () => { stopPlayback(); el.scrub.value = 0; drawFrame(0); updateTime(0); syncJointSliders(); };
// ---------- export as a video file (Body and Face) ----------
// Plays the take once in real time onto a canvas and records it (MP4 where the browser can, otherwise WebM).
async function exportVideo() {
  const c = state.current, tk = c?._out;
  if (!tk || state.videoBusy) return;
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { toast(t('videoFail')); return; }
  const mime = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) { toast(t('videoFail')); return; }
  stopPlayback();
  const face = c.kind === 'face';
  const layers = face ? [el.faceView] : [$('#charCv'), $('#view3d')].filter((cv) => !cv.hidden);
  const src = layers[layers.length - 1];
  const out = document.createElement('canvas');
  out.width = src.width & ~1; out.height = src.height & ~1;
  const ctx = out.getContext('2d');
  const stream = out.captureStream(0), track = stream.getVideoTracks()[0];
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6e6 });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise((res) => { rec.onstop = res; });
  const btn = $('#expVideo'), label = btn.textContent, hl = viewer.highlightId;
  state.videoBusy = true; btn.disabled = true; viewer.highlightId = null;
  const paint = (f) => {
    drawFrame(f);
    ctx.fillStyle = '#0A1A1D'; ctx.fillRect(0, 0, out.width, out.height);
    for (const cv of layers) ctx.drawImage(cv, 0, 0, out.width, out.height);
    track.requestFrame?.();
  };
  try {
    paint(0);
    rec.start(250);
    const t0 = performance.now(), M = tk.frameCount;
    for (let f = 0; f < M; f++) {
      const due = t0 + (f * 1000) / tk.fps;
      await new Promise((r) => setTimeout(r, Math.max(0, due - performance.now())));
      paint(f);
      if (f % 6 === 0) btn.textContent = t('videoRec').replace('{p}', Math.round((f / M) * 100));
    }
    await new Promise((r) => setTimeout(r, 1000 / tk.fps + 60));
    rec.stop(); await done;
    const type = mime.split(';')[0], ext = type === 'video/mp4' ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `${safeName(c.name)}.${ext}`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    if (ext === 'webm') toast(t('videoWebm'));
  } catch (err) { console.error(err); toast(t('videoFail')); }
  finally {
    state.videoBusy = false; btn.disabled = false; btn.textContent = label;
    viewer.highlightId = hl; drawFrame(+el.scrub.value);
  }
}
$('#expVideo').onclick = exportVideo;

function drawFrame(f) {
  syncReference(f);
  if (state.markMode) drawMarkers();
  if (state.current?.kind === 'face') { faceViewer.frame = f; faceViewer.draw(); } else { viewer.frame = f; viewer.draw(); }
}
el.scrub.oninput = () => { stopPlayback(); drawFrame(+el.scrub.value); updateTime(+el.scrub.value); syncJointSliders(); };
el.resetViewBtn.onclick = () => viewer.resetView();
// ••• on the timeline: the menu with everything that used to sit below the controls
const SHEETS = { trim: 'mmTrim', ai: 'mmAi', hands: 'mmHands', side: 'mmSide', export: 'mmExport', save: 'keepTake', settings: 'mmSettings', mocap: 'mmMocap', roto: 'mmRoto', rig: 'mmImportRig' };
function setSheet(p) {
  if (p) document.body.dataset.sheet = p; else delete document.body.dataset.sheet;
  $('#sheetHead').hidden = !p;
  $('#sheetTitle').textContent = p ? t(SHEETS[p]) : '';
  if (p === 'ai' || p === 'hands') { $('#animSec').open = true; setAnimTab(p === 'ai' ? 'prompt' : 'hands'); }
  if (p === 'settings') document.querySelector('#takePanel > .tp-settings').open = true;
  showSaveBar();
  requestAnimationFrame(() => fitSheet(true));
}
// with a sheet open, the stage gets shorter so the stage and the whole sheet fit on the screen without scrolling
function fitSheet(scroll = false) {
  const st = el.stage, cv = el.view;
  st.style.height = '';
  if (document.body.dataset.sheet) {
    const top = st.getBoundingClientRect().top;
    let bottom = top;
    for (const sel of ['#sheetHead', '#editPanel', '#takePanel', '#rotoPane', '#charPane', '#camPane', '#saveBar']) {
      const n = $(sel); if (n && n.offsetParent !== null) bottom = Math.max(bottom, n.getBoundingClientRect().bottom);
    }
    const over = (bottom - top) - (window.innerHeight - 10);
    // never squash the picture: at most it shrinks to about 60 % of the screen, a longer sheet scrolls instead
    if (over > 0) st.style.height = `${Math.max(Math.round(window.innerHeight * 0.6), 300, st.offsetHeight - over)}px`;
    if (scroll) window.scrollTo({ top: Math.max(0, st.getBoundingClientRect().top + window.scrollY - 6), behavior: 'smooth' });
  }
  viewer.resize(); viewer.draw(); if (!el.faceView.hidden) faceViewer.resize(); timeline?.resize?.();
}
addEventListener('resize', () => { if (document.body.dataset.sheet) fitSheet(); });
document.addEventListener('toggle', (e) => { if (document.body.dataset.sheet && e.target.closest?.('main')) requestAnimationFrame(() => fitSheet()); }, true);
// face: low poly … smooth (a general setting, kept between visits; also used by the examples)
{
  const sel = $('#faceDetail');
  sel.value = String(faceDetail());
  sel.onchange = () => { setFaceDetail(+sel.value); syncFaceKind?.(); viewer.draw(); refresh(); };
}
// the two face buttons in face mode
function syncFaceKind() {
  document.querySelectorAll('#faceKind [data-fd]').forEach((b) => b.classList.toggle('on', +b.dataset.fd === faceDetail()));
  // the Rocketbox heads share one button that opens a list; it shows which man is chosen
  const rbOn = faceDetail() > 100, rbBtn = $('#faceKind [data-rb]');
  rbBtn.classList.toggle('on', rbOn); rbBtn.textContent = `${t('rbh' + faceDetail())} ▾`;
  if (rbOn) $('#rbSel').value = String(faceDetail());
  $('#faceDetail').value = String(faceDetail());
}
$('#faceKind [data-rb]').onclick = (e) => { e.preventDefault(); e.stopPropagation(); openPickList($('#rbSel')); };
$('#rbSel').onchange = () => { setFaceDetail(+$('#rbSel').value); syncFaceKind(); viewer.draw(); refresh(); };
document.querySelectorAll('#faceKind [data-fd]').forEach((b) => { b.onclick = () => { setFaceDetail(+b.dataset.fd); syncFaceKind(); viewer.draw(); refresh(); }; });
syncFaceKind();
// fetch the chosen face early, so it is ready when face mode opens
loadMeshHead(meshOf());
addEventListener('gestus-head-ready', () => { viewer.draw(); refresh(); });
// hands with fingers on the rig (a general setting, kept between visits)
{
  const cb = $('#showHands');
  try { cb.checked = localStorage.getItem('gestus.hands') === '1'; } catch {}
  viewer.showHands = cb.checked;
  cb.onchange = () => { try { localStorage.setItem('gestus.hands', cb.checked ? '1' : '0'); } catch {} viewer.showHands = cb.checked; viewer.draw(); };
}
// prop to record with: the same list as in Settings, remembered between visits
{
  const sel = $('#camProp'), hand = $('#camPropHand');
  const fill = () => { const v0 = sel.value; sel.innerHTML = el.propSel.innerHTML; sel.querySelectorAll('[data-t]').forEach((o) => { o.textContent = t(o.dataset.t); }); sel.querySelectorAll('optgroup[data-t-label]').forEach((g) => { g.label = t(g.dataset.tLabel); }); sel.value = v0; };
  fill();
  try { sel.value = localStorage.getItem('gestus.camProp') || ''; hand.value = localStorage.getItem('gestus.camPropHand') || 'R'; } catch {}
  if (sel.selectedIndex < 0) sel.value = '';
  const save = () => { try { localStorage.setItem('gestus.camProp', sel.value); localStorage.setItem('gestus.camPropHand', hand.value); } catch {} };
  sel.onchange = () => { bothFor(sel, hand); save(); };
  hand.onchange = save;
  sel.addEventListener('focus', fill); // language may have changed
}
$('#mocapStart').onclick = () => { if (state.mode !== 'body' && state.mode !== 'upper' && state.mode !== 'face') setMode('body'); el.camBtn.click(); };
$('#settingsBtn').onclick = () => setSheet(document.body.dataset.sheet === 'settings' ? null : 'settings');
const moreMenu = $('#moreMenu');
function openMore(on) {
  moreMenu.hidden = !on; el.pointsBtn.classList.toggle('on', on); el.pointsBtn.setAttribute('aria-expanded', String(on));
  if (!on) return;
  // lies across the timeline and the controls, starting just above the timeline; kept inside the screen so nothing moves
  const tl = el.timelineCv.getBoundingClientRect(), st = el.stage.getBoundingClientRect();
  moreMenu.style.left = `${st.left + 8}px`;
  const h = moreMenu.offsetHeight, vh = window.innerHeight;
  moreMenu.style.top = `${Math.max(8, Math.min(tl.top - 12, vh - h - 8))}px`;
  const c = state.current;
  moreMenu.querySelector('[data-sheet="side"]').hidden = !(c && c.kind === 'body');
  moreMenu.querySelectorAll('[data-sheet]').forEach((b) => b.classList.toggle('on', document.body.dataset.sheet === b.dataset.sheet));
}
el.pointsBtn.onclick = (ev) => { ev.stopPropagation(); openMore(moreMenu.hidden); };
addEventListener('scroll', () => { if (!moreMenu.hidden) openMore(false); }, { passive: true });
addEventListener('resize', () => { if (!moreMenu.hidden) openMore(false); });
document.addEventListener('pointerdown', (ev) => { if (!moreMenu.hidden && !moreMenu.contains(ev.target) && ev.target !== el.pointsBtn) openMore(false); });
moreMenu.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  openMore(false);
  if (b.dataset.sheet) {
    const open = b.dataset.sheet === 'side' || document.body.dataset.sheet !== b.dataset.sheet; // camera 2 always opens the picker again
    setSheet(open ? b.dataset.sheet : null);
    // Import camera 2: the description shows below, and the phone's file picker opens right away
    if (open && b.dataset.sheet === 'side') el.sideIn.click();
    if (open && b.dataset.sheet === 'rig' && !state.char) $('#charIn').click(); // no figure yet: pick one right away
    return;
  }
  if (b.dataset.act === 'importRig') { $('#charIn').click(); return; }
  if (b.dataset.act === 'record') {
    const c = state.current;
    if (c?.unsaved && !untouchedExample(c) && !confirm(t('confirmLeave'))) return;
    closeTake();
    await startCamera(); camUI();
  }
});
$('#sheetClose').onclick = () => setSheet(null);

el.takeName.oninput = () => { if (state.current) { state.current.name = el.takeName.value; persist(); } };
let rebuildTimer;
const debRebuild = () => { clearTimeout(rebuildTimer); rebuildTimer = setTimeout(() => { const was = state.playing; rebuild(); if (was) play(); }, 120); };
el.smooth.oninput = () => { el.smoothVal.textContent = el.smooth.value; if (!state.current) return; state.current.smoothing = el.smooth.value / 100; debRebuild(); persist(); };
el.fpsSel.onchange = () => {
  const c = state.current; if (!c) return;
  if (c.edits) ED.rescaleEdits(c.edits, +el.fpsSel.value / c.fps);
  c.fps = +el.fpsSel.value; debRebuild(); persist();
};
el.treadmill.onchange = () => { if (!state.current) return; state.current.treadmill = el.treadmill.value; $('#beltWrap').hidden = el.treadmill.value !== 'forward'; debRebuild(); persist(); };
el.beltKmh.onchange = () => { if (!state.current) return; state.current.beltKmh = +el.beltKmh.value || null; debRebuild(); persist(); };
el.rootXZ.onchange = () => { if (!state.current) return; state.current.rootXZ = el.rootXZ.checked; debRebuild(); persist(); };
el.rootY.onchange = () => { if (!state.current) return; state.current.rootY = el.rootY.checked; debRebuild(); persist(); };
el.plant.onchange = () => { if (!state.current) return; state.current.plant = el.plant.checked; debRebuild(); persist(); };
el.swapLR.onchange = () => { if (!state.current) return; state.current.swapLR = el.swapLR.checked; debRebuild(); persist(); };
el.modeBody.onclick = () => modeClick('body');
el.modeFace.onclick = () => modeClick('face');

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
  setSheet(null);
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
  c.name = el.takeName.value.trim() || c.name;
  delete c.unsaved;
  await saveTake(storable(c));
  el.saveBar.hidden = true; showSaveBar();
  toast(t('saved'));
  renderLibrary();
};
el.discardBtn.onclick = () => closeTake();
function markLang() {
  el.langSv.classList.toggle('on', getLang() === 'sv'); el.langEn.classList.toggle('on', getLang() === 'en');
  el.langSv.setAttribute('aria-pressed', String(getLang() === 'sv')); el.langEn.setAttribute('aria-pressed', String(getLang() === 'en'));
}
el.langSv.onclick = () => chooseLang('sv');
el.langEn.onclick = () => chooseLang('en');
// the tagline under "Gestus" gets the font size that fits the room before SV/EN (at most 12 px)
function fitTagline() {
  const tl = document.querySelector('.top .tagline'), right = document.querySelector('.top-right');
  if (!tl || !right) return;
  tl.style.fontSize = '10px';
  const w = tl.getBoundingClientRect().width, left = tl.getBoundingClientRect().left;
  const room = right.getBoundingClientRect().left - 10 - left;
  if (w > 0 && room > 0) tl.style.fontSize = `${Math.min(12, (10 * room) / w)}px`;
}
fitTagline(); document.fonts?.ready.then(fitTagline); addEventListener('load', fitTagline); addEventListener('resize', fitTagline);
function chooseLang(l) {
  if (getLang() === l) return;
  setLang(l); markLang(); fillCharOpts(); showCharInfo(); syncFaceKind();
  fillBones(); if (state.current) { fillLockParts(state.current.kind); drawTimeline(); }
  el.lockBtn.textContent = t(state.pendingLock === null ? 'lockFrom' : 'lockTo');
  renderLibrary(); fillPromptChips();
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
BONE_LABELS.Prop = ['Redskap', 'Prop'];
const label = (k) => (BONE_LABELS[k] || [k, k])[getLang() === 'sv' ? 0 : 1];
// names of the joints themselves (what you tap in the picture)
const JOINT_LABELS = {
  Hips: ['Höft', 'Hips'], Spine: ['Ländrygg', 'Lower back'], Spine1: ['Mitt på överkroppen', 'Mid torso'], Neck: ['Nacke', 'Neck'], Head: ['Huvud', 'Head'], 'end:Head': ['Huvud', 'Head'],
  LeftUpLeg: ['Vänster höftled', 'Left hip joint'], RightUpLeg: ['Höger höftled', 'Right hip joint'],
  LeftLeg: ['Vänster knä', 'Left knee'], RightLeg: ['Höger knä', 'Right knee'],
  LeftFoot: ['Vänster fotled', 'Left ankle'], RightFoot: ['Höger fotled', 'Right ankle'],
  LeftToeBase: ['Vänster tår', 'Left toes'], RightToeBase: ['Höger tår', 'Right toes'], 'end:LeftToeBase': ['Vänster tår', 'Left toes'], 'end:RightToeBase': ['Höger tår', 'Right toes'],
  LeftArm: ['Vänster axelled', 'Left shoulder'], RightArm: ['Höger axelled', 'Right shoulder'],
  LeftForeArm: ['Vänster armbåge', 'Left elbow'], RightForeArm: ['Höger armbåge', 'Right elbow'],
  LeftHand: ['Vänster handled', 'Left wrist'], RightHand: ['Höger handled', 'Right wrist'], 'end:LeftHand': ['Vänster hand', 'Left hand'], 'end:RightHand': ['Höger hand', 'Right hand'],
};
// finger joints: e.g. "Höger pekfinger 2" / "Right index 2" (1 = knuckle, 3 = outermost joint)
{
  const FN = { Thumb: ['tumme', 'thumb'], Index: ['pekfinger', 'index'], Middle: ['långfinger', 'middle finger'], Ring: ['ringfinger', 'ring finger'], Pinky: ['lillfinger', 'little finger'] };
  for (const [side, sv, en] of [['Left', 'Vänster', 'Left'], ['Right', 'Höger', 'Right']]) {
    for (const [fg, [fs, fe]] of Object.entries(FN)) {
      for (let j = 1; j <= 3; j++) {
        BONE_LABELS[`${side}Hand${fg}${j}`] = [`${sv} ${fs} ${j}`, `${en} ${fe} ${j}`];
        JOINT_LABELS[`${side}Hand${fg}${j}`] = [`${sv} ${fs} – led ${j}`, `${en} ${fe} – joint ${j}`];
      }
      JOINT_LABELS[`end:${side}Hand${fg}3`] = [`${sv} ${fs} – topp`, `${en} ${fe} – tip`];
    }
  }
}
JOINT_LABELS.Prop = ['Grepp', 'Grip']; JOINT_LABELS['end:Prop'] = ['Redskapets spets', 'Prop tip'];
const jointLabel = (id) => (JOINT_LABELS[id] || BONE_LABELS[id] || [id, id])[getLang() === 'sv' ? 0 : 1];
// the rotation that belongs to a joint (shoulder joint -> upper arm turns, knee -> shin turns …)
const jointBone = (id) => { let b = id.startsWith('end:') ? id.slice(4) : id; if (b.endsWith('ToeBase')) b = b.replace('ToeBase', 'Foot'); return b; };
// the bone that squashes / stretches when this joint is dragged (the bone that ends at the joint)
const stretchBone = (id) => {
  if (!id) return null;
  if (id.startsWith('end:')) return id.slice(4);
  const sk = skelOf(state.base);
  const p = sk.bones[sk.index[id]]?.[1];
  return !p || p === sk.root ? null : p;
};
// the joint panel is only there while a joint is chosen; ✕ closes it
function selectJoint(id) {
  state.jointId = id || '';
  el.boneSel.value = id ? jointBone(id) : '';
  el.jointDock.hidden = !(state.dockAllowed && el.boneSel.value);
}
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

// ---------- Animation: "Animera med AI-prompt" (written commands) or "Hands on animation" (keys and joints) ----------
function setAnimTab(which) {
  const prompt = which === 'prompt';
  $('#tabPrompt').classList.toggle('on', prompt); $('#tabPrompt').setAttribute('aria-selected', String(prompt));
  $('#tabHands').classList.toggle('on', !prompt); $('#tabHands').setAttribute('aria-selected', String(!prompt));
  $('#promptPane').hidden = !prompt; $('#handsPane').hidden = prompt;
  try { localStorage.setItem('gestus.animTab', which); } catch {}
}
$('#tabPrompt').onclick = () => setAnimTab('prompt');
$('#tabHands').onclick = () => setAnimTab('hands');
function fillPromptChips() {
  const box = $('#promptChips'); if (!box) return; box.innerHTML = '';
  for (const ex of t('promptEx')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = ex;
    b.onclick = () => { $('#promptIn').value = ex; $('#promptIn').focus(); };
    box.appendChild(b);
  }
}
function runPrompt() {
  const out = $('#promptOut'), c = state.current, text = $('#promptIn').value.trim();
  out.classList.remove('bad');
  const say = (msg, bad) => { out.textContent = msg; out.classList.toggle('bad', !!bad); };
  if (!text) return;
  if (!c?.edits || !c._take) { say(t('promptNoTake'), true); return; }
  const cmd = parseCommand(text);
  if (!cmd.ops.length) { say(t('promptUnknown'), true); return; }
  stopPlayback();
  pushUndo();
  const ctx = () => ({ S: state.base, E: c.kind === 'face' ? null : state.edited, e: c.edits, o: curFrame(), fps: c._take.fps, kind: c.kind });
  const timing = { ...cmd, ops: cmd.ops.filter((x) => TIMING_OPS.includes(x)) };
  const pose = { ...cmd, ops: cmd.ops.filter((x) => !TIMING_OPS.includes(x)) };
  let r1 = null, r2 = null;
  try {
    if (timing.ops.length) { r1 = runCommand(timing, ctx()); refresh(); }
    if (pose.ops.length) { r2 = runCommand(pose, ctx()); refresh(); }
  } catch (err) { console.error(err); }
  const done = [...(r1?.ok ? r1.done : []), ...(r2?.ok ? r2.done : [])];
  if (!done.length) {
    c.edits = state.undo.pop(); refresh();
    const why = r2?.reason || r1?.reason || 'unknown';
    const part = t('partNames')[r2?.part || r1?.part] || '';
    say(why === 'noMove' ? t('promptNoMove').replace('{part}', part) : why === 'bodyOnly' ? t('promptBodyOnly') : t('promptUnknown'), true);
    return;
  }
  persist();
  const names = t('opNames'), part = (r2?.ok && r2.part) ? ` – ${t('partNames')[r2.part]}` : '';
  say(t('promptDone').replace('{what}', done.map((x) => names[x] || x).join(', ')).replace('{part}', part));
}
$('#promptGo').onclick = runPrompt;
$('#promptIn').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); runPrompt(); } });
$('#openGloss').onclick = () => openGuide('gGloss');
fillPromptChips();
try { setAnimTab(localStorage.getItem('gestus.animTab') === 'prompt' ? 'prompt' : 'hands'); } catch { setAnimTab('hands'); }

el.undoBtn.onclick = () => { const c = state.current; if (!c || !state.undo.length) return; c.edits = state.undo.pop(); refresh(); persist(); };
el.trimInBtn.onclick = () => edit((e) => { ED.trimStart(e, curFrame()); el.scrub.value = 0; });
el.trimOutBtn.onclick = () => edit((e) => ED.trimEnd(e, curFrame()));
// (Trim take in the ••• menu: scrub to a frame, then cut away everything before or after it; ↶ undoes)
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
  el.sliders.hidden = !bone;
  el.jointName.textContent = bone ? jointLabel(state.jointId || bone) : t('tapJoint');
  el.jointName.classList.toggle('none', !bone);
  el.posSliders.hidden = bone !== 'Hips';
  const lb = stretchBone(state.jointId);
  el.lenRow.hidden = !lb;
  if (!el.lenRow.hidden) { el.lenSl.value = Math.round(ED.lenAt(c.edits, lb, s) * 100); el.lenVal.textContent = el.lenSl.value; }
  if (bone === 'Hips') {
    const r = ED.rootAt(c.edits, s);
    el.px.value = Math.round(r[0] * 100); el.py.value = Math.round(r[1] * 100); el.pz.value = Math.round(r[2] * 100);
    el.pxVal.textContent = el.px.value; el.pyVal.textContent = el.py.value; el.pzVal.textContent = el.pz.value;
  }
  if (!bone) { [el.rx, el.ry, el.rz].forEach((sl) => { sl.value = 0; }); el.rxVal.textContent = el.ryVal.textContent = el.rzVal.textContent = '0'; return; }
  const lq = ED.layerAt(c.edits, bone, s);
  const eu = lq ? ED.quatToEulerYXZ(lq) : [0, 0, 0];
  const key = ED.poseKeyAt(c.edits, bone, s);
  [el.rx, el.ry, el.rz].forEach((sl, i) => { sl.value = Math.round(eu[i]); });
  el.rxVal.textContent = el.rx.value; el.ryVal.textContent = el.ry.value; el.rzVal.textContent = el.rz.value;
  if (key) el.falloff.value = key.falloff;
  el.falloffVal.textContent = el.falloff.value;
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
// videos recorded in the browser (webm) often report an unknown length until you seek to the end once
function fixDuration(video) {
  return new Promise((res) => {
    const go = () => {
      if (isFinite(video.duration)) return res();
      const on = () => { video.removeEventListener('timeupdate', on); video.currentTime = 0; res(); };
      video.addEventListener('timeupdate', on);
      video.currentTime = 1e101;
    };
    if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
  });
}
function setupReference(take) {
  if (refUrl) { URL.revokeObjectURL(refUrl); refUrl = null; }
  el.refVideo.removeAttribute('src'); el.refVideo.load();
  const has = !!take?.video;
  el.refBtn.hidden = !has; el.refOpts.hidden = !has;
  el.lockViewBtn.hidden = !has;
  resetViewTransform();
  setViewLock(has && !!take?.roto);
  el.markSec.hidden = !(has && (take.kind === 'body' || !take.kind));
  setMarkerMode(false);
  state.refOn = has && !!take.roto;
  viewer.frontView = !!take?.roto || !!take?.flat;
  viewer.resetView();
  if (has) {
    refUrl = URL.createObjectURL(take.video);
    el.refVideo.src = refUrl;
    fixDuration(el.refVideo);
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
el.rotoBtn.onclick = () => { if (state.mode !== 'body') setMode('body'); el.rotoIn.click(); };
el.rotoCamBtn.onclick = async () => {
  openMenu(false);
  state.rotoRec = true;
  if (state.mode !== 'body' && state.mode !== 'upper') setMode('body');
  if (!state.running) await startCamera();
  toast(t('rotoCamReady'), 3500);
};
el.rotoFig.onchange = () => { try { localStorage.setItem('gestus.rotoFig', el.rotoFig.value); } catch {} };
el.figSel.onchange = () => {
  const c = state.current; if (!c) return;
  c.flat = el.figSel.value === '2d';
  viewer.frontView = c.flat || !!c.roto; viewer.resetView();
  refresh(); persist();
};
// second camera: a side view of the same motion gives the depth
el.sideBtn.onclick = () => el.sideIn.click();
el.sideIn.onchange = async () => {
  const file = el.sideIn.files[0]; el.sideIn.value = '';
  const c = state.current; if (!file || !c || c.kind !== 'body') return;
  stopPlayback();
  const mode = state.mode; state.mode = 'body';
  let side = null;
  try { side = await importVideo(file, { analyzeOnly: true, label: t('sideAnalysing') }); } finally { state.mode = mode; }
  if (!side) { toast(t('sideFail'), 5000); return; }
  const front = c.rawFront || c.raw;
  const m = mergeSideView(front, side);
  if (!m) { toast(t('sideFail'), 6000); return; }
  if (m.tooNarrow) { toast(t('sideNarrow').replace('{a}', Math.round(m.angle)), 7000); return; }
  pushUndo();
  c.rawFront = front;
  c.raw = { ...front, world: m.world };
  c.twoCam = true;
  c.camAngle = Math.round(m.angle);
  el.sideInfo.textContent = `✓ ${t('sideOn')} · ${c.camAngle}°`; $('#sideOff').hidden = false;
  rebuild(); persist();
  toast(t('sideDone').replace('{a}', Math.round(m.angle)), 5000);
};
$('#sideOff').onclick = () => {
  const c = state.current; if (!c?.twoCam || !c.rawFront) return;
  pushUndo();
  c.raw = c.rawFront; delete c.rawFront; c.twoCam = false; delete c.camAngle;
  el.sideInfo.textContent = ''; $('#sideOff').hidden = true;
  rebuild(); persist(); toast(t('sideRemoved'), 4000);
};
// figure style: detailed body or simple stick figure (a viewing choice, remembered on this device)
function setStyle(st) {
  if (st !== 'char') st = 'stick'; // the detailed figure is gone: only the stick-figure rig (or your own character)
  const wanted = st;
  if (st === 'char' && !state.char) st = 'stick'; // the character is not loaded yet: remember the choice anyway
  state.charStyle = st === 'char';
  viewer.style = 'stick';
  el.styleSel.value = st;
  try { localStorage.setItem('gestus.style2', wanted); } catch {}
  viewer.draw();
}
// ---------- the user's own character (GLB) ----------
const charCv = $('#charCv');
let charView = null;
function charRig() {
  // the rig depends on the take's skeleton (sizes), so it is prepared again when the take changes
  const ch = state.char, S = state.base;
  if (!ch || !S || !S.world || S.handsOnly) return null;
  if (ch.rigFor !== S) { ch.rig = prepareRig(ch.model, S, ch.opts); ch.rigFor = S; }
  return ch.rig;
}
viewer.char = {
  active: () => {
    const c = state.current;
    return !!(state.char && state.charStyle && charView && c && (c.kind === 'body' || c.kind === 'upper') && !c.flat && state.solved && !state.solved.flat);
  },
  hide: () => { charCv.hidden = true; },
  render: (f, cam, W, H) => {
    const R = charRig(); if (!R) return [];
    charCv.hidden = false;
    const E = state.solved;
    const pose = poseCharacter(R, E.world[f], E.roots[f]);
    const world = worldMatrices(R.model, pose.rot, pose.trans);
    charView.resize(W, H);
    charView.render(world, cam);
    return charJoints(R, world);
  },
};
function showCharInfo() {
  const ch = state.char;
  $('#charDelBtn').hidden = !ch;
  $('#charInfo').textContent = ch ? `${t('charLoaded')}: ${ch.name}${ch.found ? ` · ${ch.found}/${ch.total} ${t('charFound')}` : ''}` : t('charNone');
  el.expGlb.hidden = !(ch && state.current && (state.current.kind === 'body' || state.current.kind === 'upper'));
}
async function useCharacter(buf, name, save, opts = null) {
  try {
    if (!charView) charView = new CharView(charCv);
  } catch { toast(t('noWebgl'), 5000); return false; }
  let model;
  try { model = await loadCharacter(buf); } catch (e) { console.error(e); toast(t('charFail'), 5000); return false; }
  if (!model.skins.length) { toast(t('charNoRig'), 5000); return false; }
  charView.setModel(model);
  state.char = { model, name, rig: null, rigFor: null, opts: opts || { map: {}, facing: 'auto', rootScale: 1 }, glb: new Blob([buf], { type: 'model/gltf-binary' }) };
  countJoints();
  if (save) await storeChar();
  showCharInfo(); fillCharOpts();
  return true;
}
// how many of the main joints are recognised (with the user's own bone mapping)
function countJoints() {
  const ch = state.char; if (!ch) return;
  try { const R = prepareRig(ch.model, state.base?.world && !state.base.handsOnly ? state.base : fakeBase(), ch.opts); ch.found = R.found; ch.total = R.total; ch.autoMap = R.auto; ch.flipAuto = R.autoFlip; } catch (e) { console.error(e); }
}
const storeChar = () => { const ch = state.char; return ch ? saveChar({ name: ch.name, glb: ch.glb, opts: ch.opts }) : null; };
function charChanged() {
  const ch = state.char; if (!ch) return;
  ch.rigFor = null; countJoints(); showCharInfo(); storeChar(); viewer.draw();
}
// settings for the character: which way it faces, root motion, bone mapping (retargeting)
function fillCharOpts() {
  const ch = state.char;
  $('#charOpts').hidden = !ch;
  if (!ch) return;
  $('#charFacing').value = ch.opts.facing || 'auto';
  $('#rootScale').value = Math.round((ch.opts.rootScale ?? 1) * 100); $('#rootScaleVal').textContent = $('#rootScale').value;
  const joints = [...new Set(ch.model.skins.flatMap((sk) => sk.joints))];
  const box = $('#boneMap'); box.innerHTML = '';
  for (const b of RIG_BONES) {
    const lab = document.createElement('span'); lab.textContent = jointLabel(b);
    const sel = document.createElement('select');
    const none = document.createElement('option'); none.value = '-1'; none.textContent = t('mapNone'); sel.appendChild(none);
    for (const j of joints) { const o = document.createElement('option'); o.value = String(j); o.textContent = ch.model.nodes[j].name; sel.appendChild(o); }
    const cur = ch.opts.map?.[b] !== undefined ? ch.opts.map[b] : ch.autoMap?.[b];
    sel.value = cur === undefined || cur === null ? '-1' : String(cur);
    lab.classList.toggle('miss', sel.value === '-1');
    sel.onchange = () => { ch.opts.map = { ...(ch.opts.map || {}), [b]: +sel.value }; lab.classList.toggle('miss', sel.value === '-1'); charChanged(); };
    box.append(lab, sel);
  }
}
$('#charFacing').onchange = () => { if (!state.char) return; state.char.opts.facing = $('#charFacing').value; charChanged(); };
$('#rootScale').oninput = () => { if (!state.char) return; $('#rootScaleVal').textContent = $('#rootScale').value; state.char.opts.rootScale = +$('#rootScale').value / 100; state.char.rigFor = null; viewer.draw(); };
$('#rootScale').onchange = () => storeChar();
$('#mapReset').onclick = () => { if (!state.char) return; state.char.opts.map = {}; charChanged(); fillCharOpts(); };
// a standing skeleton, just to count the recognised joints before any take is open
function fakeBase() { return { offsets: {}, ends: {}, measures: { thigh: 0.42, shin: 0.42, ankle: 0.07 }, roots: [[0, 0.9, 0]], world: [[]] }; }
$('#charLoadBtn').onclick = () => $('#charIn').click();
$('#rigBtn').onclick = () => $('#charIn').click();
$('#charIn').onchange = async () => {
  const f = $('#charIn').files[0]; $('#charIn').value = ''; if (!f) return;
  const ok = await useCharacter(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, ''), true);
  if (ok) { setStyle('char'); toast(`${t('charLoaded')}: ${state.char.name} · ${state.char.found}/${state.char.total} ${t('charFound')}`, 4500); viewer.draw(); }
};
$('#charDelBtn').onclick = async () => {
  await deleteChar(); state.char = null; charView?.setModel(null); charCv.hidden = true;
  if (state.charStyle) setStyle('stick');
  showCharInfo(); fillCharOpts(); viewer.draw();
};
$('#charSkel').onchange = () => { viewer.charSkeleton = $('#charSkel').checked; try { localStorage.setItem('gestus.charSkel', viewer.charSkeleton ? '1' : '0'); } catch {} viewer.draw(); };
el.expGlb.onclick = () => {
  const c = state.current, R = charRig(); if (!c || !R) return;
  const E = state.solved, frames = [];
  for (let f = 0; f < E.world.length; f++) frames.push(poseCharacter(R, E.world[f], E.roots[f]));
  // every frame must animate the same nodes
  const keys = Object.keys(frames[0].rot);
  for (const fr of frames) for (const k of keys) if (!fr.rot[k]) fr.rot[k] = R.model.nodes[k].r;
  const glb = exportAnimatedGLB(R.model, frames, c._take.fps, c.name);
  const blob = new Blob([glb], { type: 'model/gltf-binary' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${safeName(c.name)}.glb`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
el.styleSel.onchange = () => {
  // own rig without a character loaded yet: pick the file, it is shown as soon as it is loaded
  if (el.styleSel.value === 'char' && !state.char) { el.styleSel.value = 'stick'; $('#charIn').click(); return; }
  setStyle(el.styleSel.value);
};
// props held in one hand
const propChanged = () => {
  const c = state.current; if (!c) return;
  pushUndo();
  c.prop = el.propSel.value ? { kind: el.propSel.value, hand: el.propHand.value } : null;
  // keys on the prop belong to the old prop – drop them when the prop goes
  if (!c.prop && c.edits) c.edits.poseKeys = c.edits.poseKeys.filter((k) => k.bone !== 'Prop');

  if (state.jointId && state.jointId.includes('Prop')) selectJoint('');
  rebuild(); persist();
};
// a golf club is held with both hands
const bothFor = (sel, hand) => { if (ED.PROP_HOLD[sel.value]?.both) hand.value = 'B'; };
el.propSel.onchange = () => { bothFor(el.propSel, el.propHand); propChanged(); };
// tapping Prop opens our own list (half-transparent, over the picture) instead of the phone's full-screen picker
function openPickList(sel) {
  const box = $('#pickList');
  // tapping the same button again closes the list
  if (box._sel === sel && (!box.hidden || Date.now() - (box._closedAt || 0) < 500)) { box.hidden = true; box._closedAt = 0; return; }
  box._sel = sel; box.innerHTML = '';
  const add = (o) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = o.textContent; b.className = o.value === sel.value ? 'on' : '';
    b.onclick = () => { box.hidden = true; box._sel = null; if (sel.value !== o.value) { sel.value = o.value; sel.dispatchEvent(new Event('change')); } };
    box.appendChild(b);
  };
  for (const n of sel.children) {
    if (n.tagName === 'OPTGROUP') { const h = document.createElement('div'); h.className = 'pl-group'; h.textContent = n.label; box.appendChild(h); [...n.children].forEach(add); }
    else add(n);
  }
  box.hidden = false;
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!box.contains(e.target)) { if (!box.hidden) box._closedAt = Date.now(); box.hidden = true; document.removeEventListener('pointerdown', off, true); } }, true));
}
for (const sel of [el.propSel, $('#camProp')]) {
  // the select itself takes no taps (so the phone's picker never opens); its label opens our list
  sel.style.pointerEvents = 'none'; sel.tabIndex = -1;
  sel.closest('label').addEventListener('click', (e) => { e.preventDefault(); openPickList(sel); });
}
el.propHand.onchange = propChanged;
async function rotoStill(file) {
  if (state.mode !== 'body' && state.mode !== 'upper') setMode('body');
  const v = document.createElement('video');
  v.muted = true; v.preload = 'metadata'; v.src = URL.createObjectURL(file);
  const dur = await new Promise((res) => { v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(0); });
  URL.revokeObjectURL(v.src);
  if (!dur || !isFinite(dur)) { toast(t('tooShort')); return; }
  await createTake(makeRotoRaw(dur), file.name.replace(/\.[^.]+$/, ''), { video: file, roto: true, flat: el.rotoFig.value === '2d' });
}
el.rotoIn.onchange = () => {
  const file = el.rotoIn.files[0]; el.rotoIn.value = '';
  if (file) importVideo(file, { roto: true });
};

// ---------- markers: place points on the video and track them ----------
const markerFrame = () => {
  const c = state.current; if (!c?.markers) return 0;
  const t0 = (c.raw?.times?.[0] || 0) / 1000;
  const tt = t0 + ED.mapTime(c.edits, +el.scrub.value) / c._take.fps;
  return Math.max(0, Math.min(c.markers.count - 1, Math.round(tt * c.markers.fps)));
};
// video rectangle inside the canvas (object-fit: contain)
function videoRect() {
  const cw = el.markerCv.width, ch = el.markerCv.height, vw = el.refVideo.videoWidth || 9, vh = el.refVideo.videoHeight || 16;
  const sc = Math.min(cw / vw, ch / vh), w = vw * sc, h = vh * sc;
  return { x: (cw - w) / 2, y: (ch - h) / 2, w, h };
}
function ensureMarkers() {
  const c = state.current; if (!c) return;
  if (!c.markers) c.markers = TR.newMarkers(el.refVideo.duration || c.raw.times[c.raw.times.length - 1] / 1000);
  // markers in typed arrays may come back from storage as plain objects – keep them typed
  if (!(c.markers.pts instanceof Float32Array)) c.markers.pts = Float32Array.from(c.markers.pts);
  const f = markerFrame();
  if (!Number.isFinite(TR.getPt(c.markers, f, 0)[0])) {
    // start from where the rig is drawn now
    const J = Object.fromEntries((viewer._joints || []).map((j) => [j.id, j.p]));
    const map = { lShoulder: 'LeftArm', rShoulder: 'RightArm', lElbow: 'LeftForeArm', rElbow: 'RightForeArm', lHand: 'LeftHand', rHand: 'RightHand', lHip: 'LeftUpLeg', rHip: 'RightUpLeg', lKnee: 'LeftLeg', rKnee: 'RightLeg', lFoot: 'LeftFoot', rFoot: 'RightFoot' };
    const r = videoRect();
    const toV = (p) => [Math.min(1, Math.max(0, (p[0] - r.x) / r.w)), Math.min(1, Math.max(0, (p[1] - r.y) / r.h))];
    TR.MARKERS.forEach((m, i) => {
      let p;
      if (m === 'head') p = J.Head && J['end:Head'] ? [(J.Head[0] + J['end:Head'][0]) / 2, (J.Head[1] + J['end:Head'][1]) / 2] : null;
      else p = J[map[m]];
      const [x, y] = p ? toV(p) : [0.5, 0.2 + i * 0.05];
      TR.setPt(c.markers, f, i, x, y);
    });
  }
}
function setMarkerMode(on) {
  state.markMode = on;
  el.markerCv.hidden = !on;
  el.markModeBtn.textContent = t(on ? 'markHide' : 'markShow');
  if (on) {
    state.refOn = true; showReference();
    el.refVideo.style.opacity = 1;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.markerCv.width = Math.round(el.markerCv.offsetWidth * dpr); el.markerCv.height = Math.round(el.markerCv.offsetHeight * dpr);
    ensureMarkers(); drawMarkers();
  } else if (state.current) {
    el.refVideo.style.opacity = (state.current.refOpacity ?? 60) / 100;
  }
  updateMarkInfo();
}
function updateMarkInfo() {
  const c = state.current;
  const keys = c?.markers ? Object.keys(c.markers.keys).length : 0;
  el.markInfo.textContent = c?.markers ? `${t('markers')}: ${TR.MARKERS.length} · ${keys} ✎` : '';
  el.markTrackBtn.disabled = el.markApplyBtn.disabled = !c?.markers;
}
function drawMarkers() {
  const c = state.current, cv = el.markerCv, ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (!c?.markers) return;
  const f = markerFrame(), r = videoRect(), dpr = cv.width / (cv.offsetWidth || 1);
  const P = (m) => { const [x, y] = TR.getPt(c.markers, f, TR.MI[m]); return [r.x + x * r.w, r.y + y * r.h]; };
  ctx.lineWidth = 2 * dpr; ctx.strokeStyle = 'rgba(239,232,220,0.7)';
  ctx.beginPath();
  for (const [a, b] of TR.MARKER_LINKS) { const A = P(a), B = P(b); if (!Number.isFinite(A[0] + B[0])) continue; ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); }
  ctx.stroke();
  const names = t('markNames');
  ctx.font = `${11 * dpr}px system-ui, sans-serif`; ctx.textBaseline = 'middle';
  TR.MARKERS.forEach((m, i) => {
    const p = P(m); if (!Number.isFinite(p[0])) return;
    const col = m.startsWith('l') ? '#f2b84b' : m.startsWith('r') ? '#5fc3d6' : '#efe8dc';
    const isKey = !!c.markers.keys[`${f}:${i}`];
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(p[0], p[1], (isKey ? 8 : 6) * dpr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1712'; ctx.lineWidth = 2 * dpr; ctx.stroke();
    if (state.markDrag?.m === i || isKey) { ctx.fillStyle = '#fff'; ctx.fillText(names[m] || m, p[0] + 11 * dpr, p[1]); }
  });
}
(() => {
  const cv = el.markerCv;
  const pos = (e) => { const r = cv.getBoundingClientRect(), d = cv.width / r.width; return [(e.clientX - r.left) * d, (e.clientY - r.top) * d]; };
  cv.addEventListener('pointerdown', (e) => {
    const c = state.current; if (!c?.markers) return;
    cv.setPointerCapture(e.pointerId);
    const [x, y] = pos(e), f = markerFrame(), r = videoRect();
    let best = -1, bd = 30 * (cv.width / cv.offsetWidth);
    TR.MARKERS.forEach((m, i) => { const [mx, my] = TR.getPt(c.markers, f, i); const d = Math.hypot(r.x + mx * r.w - x, r.y + my * r.h - y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { stopPlayback(); state.markDrag = { m: best }; }
  });
  cv.addEventListener('pointermove', (e) => {
    const c = state.current; if (!state.markDrag || !c?.markers) return;
    const [x, y] = pos(e), r = videoRect(), f = markerFrame();
    TR.setKey(c.markers, f, state.markDrag.m, Math.min(1, Math.max(0, (x - r.x) / r.w)), Math.min(1, Math.max(0, (y - r.y) / r.h)));
    drawMarkers();
  });
  const up = () => { if (state.markDrag) { state.markDrag = null; drawMarkers(); updateMarkInfo(); persist(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
})();
el.markModeBtn.onclick = () => setMarkerMode(!state.markMode);
el.markResetBtn.onclick = () => { const c = state.current; if (!c) return; c.markers = null; if (state.markMode) { ensureMarkers(); drawMarkers(); } updateMarkInfo(); persist(); };
el.markTrackBtn.onclick = async () => {
  const c = state.current; if (!c?.video) return;
  if (!c.markers) { setMarkerMode(true); }
  const from = markerFrame();
  // every marker needs a starting position on this frame
  for (let m = 0; m < TR.MARKERS.length; m++) if (!Number.isFinite(TR.getPt(c.markers, from, m)[0])) { ensureMarkers(); break; }
  for (let m = 0; m < TR.MARKERS.length; m++) { const [x, y] = TR.getPt(c.markers, from, m); TR.setKey(c.markers, from, m, x, y); }
  stopPlayback();
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(c.video);
  await new Promise((res) => { v.onloadeddata = res; v.onerror = res; });
  await fixDuration(v);
  state.cancelImport = false; el.progress.hidden = false;
  // forwards to the end, then backwards to the start
  const total = Math.max(1, c.markers.count - 1);
  let done = 0;
  const prog = () => {
    done++;
    const pct = Math.round((done / total) * 100);
    el.progressBar.style.width = pct + '%'; el.progressLabel.textContent = `${t('markTracking')} ${pct}%`;
    return !state.cancelImport;
  };
  const ok = await TR.trackForward(v, c.markers, from, prog);
  if (ok && from > 0) await TR.trackBackward(v, c.markers, from, prog);
  URL.revokeObjectURL(v.src);
  el.progress.hidden = true;
  if (!state.cancelImport) toast(t('markDone'));
  drawMarkers(); updateMarkInfo(); persist();
};
el.markApplyBtn.onclick = () => {
  const c = state.current; if (!c?.markers) return;
  // markers that were never placed on a frame are copied from the nearest placed frame
  const mk = c.markers, M = TR.MARKERS.length;
  for (let m = 0; m < M; m++) {
    let last = null;
    for (let f = 0; f < mk.count; f++) { const p = TR.getPt(mk, f, m); if (Number.isFinite(p[0])) last = p; else if (last) TR.setPt(mk, f, m, last[0], last[1]); }
    last = null;
    for (let f = mk.count - 1; f >= 0; f--) { const p = TR.getPt(mk, f, m); if (Number.isFinite(p[0])) last = p; else if (last) TR.setPt(mk, f, m, last[0], last[1]); }
  }
  pushUndo();
  c.raw = TR.markersToRaw(mk, (el.refVideo.videoWidth || 9) / (el.refVideo.videoHeight || 16));
  c.kind = 'body';
  c.edits = null;
  setMarkerMode(false);
  rebuild(); alignToVideo(c);
  toast(t('markApplied'), 4000);
  persist();
};

// ---------- zooming the whole picture (video + rig together) ----------
state.vt = { s: 1, x: 0, y: 0 };
function applyViewTransform() { el.viewWrap.style.transform = `translate(${state.vt.x}px, ${state.vt.y}px) scale(${state.vt.s})`; }
function resetViewTransform() { state.vt = { s: 1, x: 0, y: 0 }; applyViewTransform(); }
viewer.onViewTransform = ({ k = 1, cx, cy, dx = 0, dy = 0 }) => {
  const vt = state.vt, r = el.stage.getBoundingClientRect();
  if (k !== 1 && cx !== undefined) {
    const ns = Math.max(1, Math.min(8, vt.s * k)), kk = ns / vt.s;
    const px = cx - r.left, py = cy - r.top;
    vt.x = px - (px - vt.x) * kk; vt.y = py - (py - vt.y) * kk; vt.s = ns;
  }
  vt.x += dx; vt.y += dy;
  // keep the picture covering the frame
  vt.x = Math.min(0, Math.max(r.width * (1 - vt.s), vt.x)); vt.y = Math.min(0, Math.max(r.height * (1 - vt.s), vt.y));
  applyViewTransform();
};
function setViewLock(on) {
  state.lockView = on; viewer.lockToVideo = on;
  el.lockViewBtn.classList.toggle('on', on);
}
el.lockViewBtn.onclick = () => { setViewLock(!state.lockView); toast(t(state.lockView ? 'viewLocked' : 'viewUnlocked')); };
el.resetViewBtn.addEventListener('click', () => { resetViewTransform(); const c = state.current; if (c?.roto && c.raw?.hip) alignToVideo(c); });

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
viewer.onPick = (i) => { selectJoint(skelOf(state.base).bones[i][0]); refresh(); };
// grab a joint and move it (IK): the limb bends, the joint goes where you drag
viewer.onPickJoint = (id) => {
  if (state.group && !state.group.done) { toggleGroupJoint(id); return; }
  if (state.group && state.group.ids.includes(id)) { showGroup(); return; }
  if (state.group) clearGroup();
  selectJoint(id); refresh();
};
// ---------- joint groups: double-tap a joint, tap more joints; the group turns from its innermost joint ----------
const depthOf = (id) => {
  const sk = skelOf(state.base); let n = id.startsWith('end:') ? 1 : 0, b = id.replace(/^end:/, '');
  while (b && sk.index[b] !== undefined) { n++; b = sk.bones[sk.index[b]][1]; }
  return n;
};
const innermostOf = (ids) => ids.slice().sort((a, b) => depthOf(a) - depthOf(b))[0];
function showGroup() {
  const g = state.group, row = $('#groupRow');
  viewer.groupIds = g ? new Set(g.ids) : null;
  row.hidden = !g;
  if (g) {
    const inner = innermostOf(g.ids);
    selectJoint(inner);
    $('#groupInfo').textContent = (g.name ? g.name + ' · ' : '') + t('groupOf').replace('{n}', g.ids.length).replace('{j}', jointLabel(inner));
  }
  fillGroupChips();
  refresh();
}
function toggleGroupJoint(id) {
  const g = state.group; const i = g.ids.indexOf(id);
  g.last = { id, ids: g.ids.slice(), t: performance.now() };
  if (i >= 0) { if (g.ids.length > 1) g.ids.splice(i, 1); } else g.ids.push(id);
  g.name = '';
  showGroup();
}
function clearGroup() { state.group = null; viewer.groupIds = null; $('#groupRow').hidden = true; fillGroupChips(); }
viewer.onDoubleJoint = (id) => {
  if (state.group && !state.group.done) {
    // second double-tap: the group is ready (the first tap of it toggled the joint; take that back)
    const g = state.group;
    if (g.last && g.last.id === id && performance.now() - g.last.t < 600) g.ids = g.last.ids;
    g.done = true; showGroup(); return;
  }
  state.group = { ids: [id], name: '', done: false };
  toast(t('groupStart'));
  showGroup();
};
const savedGroups = () => { try { return JSON.parse(localStorage.getItem('gestus.groups') || '[]'); } catch { return []; } };
const storeGroups = (list) => { try { localStorage.setItem('gestus.groups', JSON.stringify(list)); } catch {} };
$('#groupSave').onclick = () => {
  const g = state.group; if (!g) return;
  const name = (prompt(t('groupName'), g.name || '') || '').trim(); if (!name) return;
  const list = savedGroups().filter((x) => x.name !== name); list.push({ name, ids: g.ids.slice() }); storeGroups(list);
  g.name = name; g.done = true; toast(t('groupSaved')); showGroup();
};
function fillGroupChips() {
  const box = $('#groupChips'); if (!box) return;
  box.innerHTML = '';
  const list = savedGroups();
  if (!list.length) { const p = document.createElement('span'); p.className = 'muted small'; p.textContent = t('groupNone'); box.appendChild(p); return; }
  for (const gr of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'group-chip' + (state.group?.name === gr.name ? ' on' : '');
    b.append(gr.name);
    const x = document.createElement('i'); x.textContent = '✕'; x.setAttribute('aria-label', 'delete');
    x.onclick = (ev) => { ev.stopPropagation(); storeGroups(savedGroups().filter((y) => y.name !== gr.name)); if (state.group?.name === gr.name) clearGroup(); fillGroupChips(); };
    b.appendChild(x);
    b.onclick = () => { state.group = { ids: gr.ids.slice(), name: gr.name, done: true }; showGroup(); };
    box.appendChild(b);
  }
}
fillGroupChips();
viewer.onJointDragStart = (id) => { stopPlayback(); pushUndo(); if (!(state.group && state.group.ids.includes(id))) { if (state.group) clearGroup(); selectJoint(id); } };
viewer.onDragJoint = (id, cur, target) => {
  const c = state.current, E = state.edited; if (!c?.edits || !E?.world) return;
  const o = curFrame();
  if (viewer.char.active() && state.char?.rig) {
    // the picture shows the user's character: move the joint by the same amount on the inner skeleton
    const R = state.char.rig, d = q.rotate(q.inv(R.Y), [target[0] - cur[0], target[1] - cur[1], target[2] - cur[2]]);
    const ce = ED.jointWorld(E, o, id);
    target = [ce[0] + d[0] / R.k, ce[1] + d[1] / R.k, ce[2] + d[2] / R.k];
    cur = ce;
  }
  if (c.flat) {
    // the picture shows the flat figure; move the joint by the same amount on the real skeleton
    const ce = ED.jointWorld(E, o, id);
    target = [ce[0] + target[0] - cur[0], ce[1] + target[1] - cur[1], ce[2]];
    cur = ce;
  }
  if (state.group && state.group.ids.includes(id)) {
    // a joint group turns as one, from its innermost joint
    const inner = innermostOf(state.group.ids), bone = jointBone(inner);
    if (id !== inner) ED.rotateBoneToward(state.base, E, c.edits, o, curSource(), bone, cur, target, +el.falloff.value);
    else ED.dragJoint(state.base, E, c.edits, o, curSource(), id, cur, target, +el.falloff.value);
  } else if (state.stretch) ED.stretchJoint(state.base, E, c.edits, o, curSource(), id, cur, target, +el.falloff.value, state.stretch);
  else ED.dragJoint(state.base, E, c.edits, o, curSource(), id, cur, target, +el.falloff.value);
  refresh();
};
// fixed length / squash & stretch
// Squash / Stretch: with one of them on, dragging a joint changes the bone's length (squash only shorter,
// stretch only longer), smoothly; the Length % slider does the same by hand
function setStretch(mode) {
  state.stretch = mode === 'squash' || mode === 'stretch' ? mode : '';
  for (const b of [el.squashBtn, $('#squashBtn2')]) b.classList.toggle('on', state.stretch === 'squash');
  for (const b of [el.stretchBtn, $('#stretchBtn2')]) b.classList.toggle('on', state.stretch === 'stretch');
  syncJointSliders();
}
el.lenSl.min = 20; el.lenSl.max = 300;
el.squashBtn.onclick = $('#squashBtn2').onclick = () => { setStretch(state.stretch === 'squash' ? '' : 'squash'); toast(t(state.stretch ? 'squashOn' : 'stretchOff')); };
el.stretchBtn.onclick = $('#stretchBtn2').onclick = () => { setStretch(state.stretch === 'stretch' ? '' : 'stretch'); toast(t(state.stretch ? 'stretchOn2' : 'stretchOff')); };
setStretch('');
el.lenSl.addEventListener('input', () => {
  const c = state.current, lb = stretchBone(state.jointId); if (!c?.edits || !lb) return;
  if (!sliderUndo) { pushUndo(); sliderUndo = true; }
  stopPlayback();
  ED.setLenKey(c.edits, lb, curSource(), +el.lenSl.value / 100, +el.falloff.value);
  el.lenVal.textContent = el.lenSl.value;
  refresh();
});
el.lenSl.addEventListener('change', () => { sliderUndo = false; persist(); });
viewer.onDragEnd = () => persist();
el.delPoseKeyBtn.onclick = () => { clearGroup(); selectJoint(''); refresh(); };
const jumpPoseKey = (dir) => {
  const c = state.current; if (!c?.edits) return;
  const e = c.edits, here = curFrame();
  const os = e.poseKeys.filter((p) => p.bone === el.boneSel.value).map((p) => ED.outOf(e, p.s)).sort((a, b) => a - b);
  const o = dir > 0 ? os.find((x) => x > here) : [...os].reverse().find((x) => x < here);
  if (o === undefined) return;
  stopPlayback(); el.scrub.value = o; drawFrame(o); updateTime(o); syncJointSliders();
};
el.prevPoseKey.onclick = () => jumpPoseKey(-1);
// ---------- half circle of choices around a key in the timeline ----------
const keyMenu = $('#keyMenu');
let menuHit = null, poseClip = null;
function closeKeyMenu() { if (keyMenu.hidden) return; keyMenu.classList.remove('open'); keyMenu.hidden = true; menuHit = null; }
function openKeyMenu(hit, x, y) {
  const c = state.current; if (!c?.edits) return;
  stopPlayback();
  menuHit = hit;
  // go to the key so you see the pose you act on
  el.scrub.value = hit.o; drawFrame(hit.o); updateTime(hit.o); syncJointSliders();
  const cv = el.timelineCv, W = cv.offsetWidth;
  const cx = cv.offsetLeft + Math.min(W - 70, Math.max(70, x)), cy = cv.offsetTop + y;
  keyMenu.style.left = cx + 'px'; keyMenu.style.top = cy + 'px';
  const btns = [...keyMenu.querySelectorAll('button')];
  const R = 66;
  btns.forEach((b, i) => {
    const a = Math.PI - (i / (btns.length - 1)) * Math.PI;
    b.style.left = `${Math.cos(a) * R}px`; b.style.top = `${-Math.sin(a) * R - 6}px`;
    b.title = b.getAttribute('aria-label') || '';
  });
  const e = c.edits, rigged = c.kind === 'body' || c.kind === 'upper';
  keyMenu.querySelector('[data-act="delete"]').disabled = hit.type === 'time' && hit.i >= e.keys.length - 1;
  keyMenu.querySelector('[data-act="copy"]').disabled = !rigged;
  keyMenu.querySelector('[data-act="paste"]').disabled = !rigged || !poseClip;
  const time = fmtTime(hit.o / c._take.fps);
  keyMenu.querySelector('.km-label').textContent = hit.type === 'time' ? `${t('key')} ${hit.i} · ${time}` : `${el.boneSel.value ? (state.jointId && jointBone(state.jointId) === el.boneSel.value ? jointLabel(state.jointId) : label(el.boneSel.value)) : t('key')} · ${time}`;
  keyMenu.querySelector('.km-label').style.top = '0px';
  keyMenu.hidden = false;
  requestAnimationFrame(() => keyMenu.classList.add('open'));
}
keyMenu.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b || b.disabled || !menuHit) return;
  const c = state.current, hit = menuHit, act = b.dataset.act;
  const bone = el.boneSel.value || null;
  if (act === 'copy') {
    poseClip = ED.copyPose(state.edited, hit.o);
    toast(t('copied')); closeKeyMenu(); return;
  }
  if (act === 'paste') {
    edit((e) => ED.pastePose(state.base, state.edited, e, hit.o, ED.mapTime(e, hit.o), poseClip, +el.falloff.value));
    toast(t('pasted')); closeKeyMenu(); return;
  }
  if (hit.type === 'time') {
    if (act === 'delete') edit((e) => { ED.deleteKey(e, hit.i); timeline.selected = -1; });
    else edit((e) => { ED.moveKey(e, hit.i, e.keys[hit.i].o + (act === 'left' ? -1 : 1)); });
  } else {
    if (act === 'delete') edit((e) => { ED.deletePoseKeysAt(e, hit.s, bone); timeline.selectedPose = null; });
    else {
      const o2 = Math.max(0, Math.min(ED.outCount(c.edits) - 1, hit.o + (act === 'left' ? -1 : 1)));
      edit((e) => { const s2 = ED.mapTime(e, o2); ED.movePoseKeys(e, hit.s, s2, bone); timeline.selectedPose = s2; });
      el.scrub.value = o2; drawFrame(o2); updateTime(o2);
    }
  }
  closeKeyMenu();
});
document.addEventListener('pointerdown', (ev) => { if (!keyMenu.hidden && !keyMenu.contains(ev.target) && ev.target !== el.timelineCv) closeKeyMenu(); });
// step one frame
const stepFrame = (d) => {
  const c = state.current; if (!c?._out) return;
  stopPlayback(); closeKeyMenu();
  const f = Math.max(0, Math.min(c._out.frameCount - 1, curFrame() + d));
  el.scrub.value = f; drawFrame(f); updateTime(f); syncJointSliders();
};
$('#frameBack').onclick = () => stepFrame(-1);
$('#frameFwd').onclick = () => stepFrame(1);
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
try { setStyle(localStorage.getItem('gestus.style2') || 'stick'); } catch { setStyle('stick'); }
try { viewer.charSkeleton = localStorage.getItem('gestus.charSkel') !== '0'; $('#charSkel').checked = viewer.charSkeleton; } catch { viewer.charSkeleton = true; }
// bring back the character from last time
(async () => {
  try {
    const ch = await getChar();
    if (ch?.glb) {
      const want = localStorage.getItem('gestus.style2');
      if (await useCharacter(await ch.glb.arrayBuffer(), ch.name, false, ch.opts || null)) { setStyle(want === 'char' ? 'char' : want || 'stick'); viewer.draw(); }
    } else showCharInfo();
  } catch (e) { console.error(e); showCharInfo(); }
})();


// ---------- start ----------
try {
  el.quality.value = localStorage.getItem('gestus.quality') || 'full';
  el.countSel.value = localStorage.getItem('gestus.countdown') || '3';
  const saved = localStorage.getItem('gestus.mode');
  state.mode = ['body', 'face'].includes(saved) ? saved : 'body';
} catch {}
setMode(state.mode);
apply();
markLang();
try {
  state.facing = localStorage.getItem('gestus.facing') || 'user';
  el.camFps.value = localStorage.getItem('gestus.camFps') || '30';
} catch {}
el.facingSel.value = state.facing;
el.rotoFig.value = '3d';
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
if ('serviceWorker' in navigator) {
  // the studio site (fablerfakta.github.io) once covered every page with its own app – let Gestus be its own app
  navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => { if (new URL(r.scope).pathname === '/') r.unregister(); })).catch(() => {});
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
if (location.search.includes('debug')) window.__gestus = { viewer, state, drawFrame };
