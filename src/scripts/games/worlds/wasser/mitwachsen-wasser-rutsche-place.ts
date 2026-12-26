// Die Muschelrutsche in den Bau der Wasserwelt setzen (#235 W7; die Rutsche selbst: mitwachsen-wasser-rutsche.ts) –
// rein, eigene Datei, damit der Bau (mitwachsen-wasser.ts) die Regeln der Rutsche nicht importiert (wie die
// Dünenrutsche der Wüste). Ihre Bahn liegt im Grundriss fest (`WASSER.slide`): vom Startplatz am Rutschfelsen nach
// Norden, einmal fast ganz links herum um den Felsen (jede Ecke ein Kreisbogen von mindestens 4,6 Feldern, `roundPath`)
// und gerade nach Osten ins Planschbecken; die Felder unter dem Bogen (`cellsAlong`). Der Startplatz (begehbar, oben auf
// dem Felsen, dort liegt die Muschelschale; ein Schritt darauf steigt ein) und die Rinne (feste Felder, ein Sims aus
// Fels unter den Muschelplatten) werden `muschelrutsche` (`note` die Stelle längs der Bahn ab 0 oben), das letzte Feld
// liegt im Planschbecken. Hinauf führt vom Feld hinter dem Startplatz eine Treppe aus Felsstufen (`felsstufe`,
// begehbar, je Stufe eins tiefer). Was die Spirale umschließt und der Kern um `WASSER.slide.rock`, wird Rutschfelsen
// (`rutschfels`, fest: Säulen aus Stein bis `h`, dazu im Bild runde Felsen bis zur Höhe in `note`, je Feld etwas anders). Das Planschbecken (`planschbecken`, `Cell.bath`): flaches Wasser auf dem
// Strand, begehbar, kein Wasser zum Schöpfen (der Boden bleibt Sand). Nur auf freiem Land; ist ein Feld nicht frei,
// gibt es keine Rutsche (die Tests prüfen, dass sie in jeder Lage steht und alles ringsum begehbar bleibt).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelrutsche)

import type { Point } from '../../../../data/games/mitwachsen';
import { WASSER, type Spot } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Laid } from '../../../../lib/games/bend';
import { hash } from '../../../../lib/games/rng';
import { cellsAlong, roundPath } from '../../../../lib/games/curve';
import type { Cell } from '../../mitwachsen-cell';
import { profileAt } from '../../mitwachsen-ride-slide';

const key = (x: number, y: number) => `${x},${y}`;

/** So hoch liegt die Felsplatte des Startplatzes: Darauf steht die Muschelschale */
export const SLAB = 0.1;
/** So hoch steht das Wasser im Planschbecken über dem Sand (knöcheltief): Dort setzt die Schale auf */
export const WATER = 0.06;
/** So dick ist der Boden der Rinne: Das Feld darunter liegt mindestens so viel tiefer als die Rinne */
export const BED = 0.16;
/** So weit um die Mitte des Rutschfelsens ist alles Fels (Felder), dazu, was die Spirale umschließt */
export const CORE = 4.3;
/** So weit um die Mitte sucht der Bau, was die Spirale umschließt (Felder) */
const AROUND = 9;

/** Wegpunkte der Bahn [quer, nach Norden] und je Wegpunkt der Halbmesser seines Bogens (an den Enden 0) */
export function slideSpots(): { pts: Spot[]; radii: number[] } {
  const { start, corners, splash } = WASSER.slide;
  return {
    pts: [start, ...corners.map(([u, v]): Spot => [u, v]), splash],
    radii: [0, ...corners.map(([, , r]) => r), 0],
  };
}

