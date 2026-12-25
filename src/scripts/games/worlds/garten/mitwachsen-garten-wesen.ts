// Garten oben von innen – die Wesen (#255 X1; Hub-Seite „Der Garten oben“, Wesen: „die Knospis auf den Moosstufen, die
// Tropfis am Teich und die große Sonnenblume … Gegossen und geweckt, nie gesammelt“). Wo sie stehen und was sie tun; die
// Regeln dafür sind neutral (mitwachsen-inside-wesen.ts, wie die Wesen der Pyramide), Bild und Ton liegen in
// mitwachsen-garten-wesen-look.ts.
// Schritt b bringt das erste Wesen: die Tropfis, kleine Wassertropfen-Wesen. Ihr Teich liegt im Glashaus (Schritt c);
// schon im Wurzeltunnel wohnen zwei an der Tropfquelle (A), denn dort holt Jonas wie am Teich Wasser (Hub-Seite:
// „An der Tropfquelle oder am Tropfi-Teich Wasser holen“). Einer sitzt gleich neben der Quelle, der andere hüpft auf einer
// kurzen Bahn an der Wand des Nebenraums auf und ab, nie auf Jonas zu, nie hinter ihn; ist er nah, wartet er. Läuft
// Jonas hinein, hüpft ein Tropfi einmal in die Höhe („plip“), dann ruht er wieder. Jonas darf ihnen folgen, gesammelt
// werden sie nie; keiner steht im Weg zu Tür, Treppe oder Quelle.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Tür und Zone 1 (#255 X1b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir } from '../../../../lib/games/front';
import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { STEP } from '../../mitwachsen-inside-look';
import { CLOCK } from '../../mitwachsen-inside-turn';
import { placeMap } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GARTEN_PLACE } from './mitwachsen-garten';
import { GARTEN_BUILT } from './mitwachsen-garten-bau';

/** Die Arten der Wesen im Garten (seit Schritt b die Tropfis; Knospis und Sonnenblume kommen mit c und d) */
export type GartenArt = 'tropfi';

/**
 * Was jede Art tut (Takte zu 100 ms): Ein Tropfi hüpft 1,5 s lang (hoch, kurz oben, wieder herab) und hüpft auf seiner
 * Bahn alle 2,5 bis 4 s ein Feld weiter (nie im Takt)
 */
export const GARTEN_ARTEN: Readonly<Record<GartenArt, BeingKind>> = {
  tropfi: { answer: 15, roll: { every: 25, spread: 15 } },
};

/**
 * Ein Wesen im Plan: Zone, Felder (Spalte, Zeile wie im Text) und Blick im Plan (`look`: wohin es schaut, als Schritt
 * Spalte, Zeile); mit `lane` hüpft es auf dieser Bahn (das erste Feld ist sein Platz zu Beginn)
 */
export type GartenWesenPlan = {
  readonly id: string;
  readonly kind: GartenArt;
  readonly floor: string;
  readonly at: readonly [number, number];
  readonly look: readonly [number, number];
  readonly lane?: readonly (readonly [number, number])[];
};

/**
 * Die Wesen des Gartens: im Wurzeltunnel zwei Tropfis an der Tropfquelle `Q` (Spalte 4, Zeile 13). Einer sitzt rechts
 * neben ihr und schaut in den Nebenraum hinein (Spalte 5, Zeile 13), der andere hüpft an der rechten Wand des
 * Nebenraums auf und ab (Spalte 6, Zeilen 14 bis 16) und schaut zur Quelle; die Spalten 3 bis 5 bleiben frei, der Weg zur
 * Quelle ist offen
 */
export const GARTEN_WESEN_PLAN: readonly GartenWesenPlan[] = [
  { id: 'tropfi-quelle', kind: 'tropfi', floor: 'wurzeltunnel', at: [5, 13], look: [0, 1] },
  {
    id: 'tropfi-hupf',
    kind: 'tropfi',
    floor: 'wurzeltunnel',
    at: [6, 14],
    look: [-1, 0],
    lane: [
      [6, 14],
      [6, 15],
      [6, 16],
    ],
  },
];

/** Richtung auf der Karte von `a` nach `b` (Nachbarn) */
const dirOf = (a: Point, b: Point): Dir | undefined =>
  CLOCK.find((d) => STEP[d][0] === Math.sign(b[0] - a[0]) && STEP[d][1] === Math.sign(b[1] - a[1]));

const MEMO = new WeakMap<World, readonly BeingPlan[]>();

/** Die Wesen des gebauten Gartens auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export function gartenWesenOf(world: World): readonly BeingPlan[] {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'garten', GARTEN_PLACE);
  const out: BeingPlan[] = [];
  if (map)
    for (const w of GARTEN_WESEN_PLAN) {
      if (!GARTEN_BUILT.some((f) => f.id === w.floor)) continue;
      const here = map(w.floor, w.at[0], w.at[1]);
      const dir = dirOf(here, map(w.floor, w.at[0] + w.look[0], w.at[1] + w.look[1]));
      if (!dir) continue;
      const lane = w.lane?.map(([c, r]) => map(w.floor, c, r));
      out.push({ id: w.id, kind: w.kind, cells: [here], dir, ...(lane && { lane }) });
    }
  MEMO.set(world, out);
  return out;
}

/** Die Wesen des Gartens für die neutralen Regeln (`withBeings`) und das Bild */
export const GARTEN_WESEN: Beings = { pack: 'garten', realm: 'garten', kinds: GARTEN_ARTEN, of: gartenWesenOf };
