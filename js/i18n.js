// Gestus – UI texts (Swedish / English)
export const TEXT = {
  sv: {
    tagline: 'Expressive motion capture in your pocket',
    introTitle: 'Fånga en rörelse',
    introBody: 'Välj läge: hela kroppen, överkroppen, händerna eller ansiktet. Ställ telefonen stadigt så att det du vill fånga syns och tryck på Spela in. Allt räknas ut i telefonen – ingen video lämnar enheten.',
    camOn: 'Starta kamera', camOff: 'Stäng kamera', flip: 'Vänd kamera',
    record: 'Spela in', stop: 'Stoppa', importVideo: 'Importera video', sample: 'Prova exempel',
    quality: 'Spårning', qLite: 'Snabb', qFull: 'Standard', qHeavy: 'Noggrann',
    countdown: 'Nedräkning', off: 'Av',
    loadingModel: 'Laddar spårningsmodell…', modelFail: 'Kunde inte ladda spårningen. Kontrollera internetanslutningen och försök igen.',
    camFail: 'Kameran gick inte att starta. Ge appen tillgång till kameran och försök igen.',
    noBody: 'Ingen kropp syns', bodyOk: 'Kroppen syns',
    analysing: 'Analyserar video', cancel: 'Avbryt',
    tooShort: 'Inspelningen blev för kort, eller ingen kropp syntes.',
    take: 'Tagning', name: 'Namn', smoothing: 'Utjämning', fps: 'Bildrutor/s',
    rootXZ: 'Förflyttning i sidled', rootY: 'Upp/ner (hopp, sitta)',
    exportUnity: 'Exportera till Unity', exportBvh: 'Exportera BVH (Blender)',
    delete: 'Radera', confirmDelete: 'Radera tagningen?',
    library: 'Dina tagningar', empty: 'Inga tagningar ännu.', frames: 'rutor',
    unityTitle: 'Så kommer rörelsen in i Unity',
    unity1: 'Ladda ner importskriptet och lägg det i en mapp som heter Editor i ditt Unity-projekt (t.ex. Assets/Gestus/Editor/).',
    unity2: 'Exportera din tagning till Unity och lägg .json-filen i Assets.',
    unity3: 'Öppna Tools → Gestus → Import motion, välj filen och din figur och tryck Create animation.',
    unity4: 'Du får en .anim-fil som fungerar på alla Humanoid-figurer.',
    downloadScript: 'Ladda ner GestusImporter.cs',
    tips: 'Tips för bra inspelning', tip1: 'Hela kroppen i bild, från huvud till fötter.', tip2: 'Jämnt ljus och kläder som syns mot bakgrunden.', tip3: 'Stå still en sekund i början och slutet.', tip4: 'Rörelser rakt mot kameran blir osäkrare än i sidled.',
    privacy: 'All analys sker i din telefon. Video och rörelser sparas bara på den här enheten.',
    play: 'Spela', pause: 'Paus', resetView: 'Återställ vy', points: 'Visa spårpunkter',
    modeBody: 'Body Mode', modeFace: 'Face Mode', faceOk: 'Ansiktet syns', noFace: 'Inget ansikte syns', faceTake: 'Ansikte',
    swapLR: 'Byt vänster/höger', exportCsv: 'Exportera CSV',
    faceHint: '51 uttryck med ARKit-namn (blinkningar, leenden, ögonbryn, käke …). Om ögon eller mungipor hamnar på fel sida på din figur: bocka i Byt vänster/höger.',
    unityFace: 'Ansiktstagningar blir blendshape-kurvor. Din figur behöver blendshapes med ARKit-namn (t.ex. eyeBlinkLeft, jawOpen) – vanligt i VRoid, Ready Player Me, Character Creator och många Blender-riggar.',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Händerna syns', noHands: 'Inga händer syns', handsTake: 'Händer', upperTake: 'Överkropp',
    unityHands: 'Upper Body Mode och Hand Mode: lägg klippet på ett eget lager i Animatorn med en Avatar Mask (överkropp eller bara händer), så kan det kombineras med andra rörelser.',
    saved: 'Sparad', soon: 'Kommer snart: tidslinje, timing, nyckelrutor och låsning av händer och fötter.',
  },
  en: {
    tagline: 'Expressive motion capture in your pocket',
    introTitle: 'Capture a motion',
    introBody: 'Pick a mode: whole body, upper body, hands or face. Put your phone somewhere steady so what you want to capture is visible and tap Record. Everything is computed on the phone – no video leaves the device.',
    camOn: 'Start camera', camOff: 'Stop camera', flip: 'Flip camera',
    record: 'Record', stop: 'Stop', importVideo: 'Import video', sample: 'Try example',
    quality: 'Tracking', qLite: 'Fast', qFull: 'Standard', qHeavy: 'Accurate',
    countdown: 'Countdown', off: 'Off',
    loadingModel: 'Loading tracking model…', modelFail: 'Could not load tracking. Check your internet connection and try again.',
    camFail: 'The camera could not start. Allow camera access and try again.',
    noBody: 'No body visible', bodyOk: 'Body visible',
    analysing: 'Analysing video', cancel: 'Cancel',
    tooShort: 'The recording was too short, or no body was visible.',
    take: 'Take', name: 'Name', smoothing: 'Smoothing', fps: 'Frames/s',
    rootXZ: 'Sideways travel', rootY: 'Up/down (jumps, sitting)',
    exportUnity: 'Export to Unity', exportBvh: 'Export BVH (Blender)',
    delete: 'Delete', confirmDelete: 'Delete this take?',
    library: 'Your takes', empty: 'No takes yet.', frames: 'frames',
    unityTitle: 'Getting the motion into Unity',
    unity1: 'Download the importer script and put it in a folder called Editor in your Unity project (e.g. Assets/Gestus/Editor/).',
    unity2: 'Export your take to Unity and put the .json file in Assets.',
    unity3: 'Open Tools → Gestus → Import motion, pick the file and your Humanoid character and press Create animation.',
    unity4: 'You get an .anim file that works on any Humanoid character.',
    downloadScript: 'Download GestusImporter.cs',
    tips: 'Tips for a good recording', tip1: 'Whole body in frame, head to feet.', tip2: 'Even light and clothes that stand out from the background.', tip3: 'Stand still for a second at the start and end.', tip4: 'Motion straight towards the camera is less reliable than sideways.',
    privacy: 'All analysis happens on your phone. Video and motion are only stored on this device.',
    play: 'Play', pause: 'Pause', resetView: 'Reset view', points: 'Show tracking points',
    modeBody: 'Body Mode', modeFace: 'Face Mode', faceOk: 'Face visible', noFace: 'No face visible', faceTake: 'Face',
    swapLR: 'Swap left/right', exportCsv: 'Export CSV',
    faceHint: '51 expressions with ARKit names (blinks, smiles, brows, jaw …). If eyes or mouth corners end up on the wrong side of your character, tick Swap left/right.',
    unityFace: 'Face takes become blendshape curves. Your character needs blendshapes with ARKit names (e.g. eyeBlinkLeft, jawOpen) – common in VRoid, Ready Player Me, Character Creator and many Blender rigs.',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Hands visible', noHands: 'No hands visible', handsTake: 'Hands', upperTake: 'Upper body',
    unityHands: 'Upper Body Mode and Hand Mode: put the clip on its own Animator layer with an Avatar Mask (upper body or hands only) so it can be combined with other motion.',
    saved: 'Saved', soon: 'Coming soon: timeline, timing, keyframes and hand/foot locking.',
  },
};

let lang = (() => {
  try { const s = localStorage.getItem('gestus.lang'); if (s) return s; } catch {}
  return (navigator.language || 'en').toLowerCase().startsWith('sv') ? 'sv' : 'en';
})();
export const getLang = () => lang;
export function setLang(l) { lang = l; try { localStorage.setItem('gestus.lang', l); } catch {} apply(); }
export const t = (k) => TEXT[lang][k] ?? TEXT.en[k] ?? k;
export function apply(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  root.querySelectorAll('[data-t-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tAria)); el.title = t(el.dataset.tAria); });
}
