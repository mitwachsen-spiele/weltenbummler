// Feine Bäume der Wald-Welt „Der Baumwald“ (#147 Aufgabe 3, Entwurf D „Bäume als Hauptdarsteller, aber nichts wird
// verdeckt“), gleich für 2D und 3D (Quader `Box`, Blöcke 8 × 8, eigene Grafik): die Krone des Riesenbaums, seit #161
// Aufgabe B1 ein breites, flaches, grünes Blätterdach über dem Hügel (Rückmeldung des Vaters vom 12.12.2026: „flacher,
// aber breiter … schön grün“; vorher golden, hoch und vorn zurückgesetzt, die Kamera rückte dafür zurück), oben ganz
// eben (Aufgabe B3 macht es begehbar, `crownDeck`), getragen von Ästen aus dem Stamm, die Spechtlöcher am Stamm (ein
// Loch je junger Specht, Aufgabe 4 setzt sie hinein) und über dem Waldbett der hohle Baum mit grüner Krone, darin das
// Baumhaus als Bild mit leuchtendem Fenster, und die Laterne über dem Bett (Entwurf D „Waldbett unter dem Baumhaus“).
// Das Laub, der Stamm über seiner Fuge, Baumhaus und Laterne sind `see`: In 3D werden sie vor Figur, Tieren und Gondel
// durchsichtig, in 2D durchscheinend, wo sie einen Körper verdecken (mitwachsen-crowns.ts), wie bei den kleinen Bäumen;
// darum ist das Blätterdach aus Kacheln von 2 × 2 Feldern: Durchscheinend wird nur die Kachel über einem Körper. Große
// Dinge über mehrere Reihen gehören dem Feld vorn links am Stamm (Krone) bzw. der Mitte der Rückwand des Baumfußes
// (Baumhaus): 2D zeichnet sie als Ganzes in der Reihe ihrer Vorderkante (`View2D.wide`), schon sortiert; 3D baut sie in
// das Stück dieses Felds. Das Laub ist nie rot; bunt, auch rot, sind nur die Lichterketten an Rand und Ästen
// (#161 Aufgabe B2, mitwachsen-wald-licht-look.ts, mit der Krone in `riesenBoxes`). Seit Aufgabe B3 hat das Dach vor
// der Mitte der Vorderseite des Stamms ein Loch für den Korb des Seilzugs (`shaftOf`), daneben steht oben auf der Krone
// der Galgen mit der Rolle (mitwachsen-seilzug.ts, Modell in mitwachsen-seilzug-model.ts). Rein (ohne DOM und Three.js), Teil
// des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { Dir, Fine } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { WALD, WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { gallowsBoxes } from '../../../../data/games/worlds/wald/mitwachsen-seilzug-model';
import type { Cell } from '../../mitwachsen-cell';
import type { Hull } from '../../mitwachsen-tree-look';
import { mix } from '../../mitwachsen-tree-look';
import { sortBoxes } from '../../mitwachsen-row';
import type { Box, Deck } from '../../mitwachsen-view';
import { standHeight, type World } from '../../mitwachsen-world';
import { lightBoxes } from './mitwachsen-wald-licht-look';

const RINDE: Fine = { skin: 'rinde' };
const BLATT: Fine = { skin: 'blatt' };
const HOLZ: Fine = { skin: 'holz' };
const PLATE = 0.02; // Plättchen vorn auf einer Fläche (Spechtloch, Fenster, Lichtblatt)

/** So hoch ragt der Stamm des Riesenbaums über seinen Hügel; darauf liegt die Unterseite der Krone (`WALD.tree.crown.base`) */
export const TRUNK_H = WALD.tree.crown.base;

/** So dick ist die dunkle Unterseite der Krone (darüber die Seite bis zur ebenen Oberseite) */
const UNDER = 0.4;
/** So tief hängen die Fransen am Rand unter der Krone */
const FRINGE = 0.3;

/**
 * Hülle der Krone des Riesenbaums relativ zur Mitte des Stamms (Ecken der Felder): quer und nach vorn höchstens bis an
 * den Rand des äußersten Felds unter `WALD.tree.crown.r`, Höhe über dem Hügel bis `top` (die ebene Oberseite)
 */
const REACH = Math.floor(WALD.tree.crown.r - 0.5) + 1;
export const RIESEN_HULL: Hull = { x: [-REACH, REACH], y: [-REACH, REACH], z: WALD.tree.crown.top };

