# Backup (Schritt 0)

Beide Skripte lesen nur. Keins schreibt nach Firestore oder Storage.

**Backups enthalten Nutzerdaten und gehören nie in dieses (öffentliche) Repo.** `.gitignore` blockt `assistr-backup-*` und `backups/`, trotzdem bitte außerhalb des Repo-Ordners ablegen (z. B. Google Drive, privater Ordner).

## 1. Firestore exportieren

1. Live-App am **Desktop-Browser** öffnen (Chrome/Firefox): https://davidinho2303.github.io/Wiesel2-Apps/Drill.html
2. Einloggen (`david`) und warten, bis Drills und Pläne angezeigt werden.
3. Entwickler-Konsole öffnen (`F12` bzw. `Cmd+Option+J`). Chrome verlangt beim ersten Einfügen evtl. die Eingabe `allow pasting`.
4. Inhalt von [`firestore-export.console.js`](firestore-export.console.js) komplett einfügen, Enter.
5. Der Browser lädt `assistr-backup-<Zeitstempel>.json` herunter.

Die Konsole zeigt danach eine Zusammenfassung: Anzahl Dokumente, alle gefundenen Kürzel und Teams, Pläne/Drills/Templates pro User und Team.
**Bitte prüfen:** Stimmen die Zahlen für `david` und `wieselherren2` mit dem, was du in der App siehst? Gibt es eine gelbe Warnung „Backup ist UNVOLLSTÄNDIG“?

Was drin ist:
- `docs`: jedes Dokument unter `public/*`, `joinCodes/*`, `users/*/data/*`, `teams/*/data/*` mit vollem Pfad (über eine Collection-Group-Abfrage auf `data`, findet also auch User, die du nicht kennst)
- `localStorage`: die `wiesel2_*`-Einträge dieses Geräts
- `mediaUrls`: alle Firebase-Storage-Links aus den Daten

Falls die Collection-Group-Abfrage mit `permission-denied` scheitert, sag Bescheid. Dann bauen wir einen Fallback über die bekannten Kürzel.

## 1b. Alternative ohne Browser (REST)

```bash
node scripts/backup/firestore-export-rest.mjs ~/assistr-backups
```

Liest dieselben Daten über die Firestore-REST-API und schreibt dasselbe JSON-Format (ohne localStorage). Funktioniert nur, solange die Security Rules Lesen ohne Login erlauben. Danach `FIREBASE_ID_TOKEN` setzen.

## 2. Medien sichern (optional, empfohlen)

Mit Node 18+:

```bash
node scripts/backup/download-media.mjs ~/Pfad/assistr-backup-….json
```

Legt daneben einen Ordner `…-media/` mit allen Bildern/Videos an, plus `media-report.json` mit allen Links, die nicht mehr funktionieren.
