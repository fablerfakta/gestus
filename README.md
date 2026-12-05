# Gestus

**Expressive motion capture in your pocket**
*Capture, refine and retime your motion – then send it straight to Unity.*

En app från Fabler & Fakta Studio. Öppna den på **https://fablerfakta.github.io/gestus/**

## Vad den gör (steg 1)

- Filmar dig med mobilkameran (fram- eller bakkamera) eller analyserar en importerad video
- Spårar 33 kroppspunkter i 3D med MediaPipe Pose. Allt sker i telefonen, ingen video lämnar enheten.
- Visar rörelsen som ett 3D-skelett som du kan vrida och spela upp
- Utjämning, bildfrekvens (24/30/60) och förflyttning (sidled, upp/ner)
- Export:
  - **Unity**: `.gestus.json` + importskriptet `unity/GestusImporter.cs`, som blir en Humanoid-`.anim`
  - **Blender med flera**: `.bvh` med ett skelett i Mixamo-stil
- Tagningarna sparas på enheten (IndexedDB)
- Lägen: kropp (med händer och fingrar) och ansikte
- Två kameror: en sidovy av samma rörelse synkas automatiskt och ger djupet
- Redskap i handen (stav, svärd, golfklubba, slagträ, racket), detaljerad figur eller streckgubbe
- Tidslinje med sekunder, ruta-för-ruta, dragbara nycklar och halvcirkelmeny (radera, kopiera, klistra in, flytta)
- Högst 60 sekunder per tagning
- Egen figur: ladda in en riggad GLB (Tripo, Meshy, Mixamo …), rörelsen läggs på figurens egen rigg och kan exporteras som GLB med animation

## Unity

1. Lägg `unity/GestusImporter.cs` i en `Editor`-mapp, t.ex. `Assets/Gestus/Editor/`.
2. Lägg den exporterade `.gestus.json` i `Assets`.
3. **Tools → Gestus → Import motion**, välj tagningen och en Humanoid-figur och tryck **Create animation**.

## Kommande steg

2. Tidslinje, klippning och timing (tidsnycklar, holds, ease)
3. Ledkorrigering och nyckelrutor
4. Låsning av händer och fötter

## Struktur

```
index.html, css/, icons/, manifest.webmanifest, sw.js
js/app.js       UI, kamera, inspelning
js/process.js   omsampling + utjämning (One Euro)
js/solver.js    skelettlösare, BVH- och JSON-export
js/viewer.js    3D-vy på canvas
js/sample.js    exempelrörelse
js/store.js     lagring på enheten
unity/GestusImporter.cs
```

© Fabler & Fakta Studio. Tredjepartslicenser finns i [NOTICES.md](NOTICES.md).