/** Richtung vom Tor in den Wald (`Gate.out`, Feld-Koordinaten): Zum Tor hin bleibt die Krone frei (`WALD.tree.crown.cut`) */
export type Out = readonly [number, number];
/** Liegt der Wald gerade hinter seinem Tor im Süden des Bilds, zeigt `out` nach Norden (−y) */
export const NORTH: Out = [0, -1];

/**
 * Liegt der Punkt (du, dv) von der Mitte des Stamms (Feld-Koordinaten) unter der Krone? Höchstens `r` Felder weit, zum
 * Tor hin (gegen `out`) höchstens `cut` (dort Station und Gerade der Eichelgondel unter freiem Himmel). Ein Feld gehört
 * zur Krone, wenn seine Mitte darunter liegt
 */
export function underCrown(du: number, dv: number, out: Out = NORTH): boolean {
  const { r, cut } = WALD.tree.crown;
  return Math.hypot(du, dv) <= r && du * out[0] + dv * out[1] >= -cut;
}

/** Die Felder unter der Krone: linke hintere Ecke relativ zur Mitte des Stamms, Reihe für Reihe */
export function crownCells(out: Out = NORTH): readonly (readonly [number, number])[] {
  const cells: (readonly [number, number])[] = [];
  for (let y = -REACH; y < REACH; y++)
    for (let x = -REACH; x < REACH; x++) if (underCrown(x + 0.5, y + 0.5, out)) cells.push([x, y]);
  return cells;
}

/** Hülle des hohlen Baums am Waldbett relativ zum Bett (Ecke seines Felds): Krone und Baumhaus über der Höhlung */
export const HOME_HULL: Hull = { x: [-4, 5], y: [-4.2, 0.2], z: 6.2 };

const isTrunk = (world: World, x: number, y: number) => world.cell(x, y).deco === 'riesenstamm';

/** Linke hintere Ecke des Stamms (Feld), zu dem das Feld (x, y) gehört */
export function trunkCorner(world: World, x: number, y: number): readonly [number, number] {
  let [x0, y0] = [x, y];
  while (x0 > x - WALD.tree.trunk && isTrunk(world, x0 - 1, y)) x0--;
  while (y0 > y - WALD.tree.trunk && isTrunk(world, x, y0 - 1)) y0--;
  return [x0, y0];
}

/**
 * Spechtlöcher (`WALD.tree.holes`): je Fläche des Stamms, an der es liegt, die Lage im Raster des Stamms (Spalte bzw.
 * Reihe). Aus jedem schaut ein junger Specht (Aufgabe 4), das Feld davor ist sein Sitzplatz. Seit Aufgabe 5 alle vier
 * vorn, je zwei an den Enden der Front: Seitlich saßen die Spechte unter den Büscheln der niedrigen Krone, die 2D dann
 * immer ganz durchscheinend zeichnete. Nie in der Mitte der Front (Spalte 2 oder 3), denn dort stößt in manchen Lagen
 * des Tors die große Wurzel des Wurzelbogens an den Stamm
 */
export const HOLES: readonly { face: 'front' | 'west' | 'east'; at: number }[] = [
  { face: 'front', at: 0 },
  { face: 'front', at: 1 },
  { face: 'front', at: 4 },
  { face: 'front', at: 5 },
];

/** Spechtloch: dunkles Loch mit hellerem Rand aus Holz, ein Plättchen vor der Fläche; `at` Mitte des Lochs */
function holeBoxes(face: 'front' | 'west' | 'east', px: number, py: number, z: number): Box[] {
  const [w, h] = [0.44, 0.52];
  const rim = 0.08;
  if (face === 'front')
    return [
      [px - w / 2 - rim, py, z - rim, w + 2 * rim, PLATE, h + 2 * rim, C.holeRim, C.holeRim, 'see', HOLZ],
      [px - w / 2, py + PLATE, z, w, PLATE, h, C.hole, C.hole, 'see'],
    ];
  const [x1, x2] = face === 'west' ? [px - PLATE, px - 2 * PLATE] : [px, px + PLATE]; // Rand an der Fläche, Loch davor
  return [
    [x1, py - w / 2 - rim, z - rim, PLATE, w + 2 * rim, h + 2 * rim, C.holeRim, C.holeRim, 'see', HOLZ],
    [x2, py - w / 2, z, PLATE, w, h, C.hole, C.hole, 'see'],
  ];
}