/**
 * Die Bahn auf dem Bogen in Feldern der Welt (`at`): die Wegpunkte abgebildet (das Raster des Gangs ist linear, auch
 * zwischen den Feldern), jede Ecke ein Kreisbogen mit ihrem Halbmesser (`roundPath`, gemeinsames Bogen-Modul), die
 * Felder darunter (`cellsAlong`: je Feld ein Schritt, Start und Landeplatz genau auf ihren Feldern). Hängt nur an der
 * Lage: Der Bau setzt die Rinne auf dieselben Felder, auf denen später die Strecke fährt (`Laid.path`)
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

/**
 * Höhe eines Felds der Rinne (Feld `i`, Stellen `arcs` längs des Bogens): ganz, höchstens so hoch, dass die Rinne am
 * tiefsten Punkt über dem Feld noch `BED` über ihm liegt, nie unter dem Strand. So trägt ein Sims aus Fels die Rinne
 */
export function fieldHeight(top: number, foot: number, laid: Pick<Laid, 'arcs' | 'curve'>, i: number): number {
  const s = Math.min(laid.curve.length, (laid.arcs[i] ?? 0) + 0.5);
  return Math.max(WASSER.floor, Math.floor(profileAt(top, foot, laid.curve.length, s) - BED));
}

/**
 * Höhe des Rutschfelsens im Bild über dem Strand (Blöcke) im Abstand `d` von seiner Mitte: in der Mitte am höchsten, je
 * Feld (x, y) bis `WASSER.slide.bump` höher, gestuft wie die Felsen des Riffs (runde Felsen statt einer glatten Fläche)
 */
export const cragHeight = (d: number, x: number, y: number) => {
  const { crag, peak, bump } = WASSER.slide;
  return peak - (peak - crag) * Math.min(1, d / (CORE + 2)) + bump * ((hash(235, x, y, 2) % 8) / 7);
};
/** So viel Fels liegt mindestens über der Säule aus Stein (`Cell.h`): Genug für die Lagen des runden Felsens */
export const CRAG_REST = 0.6;

/** Darf die Rutsche auf diesem Feld liegen? Freies Land der Wasserwelt (kein Wasser, kein Weg, kein Ding, nicht das Zuhause) */
const free = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'wasser' && !c.deco && !c.solid && !c.garden && c.ground !== 'water' && c.h === WASSER.floor;

/** Die Felder der Treppe [quer, nach Norden], oben zuerst (gleich hoch wie der Startplatz), dann je Stufe eins tiefer */
export function stairSpots(): Spot[] {
  const { stair, top } = WASSER.slide;
  return Array.from({ length: top }, (_, k): Spot => [
    stair.from[0] + k * stair.step[0],
    stair.from[1] + k * stair.step[1],
  ]);
}

/** Liegt [quer, nach Norden] im Planschbecken? */
export const inPool = (u: number, v: number) =>
  Math.hypot(u - WASSER.slide.pool.at[0], v - WASSER.slide.pool.at[1]) < WASSER.slide.pool.r;

/** Felder des Planschbeckens in der Karte (`at`): jedes Feld im Kreis `WASSER.slide.pool` */
function poolSpots(at: (u: number, v: number) => Point): Point[] {
  const out: Point[] = [];
  const [u0, v0] = WASSER.slide.pool.at;
  const r = Math.ceil(WASSER.slide.pool.r);
  for (let v = Math.floor(v0) - r; v <= Math.ceil(v0) + r; v++)
    for (let u = Math.floor(u0) - r; u <= Math.ceil(u0) + r; u++) if (inPool(u, v)) out.push(at(u, v));
  return out;
}

const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * Felder des Rutschfelsens um `centre` (Karte): der Kern (`CORE`) und alles bis `AROUND` Felder, was man von außen nicht
 * erreicht, ohne über Bahn oder Treppe (`barrier`) zu gehen
 */
