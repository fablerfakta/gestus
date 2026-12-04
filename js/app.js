// Gestus – app controller
import { t, apply, setLang, getLang } from './i18n.js';
import { processRaw, frameExtras } from './process.js';
import { solveTake, toBVH, toGestusJSON } from './solver.js';
import { Viewer, drawOverlay } from './viewer.js';
import { makeSampleRaw } from './sample.js';
import { saveTake, getTake, deleteTake, listTakes } from './store.js';

const MP_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODELS = {
  lite: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  full: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
  heavy: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task',
};

const $ = (s) => document.querySelector(s);
const el = {
  stage: $('#stage'), intro: $('#intro'), cam: $('#cam'), video: $('#video'), overlay: $('#overlay'),
  view: $('#view3d'), count: $('#countdown'), recBadge: $('#recBadge'), status: $('#status'),
  camBtn: $('#camBtn'), flipBtn: $('#flipBtn'), recBtn: $('#recBtn'), importBtn: $('#importBtn'), fileIn: $('#fileIn'),
  sampleBtn: $('#sampleBtn'), quality: $('#quality'), countSel: $('#countSel'),
  progress: $('#progress'), progressBar: $('#progressBar'), progressLabel: $('#progressLabel'), cancelBtn: $('#cancelBtn'),
  transport: $('#transport'), playBtn: $('#playBtn'), scrub: $('#scrub'), timeLabel: $('#timeLabel'), resetViewBtn: $('#resetViewBtn'), pointsBtn: $('#pointsBtn'),
  takePanel: $('#takePanel'), takeName: $('#takeName'), smooth: $('#smooth'), smoothVal: $('#smoothVal'), fpsSel: $('#fpsSel'),
  rootXZ: $('#rootXZ'), rootY: $('#rootY'), expUnity: $('#expUnity'), expBvh: $('#expBvh'), delBtn: $('#delBtn'),
  library: $('#library'), langBtn: $('#langBtn'), toast: $('#toast'),
};

const viewer = new Viewer(el.view);
const state = {
  landmarker: null, modelKey: null, loading: null,
  stream: null, facing: 'user', running: false,
  recording: false, raw: null, tsCounter: 0,
  current: null, solved: null, playing: false, playStart: 0, playFrom: 0,
  cancelImport: false, wakeLock: null,
};

// ---------- helpers ----------
function toast(msg, ms = 2600) {
  el.toast.textContent = msg; el.toast.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { el.toast.hidden = true; }, ms);
}
function setStatus(msg, ok) { el.status.textContent = msg || ''; el.status.dataset.ok = ok ? '1' : '0'; el.status.hidden = !msg; }
function show(mode) { // 'intro' | 'cam' | 'view'
  el.intro.hidden = mode !== 'intro';
  el.cam.hidden = mode !== 'cam';
  el.view.hidden = mode !== 'view';
  el.transport.hidden = mode !== 'view';
  if (mode === 'view') requestAnimationFrame(() => viewer.resize());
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
  return {
    times: raw.times.slice(), world: Float32Array.from(raw.world), vis: Float32Array.from(raw.vis),
    hip: Float32Array.from(raw.hip), scale: Float32Array.from(raw.scale), aspect: raw.aspect,
  };
}