/**
 * Ein Feld Stamm des Riesenbaums: dunkle Fuge am Fuß (fest), darüber Rinde bis `TRUNK_H` (`see`: vor einem Körper
 * dahinter durchsichtig), an seinen Flächen die Spechtlöcher, die auf dieses Feld fallen
 */
export function trunkBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.bark;
  const out: Box[] = [
    [x, y, c.h, 1, 1, 0.2, C.seam, side, undefined, RINDE],
    [x, y, c.h + 0.2, 1, 1, TRUNK_H - 0.2, side, top, 'see', RINDE],
  ];
  const [x0, y0] = trunkCorner(world, x, y);
  const n = WALD.tree.trunk;
  const z = c.h + WALD.tree.holeAt;
  for (const { face, at } of HOLES) {
    if (face === 'front' && y === y0 + n - 1 && x === x0 + at) out.push(...holeBoxes(face, x + 0.5, y + 1, z));
    if (face === 'west' && x === x0 && y === y0 + at) out.push(...holeBoxes(face, x, y + 0.5, z));
    if (face === 'east' && x === x0 + n - 1 && y === y0 + at) out.push(...holeBoxes(face, x + 1, y + 0.5, z));
  }
  return out;
}

/** So hoch sind die Blätterbüschel oben auf dem Dach: niedrig, darüber läuft man (Aufgabe B3) */
export const TUFT = 0.25;

/**
 * Oben auf einer ganzen Kachel (tx, ty relativ zur Mitte des Stamms, Oberseite auf `top`): Blätterbüschel, hell oder
 * dunkel, oder ein heller Lichtfleck (ein Plättchen), oder nichts. So sieht das Dach von oben aus wie Laub und nicht wie
 * Wiese, und es bleibt eben genug zum Laufen
 */
function tuftsOn(cx: number, cy: number, top: number, tx: number, ty: number): Box[] {
  const [dark, , light] = C.crown;
  const bump = (x: number, y: number, s: number, c: string): Box => [
    cx + tx + x,
    cy + ty + y,
    top,
    s,
    s,
    TUFT,
    c,
    mix(c, '#ffffff', 0.08),
    'see',
    BLATT,
  ];
  switch (pick(ty, tx, 5)) {
    case 0:
      return [bump(0.3, 0.3, 0.8, light)];
    case 1:
      return [bump(0.9, 0.8, 0.8, dark)];
    case 2:
      return [bump(0.2, 1.1, 0.6, light), bump(1.1, 0.2, 0.6, dark)];
    case 3:
      return [[cx + tx + 0.5, cy + ty + 0.5, top, 1, 1, PLATE, C.crownLight, C.crownLight, 'see', BLATT]];
    default:
      return [];
  }
}

/** Ganzzahliger Hash einer Kachel oder eines Felds relativ zum Stamm (Muster der Krone, gleich in jeder Welt) */
const pick = (a: number, b: number, n: number) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % n;

/**
 * Krone des Riesenbaums um die Mitte des Stamms (cx, cy, Ecken der Felder), ihre Unterseite auf `h` (Hügel plus Stamm),
 * zum Tor hin frei (`out`): ein flaches Blätterdach aus Kacheln von 2 × 2 Feldern (am Rand einzelne Felder), je Kachel
 * unten eine dunkle Lage (`UNDER`) und darüber die grüne Seite bis zur ebenen Oberseite (`top`), oben in drei Grüntönen
 * gewürfelt, auf manchen Kacheln ein heller Lichtfleck (ein Plättchen); am Rand hängen dunkle Fransen unter dem Dach.
 * Darunter tragen Äste aus dem Stamm das Dach (vorn keiner, dort sitzen die Spechte). Teile stoßen aneinander, statt
 * ineinander zu stecken (2D malt Quader nacheinander)
 */
