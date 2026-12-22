// Die Dünenrutsche in den Bau der Wüstenwelt setzen (#217 Aufgabe 6; die Rutsche selbst: mitwachsen-sand-rutsche.ts) –
// rein, eigene Datei, damit der Bau (mitwachsen-sand.ts) die Regeln der Rutsche nicht importiert (wie die Baumrutsche
// der Wald-Welt). Ihre Bahn liegt im Grundriss fest (`SAND.slide`: vom Gipfel der großen Düne in zwei weiten Bögen
// hinab ins Sandkissen im Sand; die Felder unter dem Bogen durch ihre Wegpunkte, `slideLaid`). Der Startplatz auf dem
// Gipfel (begehbar wie der Gipfel, dort steht die Schale; ein Schritt darauf steigt ein) und die Rinne (feste Felder)
// werden `duenenrutsche` (`note` die Stelle längs der Bahn ab 0 oben), das letzte Feld das begehbare Sandkissen
// (`duenenkissen`). Die Rinne ist in die Düne gegraben: Jedes ihrer Felder liegt so hoch
// wie der Sand unter ihr (`fieldHeight`), darüber zeichnet das Bild die glatte Rinne (mitwachsen-sand-rutsche-look.ts).
// Nur auf freiem Sand und freien Dünen; ist ein Feld nicht frei, gibt es keine Rutsche (die Tests prüfen, dass sie in
// jeder Lage steht und alles ringsum begehbar bleibt).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dünenrutsche)

import type { Point } from '../../../../data/games/mitwachsen';
import { SAND, type Spot } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Laid } from '../../../../lib/games/bend';
import { bendStair } from '../../../../lib/games/bend-stair';
import { flightPath } from '../../../../lib/games/flight';
import type { Cell } from '../../mitwachsen-cell';

const key = (x: number, y: number) => `${x},${y}`;

/** So hoch liegt die Sandsteinplatte des Startplatzes auf dem Gipfel: Darauf steht die Palmblatt-Schale */
export const SLAB = 0.1;
/** So hoch ist das Sandkissen am Fuß: Dort setzt die Schale auf */
export const CUSHION = 0.12;
/** So dick ist der Boden der Rinne: Das Feld darunter liegt mindestens so viel tiefer als die Rinne */
export const BED = 0.16;

/**
 * Die Treppe der Bahn [quer, nach Norden] durch ihre Wegpunkte (`SAND.slide`), vom Startplatz oben bis zum Sandkissen,
 * je Feld neben dem vorigen
 */
export function slideSpots(): Spot[] {
  const { from, via, to } = SAND.slide;
  return flightPath([from, ...via, to]);
}

/**
 * Die Bahn auf dem Bogen (gemeinsames Bogen-Modul, `bendStair`, wie die Baumrutsche seit #175 Aufgabe D5): ihre Treppe
 * (`slideSpots`) in Feldern der Welt (`at`), geschwungen, die ersten zwei Felder fest und gerade (so liegt der
 * Startplatz gerade vor dem Feld, von dem man einsteigt); über jedes Feld, denn der Bau gräbt die Rinne in die Düne.
 * Hängt nur an der Lage: Der Bau setzt die Rinne auf dieselben Felder, auf denen später die Strecke fährt (`Laid.path`)
 */
export const slideLaid = (at: (u: number, v: number) => Point): Laid | undefined =>
  bendStair(
    slideSpots().map(([u, v]) => at(u, v)),
    { fixed: (i) => i < 2, free: () => true, step: () => true },
  );

/** Weich von 0 nach 1, an beiden Enden flach */
const smooth = (t: number) => {
  const q = Math.max(0, Math.min(1, t));
  return q * q * (3 - 2 * q);
};

/**
 * Höhe der Rinne (Oberseite, Blöcke wie `Cell.h`) an der Stelle `s` eines Bogens der Länge `length`: oben `top` (die
 * Platte des Startplatzes), unten `foot` (das Sandkissen), dazwischen geschwungen wie eine Düne (oben fast eben, in der
 * Mitte am steilsten, unten flach auslaufend)
 */
export const profileAt = (top: number, foot: number, length: number, s: number): number =>
  foot + (top - foot) * (1 - smooth(length > 0 ? s / length : 1));

/**
 * Höhe eines Felds der Rinne (Feld `i` von `n`, Stellen `arcs` längs des Bogens): ganz, höchstens so hoch, dass die Rinne
 * am tiefsten Punkt über dem Feld (am Ende zum Kissen hin) noch `BED` über ihm liegt, nie unter dem Sand der Wüste. So
 * ist die Rinne oben in die Düne gegraben und läuft unten auf einem flachen Sandrücken aus
 */
export function fieldHeight(top: number, foot: number, laid: Pick<Laid, 'arcs' | 'curve'>, i: number): number {
  const s = Math.min(laid.curve.length, (laid.arcs[i] ?? 0) + 0.5);
  return Math.max(SAND.floor, Math.floor(profileAt(top, foot, laid.curve.length, s) - BED));
}

/** Darf die Rutsche auf diesem Feld liegen? Freier Sand oder freie Düne der Wüste (kein Weg, keine Treppe, kein Ding) */
const free = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'sand' && !c.deco && !c.solid && !c.garden && c.ground === 'sand';

/**
 * Startplatz, Rinne und Sandkissen setzen (aus `buildSand`, vor der Suche, was man erreicht: Dort wohnt niemand); nur,
 * wenn jedes Feld der Bahn freier Sand ist, der Startplatz auf dem Gipfel liegt und das Kissen im Sand. Der Startplatz
 * bleibt so hoch wie der Gipfel, die Rinne liegt in der Düne (`fieldHeight`), das Kissen auf dem Sand
 */
export function placeRutsche(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const laid = slideLaid(at);
  const spots = laid?.path ?? [];
  const cells = spots.map((p) => map.get(key(...p)));
  if (!laid || spots.length < 3 || !cells.every(free)) return;
  const last = spots.length - 1;
  const top = cells[0]!.h + SLAB;
  const foot = cells[last]!.h + CUSHION;
  if (cells[last]!.h !== SAND.floor || top - foot < 1) return;
  spots.forEach((p, i) => {
    const c: Cell = { ...cells[i]! };
    delete c.note; // der Gipfel der großen Düne antwortet unter der Rutsche nicht mehr (Aufgabe 5, `DUNE_NOTE`)
    if (i === last) put(p, { ...c, deco: 'duenenkissen' });
    else if (i === 0)
      put(p, { ...c, deco: 'duenenrutsche', note: 0 }); // begehbar wie der Gipfel: Halt der Schale
    else put(p, { ...c, h: fieldHeight(top, foot, laid, i), deco: 'duenenrutsche', note: i, solid: true });
  });
}
