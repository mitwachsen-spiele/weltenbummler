// Die Hutrutsche in den Bau des Pilzwalds setzen (#298 PZ8; die Rutsche selbst: mitwachsen-hutrutsche.ts) – rein, eigene
// Datei, damit der Bau (mitwachsen-pilze.ts) die Regeln der Rutsche nicht importiert (wie Dünen- und Muschelrutsche).
// Ihre Bahn liegt im Grundriss fest (`PILZE.rutsche`): vom Startplatz am Ostrand des Huts des Weltenpilzes gerade nach
// Osten über die Rampe, im Kreisbogen (Halbmesser 4,5, `roundPath`) nach Süden und gerade ins Moospolster; die Felder unter
// dem Bogen (`cellsAlong`). Der Startplatz bleibt ein Feld des Huts (dort liegt das Blatt auf einem kleinen Moospolster;
// ein Schritt darauf steigt ein). Wo die Bahn über die Rampe führt, ist sie eine Brücke: Das Feld bleibt Rampe aus
// Erdpfad auf seiner Höhe und begehbar, darüber liegt nur das Bild der Rinne (`hutrutsche`, nicht fest). Danach liegt die
// Rinne auf einem Rücken aus Moos (`hutrutsche`, fest, Höhe `fieldHeight`). `note` ist die Stelle längs der Bahn ab 1.
// Das letzte Feld und ringsum bis `PILZE.rutsche.kissen` Felder freies Moos werden weiches Moospolster (`moospolster`,
// begehbar). Nur auf freiem Moos und nur, wenn die Brücke über der Rampe hoch genug liegt; sonst gibt es keine Rutsche
// (die Tests prüfen, dass sie in jeder Lage steht und alles ringsum begehbar bleibt). Damit kein Riesenpilz und keine
// kleinen Pilze im Weg stehen, hält der Grundriss ein Band um die Bahn frei (`rutscheBand`, `keep` in `pilzPlan`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Hutrutsche)

import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE, type Spot } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Laid } from '../../../../lib/games/bend';
import { cellsAlong, roundPath } from '../../../../lib/games/curve';
import type { Cell } from '../../mitwachsen-cell';
import { profileAt } from '../../mitwachsen-ride-slide';

const key = (x: number, y: number) => `${x},${y}`;

/** So dick ist der Boden der Rinne: Ein Moosrücken darunter liegt mindestens so viel tiefer als die Rinne */
export const BED = 0.16;
/** So hoch ist die Figur (Blöcke): Unter der Brücke über der Rampe bleibt mindestens so viel Luft */
export const HEADROOM = 1.5;

/** Wegpunkte der Bahn [quer, nach Norden] und je Wegpunkt der Halbmesser seines Bogens (an den Enden 0) */
export function slideSpots(): { pts: Spot[]; radii: number[] } {
  const { start, corner, end } = PILZE.rutsche;
  return { pts: [start, [corner[0], corner[1]], end], radii: [0, corner[2], 0] };
}

/**
 * Die Bahn auf dem Bogen in Feldern der Welt (`at`): die Wegpunkte abgebildet, die Ecke ein Kreisbogen mit ihrem
 * Halbmesser (`roundPath`, gemeinsames Bogen-Modul), die Felder darunter (`cellsAlong`). Hängt nur an der Lage: Der Bau
 * setzt die Rinne auf dieselben Felder, auf denen später die Strecke fährt (`Laid.path`)
 */
export function slideLaid(at: (u: number, v: number) => Point): Laid {
  const { pts, radii } = slideSpots();
  const curve = roundPath(
    pts.map(([u, v]) => at(u, v)),
    radii,
  );
  const { path, arcs } = cellsAlong(curve);
  return { curve, path, arcs };
}

/** Höhe der Rinne oben (auf dem Moospolster des Startplatzes) und unten (auf dem Moospolster), Blöcke wie `Cell.h` */
export const slideEnds = () =>
  [PILZE.weltenpilz.hut.top + PILZE.rutsche.seat, PILZE.floor + PILZE.rutsche.cushion] as const;

/**
 * Höhe eines Felds des Moosrückens (Feld `i`, Stellen `arcs` längs des Bogens): ganz, höchstens so hoch, dass die Rinne
 * am tiefsten Punkt über dem Feld noch `BED` über ihm liegt, nie unter dem Moos
 */
export function fieldHeight(top: number, foot: number, laid: Pick<Laid, 'arcs' | 'curve'>, i: number): number {
  const s = Math.min(laid.curve.length, (laid.arcs[i] ?? 0) + 0.5);
  return Math.max(PILZE.floor, Math.floor(profileAt(top, foot, laid.curve.length, s) - BED));
}