export function crownBoxes(cx: number, cy: number, h: number, out: Out = NORTH, hole?: Point): Box[] {
  const thick = WALD.tree.crown.top - WALD.tree.crown.base; // Dicke des Dachs
  const res: Box[] = branchBoxes(cx, cy, h);
  // ohne das Loch für den Korb des Seilzugs (Aufgabe B3): Die Kachel daneben zerfällt in einzelne Felder
  const cells = crownCells(out).filter(([x, y]) => !hole || x !== hole[0] || y !== hole[1]);
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  const in_ = (x: number, y: number) => has.has(`${x},${y}`);
  const slab = (x: number, y: number, w: number, d: number, top: string) => {
    res.push(leafAt(cx, cy, h, [x, y, 0, w, d, UNDER], C.crownUnder, C.crownUnder));
    res.push(leafAt(cx, cy, h, [x, y, UNDER, w, d, thick - UNDER], C.crownSide, top));
  };
  const done = new Set<string>();
  for (const [x, y] of cells) {
    const [tx, ty] = [Math.floor(x / 2) * 2, Math.floor(y / 2) * 2];
    const k = `${tx},${ty}`;
    if (done.has(k)) continue;
    done.add(k);
    const shade = C.crown[pick(tx, ty, 3)]!;
    const quad = [0, 1].every((a) => [0, 1].every((b) => in_(tx + a, ty + b)));
    if (quad) {
      slab(tx, ty, 2, 2, shade);
      res.push(...tuftsOn(cx, cy, h + thick, tx, ty));
    } else
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ] as const)
        if (in_(tx + a, ty + b)) slab(tx + a, ty + b, 1, 1, shade);
  }
  // Fransen: unter jedem zweiten Feld am Rand (ein Nachbar fehlt) ein dunkles Büschel, etwas eingerückt
  for (const [x, y] of cells) {
    const rim = !in_(x - 1, y) || !in_(x + 1, y) || !in_(x, y - 1) || !in_(x, y + 1);
    if (rim && pick(x, y, 2) === 0)
      res.push(leafAt(cx, cy, h, [x + 0.15, y + 0.15, -FRINGE, 0.7, 0.7, FRINGE], C.crownUnder, C.crownUnder));
  }
  return res;
}

/**
 * Äste des Riesenbaums um die Mitte des Stamms (cx, cy), unter der Unterseite der Krone auf `h`: aus der Mitte der Seiten
 * und der Rückseite des Stamms unter das Dach (Rinde), zwei Felder lang; vorn keiner, dort sitzen die Spechte. Unter
 * ihnen hängen kurze Lichterketten (mitwachsen-wald-licht-look.ts)
 */
export function branchBoxes(cx: number, cy: number, h: number): Box[] {
  const [bark, barkTop] = C.bark;
  const half = WALD.tree.trunk / 2;
  return (
    [
      [1, 0],
      [-1, 0],
      [0, -1],
    ] as const
  ).map(([ax, ay]): Box => {
    const [w, d] = ax ? [2, 0.6] : [0.6, 2];
    const x = ax > 0 ? half : ax < 0 ? -half - 2 : -0.3;
    const y = ay < 0 ? -half - 2 : -0.3;
    return [cx + x, cy + y, h - 0.5, w, d, 0.5, bark, barkTop, 'see', RINDE];
  });
}

/**
 * Die Krone des Riesenbaums samt ihren bunten Lichterketten (#161 Aufgabe B2): rund um den Rand der Oberseite und unter
 * den Ästen (`lightBoxes`); mit dem Seilzug (`lift`, Aufgabe B3: Loch und Pfosten relativ zur Mitte des Stamms) das Loch
 * im Dach und der Galgen mit der Rolle darüber. Das große Ding am Feld vorn links des Stamms, in 2D und 3D dasselbe
 */
export function riesenBoxes(
  cx: number,
  cy: number,
  h: number,
  out: Out = NORTH,
  lift?: { hole: Point; post: Point },
): Box[] {
  const top = h + WALD.tree.crown.top - WALD.tree.crown.base;
  const gallows = lift
    ? gallowsBoxes(cx + lift.hole[0], cy + lift.hole[1], cx + lift.post[0], cy + lift.post[1], top)
    : [];
  return [
    ...crownBoxes(cx, cy, h, out, lift?.hole),
    ...lightBoxes(cx, cy, top, crownCells(out), branchBoxes(cx, cy, h)),
    ...gallows,
  ];
}

/** Ein Quader in Lagen um die Mitte (cx, cy): quer, nach vorn (Süden im Bild), Höhe; Maße; Farben; Laub */
function leafAt(
  cx: number,
  cy: number,
  h: number,
  [dx, dy, dz, w, d, hh]: readonly [number, number, number, number, number, number],
  side: string,
  top: string,
  fine: Fine = BLATT,
): Box {
  return [cx + dx, cy + dy, h + dz, w, d, hh, side, top, 'see', fine];
}

