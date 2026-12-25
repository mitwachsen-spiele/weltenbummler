// Die Tür zum Garten oben in der Grotte (#255 X1b; Hub-Seite „Der Garten oben“, Hinein: „Das Höhlenbett steht unter dem
// ersten Lichtschacht. Ist die Höhlen-Leiste voll und Jonas hat geschlafen, hängt morgens eine Moosranke mit Blüte bis
// ans Bett, daneben eine Wurzeltreppe hinauf. Kürzer geht kein Weg.“) – rein, ohne DOM. Die Grotte meldet nur die Tür
// (`Kessel.doors.garten`), der Garten selbst liegt an der Stelle weit weg (`FAR_SLOTS.garten`, Paket worlds/garten/).
// Die Wurzeltreppe steht links hinter dem Bett, gleich neben dem Unterstand an der Kristallwand: zwei Felder breit, zwei
// tief, fest (`GARTEN_TUER`); davor zwei Felder Mooswiese, auf denen man nach dem Hinausgehen steht (`porch`). Alle
// Felder liegen auf der Mooswiese um das Bett (Radius 6, in jedem Seed gleich und frei; den Boden prüft
// mitwachsen-garten-live.test.ts je Seed), am Rand der Wiese: links daneben beginnt der Grottenfels, rechts steht der
// Unterstand. Kein Trog, kein Stein, kein Platz zum Aufwachen, kein Kissen und kein Platz eines Fahrzeugs (die warten
// rechts vom Bett) liegt darauf.
// Nur mit dem Schalter `GARTEN_LIVE` (aus; im Blick hinein `tryInside('garten')`): Sonst ändert sich an der Grotte kein
// Feld (Abdruck-Tests). Wach ist die Tür, wenn ihr Ort freigeschaltet ist, die Stufe reicht und sie über Schlaf
// aufgewacht ist (`doorAwake`, Tür-Kette #255 K2). Bild: mitwachsen-garten-tuer-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Tür und Zone 1 (#255 X1b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn } from '../../../../data/games/mitwachsen-live';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor } from '../../mitwachsen-pack-types';
import { doorAwake } from '../../mitwachsen-stage-door';

/**
 * Die Wurzeltreppe relativ zum Höhlenbett (Felder der Karte, Norden oben): `gate` die Felder, gegen die man läuft, um
 * hineinzugehen (quer von links nach rechts, das erste ist `door`), `back` die Felder dahinter, auf denen die Treppe
 * hinaufsteigt (fest), `porch` die Felder davor (Mooswiese, gleiche Reihe wie `gate`). Die Treppe steigt nach Norden,
 * zur Kristallwand hinauf
 */
export const GARTEN_TUER = {
  gate: [
    [-5, -3],
    [-4, -3],
  ],
  back: [
    [-5, -4],
    [-4, -4],
  ],
  porch: [
    [-5, -2],
    [-4, -2],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

/**
 * Die Moosranke mit Blüte: hängt an einem Wurzelarm, der von der hohen Wurzel hinten an der Treppe herüberreicht, herab
 * bis neben das Bett (relativ zum Bett)
 */
export const RANKE: Point = [-2, -2];

const at = (bed: Point, [dx, dy]: readonly [number, number]): Point => [bed[0] + dx, bed[1] + dy];

/** Die Felder der Tür (vorn und dahinter) auf der Karte, zu einem Höhlenbett `bed` */
export const tuerCells = (bed: Point): Point[] => [...GARTEN_TUER.gate, ...GARTEN_TUER.back].map((p) => at(bed, p));

/** Ist der Garten oben in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Nur dann steht die Tür */
export const tuerOn = (): boolean => insideOn('garten');

/**
 * Die Wurzeltreppe in die Karte legen (fest, auf der Mooswiese; Höhe wie der Boden daneben, damit nichts springt) und
 * die Tür melden (`Kessel.doors.garten`). Ohne Schalter nichts: undefined, kein Feld ändert sich
 */
export function placeTuer(bed: Point, map: Map<string, Cell>): InsideDoor | undefined {
  if (!tuerOn()) return undefined;
  for (const [x, y] of tuerCells(bed)) {
    const k = `${x},${y}`;
    const here = map.get(k);
    if (here) map.set(k, { ...here, deco: null, solid: true });
  }
  const gate = GARTEN_TUER.gate.map((p) => at(bed, p));
  return {
    door: gate[0]!,
    gate,
    porch: GARTEN_TUER.porch.map((p) => at(bed, p)),
    open: (packs, age) => doorAwake(packs, 'garten', age),
  };
}

/** Ist die Tür zum Garten wach (für das Bild)? */
export const tuerWach = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  doorAwake(packs, 'garten', age ?? 3);
