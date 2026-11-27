# Känslor och kompisar

Lek för barn 4–7 år: Nalle visar en känsla med ansikte och kropp, barnet gissar (glad, ledsen, rädd)
och väljer sedan en snäll handling (kram, hålla handen, skratta tillsammans). Sex rundor, fri lek med
ansiktena på slutet.

- Live: https://kanslor.shipholm.dev
- Källa: `spel/kanslor/` i monorepot, publiceras med `bash verktyg/publicera.sh kanslor`
- Skal: `index.html` + `app.js` (allt ritas i canvas), `kotten.js` (maskoten), `sw.js` (offline),
  `manifest.webmanifest`, två ikoner och `delningsbild.png` (1200×630).
- Ikoner: `python3 verktyg/ikon-kanslor.py`
- Rösten är inspelade mp3-filer (Shipholm TTS); ingen talsyntes i webbläsaren.
- Testkrok: `window.__k` (`state()`, `hits()`, `start()`, `tapK(i)`, `tapA(i)`, `next()`, `fri(k)`).