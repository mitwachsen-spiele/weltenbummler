// Die vollständige Liste der Töne im Wolkenschloss (docs/games/wolkenschloss.md, „Alle Töne im Wolkenschloss“, #255 X5e;
// Hub-Seite, Schritt e: „Töne“) stimmt mit dem Code überein, wie die Listen von Garten oben, Eisgrotte und Glutküche (das
// neutrale Werkzeug test-inside-toene.ts): Jede Antwort jedes Wesens, jeder Sprung und jedes Ereignis der Geschichte läuft
// durch den Ton-Haken des Wolkenschlosses (`view.score`); klingt es, nennt seine Zeile jede Note. Dazu: alles leise, aus
// der C-Pentatonik (das Rauschen von Lied und Kuschelwand hat keine Note), Melden („nah“) still bis auf die Windharfe, die
// im Vorbeigehen klingt (Hub-Seite), das Abheben eines Sprungs still, und die gebauten Töne (Tür, Treppe, Raus,
// Mond-Knopf, Kuschelwand, Morgen-Ruf, Schritte) stehen mit Namen da.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { InsideEvent } from '../../mitwachsen-pack-types';
import { packScore } from '../../mitwachsen-view';
import { RAUSCHEN, type Scored } from '../../sfx';
import { glides, inPenta, missingNotes, nameOf, toneTable } from '../../test-inside-toene';
import { view } from './index';
import { HUEPFKANTEN } from './mitwachsen-wolkenschloss';
import { GESCHICHTE_TOENE } from './mitwachsen-wolkenschloss-geschichte-look';
import { LANDUNG_HZ } from './mitwachsen-wolkenschloss-sprung-look';
import { WOLKENSCHLOSS_ARTEN, type WolkenschlossArt } from './mitwachsen-wolkenschloss-wesen';

/** Die Zeilen der Liste „Alle Töne im Wolkenschloss“ (Schritt e), je Zeile die Zellen ohne Rand */
const table = () => toneTable(readFileSync('docs/games/wolkenschloss.md', 'utf8'), '### Alle Töne im Wolkenschloss');

/** Die Zeile je Wesen (seine Antwort); die zwei Aufzug-Wölkchen teilen sich eine Zeile */
const ROW: Readonly<Record<WolkenschlossArt, string>> = {
  aufzug: 'Aufzug-Wölkchen (beide)',
  'aufzug-klein': 'Aufzug-Wölkchen (beide)',
  pustel: 'Pustel',
  harfe: 'Windharfe',
  sternbild: 'Sternbild',
};
/** Die Zeile je Ereignis von Sprung, Pendel-Wölkchen und Geschichte */
const EVENT_ROW = (who: string): string =>
  who.startsWith('landung-')
    ? 'Landung nach einem Sprung'
    : who.startsWith('pendel')
      ? 'Pendel-Wölkchen'
      : who.startsWith('feder:')
        ? 'Feder'
        : who.startsWith('glocke:')
          ? 'Glocke mit Feder'
          : (
              {
                glocke: 'Glocke ohne Feder',
                lied: 'Wolkenlied',
                vogel: 'Federvögelchen',
                kuschelwand: 'Kuschelwand',
              } as Readonly<Record<string, string>>
            )[who]!;
/** Alle Ereignisse, die klingen: die Landungen je Lücke, das Pendel-Wölkchen, die Geschichte */
const EVENTS = [...HUEPFKANTEN.map((_, n) => `landung-${n}`), 'pendel', 'pendel-ab', ...Object.keys(GESCHICHTE_TOENE)];
const scoreOf = (who: string, act: 'antwort' | 'nah' = 'antwort'): Scored[] =>
  packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act });

