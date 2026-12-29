// Die Tür zur Glutküche in der Lava-Welt (#255 X4b; Hub-Seite „Die Glutküche“, Hinein: „Am Vorderufer klopft Pünktchen
// dreimal wie beim Öffnen der Welt, ein kurzer Weg aus erkalteten Basaltplatten legt sich zur Insel. Die runde
// Ofenklappe am Fuß des Bergs ist die Tür, halb offen mit warmem Licht, der Griff golden.“) – rein, ohne DOM. Die Welt
// meldet nur die Tür (`Kessel.doors.glutkueche`), die Glutküche selbst liegt an der Stelle weit weg
// (`FAR_SLOTS.glutkueche`, Paket worlds/glutkueche/).
// Die Ofenklappe sitzt am Westfuß der Insel des Kochtopfbergs (`OFENKLAPPE`, zwei Felder der Insel übereinander), mit
// dem Blick hinaus nach Westen. Vorn auf der Insel fällt der Lavafall in den See, dort sitzt keine Tür (Jonas fasst nie
// Feuer an). Vom Westufer führt ein kurzer Weg aus erkalteten Basaltplatten über die Lava zu ihr (`PLATTEN`, zwei
// Felder breit, vier lang, auf der Höhe der Lava: so gleitet das Topfboot auf seiner Runde flach darüber hinweg, nichts
// steht ihm im Weg). Die zwei Felder vor der Klappe sind die letzten Platten (`porch`), dort steht man nach dem
// Hinausgehen. Alle anderen Felder bleiben, wie sie sind (geprüft in mitwachsen-glutkueche-live.test.ts je Seed).
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) liegt die
// Klappe in jeder Lava-Welt, auch ohne den Schalter `GLUTKUECHE_LIVE`: zu, mit dem Vorfeld am Westufer gegenüber
// (`UFER`, mitwachsen-vorfeld.ts); die Platten über die Lava legen sich erst mit dem Ort. Die Glutküche selbst, ihr
// Paket, der Platz weit weg, Pünktchen an der Klappe und das Andenken bleiben hinter dem Schalter (`ofenklappeOn`).
// Wach ist die Tür, wenn ihr Ort freigeschaltet ist, die Stufe reicht und sie über Schlaf aufgewacht ist (`doorAwake`,
// Tür-Kette #255 K2). Bild: mitwachsen-glutkueche-tuer-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Tür und Zone 1 (#255 X4b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn, tuerShown } from '../../../../data/games/mitwachsen-live';
import type { Spot } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { DIRS, RIGHT } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor, InsideWay, Kessel } from '../../mitwachsen-pack-types';
import { doorPairAt, type DoorPair } from '../../mitwachsen-inside-tuer';
import { doorAwake, enteredPlaces } from '../../mitwachsen-stage-door';

/**
 * Wo die Ofenklappe sitzt [quer, vom Tor weg] im Grundriss der Lava-Welt (`lavaPlan`, in jedem Seed gleich): die zwei
 * Felder der Insel am Westfuß des Bergs (`gate`, von Süden nach Norden im Grundriss), davor nach Westen die Platten
 */
export const OFENKLAPPE = {
  gate: [
    [-3, 23],
    [-3, 24],
  ] as readonly Spot[],
  /** Blick hinaus (im Grundriss): nach Westen, weg vom Berg, zum Westufer */
  out: [-1, 0] as Spot,
} as const;

/**
 * Der Weg aus erkalteten Basaltplatten vom Westufer zur Klappe [quer, vom Tor weg]: zwei Felder breit (die Reihen der
 * Klappe), vom ersten Feld Lava hinter dem Krustensaum des Ufers bis gleich vor die Klappe (die letzten zwei sind
 * `porch`)
 */
export const PLATTEN: readonly Spot[] = [-7, -6, -5, -4].flatMap((u) => OFENKLAPPE.gate.map(([, o]): Spot => [u, o]));

/**
 * #327: das Vorfeld der verschlossenen Klappe ohne den Schalter `GLUTKUECHE_LIVE`: die zwei Felder des Westufers, wo die
 * Platten ansetzen würden, mit dem Blick über die Lava zur Klappe
 */
export const UFER: readonly Spot[] = OFENKLAPPE.gate.map(([, o]): Spot => [
  Math.min(...PLATTEN.map(([u]) => u)) - 1,
  o,
]);

/**
 * Ein Feld der Platten: erkalteter Basalt auf der Höhe der Lava (eine Stufe unter dem Saum), begehbar, hell wie die
 * Platten des Rundwegs (`trail`); das Topfboot gleitet darüber hinweg
 */
export const PLATTE_CELL: Cell = {
  h: 0,
  ground: 'basalt',
  deco: null,
  region: 'lava',
  solid: false,
  biome: 'lava',
  trail: true,
};

/**
 * Ein Feld der Ofenklappe: fest, auf der Höhe der Insel, ohne Felsbrocken (das Bild der Klappe steht darauf); gehört zur
 * Lava-Welt (die Insel ringsum ist Rand)
 */
