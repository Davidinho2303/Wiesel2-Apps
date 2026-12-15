# Bestandsaufnahme `Drill.html` (Stand 15.12.2026)

Grundlage: `Drill.html` im Repo (8.092 Zeilen), verglichen mit `assistr_bauplan.md` (Stand März 2026) und dem Projekt-Briefing.
Wo Doku und Code sich widersprechen, gilt der Code. Zeilennummern beziehen sich auf `Drill.html`.

## 1. Abweichungen zwischen Doku und Code

| Thema | Doku sagt | Code macht |
|---|---|---|
| Doppelte Definitionen `fbLeaveTeam`, `fbSaveDrill` | doppelt im Module-Scope | jeweils nur noch einmal definiert (1510, 1596). Punkt ist erledigt. |
| Firestore-Pfade | `users/{k}/data/` = profile, drills, plans, planTemplates | zusätzlich **`users/{k}/data/seasons`** (Alt-Saison, wird einmalig nach `teams/{t}/data/seasons` kopiert, 1236–1256). Muss ins Backup und darf beim Umbau nicht verloren gehen. |
| Default-Team / -User | nicht dokumentiert | Pfad-Funktionen fallen auf `teams/wiesel2/…` bzw. `users/anonymous/…` zurück, wenn `currentTeam`/`currentUser` leer sind (1154–1166). Ein Write in diesem Zustand landet im falschen Dokument. |
| `fbSetSyncing`, `_fbGetDoc`, `_fbSaveLang` | fehlen in der API-Liste | existieren (1647, 1424, 1738) |
| `savedPlans` | lokale Variable | `let savedPlans` (2953) plus `Object.defineProperty(window, 'savedPlans', …)` (2958) als Brücke. Der Snapshot-Listener schreibt über `window.savedPlans`. |
| Profil-Feld `isAdmin` | `ADMINS = ['david']` hardcoded | beides: hardcoded-Liste **und** `isAdmin: kuerzel === 'david'` beim Anlegen des Profils (1438) |

## 2. Datenverlust-Risiken im heutigen Code

Das sind die Stellen, die der Neubau zuerst absichern muss. Die Live-App wird dafür **nicht** angefasst.

1. **Race Condition beim Login** (bekannt): `_doLogin()` setzt `savedPlans = []` (7371). Jeder `saveToStorage()` vor dem ersten Snapshot schreibt `[]` nach `users/{k}/data/plans` und spiegelt das zusätzlich nach `sharedPlans`.
2. **`fbSaveDrills` schreibt alle drei Drill-Dokumente komplett neu** (1613) aus `window.DRILLS`. Es wird beim Anlegen, Bearbeiten, Löschen und KI-Import eines Drills aufgerufen (3186, 3472, 3505), nicht nur beim Massen-Import. Folgen:
   - Ist ein Listener (z. B. public) noch nicht geladen, werden dessen Drills mit `[]` überschrieben.
   - Drills **ohne gültigen `scope`** fallen durch alle drei Filter und werden beim nächsten Speichern gelöscht. Team-Drills werden beim Laden gepatcht (1188); Personal-Drills aus Altdaten nicht.
   - Parallele Änderungen anderer Team-Mitglieder gehen verloren (Last write wins aufs ganze Dokument).
3. **`sharedPlans`/`sharedTemplates` per Read-Modify-Write** ohne Transaktion (1634–1639, 1657–1705). Speichern zwei Trainer fast gleichzeitig, gewinnt einer.
4. **Automatische Patch-Writes beim Laden** (1192, 1209): fehlende/falsche `scope`-Felder werden sofort zurückgeschrieben, auch auf `public/drills`.
5. **Kein Guard gegen leere Arrays** in `fbSavePlans`, `fbSaveDrills`, `fbSaveTemplates`.
6. **Fehler werden geschluckt** (`catch(e) {}` bzw. nur `console.warn`). Ein fehlgeschlagener Write fällt dem Nutzer nur über die Statuszeile auf.

## 3. Konsequenzen für den Neubau

- Zentrale Write-Schicht in `src/firebase/` mit `loaded`-Flag **pro Dokument**. Schreiben ist erst nach dem ersten Server-Snapshot erlaubt, und ein leeres Array über ein nicht-leeres nur mit expliziter Bestätigung.
- Einzelne Drills/Pläne über Transaktionen ändern (Element per ID ersetzen), nicht ganze Listen aus dem Client-State zurückschreiben.
- `scope` beim Lesen normalisieren (wie `phase`/`spielphase`), aber nicht automatisch zurückschreiben.
- Keine Fallback-Pfade (`wiesel2`, `anonymous`). Ohne User/Team wird nicht geschrieben.
- Tests genau für diese Fälle: Login/User-Wechsel, Drill speichern mit teilweise geladenen Scopes, Drill ohne `scope`, paralleles Speichern in `sharedPlans`.

## 4. Backup

Siehe [`scripts/backup/README.md`](../scripts/backup/README.md).
