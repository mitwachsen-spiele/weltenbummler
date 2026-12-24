// Pyramide von innen – die Wesen (#234 P9; Issue: „Mumien dösen und kichern, Skarabäen rollen Sonnenkugeln, der Pharao
// ist müde. Zischen kommt nur als Antwort.“). Wo sie stehen und was sie tun; die Regeln dafür sind neutral
// (mitwachsen-inside-wesen.ts), Bild und Ton liegen in mitwachsen-pyramide-wesen-look.ts.
// - Zwei Mumien dösen am Ende ihrer Nische (Zeichen `M` der Pläne aus P4: im Irrgarten und an der Vorkammer der
//   Grabkammer), schon von weitem zu sehen. Kommt Jonas zum ersten Mal in diesem Besuch nah, rieselt vor ihr leise Sand,
//   einmal; läuft er hinein, kichert sie, eine Binde wickelt sich ab und sie setzt sich hin.
// - Der müde Kind-Pharao sitzt auf seinem Platz vor dem Sarkophag (`P`) und nickt ein; läuft Jonas hinein, gähnt er
//   (seine Geschichte mit der erloschenen Sonne kommt mit P11).
// - Der Krug am Ende der Sackgasse (`K`) macht „tsss“, aber nur als Antwort: Das ist das einzige Zischen drinnen.
// - Skarabäen rollen kleine Sonnenkugeln auf kurzen Bahnen durch die Räume, je einer in der Halle, im blauen und im
//   grünen Flügel und in der Grabkammer, nie auf Jonas zu, nie hinter ihn; ist er nah, warten sie. Läuft er hinein,
//   zirpen sie.
// Kein Wesen folgt, keins kommt näher, keins steht im Weg zu Tür, Treppe oder Bett.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wesen und Töne drinnen (#234 P9)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir } from '../../../../lib/games/front';
import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { CLOCK } from '../../mitwachsen-inside-turn';
import { STEP } from '../../mitwachsen-inside-look';
import type { World } from '../../mitwachsen-world';
import { PYRAMIDE_PLANS } from './mitwachsen-pyramide';
import { planToMap } from './mitwachsen-pyramide-wegweiser';

/** Die Arten der Wesen drinnen */
export type WesenArt = 'mumie' | 'pharao' | 'krug' | 'skarabaeus';

/**
 * Was jede Art tut (Takte zu 100 ms): Die Mumie antwortet 8 s lang (Kichern, Binde, Hinsetzen) und lässt einmal je
 * Besuch Sand rieseln, sobald Jonas höchstens 5 Schritte vor ihrer Nische steht; der Pharao gähnt 5 s; der Krug wackelt
 * 2 s; der Skarabäus zirpt 2 s und rollt alle 1,2 bis 2 s ein Feld (nie im Takt)
 */
export const WESEN_ARTEN: Readonly<Record<WesenArt, BeingKind>> = {
  mumie: { answer: 80, near: 5 },
  pharao: { answer: 50 },
  krug: { answer: 20 },
  skarabaeus: { answer: 20, roll: { every: 12, spread: 8 } },
};

/**
 * Ein Wesen im Plan: Etage und entweder das Zeichen seiner Felder (Mumie `M`, Pharao `P`, Krug `K`; es schaut zur
 * offenen Seite) oder die Bahn eines Skarabäus (Spalte, Zeile wie im Text)
 */
export type WesenPlan = {
  readonly id: string;
  readonly kind: WesenArt;
  readonly floor: string;
  readonly ch?: string;
  readonly lane?: readonly (readonly [number, number])[];
};

/** Eine Bahn von 4 Feldern in einer Zeile, ab Spalte `c` */
const row4 = (c: number, r: number): [number, number][] => [0, 1, 2, 3].map((i) => [c + i, r]);

/**
 * Die Wesen der Pyramide: die Mumien in ihren Nischen, der Pharao auf seinem Platz, der Krug in seiner Sackgasse, und
 * vier Skarabäen mitten in den Räumen (Halle zwischen den vier Säulen, blauer Flügel unter seiner Säule, grüner Flügel
 * oben, Grabkammer über dem Sarkophag), fern von Tür, Treppen, Bett, Wänden und Wegweisern
 */
