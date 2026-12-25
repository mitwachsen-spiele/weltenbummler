// Wegweiser zu den Geheimorten (#255 K3, entschieden am 24.12.2026, Frage 10 und 18; Hub-Seite „Geheimorte“, Skizze 2b) –
// rein, ohne DOM und Three.js, im Kern. Die Lichtung bekommt keinen Geheimort, aber einen Wegweiser aus Holz nah am Bett:
// - je Geheimort ein Schild, mit Bild statt Schrift (Pyramide, Blume, Muschel, Eiskristall, Kochtopf, Turm, Biber), in
//   der Reihe der Tür-Kette (`STAGE_PLACES`) von oben nach unten;
// - jedes Schild zeigt in die Richtung des Tors der Welt, in der sein Ort liegt (eine der acht Richtungen, `dir8`), in
//   jeder Lage der Tore, die der Seed würfelt;
// - ein Schild leuchtet nur, wenn die Tür seines Orts wach ist (`doorAwake`), weiß wie der Wach-Stern, nie Gold: Das
//   Schild ist kein Knopf. Ein schlafender Ort hat ein mattes Schild, ein Ort, der noch nicht gebaut oder dessen Schalter
//   aus ist (`placeLive`), keins.
// Hinter dem Schalter `WEGWEISER_LIVE` (aus): Aus, oder ohne einen freigeschalteten Ort, steht kein Wegweiser da, und an
// der Lichtung ändert sich kein Feld (Abdruck-Tests in mitwachsen-wegweiser.test.ts). An steht er fest auf einem Feld der
// Wiese (`WEGWEISER_AT`, Deko `wegweiser`). Drinnen steht derselbe Wegweiser am Geheimweg, mit dem Bild des Betts, als
// Zeichen für den Weg zurück (`wayBackSign` in mitwachsen-inside-geheim.ts). Das Bild, gleich für 2D und 3D:
// mitwachsen-wegweiser-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wegweiser (#255 K3)“)

import type { GateId, Point } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';
import { wegweiserOn, type InsideId } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES, type Age } from '../../data/games/mitwachsen-stage';
import { doorAwake, placeLive } from './mitwachsen-stage-door';

/**
 * Wo der Wegweiser auf der Lichtung steht, relativ zum Bett: links neben dem Bett, zwei Felder weiter als der Klangstein,
 * eine Reihe dahinter, auf der Wiese. Dort ist in jedem Seed freie Wiese (Test über die Seeds): nicht auf einem Platz zum
 * Aufwachen, nicht auf Glitzis Kissen (rechts, `CUSHION`), nicht dort, wo morgens ein Fahrzeug wartet (rechts neben dem
 * Bett), nicht unter dem Riesenpilz, nicht auf dem Klangstein oder den Trögen. In den zwei Reihen davor (Süden), so
 * breit wie die Arme reichen, steht nichts Festes (`SIGN_FRONT`): Dort hängen die Tafeln nach Süden, und nichts verdeckt
 * sie im Bild (bis Review K3 stand er zwei Reihen hinter dem Klangstein, der die unteren Tafeln verdeckte)
 */
export const WEGWEISER_AT: Point = [-5, -1];

/** Felder vor dem Wegweiser (relativ zu ihm), in denen nichts Festes steht: eine Spalte zu jeder Seite, zwei Reihen nach Süden */
export const SIGN_FRONT: readonly Point[] = [-1, 0, 1].flatMap((dx) => [1, 2].map((dy): Point => [dx, dy]));

/** Die acht Richtungen eines Schilds als Schritt auf der Karte [x, y] (y nach Süden), von Osten im Uhrzeigersinn */
export const DIR8: readonly Point[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

/** Nächste der acht Richtungen (Index in `DIR8`) zum Versatz (dx, dy) auf der Karte */
export function dir8(dx: number, dy: number): number {
  const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return ((k % 8) + 8) % 8;
}

/** Ein Schild: sein Ort (Bild), wohin es zeigt (Index in `DIR8`) und ob es leuchtet (die Tür ist wach) */
export type Sign = { readonly id: InsideId | 'bett'; readonly to: number; readonly lit: boolean };

/** Steht der Wegweiser auf der Lichtung: Schalter an und mindestens ein Ort freigeschaltet (`placeLive`)? */
export const signpostOn = (): boolean => wegweiserOn() && STAGE_PLACES.some(placeLive);

/** Feld des Wegweisers auf der Lichtung mit dem Bett `bed`, wenn er dort steht (sonst undefined) */
export const signpostCell = (bed: Point): Point | undefined =>
  signpostOn() ? [bed[0] + WEGWEISER_AT[0], bed[1] + WEGWEISER_AT[1]] : undefined;

/**
 * Beim Bau der Lichtung (`buildStart` in mitwachsen-world.ts, nach der Wiese und den Klangsteinen): den Wegweiser fest auf
 * sein Feld der Wiese stellen, wenn er dort steht; sonst bleibt jedes Feld, wie es ist
 */
export function placeSignpost(map: Map<string, Cell>, bed: Point): void {
  const post = signpostCell(bed);
  if (!post) return;
  const cell: Cell = { h: 1, ground: 'grass', deco: 'wegweiser', region: 'lichtung', solid: true, garden: true };
  map.set(`${post[0]},${post[1]}`, cell);
}

/**
 * Die Schilder des Wegweisers auf dem Feld `at`: je freigeschaltetem Ort eins, in der Reihe der Tür-Kette; es zeigt von
 * der Mitte des Felds zur Mitte des Tors seiner Welt (`gates`, die Mitte der Torreihe) und leuchtet, wenn die Tür des
 * Orts wach ist (`doorAwake` mit dem Spielstand der Pakete und der Stufe, ohne Stufe 3). Ohne Schalter keins
 */
export function lichtungSigns(
  at: Point,
  gates: ReadonlyMap<GateId, { readonly mid: Point }>,
  packs: Readonly<Record<string, unknown>>,
  age: Age = 3,
): Sign[] {
  if (!wegweiserOn()) return [];
  return STAGE_PLACES.filter(placeLive).flatMap((p) => {
    const gate = gates.get(p.gate);
    if (!gate) return [];
    const to = dir8(gate.mid[0] - at[0], gate.mid[1] - at[1]);
    return [{ id: p.id, to, lit: doorAwake(packs, p.id, age) }];
  });
}