// ---------- camera ----------
async function startCamera() {
  try {
    await getLandmarker();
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
  if (v.readyState >= 2 && state.landmarker) {
    const now = performance.now();
    const res = detect(v, lastFrameTime ? now - lastFrameTime : 33);
    lastFrameTime = now;
    const w = v.videoWidth, h = v.videoHeight;
    if (el.overlay.width !== w) { el.overlay.width = w; el.overlay.height = h; }
    drawOverlay(el.overlay.getContext('2d'), res?.img, w, h);
    if (!state.recording) setStatus(res ? t('bodyOk') : t('noBody'), !!res);
    if (state.recording && res) pushSample(state.raw, now, res);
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
  state.raw = newRaw(el.video.videoWidth / el.video.videoHeight);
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
  await createTake(packRaw(raw));
  stopCamera();
}

// ---------- video import ----------
async function importVideo(file) {
  try { await getLandmarker(); } catch { return; }
  if (state.running) stopCamera();
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.src = URL.createObjectURL(file);
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; });
  const fps = 30, step = 1 / fps;
  const raw = newRaw(v.videoWidth / v.videoHeight);
  state.cancelImport = false;
  el.progress.hidden = false;
  const seek = (time) => new Promise((res) => { v.onseeked = () => res(); v.currentTime = time; });
  for (let time = 0; time < v.duration && !state.cancelImport; time += step) {
    await seek(time);
    const r = detect(v, step * 1000);
    if (r) pushSample(raw, time * 1000, r);
    const pct = Math.round((time / v.duration) * 100);
    el.progressBar.style.width = pct + '%';
    el.progressLabel.textContent = `${t('analysing')} ${pct}%`;
  }
  el.progress.hidden = true;
  URL.revokeObjectURL(v.src);
  if (state.cancelImport) return;
  if (raw.times.length < 10) { toast(t('tooShort')); return; }
  await createTake(packRaw(raw), file.name.replace(/\.[^.]+$/, ''));
}

// ---------- takes ----------
async function createTake(raw, name) {
  const n = (await listTakes()).length + 1;
  const take = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name: name || `${t('take')} ${n}`,
    created: Date.now(), raw, smoothing: 0.5, fps: 30, rootXZ: true, rootY: true,
  };
  await saveTake(take);
  await openTake(take);
  renderLibrary();
}

async function openTake(take) {
  state.current = take;
  el.takeName.value = take.name;
  el.smooth.value = Math.round(take.smoothing * 100);
  el.smoothVal.textContent = el.smooth.value;
  el.fpsSel.value = String(take.fps);
  el.rootXZ.checked = take.rootXZ; el.rootY.checked = take.rootY;
  el.takePanel.hidden = false;
  rebuild();
  show('view');
  play();
  renderLibrary();
}

function processed() {
  const c = state.current;
  return processRaw(c.raw, { fps: c.fps, smoothing: c.smoothing });
}

function rebuild() {
  const c = state.current;
  if (!c) return;
  try {
    c._take = processed();
    state.solved = solveTake(c._take, { rootXZ: c.rootXZ, rootY: c.rootY });
  } catch (e) { console.error(e); toast(t('tooShort')); return; }
  viewer.setSolved(state.solved);
  el.scrub.max = c._take.frameCount - 1;
  el.scrub.value = 0;
  updateTime(0);
}

let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const c = state.current; if (!c) return;
    const { _take, ...data } = c;
    await saveTake(data); renderLibrary();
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
    const nm = document.createElement('span'); nm.className = 'take-name'; nm.textContent = tk.name;
    const meta = document.createElement('span'); meta.className = 'take-meta';
    meta.textContent = `${fmtTime(secs)} · ${new Date(tk.created).toLocaleDateString(getLang() === 'sv' ? 'sv-SE' : 'en-GB')}`;
    b.append(nm, meta);
    b.onclick = async () => { if (state.running) stopCamera(); openTake(await getTake(tk.id)); };
    el.library.appendChild(b);
  }
}

