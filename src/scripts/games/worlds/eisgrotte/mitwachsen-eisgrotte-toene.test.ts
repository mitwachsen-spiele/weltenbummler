// Die vollständige Liste der Töne in der Eisgrotte (docs/games/eisgrotte.md, „Alle Töne in der Eisgrotte“, #255 X3e;
// Hub-Seite, Schritt e: „Töne“) stimmt mit dem Code überein, wie die Listen von Pyramide und Garten oben
// (worlds/garten/mitwachsen-garten-toene.test.ts): Jede Antwort jedes Wesens und jedes Ereignis der Geschichte läuft durch
// den Ton-Haken der Eisgrotte (`view.score`); klingt es, nennt seine Zeile jede Note (aus den Frequenzen gerechnet, ein
// Gleiten um einen Ganzton oder mehr auch mit seiner Zielnote). Dazu: Melden („nah“) ist still, alles ist leise und kurz,
// aus der C-Pentatonik (das Rauschen von Pusten und Schmelzen hat keine Note), und die gebauten Töne (Tür, Eistreppe,
// Raus, Mond-Knopf, Geheimweg, Morgen-Ruf, knirschende Schritte) stehen mit Namen da.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { InsideEvent } from '../../mitwachsen-pack-types';
import { packScore } from '../../mitwachsen-view';
import { RAUSCHEN, type Scored } from '../../sfx';
import { inPenta, missingNotes, nameOf, toneTable } from '../../test-inside-toene';
import { view } from './index';
import { GESCHICHTE_TOENE } from './mitwachsen-eisgrotte-geschichte-look';
import { EISGROTTE_ARTEN, ZAPFEN_ARTEN, type EisgrotteArt } from './mitwachsen-eisgrotte-wesen';

/** Die Zeilen der Liste „Alle Töne in der Eisgrotte“ (Schritt e), je Zeile die Zellen ohne Rand */
const table = () => toneTable(readFileSync('docs/games/eisgrotte.md', 'utf8'), '### Alle Töne in der Eisgrotte');

/** Die Zeile je Wesen (seine Antwort); die sieben Eiszapfen teilen sich eine Zeile */
const ROW = (who: EisgrotteArt): string =>
  (ZAPFEN_ARTEN as readonly string[]).includes(who)
    ? 'Eiszapfen'
    : ({ kruemel: 'Eiskrümel „flöck“', silberfisch: 'Silberfisch „blubb“', fisch: 'Fisch „plopp“' } as const)[
        who as 'kruemel' | 'silberfisch' | 'fisch'
      ];
/** Die Zeile je Ereignis der Geschichte */
const STORY_ROW: Readonly<Record<string, string>> = {
  pusten: 'Freipusten',
  fensterglanz: 'Fenster glänzt',
  flockenglanz: 'Flocke glitzert',
  schmelzwand: 'Schmelzwand',
  flocke: 'Flocke leuchtet',
};

describe('Alle Töne in der Eisgrotte (#255 X3e)', () => {
  const rows = table();
  const row = (label: string) => rows.filter(([first]) => first === label);

  /** Wesen und Geschichte: Ereignis, Zeile, Töne */
  const all = (): [string, string, Scored[]][] => [
    ...(Object.keys(EISGROTTE_ARTEN) as EisgrotteArt[]).map((who): [string, string, Scored[]] => [
      who,
      ROW(who),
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
    expect(missingNotes(rows, all())).toEqual([]);
  });

  it('leise, kurz und aus der C-Pentatonik; Melden („nah“) ist still', () => {
    for (const [who, , score] of all())
      for (const t of score) {
        expect(t[3], who).toBeLessThanOrEqual(0.03);
        expect(t[5] + t[1], who).toBeLessThanOrEqual(1.2);
        if (t[2] !== RAUSCHEN) expect(inPenta(t[0]), `${who}: ${nameOf(t[0])}`).toBe(true);
      }
    for (const who of Object.keys(EISGROTTE_ARTEN))
      expect(packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'nah' }), who).toEqual([]);
  });

  it('die gebauten Töne stehen mit Namen da: Tür, Eistreppe, Raus, Mond-Knopf, Geheimweg, Morgen-Ruf, Schritte', () => {
    // Flug gehört der Pyramide, der Korb-Aufzug dem Garten; die Eisgrotte hat die Schmelzwand als Geheimweg
    const whats: Partial<Record<InsideEvent['what'], string>> = {
      in: 'Tür hinein',
      stair: 'Eistreppe',
      out: 'Tür hinaus zu Fuß, Raus-Knopf',
      raus: 'Tür hinaus zu Fuß, Raus-Knopf',
      mond: 'Mond-Knopf',
      geheim: 'Hindurch',
      morgen: 'Morgen-Ruf',
    };
    expect(Object.entries(whats).filter(([, label]) => row(label).length !== 1)).toEqual([]);
    expect(row('Schritte')).toHaveLength(1);
    // der Spalt selbst hat keinen eigenen Ton: hinein die Glocke, schlafend das Anstoßen wie an allem Festen
    expect(row('Spalt schläft')[0]?.join(' | ')).toContain('kein eigener Ton');
  });
});
