#!/usr/bin/env node
/*
 * assistr – Firestore-Backup über die REST-API (nur lesend, ohne Browser)
 *
 *   node scripts/backup/firestore-export-rest.mjs <zielordner>
 *
 * Gleiches Ausgabeformat wie firestore-export.console.js (ohne localStorage).
 * Nutzt den öffentlichen Web-API-Key. Funktioniert nur, solange die Security
 * Rules unauthentifiziertes Lesen erlauben. Optional: FIREBASE_ID_TOKEN setzen.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const PROJECT = process.env.FIREBASE_PROJECT || 'wiesel2app';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyCySvMOiRgKSkclyZViGC_bEpCu4AZ0a8k';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const headers = { 'Content-Type': 'application/json' };
if (process.env.FIREBASE_ID_TOKEN) headers.Authorization = `Bearer ${process.env.FIREBASE_ID_TOKEN}`;

const outDir = process.argv[2];
if (!outDir) { console.error('Aufruf: node firestore-export-rest.mjs <zielordner>'); process.exit(1); }

// Firestore-REST-Werte in dasselbe JSON wie das Konsolen-Skript umwandeln
const val = (v) => {
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) {
    const ms = Date.parse(v.timestampValue);
    return { __type: 'timestamp', seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6, iso: v.timestampValue };
  }
  if ('geoPointValue' in v) return { __type: 'geopoint', ...v.geoPointValue };
  if ('referenceValue' in v) return { __type: 'ref', path: v.referenceValue.split('/documents/')[1] };
  if ('bytesValue' in v) return { __type: 'bytes', base64: v.bytesValue };
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) return fields(v.mapValue.fields || {});
  throw new Error('Unbekannter Typ: ' + Object.keys(v));
};
const fields = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, val(v)]));
const relPath = (name) => name.split('/documents/')[1];

const out = {
  meta: { exportedAt: new Date().toISOString(), projectId: PROJECT, via: 'rest' },
  docs: {}, localStorage: {}, errors: [],
};

async function listCollection(coll) {
  let pageToken = '';
  let n = 0;
  do {
    const url = `${BASE}/${coll}?key=${KEY}&pageSize=300${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const res = await fetch(url, { headers });
    const j = await res.json();
    if (!res.ok) throw new Error(`${coll}: HTTP ${res.status} ${j.error?.message}`);
    for (const d of j.documents || []) { out.docs[relPath(d.name)] = fields(d.fields || {}); n++; }
    pageToken = j.nextPageToken || '';
  } while (pageToken);
  return n;
}

async function collectionGroup(id) {
  const res = await fetch(`${BASE}:runQuery?key=${KEY}`, {
    method: 'POST', headers,
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: id, allDescendants: true }] } }),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(`collectionGroup ${id}: HTTP ${res.status} ${JSON.stringify(j).slice(0, 300)}`);
  let n = 0;
  for (const r of j) {
    if (r.error) throw new Error(JSON.stringify(r.error));
    if (r.document) { out.docs[relPath(r.document.name)] = fields(r.document.fields || {}); n++; }
  }
  return n;
}

for (const [label, fn] of [
  ['public', () => listCollection('public')],
  ['joinCodes', () => listCollection('joinCodes')],
  ['collectionGroup data', () => collectionGroup('data')],
]) {
  try { console.log(`[BACKUP] ${label}: ${await fn()} Dokumente`); }
  catch (e) { out.errors.push({ label, message: e.message }); console.warn(`[BACKUP] ${label} FEHLER: ${e.message}`); }
}

const paths = Object.keys(out.docs);
const users = [...new Set(paths.filter((p) => p.startsWith('users/')).map((p) => p.split('/')[1]))].sort();
const teams = [...new Set(paths.filter((p) => p.startsWith('teams/')).map((p) => p.split('/')[1]))].sort();
const count = (p, key) => (Array.isArray(out.docs[p]?.[key]) ? out.docs[p][key].length : 0);
const media = new Set();
JSON.stringify(out.docs).replace(/https:\/\/firebasestorage\.googleapis\.com\/[^"\\\s]+/g, (u) => media.add(u));
out.meta.summary = {
  documents: paths.length, users, teams, mediaUrls: media.size,
  perUser: Object.fromEntries(users.map((u) => [u, {
    plans: count(`users/${u}/data/plans`, 'plans'),
    drills: count(`users/${u}/data/drills`, 'drills'),
    templates: count(`users/${u}/data/planTemplates`, 'templates'),
  }])),
  perTeam: Object.fromEntries(teams.map((t) => [t, {
    drills: count(`teams/${t}/data/drills`, 'drills'),
    sharedPlans: count(`teams/${t}/data/sharedPlans`, 'plans'),
    sharedTemplates: count(`teams/${t}/data/sharedTemplates`, 'templates'),
    seasonPhases: count(`teams/${t}/data/seasons`, 'phases'),
  }])),
  public: {
    drills: count('public/drills', 'drills'), plans: count('public/plans', 'plans'), templates: count('public/templates', 'templates'),
  },
};
out.mediaUrls = [...media].sort();

await mkdir(outDir, { recursive: true });
const file = path.join(outDir, `assistr-backup-${out.meta.exportedAt.replace(/[:.]/g, '-')}.json`);
await writeFile(file, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out.meta.summary, null, 2));
if (out.errors.length) { console.warn('[BACKUP] UNVOLLSTÄNDIG:', out.errors); process.exitCode = 2; }
console.log(`[BACKUP] Fertig: ${file}`);
