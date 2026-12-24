// Sätze der Wüstenwelt zum Vorlesen (#217 Aufgabe 12): wortgleich aus dem Entwurf und in der Doku, noch keine Aufnahme
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SAND_LINES, SAND_VOICES } from './mitwachsen-sand-saetze';

describe('Wüstenwelt: Sätze zum Vorlesen', () => {
  it('„Gute Nacht, kleine Oase.“ zur guten Nacht im Zeltbett, wortgleich aus dem Entwurf und in der Doku; noch keine Aufnahme', () => {
    expect(SAND_LINES).toEqual({ nacht: 'Gute Nacht, kleine Oase.' });
    const doc = readFileSync('docs/games/wuestenwelt.md', 'utf8').replace(/\s+/g, ' ');
    for (const line of Object.values(SAND_LINES)) {
      expect(doc).toContain(`„${line}“`);
      expect(line, line).not.toMatch(/Feuer|heiß|brennt|Gefahr|Flamme|Angst|Sturm/i);
      expect(line.length, line).toBeLessThan(60); // kurz, gut 1 s gesprochen
    }
    expect(SAND_VOICES).toEqual({});
  });
});