/**
 * Tiefster Punkt der Unterseite der Rinne über dem Feld `i` (von seinem Anfang bis zu seinem Ende längs des Bogens): Über
 * der Rampe muss darunter die Figur Platz haben (`HEADROOM`)
 */
export function lowestOver(top: number, foot: number, laid: Pick<Laid, 'arcs' | 'curve'>, i: number): number {
  const s = Math.min(laid.curve.length, (laid.arcs[i] ?? 0) + 0.5);
  return profileAt(top, foot, laid.curve.length, s) - BED;
}

/**
 * Felder des Grundrisses [quer, nach Norden] als "u,v", die höchstens `PILZE.rutsche.band` Felder von der Bahn liegen (auf
 * dem Bogen gemessen, in jeder Lage genug Rand): Dort stehen kein Riesenpilz und keine kleinen Pilze
 */
export function rutscheBand(): Set<string> {
  const { pts, radii } = slideSpots();
  const curve = roundPath(pts, radii);
  const { band } = PILZE.rutsche;
  const out = new Set<string>();
  for (let s = 0; s <= curve.length; s += 0.25) {
    const p = curve.at(s);
    for (let v = Math.floor(p.y - band); v <= Math.ceil(p.y + band); v++)
      for (let u = Math.floor(p.x - band); u <= Math.ceil(p.x + band); u++)
        if (Math.hypot(u - p.x, v - p.y) <= band) out.add(key(u, v));
  }
  return out;
}

/** Freies Moos des Pilzwalds (kein Weg, kein Ding, nicht das Zuhause) */
const moss = (c: Cell | undefined): c is Cell =>
  !!c &&
  c.region === 'pilze' &&
  !c.deco &&
  !c.solid &&
  !c.garden &&
  !c.roof &&
  c.ground === 'moss' &&
  c.h === PILZE.floor;
/** Ein Feld der Rampe des Weltenpilzes: Erdpfad über dem Moos, ohne Ding */
const ramp = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'pilze' && !c.deco && !c.solid && c.ground === 'path' && c.h > PILZE.floor;
/** Der Startplatz: ein Feld des Huts auf seiner Höhe, ohne Fleck (nicht die Kuppe) */
const hutRim = (c: Cell | undefined): c is Cell =>
  !!c && c.deco === 'weltenpilz' && c.h === PILZE.weltenpilz.hut.top && c.note === undefined;

/**
 * Brücke, Moosrücken mit Rinne und Moospolster setzen (aus `buildPilze`, vor der Suche, was man erreicht: Dort wohnt
 * niemand); nur, wenn der Startplatz am Rand des Huts liegt, danach erst Rampe und dann nur freies Moos kommt, die Brücke
 * hoch genug über der Rampe liegt und der Landeplatz auf freiem Moos. `at` bildet [quer, nach Norden] auf Felder der
 * Karte ab. Liefert, ob die Rutsche steht
 */
export function placeHutrutsche(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
): boolean {
  const laid = slideLaid(at);
  const { path } = laid;
  const last = path.length - 1;
  const cells = path.map((p) => map.get(key(...p)));
  const [top, foot] = slideEnds();
  // die Felder der Rampe direkt nach dem Startplatz (die Brücke), danach nur Moos
  let k = 1;
  while (k < last && ramp(cells[k])) k++;
  const fits =
    path.length > 3 &&
    hutRim(cells[0]) &&
    k > 1 &&
    cells.slice(k).every(moss) &&
    cells.slice(1, k).every((c, j) => lowestOver(top, foot, laid, j + 1) - c!.h >= HEADROOM);
  if (!fits) return false;
  path.slice(1, last).forEach((p, j) => {
    const i = j + 1;
    const c = cells[i]!;
    if (i < k)
      put(p, { ...c, deco: 'hutrutsche', note: i }); // Brücke: die Rampe bleibt, wie sie ist
    else put(p, { ...c, h: fieldHeight(top, foot, laid, i), deco: 'hutrutsche', note: i, solid: true });
  });
  // das Moospolster: der Landeplatz und ringsum freies Moos
  const end = path[last]!;
  const r = Math.ceil(PILZE.rutsche.kissen);
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const p: Point = [end[0] + dx, end[1] + dy];
      const c = map.get(key(...p));
      if (Math.hypot(dx, dy) <= PILZE.rutsche.kissen && moss(c)) put(p, { ...c, deco: 'moospolster' });
    }
  return true;
}
