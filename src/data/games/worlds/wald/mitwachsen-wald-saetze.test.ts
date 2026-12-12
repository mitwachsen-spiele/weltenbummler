// Sätze der Wald-Welt zum Vorlesen (#147 Aufgabe 10): wortgleich aus dem Entwurf und in der Doku, noch keine Aufnahme
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WALD_LINES, WALD_VOICES } from './mitwachsen-wald-saetze';

describe('Wald-Welt: Sätze zum Vorlesen', () => {
  it('„Gute Nacht, Riesenbaum.“ zur guten Nacht am Waldbett, wortgleich aus dem Entwurf und in der Doku; noch keine Aufnahme', () => {
    expect(WALD_LINES).toEqual({ nacht: 'Gute Nacht, Riesenbaum.' });
    const doc = readFileSync('docs/games/waldwelt.md', 'utf8').replace(/\s+/g, ' ');
    for (const line of Object.values(WALD_LINES)) {
      expect(doc).toContain(`„${line}“`);
      expect(line, line).not.toMatch(/Feuer|heiß|brennt|Gefahr|Flamme|Angst/i);
      expect(line.length, line).toBeLessThan(60); // kurz, gut 1 s gesprochen
    }
    expect(WALD_VOICES).toEqual({});
  });
});
