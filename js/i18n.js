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
    howTo: 'Så gör du', groupSave: 'Spara grupp', jointGroups: 'Ledgrupper', groupNone: 'Inga sparade ännu.', groupStart: 'Ledgrupp: tryck på fler leder. Dubbeltryck för att avsluta.', groupOf: 'Ledgrupp · {n} leder · vrids från {j}', groupName: 'Namn på gruppen', groupSaved: 'Gruppen sparad', faceDetail: 'Ansikte', fdReal: 'Realistisk', fdLow: 'Låg-poly', mmMocap: 'Motion capture', mocapStart: 'Starta kameran', mmAi: 'AI-animation', mmHands: 'Animera för hand', mmSide: 'Importera kamera 2', mmRecord: 'Spela in MoCap', mmImportRig: 'Importera rigg', mmRoto: 'Rotoskopering', mmExport: 'Exportera rigg', mmSave: 'Spara', mmSettings: 'Inställningar', showHands: 'Visa händer med fingrar', more: 'Mer',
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
      + '<h4>Mängd och tid</h4><ul class="gloss">'
      + '<li><b>Mängd:</b> skriv ”liten” eller ”stor”, ett antal frames (”8 frames”) eller procent (”30 %”).</li>'
      + '<li><b>Tid:</b> ”vid 1,5 s” eller ”mellan 1 och 2 s”. Utan tid letar appen upp den största rörelsen i hela tagningen.</li></ul>',
    gAiT: 'AI-animation',
    gAi: '<p>Regelbaserad kommandotolk: kroppsdel + princip, t.ex. ”höger arm anticipation follow-through” eller ”hold 0,5 s”. Resultatet blir vanliga keys som du kan redigera. Svenska och engelska; principerna fungerar i Kroppsläge, i Ansiktsläge bara timing. Termerna finns i Ordlistan.</p>{aiStrength}',
    gGlossT: 'Ordlista – animationstermer',
    gGloss: '<p>Termer som används i animation, oftast på engelska även i Sverige.</p>'
      + '<h4>Timing – när och hur fort</h4><ul class="gloss">'
      + '<li><b>Keyframe / key</b> – en ruta där du bestämt en pose eller en tid. Allt mellan keys räknas fram.</li>'
      + '<li><b>Key pose</b> – de viktigaste poserna som berättar rörelsen; resten är mellanlägen.</li>'
      + '<li><b>Breakdown</b> – posen mitt emellan två key poses som bestämmer vägen dit, t.ex. en båge eller en släpning.</li>'
      + '<li><b>In-between / tween</b> – alla rutor mellan keys.</li>'
      + '<li><b>Falloff</b> – hur många frames före och efter en key som ändringen tonas in och ut. 0 = bara den framen, 10 = mjukt över 10 frames åt varje håll. Begreppet kommer från 3D-program som Maya och Blender.</li>'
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
    unity1: 'Lägg importskriptet i en Editor-mapp (t.ex. Assets/Gestus/Editor/).',
    unity2: 'Exportera till Unity och lägg .json-filen i Assets.',
    unity3: 'Tools → Gestus → Import motion → välj fil och avatar → Create animation.',
    unity4: 'Resultat: Humanoid .anim, retargetbar till alla Humanoid-avatarer.',
    downloadScript: 'Ladda ner GestusImporter.cs',
    tips: 'Tips för bra inspelning', tip1: 'Hela kroppen i bild, från huvud till fötter.', tip2: 'Jämnt ljus och kläder som syns mot bakgrunden.', tip3: 'Stå still en sekund i början och slutet.', tip4: 'Rörelser rakt mot kameran blir osäkrare än i sidled.',
    privacy: 'All analys sker i din telefon. Video och rörelser sparas bara på den här enheten.',
    play: 'Spela', pause: 'Paus', resetView: 'Återställ vy', points: 'Visa tracking-punkter',
    modeBody: 'Body Mode', modeFace: 'Face Mode', faceOk: 'Ansiktet syns', noFace: 'Inget ansikte syns', faceTake: 'Ansikte',
    swapLR: 'Byt vänster/höger', exportCsv: 'Exportera CSV (Blender)', exportVideo: 'Exportera film (MP4)', videoRec: 'Gör film… {p} %', videoWebm: 'Din webbläsare kan bara spara film som WebM. Den går att öppna i de flesta spelare och klippprogram.', videoFail: 'Det gick inte att göra en film i den här webbläsaren.',
    faceHint: 'Om ögon eller mungipor hamnar på fel sida på din figur: bocka i Byt vänster/höger.',
    unityFace: 'Ansikte blir blendshape-kurvor med ARKit-namn (eyeBlinkLeft, jawOpen …).',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Händerna syns', noHands: 'Inga händer syns', handsTake: 'Händer', upperTake: 'Överkropp',
    unityHands: 'Fingrar kräver fingerben i avataren. Använd Avatar Mask på ett eget lager för partiell kropp.',
    blenderTitle: 'Så kommer rörelsen in i Blender',
    blender1: 'Kropp: File → Import → Motion Capture (.bvh).',
    blender2: 'Ansikte: installera tillägget nedan (Preferences → Add-ons → Install).',
    blender3: 'Markera meshen med ARKit-shape keys → File → Import → Gestus Face CSV.',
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
    ssLabel: 'Vald led:', groupHelp: 'Ledgrupp: dubbeltryck på en led, tryck på fler leder och dubbeltryck igen för att avsluta. Dra i valfri led i gruppen eller använd X/Y/Z – gruppen vrids från sin innersta led. Spara grupp ger den ett namn.', inRightHand: 'i höger hand', inLeftHand: 'i vänster hand', inBothHands: 'Tvåhandsfattning', rbh101: 'Ung man, brunt hår', rbh103: 'Äldre man, grått hår', rbh105: 'Äldre man med skägg', rbh107: 'Man, kort mörkt hår', rbh201: 'Ung kvinna, blond hästsvans', rbh202: 'Kvinna, brun hästsvans', rbh203: 'Kvinna, svart hår', rbh205: 'Kvinna, mörk page', rbh214: 'Kvinna med lugg', rbh230: 'Kvinna, lockigt hår', moreFaces: 'Fler ansikten ▾', squash: 'Squash', stretch: 'Stretch', squashOn: 'Squash: benet trycks ihop när du drar en led mot det', stretchOn2: 'Stretch: benet töjs ut när du drar en led bort från det', stretchToggle: 'Växla mellan fast längd och squash & stretch', fixedMode: 'Fast', stretchMode: 'Squash & stretch', lengthShort: 'Längd %',
    stretchOn: 'Squash & stretch: benbiten töjs eller trycks ihop när du drar en led', stretchOff: 'Fast längd: armar och ben böjs när du drar en led',
    menu: 'Meny', camSettings: 'Kamerainställningar', camera: 'Kamera', camFront: 'Framåt (selfie)', camBack: 'Bakåt', camFps: 'Bildfrekvens (fps)', language: 'Språk',
    rotoTitle: 'Rotoskopering', importHint: 'En inspelad film trackas och blir en tagning, precis som en inspelning med kameran.',
    settings: 'Inställningar', rotoImport: 'Rotoskopering / import', rigType: 'Rigg', rig3d: '3D-rigg', rig2d: '2D-rigg (platt, i lager)',
    rotoFilm: 'Filma med kameran', rotoCamReady: 'Kameran är redo – tryck på den röda knappen. Filmen sparas och läggs bakom riggen.',
    rotoExplain: 'Importera en video, så trackas den och appen gör en 3D-rigg av den. Sedan lägger du själv riggen rätt i keyframes och med markörer. Vill du filma själv gör du det med Kamera – det är vanlig motion capture.',
    keyPositions: 'Nyckelpositioner', animation: 'Animation', mRoto: 'Importera film', mRig: 'Importera rigg',
    undo: 'Ångra', trimIn: 'Klipp bort början', trimOut: 'Klipp bort slutet', mmTrim: 'Trimma tagning', trimHint: 'Dra tidslinjen till där klippet ska börja och tryck Klipp bort början. Dra sedan till där det ska sluta och tryck Klipp bort slutet. Ångra med ↶.', timing: 'Timing',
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
    gCharT: 'Egen rigg',
    gChar: '<p>Retargeting direkt till din egen rigg – det du ser är det du exporterar.</p><ol><li><b>GLB</b> med humanoid-skelett i T- eller A-pose (t.ex. auto-rigg från Tripo, Meshy, Mixamo). FBX/VRM: konvertera i Blender.</li><li>••• → <i>Importera rigg</i>. Appen mappar de 17 huvudlederna automatiskt; justera under Bone mapping vid behov.</li><li><b>Framsida</b> (+Z/−Z) och <b>root scale</b> (0 % = in place).</li><li>Visa via Inställningar → Figur → Egen rigg.</li></ol><p class="muted small">Proportionerna skalas efter höfthöjd. Ben utan motsvarighet (svans, hår, twist bones) står kvar i vilopose. Fingrar och blendshapes styr ännu inte egen rigg.</p>',
    myChar: 'Importerad rigg', myCharHint: 'Ladda in en riggad figur som GLB, t.ex. från Tripo, Meshy eller Mixamo. Rörelsen läggs direkt på figurens egen rigg, och du kan exportera den som GLB med animationen i.',
    charLoad: 'Ladda in figur (GLB)', charDelete: 'Ta bort figuren', charSkeleton: 'Visa skelettet över figuren', styleChar: 'Egen rigg',
    charLoaded: 'Figuren är inladdad', charFound: 'leder hittade', charNone: 'Ingen figur inladdad.', charFail: 'Kunde inte läsa figuren. Är det en riggad GLB-fil?', charNoRig: 'Hittade ingen rigg i filen – figuren behöver ett skelett.',
    exportGlb: 'Exportera GLB (din figur)', noWebgl: 'Telefonen kan inte visa 3D-figurer (WebGL2 saknas).',
    guideTitle: 'Manual',
    guideIntro: 'Fyra korta guider: spela in en rörelse, animera den, använda din egen figur och få in rörelsen i Unity och Blender.',
    gMocap: '<p>Markerless optisk mocap med MediaPipe (pose + händer) i telefonen. En kamera ger monokulärt skattat djup; lägg till en andra vy för trianguleringsbaserat djup.</p><ol><li><b>Setup.</b> Låst kamera, hela kroppen i bild (ca 2–3 m), jämnt ljus, kontrast mot bakgrunden. Start och slut i neutral pose ger rena in/ut-punkter.</li><li><b>Inspelning.</b> ••• → <i>Motion capture</i>: kamera, fps (24/30/60), trackingkvalitet, nedräkning och redskap i handen. Tagningarna kan vara hur långa som helst.</li><li><b>Två kameror.</b> Andra vyn ca 60–90° från den första (fungerar ned till ca 25°), ungefär samma höjd. Sida och avstånd spelar ingen roll – vinkeln räknas ut automatiskt. Gör en klapp i början som synkpunkt. <b>Båda kamerorna måste ha samma inställningar när de filmar samtidigt:</b> samma bildfrekvens (fps), samma upplösning och ingen slowmotion eller timelapse. Importera via ••• → <i>Importera kamera 2</i>.</li><li><b>Solve.</b> Under Inställningar: root motion (XZ och Y), foot plant och treadmill (gå framåt eller in place).</li><li><b>Spara</b> – osparade tagningar försvinner.</li></ol>',
    gAnim: '<p>Inspelningen är basen; allt du gör läggs som ett additivt lager ovanpå och kan alltid ångras.</p><ol><li><b>AI-animation eller Animera för hand</b> under •••.</li><li><b>Pose keys.</b> Välj led, dra eller vrid (X/Y/Z). Falloff styr in-/uttoning i frames. Tryck på en key för radera/kopiera/klistra in/flytta. Fast eller squash &amp; stretch avgör om benlängder får ändras.</li><li><b>Root.</b> Välj höften och dra, eller Sida/Höjd/Djup.</li><li><b>Retime.</b> Nyckelpositioner sträcker och komprimerar tiden mellan sig; ease in/out och hold per nyckel.</li><li><b>Squash / Stretch.</b> Slå på Squash eller Stretch och dra i leden: benet trycks ihop respektive töjs ut steglöst. Reglaget Längd % gör samma sak för hand.</li><li><b>Ledgrupper.</b> Dubbeltryck på en led, tryck på fler leder, dubbeltryck igen för att avsluta. Gruppen vrids från sin innersta led när du drar eller använder X/Y/Z. Spara grupp ger den ett namn; sparade grupper ligger under Animera för hand.</li><li><b>Lås</b> händer och fötter (IK-pins) för kontakter.</li><li><b>Tidslinje.</b> Nyp för att zooma till framenivå; ◂ ▸ stegar en frame.</li><li><b>Ansikte från Face Mode</b> läggs på huvudet, synkas med offset och följer kroppens retime.</li></ol>',
    gRoto: '<ol><li>••• → <i>Rotoskopering</i> → Importera video. Filmen trackas och riggen läggs ovanpå.</li><li>🎞 visar/döljer plattan, 🔗 låser vyn mot filmen.</li><li><b>Markörer:</b> placera på huvud, axlar, armbågar, händer, höfter, knän och fötter, tracka framåt, rätta där de glider och applicera på riggen.</li><li>Finjustera med pose keys. Utan detekterad person poserar du riggen manuellt mot plattan.</li></ol>',
    gExportT: 'Export till Unity och Blender',
    gExportIntro: 'Allt exporteras från ••• → <i>Exportera rigg</i>: Unity (Humanoid .anim via importskriptet, inkl. fingrar och ARKit-blendshapes), BVH och ansikts-CSV för Blender, GLB med inbakad animation för egen rigg (Unity kräver glTFast) och film (MP4/WebM).',
    mBody: 'Kropps\u00ADläge', mUpper: 'Upper body', mHands: 'Hand', mFace: 'Ansikts\u00ADläge',
    figStyle: 'Figur', styleDetailed: 'Detaljerad', styleStick: 'Gestus rigg',
    prop: 'Redskap', propNone: 'Inget', propStick: 'Stav', propSword: 'Långsvärd', propGolf: 'Golfklubba', propBat: 'Slagträ', propRacket: 'Tennisracket', propKatana: 'Katana', propRapier: 'Värja', propDagger: 'Dolk', propBadminton: 'Badmintonracket', propPingpong: 'Pingisracket', propHockey: 'Hockeyklubba', propSpear: 'Spjut', propAxe: 'Yxa', propGSwords: 'Svärd', propGRackets: 'Racketar', propGOther: 'Klubbor och annat', camProp: 'Redskap i handen', propHand: 'I handen', rightHand: 'Höger', leftHand: 'Vänster',
    sideTitle: 'Importera kamera 2', sideOff: 'Ta bort', sideRemoved: 'Kamera 2 är borttagen – djupet räknas från en kamera igen.',
    side2How: '<p>Andra vy för trianguleringsbaserat djup.</p><ol><li>Kamera 2 ca 60–90° från kamera 1 (minst ca 25°), ungefär samma höjd, hela kroppen i bild.</li><li>Spela in med Gestus på kamera 1 och filma samtidigt med kamera 2. Klappa i början som synkpunkt.</li><li><b>Samma inställningar på båda:</b> samma bildfrekvens (fps) som du valt i Gestus, samma upplösning och ingen slowmotion eller timelapse.</li><li>Öppna tagningen från kamera 1 och välj filmen från kamera 2. Den läggs ihop med kamera 1 till <b>en tagning</b>: synk och vinkel räknas ut automatiskt, och djupet trianguleras från båda vyerna. Ingen ny tagning skapas.</li></ol>',
    addSide: 'Importera andra kameran', addSideHint: 'Har du filmat samma rörelse samtidigt med en andra telefon från sidan (helst 60–90°)? Välj den filmen så tar appen djupet från den.',
    sideAnalysing: 'Analyserar sidovyn', sideDone: 'Sidovyn är tillagd. Kamerorna står ca {a}° från varandra, och djupet kommer nu från den andra kameran.', sideNarrow: 'Kamerorna står bara ca {a}° från varandra – då ser den andra kameran nästan inget djup. Ställ den mer från sidan, helst 60–90°.', sideFail: 'Kunde inte synka sidovyn med tagningen. Filmade båda kamerorna samma rörelse samtidigt?', sideOn: 'Två kameror används',
    maxLen: 'Max 60 sekunder – inspelningen stoppades.', maxImport: 'Bara de första 60 sekunderna av filmen används.',
    feedback: '✉ Hittat ett fel eller har en idé?', feedbackHint: 'Hittat ett fel eller har en idé? Mejla fablerfakta@proton.me.',
    kmDelete: 'Radera', kmCopy: 'Kopiera', kmPaste: 'Klistra in', copied: 'Posen är kopierad', pasted: 'Posen är inklistrad', frameBack: 'En frame bakåt', frameFwd: 'En frame framåt',
    gMocapT: 'Motion capture',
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
    howTo: 'How to', groupSave: 'Save group', jointGroups: 'Joint groups', groupNone: 'None saved yet.', groupStart: 'Joint group: tap more joints. Double-tap to finish.', groupOf: 'Joint group · {n} joints · turns from {j}', groupName: 'Name of the group', groupSaved: 'Group saved', faceDetail: 'Face', fdReal: 'Realistic', fdLow: 'Low poly', mmMocap: 'Motion capture', mocapStart: 'Start the camera', mmAi: 'AI animation', mmHands: 'Hands on animation', mmSide: 'Import camera 2', mmRecord: 'Record MoCap', mmImportRig: 'Import rig', mmRoto: 'Rotoscoping', mmExport: 'Export rig', mmSave: 'Save', mmSettings: 'Settings', showHands: 'Show hands with fingers', more: 'More',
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
      + '<h4>Amount and time</h4><ul class="gloss">'
      + '<li><b>Amount:</b> write “small” or “big”, a number of frames (“8 frames”) or percent (“30 %”).</li>'
      + '<li><b>Time:</b> “at 1.5 s” or “between 1 and 2 s”. Without a time the app finds the biggest movement in the whole take.</li></ul>',
    gAiT: 'AI animation',
    gAi: '<p>Rule-based command parser: body part + principle, e.g. “right arm anticipation follow-through” or “hold 0.5 s”. The result is ordinary keys you can edit. Swedish and English; the principles work in Body mode, Face mode only does timing. The terms are in the Glossary.</p>{aiStrength}',
    gGlossT: 'Glossary – animation terms',
    gGloss: '<p>Terms used in animation.</p>'
      + '<h4>Timing – when and how fast</h4><ul class="gloss">'
      + '<li><b>Keyframe / key</b> – a frame where you set a pose or a time. Everything between keys is calculated.</li>'
      + '<li><b>Key pose</b> – the main poses that tell the movement; the rest are in-betweens.</li>'
      + '<li><b>Breakdown</b> – the pose between two key poses that decides the path, e.g. an arc or a drag.</li>'
      + '<li><b>In-between / tween</b> – all frames between keys.</li>'
      + '<li><b>Falloff</b> – how many frames before and after a key the change eases in and out. 0 = that frame only, 10 = blended over 10 frames each way. The term comes from 3D software such as Maya and Blender.</li>'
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
    unity1: 'Put the importer script in an Editor folder (e.g. Assets/Gestus/Editor/).',
    unity2: 'Export to Unity and put the .json file in Assets.',
    unity3: 'Tools → Gestus → Import motion → pick file and avatar → Create animation.',
    unity4: 'Result: a Humanoid .anim, retargetable to any Humanoid avatar.',
    downloadScript: 'Download GestusImporter.cs',
    tips: 'Tips for a good recording', tip1: 'Whole body in frame, head to feet.', tip2: 'Even light and clothes that stand out from the background.', tip3: 'Stand still for a second at the start and end.', tip4: 'Motion straight towards the camera is less reliable than sideways.',
    privacy: 'All analysis happens on your phone. Video and motion are only stored on this device.',
    play: 'Play', pause: 'Pause', resetView: 'Reset view', points: 'Show tracking points',
    modeBody: 'Body Mode', modeFace: 'Face Mode', faceOk: 'Face visible', noFace: 'No face visible', faceTake: 'Face',
    swapLR: 'Swap left/right', exportCsv: 'Export CSV (Blender)', exportVideo: 'Export video (MP4)', videoRec: 'Making video… {p} %', videoWebm: 'Your browser can only save video as WebM. It opens in most players and editors.', videoFail: 'This browser cannot make a video.',
    faceHint: 'If eyes or mouth corners end up on the wrong side of your character, tick Swap left/right.',
    unityFace: 'Face becomes blendshape curves with ARKit names (eyeBlinkLeft, jawOpen …).',
    modeUpper: 'Upper Body Mode', modeHands: 'Hand Mode', handsOk: 'Hands visible', noHands: 'No hands visible', handsTake: 'Hands', upperTake: 'Upper body',
    unityHands: 'Fingers need finger bones in the avatar. Use an Avatar Mask on its own layer for partial body.',
    blenderTitle: 'Getting the motion into Blender',
    blender1: 'Body: File → Import → Motion Capture (.bvh).',
    blender2: 'Face: install the add-on below (Preferences → Add-ons → Install).',
    blender3: 'Select the mesh with ARKit shape keys → File → Import → Gestus Face CSV.',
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
    ssLabel: 'Selected joint:', groupHelp: 'Joint group: double-tap a joint, tap more joints and double-tap again to finish. Drag any joint in the group or use X/Y/Z – the group turns from its innermost joint. Save group gives it a name.', inRightHand: 'in the right hand', inLeftHand: 'in the left hand', inBothHands: 'Two-handed grip', rbh101: 'Young man, brown hair', rbh103: 'Older man, grey hair', rbh105: 'Older man with beard', rbh107: 'Man, short dark hair', rbh201: 'Young woman, blonde ponytail', rbh202: 'Woman, brown ponytail', rbh203: 'Woman, black hair', rbh205: 'Woman, dark bob', rbh214: 'Woman with a fringe', rbh230: 'Woman, curly hair', moreFaces: 'More faces ▾', squash: 'Squash', stretch: 'Stretch', squashOn: 'Squash: the bone squashes when you drag a joint towards it', stretchOn2: 'Stretch: the bone stretches when you drag a joint away from it', stretchToggle: 'Switch between fixed length and squash & stretch', fixedMode: 'Fixed', stretchMode: 'Squash & stretch', lengthShort: 'Length %',
    stretchOn: 'Squash & stretch: the bone stretches or squashes when you drag a joint', stretchOff: 'Fixed length: arms and legs bend when you drag a joint',
    menu: 'Menu', camSettings: 'Camera settings', camera: 'Camera', camFront: 'Front (selfie)', camBack: 'Back', camFps: 'Frames per second', language: 'Language',
    rotoTitle: 'Rotoscoping', importHint: 'A filmed video is tracked and becomes a take, just like a recording with the camera.',
    settings: 'Settings', rotoImport: 'Rotoscoping / import', rigType: 'Rig', rig3d: '3D rig', rig2d: '2D rig (flat, in layers)',
    rotoFilm: 'Film with the camera', rotoCamReady: 'Camera ready – tap the red button. The video is kept and placed behind the rig.',
    rotoExplain: 'Import a video: it is tracked and the app makes a 3D rig from it. Then you put the rig right yourself with keyframes and markers. To film yourself, use Camera – that is ordinary motion capture.',
    keyPositions: 'Key positions', animation: 'Animation', mRoto: 'Import movie', mRig: 'Import rig',
    undo: 'Undo', trimIn: 'Cut the start', trimOut: 'Cut the end', mmTrim: 'Trim take', trimHint: 'Drag the timeline to where the clip should start and tap Cut the start. Then drag to where it should end and tap Cut the end. Undo with ↶.', timing: 'Timing',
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
    gCharT: 'Own rig',
    gChar: '<p>Retargeting straight onto your own rig – what you see is what you export.</p><ol><li><b>GLB</b> with a humanoid skeleton in T- or A-pose (e.g. auto-rigged in Tripo, Meshy, Mixamo). FBX/VRM: convert in Blender.</li><li>••• → <i>Import rig</i>. The 17 main joints are mapped automatically; adjust under Bone mapping if needed.</li><li><b>Facing</b> (+Z/−Z) and <b>root scale</b> (0 % = in place).</li><li>Show it via Settings → Figure → Own rig.</li></ol><p class="muted small">Proportions scale by hip height. Bones with no match (tail, hair, twist bones) stay in rest pose. Fingers and blendshapes don\'t drive your own rig yet.</p>',
    myChar: 'Imported rig', myCharHint: 'Load a rigged character as GLB, e.g. from Tripo, Meshy or Mixamo. The motion goes straight onto the character\'s own rig, and you can export it as GLB with the animation in it.',
    charLoad: 'Load character (GLB)', charDelete: 'Remove character', charSkeleton: 'Show the skeleton on the character', styleChar: 'Own rig',
    charLoaded: 'Character loaded', charFound: 'joints found', charNone: 'No character loaded.', charFail: 'Could not read the character. Is it a rigged GLB file?', charNoRig: 'No rig found in the file – the character needs a skeleton.',
    exportGlb: 'Export GLB (your character)', noWebgl: 'This phone can\'t show 3D characters (no WebGL2).',
    guideTitle: 'Manual',
    guideIntro: 'Four short guides: record a motion, animate it, use your own character and get the motion into Unity and Blender.',
    gMocap: '<p>Markerless optical mocap with MediaPipe (pose + hands) on the phone. One camera gives estimated monocular depth; add a second view for triangulated depth.</p><ol><li><b>Setup.</b> Locked-off camera, full body in frame (approx. 2–3 m), even light, contrast against the background. Start and end in a neutral pose for clean in/out points.</li><li><b>Recording.</b> ••• → <i>Motion capture</i>: camera, fps (24/30/60), tracking quality, countdown and prop in hand. Takes can be any length.</li><li><b>Two cameras.</b> Second view approx. 60–90° from the first (works down to about 25°), roughly the same height. Side and distance don\'t matter – the angle is solved automatically. Clap at the start as a sync point. <b>Both cameras must use the same settings when filming at the same time:</b> the same frame rate (fps), the same resolution and no slow motion or time-lapse. Import via ••• → <i>Import camera 2</i>.</li><li><b>Solve.</b> Under Settings: root motion (XZ and Y), foot plant and treadmill (walk forward or in place).</li><li><b>Save</b> – unsaved takes are discarded.</li></ol>',
    gAnim: '<p>The recording is the base; everything you do goes on an additive layer on top and can always be undone.</p><ol><li><b>AI animation or Hands on animation</b> under •••.</li><li><b>Pose keys.</b> Select a joint, drag or rotate (X/Y/Z). Falloff sets ease-in/out in frames. Tap a key to delete/copy/paste/move. Rigid or squash &amp; stretch sets whether bone lengths may change.</li><li><b>Root.</b> Select the hips and drag, or use Side/Height/Depth.</li><li><b>Retime.</b> Key positions stretch and compress time between them; ease in/out and hold per key.</li><li><b>Squash / Stretch.</b> Turn on Squash or Stretch and drag the joint: the bone squashes or stretches smoothly. The Length % slider does the same by hand.</li><li><b>Joint groups.</b> Double-tap a joint, tap more joints, double-tap again to finish. The group turns from its innermost joint when you drag or use X/Y/Z. Save group names it; saved groups are under Hands on animation.</li><li><b>Lock</b> hands and feet (IK pins) for contacts.</li><li><b>Timeline.</b> Pinch to zoom to frame level; ◂ ▸ step one frame.</li><li><b>Face from Face Mode</b> goes on the head, syncs with an offset and follows the body\'s retime.</li></ol>',
    gRoto: '<ol><li>••• → <i>Rotoscoping</i> → Import video. The footage is tracked and the rig laid on top.</li><li>🎞 shows/hides the plate, 🔗 locks the view to the footage.</li><li><b>Markers:</b> place on head, shoulders, elbows, hands, hips, knees and feet, track forward, correct where they slip and apply to the rig.</li><li>Refine with pose keys. With no person detected you pose the rig by hand against the plate.</li></ol>',
    gExportT: 'Export to Unity and Blender',
    gExportIntro: 'Everything exports from ••• → <i>Export rig</i>: Unity (Humanoid .anim via the importer script, incl. fingers and ARKit blendshapes), BVH and face CSV for Blender, GLB with baked animation for your own rig (Unity needs glTFast) and video (MP4/WebM).',
    mBody: 'Body mode', mUpper: 'Upper body', mHands: 'Hand', mFace: 'Face mode',
    figStyle: 'Figure', styleDetailed: 'Detailed', styleStick: 'Gestus rig',
    prop: 'Prop', propNone: 'None', propStick: 'Staff', propSword: 'Long sword', propGolf: 'Golf club', propBat: 'Bat', propRacket: 'Tennis racket', propKatana: 'Katana', propRapier: 'Rapier', propDagger: 'Dagger', propBadminton: 'Badminton racket', propPingpong: 'Table tennis bat', propHockey: 'Hockey stick', propSpear: 'Spear', propAxe: 'Axe', propGSwords: 'Swords', propGRackets: 'Rackets', propGOther: 'Clubs and more', camProp: 'Prop in hand', propHand: 'In hand', rightHand: 'Right', leftHand: 'Left',
    sideTitle: 'Import camera 2', sideOff: 'Remove', sideRemoved: 'Second camera removed – depth comes from one camera again.',
    side2How: '<p>Second view for triangulated depth.</p><ol><li>Camera 2 approx. 60–90° from camera 1 (at least about 25°), roughly the same height, full body in frame.</li><li>Record with Gestus on camera 1 and film at the same time on camera 2. Clap at the start as a sync point.</li><li><b>Same settings on both:</b> the same frame rate (fps) as chosen in Gestus, the same resolution and no slow motion or time-lapse.</li><li>Open the take from camera 1 and pick the footage from camera 2. It is merged with camera 1 into <b>one take</b>: sync and angle are solved automatically and depth is triangulated from both views. No new take is created.</li></ol>',
    addSide: 'Import second camera', addSideHint: 'Filmed the same motion at the same time with a second phone from the side (ideally 60–90°)? Pick that video and the app takes the depth from it.',
    sideAnalysing: 'Analysing side view', sideDone: 'Side view added. The cameras are about {a}° apart, and the depth now comes from the second camera.', sideNarrow: 'The cameras are only about {a}° apart – the second camera then sees almost no depth. Put it more to the side, ideally 60–90°.', sideFail: 'Could not sync the side view with the take. Did both cameras film the same motion at the same time?', sideOn: 'Two cameras in use',
    maxLen: 'Max 60 seconds – recording stopped.', maxImport: 'Only the first 60 seconds of the video are used.',
    feedback: '✉ Found a bug or have an idea?', feedbackHint: 'Found a bug or have an idea? Email fablerfakta@proton.me.',
    kmDelete: 'Delete', kmCopy: 'Copy', kmPaste: 'Paste', copied: 'Pose copied', pasted: 'Pose pasted', frameBack: 'One frame back', frameFwd: 'One frame forward',
    gMocapT: 'Motion capture',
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
