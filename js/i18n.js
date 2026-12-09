// Gestus – UI texts (Swedish / English)
export const TEXT = {
  sv: {
    tagline: 'Expressive motion capture in your pocket', taglineTop: 'Expressive motion capture<br>in your pocket',
    introSub: 'Fem korta guider – tryck på ett steg för att läsa mer.',
    i1T: 'Spela in motion capture', i1D: 'Kroppen eller ansiktet – med telefonens kamera.',
    i2T: 'Animera det du har spelat in', i2D: 'AI-animation eller för hand – leder, keyframes, timing och ordlista.',
    i3T: 'Rotoskopera', i3D: 'Lägg riggen över en importerad video.',
    i4T: 'Få in rörelsen i Unity och Blender', i4D: 'Exportera som JSON, BVH, CSV eller GLB.',
    i5T: 'Din egen figur', i5D: 'Ladda in en riggad figur (GLB) och animera den.',
    installApp: 'Ladda ned app', ok: 'OK',
    installIOS: 'Tryck på <b>Dela</b> (rutan med en pil uppåt) längst ned eller uppe i webbläsaren och välj <b>Lägg till på hemskärmen</b>. Gestus hamnar då bland dina appar.',
    installAndroid: 'Öppna webbläsarens meny <b>⋮</b> och välj <b>Installera app</b> eller <b>Lägg till på startskärmen</b>. Gestus hamnar då bland dina appar.',
    installDesktop: 'Klicka på installationsikonen i adressfältet, eller öppna webbläsarens meny och välj <b>Installera Gestus</b>.',
    installDone: 'Gestus är installerad – du hittar den bland dina appar.',
    mmMocap: 'Motion capture', mocapStart: 'Starta kameran', mmAi: 'AI-animation', mmHands: 'Animera för hand', mmSide: 'Importera kamera 2', mmRecord: 'Spela in MoCap', mmImportRig: 'Importera rigg', mmRoto: 'Rotoskopering', mmExport: 'Exportera rigg', mmSave: 'Spara', mmSettings: 'Inställningar', showHands: 'Visa händer med fingrar', more: 'Mer',
    takeSettings: 'Inställningar för tagningen', confirmLeave: 'Tagningen är inte sparad. Vill du lämna den ändå?', savedAlready: 'Tagningen är sparad.',
    tabPrompt: 'Animera med AI-prompt', tabHands: 'Animera för hand',
    promptHint: 'Skriv vad som ska ändras – kroppsdel och animationsprincip. Ändringen blir vanliga keys som du kan justera för hand, och ↶ ångrar.',
    promptPh: 't.ex. höger arm anticipation follow-through', promptGo: 'Kör',
    openGloss: 'Ordlista – animationstermer',
    promptEx: ['höger arm anticipation follow-through', 'vänster arm overlap', 'hela kroppen anticipation stor', 'hela kroppen squash och stretch', 'huvud follow-through liten', 'line of action', 'överdriv höger arm 30 %', 'hold 0,5 s', 'ease in-out', 'långsammare'],
    promptDone: 'Klart: {what}{part}. Dra i keysen eller ångra med ↶ om du vill ändra.',
    promptUnknown: 'Jag förstod inte riktigt. Skriv en kroppsdel och en princip, t.ex. ”höger arm anticipation” – se Ordlista för vad som går.',
    promptNoMove: 'Jag hittade ingen tydlig rörelse i {part} att arbeta med. Välj en annan kroppsdel eller ange tid, t.ex. ”vid 1,5 s”.',
    promptBodyOnly: 'Den principen fungerar på kroppen (Kroppsläge). I Ansiktsläge går timing: hold, ease, långsammare och snabbare.',
    promptNoTake: 'Öppna en tagning eller exemplet först.',
    opNames: { anticipation: 'anticipation', follow: 'follow-through', overlap: 'overlapping action', exaggerate: 'exaggeration', tonedown: 'dämpad rörelse', squashStretch: 'squash & stretch', squash: 'squash', stretch: 'stretch', line: 'line of action', hold: 'hold', movingHold: 'moving hold', easeIn: 'ease in', easeOut: 'ease out', easeInOut: 'ease in-out', slower: 'långsammare', faster: 'snabbare' },
    partNames: { rightArm: 'höger arm', leftArm: 'vänster arm', rightLeg: 'höger ben', leftLeg: 'vänster ben', head: 'huvudet', spine: 'ryggen', body: 'hela kroppen' },
    // what can be written in AI animation – shown both in the AI guide and in the glossary (one list, kept in step)
    aiTerms: ''
      + '<h4>Det här kan du skriva</h4><ul class="gloss">'
      + '<li><b>Kroppsdel:</b> höger arm, vänster arm, höger ben, vänster ben, huvud, rygg, hela kroppen. Skriver du ingen väljer appen den del som rör sig mest.</li>'
      + '<li><b>Anticipation</b> – en liten rörelse åt motsatt håll innan själva rörelsen, som att ta sats.</li>'
      + '<li><b>Follow-through</b> – rörelsen fortsätter lite förbi slutposen och sätter sig.</li>'
      + '<li><b>Overlap</b> – handen släpar efter underarmen och underarmen efter överarmen, som en piska.</li>'
      + '<li><b>Squash och stretch</b> – kroppsdelen trycks ihop när den tar sats och landar, och sträcks ut när det går fortast.</li>'
      + '<li><b>Överdriv / dämpa</b> – gör rörelsen större eller mindre, t.ex. ”överdriv 30 %”.</li>'
      + '<li><b>Line of action</b> – böjer ryggen så att kroppen följer en tydlig linje där tidslinjen står.</li>'
      + '<li><b>Timing:</b> hold (t.ex. ”hold 0,5 s”), moving hold, ease in, ease out, ease in-out, långsammare, snabbare.</li></ul>',
    aiStrength: ''
      + '<h4>Styrka och tid</h4><ul class="gloss">'
      + '<li><b>Styrka:</b> skriv ”liten” eller ”stor”, ett antal frames (”8 frames”) eller procent (”30 %”).</li>'
      + '<li><b>Tid:</b> ”vid 1,5 s” eller ”mellan 1 och 2 s”. Utan tid letar appen upp den största rörelsen i hela tagningen.</li></ul>',
    gAiT: 'AI-animation',
    gAi: '<p>Med AI-animation skriver du vad som ska hända med rörelsen, i stället för att sätta keys och dra i leder själv. Appen gör om det du skriver till vanliga keys som du sedan kan justera för hand.</p><ol>'
      + '<li><b>Öppna en tagning</b> eller exemplet i Kroppsläge.</li>'
      + '<li><b>Tryck på ••• på tidslinjen → AI-animation.</b></li>'
      + '<li><b>Skriv kroppsdel och animationsprincip</b>, t.ex. ”höger arm anticipation follow-through”, och tryck <i>Kör</i>. Du kan också trycka på ett av exemplen under fältet.</li>'
      + '<li><b>Titta på resultatet.</b> Nya keys syns som prickar i tidslinjen. Dra i dem eller i lederna för att finjustera, eller ångra med ↶.</li></ol>'
      + '{aiStrength}'
      + '<p class="note">Bra att veta: appen känner igen animationstermer och kroppsdelar på svenska och engelska och räknar fram keys utifrån dem – den förstår inte fritt formulerade meningar. Squash och stretch, anticipation och de andra principerna fungerar i Kroppsläge; i Ansiktsläge går bara timing. Alla termer förklaras i <a href="#gGloss" class="gloss-link">Ordlista – animationstermer</a>.</p>',
    gGlossT: 'Ordlista – animationstermer',
    gGloss: '<p>Termer som används i animation, oftast på engelska även i Sverige.</p>'
      + '<h4>Timing – när och hur fort</h4><ul class="gloss">'
      + '<li><b>Keyframe / key</b> – en ruta där du bestämt en pose eller en tid. Allt mellan keys räknas fram.</li>'
      + '<li><b>Key pose</b> – de viktigaste poserna som berättar rörelsen; resten är mellanlägen.</li>'
      + '<li><b>Breakdown</b> – posen mitt emellan två key poses som bestämmer vägen dit, t.ex. en båge eller en släpning.</li>'
      + '<li><b>In-between / tween</b> – alla rutor mellan keys.</li>'
      + '<li><b>Timing</b> – hur många frames en rörelse tar. Få frames = snabbt och hårt, många = långsamt och tungt.</li>'
      + '<li><b>Spacing</b> – hur långt det rör sig mellan varje frame. Tätt = långsamt, glest = snabbt.</li>'
      + '<li><b>Ease in</b> – rörelsen börjar långsamt och tar fart (så heter kurvan i appen och i de flesta program).</li>'
      + '<li><b>Ease out</b> – rörelsen bromsar in mot slutet.</li>'
      + '<li><b>Ease in-out</b> – mjuk start och mjukt slut.</li>'
      + '<li><b>Slow in / slow out</b> – den klassiska principen: sakta in mot en pose och sakta ut från den. ”Slow in” = bromsa in (ease out i appen), ”slow out” = ta fart (ease in).</li>'
      + '<li><b>Linjär</b> – samma fart hela vägen, ser mekaniskt ut.</li>'
      + '<li><b>Hold</b> – posen står still en stund. Skriv t.ex. ”hold 0,5 s” eller ”hold 12 frames”.</li>'
      + '<li><b>Moving hold</b> – en hold som rör sig lite, så att figuren inte dör.</li>'
      + '<li><b>Anticipation</b> – en liten rörelse åt motsatt håll innan själva rörelsen, som att ta sats. Säger vad som ska hända.</li>'
      + '<li><b>Follow-through</b> – efter rörelsen fortsätter kroppen lite förbi slutposen och sätter sig.</li>'
      + '<li><b>Overshoot</b> – att gå förbi målet och studsa tillbaka; en del av follow-through.</li>'
      + '<li><b>Settle</b> – när rörelsen landar och lugnar sig i slutposen.</li>'
      + '<li><b>Overlapping action</b> – olika delar rör sig i olika takt: handen kommer efter underarmen, som en piska.</li>'
      + '<li><b>Drag</b> – det som släpar efter, t.ex. hand och huvud när kroppen drar iväg.</li>'
      + '<li><b>Snappy</b> – snabb rörelse mellan lugna poser; ger energi.</li>'
      + '<li><b>Frame / fps</b> – en bildruta / bildrutor per sekund. 24, 25 eller 30 är vanligt.</li>'
      + '<li><b>On ones / on twos</b> – en ny pose varje frame, eller varannan (mer tecknad känsla).</li>'
      + '<li><b>Trimma</b> – klippa bort början eller slutet.</li>'
      + '<li><b>Retime</b> – göra rörelsen långsammare eller snabbare (skriv ”långsammare” / ”snabbare”).</li>'
      + '</ul><h4>Posing – hur det ser ut</h4><ul class="gloss">'
      + '<li><b>Line of action</b> – en tänkt linje genom hela kroppen, gärna en mjuk C- eller S-kurva. En tydlig linje gör posen läsbar och dynamisk.</li>'
      + '<li><b>Silhouette</b> – posen ska gå att läsa som svart skugga: armar och ben fria från kroppen.</li>'
      + '<li><b>Weight / balance</b> – kroppen ska se ut att bära sin vikt; tyngdpunkten över stödfoten.</li>'
      + '<li><b>Center of gravity</b> – tyngdpunkten, ungefär vid höften.</li>'
      + '<li><b>Contrapposto</b> – vikten på ett ben: höften lutar ena vägen, axlarna den andra.</li>'
      + '<li><b>Twinning</b> – när båda sidor gör exakt samma sak; ser stelt ut och bör undvikas.</li>'
      + '<li><b>Arcs</b> – naturliga rörelser går i bågar, inte raka linjer.</li>'
      + '<li><b>Exaggeration</b> – förstärka posen eller rörelsen för tydlighet. Skriv t.ex. ”överdriv 30 %”; ”dämpa” gör tvärtom.</li>'
      + '<li><b>Squash &amp; stretch</b> – tryckas ihop och sträckas ut; ger tyngd och elasticitet. Appen trycker ihop kroppsdelen när den tar sats och när rörelsen landar, och sträcker ut den när det går som fortast. Skriv ”squash och stretch”, eller bara ”squash” / ”stretch”.</li>'
      + '<li><b>Secondary action</b> – en mindre rörelse som stöder huvudrörelsen, t.ex. huvudet som följer med i ett kast.</li>'
      + '<li><b>Staging</b> – hur posen visas för kameran så att den syns tydligt.</li>'
      + '<li><b>Appeal</b> – att figuren är intressant att titta på.</li>'
      + '<li><b>Foot plant</b> – foten står still i marken medan den bär vikt.</li>'
      + '<li><b>Root motion</b> – hela figurens förflyttning, via höften.</li>'
      + '</ul><h4>Så skriver du i AI-animation</h4>{aiTerms}{aiStrength}',
    introTitle: 'Fånga en rörelse',
    introBody: 'Välj läge: kroppen – med händer och fingrar – eller ansiktet. Ställ telefonen stadigt så att det du vill fånga syns och tryck på Spela in. Allt räknas ut i telefonen – ingen video lämnar enheten.',
    camFront: 'Frontkamera', camBack: 'Bakre kamera', camFrontL: 'Front', camBackL: 'Bak', camera: 'Kamera',
    camOn: 'Starta kamera', camOff: 'Stäng kamera', flip: 'Vänd kamera',
    record: 'Spela in', stop: 'Stoppa', importVideo: 'Importera video', sample: 'Prova exempel',
    quality: 'Tracking', qLite: 'Snabb', qFull: 'Standard', qHeavy: 'Noggrann',
    countdown: 'Nedräkning', off: 'Av',
    loadingModel: 'Laddar tracking-modellen…', modelFail: 'Kunde inte ladda trackingen. Kontrollera internetanslutningen och försök igen.',
    camFail: 'Kameran gick inte att starta. Ge appen tillgång till kameran och försök igen.',
    camTitle: 'Kameran',
    camDenied: 'Appen har inte fått använda kameran. Så här tillåter du den:<br><br><b>I Chrome:</b> tryck på ikonen till vänster om adressen (hänglåset/reglagen) → <b>Behörigheter</b> → <b>Kamera</b> → <b>Tillåt</b>. Ladda sedan om sidan.<br><br><b>I den installerade appen:</b> håll fingret på Gestus-ikonen → <b>Appinfo</b> → <b>Behörigheter</b> → <b>Kamera</b> → <b>Tillåt</b>.<br><br>Fungerar det ändå inte: kontrollera att Chrome själv får använda kameran (telefonens <b>Inställningar → Appar → Chrome → Behörigheter → Kamera</b>).<br><br><b>iPhone:</b> Inställningar → Safari (eller Chrome) → Kamera → Tillåt.',
    camBusy: 'Kameran används just nu av en annan app eller flik. Stäng den och tryck på Kamera igen.',
    camNone: 'Telefonen hittade ingen kamera att använda. Prova den andra kameran med knappen i bildens hörn.',
    noBody: 'Ingen kropp syns', bodyOk: 'Kroppen syns',
    analysing: 'Analyserar video', cancel: 'Avbryt',
    tooShort: 'Inspelningen blev för kort, eller ingen kropp syntes.',
    take: 'Tagning', name: 'Namn', smoothing: 'Smoothing', fps: 'fps',
    rootXZ: 'Root motion i sidled', rootY: 'Root motion i höjdled (hopp)', plant: 'Foot plant (fötterna låses mot golvet när de står still)',
    exportUnity: 'Exportera till Unity', exportBvh: 'Exportera BVH (Blender)',
    delete: 'Radera', confirmDelete: 'Radera tagningen?',
    library: 'Dina sparade tagningar', empty: 'Inga tagningar ännu.', frames: 'frames',
    unityTitle: 'Så kommer rörelsen in i Unity',
    unity1: 'Ladda ner importskriptet och lägg det i en mapp som heter Editor i ditt Unity-projekt (t.ex. Assets/Gestus/Editor/).',
    unity2: 'Exportera din tagning till Unity och lägg .json-filen i Assets.',
    unity3: 'Öppna Tools → Gestus → Import motion, välj filen och din figur och tryck Create animation.',
    unity4: 'Du får en .anim-fil som fungerar på alla Humanoid-figurer.',
    downloadScript: 'Ladda ner GestusImporter.cs',
    tips: 'Tips för bra inspelning', tip1: 'Hela kroppen i bild, från huvud till fötter.', tip2: 'Jämnt ljus och kläder som syns mot bakgrunden.', tip3: 'Stå still en sekund i början och slutet.', tip4: 'Rörelser rakt mot kameran blir osäkrare än i sidled.',
    privacy: 'All analys sker i din telefon. Video och rörelser sparas bara på den här enheten.',
    play: 'Spela', pause: 'Paus', resetView: 'Återställ vy', points: 'Visa tracking-punkter',
    modeBody: 'Body Mode', modeFace: 'Face Mode', faceOk: 'Ansiktet syns', noFace: 'Inget ansikte syns', faceTake: 'Ansikte',
    swapLR: 'Byt vänster/höger', exportCsv: 'Exportera CSV (Blender)', exportVideo: 'Exportera film (MP4)', videoRec: 'Gör film… {p} %', videoWebm: 'Din webbläsare kan bara spara film som WebM. Den går att öppna i de flesta spelare och klippprogram.', videoFail: 'Det gick inte att göra en film i den här webbläsaren.',
    faceHint: '51 uttryck med ARKit-namn (blinkningar, leenden, ögonbryn, käke …). Om ögon eller mungipor hamnar på fel sida på din figur: bocka i Byt vänster/höger.',
    unityFace: 'Ansiktstagningar blir blendshape-kurvor. Din figur behöver blendshapes med ARKit-namn (t.ex. eyeBlinkLeft, jawOpen) – vanligt i VRoid, Ready Player Me, Character Creator och många Blender-riggar.',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Händerna syns', noHands: 'Inga händer syns', handsTake: 'Händer', upperTake: 'Överkropp',
    unityHands: 'Händer och fingrar följer med i klippet om din figur har fingerben i sin Humanoid-avatar. Vill du bara använda armar eller händer: lägg klippet på ett eget lager i Animatorn med en Avatar Mask.',
    blenderTitle: 'Så kommer rörelsen in i Blender',
    blender1: 'Kropp: exportera BVH och välj File → Import → Motion Capture (.bvh) i Blender.',
    blender2: 'Ansikte: ladda ner tillägget nedan och installera det under Edit → Preferences → Add-ons → Install.',
    blender3: 'Markera din figur (den behöver shape keys med ARKit-namn, t.ex. eyeBlinkLeft, jawOpen) och välj File → Import → Gestus Face CSV.',
    downloadBlender: 'Ladda ner Blender-tillägget',
    pickHint: 'Dra en led för att flytta den – tryck för att välja', falloffShort: 'Falloff', noJoint: '— Välj led —',
    moveKey: 'Flytta nyckelposition', oneBack: '◀ 1 frame', oneFwd: '1 frame ▶',
    rotoNoBody: 'Ingen kropp hittades i filmen – riggen står still så att du kan posera den för hand mot filmen.',
    roto: 'Rotoskopera video', refVideo: 'Visa referensvideo', refOpacity: 'Referensvideo, synlighet',
    rotoHint: 'Filmen trackas automatiskt och spelas bakom riggen i takt med tidslinjen. Rätta det som blev fel genom att posera lederna i keyframes. Två fingrar flyttar och zoomar vyn. Välj Höft för att flytta hela kroppen.',
    moveX: 'Sida cm', moveY: 'Höjd cm', moveZ: 'Djup cm',
    markers: 'Markörer och tracking', markShow: 'Visa markörer', markHide: 'Dölj markörer', markTrack: 'Tracka härifrån',
    markApply: 'Använd på riggen', markReset: 'Rensa markörer',
    markerHint: 'Visa markörerna och dra dem till rätt ställe på filmen: huvud, axlar, armbågar, händer, höfter, knän och fötter. Tryck Tracka härifrån så följer de bilden framåt och bakåt i filmen. Halkar en markör: spola dit, dra den rätt och tracka igen därifrån – dina rättningar ligger kvar. Tryck sist Använd på riggen.',
    markTracking: 'Trackar markörer', markDone: 'Trackat till slutet', markApplied: 'Riggen följer nu dina markörer. Tidigare keyframes nollställdes.',
    markNames: { head: 'Huvud', lShoulder: 'V axel', rShoulder: 'H axel', lElbow: 'V armbåge', rElbow: 'H armbåge', lHand: 'V hand', rHand: 'H hand', lHip: 'V höft', rHip: 'H höft', lKnee: 'V knä', rKnee: 'H knä', lFoot: 'V fot', rFoot: 'H fot' },
    lockView: 'Lås riggen mot filmen (zooma och flytta båda)', viewLocked: 'Filmen och riggen zoomas tillsammans', viewUnlocked: 'Nyp och flytta för att passa in riggen mot filmen',
    tapJoint: 'Tryck på en led i bilden',
    stretchToggle: 'Växla mellan fast längd och squash & stretch', fixedMode: 'Fast', stretchMode: 'Squash & stretch', lengthShort: 'Längd %',
    stretchOn: 'Squash & stretch: benbiten töjs eller trycks ihop när du drar en led', stretchOff: 'Fast längd: armar och ben böjs när du drar en led',
    menu: 'Meny', camSettings: 'Kamerainställningar', camera: 'Kamera', camFront: 'Framåt (selfie)', camBack: 'Bakåt', camFps: 'Bildfrekvens (fps)', language: 'Språk',
    rotoTitle: 'Rotoskopering', importHint: 'Filmen spelas bakom riggen. Du kan släcka och tända den med 🎞.',
    settings: 'Inställningar', rotoImport: 'Rotoskopering / import', rigType: 'Rigg', rig3d: '3D-rigg', rig2d: '2D-rigg (platt, i lager)',
    rotoFilm: 'Filma med kameran', rotoCamReady: 'Kameran är redo – tryck på den röda knappen. Filmen sparas och läggs bakom riggen.',
    rotoExplain: 'Importera en video, så trackas den och appen gör en 3D-rigg av den. Sedan lägger du själv riggen rätt i keyframes och med markörer. Vill du filma själv gör du det med Kamera – det är vanlig motion capture.',
    keyPositions: 'Nyckelpositioner', animation: 'Animation', mRoto: 'Importera film', mRig: 'Importera rigg',
    undo: 'Ångra', trimIn: 'Trimma början här', trimOut: 'Trimma slutet här', timing: 'Timing',
    timingHint: 'Sätt nyckelpositioner och dra dem i tidslinjen för att sträcka ut eller trycka ihop rörelsen mellan dem. Hold fryser rörelsen här.',
    addKey: '+ Nyckelposition', hold: 'Hold (frames)', slower: 'Långsammare', faster: 'Snabbare', resetTiming: 'Återställ timing',
    key: 'Nyckelposition', ease: 'Easing fram till hit', easeLinear: 'Linjär', easeIn: 'Ease in', easeOut: 'Ease out', easeInOut: 'Ease in-out',
    joints: 'Leder och keyframes', jointHint: 'Välj en led och vrid den med reglagen. Ändringen blir en keyframe på den här framen och tonas mjukt in och ut.',
    closeJoint: 'Stäng', joint: 'Led', falloff: 'Falloff (frames)', prevKey: '◀ Keyframe', nextKey: 'Keyframe ▶', delKeyHere: 'Ta bort keyframe',
    locks: 'Lås händer och fötter', lockHint: 'Spola till där låset ska börja, tryck Lås från här, spola till slutet och tryck Lås till här. Handen eller foten står då still under tiden.',
    lockFrom: 'Lås från här', lockTo: 'Lås till här',
    treadmill: 'Inspelad på treadmill/gåband', treadOff: 'Nej', treadFwd: 'Ja – gör om till gång framåt', treadPlace: 'Ja – gå på stället', beltSpeed: 'Bandets hastighet km/h (tomt = mät automatiskt)', measured: 'Uppmätt',
    keepTake: 'Spara tagning', save: 'Spara', discard: 'Släng',
    saved: 'Sparad', soon: '',
    faceSec: 'Ansikte (från Face Mode)', faceSecHint: 'Lägg en sparad Face-tagning på skelettets huvud. Ansiktet följer kroppens timing, och du skjuter det fram eller tillbaka tills uttrycken hamnar rätt.',
    faceTakeSel: 'Face-tagning', faceNoneSel: '— Inget ansikte —', faceOffset: 'Ansiktet börjar vid', faceHere: 'Starta ansiktet här', expFaceUnity: 'Ansiktet → Unity', expFaceCsv: 'Ansiktet → CSV (Blender)',
    faceMissing: 'Face-tagningen finns inte längre bland dina sparade tagningar.', faceNoSaved: 'Spara först en tagning i Face Mode.',
    charFacing: 'Framsida', facingAuto: 'Automatisk', facingFront: 'Mot +Z (glTF-standard)', facingBack: 'Mot −Z (vänd 180°)',
    rootScale: 'Root motion', rootScaleHint: '100 % = figuren förflyttar sig lika långt som du, skalat efter figurens storlek. 0 % = in place: figuren står kvar på samma ställe.',
    boneMapping: 'Bone mapping (retargeting)', boneMappingHint: 'Vilket ben i figurens rigg som följer varje led. Appen väljer själv utifrån namnen – ändra här om något blev fel. Röda leder saknar ben.',
    mapReset: 'Återställ automatisk bone mapping', mapNone: '— inget ben —',
    gCharT: 'Din egen figur – riggar från Tripo, Meshy och Mixamo',
    gChar: '<p>Du kan ladda in en egen <b>riggad</b> figur och göra mocap och animation direkt på den. Rörelsen läggs på figurens egen rigg (retargeting), så det du ser är exakt det du exporterar.</p><ol>'
      + '<li><b>Gör figuren</b> i t.ex. Tripo, Meshy eller Mixamo och låt den auto-riggas. Exportera som <b>GLB</b>. Figuren bör stå i T-pose eller A-pose och ha ett vanligt humanoid-skelett.</li>'
      + '<li><b>Ladda in den:</b> ••• på tidslinjen → Importera rigg → Ladda in figur (GLB). Appen visar hur många av de 17 huvudlederna den hittade. Figuren sparas i telefonen och finns kvar nästa gång.</li>'
      + '<li><b>Kontrollera bone mapping.</b> Står det färre än 17 leder, eller rör sig en arm eller ett ben konstigt: öppna Bone mapping (retargeting) och välj rätt ben för varje led.</li>'
      + '<li><b>Framsida:</b> appen känner själv av om figuren är vänd mot +Z eller −Z. Rör sig figuren spegelvänt eller baklänges, välj framsida manuellt.</li>'
      + '<li><b>Root motion:</b> 100 % låter figuren förflytta sig som du. 0 % ger en animation in place, t.ex. för gång i ett spel där figuren styrs av spelkoden.</li>'
      + '<li><b>Spela in eller öppna en tagning</b> och välj Figur → Min figur. Dra i figurens leder precis som i skelettet: det blir keyframes som vanligt. Skelettet ovanpå figuren kan stängas av under Din figur.</li>'
      + '<li><b>Exportera GLB (din figur)</b> ger figuren med animationen inbakad. Blender öppnar den direkt (File → Import → glTF 2.0). I Unity behövs gratispaketet glTFast – eller använd Exportera till Unity, som ger en Humanoid-animation som passar alla Humanoid-figurer.</li></ol>'
      + '<h4>Bra att veta</h4><ul>'
      + '<li>Proportionerna följer figuren: rörelsen skalas efter figurens höfthöjd.</li>'
      + '<li>Ben som kameran inte ser – svans, kappa, hår, vridben i armarna – står kvar i vilopose. Animera dem i Blender eller Unity.</li>'
      + '<li>Fingrar och ansiktsuttryck (blendshapes) styr ännu inte den egna figuren.</li>'
      + '<li>Bara GLB stöds, inte FBX eller VRM. Konvertera i Blender vid behov.</li>'
      + '</ul>',
    myChar: 'Importerad rigg', myCharHint: 'Ladda in en riggad figur som GLB, t.ex. från Tripo, Meshy eller Mixamo. Rörelsen läggs direkt på figurens egen rigg, och du kan exportera den som GLB med animationen i.',
    charLoad: 'Ladda in figur (GLB)', charDelete: 'Ta bort figuren', charSkeleton: 'Visa skelettet över figuren', styleChar: 'Egen rigg',
    charLoaded: 'Figuren är inladdad', charFound: 'leder hittade', charNone: 'Ingen figur inladdad.', charFail: 'Kunde inte läsa figuren. Är det en riggad GLB-fil?', charNoRig: 'Hittade ingen rigg i filen – figuren behöver ett skelett.',
    exportGlb: 'Exportera GLB (din figur)', noWebgl: 'Telefonen kan inte visa 3D-figurer (WebGL2 saknas).',
    guideTitle: 'Manual',
    guideIntro: 'Fem korta guider: spela in en rörelse, animera den, använda din egen figur, rotoskopera en film och få in rörelsen i Unity och Blender.',
    gMocap: '<p><b>Motion capture</b> betyder att kameran ser hur du rör dig och gör om det till en rigg – ett digitalt skelett som en figur i Unity eller Blender kan följa.</p><ol>'
      + '<li><b>Välj läge</b> med ikonerna: kropp eller ansikte. Kroppen följer även händer och fingrar. Vill du bara se hur det fungerar först? Tryck Prova exempel.</li>'
      + '<li><b>Ställ telefonerna stadigt</b>, gärna lutade mot något. För hela kroppen behövs ungefär 2–3 meter avstånd så att du syns från huvud till fötter. Jämnt ljus och kläder som syns mot bakgrunden ger bäst resultat.'
      + '<p class="note"><b>Två kameror ger bäst djup.</b> Med en kamera gissar appen hur långt fram eller bak armar och ben är. Med två telefoner ser den det på riktigt. Så här gör du:</p><ul class="note-list">'
      + '<li><b>Vinkeln:</b> ställ den andra telefonen från sidan. Bäst är rät vinkel, 90 grader, som x- och z-axeln sett uppifrån. Får det inte plats går det bra snett också, t.ex. 45 eller 60 grader – appen räknar själv ut vinkeln mellan kamerorna och räknar rätt för den. Under ungefär 25 grader ser den andra kameran nästan inget djup.</li>'
      + '<li><b>Vänster eller höger sida:</b> spelar ingen roll. Appen räknar själv ut vilken sida kameran står på.</li>'
      + '<li><b>Höjd:</b> ställ båda kamerorna ungefär lika högt, gärna i höft- eller brösthöjd, och se till att hela kroppen syns i båda.</li>'
      + '<li><b>Avstånd:</b> spelar ingen roll, och telefonerna behöver inte vara lika långt bort.</li>'
      + '<li><b>Samtidigt:</b> båda måste filma samma rörelse samtidigt. Klappa gärna händerna en gång i början för att få en gemensam referenspunkt för båda kamerorna. Appen synkar filmerna själv, men de behöver överlappa.</li>'
      + '<li><b>Sedan:</b> spela in med Gestus på den främre telefonen, öppna tagningen, välj <b>Importera kamera 2</b> under ••• på tidslinjen, tryck <b>Importera andra kameran</b> och välj filmen från den andra telefonen. Det fungerar lika bra om den främre filmen också är importerad.</li></ul></li>'
      + '<li><b>Tryck på Kamera</b> under bilden. Byt mellan frontkameran och den bakre kameran med knappen nere i högra hörnet av bilden. Vänta tills det står att kroppen eller ansiktet syns. Prickarna i bilden visar vad appen följer.</li>'
      + '<li><b>Håller du något?</b> Välj det under <i>Redskap i handen</i> under bilden – svärd, racket, klubba med mera. Redskapet följer handen i tagningen och kan ändras senare under Inställningar.</li>'
      + '<li><b>Tryck på den röda knappen</b> i bildens högra hörn. Under nedräkningen hinner du ställa dig på plats. Stå still en sekund, gör rörelsen och stå still igen. En tagning kan vara högst 60 sekunder.</li>'
      + '<li><b>Tryck på den röda knappen igen</b> för att stoppa. Appen räknar ut rörelsen och visar den på riggen.</li>'
      + '<li><b>Spara eller släng.</b> Bara det du sparar hamnar i Dina sparade tagningar.</li></ol>'
      + '<h4>Gå på stället – treadmill (gåband)</h4><p>Vill du ha en figur som går eller springer på stället, som du sedan lägger mot en bakgrund som rör sig (som i ett spel eller en scrollande film)? Gå på ett gåband och filma från sidan eller framifrån. Under <b>Inställningar</b> (••• på tidslinjen) väljer du vid <b>Inspelad på treadmill/gåband</b> om figuren ska gå framåt eller gå på stället.</p>'
      + '<p class="muted small">Kort är bra: en rörelse per tagning är lättare att rätta och återanvända än en lång film.</p>',
    gAnim: '<p>Inspelningen är din <b>råanimation</b>. Nu gör du den till din egen: rätta det som blev fel, förstärk det som ska synas och ändra timingen.</p><ol>'
      + '<li><b>AI-animation eller Animera för hand.</b> Under ••• på tidslinjen väljer du hur du vill arbeta. I <i>Animera för hand</i> sätter du keys och drar i leder. I <i>AI-animation</i> skriver du vad som ska hända, t.ex. ”höger arm anticipation follow-through” eller ”hold 0,5 s”, så gör appen keysen åt dig. Se <a href="#gGloss" class="gloss-link">Ordlista – animationstermer</a> för vad som går att skriva.</li>'
      + '<li><b>Titta igenom.</b> ▷ spelar, ‖ pausar och □ går tillbaka till början. ◂ och ▸ stegar en frame i taget. Dra i tidslinjen för att spola – sekunderna står ovanför. Ett finger snurrar vyn, två fingrar zoomar och flyttar. ⟲ återställer vyn.</li>'
      + '<li><b>Zooma i tidslinjen.</b> Nyp med två fingrar på tidslinjen – du behöver inte trycka på den först, och riggen rör sig inte medan du nyper. Dra isär fingrarna för att zooma in: då syns varje frame som en ljus linje med framenummer. Nyp ihop för att se hela tagningen igen.</li>'
      + '<li><b>Rätta en led.</b> Pausa på rätt frame och tryck på leden i bilden – namnet, t.ex. Höger axelled, visas under bilden. Dra leden dit du vill, eller vrid med reglagen X, Y och Z.</li>'
      + '<li><b>Det blir en keyframe.</b> Ändringen sparas som en prick i tidslinjen och tonas mjukt in och ut. <i>Falloff</i> bestämmer över hur många frames.</li>'
      + '<li><b>Tryck på en keyframe eller nyckelposition i tidslinjen</b> så kommer en halvcirkel med val upp runt den: radera, kopiera, klistra in och flytta en frame åt vänster eller höger. Du kan också dra den längs tidslinjen. Kopiera en pose och klistra in den på en annan nyckel – bra för loopar och för att hålla en pose.</li>'
      + '<li><b>Fast eller squash &amp; stretch.</b> Fast håller armar och ben lika långa. Squash &amp; stretch låter dem töjas och tryckas ihop – bra för tecknad, överdriven rörelse.</li>'
      + '<li><b>Flytta hela kroppen</b> genom att välja höften och dra, eller med reglagen Sida, Höjd och Djup.</li>'
      + '<li><b>Ändra timingen</b> under Nyckelpositioner. Sätt + Nyckelposition på viktiga ögonblick, t.ex. där kastet släpps, och dra dem i tidslinjen: rörelsen mellan dem sträcks ut eller trycks ihop. Välj Easing (ease in, ease out) för mjuk start och inbromsning, och Hold för en paus.</li>'
      + '<li><b>Lås händer och fötter</b> när de ska stå still, t.ex. en hand mot ett bord eller en fot i marken.</li>'
      + '<li><b>Ge figuren ett redskap.</b> Under Redskap i tagningens inställningar väljer du stav, svärd, golfklubba, slagträ eller racket och vilken hand som håller det. Dra i redskapets spets för att vinkla det.</li>'
      + '<li><b>Figur:</b> Streckgubbe är den vanliga riggen. Detaljerad visar en figur med kropp och huvud. <b>Din egen figur:</b> ladda in en riggad GLB, t.ex. från Tripo, Meshy eller Mixamo, under ••• på tidslinjen → Importera rigg. Rörelsen läggs då direkt på figurens egen rigg, och du drar i figurens leder precis som i skelettet.</li>'
      + '<li><b>Lägg till ansiktet från Face Mode.</b> Spela in ansiktet i Face Mode och spara tagningen – gärna samtidigt som kroppen, med en andra telefon riktad mot ansiktet. Öppna sedan Body-tagningen, gå till <i>Animation → Ansikte (från Face Mode)</i> och välj Face-tagningen. Skelettets huvud får då ansiktsuttrycken, blinkningarna och blicken.'
      + '<br><b>Synka:</b> spela upp och leta efter ett tydligt ögonblick, t.ex. en klapp eller en blinkning. Stega med ◀ 1 frame / 1 frame ▶ (eller 10 frames åt gången) tills ansiktet hamnar rätt. <i>Starta ansiktet här</i> lägger ansiktets början på den frame du står på.'
      + '<br>Ansiktet följer kroppens timing: Hold och ändrade nyckelpositioner flyttar ansiktet också. Ändringar du gör i Face-tagningen syns här nästa gång du öppnar Body-tagningen. Exportera ansiktet synkat med <i>Ansiktet → Unity</i> eller <i>Ansiktet → CSV (Blender)</i> – det får samma fps och antal frames som kroppen.</li>'
      + '<li><b>Ångra</b> med ↶ om något blev fel.</li>'
      + '<li><b>Exportera</b> – se guiden <i>Få in rörelsen i Unity och Blender</i>.</li></ol>'
      + '<p class="muted small">Animatörstips: sätt inte för många keyframes. Rätta de viktigaste poserna först och låt inspelningen sköta resten.</p>',
    gRoto: '<p><b>Rotoskopering</b> betyder att du lägger riggen över en film och ser till att den följer personen. Det fungerar precis likadant om du filmar själv i appen eller importerar en video.</p><ol>'
      + '<li><b>Öppna ••• på tidslinjen → Rotoskopering.</b></li>'
      + '<li><b>Filma eller importera.</b> Filma med kameran startar kameran: tryck på den röda knappen för att spela in och tryck igen för att stoppa. Importera video  låter dig välja en film från telefonen. Högst 60 sekunder används.</li>'
      + '<li><b>Appen trackar filmen</b> och lägger riggen ovanpå. 🎞 tänder och släcker filmen bakom riggen.</li>'
      + '<li><b>Passa in.</b> Nyp och dra för att zooma och flytta så att riggen ligger över personen. 🔗 låser riggen mot filmen så att de zoomas tillsammans.</li>'
      + '<li><b>Sätt egna markörer</b> för bäst resultat. Under Markörer och tracking: tryck Visa markörer och dra dem till huvud, axlar, armbågar, händer, höfter, knän och fötter. Tryck Tracka härifrån så följer de filmen. Halkar en markör: spola dit, dra den rätt och tracka igen. Tryck sist Använd på riggen.</li>'
      + '<li><b>Finjustera</b> enskilda leder i keyframes precis som i guiden <i>Animera det du har spelat in</i>.</li></ol>'
      + '<p class="muted small">Hittar appen ingen person i filmen står riggen still, och du poserar den själv mot filmen frame för frame – klassisk rotoskopering.</p>',
    gExportT: 'Få in rörelsen i Unity och Blender',
    gExportIntro: 'Exportknapparna finns längst ner i tagningens inställningar. Kropp (med händer och fingrar) och ansikte kan gå till Unity. Kroppen kan gå till Blender som BVH – även redskap. Har du laddat in en egen figur kan du exportera den som GLB med animationen i: Blender öppnar den direkt, och Unity läser den med Unitys gratispaket glTFast.',
    mBody: 'Kropps\u00ADläge', mUpper: 'Upper body', mHands: 'Hand', mFace: 'Ansikts\u00ADläge',
    figStyle: 'Figur', styleDetailed: 'Detaljerad', styleStick: 'Streckgubbe',
    prop: 'Redskap', propNone: 'Inget', propStick: 'Stav', propSword: 'Långsvärd', propGolf: 'Golfklubba', propBat: 'Slagträ', propRacket: 'Tennisracket', propKatana: 'Katana', propRapier: 'Värja', propDagger: 'Dolk', propBadminton: 'Badmintonracket', propPingpong: 'Pingisracket', propHockey: 'Hockeyklubba', propSpear: 'Spjut', propAxe: 'Yxa', propGSwords: 'Svärd', propGRackets: 'Racketar', propGOther: 'Klubbor och annat', camProp: 'Redskap i handen', propHand: 'I handen', rightHand: 'Höger', leftHand: 'Vänster',
    sideTitle: 'Importera kamera 2', sideOff: 'Ta bort', sideRemoved: 'Kamera 2 är borttagen – djupet räknas från en kamera igen.',
    side2How: '<p>Med en andra telefon från sidan får rörelsen riktigt djup – hur långt fram och bak armar och ben rör sig. Så gör du:</p><ol>'
      + '<li><b>Ställ upp två telefoner.</b> Den ena framifrån, den andra från sidan, helst 60–90° från den första. Samma höjd, ungefär i höftnivå, och hela kroppen i bild i båda.</li>'
      + '<li><b>Starta båda.</b> Spela in med Gestus på den främre telefonen och filma med den vanliga kameran på den andra. Klappa gärna händerna en gång i början – det blir en gemensam referenspunkt för båda kamerorna.</li>'
      + '<li><b>Spara tagningen</b> i Gestus och för över filmen från sidotelefonen till den här telefonen.</li>'
      + '<li><b>Välj filmen</b> när filväljaren öppnas. Appen synkar tiden med hjälp av klappen, räknar ut vinkeln mellan kamerorna och tar djupet från sidofilmen.</li></ol>'
      + '<p class="muted small">Det fungerar lika bra om den främre filmen är importerad. Står kamerorna närmare än ca 25° från varandra blir djupet osäkert. Med <i>Ta bort</i> går du tillbaka till en kamera.</p>',
    addSide: 'Importera andra kameran', addSideHint: 'Har du filmat samma rörelse samtidigt med en andra telefon från sidan (helst 60–90°)? Välj den filmen så tar appen djupet från den.',
    sideAnalysing: 'Analyserar sidovyn', sideDone: 'Sidovyn är tillagd. Kamerorna står ca {a}° från varandra, och djupet kommer nu från den andra kameran.', sideNarrow: 'Kamerorna står bara ca {a}° från varandra – då ser den andra kameran nästan inget djup. Ställ den mer från sidan, helst 60–90°.', sideFail: 'Kunde inte synka sidovyn med tagningen. Filmade båda kamerorna samma rörelse samtidigt?', sideOn: 'Två kameror används',
    maxLen: 'Max 60 sekunder – inspelningen stoppades.', maxImport: 'Bara de första 60 sekunderna av filmen används.',
    feedback: '✉ Hittat ett fel eller har en idé?', feedbackHint: 'Hittat ett fel eller har en idé? Mejla fablerfakta@proton.me.',
    kmDelete: 'Radera', kmCopy: 'Kopiera', kmPaste: 'Klistra in', copied: 'Posen är kopierad', pasted: 'Posen är inklistrad', frameBack: 'En frame bakåt', frameFwd: 'En frame framåt',
    gMocapT: 'Spela in motion capture',
    gAnimT: 'Animera',
    gRotoT: 'Rotoskopera importerad video',
  },
  en: {
    tagline: 'Expressive motion capture in your pocket', taglineTop: 'Expressive motion capture<br>in your pocket',
    introSub: 'Five short guides – tap a step to read more.',
    i1T: 'Record motion capture', i1D: 'The body or the face – with your phone camera.',
    i2T: 'Animate what you recorded', i2D: 'AI animation or by hand – joints, keyframes, timing and glossary.',
    i3T: 'Rotoscope', i3D: 'Put the rig over an imported video.',
    i4T: 'Get the motion into Unity and Blender', i4D: 'Export as JSON, BVH, CSV or GLB.',
    i5T: 'Your own character', i5D: 'Load a rigged character (GLB) and animate it.',
    installApp: 'Download app', ok: 'OK',
    installIOS: 'Tap <b>Share</b> (the square with an arrow pointing up) at the bottom or top of the browser and choose <b>Add to Home Screen</b>. Gestus then sits among your apps.',
    installAndroid: 'Open the browser menu <b>⋮</b> and choose <b>Install app</b> or <b>Add to Home screen</b>. Gestus then sits among your apps.',
    installDesktop: 'Click the install icon in the address bar, or open the browser menu and choose <b>Install Gestus</b>.',
    installDone: 'Gestus is installed – you will find it among your apps.',
    mmMocap: 'Motion capture', mocapStart: 'Start the camera', mmAi: 'AI animation', mmHands: 'Hands on animation', mmSide: 'Import camera 2', mmRecord: 'Record MoCap', mmImportRig: 'Import rig', mmRoto: 'Rotoscoping', mmExport: 'Export rig', mmSave: 'Save', mmSettings: 'Settings', showHands: 'Show hands with fingers', more: 'More',
    takeSettings: 'Take settings', confirmLeave: 'The take is not saved. Leave it anyway?', savedAlready: 'The take is saved.',
    tabPrompt: 'Animate with AI prompt', tabHands: 'Hands on animation',
    promptHint: 'Write what should change – body part and animation principle. The change becomes ordinary keys you can adjust by hand, and ↶ undoes it.',
    promptPh: 'e.g. right arm anticipation follow-through', promptGo: 'Run',
    openGloss: 'Glossary – animation terms',
    promptEx: ['right arm anticipation follow-through', 'left arm overlap', 'whole body anticipation big', 'whole body squash and stretch', 'head follow-through small', 'line of action', 'exaggerate right arm 30 %', 'hold 0.5 s', 'ease in-out', 'slower'],
    promptDone: 'Done: {what}{part}. Drag the keys or undo with ↶ if you want to change it.',
    promptUnknown: 'I did not quite get that. Write a body part and a principle, e.g. “right arm anticipation” – see the Glossary for what works.',
    promptNoMove: 'I found no clear movement in the {part} to work with. Pick another body part or give a time, e.g. “at 1.5 s”.',
    promptBodyOnly: 'That principle works on the body (Body mode). In Face mode, timing works: hold, ease, slower and faster.',
    promptNoTake: 'Open a take or the example first.',
    opNames: { anticipation: 'anticipation', follow: 'follow-through', overlap: 'overlapping action', exaggerate: 'exaggeration', tonedown: 'toned down', squashStretch: 'squash & stretch', squash: 'squash', stretch: 'stretch', line: 'line of action', hold: 'hold', movingHold: 'moving hold', easeIn: 'ease in', easeOut: 'ease out', easeInOut: 'ease in-out', slower: 'slower', faster: 'faster' },
    partNames: { rightArm: 'right arm', leftArm: 'left arm', rightLeg: 'right leg', leftLeg: 'left leg', head: 'head', spine: 'back', body: 'whole body' },
    // what can be written in AI animation – shown both in the AI guide and in the glossary (one list, kept in step)
    aiTerms: ''
      + '<h4>What you can write</h4><ul class="gloss">'
      + '<li><b>Body part:</b> right arm, left arm, right leg, left leg, head, back, whole body. Without one the app picks the part that moves most.</li>'
      + '<li><b>Anticipation</b> – a small move the opposite way before the main move, like winding up.</li>'
      + '<li><b>Follow-through</b> – the movement carries on a little past the end pose and settles.</li>'
      + '<li><b>Overlap</b> – the hand trails the forearm and the forearm the upper arm, like a whip.</li>'
      + '<li><b>Squash and stretch</b> – the part squashes as it gathers itself and lands, and stretches at the fastest moment.</li>'
      + '<li><b>Exaggerate / tone down</b> – make the movement bigger or smaller, e.g. “exaggerate 30 %”.</li>'
      + '<li><b>Line of action</b> – bends the back so the body follows one clear line where the timeline is.</li>'
      + '<li><b>Timing:</b> hold (e.g. “hold 0.5 s”), moving hold, ease in, ease out, ease in-out, slower, faster.</li></ul>',
    aiStrength: ''
      + '<h4>Strength and time</h4><ul class="gloss">'
      + '<li><b>Strength:</b> write “small” or “big”, a number of frames (“8 frames”) or percent (“30 %”).</li>'
      + '<li><b>Time:</b> “at 1.5 s” or “between 1 and 2 s”. Without a time the app finds the biggest movement in the whole take.</li></ul>',
    gAiT: 'AI animation',
    gAi: '<p>With AI animation you write what should happen to the movement instead of setting keys and dragging joints yourself. The app turns what you write into ordinary keys that you can then adjust by hand.</p><ol>'
      + '<li><b>Open a take</b> or the example in Body mode.</li>'
      + '<li><b>Tap ••• on the timeline → AI animation.</b></li>'
      + '<li><b>Write a body part and an animation principle</b>, e.g. “right arm anticipation follow-through”, and tap <i>Run</i>. You can also tap one of the examples under the field.</li>'
      + '<li><b>Look at the result.</b> New keys show as dots on the timeline. Drag them or the joints to fine-tune, or undo with ↶.</li></ol>'
      + '{aiStrength}'
      + '<p class="note">Good to know: the app recognises animation terms and body parts in English and Swedish and works out keys from them – it does not understand free sentences. Squash and stretch, anticipation and the other principles work in Body mode; in Face mode only timing works. All terms are explained in <a href="#gGloss" class="gloss-link">Glossary – animation terms</a>.</p>',
    gGlossT: 'Glossary – animation terms',
    gGloss: '<p>Terms used in animation.</p>'
      + '<h4>Timing – when and how fast</h4><ul class="gloss">'
      + '<li><b>Keyframe / key</b> – a frame where you set a pose or a time. Everything between keys is calculated.</li>'
      + '<li><b>Key pose</b> – the main poses that tell the movement; the rest are in-betweens.</li>'
      + '<li><b>Breakdown</b> – the pose between two key poses that decides the path, e.g. an arc or a drag.</li>'
      + '<li><b>In-between / tween</b> – all frames between keys.</li>'
      + '<li><b>Timing</b> – how many frames a movement takes. Few = fast and hard, many = slow and heavy.</li>'
      + '<li><b>Spacing</b> – how far it moves each frame. Close = slow, wide = fast.</li>'
      + '<li><b>Ease in</b> – the movement starts slowly and speeds up (the curve name in the app and most programs).</li>'
      + '<li><b>Ease out</b> – the movement slows down towards the end.</li>'
      + '<li><b>Ease in-out</b> – soft start and soft end.</li>'
      + '<li><b>Slow in / slow out</b> – the classic principle: slow into a pose and slow out of it. “Slow in” = slow down (ease out in the app), “slow out” = speed up (ease in).</li>'
      + '<li><b>Linear</b> – same speed all the way, looks mechanical.</li>'
      + '<li><b>Hold</b> – the pose stays still for a while. Write e.g. “hold 0.5 s” or “hold 12 frames”.</li>'
      + '<li><b>Moving hold</b> – a hold that moves a little, so the character stays alive.</li>'
      + '<li><b>Anticipation</b> – a small move the opposite way before the main move, like winding up.</li>'
      + '<li><b>Follow-through</b> – after the move the body carries on a little past the end pose and settles.</li>'
      + '<li><b>Overshoot</b> – going past the target and coming back; part of follow-through.</li>'
      + '<li><b>Settle</b> – when the movement lands and calms down in the end pose.</li>'
      + '<li><b>Overlapping action</b> – parts move at different times: the hand comes after the forearm, like a whip.</li>'
      + '<li><b>Drag</b> – what trails behind, e.g. hand and head when the body pulls away.</li>'
      + '<li><b>Snappy</b> – fast moves between calm poses; gives energy.</li>'
      + '<li><b>Frame / fps</b> – one picture / pictures per second. 24, 25 or 30 is common.</li>'
      + '<li><b>On ones / on twos</b> – a new pose every frame, or every other (more hand-drawn feel).</li>'
      + '<li><b>Trim</b> – cut off the start or the end.</li>'
      + '<li><b>Retime</b> – make the movement slower or faster (write “slower” / “faster”).</li>'
      + '</ul><h4>Posing – how it looks</h4><ul class="gloss">'
      + '<li><b>Line of action</b> – an imagined line through the whole body, ideally a smooth C or S curve. A clear line makes the pose readable and dynamic.</li>'
      + '<li><b>Silhouette</b> – the pose should read as a black shadow: arms and legs clear of the body.</li>'
      + '<li><b>Weight / balance</b> – the body should look like it carries its weight; centre of gravity over the supporting foot.</li>'
      + '<li><b>Center of gravity</b> – the balance point, roughly at the hips.</li>'
      + '<li><b>Contrapposto</b> – weight on one leg: the hips tilt one way, the shoulders the other.</li>'
      + '<li><b>Twinning</b> – both sides doing exactly the same; looks stiff and is best avoided.</li>'
      + '<li><b>Arcs</b> – natural movement follows arcs, not straight lines.</li>'
      + '<li><b>Exaggeration</b> – push the pose or movement for clarity. Write e.g. “exaggerate 30 %”; “tone down” does the opposite.</li>'
      + '<li><b>Squash &amp; stretch</b> – squeezing and stretching; gives weight and elasticity. The app squashes the body part as it gathers itself and when the move lands, and stretches it at the fastest moment. Write “squash and stretch”, or just “squash” / “stretch”.</li>'
      + '<li><b>Secondary action</b> – a smaller movement supporting the main one, e.g. the head following a throw.</li>'
      + '<li><b>Staging</b> – presenting the pose to the camera so it reads clearly.</li>'
      + '<li><b>Appeal</b> – the character is interesting to watch.</li>'
      + '<li><b>Foot plant</b> – the foot stays still on the ground while it carries weight.</li>'
      + '<li><b>Root motion</b> – the whole character moving through space, via the hips.</li>'
      + '</ul><h4>Writing in AI animation</h4>{aiTerms}{aiStrength}',
    introTitle: 'Capture a motion',
    introBody: 'Pick a mode: the body – with hands and fingers – or the face. Put your phone somewhere steady so what you want to capture is visible and tap Record. Everything is computed on the phone – no video leaves the device.',
    camFront: 'Front camera', camBack: 'Back camera', camFrontL: 'Front', camBackL: 'Back', camera: 'Camera',
    camOn: 'Start camera', camOff: 'Stop camera', flip: 'Flip camera',
    record: 'Record', stop: 'Stop', importVideo: 'Import video', sample: 'Try example',
    quality: 'Tracking', qLite: 'Fast', qFull: 'Standard', qHeavy: 'Accurate',
    countdown: 'Countdown', off: 'Off',
    loadingModel: 'Loading tracking model…', modelFail: 'Could not load tracking. Check your internet connection and try again.',
    camFail: 'The camera could not start. Allow camera access and try again.',
    camTitle: 'The camera',
    camDenied: 'The app has not been allowed to use the camera. To allow it:<br><br><b>In Chrome:</b> tap the icon left of the address (lock/sliders) → <b>Permissions</b> → <b>Camera</b> → <b>Allow</b>. Then reload the page.<br><br><b>In the installed app:</b> hold the Gestus icon → <b>App info</b> → <b>Permissions</b> → <b>Camera</b> → <b>Allow</b>.<br><br>Still not working: check that Chrome itself may use the camera (the phone\'s <b>Settings → Apps → Chrome → Permissions → Camera</b>).<br><br><b>iPhone:</b> Settings → Safari (or Chrome) → Camera → Allow.',
    camBusy: 'The camera is being used by another app or tab. Close it and tap Camera again.',
    camNone: 'The phone found no camera to use. Try the other camera with the button in the corner of the picture.',
    noBody: 'No body visible', bodyOk: 'Body visible',
    analysing: 'Analysing video', cancel: 'Cancel',
    tooShort: 'The recording was too short, or no body was visible.',
    take: 'Take', name: 'Name', smoothing: 'Smoothing', fps: 'fps',
    rootXZ: 'Root motion sideways', rootY: 'Root motion up/down (jumps)', plant: 'Foot plant (feet lock to the floor while standing still)',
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
    swapLR: 'Swap left/right', exportCsv: 'Export CSV (Blender)', exportVideo: 'Export video (MP4)', videoRec: 'Making video… {p} %', videoWebm: 'Your browser can only save video as WebM. It opens in most players and editors.', videoFail: 'This browser cannot make a video.',
    faceHint: '51 expressions with ARKit names (blinks, smiles, brows, jaw …). If eyes or mouth corners end up on the wrong side of your character, tick Swap left/right.',
    unityFace: 'Face takes become blendshape curves. Your character needs blendshapes with ARKit names (e.g. eyeBlinkLeft, jawOpen) – common in VRoid, Ready Player Me, Character Creator and many Blender rigs.',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Hands visible', noHands: 'No hands visible', handsTake: 'Hands', upperTake: 'Upper body',
    unityHands: 'Hands and fingers come along in the clip if your character has finger bones in its Humanoid avatar. To use only the arms or hands: put the clip on its own Animator layer with an Avatar Mask.',
    blenderTitle: 'Getting the motion into Blender',
    blender1: 'Body: export BVH and choose File → Import → Motion Capture (.bvh) in Blender.',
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
    rotoFilm: 'Film with the camera', rotoCamReady: 'Camera ready – tap the red button. The video is kept and placed behind the rig.',
    rotoExplain: 'Import a video: it is tracked and the app makes a 3D rig from it. Then you put the rig right yourself with keyframes and markers. To film yourself, use Camera – that is ordinary motion capture.',
    keyPositions: 'Key positions', animation: 'Animation', mRoto: 'Import movie', mRig: 'Import rig',
    undo: 'Undo', trimIn: 'Trim start here', trimOut: 'Trim end here', timing: 'Timing',
    timingHint: 'Add time keys and drag them on the timeline to stretch or squash the motion between them. Hold pose freezes the motion here.',
    addKey: '+ Key position', hold: 'Hold (frames)', slower: 'Slower', faster: 'Faster', resetTiming: 'Reset timing',
    key: 'Key', ease: 'Easing into this key', easeLinear: 'Linear', easeIn: 'Ease in', easeOut: 'Ease out', easeInOut: 'Ease in-out',
    joints: 'Joints and keyframes', jointHint: 'Pick a joint and rotate it with the sliders. The change becomes a keyframe on this frame and blends smoothly in and out.',
    closeJoint: 'Close', joint: 'Joint', falloff: 'Falloff (frames)', prevKey: '◀ Keyframe', nextKey: 'Key ▶', delKeyHere: 'Delete key',
    locks: 'Lock hands and feet', lockHint: 'Scrub to where the lock should start, tap Lock from here, scrub to the end and tap Lock until here. The hand or foot then stays still.',
    lockFrom: 'Lock from here', lockTo: 'Lock until here',
    treadmill: 'Recorded on a treadmill', treadOff: 'No', treadFwd: 'Yes – turn into walking forward', treadPlace: 'Yes – walk on the spot', beltSpeed: 'Belt speed km/h (empty = measure automatically)', measured: 'Measured',
    keepTake: 'Save take', save: 'Save', discard: 'Discard',
    saved: 'Saved', soon: '',
    faceSec: 'Face (from Face Mode)', faceSecHint: 'Put a saved Face take on the skeleton\'s head. The face follows the body\'s timing, and you slide it forward or back until the expressions land right.',
    faceTakeSel: 'Face take', faceNoneSel: '— No face —', faceOffset: 'The face starts at', faceHere: 'Start the face here', expFaceUnity: 'Face → Unity', expFaceCsv: 'Face → CSV (Blender)',
    faceMissing: 'The Face take is no longer among your saved takes.', faceNoSaved: 'First save a take in Face Mode.',
    charFacing: 'Front', facingAuto: 'Automatic', facingFront: 'Towards +Z (glTF standard)', facingBack: 'Towards −Z (turn 180°)',
    rootScale: 'Root motion', rootScaleHint: '100 % = the character travels as far as you do, scaled to its size. 0 % = in place: the character stays on the spot.',
    boneMapping: 'Bone mapping (retargeting)', boneMappingHint: 'Which bone of the character\'s rig follows each joint. The app picks them from the names – change them here if something is wrong. Joints in red have no bone.',
    mapReset: 'Reset automatic bone mapping', mapNone: '— no bone —',
    gCharT: 'Your own character – rigs from Tripo, Meshy and Mixamo',
    gChar: '<p>You can load your own <b>rigged</b> character and do mocap and animation straight on it. The motion goes onto the character\'s own rig (retargeting), so what you see is exactly what you export.</p><ol>'
      + '<li><b>Make the character</b> in e.g. Tripo, Meshy or Mixamo and let it auto-rig. Export it as <b>GLB</b>. It should stand in T-pose or A-pose and have a normal humanoid skeleton.</li>'
      + '<li><b>Load it:</b> ••• on the timeline → Import rig → Load character (GLB). The app shows how many of the 17 main joints it found. The character is kept on the phone for next time.</li>'
      + '<li><b>Check the bone mapping.</b> If fewer than 17 joints were found, or an arm or leg moves oddly: open Bone mapping (retargeting) and pick the right bone for each joint.</li>'
      + '<li><b>Front:</b> the app detects whether the character faces +Z or −Z. If it moves mirrored or backwards, set the front by hand.</li>'
      + '<li><b>Root motion:</b> 100 % lets the character travel like you. 0 % gives an in-place animation, e.g. for a walk in a game where the game code moves the character.</li>'
      + '<li><b>Record or open a take</b> and pick Figure → My character. Drag the character\'s joints just like the skeleton: they become keyframes as usual. The skeleton on top of the character can be turned off under Your character.</li>'
      + '<li><b>Export GLB (your character)</b> gives the character with the animation baked in. Blender opens it directly (File → Import → glTF 2.0). Unity needs the free glTFast package – or use Export to Unity, which gives a Humanoid animation that fits every Humanoid character.</li></ol>'
      + '<h4>Good to know</h4><ul>'
      + '<li>Proportions follow the character: the motion is scaled to its hip height.</li>'
      + '<li>Bones the camera can\'t see – tail, cape, hair, twist bones in the arms – stay in the rest pose. Animate them in Blender or Unity.</li>'
      + '<li>Fingers and facial expressions (blendshapes) don\'t drive your own character yet.</li>'
      + '<li>Only GLB is supported, not FBX or VRM. Convert in Blender if needed.</li>'
      + '</ul>',
    myChar: 'Imported rig', myCharHint: 'Load a rigged character as GLB, e.g. from Tripo, Meshy or Mixamo. The motion goes straight onto the character\'s own rig, and you can export it as GLB with the animation in it.',
    charLoad: 'Load character (GLB)', charDelete: 'Remove character', charSkeleton: 'Show the skeleton on the character', styleChar: 'Own rig',
    charLoaded: 'Character loaded', charFound: 'joints found', charNone: 'No character loaded.', charFail: 'Could not read the character. Is it a rigged GLB file?', charNoRig: 'No rig found in the file – the character needs a skeleton.',
    exportGlb: 'Export GLB (your character)', noWebgl: 'This phone can\'t show 3D characters (no WebGL2).',
    guideTitle: 'Manual',
    guideIntro: 'Five short guides: record a motion, animate it, use your own character, rotoscope a video and get the motion into Unity and Blender.',
    gMocap: '<p><b>Motion capture</b> means the camera sees how you move and turns it into a rig – a digital skeleton that a character in Unity or Blender can follow.</p><ol>'
      + '<li><b>Choose a mode</b> with the icons: body or face. The body also follows the hands and fingers. Just want to see how it works first? Tap Try example.</li>'
      + '<li><b>Place the phones steadily</b>, ideally leaning against something. For the whole body you need about 2–3 metres so you are visible from head to feet. Even light and clothes that stand out from the background work best.'
      + '<p class="note"><b>Two cameras give the best depth.</b> With one camera the app guesses how far forward or back arms and legs are. With two phones it actually sees it. Here is how:</p><ul class="note-list">'
      + '<li><b>Angle:</b> put the second phone to the side. A right angle, 90 degrees, is best – like the x and z axes seen from above. If there is no room, an angle like 45 or 60 degrees works too – the app works out the angle between the cameras itself and calculates for it. Below about 25 degrees the second camera sees almost no depth.</li>'
      + '<li><b>Left or right side:</b> doesn\'t matter. The app works out which side the camera is on.</li>'
      + '<li><b>Height:</b> put both cameras at about the same height, ideally hip or chest height, and make sure the whole body is visible in both.</li>'
      + '<li><b>Distance:</b> doesn\'t matter, and the phones don\'t have to be equally far away.</li>'
      + '<li><b>At the same time:</b> both must film the same motion at the same time. Clap your hands once at the start to give both cameras a shared reference point. The app syncs the videos itself, but they need to overlap.</li>'
      + '<li><b>Then:</b> record with Gestus on the front phone, open the take, choose <b>Import camera 2</b> under ••• on the timeline, tap <b>Import second camera</b> and pick the video from the other phone. It works just as well if the front video was imported too.</li></ul></li>'
      + '<li><b>Tap Camera</b> below the picture. Switch between the front and back camera with the button in the bottom right corner of the picture. Wait until it says the body or face is visible. The dots in the picture show what the app follows.</li>'
      + '<li><b>Holding something?</b> Pick it under <i>Prop in hand</i> below the picture – sword, racket, club and more. The prop follows the hand in the take and can be changed later under Settings.</li>'
      + '<li><b>Tap the red button</b> in the right corner of the picture. The countdown gives you time to get in place. Stand still for a second, do the motion and stand still again. A take can be at most 60 seconds.</li>'
      + '<li><b>Tap the red button again</b> to stop. The app works out the motion and shows it on the rig.</li>'
      + '<li><b>Save or discard.</b> Only what you save ends up in Your saved takes.</li></ol>'
      + '<h4>Walking on the spot – treadmill</h4><p>Want a character that walks or runs on the spot, to put against a moving background (as in a game or a scrolling film)? Walk on a treadmill and film it from the side or the front. Under <b>Settings</b> (••• on the timeline), choose at <b>Recorded on a treadmill</b> whether the character walks forward or on the spot.</p>'
      + '<p class="muted small">Short is good: one motion per take is easier to fix and reuse than one long video.</p>',
    gAnim: '<p>The recording is your <b>raw animation</b>. Now make it your own: fix what went wrong, push what should read, and change the timing.</p><ol>'
      + '<li><b>AI animation or Hands on animation.</b> Under ••• on the timeline you choose how to work. In <i>Hands on animation</i> you set keys and drag joints. In <i>AI animation</i> you write what should happen, e.g. “right arm anticipation follow-through” or “hold 0.5 s”, and the app makes the keys for you. See <a href="#gGloss" class="gloss-link">Glossary – animation terms</a> for what you can write.</li>'
      + '<li><b>Watch it.</b> ▷ plays, ‖ pauses and □ goes back to the start. ◂ and ▸ step one frame at a time. Drag the timeline to scrub – the seconds are shown above it. One finger orbits the view, two fingers zoom and pan. ⟲ resets the view.</li>'
      + '<li><b>Zoom the timeline.</b> Pinch with two fingers on the timeline – no need to tap it first, and the rig stays still while you pinch. Spread your fingers to zoom in: each frame then shows as a light line with its frame number. Pinch together to see the whole take again.</li>'
      + '<li><b>Fix a joint.</b> Pause on the right frame and tap the joint in the picture – its name, e.g. Right shoulder, shows below the picture. Drag the joint where you want it, or turn it with the X, Y and Z sliders.</li>'
      + '<li><b>It becomes a keyframe.</b> The change is stored as a dot in the timeline and blends smoothly in and out. <i>Falloff</i> sets over how many frames.</li>'
      + '<li><b>Tap a key in the timeline</b> and a half circle of choices opens around it: delete, copy, paste and move one frame left or right. You can also drag the key along the timeline. Copy a pose and paste it on another key – great for loops and holds.</li>'
      + '<li><b>Fixed or squash &amp; stretch.</b> Fixed keeps arms and legs the same length. Squash &amp; stretch lets them stretch and squash – great for cartoony, exaggerated motion.</li>'
      + '<li><b>Move the whole body</b> by picking the hips and dragging, or with the Side, Height and Depth sliders.</li>'
      + '<li><b>Change the timing</b> under Key positions. Add + Key position at important moments, e.g. where the throw is released, and drag them in the timeline: the motion between them is stretched or squeezed. Pick an Easing (ease in, ease out) for soft starts and stops, and Hold for a pause.</li>'
      + '<li><b>Lock hands and feet</b> when they should stay put, e.g. a hand on a table or a foot on the ground.</li>'
      + '<li><b>Give the character a prop.</b> Under Prop in the take settings, pick a staff, sword, golf club, bat or racket and which hand holds it. Drag the tip of the prop to angle it.</li>'
      + '<li><b>Figure:</b> Stick figure is the normal rig. Detailed shows a figure with a body and head. <b>Your own character:</b> load a rigged GLB, e.g. from Tripo, Meshy or Mixamo, under ••• on the timeline → Import rig. The motion then goes straight onto the character\'s own rig, and you drag its joints just like the skeleton.</li>'
      + '<li><b>Add the face from Face Mode.</b> Record the face in Face Mode and save the take – ideally at the same time as the body, with a second phone aimed at the face. Then open the Body take, go to <i>Animation → Face (from Face Mode)</i> and pick the Face take. The skeleton\'s head now gets the expressions, blinks and eye direction.'
      + '<br><b>Sync:</b> play and look for a clear moment, like a clap or a blink. Step with ◀ 1 frame / 1 frame ▶ (or 10 frames at a time) until the face lines up. <i>Start the face here</i> puts the start of the face on the frame you are on.'
      + '<br>The face follows the body\'s timing: Hold and moved key positions move the face too. Changes you make in the Face take show up here the next time you open the Body take. Export the face in sync with <i>Face → Unity</i> or <i>Face → CSV (Blender)</i> – it gets the same fps and frame count as the body.</li>'
      + '<li><b>Undo</b> with ↶ if something went wrong.</li>'
      + '<li><b>Export</b> – see the guide <i>Get the motion into Unity and Blender</i>.</li></ol>'
      + '<p class="muted small">Animator tip: don\'t set too many keyframes. Fix the most important poses first and let the recording handle the rest.</p>',
    gRoto: '<p><b>Rotoscoping</b> means laying the rig over a video and making it follow the person. It works exactly the same whether you film in the app or import a video.</p><ol>'
      + '<li><b>Open ••• on the timeline → Rotoscoping.</b></li>'
      + '<li><b>Film or import.</b> Film with the camera starts the camera: tap the red button to record and again to stop. Import video  lets you pick a video from your phone. At most 60 seconds are used.</li>'
      + '<li><b>The app tracks the video</b> and puts the rig on top. 🎞 shows and hides the video behind the rig.</li>'
      + '<li><b>Line it up.</b> Pinch and drag to zoom and move so the rig sits over the person. 🔗 locks the rig to the video so they zoom together.</li>'
      + '<li><b>Place your own markers</b> for the best result. Under Markers and tracking: tap Show markers and drag them to the head, shoulders, elbows, hands, hips, knees and feet. Tap Track from here and they follow the video. If a marker slips: scrub there, drag it right and track again. Finally tap Use on the rig.</li>'
      + '<li><b>Fine-tune</b> single joints with keyframes just as in the guide <i>Animate what you recorded</i>.</li></ol>'
      + '<p class="muted small">If the app finds no person in the video, the rig stands still and you pose it yourself against the video frame by frame – classic rotoscoping.</p>',
    gExportT: 'Getting the motion into Unity and Blender',
    gExportIntro: 'The export buttons are at the bottom of the take settings. Body (with hands and fingers) and face can go to Unity. The body can go to Blender as BVH – props too. If you loaded your own character you can export it as GLB with the animation in it: Blender opens it directly, and Unity reads it with Unity\'s free glTFast package.',
    mBody: 'Body mode', mUpper: 'Upper body', mHands: 'Hand', mFace: 'Face mode',
    figStyle: 'Figure', styleDetailed: 'Detailed', styleStick: 'Stick figure',
    prop: 'Prop', propNone: 'None', propStick: 'Staff', propSword: 'Long sword', propGolf: 'Golf club', propBat: 'Bat', propRacket: 'Tennis racket', propKatana: 'Katana', propRapier: 'Rapier', propDagger: 'Dagger', propBadminton: 'Badminton racket', propPingpong: 'Table tennis bat', propHockey: 'Hockey stick', propSpear: 'Spear', propAxe: 'Axe', propGSwords: 'Swords', propGRackets: 'Rackets', propGOther: 'Clubs and more', camProp: 'Prop in hand', propHand: 'In hand', rightHand: 'Right', leftHand: 'Left',
    sideTitle: 'Import camera 2', sideOff: 'Remove', sideRemoved: 'Second camera removed – depth comes from one camera again.',
    side2How: '<p>A second phone from the side gives the movement real depth – how far forward and back arms and legs move. How to:</p><ol>'
      + '<li><b>Set up two phones.</b> One from the front, the other from the side, ideally 60–90° from the first. Same height, about hip level, the whole body in view in both.</li>'
      + '<li><b>Start both.</b> Record with Gestus on the front phone and film with the normal camera on the other. Clap your hands once at the start – it gives both cameras a shared reference point.</li>'
      + '<li><b>Save the take</b> in Gestus and move the video from the side phone to this phone.</li>'
      + '<li><b>Pick the video</b> when the file picker opens. The app syncs the time using the clap, works out the angle between the cameras and takes the depth from the side video.</li></ol>'
      + '<p class="muted small">It works just as well if the front video was imported. If the cameras are closer than about 25° to each other the depth is unreliable. <i>Remove</i> takes you back to one camera.</p>',
    addSide: 'Import second camera', addSideHint: 'Filmed the same motion at the same time with a second phone from the side (ideally 60–90°)? Pick that video and the app takes the depth from it.',
    sideAnalysing: 'Analysing side view', sideDone: 'Side view added. The cameras are about {a}° apart, and the depth now comes from the second camera.', sideNarrow: 'The cameras are only about {a}° apart – the second camera then sees almost no depth. Put it more to the side, ideally 60–90°.', sideFail: 'Could not sync the side view with the take. Did both cameras film the same motion at the same time?', sideOn: 'Two cameras in use',
    maxLen: 'Max 60 seconds – recording stopped.', maxImport: 'Only the first 60 seconds of the video are used.',
    feedback: '✉ Found a bug or have an idea?', feedbackHint: 'Found a bug or have an idea? Email fablerfakta@proton.me.',
    kmDelete: 'Delete', kmCopy: 'Copy', kmPaste: 'Paste', copied: 'Pose copied', pasted: 'Pose pasted', frameBack: 'One frame back', frameFwd: 'One frame forward',
    gMocapT: 'Record motion capture',
    gAnimT: 'Animate',
    gRotoT: 'Rotoscope an imported video',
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
  root.querySelectorAll('[data-t-html]').forEach((el) => { el.innerHTML = t(el.dataset.tHtml).replace('{aiTerms}', t('aiTerms')).replace('{aiStrength}', t('aiStrength')); });
  root.querySelectorAll('[data-t-ph]').forEach((el) => { el.placeholder = t(el.dataset.tPh); });
  root.querySelectorAll('[data-t-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tAria)); el.title = t(el.dataset.tAria); });
  root.querySelectorAll('[data-t-label]').forEach((el) => { el.label = t(el.dataset.tLabel); });
}
