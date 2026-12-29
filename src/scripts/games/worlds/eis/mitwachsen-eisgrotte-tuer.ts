// Die Tür zur Eisgrotte im Tal der Eis-Welt (#255 X3b; Hub-Seite „Die Eisgrotte“, Hinein: „Ein Spalt im gefrorenen
// Eisfall am Talende, 3 bis 5 Schritte neben dem Eis-Portal. Das Portal bringt Jonas vom Schneebett sofort dorthin, also
// kein langer Weg. Schlafend ist der Spalt mit Raureif zu, das Eisbärkind schläft davor. Wach schimmert er türkis, das
// Eisbärkind winkt.“) – rein, ohne DOM. Das Tal meldet nur die Tür (`Kessel.doors.eisgrotte`), die Grotte selbst liegt an
// der Stelle weit weg (`FAR_SLOTS.eisgrotte`, Paket worlds/eisgrotte/).
// Der Spalt sitzt im Fuß des Eisfalls gerade hinter der Plattform des Eis-Portals: vom Portal zum Eisfall geblickt die
// Spalte der Mitte und die rechts daneben (`SPALT`), in der ersten Reihe, in der eine der beiden auf den Eisfall trifft
// (der Rand des Tals ist leicht gewellt, darum je Seed gesucht). Diese zwei Felder werden fest und niedrig (`SPALT_CELL`,
// in der Farbe des Eisfalls, so findet die Ansicht sie wieder), davor liegen zwei Felder des gefrorenen Beckens, auf
// denen man nach dem Hinausgehen steht (`porch`). Alle anderen Felder bleiben, wie sie sind (geprüft in
// mitwachsen-eisgrotte-live.test.ts je Seed).
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) liegt der
// Spalt in jedem Tal, auch ohne den Schalter `EISGROTTE_LIVE`: schlafend, mit dem Vorfeld davor
// (mitwachsen-vorfeld.ts). Die Grotte selbst, ihr Paket, der Platz weit weg und das Andenken bleiben hinter dem
// Schalter (`spaltOn`). Wach ist die Tür, wenn ihr Ort freigeschaltet ist, die Stufe reicht und sie über Schlaf
// aufgewacht ist (`doorAwake`, Tür-Kette #255 K2). Bild: mitwachsen-eisgrotte-tuer-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn, tuerShown } from '../../../../data/games/mitwachsen-live';
import { KESSEL_COLORS } from '../../../../data/games/worlds/eis/mitwachsen-kessel';
import type { Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor, Kessel } from '../../mitwachsen-pack-types';
import { doorAwake } from '../../mitwachsen-stage-door';

/**
 * Wo der Spalt sitzt, vom Mittelfeld der Plattform des Eis-Portals am Talende aus, den Blick zum Eisfall (weg vom
 * Schneebett): `across` die zwei Spalten (0 die Mitte des Tals, 1 eins rechts davon), gesucht ab `from` Felder hinter dem
 * Mittelfeld (gleich hinter dem Rand der Plattform) bis höchstens `to` Felder
 */
export const SPALT = { across: [0, 1], from: 2, to: 30 } as const;

/**
 * Ein Feld des Spalts: fest, auf der Höhe des Beckens davor (so steht das Bild auf ihm, nicht in der Wand), in der Farbe
 * des Eisfalls (die Ansicht des Tals zeichnet es als Eis des Falls, das Bild der Tür steht darauf)
 */
export const SPALT_CELL: Cell = {
  h: 1,
  ground: 'ice',
  deco: null,
  region: 'eis',
  solid: true,
  biome: 'eis',
  color: KESSEL_COLORS.fall,
};

/** Schritt je Richtung auf der Karte */
const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

/** Richtung eines Schritts (nur Achsen) */
const dirOf = (dx: number, dy: number): Dir => (dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n');

/** Gehört ein Feld zum Eisfall (oder ist es schon ein Feld des Spalts)? Beide tragen die Farbe des Falls */
export const isFall = (c: Cell | undefined): boolean => !!c && c.solid && c.color === KESSEL_COLORS.fall;

/** Der Spalt auf der Karte: Felder vorn (`gate`, quer von links nach rechts, vom Becken aus gesehen), davor, Blick hinein */
export type Spalt = { readonly gate: readonly Point[]; readonly porch: readonly Point[]; readonly inward: Dir };

/**
 * Wo der Spalt liegt, zur Plattform des Eis-Portals `portal` (Mittelfeld am Talende) und zum Schneebett `bed` (beide auf
 * der Achse des Tals), mit den Feldern `cell` der Karte: je Spalte (`SPALT.across`) das erste Feld des Eisfalls hinter der
 * Plattform, die vordere Reihe der beiden. undefined, wenn eine Spalte keinen Eisfall findet (dann gibt es keine Tür)
 */
export function spaltAt(
  portal: Point,
  bed: Point,
  cell: (x: number, y: number) => Cell | undefined,
): Spalt | undefined {
  const inward = dirOf(Math.sign(portal[0] - bed[0]), Math.sign(portal[1] - bed[1]));
  const [fx, fy] = STEP[inward];
  const [rx, ry] = [-fy, fx]; // rechts vom Blick (Norden: Osten)
  const at = (u: number, v: number): Point => [portal[0] + fx * v + rx * u, portal[1] + fy * v + ry * u];
  const edges = SPALT.across.map((u) => {
    for (let v = SPALT.from; v <= SPALT.to; v++) if (isFall(cell(...at(u, v)))) return v;
    return undefined;
  });
  if (edges.some((v) => v === undefined)) return undefined;
  const v = Math.min(...(edges as number[]));
  return {
    gate: SPALT.across.map((u) => at(u, v)),
    porch: SPALT.across.map((u) => at(u, v - 1)),
    inward,
  };
}

/** Ist die Eisgrotte in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Den Spalt gibt es seit #327 immer */
export const spaltOn = (): boolean => insideOn('eisgrotte');

/**
 * Den Spalt in die Karte legen (zwei Felder fest und niedrig, `SPALT_CELL`) und die Tür melden (`Kessel.doors.eisgrotte`).
 * Seit #327 immer, auch ohne Schalter (dann bleibt er verschlossen)
 */
export function placeSpalt(portal: Point, bed: Point, map: Map<string, Cell>): InsideDoor | undefined {
  if (!tuerShown('eisgrotte')) return undefined;
  const spalt = spaltAt(portal, bed, (x, y) => map.get(`${x},${y}`));
  if (!spalt) return undefined;
  for (const [x, y] of spalt.gate) map.set(`${x},${y}`, SPALT_CELL);
  return {
    door: spalt.gate[0]!,
    gate: spalt.gate,
    porch: spalt.porch,
    open: (packs, age) => doorAwake(packs, 'eisgrotte', age),
  };
}

/**
 * Für den Bau des Tals (mitwachsen-kessel.ts): den Spalt legen, gleich nach den Plattformen und vor allem Gewürfelten
 * (so weicht alles danach dem festen Spalt aus, und nichts überdeckt ihn), und die Tür melden (seit #327 immer)
 */
export function spaltDoors(portal: Point, bed: Point, map: Map<string, Cell>): Pick<Kessel, 'doors'> {
  const eisgrotte = placeSpalt(portal, bed, map);
  return eisgrotte ? { doors: { eisgrotte } } : {};
}

/** Ist der Spalt wach (für das Bild)? */
export const spaltWach = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  doorAwake(packs, 'eisgrotte', age ?? 3);