// ---------- playback ----------
function updateTime(f) {
  const c = state.current; if (!c?._take) return;
  el.timeLabel.textContent = `${fmtTime(f / c._take.fps)} · ${f + 1}/${c._take.frameCount}`;
}
function play() {
  if (!state.solved) return;
  state.playing = true; el.playBtn.dataset.state = 'pause'; el.playBtn.setAttribute('aria-label', t('pause'));
  state.playFrom = +el.scrub.value >= +el.scrub.max ? 0 : +el.scrub.value;
  state.playStart = performance.now();
  requestAnimationFrame(tick);
}
function stopPlayback() { state.playing = false; el.playBtn.dataset.state = 'play'; el.playBtn.setAttribute('aria-label', t('play')); }
function tick(now) {
  if (!state.playing || !state.current?._take) return;
  const tk = state.current._take;
  const f = Math.floor(state.playFrom + (Math.max(0, now - state.playStart) / 1000) * tk.fps) % tk.frameCount;
  viewer.frame = f; viewer.draw();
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
el.sampleBtn.onclick = async () => { if (state.running) stopCamera(); await createTake(makeSampleRaw(), getLang() === 'sv' ? 'Exempel – vinka och sitta' : 'Example – wave and squat'); };
el.quality.onchange = () => { try { localStorage.setItem('gestus.quality', el.quality.value); } catch {} if (state.running) getLandmarker(); };
el.countSel.onchange = () => { try { localStorage.setItem('gestus.countdown', el.countSel.value); } catch {} };

el.playBtn.onclick = () => (state.playing ? stopPlayback() : play());
el.scrub.oninput = () => { stopPlayback(); viewer.frame = +el.scrub.value; viewer.draw(); updateTime(+el.scrub.value); };
el.resetViewBtn.onclick = () => viewer.resetView();
el.pointsBtn.onclick = () => { viewer.showPoints = !viewer.showPoints; el.pointsBtn.classList.toggle('on', viewer.showPoints); viewer.draw(); };

el.takeName.oninput = () => { if (state.current) { state.current.name = el.takeName.value; persist(); } };
let rebuildTimer;
const debRebuild = () => { clearTimeout(rebuildTimer); rebuildTimer = setTimeout(() => { const was = state.playing; rebuild(); if (was) play(); }, 120); };
el.smooth.oninput = () => { el.smoothVal.textContent = el.smooth.value; if (!state.current) return; state.current.smoothing = el.smooth.value / 100; debRebuild(); persist(); };
el.fpsSel.onchange = () => { if (!state.current) return; state.current.fps = +el.fpsSel.value; debRebuild(); persist(); };
el.rootXZ.onchange = () => { if (!state.current) return; state.current.rootXZ = el.rootXZ.checked; debRebuild(); persist(); };
el.rootY.onchange = () => { if (!state.current) return; state.current.rootY = el.rootY.checked; debRebuild(); persist(); };

el.expUnity.onclick = () => {
  const c = state.current; if (!c?._take) return;
  // Root motion switches are applied in Unity too; export the processed take as-is.
  const take = { ...c._take };
  if (!c.rootXZ || !c.rootY) {
    take.root = Float32Array.from(take.root, (val, i) => ((i % 3 === 1 ? c.rootY : c.rootXZ) ? val : 0));
  }
  download(`${safeName(c.name)}.gestus.json`, toGestusJSON(take, { name: c.name }), 'application/json');
};
el.expBvh.onclick = () => {
  const c = state.current; if (!c?._take) return;
  download(`${safeName(c.name)}.bvh`, toBVH(c._take, { rootXZ: c.rootXZ, rootY: c.rootY }), 'text/plain');
};
el.delBtn.onclick = async () => {
  const c = state.current; if (!c || !confirm(t('confirmDelete'))) return;
  await deleteTake(c.id);
  state.current = null; state.solved = null; stopPlayback();
  el.takePanel.hidden = true;
  show('intro');
  renderLibrary();
};
el.langBtn.onclick = () => { setLang(getLang() === 'sv' ? 'en' : 'sv'); el.langBtn.textContent = getLang() === 'sv' ? 'EN' : 'SV'; renderLibrary(); };
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && state.running && !state.wakeLock) {
    try { state.wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
  }
});

// ---------- start ----------
try {
  el.quality.value = localStorage.getItem('gestus.quality') || 'full';
  el.countSel.value = localStorage.getItem('gestus.countdown') || '3';
} catch {}
apply();
el.langBtn.textContent = getLang() === 'sv' ? 'EN' : 'SV';
show('intro');
renderLibrary();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