/** Richtung vom Tor in den Wald, ohne Tor wie gerade hinter ihm (`NORTH`) */
const outOf = (world: World): Out => world.gates.get('wald')?.out ?? NORTH;

/**
 * Wo ein junger Specht aus der Krone des Riesenbaums zur Stelle (x, y) hin herausschaut (Aufgabe 6, Höhepunkt
 * Riesenkrone der Eichelgondel): am Rand des Blätterdachs auf der Linie von der Mitte des Stamms zu (x, y), an seiner
 * Oberkante (`z`), Blick nach außen zu (x, y). Lage in Feld-Koordinaten (Ecken); null ohne Riesenbaum
 */
export function crownPeek(world: World, x: number, y: number): { x: number; y: number; z: number; dir: Dir } | null {
  const c = riesenCentre(world);
  if (!c) return null;
  const out = outOf(world);
  const [u, v] = [x - c[0], y - c[1]];
  const len = Math.hypot(u, v) || 1;
  const [ux, uy] = [u / len, v / len];
  let t = 0; // so weit trägt die Krone auf dieser Linie (in Zehnteln gesucht, auf das Feld genau)
  while (t < REACH + 1 && underCrown(Math.floor(ux * (t + 0.1)) + 0.5, Math.floor(uy * (t + 0.1)) + 0.5, out)) t += 0.1;
  const dir: Dir = Math.abs(ux) >= Math.abs(uy) ? (ux > 0 ? 'e' : 'w') : uy > 0 ? 's' : 'n';
  return { x: c[0] + ux * t, y: c[1] + uy * t, z: c[2] + WALD.tree.crown.top, dir };
}

/**
 * Hohler Baum über dem Waldbett (Bett bei bx, by; Ecke seines Felds), auf den Wänden aus Rinde (2,2 hoch): eine grüne
 * Krone in zwei Stufen über der Höhlung, darauf das Baumhaus aus Holz mit Dach aus Rinde und leuchtendem Fenster nach
 * vorn, und vorn über dem Bett an einer Schnur die kleine Laterne (`#fff2a8`)
 */
export function homeTreeBoxes(bx: number, by: number, h: number): Box[] {
  const [k0, k1, k2] = C.homeCrown;
  const [wood, woodTop] = C.house;
  const [bark, barkTop] = C.bark;
  const z = h + 2.35; // über den Wänden samt Moos
  const box = (x: number, y: number, zz: number, w: number, d: number, hh: number, s: string, t: string, f?: Fine) =>
    [bx + x, by + y, zz, w, d, hh, s, t, 'see', f] as Box;
  return [
    box(-4, -4.2, z, 9, 4.2, 0.9, k0, mix(k1, '#ffffff', 0.1), BLATT), // Krone, erste Stufe, über der ganzen Höhlung
    box(-3, -3.7, z + 0.9, 7, 3.4, 0.8, k1, k2, BLATT), // zweite Stufe
    box(-1.5, -0.3, z + 0.9, 3, 0.4, 0.5, k2, k2, BLATT), // vorn heller
    box(-0.5, -3.2, z + 1.7, 2, 1.8, 1.4, wood, woodTop, HOLZ), // Baumhaus
    box(-0.7, -3.4, z + 3.1, 2.4, 2.2, 0.35, bark, barkTop, RINDE), // Dach aus Rinde
    box(0.2, -1.4, z + 2.1, 0.6, PLATE, 0.55, C.window, C.window), // Fenster mit warmem Licht
    box(0.47, -0.1, h + 1.95, 0.06, 0.06, 0.4, C.seam, C.seam), // Schnur der Laterne
    box(0.35, -0.16, h + 1.65, 0.3, 0.18, 0.3, C.window, C.window), // Laterne über dem Bett
  ];
}

const cache = new WeakMap<World, Map<string, readonly Box[] | null>>();

/**
 * Große Dinge der Wald-Welt über mehrere Reihen, schon in Zeichenreihenfolge (`sortBoxes`), je Welt und Feld gemerkt:
 * am Feld vorn links des Stamms die Krone des Riesenbaums, an der Mitte der Rückwand des Baumfußes der hohle Baum mit
 * Baumhaus und Laterne; sonst null
 */