export const KLAPPE_CELL: Cell = { h: 1, ground: 'basalt', deco: null, region: 'lava', solid: true, biome: 'lava' };

/** Die Ofenklappe auf der Karte: Felder (`gate`, quer von links nach rechts, von den Platten aus gesehen), davor, Blick hinein */
export type Ofenklappe = DoorPair;

/**
 * Wo die Ofenklappe auf der Karte liegt, mit der Abbildung des Grundrisses `at` (wie `placeLava` sie liefert): Felder der
 * Klappe von den Platten aus gesehen von links nach rechts, davor je die letzte Platte, Blick hinein zum Berg
 */
export function ofenklappeAt(at: (u: number, o: number) => Point): Ofenklappe {
  return doorPairAt(OFENKLAPPE.gate, OFENKLAPPE.out, at);
}

/**
 * Ist die Glutküche in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Die Klappe gibt es seit #327 immer, die
 * Platten nur mit dem Ort
 */
export const ofenklappeOn = (): boolean => insideOn('glutkueche');

/**
 * Platten und Klappe in die Karte legen (`PLATTE_CELL`, `KLAPPE_CELL`) und die Tür melden. Seit #327 immer, auch ohne
 * Schalter (dann bleibt die Klappe zu)
 */
export function placeOfenklappe(at: (u: number, o: number) => Point, map: Map<string, Cell>): InsideDoor | undefined {
  if (!tuerShown('glutkueche')) return undefined;
  const on = ofenklappeOn();
  // die Platten legen sich erst mit dem Ort (Hub: „ein kurzer Weg aus erkalteten Basaltplatten legt sich zur Insel“);
  // bis dahin bleibt der See, wie er ist, und das Vorfeld liegt am Westufer gegenüber der Klappe (#327)
  if (on) for (const [u, o] of PLATTEN) map.set(at(u, o).join(','), PLATTE_CELL);
  const klappe = ofenklappeAt(at);
  for (const [x, y] of klappe.gate) map.set(`${x},${y}`, KLAPPE_CELL);
  return {
    door: klappe.gate[0]!,
    gate: klappe.gate,
    porch: klappe.porch,
    open: (packs, age) => doorAwake(packs, 'glutkueche', age),
    ...(on ? {} : { vorfeld: UFER.map(([u, o]) => at(u, o)) }),
  };
}

/**
 * Für den Bau der Lava-Welt (mitwachsen-lava.ts): Platten und Klappe ganz zuletzt legen (nach allem, was würfelt und
 * wohnt, so ändert sich sonst kein Feld und kein Wohnplatz), und die Tür melden (seit #327 immer)
 */
export function ofenklappeDoors(at: (u: number, o: number) => Point, map: Map<string, Cell>): Pick<Kessel, 'doors'> {
  const glutkueche = placeOfenklappe(at, map);
  return glutkueche ? { doors: { glutkueche } } : {};
}

/** Ist die Ofenklappe wach (für das Bild)? */
export const ofenklappeWach = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  doorAwake(packs, 'glutkueche', age ?? 3);

/**
 * #255 X4e (Hub-Seite „Hinein“: „Pünktchen bringt Jonas bis an die Ofenklappe und wartet draußen“): Wartet Pünktchen mit
 * dem Kochlöffel an der Klappe? Ja, solange sie wach ist und Jonas die Glutküche noch nie betreten hat; danach sitzt er
 * wieder auf seinem warmen Stein am Bett. Ohne Schalter nie
 */
export const punktAnDerKlappe = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  ofenklappeOn() && ofenklappeWach(packs, age) && !enteredPlaces(packs).includes('glutkueche');

/**
 * Wo Pünktchen an der wachen Klappe sitzt (Review X4e): vor der Klappe so viele Felder hinaus (`out`, auf der zweiten
 * Platte, nicht auf der vor der Klappe) und so weit rechts der Mitte der zwei Felder (`r`, Blick hinaus; die Angel der
 * Klappe ist links, sie schwenkt nach links vorn): genau die Mitte der rechten Platte. So liegt er ganz frei von Klappe,
 * Griff und Ofenhaus (wie er sich auch dreht, geprüft in mitwachsen-glutkueche-punkt.test.ts), und die linke Reihe der
 * Platten bleibt frei bis an die Klappe
 */
export const PUNKT_SITZ = { out: 2, r: 0.5 } as const;

/**
 * Das Feld, auf dem Pünktchen an der Klappe sitzt, aus der Tür, die die Welt gelegt hat (`World.insides`); ohne Tür
 * undefined. Eine Quelle für Regel (er antwortet) und Bild
 */
export function punktSitz(way: Pick<InsideWay, 'gate' | 'outward'> | undefined): Point | undefined {
  const [g0, g1] = way?.gate ?? [];
  if (!way || !g0 || !g1) return undefined;
  const [fx, fy] = DIRS[way.outward];
  const [rx, ry] = RIGHT[way.outward];
  const [mx, my] = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2];
  const { out, r } = PUNKT_SITZ;
  return [Math.round(mx + fx * out + rx * r), Math.round(my + fy * out + ry * r)];
}
