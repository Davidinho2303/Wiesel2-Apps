# assistr (Neuaufbau)

Vite + Vanilla JS (ES-Module). Läuft parallel zur alten `Drill.html` unter `/beta/`.

```bash
cd app
npm install
cp .env.example .env.local   # Firebase-Config des DEV-Projekts eintragen
npm run dev                  # http://localhost:5173/beta/
npm test
npm run build
```

Struktur:

```
src/firebase/  init, config, paths (später: auth, drills, plans, templates, seasons, teams)
src/state/     zentraler State mit loaded-Flags pro Dokument
src/ui/        Ansichten
src/i18n/      de, en
src/styles/
```

Regeln:
- Kein Schreibzugriff, bevor das Ziel-Dokument vom Server geladen ist.
- Keine Fallback-Pfade (`wiesel2`, `anonymous`), siehe `src/firebase/paths.js`.
- Die Beta zeigt eine Warnung, wenn sie mit dem Live-Projekt `wiesel2app` verbunden ist.

Deploy: `.github/workflows/deploy-pages.yml`, aktiv erst nach Umstellung der Pages-Quelle (siehe PR-Beschreibung).
