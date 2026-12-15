# Firestore Security Rules

Datei: [`firestore.rules`](../firestore.rules). Tests: [`rules-tests/`](../rules-tests) (laufen in CI im Firestore-Emulator).

## Stufe 1 (jetzt): Lücke schließen, Live-App unverändert

| Vorher (offen) | Nachher |
|---|---|
| Jeder mit dem öffentlichen API-Key kann **alle** Dokumente auflisten und abfragen (z. B. `collectionGroup('data')`) | Auflisten/Abfragen ist komplett gesperrt. Lesen nur noch einzelner, bekannter Dokumente |
| Beliebige Pfade beschreibbar | Nur die Pfade, die `Drill.html` nutzt |
| Dokumente löschbar | Löschen gesperrt (die App löscht nie Dokumente) |
| Gefüllte Listen per Bug leerbar | Eine Liste mit ≥ 3 Einträgen (Pläne, Drills, Saison, geteilte Pläne, Templates) kann nicht auf 0 gesetzt werden |

Was Stufe 1 **nicht** löst: Wer ein Kürzel oder Team-ID kennt/errät, kann dessen Dokumente weiter lesen und ändern. Das geht erst mit Google Login (Stufe 2: nur eigene Daten, nur Team-Mitglieder).

Nebenwirkung: Wer in der Live-App von ≥ 3 Plänen alle auf einmal löscht, bekommt „Speichern fehlgeschlagen“. In der Praxis tritt das nur beim Datenverlust-Bug auf.

Geprüft: alle 48 genutzten Dokumente aus dem Backup vom 15.12.2026 bleiben lesbar und unverändert speicherbar. Nur das ungenutzte, leere Altdokument `teams/wieselherren2/data/plans` ist nicht mehr erreichbar.

## Einspielen (David, Firebase Console)

1. https://console.firebase.google.com/project/wiesel2app/firestore/rules öffnen.
2. **Die aktuellen Regeln komplett kopieren und sichern** (Rollback).
3. Inhalt von `firestore.rules` einfügen → **Veröffentlichen**. Wirkt nach ca. 1 Minute.
4. Live-App neu laden (am besten auch am iPhone): Pläne, Drills, Saison sichtbar? Einen Plan speichern → „Gespeichert“?
5. Falls etwas hakt: gesicherte alte Regeln wieder einfügen und veröffentlichen.

Alternativ per CLI (`firebase deploy --only firestore:rules`), wenn ein Firebase-Zugang eingerichtet ist.
