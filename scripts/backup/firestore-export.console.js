/*
 * assistr – Firestore-Backup (nur lesend)
 *
 * Ausführen: Live-App öffnen (https://davidinho2303.github.io/Wiesel2-Apps/Drill.html),
 * eingeloggt warten, bis die Daten geladen sind, dann Entwickler-Konsole öffnen
 * (Desktop-Browser), dieses Skript komplett einfügen und Enter drücken.
 *
 * Das Skript schreibt NICHTS nach Firestore. Es nutzt ausschließlich getDoc/getDocs
 * vom Server (nicht aus dem lokalen Cache) und lädt am Ende eine JSON-Datei herunter.
 */
(async () => {
  const V = '10.12.0';
  const fs = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const { collection, collectionGroup, getDocsFromServer } = fs;
  const db = window._firestoreDb;
  if (!db) throw new Error('window._firestoreDb fehlt – ist die App fertig geladen?');

  const out = {
    meta: {
      exportedAt: new Date().toISOString(),
      projectId: db.app.options.projectId,
      appUrl: location.href,
      currentUser: window.currentUser || null,
      currentTeam: window.currentTeam || null,
      sdk: V,
    },
    docs: {},          // vollständiger Pfad -> Dokumentdaten
    localStorage: {},  // lokale Kopie dieses Geräts (wiesel2_*)
    errors: [],
  };

  // Firestore-Typen (Timestamp, GeoPoint, DocumentReference, Bytes) JSON-sicher machen
  const plain = (v) => {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(plain);
    if (typeof v.toDate === 'function' && 'seconds' in v) return { __type: 'timestamp', seconds: v.seconds, nanoseconds: v.nanoseconds };
    if ('latitude' in v && 'longitude' in v && typeof v.isEqual === 'function') return { __type: 'geopoint', latitude: v.latitude, longitude: v.longitude };
    if (typeof v.path === 'string' && v.firestore) return { __type: 'ref', path: v.path };
    if (typeof v.toBase64 === 'function') return { __type: 'bytes', base64: v.toBase64() };
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = plain(x);
    return o;
  };

  const grab = async (label, q) => {
    try {
      const snap = await getDocsFromServer(q);
      snap.forEach((d) => { out.docs[d.ref.path] = plain(d.data()); });
      console.log(`[BACKUP] ${label}: ${snap.size} Dokumente`);
    } catch (e) {
      out.errors.push({ label, message: e.message, code: e.code });
      console.warn(`[BACKUP] ${label} FEHLER:`, e.code, e.message);
    }
  };

  // Top-Level-Sammlungen mit echten Dokumenten
  await grab('public', collection(db, 'public'));
  await grab('joinCodes', collection(db, 'joinCodes'));
  // Alle Unterkollektionen "data": users/{k}/data/* und teams/{t}/data/*.
  // Nötig, weil users/{k} und teams/{t} selbst meist keine Dokumente sind
  // und sich per collection() nicht auflisten lassen.
  await grab('collectionGroup data', collectionGroup(db, 'data'));

  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith('wiesel2')) out.localStorage[k] = localStorage.getItem(k);
  }

  // Zusammenfassung
  const paths = Object.keys(out.docs);
  const users = new Set(paths.filter((p) => p.startsWith('users/')).map((p) => p.split('/')[1]));
  const teams = new Set(paths.filter((p) => p.startsWith('teams/')).map((p) => p.split('/')[1]));
  const count = (p, key) => (out.docs[p] && Array.isArray(out.docs[p][key]) ? out.docs[p][key].length : 0);
  const media = new Set();
  JSON.stringify(out.docs).replace(/https:\/\/firebasestorage\.googleapis\.com\/[^"\\\s]+/g, (u) => media.add(u));
  out.meta.summary = {
    documents: paths.length,
    users: [...users].sort(),
    teams: [...teams].sort(),
    mediaUrls: media.size,
    perUser: Object.fromEntries([...users].sort().map((u) => [u, {
      plans: count(`users/${u}/data/plans`, 'plans'),
      drills: count(`users/${u}/data/drills`, 'drills'),
      templates: count(`users/${u}/data/planTemplates`, 'templates'),
    }])),
    perTeam: Object.fromEntries([...teams].sort().map((t) => [t, {
      drills: count(`teams/${t}/data/drills`, 'drills'),
      sharedPlans: count(`teams/${t}/data/sharedPlans`, 'plans'),
      sharedTemplates: count(`teams/${t}/data/sharedTemplates`, 'templates'),
      seasonPhases: count(`teams/${t}/data/seasons`, 'phases'),
    }])),
  };
  out.mediaUrls = [...media].sort();

  console.log('[BACKUP] Zusammenfassung:', out.meta.summary);
  console.table(out.meta.summary.perUser);
  console.table(out.meta.summary.perTeam);
  if (out.errors.length) console.warn('[BACKUP] Es gab Fehler – Backup ist UNVOLLSTÄNDIG:', out.errors);

  const stamp = out.meta.exportedAt.replace(/[:.]/g, '-');
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `assistr-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  console.log(`[BACKUP] Fertig: ${a.download}`);
})();
