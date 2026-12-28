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
// Nur mit dem Schalter `BIBERBAU_LIVE` (aus; im Blick hinein `tryInside('biberbau')`): Sonst ändert sich an der Welt kein
// Feld (Abdruck-Tests). Wach ist die Tür, wenn ihr Ort freigeschaltet ist, die Stufe reicht und sie über Schlaf
// aufgewacht ist (`doorAwake`, Tür-Kette #255 K2); die Damm-Aufgabe als Bedingung kommt spätestens mit Schritt e.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn } from '../../../../data/games/mitwachsen-live';
import { WALD, type Spot } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor, Kessel } from '../../mitwachsen-pack-types';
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
export type Eingang = { readonly gate: readonly Point[]; readonly porch: readonly Point[]; readonly inward: Dir };

/** Richtung eines Schritts auf der Karte (nur Achsen) */
const dirOf = (dx: number, dy: number): Dir => (dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n');

/**
 * Wo der Eingang auf der Karte liegt, mit der Abbildung des Grundrisses `at` (wie `placeWald` sie liefert): Felder des
 * Eingangs von davor aus gesehen von links nach rechts, davor je ein Feld Waldboden, Blick hinein zum Teich
 */
export function eingangAt(at: (u: number, v: number) => Point): Eingang {
  const [ou, ov] = EINGANG.out;
  const pairs = EINGANG.gate.map(([u, v]) => ({ gate: at(u, v), porch: at(u + ou, v + ov) }));
  const [g, p] = [pairs[0]!.gate, pairs[0]!.porch];
  const inward = dirOf(g[0] - p[0], g[1] - p[1]);
  const [fx, fy] = [Math.sign(g[0] - p[0]), Math.sign(g[1] - p[1])];
  const right = ([x, y]: Point) => -fy * x + fx * y; // rechts vom Blick hinein (Norden: Osten)
  pairs.sort((a, b) => right(a.gate) - right(b.gate));
  return { gate: pairs.map((q) => q.gate), porch: pairs.map((q) => q.porch), inward };
}

/** Ist der Biberbau in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Nur dann gibt es den Eingang */
export const eingangOn = (): boolean => insideOn('biberbau');

/**
 * Für den Bau der Wald-Welt (mitwachsen-wald.ts): ganz zuletzt die zwei Felder des Eingangs fest legen
 * (`EINGANG_CELL`), Eingang und die Felder davor aus den Wohnplätzen nehmen und die Tür melden. Ohne Schalter nichts:
 * kein Feld, kein Wohnplatz ändert sich
 */
export function eingangDoors(
  at: (u: number, v: number) => Point,
  map: Map<string, Cell>,
  spots: readonly Point[],
): Pick<Kessel, 'doors' | 'spots'> {
  if (!eingangOn()) return { spots };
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
