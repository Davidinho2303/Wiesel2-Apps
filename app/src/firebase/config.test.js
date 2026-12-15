import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LIVE_PROJECT_ID } from './config.js';

describe('Beta-Config', () => {
  it.each(['.env.production', '.env.development'])('%s zeigt nie auf das Live-Projekt', (f) => {
    const env = readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
    const id = env.match(/^VITE_FIREBASE_PROJECT_ID=(.*)$/m)?.[1];
    expect(id).toBeTruthy();
    expect(id).not.toBe(LIVE_PROJECT_ID);
  });
});
