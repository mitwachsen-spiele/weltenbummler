// Die Orte, die antworten, im Bau der Wasserwelt (#235 W6; Regeln: mitwachsen-wasser-orte.ts) – rein, eigene Datei,
// damit der Bau (mitwachsen-wasser.ts) die Regeln nicht importiert (wie Rutsche und Boot). Er setzt nur, was auf der
// Karte liegt: die zwei Gezeitenbecken im Westen und die kleine Lagune im Schilf im Osten (`flachwasser`: flaches,
// begehbares Wasser auf Sand mit `Cell.bath` wie das Planschbecken, füllt den Eimer nie; `note` 0 Becken, 1 Lagune) und
// das Schilf um die Lagune (`reed`, begehbar wie das Schilf am Teich der Lichtung; jedes zweite bis dritte Feld, nie auf
// einem Lieblingsort eines Tiers). Leuchtturm, Wasserfall, Fischschwarm und Flaschenpost brauchen keine eigenen Felder:
// Ihre Lage kommt aus dem Grundriss (`WASSER.orte`, `WASSER.tower`), ihr Bild sind Körper.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import type { Point } from '../../../../data/games/mitwachsen';
import {
  WASSER,
  inBlock,
  type Block,
  type Spot,
  type WasserHaunt,
} from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';

/** `Cell.note` des flachen Wassers: Gezeitenbecken bzw. Lagune im Schilf */
export const POOL = 0;
export const LAGOON = 1;

const key = (x: number, y: number) => `${x},${y}`;

/** Felder des Rechtecks `b` [quer, nach Norden] */
export const blockCells = ({ x0, y0, x1, y1 }: Block): Spot[] =>
  Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, (_, i) => [
    x0 + (i % (x1 - x0 + 1)),
    y0 + Math.floor(i / (x1 - x0 + 1)),
  ]);

/** Lieblingsorte der Tiere an Land [quer, nach Norden]: dort wächst kein Schilf und liegt kein Becken */
const HAUNTS = new Set((WASSER.animals as readonly WasserHaunt[]).map(({ at: [u, v] }) => key(u, v)));

/**
 * Wächst an [quer, nach Norden] Schilf? Im Kreis `WASSER.orte.reeds` um die Lagune, nicht in ihr, nicht auf einem
 * Lieblingsort, und nur etwa auf drei von fünf Feldern (fest aus der Lage): So bleiben Lücken, durch die man sieht
 */
export function reedAt(u: number, v: number): boolean {
  const { at, r } = WASSER.orte.reeds;
  if (Math.hypot(u - at[0], v - at[1]) >= r || inBlock(WASSER.orte.lagoon, u, v, 0)) return false;
  return !HAUNTS.has(key(u, v)) && hash(235, u, v) % 5 < 3;
}

/** Ist das Feld freies Land der Wasserwelt (nichts darauf, kein Wasser, nicht die Wiese am Pfahlhaus)? */
const freeLand = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'wasser' && !c.deco && !c.solid && c.ground !== 'water' && !c.garden && !c.bath;

/**
 * Die Orte setzen (aus `buildWasser`, vor dem Zuhause): Gezeitenbecken und Lagune als flaches Wasser, Schilf darum. Nur
 * auf freiem Land, alles andere bleibt, wie es ist
 */
export function placeOrte(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const shallow = (spots: readonly Spot[], note: number) => {
    for (const s of spots) {
      const p = at(...s);
      const c = map.get(key(...p));
      if (freeLand(c) && !HAUNTS.has(key(...s)))
        put(p, { ...c, ground: 'sand', deco: 'flachwasser', bath: true, note });
    }
  };
  for (const b of WASSER.orte.pools) shallow(blockCells(b), POOL);
  shallow(blockCells(WASSER.orte.lagoon), LAGOON);
  const { at: mid, r } = WASSER.orte.reeds;
  for (let v = Math.floor(mid[1] - r); v <= Math.ceil(mid[1] + r); v++)
    for (let u = Math.floor(mid[0] - r); u <= Math.ceil(mid[0] + r); u++) {
      if (!reedAt(u, v)) continue;
      const p = at(u, v);
      const c = map.get(key(...p));
      if (freeLand(c)) put(p, { ...c, deco: 'reed' });
    }
}
