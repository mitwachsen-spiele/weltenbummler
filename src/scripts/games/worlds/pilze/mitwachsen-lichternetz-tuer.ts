// Die Tür zum Lichternetz im Pilzwald (#255 X7b; Hub-Seite „Pilzwelt öffnen“, Teil H, Hinein: „Am Fuß des Weltenpilzes
// … eine runde Hutklappe im Boden … Wach: Die Klappe hebt sich ein Stück, davor ein goldener Trittstein, darüber der
// weiße Stern wie bei allen Orten.“) – rein, ohne DOM. Der Pilzwald meldet nur die Tür (`Kessel.doors.lichternetz`), das
// Netz selbst liegt an der Stelle weit weg (`FAR_SLOTS.lichternetz`, Paket worlds/lichternetz/).
// Die Hutklappe liegt auf dem Platz, den der Grundriss seit PZ1 für sie frei hält (`PILZE.places.hutklappe`, quer 0 und
// 1 in der Reihe −6): zwei Felder Moos am Fuß des Weltenpilzes, gleich hinter dem Ende des Hauptwegs. Davor liegen die
// zwei letzten Felder des Hauptwegs (`porch`, Erdpfad), dort steht man nach dem Hinausgehen; Blick hinaus nach Süden,
// den Hauptweg hinab zum Vorplatz und zum Pilzbett. Die zwei Felder der Klappe werden fest; sonst ändert sich kein Feld
// (geprüft in mitwachsen-lichternetz-live.test.ts je Seed). Gelegt wird sie ganz zuletzt in `buildPilze`, nach allem, was
// würfelt und wohnt; aus den Wohnplätzen (`Kessel.spots`) fallen nur Klappe und die Felder davor.
// „An der Seite vom Pilzbett, etwa 15 Schritte vom Bett“ geht im Pilzwald nicht: Der Weltenpilz steht in der Mitte, das
// Bett an der Mündung, gemessen 30 Schritte (Grundriss, PZ1, docs/games/pilzwelt.md „Hutklappe weiter vom Bett als in
// der Skizze“). Nächstliegend an der Hub-Seite bleibt die Klappe am Fuß des Weltenpilzes auf ihrem Platz; den Weg dorthin
// bringt die Tür-Kette (#255 K2: Glitzi bringt Jonas morgens nah an die wache Tür).
// Wie jede Tür seit #327 (Regel des Vaters vom 28.12. und 31.12.2026: „alle Geheimorte sollen von außen sichtbar sein,
// noch nicht betretbar, aber sichtbar“) liegt die Klappe in jedem Pilzwald, auch ohne den Schalter `LICHTERNETZ_LIVE`:
// verschlossen, mit dem Vorfeld davor (mitwachsen-vorfeld.ts). Das Netz selbst, sein Paket und der Platz weit weg bleiben
// hinter dem Schalter (`hutklappeOn`). Wach ist die Klappe, wenn ihr Ort freigeschaltet ist, die Stufe reicht und sie über
// Schlaf aufgewacht ist (`doorAwake`, Tür-Kette #255 K2).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Tür und Zone 1 (#255 X7b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn, tuerShown } from '../../../../data/games/mitwachsen-live';
import { PILZE, type Spot } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor, Kessel } from '../../mitwachsen-pack-types';
import { doorPairAt, type DoorPair } from '../../mitwachsen-inside-tuer';
import { doorAwake } from '../../mitwachsen-stage-door';

const [HX, HY] = PILZE.places.hutklappe.at;

/**
 * Wo die Hutklappe sitzt [quer, nach Norden] im Grundriss des Pilzwalds (`pilzPlan`, in jedem Seed gleich): die zwei
 * Felder Moos auf dem Platz `hutklappe` am Fuß des Weltenpilzes, so breit wie der Hauptweg (quer 0 und 1), gleich hinter
 * seinem Ende (`gate`); davor nach Süden die letzten Felder des Hauptwegs, auf denen man steht (`out`)
 */
export const HUTKLAPPE = {
  gate: [
    [HX, HY],
    [HX + 1, HY],
  ] as readonly Spot[],
  /** Blick hinaus (im Grundriss): nach Süden, den Hauptweg hinab zum Vorplatz */
  out: [0, -1] as Spot,
} as const;

/** Ein Feld der Hutklappe: fest, auf der Höhe des Mooses, ohne Ding (das Bild der Klappe liegt darauf) */
export const HUTKLAPPE_CELL: Cell = {
  h: PILZE.floor,
  ground: 'moss',
  deco: null,
  region: 'pilze',
  solid: true,
  biome: 'pilze',
};

/** Die Hutklappe auf der Karte: Felder (`gate`, quer von links nach rechts, von davor aus gesehen), davor, Blick hinein */
export type Hutklappe = DoorPair;

/**
 * Wo die Hutklappe auf der Karte liegt, mit der Abbildung des Grundrisses `at` (wie `placePilze` sie liefert): Felder
 * von davor aus gesehen von links nach rechts, davor je ein Feld Hauptweg, Blick hinein zum Weltenpilz
 */
export function hutklappeAt(at: (u: number, v: number) => Point): Hutklappe {
  return doorPairAt(HUTKLAPPE.gate, HUTKLAPPE.out, at);
}

/**
 * Ist das Lichternetz in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Nur dann gibt es das Netz; die
 * Hutklappe gibt es immer (Regel des Vaters, #327)
 */
export const hutklappeOn = (): boolean => insideOn('lichternetz');

/**
 * Für den Bau des Pilzwalds (mitwachsen-pilze.ts): ganz zuletzt die zwei Felder der Hutklappe fest legen
 * (`HUTKLAPPE_CELL`), Klappe und die Felder davor aus den Wohnplätzen nehmen und die Tür melden. Immer (auch ohne
 * Schalter, dann bleibt sie verschlossen); nur im Vergleich mit dem Stand vor #327 (`withoutTueren`, Tests) nicht
 */
export function hutklappeDoors(
  at: (u: number, v: number) => Point,
  map: Map<string, Cell>,
  spots: readonly Point[],
): Pick<Kessel, 'doors' | 'spots'> {
  if (!tuerShown('lichternetz')) return { spots };
  const k = hutklappeAt(at);
  for (const [x, y] of k.gate) map.set(`${x},${y}`, HUTKLAPPE_CELL);
  const taken = new Set([...k.gate, ...k.porch].map(([x, y]) => `${x},${y}`));
  const lichternetz: InsideDoor = {
    door: k.gate[0]!,
    gate: k.gate,
    porch: k.porch,
    open: (packs, age) => doorAwake(packs, 'lichternetz', age),
  };
  return { doors: { lichternetz }, spots: spots.filter(([x, y]) => !taken.has(`${x},${y}`)) };
}

/** Ist die Hutklappe wach (für das Bild)? */
export const hutklappeWach = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  doorAwake(packs, 'lichternetz', age ?? 3);
