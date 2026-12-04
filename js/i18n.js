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
    rootXZ: 'Förflyttning åt sidorna', rootY: 'Hopp', plant: 'Fötterna i golvet (låses när de står still)',
    exportUnity: 'Exportera till Unity', exportBvh: 'Exportera BVH (Blender)',
    delete: 'Radera', confirmDelete: 'Radera tagningen?',
    library: 'Dina sparade tagningar', empty: 'Inga tagningar ännu.', frames: 'rutor',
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
    swapLR: 'Byt vänster/höger', exportCsv: 'Exportera CSV (Blender)',
    faceHint: '51 uttryck med ARKit-namn (blinkningar, leenden, ögonbryn, käke …). Om ögon eller mungipor hamnar på fel sida på din figur: bocka i Byt vänster/höger.',
    unityFace: 'Ansiktstagningar blir blendshape-kurvor. Din figur behöver blendshapes med ARKit-namn (t.ex. eyeBlinkLeft, jawOpen) – vanligt i VRoid, Ready Player Me, Character Creator och många Blender-riggar.',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Händerna syns', noHands: 'Inga händer syns', handsTake: 'Händer', upperTake: 'Överkropp',
    unityHands: 'Upper Body Mode och Hand Mode: lägg klippet på ett eget lager i Animatorn med en Avatar Mask (överkropp eller bara händer), så kan det kombineras med andra rörelser.',
    blenderTitle: 'Så kommer rörelsen in i Blender',
    blender1: 'Kropp och överkropp: exportera BVH och välj File → Import → Motion Capture (.bvh) i Blender.',
    blender2: 'Ansikte: ladda ner tillägget nedan och installera det under Edit → Preferences → Add-ons → Install.',
    blender3: 'Markera din figur (den behöver shape keys med ARKit-namn, t.ex. eyeBlinkLeft, jawOpen) och välj File → Import → Gestus Face CSV.',
    downloadBlender: 'Ladda ner Blender-tillägget',
    pickHint: 'Dra en led för att flytta den – tryck för att välja', falloffShort: 'Utfas.', noJoint: '— Välj led —',
    moveKey: 'Flytta nyckelposition', oneBack: '◀ 1 ruta', oneFwd: '1 ruta ▶',
    rotoNoBody: 'Ingen kropp hittades i filmen – riggen står still så att du kan posera den för hand mot filmen.',
    roto: 'Rotoskopera video', refVideo: 'Visa referensvideo', refOpacity: 'Referensvideo, synlighet',
    rotoHint: 'Filmen spåras automatiskt och spelas bakom riggen i takt med tidslinjen. Rätta det som blev fel genom att posera lederna i nyckelrutor. Två fingrar flyttar och zoomar vyn. Välj Höft för att flytta hela kroppen.',
    moveX: 'Sida cm', moveY: 'Höjd cm', moveZ: 'Djup cm',
    markers: 'Markörer och spårning', markShow: 'Visa markörer', markHide: 'Dölj markörer', markTrack: 'Spåra härifrån',
    markApply: 'Använd på riggen', markReset: 'Rensa markörer',
    markerHint: 'Visa markörerna och dra dem till rätt ställe på filmen: huvud, axlar, armbågar, händer, höfter, knän och fötter. Tryck Spåra härifrån så följer de bilden framåt och bakåt i filmen. Halkar en markör: spola dit, dra den rätt och spåra igen därifrån – dina rättningar ligger kvar. Tryck sist Använd på riggen.',
    markTracking: 'Spårar markörer', markDone: 'Spårat till slutet', markApplied: 'Riggen följer nu dina markörer. Tidigare nyckelrutor nollställdes.',
    markNames: { head: 'Huvud', lShoulder: 'V axel', rShoulder: 'H axel', lElbow: 'V armbåge', rElbow: 'H armbåge', lHand: 'V hand', rHand: 'H hand', lHip: 'V höft', rHip: 'H höft', lKnee: 'V knä', rKnee: 'H knä', lFoot: 'V fot', rFoot: 'H fot' },
    lockView: 'Lås riggen mot filmen (zooma och flytta båda)', viewLocked: 'Filmen och riggen zoomas tillsammans', viewUnlocked: 'Nyp och flytta för att passa in riggen mot filmen',
    tapJoint: 'Tryck på en led i bilden',
    stretchToggle: 'Växla mellan fast längd och squash & stretch', fixedMode: 'Fast', stretchMode: 'Squash & stretch', lengthShort: 'Längd %',
    stretchOn: 'Squash & stretch: benbiten töjs eller trycks ihop när du drar en led', stretchOff: 'Fast längd: armar och ben böjs när du drar en led',
    menu: 'Meny', camSettings: 'Kamerainställningar', camera: 'Kamera', camFront: 'Framåt (selfie)', camBack: 'Bakåt', camFps: 'Bildrutor per sekund', language: 'Språk',
    rotoTitle: 'Rotoskopering', importHint: 'Filmen spelas bakom riggen. Du kan släcka och tända den med 🎞.',
    settings: 'Inställningar', rotoImport: 'Rotoskopering / import', rigType: 'Rigg', rig3d: '3D-rigg', rig2d: '2D-rigg (platt, i lager)',
    rotoFilm: 'Filma med kameran', rotoCamReady: 'Kameran är redo – tryck Spela in. Filmen sparas och läggs bakom riggen.',
    rotoExplain: 'Har du bara en kamera kan du göra antingen en 2D-rigg eller en 3D-rigg av filmen: filmen spåras, och sedan lägger du själv riggen rätt i nyckelrutor och med markörer. Det fungerar precis likadant om du filmar här med kameran eller importerar en video.',
    keyPositions: 'Nyckelpositioner',
    undo: 'Ångra', trimIn: 'Klipp start här', trimOut: 'Klipp slut här', timing: 'Timing',
    timingHint: 'Sätt nyckelpositioner och dra dem i tidslinjen för att sträcka ut eller trycka ihop rörelsen mellan dem. Håll pose fryser rörelsen här.',
    addKey: '+ Nyckelposition', hold: 'Håll pose (rutor)', slower: 'Långsammare', faster: 'Snabbare', resetTiming: 'Återställ timing',
    key: 'Nyckelposition', ease: 'Övergång till hit', easeLinear: 'Jämn', easeIn: 'Mjuk start', easeOut: 'Mjuk inbromsning', easeInOut: 'Mjuk start och stopp',
    joints: 'Leder och nyckelrutor', jointHint: 'Välj en led och vrid den med reglagen. Ändringen blir en nyckelruta på den här rutan och tonas mjukt in och ut.',
    joint: 'Led', falloff: 'Utfasning (rutor)', prevKey: '◀ Nyckel', nextKey: 'Nyckel ▶', delKeyHere: 'Ta bort nyckel',
    locks: 'Lås händer och fötter', lockHint: 'Spola till där låset ska börja, tryck Lås från här, spola till slutet och tryck Lås till här. Handen eller foten står då still under tiden.',
    lockFrom: 'Lås från här', lockTo: 'Lås till här',
    treadmill: 'Gåband (gör om gång på band till gång framåt)', beltSpeed: 'Bandets hastighet km/h (tomt = mät automatiskt)', measured: 'Uppmätt',
    keepTake: 'Vill du behålla tagningen?', save: 'Spara', discard: 'Släng',
    saved: 'Sparad', soon: '',
    guideTitle: 'Så gör du',
    guideIntro: 'Tre korta guider: spela in en rörelse, animera den och rotoskopera en film. Vill du bara se hur det fungerar först? Tryck Prova exempel.',
    gMocapT: '1. Spela in motion capture',
    gMocap: '<p><b>Motion capture</b> betyder att kameran ser hur du rör dig och gör om det till en rigg – ett digitalt skelett som en figur i Unity eller Blender kan följa.</p><ol>'
      + '<li><b>Välj läge.</b> Body Mode för hela kroppen, Upper Body Mode för överkroppen, Hand Mode för fingrarna och Face Mode för ansiktsuttryck.</li>'
      + '<li><b>Ställ telefonen stadigt</b>, gärna lutad mot något. För hela kroppen behövs ungefär 2–3 meter avstånd så att du syns från huvud till fötter.</li>'
      + '<li><b>Tryck Starta kamera</b> och vänta tills det står att kroppen, händerna eller ansiktet syns. Prickarna i bilden visar vad appen följer.</li>'
      + '<li><b>Tryck Spela in.</b> Under nedräkningen hinner du ställa dig på plats. Stå still en sekund, gör rörelsen och stå still igen.</li>'
      + '<li><b>Tryck Stoppa.</b> Appen räknar ut rörelsen och visar den på riggen.</li>'
      + '<li><b>Spara eller släng.</b> Bara det du sparar hamnar i Dina sparade tagningar.</li></ol>'
      + '<p class="muted small">Kort är bra: en rörelse per tagning är lättare att rätta och återanvända än en lång film.</p>',
    gAnimT: '2. Animera det du har spelat in',
    gAnim: '<p>Inspelningen är din <b>råanimation</b>. Nu gör du den till din egen: rätta det som blev fel, förstärk det som ska synas och ändra timingen.</p><ol>'
      + '<li><b>Titta igenom.</b> ▷ spelar, ‖ pausar och □ går tillbaka till början. Dra i tidslinjen för att spola. Ett finger snurrar vyn, två fingrar zoomar och flyttar. ⟲ återställer vyn.</li>'
      + '<li><b>Rätta en led.</b> Pausa på rätt ruta och tryck på leden i bilden – namnet, t.ex. Höger axelled, visas under bilden. Dra leden dit du vill, eller vrid med reglagen X, Y och Z.</li>'
      + '<li><b>Det blir en nyckelruta.</b> Ändringen sparas som en prick i tidslinjen och tonas mjukt in och ut. <i>Utfas.</i> (utfasning) bestämmer över hur många rutor. ◀ Nyckel och Nyckel ▶ hoppar mellan dina nycklar.</li>'
      + '<li><b>Fast eller squash &amp; stretch.</b> Fast håller armar och ben lika långa. Squash &amp; stretch låter dem töjas och tryckas ihop – bra för tecknad, överdriven rörelse.</li>'
      + '<li><b>Flytta hela kroppen</b> genom att välja höften och dra, eller med reglagen Sida, Höjd och Djup.</li>'
      + '<li><b>Ändra timingen</b> under Nyckelpositioner. Sätt + Nyckelposition på viktiga ögonblick, t.ex. där kastet släpps, och dra dem i tidslinjen: rörelsen mellan dem sträcks ut eller trycks ihop. Välj Övergång för mjuk start och inbromsning, Håll pose för en paus, och klipp bort början och slutet.</li>'
      + '<li><b>Lås händer och fötter</b> när de ska stå still, t.ex. en hand mot ett bord eller en fot i marken.</li>'
      + '<li><b>Ångra</b> med ↶ om något blev fel.</li>'
      + '<li><b>Exportera.</b> I tagningens inställningar: Exportera till Unity eller BVH för Blender. Se Inställningar för hur du tar in filen.</li></ol>'
      + '<p class="muted small">Animatörstips: tryck inte in för många nycklar. Rätta de viktigaste poserna först och låt inspelningen sköta resten.</p>',
    gRotoT: '3. Rotoskopera – egen film eller importerad video',
    gRoto: '<p><b>Rotoskopering</b> betyder att du lägger riggen över en film och ser till att den följer personen. Det fungerar precis likadant om du filmar själv i appen eller importerar en video.</p><ol>'
      + '<li><b>Öppna ☰ → Inställningar → Rotoskopering / import.</b></li>'
      + '<li><b>Välj rigg.</b> 3D-rigg ger en vanlig figur. 2D-rigg (platt, i lager) trycker ihop figuren i bildplanet med vänster sida framför och höger bakom – perfekt för cutout-animation i Blender.</li>'
      + '<li><b>Filma eller importera.</b> Filma med kameran startar kameran: tryck Spela in och sedan Stoppa. Importera video låter dig välja en film från telefonen.</li>'
      + '<li><b>Appen spårar filmen</b> och lägger riggen ovanpå. 🎞 tänder och släcker filmen bakom riggen.</li>'
      + '<li><b>Passa in.</b> Nyp och dra för att zooma och flytta så att riggen ligger över personen. 🔗 låser riggen mot filmen så att de zoomas tillsammans.</li>'
      + '<li><b>Sätt egna markörer</b> för bäst resultat. Under Markörer och spårning: tryck Visa markörer och dra dem till huvud, axlar, armbågar, händer, höfter, knän och fötter. Tryck Spåra härifrån så följer de filmen. Halkar en markör: spola dit, dra den rätt och spåra igen. Tryck sist Använd på riggen.</li>'
      + '<li><b>Finjustera</b> enskilda leder i nyckelrutor precis som i guide 2.</li></ol>'
      + '<p class="muted small">Hittar appen ingen person i filmen står riggen still, och du poserar den själv mot filmen ruta för ruta – klassisk rotoskopering.</p>',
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
    rootXZ: 'Sideways travel', rootY: 'Jumps', plant: 'Feet on the floor (locked while standing still)',
    exportUnity: 'Export to Unity', exportBvh: 'Export BVH (Blender)',
    delete: 'Delete', confirmDelete: 'Delete this take?',
    library: 'Your saved takes', empty: 'No takes yet.', frames: 'frames',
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
    swapLR: 'Swap left/right', exportCsv: 'Export CSV (Blender)',
    faceHint: '51 expressions with ARKit names (blinks, smiles, brows, jaw …). If eyes or mouth corners end up on the wrong side of your character, tick Swap left/right.',
    unityFace: 'Face takes become blendshape curves. Your character needs blendshapes with ARKit names (e.g. eyeBlinkLeft, jawOpen) – common in VRoid, Ready Player Me, Character Creator and many Blender rigs.',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Hands visible', noHands: 'No hands visible', handsTake: 'Hands', upperTake: 'Upper body',
    unityHands: 'Upper Body Mode and Hand Mode: put the clip on its own Animator layer with an Avatar Mask (upper body or hands only) so it can be combined with other motion.',
    blenderTitle: 'Getting the motion into Blender',
    blender1: 'Body and upper body: export BVH and choose File → Import → Motion Capture (.bvh) in Blender.',
    blender2: 'Face: download the add-on below and install it under Edit → Preferences → Add-ons → Install.',
    blender3: 'Select your character (it needs shape keys with ARKit names, e.g. eyeBlinkLeft, jawOpen) and choose File → Import → Gestus Face CSV.',
    downloadBlender: 'Download the Blender add-on',
    pickHint: 'Drag a joint to move it – tap to select', falloffShort: 'Falloff', noJoint: '— Pick a joint —',
    moveKey: 'Move key position', oneBack: '◀ 1 frame', oneFwd: '1 frame ▶',
    rotoNoBody: 'No body was found in the video – the rig stands still so you can pose it by hand against the video.',
    roto: 'Rotoscope a video', refVideo: 'Show reference video', refOpacity: 'Reference video, visibility',
    rotoHint: 'The video is tracked automatically and plays behind the rig in step with the timeline. Fix whatever went wrong by posing the joints with keyframes. Two fingers pan and zoom the view. Pick Hips to move the whole body.',
    moveX: 'Side cm', moveY: 'Height cm', moveZ: 'Depth cm',
    markers: 'Markers and tracking', markShow: 'Show markers', markHide: 'Hide markers', markTrack: 'Track from here',
    markApply: 'Use on the rig', markReset: 'Clear markers',
    markerHint: 'Show the markers and drag them onto the video: head, shoulders, elbows, hands, hips, knees and feet. Tap Track from here and they follow the picture forwards and backwards. If a marker slips: scrub there, drag it back and track again from there – your corrections are kept. Finally tap Use on the rig.',
    markTracking: 'Tracking markers', markDone: 'Tracked to the end', markApplied: 'The rig now follows your markers. Earlier keyframes were reset.',
    markNames: { head: 'Head', lShoulder: 'L shoulder', rShoulder: 'R shoulder', lElbow: 'L elbow', rElbow: 'R elbow', lHand: 'L hand', rHand: 'R hand', lHip: 'L hip', rHip: 'R hip', lKnee: 'L knee', rKnee: 'R knee', lFoot: 'L foot', rFoot: 'R foot' },
    lockView: 'Lock rig to the video (zoom and move both)', viewLocked: 'Video and rig zoom together', viewUnlocked: 'Pinch and drag to fit the rig to the video',
    tapJoint: 'Tap a joint in the picture',
    stretchToggle: 'Switch between fixed length and squash & stretch', fixedMode: 'Fixed', stretchMode: 'Squash & stretch', lengthShort: 'Length %',
    stretchOn: 'Squash & stretch: the bone stretches or squashes when you drag a joint', stretchOff: 'Fixed length: arms and legs bend when you drag a joint',
    menu: 'Menu', camSettings: 'Camera settings', camera: 'Camera', camFront: 'Front (selfie)', camBack: 'Back', camFps: 'Frames per second', language: 'Language',
    rotoTitle: 'Rotoscoping', importHint: 'The video plays behind the rig. Turn it off and on with 🎞.',
    settings: 'Settings', rotoImport: 'Rotoscoping / import', rigType: 'Rig', rig3d: '3D rig', rig2d: '2D rig (flat, in layers)',
    rotoFilm: 'Film with the camera', rotoCamReady: 'Camera ready – tap Record. The video is kept and placed behind the rig.',
    rotoExplain: 'With just one camera you can make either a 2D rig or a 3D rig from the video: the video is tracked, then you put the rig right yourself with keyframes and markers. It works exactly the same whether you film here with the camera or import a video.',
    keyPositions: 'Key positions',
    undo: 'Undo', trimIn: 'Trim start here', trimOut: 'Trim end here', timing: 'Timing',
    timingHint: 'Add time keys and drag them on the timeline to stretch or squash the motion between them. Hold pose freezes the motion here.',
    addKey: '+ Key position', hold: 'Hold pose (frames)', slower: 'Slower', faster: 'Faster', resetTiming: 'Reset timing',
    key: 'Key', ease: 'Transition into this key', easeLinear: 'Even', easeIn: 'Ease in', easeOut: 'Ease out', easeInOut: 'Ease in and out',
    joints: 'Joints and keyframes', jointHint: 'Pick a joint and rotate it with the sliders. The change becomes a keyframe on this frame and blends smoothly in and out.',
    joint: 'Joint', falloff: 'Falloff (frames)', prevKey: '◀ Key', nextKey: 'Key ▶', delKeyHere: 'Delete key',
    locks: 'Lock hands and feet', lockHint: 'Scrub to where the lock should start, tap Lock from here, scrub to the end and tap Lock until here. The hand or foot then stays still.',
    lockFrom: 'Lock from here', lockTo: 'Lock until here',
    treadmill: 'Treadmill (turn walking on a belt into walking forward)', beltSpeed: 'Belt speed km/h (empty = measure automatically)', measured: 'Measured',
    keepTake: 'Keep this take?', save: 'Save', discard: 'Discard',
    saved: 'Saved', soon: '',
    guideTitle: 'How to',
    guideIntro: 'Three short guides: record a motion, animate it and rotoscope a video. Just want to see how it works first? Tap Try example.',
    gMocapT: '1. Record motion capture',
    gMocap: '<p><b>Motion capture</b> means the camera sees how you move and turns it into a rig – a digital skeleton that a character in Unity or Blender can follow.</p><ol>'
      + '<li><b>Choose a mode.</b> Body Mode for the whole body, Upper Body Mode for the upper body, Hand Mode for the fingers and Face Mode for facial expressions.</li>'
      + '<li><b>Place the phone steadily</b>, ideally leaning against something. For the whole body you need about 2–3 metres so you are visible from head to feet.</li>'
      + '<li><b>Tap Start camera</b> and wait until it says the body, hands or face is visible. The dots in the picture show what the app follows.</li>'
      + '<li><b>Tap Record.</b> The countdown gives you time to get in place. Stand still for a second, do the motion and stand still again.</li>'
      + '<li><b>Tap Stop.</b> The app works out the motion and shows it on the rig.</li>'
      + '<li><b>Save or discard.</b> Only what you save ends up in Your saved takes.</li></ol>'
      + '<p class="muted small">Short is good: one motion per take is easier to fix and reuse than one long video.</p>',
    gAnimT: '2. Animate what you recorded',
    gAnim: '<p>The recording is your <b>raw animation</b>. Now make it your own: fix what went wrong, push what should read, and change the timing.</p><ol>'
      + '<li><b>Watch it.</b> ▷ plays, ‖ pauses and □ goes back to the start. Drag the timeline to scrub. One finger orbits the view, two fingers zoom and pan. ⟲ resets the view.</li>'
      + '<li><b>Fix a joint.</b> Pause on the right frame and tap the joint in the picture – its name, e.g. Right shoulder joint, shows below the picture. Drag the joint where you want it, or turn it with the X, Y and Z sliders.</li>'
      + '<li><b>It becomes a keyframe.</b> The change is stored as a dot in the timeline and blends smoothly in and out. <i>Falloff</i> sets over how many frames. ◀ Key and Key ▶ jump between your keys.</li>'
      + '<li><b>Fixed or squash &amp; stretch.</b> Fixed keeps arms and legs the same length. Squash &amp; stretch lets them stretch and squash – great for cartoony, exaggerated motion.</li>'
      + '<li><b>Move the whole body</b> by picking the hips and dragging, or with the Side, Height and Depth sliders.</li>'
      + '<li><b>Change the timing</b> under Key positions. Add + Key position at important moments, e.g. where the throw is released, and drag them in the timeline: the motion between them is stretched or squeezed. Pick a Transition for soft starts and stops, Hold pose for a pause, and trim the start and end.</li>'
      + '<li><b>Lock hands and feet</b> when they should stay put, e.g. a hand on a table or a foot on the ground.</li>'
      + '<li><b>Undo</b> with ↶ if something went wrong.</li>'
      + '<li><b>Export.</b> In the take settings: Export to Unity or BVH for Blender. See Settings for how to bring the file in.</li></ol>'
      + '<p class="muted small">Animator tip: don\'t add too many keys. Fix the most important poses first and let the recording handle the rest.</p>',
    gRotoT: '3. Rotoscope – your own video or an imported one',
    gRoto: '<p><b>Rotoscoping</b> means laying the rig over a video and making it follow the person. It works exactly the same whether you film in the app or import a video.</p><ol>'
      + '<li><b>Open ☰ → Settings → Rotoscoping / import.</b></li>'
      + '<li><b>Choose a rig.</b> 3D rig gives a normal character. 2D rig (flat, in layers) flattens the figure into the picture plane with the left side in front and the right side behind – perfect for cutout animation in Blender.</li>'
      + '<li><b>Film or import.</b> Film with the camera starts the camera: tap Record and then Stop. Import video lets you pick a video from your phone.</li>'
      + '<li><b>The app tracks the video</b> and puts the rig on top. 🎞 shows and hides the video behind the rig.</li>'
      + '<li><b>Line it up.</b> Pinch and drag to zoom and move so the rig sits over the person. 🔗 locks the rig to the video so they zoom together.</li>'
      + '<li><b>Place your own markers</b> for the best result. Under Markers and tracking: tap Show markers and drag them to the head, shoulders, elbows, hands, hips, knees and feet. Tap Track from here and they follow the video. If a marker slips: scrub there, drag it right and track again. Finally tap Use on the rig.</li>'
      + '<li><b>Fine-tune</b> single joints with keyframes just as in guide 2.</li></ol>'
      + '<p class="muted small">If the app finds no person in the video, the rig stands still and you pose it yourself against the video frame by frame – classic rotoscoping.</p>',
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
  root.querySelectorAll('[data-t-html]').forEach((el) => { el.innerHTML = t(el.dataset.tHtml); });
  root.querySelectorAll('[data-t-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tAria)); el.title = t(el.dataset.tAria); });
}
