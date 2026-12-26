// Die vollständige Liste der Töne im Garten oben (docs/games/garten-oben.md, „Alle Töne im Garten“, #255 X1e; Hub-Seite,
// Schritt e: „Töne“) stimmt mit dem Code überein, wie die Liste der Pyramide (mitwachsen-pyramide-toene.test.ts): Jede
// Antwort jedes Wesens und jedes Ereignis der Geschichte läuft durch den Ton-Haken des Gartens (`view.score`); klingt es,
// nennt seine Zeile jede Note (aus den Frequenzen gerechnet, ein Gleiten um einen Ganzton oder mehr auch mit seiner
// Zielnote). Dazu: Melden („nah“) ist still, alles ist leise und kurz, aus der C-Pentatonik, und die gebauten Töne
// (Tür, Wurzeltreppe, Raus, Mond-Knopf, Korb-Aufzug, Morgen-Ruf, Wasser holen und gießen) stehen mit Namen da.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { InsideEvent } from '../../mitwachsen-pack-types';
import { packScore } from '../../mitwachsen-view';
import type { Scored } from '../../sfx';
import { view } from './index';
import { GESCHICHTE_TOENE } from './mitwachsen-garten-geschichte-look';
import { GARTEN_ARTEN, type GartenArt } from './mitwachsen-garten-wesen';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'H'];
const midiOf = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));
/** Name der nächsten Note (A4 = 440 Hz), H statt B wie im Deutschen */
const nameOf = (hz: number): string => `${NAMES[midiOf(hz) % 12]}${Math.floor(midiOf(hz) / 12) - 1}`;
/** Gleitet ein Ton um einen Ganzton oder mehr, zählt auch seine Zielnote */
const glides = (t: Scored) => Math.abs(12 * Math.log2(t[4])) >= 2;
const namesOf = (score: readonly Scored[]): string[] =>
  score.flatMap((t) => (glides(t) ? [nameOf(t[0]), nameOf(t[0] * t[4])] : [nameOf(t[0])]));

/** Die Zeilen der Liste „Alle Töne im Garten“ (Schritt e), je Zeile die Zellen ohne Rand */
function table(): string[][] {
  const doc = readFileSync('docs/games/garten-oben.md', 'utf8');
  const from = doc.indexOf('### Alle Töne im Garten\n');
  expect(from, 'Abschnitt „Alle Töne im Garten“').toBeGreaterThan(0);
  const end = doc.slice(from + 1).search(/\n#{2,3} /);
  return doc
    .slice(from, end < 0 ? undefined : from + 1 + end)
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| ---') && !l.startsWith('| Ton '))
    .map((l) => l.slice(2, -2).split(' | '));
}
/** Nennt `line` die Note `n` als ganzes Wort („C5“ nicht in „C56“)? */
const said = (line: string, n: string) => new RegExp(`(^|[^A-Z#])${n}(?![0-9])`).test(line);

/** Die Zeile je Wesen (seine Antwort) */
const ROW: Readonly<Record<GartenArt, string>> = {
  tropfi: 'Tropfi „plip“',
  knospi: 'Knospi „mmh“',
  sonnenblume: 'Sonnenblume „mmh“',
};
/** Die Zeile je Ereignis der Geschichte */
const STORY_ROW: Readonly<Record<string, string>> = {
  bluete: 'Blüte',
  lichtfaenger: 'Lichtfänger dreht sich',
  lichtglanz: 'Lichtfänger glänzt',
  'sonnenblume-auf': 'Sonnenblume geht auf',
};
/** Die C-Pentatonik: C D E G A */
const PENTA = new Set([0, 2, 4, 7, 9]);

describe('Alle Töne im Garten (#255 X1e)', () => {
  const rows = table();
  const row = (label: string) => rows.filter(([first]) => first === label);

  /** Wesen und Geschichte: Ereignis, Zeile, Töne */
  const all = (): [string, string, Scored[]][] => [
    ...(Object.keys(GARTEN_ARTEN) as GartenArt[]).map((who): [string, string, Scored[]] => [
      who,
      ROW[who],
      packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' }),
    ]),
    ...Object.entries(STORY_ROW).map(([who, label]): [string, string, Scored[]] => [
      who,
      label,
      packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' }),
    ]),
  ];

  it('jede Antwort jedes Wesens und jedes Ereignis der Geschichte: genau eine Zeile, die jede Note nennt', () => {
    expect(Object.keys(STORY_ROW).sort()).toEqual(Object.keys(GESCHICHTE_TOENE).sort());
    const bad: string[] = [];
    for (const [who, label, score] of all()) {
      const hits = row(label);
      if (!score.length || hits.length !== 1) {
        bad.push(`${who}: ${score.length} Töne, ${hits.length} Zeilen „${label}“`);
        continue;
      }
      const line = hits[0]!.join(' | ');
      for (const n of namesOf(score)) if (!said(line, n)) bad.push(`${label}: ${n} fehlt`);
    }
    expect(bad).toEqual([]);
  });

  it('leise, kurz und aus der C-Pentatonik; Melden („nah“) ist still', () => {
    for (const [who, , score] of all())
      for (const t of score) {
        expect(t[3], who).toBeLessThanOrEqual(0.03);
        expect(t[5] + t[1], who).toBeLessThanOrEqual(1.2);
        expect(PENTA.has(midiOf(t[0]) % 12), `${who}: ${nameOf(t[0])}`).toBe(true);
      }
    for (const who of Object.keys(GARTEN_ARTEN))
      expect(packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'nah' }), who).toEqual([]);
  });

  it('die gebauten Töne stehen mit Namen da: Tür, Wurzeltreppe, Raus, Mond-Knopf, Korb-Aufzug, Morgen-Ruf, Wasser holen und gießen', () => {
    // Geheimgang und Flug gehören der Pyramide; der Garten hat den Korb-Aufzug
    const whats: Partial<Record<InsideEvent['what'], string>> = {
      in: 'Tür hinein',
      stair: 'Wurzeltreppe',
      out: 'Tür hinaus zu Fuß, Raus-Knopf',
      raus: 'Tür hinaus zu Fuß, Raus-Knopf',
      mond: 'Mond-Knopf',
      sinken: 'Korb-Aufzug',
      morgen: 'Morgen-Ruf',
    };
    expect(Object.entries(whats).filter(([, label]) => row(label).length !== 1)).toEqual([]);
    expect(row('Wasser holen, gießen')).toHaveLength(1);
    // die Tür selbst hat keinen eigenen Ton: hinein die Glocke, schlafend das Anstoßen wie an allem Festen
    expect(row('Tür schläft')[0]?.join(' | ')).toContain('kein eigener Ton');
  });
});
