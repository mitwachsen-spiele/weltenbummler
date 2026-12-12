// Die vollständige Liste der Töne der Wald-Welt (docs/games/waldwelt.md, Aufgabe 11 „Alle Töne der Wald-Welt“, #147)
// stimmt mit dem Code überein: Jeder Ton, den die Wald-Welt selbst spielt, steht dort in seiner Zeile mit seinen Noten
// (aus den Frequenzen gerechnet), was stumm ist, steht unter „Immer stumm“ oder bei seinem Ort. Kommt ein Ton dazu oder
// ändert sich eine Note, schlägt der Test an, bis die Liste nachgezogen ist.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STORIES } from '../../../../data/games/mitwachsen-stories';
import { WALD_SPECIES } from '../../../../data/games/mitwachsen-wald';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { Scored } from '../../sfx';
import { FRIEND, markScore, stoneScore } from './mitwachsen-gondel-look';
import { KRONE_SPEC } from './mitwachsen-gondel';
import { KNOCKS, MORNING, SONG } from './mitwachsen-specht-look';
import { ANKUNFT, BRUMM, TRAKTOR_NIGHT } from './mitwachsen-traktor-look';
import { TRAKTOR_SPEC } from './mitwachsen-traktor';
import { orteScore } from './mitwachsen-wald-orte-look';
import { HUHU } from './mitwachsen-wald-wetter';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'H'];
/** Name der nächsten Note in gleichstufiger Stimmung (A4 = 440 Hz), etwa 261,63 → „C4“; H statt B wie im Deutschen */
const note = (hz: number): string => {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
};
const notesOf = (score: readonly Scored[]): string[] => score.map(([hz]) => note(hz));

/** Die Zeilen der Liste „Alle Töne der Wald-Welt“, je Zeile die Zellen ohne Rand */
function table(): string[][] {
  const doc = readFileSync('docs/games/waldwelt.md', 'utf8');
  const from = doc.indexOf('### Alle Töne der Wald-Welt');
  expect(from, 'Abschnitt „Alle Töne der Wald-Welt“').toBeGreaterThan(0);
  const end = doc.indexOf('\n### ', from + 1);
  return doc
    .slice(from, end < 0 ? undefined : end)
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| ---') && !l.startsWith('| Wann '))
    .map((l) => l.slice(2, -2).split(' | '));
}
const rows = table();
/** Die Zeile, deren erste Zelle mit `label` beginnt (genau eine) */
function row(label: string): string {
  const hits = rows.filter(([first]) => first!.startsWith(label));
  expect(
    hits.map(([first]) => first),
    label,
  ).toHaveLength(1);
  return hits[0]!.join(' | ');
}
/** Die Zeile nennt jede Note von `score` (als ganzes Wort, „C4“ nicht in „C45“) */
function names(label: string, score: readonly Scored[]): void {
  const line = row(label);
  for (const n of notesOf(score)) expect(line, `${label}: ${n}`).toMatch(new RegExp(`(^|[^A-Z#])${n}(?![0-9])`));
}
const ev = (e: PackEvent): Scored[] => orteScore(e) ?? [];

describe('Wald-Welt: die Liste der Töne in der Doku stimmt mit dem Code', () => {
  it('Noten werden richtig benannt', () => {
    expect([261.63, 196, 440, 783.99, 73.42, 1046.5].map(note)).toEqual(['C4', 'G3', 'A4', 'G5', 'D2', 'C6']);
  });

  it('jede Zeile hat vier Zellen: wann, Ton, wie oft, Aufgabe', () => {
    expect(rows.length).toBeGreaterThan(30);
    for (const r of rows) expect(r, r[0]).toHaveLength(4);
  });

  it('die acht Arten: Name und Ruf beim ersten Treffen', () => {
    for (const s of Object.values(WALD_SPECIES))
      names(
        `${s.name} `,
        s.tone.notes.map((hz): Scored => [hz, 0, 'sine', 0, 1, 0]),
      );
    names('Klang des ersten Treffens', FRIEND);
  });

  it('die Orte: Rindenschiffchen, Laubhaufen, Klanghölzer, Zahlenpfad; der Wurzelbogen ist stumm', () => {
    names('Rindenschiffchen landet', ev({ type: 'schiffchen', x: 0, y: 0, boat: 'an' }));
    expect(ev({ type: 'schiffchen', x: 0, y: 0, boat: 'ab' })).toEqual([]);
    expect(row('Rindenschiffchen landet')).toContain('losschwimmen');
    names('Laubhaufen', ev({ type: 'laubhaufen', x: 0, y: 0 }));
    for (const n of [0, 1, 2, 3, 4]) {
      // nur der Grundton, die leise Oktave darüber steht als „Oktave darüber“ da
      names('Klanghölzer', ev({ type: 'klangholz', x: 0, y: 0, n }).slice(0, 1));
      names('Zahlenpfad', ev({ type: 'waldzahl', x: 0, y: 0, n: n + 1 }));
    }
    expect(ev({ type: 'wurzelbogen', x: 0, y: 0 })).toEqual([]);
    expect(row('Immer stumm')).toContain('Wurzelbogen');
  });

  it('der Klangstein: die Melodie der Wald-Geschichte', () => {
    const melody = STORIES['wald-offen'].melody.notes.map(([hz]): Scored => [hz, 0, 'sine', 0, 1, 0]);
    expect(STORIES['wald-offen'].melody).toBe(STORIES.wald.melody);
    names('Klangstein', melody);
  });

  it('die Eichelgondel: Signal, drei Höhepunkte, Baumscheiben', () => {
    const signal = KRONE_SPEC.signal.map((hz): Scored => [hz, 0, 'sine', 0, 1, 0]);
    names('Eichelgondel: Losfahren', signal);
    names('Eichelgondel: Einsteigen', signal.slice(0, 1));
    for (const n of [1, 2, 3]) names(`Eichelgondel: Höhepunkt ${n}`, markScore(n));
    names('Baumscheiben der Gondel', stoneScore(3));
  });

  it('der Traktor: Signal, Brummen, Ankommen, gute Nacht', () => {
    const tut: Scored[] = [[TRAKTOR_SPEC.signal[1]!, 0, 'sine', 0, 1, 0]];
    names('Traktor: Einsteigen', tut);
    names('Traktor: Anstoßen', tut);
    // D3 gleitet auf A3, darunter D2: die Startnoten und das Ziel des Gleitens
    names('Traktor: Anfahren', BRUMM);
    names(
      'Traktor: Anfahren',
      BRUMM.map(([hz, len, wave, gain, slide, at]): Scored => [hz * slide, len, wave, gain, 1, at]),
    );
    names('Traktor: Ankommen', ANKUNFT);
    names('Traktor: Gute Nacht', TRAKTOR_NIGHT);
  });

  it('der alte Specht: Morgen, drei Klopfer, Vogellied; die gute Nacht im Waldbett', () => {
    names('Morgen: der alte Specht', MORNING);
    names(
      'Ritual: drei Klopfer',
      KNOCKS.map((hz): Scored => [hz, 0, 'sine', 0, 1, 0]),
    );
    names('Ritual: offen', SONG);
    names('Gute Nacht im Waldbett', HUHU);
  });
});