export const WESEN: readonly WesenPlan[] = [
  { id: 'mumie-irrgarten', kind: 'mumie', floor: 'irrgarten', ch: 'M' },
  { id: 'mumie-grabkammer', kind: 'mumie', floor: 'grabkammer', ch: 'M' },
  { id: 'pharao', kind: 'pharao', floor: 'grabkammer', ch: 'P' },
  { id: 'krug', kind: 'krug', floor: 'irrgarten', ch: 'K' },
  { id: 'skarabaeus-halle', kind: 'skarabaeus', floor: 'halle', lane: row4(7, 9) },
  { id: 'skarabaeus-blau', kind: 'skarabaeus', floor: 'irrgarten', lane: row4(4, 16) },
  { id: 'skarabaeus-gruen', kind: 'skarabaeus', floor: 'irrgarten', lane: row4(25, 11) },
  { id: 'skarabaeus-grabkammer', kind: 'skarabaeus', floor: 'grabkammer', lane: row4(9, 3) },
];

/** Felder mit dem Zeichen `ch` in der Etage `floor` (Spalte, Zeile) */
export function planCells(floor: string, ch: string): [number, number][] {
  const plan = PYRAMIDE_PLANS.find((p) => p.id === floor);
  const out: [number, number][] = [];
  plan?.rows.forEach((row, r) => [...row].forEach((c, col) => c === ch && out.push([col, r])));
  return out;
}

/** Die offene Seite der Felder im Plan (wo Boden ist, der nicht dazugehört): Zeile, Spalte als Schritt */
function openSide(floor: string, cells: readonly (readonly [number, number])[]): [number, number] | null {
  const plan = PYRAMIDE_PLANS.find((p) => p.id === floor);
  if (!plan) return null;
  const own = new Set(cells.map(([c, r]) => `${c},${r}`));
  for (const [dc, dr] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const)
    if (
      cells.every(([c, r]) => {
        const ch = plan.rows[r + dr]?.[c + dc];
        return own.has(`${c + dc},${r + dr}`) || (ch !== undefined && ch !== '#' && ch !== 'Z');
      }) &&
      cells.some(([c, r]) => !own.has(`${c + dc},${r + dr}`))
    )
      return [dc, dr];
  return null;
}

/** Richtung auf der Karte von `a` nach `b` (Nachbarn) */
const dirOf = (a: Point, b: Point): Dir | undefined =>
  CLOCK.find((d) => STEP[d][0] === Math.sign(b[0] - a[0]) && STEP[d][1] === Math.sign(b[1] - a[1]));

const MEMO = new WeakMap<World, readonly BeingPlan[]>();

/** Die Wesen der gebauten Pyramide auf der Karte (ohne Innenraum keine; je Welt einmal gerechnet) */
export function wesenOf(world: World): readonly BeingPlan[] {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const way = world.insides?.get('pyramide');
  const map = way && planToMap(way);
  const out: BeingPlan[] = [];
  if (map)
    for (const w of WESEN) {
      const plan = w.lane ?? (w.ch ? planCells(w.floor, w.ch) : []);
      if (!plan.length) continue;
      const cells = plan.map(([c, r]) => map(w.floor, c, r));
      const [c0, r0] = plan[0]!;
      const side: readonly [number, number] | null = w.lane ? [1, 0] : openSide(w.floor, plan);
      const dir = side && dirOf(map(w.floor, c0, r0), map(w.floor, c0 + side[0], r0 + side[1]));
      if (!dir) continue;
      out.push(
        w.lane
          ? { id: w.id, kind: w.kind, cells: [cells[0]!], dir, lane: cells }
          : { id: w.id, kind: w.kind, cells, dir },
      );
    }
  MEMO.set(world, out);
  return out;
}

/** Die Wesen der Pyramide für die neutralen Regeln (`withBeings`) und das Bild */
export const PYRAMIDE_WESEN: Beings = { pack: 'pyramide', realm: 'pyramide', kinds: WESEN_ARTEN, of: wesenOf };