function rockSpots(centre: Point, barrier: ReadonlySet<string>): Point[] {
  const dist = (x: number, y: number) => Math.hypot(x - centre[0], y - centre[1]);
  const near = (x: number, y: number) => dist(x, y) <= AROUND;
  const outside = new Set<string>();
  const queue: Point[] = [];
  for (let dy = -AROUND - 1; dy <= AROUND + 1; dy++)
    for (let dx = -AROUND - 1; dx <= AROUND + 1; dx++) {
      const p: Point = [centre[0] + dx, centre[1] + dy];
      if (near(...p) || barrier.has(key(...p))) continue;
      outside.add(key(...p));
      queue.push(p);
    }
  while (queue.length) {
    const [x, y] = queue.pop()!;
    for (const [dx, dy] of FOUR) {
      const q: Point = [x + dx, y + dy];
      const k = key(...q);
      if (!near(...q) || outside.has(k) || barrier.has(k) || dist(...q) < CORE) continue;
      outside.add(k);
      queue.push(q);
    }
  }
  const out: Point[] = [];
  for (let dy = -AROUND; dy <= AROUND; dy++)
    for (let dx = -AROUND; dx <= AROUND; dx++) {
      const p: Point = [centre[0] + dx, centre[1] + dy];
      if (near(...p) && !outside.has(key(...p)) && !barrier.has(key(...p))) out.push(p);
    }
  return out;
}

/**
 * Rutschfelsen, Startplatz, Rinne, Treppe und Planschbecken setzen (aus `buildWasser`, vor der Suche, was man erreicht:
 * Dort wohnt niemand); nur, wenn jedes Feld frei ist und der Landeplatz im Planschbecken liegt. `at` bildet
 * [quer, nach Norden] auf Felder der Karte ab. Liefert, ob die Rutsche steht
 */
export function placeRutsche(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
): boolean {
  const { floor } = WASSER;
  const { top, rock } = WASSER.slide;
  const laid = slideLaid(at);
  const path = laid.path;
  const last = path.length - 1;
  const stair = stairSpots().map(([u, v]) => at(u, v));
  const pool = poolSpots(at);
  const poolKeys = new Set(pool.map((p) => key(...p)));
  const allFree = (ps: readonly Point[]) => ps.every((p) => free(map.get(key(...p))));
  const fits =
    path.length > 2 &&
    allFree(path) &&
    allFree(stair) &&
    poolKeys.has(key(...path[last]!)) &&
    !stair.some((p) => poolKeys.has(key(...p)));
  if (!fits) return false;
  const cell = (p: Point) => map.get(key(...p))!;
  const centre = at(...rock);
  // der Rutschfelsen: der Kern um seine Mitte und alles, was die Spirale umschließt
  for (const p of rockSpots(centre, new Set([...path, ...stair].map((q) => key(...q))))) {
    const c = map.get(key(...p));
    if (!free(c)) continue;
    const h = cragHeight(Math.hypot(p[0] - centre[0], p[1] - centre[1]), ...p);
    put(p, {
      ...c,
      h: floor + Math.max(0, Math.floor(h - CRAG_REST)),
      ground: 'stone',
      deco: 'rutschfels',
      solid: true,
      note: Math.round(h * 10),
    });
  }
  // das Planschbecken: Sand mit Badewasser, begehbar
  for (const p of pool)
    if (free(map.get(key(...p)))) put(p, { ...cell(p), ground: 'sand', deco: 'planschbecken', bath: true });
  // die Treppe aus Felsstufen hinauf zum Feld hinter dem Startplatz
  const startH = floor + top;
  stair.forEach((p, k) => put(p, { ...cell(p), ground: 'stone', h: startH - k, deco: 'felsstufe' }));
  // Startplatz und Rinne
  const [topZ, footZ] = [startH + SLAB, floor + WATER];
  path.slice(0, last).forEach((p, i) =>
    put(
      p,
      i === 0
        ? { ...cell(p), ground: 'stone', h: startH, deco: 'muschelrutsche', note: 0 }
        : {
            ...cell(p),
            ground: 'stone',
            h: fieldHeight(topZ, footZ, laid, i),
            deco: 'muschelrutsche',
            note: i,
            solid: true,
          },
    ),
  );
  return true;
}
