// Die vollständige Liste der Töne im Biberbau (docs/games/biberbau.md, „Alle Töne im Biberbau“, #255 X6e; Hub-Seite,
// Schritt e: „Töne“) stimmt mit dem Code überein, wie in Garten oben, Eisgrotte, Glutküche und Wolkenschloss (neutral
// test-inside-toene.ts): Jede Antwort jedes Wesens und jedes Ereignis der Geschichte läuft durch den Ton-Haken des
// Biberbaus (`view.score`); klingt es, nennt seine Zeile jede Note, ein Gleiten um einen Ganzton oder mehr auch die
// Zielnote. Dazu: Melden („nah“) ist still, alles leise, kurz, aus der C-Pentatonik, die gebauten Töne stehen mit Namen
// da. Die Damm-Aufgabe draußen gehört dem Wald-Paket (Pakete importieren einander nicht): Ihre Töne stehen in
// docs/games/waldwelt.md und werden in worlds/wald/mitwachsen-damm.test.ts geprüft.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { InsideEvent } from '../../mitwachsen-pack-types';
import { packScore } from '../../mitwachsen-view';
import { RAUSCHEN, type Scored } from '../../sfx';
import { glides, inPenta, missingNotes, nameOf, toneTable } from '../../test-inside-toene';
import { view } from './index';
import { GESCHICHTE_TOENE } from './mitwachsen-biberbau-geschichte-look';
import { BIBERBAU_ARTEN, type BiberbauArt } from './mitwachsen-biberbau-wesen';

/** Die Zeilen der Liste „Alle Töne im Biberbau“ (Schritt e) */
const table = () => toneTable(readFileSync('docs/games/biberbau.md', 'utf8'), '### Alle Töne im Biberbau');

const ROW: Readonly<Record<BiberbauArt, string>> = {
  moospuschel: 'Moospuschel „mpf“',
  biber: 'Großer Biber „hihi“',
  teichfisch: 'Teichfisch „blubb“',
  biberkind: 'Biberkind „hihi“',
};
const STORY_ROW: Readonly<Record<string, string>> = {
  nehmen: 'Nehmen',
  stopfen: 'Stopfen',
  zu: 'Loch zu',
  lichter: 'Lichterkette',
  hintertuer: 'Hintertür',
};

describe('Alle Töne im Biberbau (#255 X6e)', () => {
  const rows = table();
  const row = (label: string) => rows.filter(([first]) => first === label);
  const all = (): [string, string, Scored[]][] => [
    ...(Object.keys(BIBERBAU_ARTEN) as BiberbauArt[]).map((who): [string, string, Scored[]] => [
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

  it('jede Antwort jedes Wesens, jedes Ereignis der Geschichte: genau eine Zeile, die jede Note nennt', () => {
    expect(Object.keys(STORY_ROW).sort()).toEqual(Object.keys(GESCHICHTE_TOENE).sort());
    expect(missingNotes(rows, all())).toEqual([]);
  });

  it('leise, kurz, aus der C-Pentatonik, keiner über C6; Melden („nah“) ist still', () => {
    for (const [who, , score] of all()) {
      expect(score.length, who).toBeGreaterThan(0);
      for (const t of score) {
        expect(t[3], who).toBeLessThanOrEqual(0.04);
        expect(t[1], who).toBeLessThanOrEqual(1);
        if (t[2] === RAUSCHEN) continue;
        expect(inPenta(t[0]), `${who}: ${nameOf(t[0])}`).toBe(true);
        expect(t[0], who).toBeLessThanOrEqual(1046.5);
        if (glides(t)) expect(inPenta(t[0] * t[4]), `${who}: bis ${nameOf(t[0] * t[4])}`).toBe(true);
      }
      expect(Math.max(...score.map((t) => t[5] + t[1])), who).toBeLessThanOrEqual(1.6);
    }
    for (const who of Object.keys(BIBERBAU_ARTEN))
      expect(packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'nah' }), who).toEqual([]);
  });

  it('die gebauten Töne stehen mit Namen da: Tür, Treppe, Raus, Mond-Knopf, Hindurch, Morgen-Ruf, Schritte', () => {
    const whats: Partial<Record<InsideEvent['what'], string>> = {
      in: 'Tür hinein',
      stair: 'Treppe',
      out: 'Tür hinaus zu Fuß, Raus-Knopf',
      raus: 'Tür hinaus zu Fuß, Raus-Knopf',
      mond: 'Mond-Knopf',
      geheim: 'Hindurch',
      morgen: 'Morgen-Ruf',
    };
    expect(Object.entries(whats).filter(([, label]) => row(label).length !== 1)).toEqual([]);
    expect(row('Schritte')).toHaveLength(1);
    expect(row('Eingang schläft')[0]?.join(' | ')).toContain('kein eigener Ton');
  });
});
