// Alle Firestore-Pfade an einer Stelle. Anders als in Drill.html gibt es
// KEINE Fallbacks auf 'wiesel2' oder 'anonymous': fehlt User oder Team,
// wird geworfen statt in ein falsches Dokument zu schreiben.

const ID = /^[a-z0-9_-]+$/i;

function need(kind, value) {
  if (typeof value !== 'string' || !ID.test(value)) {
    throw new Error(`[paths] Ungültige ${kind}-ID: ${JSON.stringify(value)}`);
  }
  return value;
}

export const publicDoc = {
  drills: () => ['public', 'drills'],
  plans: () => ['public', 'plans'],
  templates: () => ['public', 'templates'],
};

export const teamDoc = {
  drills: (t) => ['teams', need('Team', t), 'data', 'drills'],
  sharedPlans: (t) => ['teams', need('Team', t), 'data', 'sharedPlans'],
  sharedTemplates: (t) => ['teams', need('Team', t), 'data', 'sharedTemplates'],
  seasons: (t) => ['teams', need('Team', t), 'data', 'seasons'],
  meta: (t) => ['teams', need('Team', t), 'data', 'meta'],
  profile: (t) => ['teams', need('Team', t), 'data', 'profile'],
};

export const userDoc = {
  profile: (u) => ['users', need('User', u), 'data', 'profile'],
  drills: (u) => ['users', need('User', u), 'data', 'drills'],
  plans: (u) => ['users', need('User', u), 'data', 'plans'],
  planTemplates: (u) => ['users', need('User', u), 'data', 'planTemplates'],
  // Alt-Saison vor der Team-Migration, nur noch lesend
  legacySeasons: (u) => ['users', need('User', u), 'data', 'seasons'],
};

export const joinCodeDoc = (code) => ['joinCodes', need('Join-Code', code)];
