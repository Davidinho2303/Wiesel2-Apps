import { describe, it, expect } from 'vitest';
import { teamDoc, userDoc, publicDoc, joinCodeDoc } from './paths.js';

describe('paths', () => {
  it('baut die bekannten Pfade aus Drill.html', () => {
    expect(userDoc.plans('david').join('/')).toBe('users/david/data/plans');
    expect(userDoc.planTemplates('david').join('/')).toBe('users/david/data/planTemplates');
    expect(teamDoc.sharedPlans('wieselherren2').join('/')).toBe('teams/wieselherren2/data/sharedPlans');
    expect(publicDoc.drills().join('/')).toBe('public/drills');
    expect(joinCodeDoc('ABC123').join('/')).toBe('joinCodes/ABC123');
  });

  it.each([undefined, null, '', 'a/b', '../x', 42])('wirft bei ungültiger ID %j statt auf Default zu fallen', (bad) => {
    expect(() => userDoc.plans(bad)).toThrow(/Ungültige User-ID/);
    expect(() => teamDoc.drills(bad)).toThrow(/Ungültige Team-ID/);
  });
});
