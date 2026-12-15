#!/usr/bin/env node
/*
 * assistr – Medien aus einem Backup sichern (nur lesend)
 *
 *   node scripts/backup/download-media.mjs <assistr-backup-….json> [zielordner]
 *
 * Lädt jede Firebase-Storage-URL aus "mediaUrls" herunter und schreibt
 * media-report.json mit Status pro URL (ok / kaputt). Braucht Node 18+.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const [file, outArg] = process.argv.slice(2);
if (!file) {
  console.error('Aufruf: node download-media.mjs <backup.json> [zielordner]');
  process.exit(1);
}
const backup = JSON.parse(await readFile(file, 'utf8'));
const urls = backup.mediaUrls || [];
const outDir = outArg || path.join(path.dirname(file), path.basename(file, '.json') + '-media');
await mkdir(outDir, { recursive: true });

const nameFor = (url) => {
  const m = url.match(/\/o\/([^?]+)/);
  const storagePath = m ? decodeURIComponent(m[1]) : 'unbekannt';
  const safe = storagePath.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-120);
  return { storagePath, file: `${createHash('sha1').update(url).digest('hex').slice(0, 8)}_${safe}` };
};

const report = [];
let ok = 0;
for (const [i, url] of urls.entries()) {
  const { storagePath, file: f } = nameFor(url);
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(path.join(outDir, f), buf);
    report.push({ url, storagePath, file: f, bytes: buf.length, status: 'ok' });
    ok++;
  } catch (e) {
    report.push({ url, storagePath, status: 'fehler', error: e.message });
  }
  process.stdout.write(`\r${i + 1}/${urls.length}`);
}
await writeFile(path.join(outDir, 'media-report.json'), JSON.stringify(report, null, 2));
console.log(`\n${ok} von ${urls.length} Dateien gesichert in ${outDir}`);
const bad = report.filter((r) => r.status !== 'ok');
if (bad.length) console.log(`${bad.length} URLs kaputt, Details in media-report.json`);
