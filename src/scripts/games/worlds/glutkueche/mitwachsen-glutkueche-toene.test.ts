// Die vollständige Liste der Töne in der Glutküche (docs/games/glutkueche.md, „Alle Töne in der Glutküche“, #255 X4e;
// Hub-Seite, Schritt e: „Töne“) stimmt mit dem Code überein, wie die Listen von Garten oben und Eisgrotte (das Werkzeug
// dafür ist seit X4e neutral: test-inside-toene.ts): Jede Antwort jedes Wesens und jedes Ereignis der Geschichte läuft
// durch den Ton-Haken der Glutküche (`view.score`); klingt es, nennt seine Zeile jede Note. Dazu: Melden („nah“) ist
// still, alles ist leise, aus der C-Pentatonik (das Rauschen von Pusten und Blasebalg hat keine Note), was mehrmals
// klopft, klopft in ungleichen Abständen (nie im Takt), und die gebauten Töne (Tür, Treppe, Raus, Mond-Knopf, Durchreiche,
// Morgen-Ruf, Schritte) stehen mit Namen da.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { InsideEvent } from '../../mitwachsen-pack-types';
import { packScore } from '../../mitwachsen-view';
import { RAUSCHEN, type Scored } from '../../sfx';
import { glides, inPenta, missingNotes, nameOf, toneTable } from '../../test-inside-toene';
import { view } from './index';
import { GESCHICHTE_TOENE } from './mitwachsen-glutkueche-geschichte-look';
import { GLUTKUECHE_ARTEN, TOPF_ARTEN, type GlutkuecheArt } from './mitwachsen-glutkueche-wesen';

/** Die Zeilen der Liste „Alle Töne in der Glutküche“ (Schritt e), je Zeile die Zellen ohne Rand */
const table = () => toneTable(readFileSync('docs/games/glutkueche.md', 'utf8'), '### Alle Töne in der Glutküche');

/** Die Zeile je Wesen (seine Antwort); die sieben Töpfe der Topf-Orgel teilen sich eine Zeile */
const ROW = (who: GlutkuecheArt): string =>
  (TOPF_ARTEN as readonly string[]).includes(who)
    ? 'Topf der Topf-Orgel'
    : (
        {
          fuenkchen: 'Fünkchen „fff“',
          muehle: 'Mühle',
          glimm: 'Oma Glimm',
          blasebalg: 'Blasebalg',
        } as const
      )[who as 'fuenkchen' | 'muehle' | 'glimm' | 'blasebalg'];
/** Die Zeile je Ereignis der Geschichte */
const STORY_ROW: Readonly<Record<string, string>> = {
  nehmen: 'Nehmen',
  keks: 'Keks',
  kessel: 'Kessel',
  blubb: 'Blubb',
  ring: 'Ring',
  durchreiche: 'Durchreiche',
};
/** Was mehrmals hintereinander klopft oder pustet: nie in gleichen Abständen (Hub-Seite: nichts im Takt) */
const PULSES = ['muehle', 'blasebalg', 'kessel'] as const;

describe('Alle Töne in der Glutküche (#255 X4e)', () => {
  const rows = table();
  const row = (label: string) => rows.filter(([first]) => first === label);

  /** Wesen und Geschichte: Ereignis, Zeile, Töne */
  const all = (): [string, string, Scored[]][] => [
    ...(Object.keys(GLUTKUECHE_ARTEN) as GlutkuecheArt[]).map((who): [string, string, Scored[]] => [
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

  it('leise, jeder Ton kurz, aus der C-Pentatonik; Melden („nah“) ist still', () => {
    for (const [who, , score] of all()) {
      for (const t of score) {
        // die Töpfe klingen tief (C3 bis D4) und darum etwas lauter als die hohen Töne der anderen Orte
        expect(t[3], who).toBeLessThanOrEqual(0.032);
        expect(t[1], who).toBeLessThanOrEqual(1);
        if (t[2] === RAUSCHEN) continue;
        expect(inPenta(t[0]), `${who}: ${nameOf(t[0])}`).toBe(true);
        // auch wohin ein Ton gleitet (ab einem Ganzton), liegt in der Pentatonik
        if (glides(t)) expect(inPenta(t[0] * t[4]), `${who}: bis ${nameOf(t[0] * t[4])}`).toBe(true);
      }
      // eine Antwort ist nach höchstens 2,6 s vorbei (Oma Glimm gähnt und kichert danach, der Blasebalg zieht dreimal)
      expect(Math.max(...score.map((t) => t[5] + t[1])), who).toBeLessThanOrEqual(2.6);
    }
    for (const who of Object.keys(GLUTKUECHE_ARTEN))
      expect(packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'nah' }), who).toEqual([]);
  });

  it('Mühle, Blasebalg und Kessel klopfen in ungleichen Abständen, nie im Takt', () => {
    for (const who of PULSES) {
      const at = packScore([view], { type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' }).map((t) => t[5]);
      expect(at.length, who).toBeGreaterThanOrEqual(3);
      const gaps = at.slice(1).map((t, i) => t - at[i]!);
      expect(Math.max(...gaps) - Math.min(...gaps), who).toBeGreaterThan(0.1);
    }
  });

  it('die gebauten Töne stehen mit Namen da: Tür, Treppe, Raus, Mond-Knopf, Durchreiche, Morgen-Ruf, Schritte', () => {
    // Flug gehört der Pyramide, der Korb-Aufzug dem Garten; die Glutküche hat die Durchreiche als Geheimweg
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
    // die Ofenklappe selbst hat keinen eigenen Ton: hinein die Glocke, schlafend das Anstoßen wie an allem Festen
    expect(row('Ofenklappe schläft')[0]?.join(' | ')).toContain('kein eigener Ton');
  });
});