export function waldWide(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  if (c.deco !== 'riesenstamm' && c.deco !== 'baumfuss') return null;
  let seen = cache.get(world);
  if (!seen) cache.set(world, (seen = new Map<string, readonly Box[] | null>()));
  const k = `${x},${y},${c.h}`;
  if (seen.has(k)) return seen.get(k)!;
  let out: readonly Box[] | null = null;
  if (c.deco === 'riesenstamm') {
    const [x0, y0] = trunkCorner(world, x, y);
    const n = WALD.tree.trunk;
    if (x === x0 && y === y0 + n - 1 && isTrunk(world, x0 + n - 1, y0)) {
      const s = shaftOf(world);
      const [cx, cy] = [x0 + n / 2, y0 + n / 2];
      const lift = s ? { hole: rel(s.at, cx, cy), post: rel(s.post, cx, cy) } : undefined;
      out = sortBoxes(riesenBoxes(cx, cy, c.h + TRUNK_H, outOf(world), lift));
    }
  } else {
    const home = world.homes.wald;
    if (home && home.shelterStem[0] === x && home.shelterStem[1] === y)
      out = sortBoxes(homeTreeBoxes(home.bed[0], home.bed[1], c.h));
  }
  seen.set(k, out);
  return out;
}

const anchors = new WeakMap<World, readonly (readonly [number, number])[]>();

/** Das erste Feld des Stamms (Reihe für Reihe von oben) im Umkreis der ganzen Wald-Welt um das Bett */
function firstTrunk(world: World, [bx, by]: readonly [number, number]): readonly [number, number] | null {
  const reach = 2 * (WALD.shape.ry + WALD.margin);
  for (let y = by - reach; y <= by + reach; y++)
    for (let x = bx - reach; x <= bx + reach; x++) if (isTrunk(world, x, y)) return [x, y];
  return null;
}

/**
 * Felder der großen Dinge (je Welt einmal gesucht): vorn links am Stamm des Riesenbaums (Krone) und die Mitte der
 * Rückwand des Baumfußes (Baumhaus); ohne Wald-Welt keine
 */
export function waldAnchors(world: World): readonly (readonly [number, number])[] {
  const known = anchors.get(world);
  if (known) return known;
  const home = world.homes.wald;
  const out: (readonly [number, number])[] = [];
  if (home) {
    const trunk = firstTrunk(world, home.bed);
    if (trunk) out.push([trunk[0], trunk[1] + WALD.tree.trunk - 1]); // das erste gefundene Feld liegt oben links
    out.push(home.shelterStem);
  }
  anchors.set(world, out);
  return out;
}

const centres = new WeakMap<World, readonly [number, number, number] | null>();

/** Mitte des Stamms des Riesenbaums (Ecken der Felder) und Höhe seines Hügels (je Welt einmal gesucht), ohne Wald keine */
export function riesenCentre(world: World): readonly [number, number, number] | null {
  if (centres.has(world)) return centres.get(world)!;
  const home = world.homes.wald;
  const trunk = home ? firstTrunk(world, home.bed) : null; // das erste gefundene Feld liegt oben links
  const half = WALD.tree.trunk / 2;
  const out = trunk ? ([trunk[0] + half, trunk[1] + half, world.cell(trunk[0], trunk[1]).h] as const) : null;
  centres.set(world, out);
  return out;
}

/**
 * Die ebene Oberseite der Krone (für #161 Aufgabe B3, den Seilzug und das Laufen oben): ihre Höhe (Blöcke, wie `Cell.h`)
 * und die Felder darunter (Ecken, Reihe für Reihe); ohne Riesenbaum null. Die Welt kennt je Feld nur eine Höhe, und
 * darunter bleibt der Hügel begehbar: Oben ist eine eigene Ebene über den Feldern, keine Höhe der Felder selbst. Je Welt
 * einmal (dasselbe Objekt: der Höhencheck des Durchblicks merkt sich daran seine Felder, `View2D.deck`/`View3D.deck`,
 * #168 Aufgabe C1)
 */
const decks = new WeakMap<World, Deck | null>();
export function crownDeck(world: World): Deck | null {
  if (decks.has(world)) return decks.get(world)!;
  const c = riesenCentre(world);
  const out = c
    ? { z: c[2] + WALD.tree.crown.top, cells: crownCells(outOf(world)).map(([x, y]) => [c[0] + x, c[1] + y] as const) }
    : null;
  decks.set(world, out);
  return out;
}

const rel = ([x, y]: Point, cx: number, cy: number): Point => [x - cx, y - cy];

