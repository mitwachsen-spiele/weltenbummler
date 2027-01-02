// Die Tür zum Riff in der Wasserwelt (#255 X2b; Hub-Seite „Geheimorte für alle Welten“, Abschnitt „Das Riff“, Hinein:
// „Über den Tauchsteg … der Steg liegt am Pfahlhaus-Steg, wenige Schritte vom Bett, nicht an der Nordspitze der Insel.
// Wach steigt ein Blasenring auf.“; entschieden am 24.12.2026: „Der Tauchsteg liegt am Pfahlhaus nah am Bett“) – rein,
// ohne DOM. Die Wasserwelt meldet nur die Tür (`Kessel.doors.riff`), das Riff selbst liegt an der Stelle weit weg
// (`FAR_SLOTS.riff`, Paket worlds/riff/).
// Der Tauchsteg liegt am Südufer der Bucht vor dem Pfahlhaus, gleich rechts vom Anfang des langen Stegs (`TAUCHSTEG`, quer
// 8 und 9 in der Reihe −52, im Grundriss in jedem Seed gleich): zwei Felder Wasser der Bucht, auf die eine kurze
// Plattform aus Planken mit einer Leiter hinab kommt. Davor liegen zwei Felder Strand (`porch`), dort steht man nach dem
// Auftauchen; Blick hinaus nach Süden zum Pfahlhaus und zum Bett (15 Schritte). Die zwei Felder der Plattform werden fest;
// sonst ändert sich kein Feld (geprüft in mitwachsen-riff-live.test.ts je Seed). Gelegt wird sie ganz zuletzt in
// `buildWasser`, nach allem, was würfelt und wohnt; aus den Wohnplätzen (`Kessel.spots`) fallen nur die Felder davor.
// Nicht im Gebiet des Tretboots Plitsch (#336, westlich der Brücke), nicht an seinem Steg, nicht an der Durchfahrt unter
// der Brücke und nicht auf der Runde des Glasbodenboots (sie beginnt erst am Ende des langen Stegs), geprüft dort.
// Warum nicht am langen Steg selbst: Dort geht Jonas zum Glasbodenboot; ein Vorfeld mitten auf dem Steg drehte die Kamera
// bei jedem Gang zum Boot. Am Ufer daneben ist das Vorfeld eine kleine Sackgasse, in die man nur geht, wenn man will.
// Wie jede Tür seit #327 (Regel des Vaters vom 28.12. und 31.12.2026: „alle Geheimorte sollen von außen sichtbar sein,
// noch nicht betretbar, aber sichtbar“) liegt der Tauchsteg in jeder Wasserwelt, auch ohne den Schalter `RIFF_LIVE`:
// verschlossen, mit dem Vorfeld davor (mitwachsen-vorfeld.ts). Das Riff selbst, sein Paket und der Platz weit weg bleiben
// hinter dem Schalter (`tauchstegOn`). Wach ist der Steg, wenn sein Ort freigeschaltet ist, die Stufe reicht und er über
// Schlaf aufgewacht ist (`doorAwake`, Tür-Kette #255 K2).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn, tuerShown } from '../../../../data/games/mitwachsen-live';
import { RUN_X, WASSER, type Spot } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor, Kessel } from '../../mitwachsen-pack-types';
import { doorPairAt, type DoorPair } from '../../mitwachsen-inside-tuer';
import { doorAwake } from '../../mitwachsen-stage-door';

/**
 * Wo der Tauchsteg sitzt [quer, nach Norden] im Grundriss der Wasserwelt (`wasserPlan`, in jedem Seed gleich): zwei
 * Felder Wasser am Südufer der Bucht, gleich rechts vom Anfang des langen Stegs (dort quer 6 und 7), so breit wie die
 * Stege; davor nach Süden zwei Felder Strand, auf denen man steht (`out`)
 */
export const TAUCHSTEG = {
  gate: [
    [8, -52],
    [9, -52],
  ] as readonly Spot[],
  /** Blick hinaus (im Grundriss): nach Süden, zum Pfahlhaus */
  out: [0, -1] as Spot,
} as const;

/**
 * Ein Feld des Tauchstegs: Planken wie die Stege der Wasserwelt (Ding `steg`, in `note` der Steg `tauch`, den der
 * Grundriss seit W1 für den Tauchsteg kennt), auf der Höhe des Landes, aber fest: Man geht nicht darauf, hier geht es
 * hinab (das Bild von Leiter, Algen und Blasenring liegt darauf)
 */
export const TAUCHSTEG_CELL: Cell = {
  h: WASSER.floor,
  ground: 'path',
  deco: 'steg',
  note: Object.keys(WASSER.stegs).indexOf('tauch'),
  region: 'wasser',
  solid: true,
  biome: 'wasser',
};

/**
 * Das Feld des Tauchstegs in der Karte: Die Bretter liegen quer zum Weg hinein (nach Norden im Grundriss); führt der in
 * der Karte längs x, kommt `RUN_X` in `note` (wie bei den Stegen, `runs` in mitwachsen-wasser.ts)
 */
export function tauchstegCell(at: (u: number, v: number) => Point): Cell {
  const [o, n] = [at(0, 0), at(0, 1)];
  return n[0] === o[0] ? TAUCHSTEG_CELL : { ...TAUCHSTEG_CELL, note: (TAUCHSTEG_CELL.note ?? 0) | RUN_X };
}

/** Der Tauchsteg auf der Karte: Felder (`gate`, quer von links nach rechts, von davor aus gesehen), davor, Blick hinein */
export type Tauchsteg = DoorPair;

/**
 * Wo der Tauchsteg auf der Karte liegt, mit der Abbildung des Grundrisses `at` (wie `placeWasser` sie liefert): Felder von
 * davor aus gesehen von links nach rechts, davor je ein Feld Strand, Blick hinein zur Bucht
 */
export function tauchstegAt(at: (u: number, v: number) => Point): Tauchsteg {
  return doorPairAt(TAUCHSTEG.gate, TAUCHSTEG.out, at);
}

/**
 * Ist das Riff in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Nur dann gibt es das Riff; den Tauchsteg gibt
 * es immer (Regel des Vaters, #327)
 */
export const tauchstegOn = (): boolean => insideOn('riff');

/**
 * Für den Bau der Wasserwelt (mitwachsen-wasser.ts): ganz zuletzt die zwei Felder des Tauchstegs fest legen
 * (`tauchstegCell`), die Felder davor aus den Wohnplätzen nehmen und die Tür melden. Immer (auch ohne Schalter, dann
 * bleibt er verschlossen); nur im Vergleich mit dem Stand vor #327 (`withoutTueren`, Tests) nicht
 */
export function tauchstegDoors(
  at: (u: number, v: number) => Point,
  map: Map<string, Cell>,
  spots: readonly Point[],
): Pick<Kessel, 'doors' | 'spots'> {
  if (!tuerShown('riff')) return { spots };
  const k = tauchstegAt(at);
  const cell = tauchstegCell(at);
  for (const [x, y] of k.gate) map.set(`${x},${y}`, cell);
  const taken = new Set([...k.gate, ...k.porch].map(([x, y]) => `${x},${y}`));
  const riff: InsideDoor = {
    door: k.gate[0]!,
    gate: k.gate,
    porch: k.porch,
    open: (packs, age) => doorAwake(packs, 'riff', age),
  };
  return { doors: { riff }, spots: spots.filter(([x, y]) => !taken.has(`${x},${y}`)) };
}

/** Ist der Tauchsteg wach (für das Bild)? */
export const tauchstegWach = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  doorAwake(packs, 'riff', age ?? 3);