describe('Alle Töne im Wolkenschloss (#255 X5e)', () => {
  const rows = table();
  const row = (label: string) => rows.filter(([first]) => first === label);

  /** Wesen, Sprung und Geschichte: Ereignis, Zeile, Töne (die Aufzug-Wölkchen sind still, ihre Zeile sagt es) */
  const all = (): [string, string, Scored[]][] => [
    ...(Object.keys(WOLKENSCHLOSS_ARTEN) as WolkenschlossArt[])
      .filter((who) => !who.startsWith('aufzug'))
      .map((who): [string, string, Scored[]] => [who, ROW[who], scoreOf(who)]),
    ...EVENTS.map((who): [string, string, Scored[]] => [who, EVENT_ROW(who), scoreOf(who)]),
  ];

  it('jede Antwort, jede Landung und jedes Ereignis der Geschichte: genau eine Zeile, die jede Note nennt', () => {
    expect(LANDUNG_HZ).toHaveLength(HUEPFKANTEN.length); // je Lücke ein Ton, keiner zu viel
    // mehrere Ereignisse teilen sich eine Zeile (die vier Federn, die vier Glocken, beide Landungen): Für das Werkzeug
    // zählt je Zeile ein Ereignis mit allen Tönen der Zeile zusammen
    const byRow = new Map<string, Scored[]>();
    for (const [, label, score] of all()) byRow.set(label, [...(byRow.get(label) ?? []), ...score]);
    expect(
      missingNotes(
        rows,
        [...byRow].map(([label, score]) => [label, label, score]),
      ),
    ).toEqual([]);
    for (const [who, , score] of all()) expect(score.length, who).toBeGreaterThan(0);
  });

  it('leise, aus der C-Pentatonik (auch wohin ein Ton gleitet), jede Antwort bald vorbei; das Lied etwas länger', () => {
    for (const [who, , score] of all()) {
      for (const t of score) {
        expect(t[3], who).toBeLessThanOrEqual(0.03);
        // Glocken klingen aus (1,6 s), alles andere ist kurz
        expect(t[1], who).toBeLessThanOrEqual(who.startsWith('glocke') || who === 'lied' ? 1.6 : 1.2);
        if (t[2] === RAUSCHEN) continue;
        expect(inPenta(t[0]), `${who}: ${nameOf(t[0])}`).toBe(true);
        if (glides(t)) expect(inPenta(t[0] * t[4]), `${who}: bis ${nameOf(t[0] * t[4])}`).toBe(true);
      }
      // eine Antwort ist nach höchstens 2,6 s vorbei, das Wolkenlied (einmal, am Ende) nach höchstens 4,5 s
      expect(Math.max(...score.map((t) => t[5] + t[1])), who).toBeLessThanOrEqual(who === 'lied' ? 4.5 : 2.6);
    }
  });

  it('still: das Abheben eines Sprungs, beide Aufzug-Wölkchen und jedes Melden („nah“) außer der Windharfe', () => {
    for (const n of HUEPFKANTEN.keys()) expect(scoreOf(`huepf-${n}`)).toEqual([]);
    for (const who of ['aufzug', 'aufzug-klein'] as const) {
      expect(scoreOf(who), who).toEqual([]);
      expect(scoreOf(who, 'nah'), who).toEqual([]);
    }
    // die Windharfe klingt einmal je Besuch im Vorbeigehen (Hub-Seite „Die Windharfe klingt einmal, wenn er an ihr
    // vorbeigeht“): ihr Melden ist ihre Antwort
    expect(scoreOf('harfe', 'nah')).toEqual(scoreOf('harfe'));
    expect(row('Aufzug-Wölkchen (beide)')[0]?.join(' | ')).toContain('still');
  });

  it('die gebauten Töne stehen mit Namen da: Tür, Treppe, Raus, Mond-Knopf, Kuschelwand, Morgen-Ruf, Schritte', () => {
    // Flug gehört der Pyramide, der Korb-Aufzug dem Garten; das Wolkenschloss hat die Kuschelwand als Geheimweg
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
    // das Aufzug-Wölkchen draußen hat keinen eigenen Ton: hinein die Glocke, schlafend das Anstoßen wie an allem Festen
    expect(row('Aufzug-Wölkchen schläft')[0]?.join(' | ')).toContain('kein eigener Ton');
  });
});