/**
 * Das Loch im Blätterdach für den Korb des Seilzugs und sein Halt unten (dasselbe Feld, #161 Aufgabe B3,
 * mitwachsen-seilzug.ts): vor der Mitte der Vorderseite des Stamms (vorn im Bild; dort sitzen die Spechte nur an den
 * Enden, und kein Ast trägt), in einer der beiden mittleren Spalten, deren Boden frei ist (in einer Lage des Tors liegt
 * dort die große Wurzel des Wurzelbogens). Dazu das Feld des Pfostens des Galgens dahinter (über dem Stamm) und die Höhe
 * des Bodens (Hügel). Je Welt einmal; null ohne Riesenbaum oder ohne freien Boden
 */
export type Shaft = { at: Point; post: Point; floor: number };
const shafts = new WeakMap<World, Shaft | null>();
export function shaftOf(world: World): Shaft | null {
  if (shafts.has(world)) return shafts.get(world)!;
  const c = riesenCentre(world);
  let out: Shaft | null = null;
  if (c) {
    const y = c[1] + WALD.tree.trunk / 2; // die Reihe vor der Vorderseite des Stamms
    const free = (x: number) => {
      const cell = world.cell(x, y);
      return (
        world.realm(x, y) === 'wald' &&
        !cell.deco &&
        !cell.solid &&
        !cell.perch &&
        cell.h === c[2] &&
        standHeight(world, [], x, y) !== null
      );
    };
    const x = [c[0] - 1, c[0]].find(free);
    if (x !== undefined) out = { at: [x, y], post: [x, y - 1], floor: c[2] };
  }
  shafts.set(world, out);
  return out;
}

const marks = new WeakMap<World, readonly (readonly (readonly [number, number])[])[]>();

/**
 * Wahrzeichen der Wald-Welt (`View2D.landmarks`): Das Blätterdach des Riesenbaums kommt mit seinem ersten bekannten Feld
 * ganz aus dem Nebel, in 2D und 3D zugleich (#161 Aufgabe B1; vorher deckte es der Blickrahmen auf). Ohne Riesenbaum keine
 */
export function waldLandmarks(world: World): readonly (readonly (readonly [number, number])[])[] {
  let out = marks.get(world);
  if (!out) {
    const deck = crownDeck(world);
    marks.set(world, (out = deck ? [deck.cells] : []));
  }
  return out;
}

/**
 * Große Kronen der Wald-Welt für den Durchblick in 3D (`View3D.canopy`): Liegt der Punkt (Feld-Koordinaten x, y, Höhe h)
 * im Blätterdach des Riesenbaums (samt Ästen und Fransen darunter, `underCrown`), im Stamm über seiner Fuge (beides `see`)
 * oder in der Hülle des hohlen Baums über dem Bett (`HOME_HULL`, über 1,5 Blöcken)?
 */
export function waldCanopy(world: World, x: number, y: number, h: number): boolean {
  const c = riesenCentre(world);
  if (c) {
    const [u, v, z] = [x - c[0], y - c[1], h - c[2]];
    const half = WALD.tree.trunk / 2;
    const { base, top } = WALD.tree.crown;
    if (z > base - 0.5 && z < top + TUFT && underCrown(Math.floor(u) + 0.5, Math.floor(v) + 0.5, outOf(world)))
      return true;
    if (Math.abs(u) <= half && Math.abs(v) <= half && z > 0.2 && z < TRUNK_H) return true;
  }
  const home = world.homes.wald;
  if (!home) return false;
  const [u, v, z] = [x - home.bed[0], y - home.bed[1], h - world.cell(home.bed[0], home.bed[1]).h];
  return (
    u >= HOME_HULL.x[0] &&
    u <= HOME_HULL.x[1] &&
    v >= HOME_HULL.y[0] &&
    v <= HOME_HULL.y[1] &&
    z > 1.5 &&
    z < HOME_HULL.z
  );
}

/** Große Dinge der Wald-Welt für 2D (`View2D.wide`): ihre Felder und ihre Quader */
export const WALD_WIDE = {
  at: waldAnchors,
  draw: (world: World, x: number, y: number) => waldWide(world, world.cell(x, y), x, y),
};

/** Bett der Wald-Welt: Rahmen aus Rinde, eine Blätterdecke in Gold (Entwurf D: Mooskuhle mit Blätterdecke) */
export const WALD_BED = [C.bark[0], C.bark[1], 'rinde', C.quilt] as const;
