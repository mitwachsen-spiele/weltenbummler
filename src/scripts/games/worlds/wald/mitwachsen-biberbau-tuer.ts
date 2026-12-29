// Die Tür zum Biberbau in der Wald-Welt (#255 X6b; Hub-Seite „Der Biberbau“, Hinein: „Die Burg am Teich bekommt an Land
// einen runden Eingang aus Stöcken, unter 15 Schritte vom Waldbett. Wach liegt davor ein goldener Trittstein, darüber
// der weiße Stern.“) – rein, ohne DOM. Die Welt meldet nur die Tür (`Kessel.doors.biberbau`), der Bau selbst liegt an der
// Stelle weit weg (`FAR_SLOTS.biberbau`, Paket worlds/biberbau/).
// Der runde Eingang sitzt am vorderen Ufer des Biberteichs (zur Mündung hin) gleich neben der Biberburg (`EINGANG`, zwei
// Felder Ufer nebeneinander, die Burg schräg hinter dem linken im Wasser), mit dem Blick hinaus nach vorn, wo man vom
// Waldbett her kommt. Das Feld gleich vor der Burg bleibt frei: Dort wohnt der erste Biber (`WALD.animals`, „am Ufer
// davor“), er sitzt nun neben seinem Eingang. Davor
// liegen zwei Felder Waldboden (`porch`), dort steht man nach dem Hinausgehen; wach liegt dort der goldene Trittstein
// (nur Bild, mitwachsen-biberbau-tuer-look.ts). Die zwei Felder des Eingangs werden fest; sonst ändert sich kein Feld
// (geprüft in mitwachsen-biberbau-live.test.ts je Seed). Gelegt wird er ganz zuletzt in `buildWald`, nach allem, was
// würfelt und wohnt; aus den Wohnplätzen (`Kessel.spots`) fallen nur Eingang und die Felder davor.
// „Unter 15 Schritte vom Waldbett“ geht im Baumwald nicht: Der Biberteich liegt ganz rechts vorn, gut 30 Schritte vom
// Waldbett. Nächstliegend an der Hub-Seite bleibt der Eingang an der Burg am Teich (dort sitzt die Biberfamilie abends
// auf dem Damm); den Weg dorthin bringt die Tür-Kette (#255 K2: Glitzi bringt Jonas morgens nah an die wache Tür).
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) liegt der
// Eingang in jeder Wald-Welt, auch ohne den Schalter `BIBERBAU_LIVE`: verschlossen, mit dem Vorfeld davor
// (mitwachsen-vorfeld.ts). Der Bau selbst, sein Paket, der Platz weit weg, die Damm-Aufgabe und das Andenken bleiben
// hinter dem Schalter (`eingangOn`). Wach ist die Tür, wenn ihr Ort freigeschaltet ist, die Stufe reicht und sie über Schlaf
// aufgewacht ist (`doorAwake`, Tür-Kette #255 K2); die Damm-Aufgabe als Bedingung kommt spätestens mit Schritt e.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn, tuerShown } from '../../../../data/games/mitwachsen-live';
import { WALD, type Spot } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor, Kessel } from '../../mitwachsen-pack-types';
import { doorPairAt, type DoorPair } from '../../mitwachsen-inside-tuer';
import { doorAwake } from '../../mitwachsen-stage-door';

/**
 * Wo der runde Eingang sitzt [quer, vom Riesenbaum weg] im Grundriss der Wald-Welt (`waldPlan`, in jedem Seed gleich):
 * die zwei Felder Ufer gleich neben dem Platz des ersten Bibers vor der Biberburg (`gate`, quer nebeneinander; die Burg
 * schräg hinter dem ersten), davor nach vorn die Felder, auf denen man steht (`out`)
 */
export const EINGANG = {
  gate: [
    [WALD.burg.at[0] + 2, WALD.burg.at[1] - 1],
    [WALD.burg.at[0] + 3, WALD.burg.at[1] - 1],
  ] as readonly Spot[],
  /** Blick hinaus (im Grundriss): nach vorn (`v` kleiner), weg vom Teich, zum Waldbett hin */
  out: [0, -1] as Spot,
} as const;

/** Ein Feld des Eingangs: fest, auf der Höhe des Waldbodens, ohne Ding (das Bild des Eingangs steht darauf) */
export const EINGANG_CELL: Cell = {
  h: WALD.floor,
  ground: 'grass',
  deco: null,
  region: 'wald',
  solid: true,
  biome: 'wald',
};

/** Der Eingang auf der Karte: Felder (`gate`, quer von links nach rechts, von davor aus gesehen), davor, Blick hinein */
export type Eingang = DoorPair;

/**
 * Wo der Eingang auf der Karte liegt, mit der Abbildung des Grundrisses `at` (wie `placeWald` sie liefert): Felder des
 * Eingangs von davor aus gesehen von links nach rechts, davor je ein Feld Waldboden, Blick hinein zum Teich
 */
export function eingangAt(at: (u: number, v: number) => Point): Eingang {
  return doorPairAt(EINGANG.gate, EINGANG.out, at);
}

/**
 * Ist der Biberbau in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Nur dann gibt es den Bau und die
 * Damm-Aufgabe; den Eingang gibt es seit #327 immer
 */
export const eingangOn = (): boolean => insideOn('biberbau');

/**
 * Für den Bau der Wald-Welt (mitwachsen-wald.ts): ganz zuletzt die zwei Felder des Eingangs fest legen
 * (`EINGANG_CELL`), Eingang und die Felder davor aus den Wohnplätzen nehmen und die Tür melden. Seit #327 immer, auch
 * ohne Schalter (dann bleibt er verschlossen)
 */
export function eingangDoors(
  at: (u: number, v: number) => Point,
  map: Map<string, Cell>,
  spots: readonly Point[],
): Pick<Kessel, 'doors' | 'spots'> {
  if (!tuerShown('biberbau')) return { spots };
  const e = eingangAt(at);
  for (const [x, y] of e.gate) map.set(`${x},${y}`, EINGANG_CELL);
  const taken = new Set([...e.gate, ...e.porch].map(([x, y]) => `${x},${y}`));
  const biberbau: InsideDoor = {
    door: e.gate[0]!,
    gate: e.gate,
    porch: e.porch,
    open: (packs, age) => doorAwake(packs, 'biberbau', age),
  };
  return { doors: { biberbau }, spots: spots.filter(([x, y]) => !taken.has(`${x},${y}`)) };
}

/** Ist der Eingang wach (für das Bild)? */
export const eingangWach = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  doorAwake(packs, 'biberbau', age ?? 3);
