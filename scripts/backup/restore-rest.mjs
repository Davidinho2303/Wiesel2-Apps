#!/usr/bin/env node
/*
 * assistr – Backup in ein DEV-Firebase-Projekt einspielen (REST, ohne Admin-Schlüssel)
 *
 *   FIREBASE_PROJECT=wiesel2app-dev FIREBASE_API_KEY=... \
 *     node scripts/backup/restore-rest.mjs <assistr-backup-….json>
 *
 * Schreibt jedes Dokument aus "docs" per PATCH (anlegen/überschreiben). Funktioniert,
 * weil firestore.rules das Schreiben der bekannten Pfade erlaubt; Pfade, die die
 * Regeln nicht kennen, werden übersprungen und gemeldet.
 *
 * Weigert sich, in das Live-Projekt wiesel2app zu schreiben.
 */
import { readFile } from 'node:fs/promises';

const PROJECT = process.env.FIREBASE_PROJECT;
const KEY = process.env.FIREBASE_API_KEY;
const file = process.argv[2];
if (!PROJECT || !KEY || !file) {
  console.error('Aufruf: FIREBASE_PROJECT=… FIREBASE_API_KEY=… node restore-rest.mjs <backup.json>');
  process.exit(1);
}
if (PROJECT === 'wiesel2app') {
  console.error('ABBRUCH: Dieses Skript schreibt nie in das Live-Projekt wiesel2app.');
  process.exit(1);
}
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const enc = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  switch (v.__type) {
    case 'timestamp': return { timestampValue: v.iso || new Date(v.seconds * 1000 + Math.floor(v.nanoseconds / 1e6)).toISOString() };
    case 'geopoint': return { geoPointValue: { latitude: v.latitude, longitude: v.longitude } };
    case 'ref': return { referenceValue: `projects/${PROJECT}/databases/(default)/documents/${v.path}` };
    case 'bytes': return { bytesValue: v.base64 };
  }
  return { mapValue: { fields: encFields(v) } };
};
const encFields = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, enc(x)]));

const { docs } = JSON.parse(await readFile(file, 'utf8'));
let ok = 0;
const failed = [];
for (const [path, data] of Object.entries(docs)) {
  const res = await fetch(`${BASE}/${path}?key=${KEY}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: encFields(data) }),
  });
  if (res.ok) ok++;
  else failed.push(`${path}: HTTP ${res.status} ${(await res.json()).error?.message || ''}`);
}
console.log(`${ok} von ${Object.keys(docs).length} Dokumenten nach ${PROJECT} geschrieben.`);
if (failed.length) console.log('Nicht geschrieben:\n  ' + failed.join('\n  '));
