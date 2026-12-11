// Feine Bäume der Wald-Welt „Der Baumwald“ (#147 Aufgabe 3, Entwurf D „Bäume als Hauptdarsteller, aber nichts wird
// verdeckt“), gleich für 2D und 3D (Quader `Box`, Blöcke 8 × 8, eigene Grafik): die Krone des Riesenbaums, golden
// und orange in Stufen (seit Aufgabe 5 niedrig und vorn zurückgesetzt, damit die Kamera Wurzeln, Stamm und Krone
// zusammen zeigt), mit Ästen aus dem Stamm (Hülle `RIESEN_HULL`), die Spechtlöcher am Stamm (ein
// Loch je junger Specht, Aufgabe 4 setzt sie hinein) und über dem Waldbett der hohle Baum mit grüner Krone, darin das
// Baumhaus als Bild mit leuchtendem Fenster, und die Laterne über dem Bett (Entwurf D „Waldbett unter dem Baumhaus“).
// Das Laub, der Stamm über seiner Fuge, Baumhaus und Laterne sind `see`: In 3D werden sie vor Figur, Tieren und Gondel
// durchsichtig, in 2D durchscheinend, wo sie einen Körper verdecken (mitwachsen-crowns.ts). Große Dinge über mehrere
// Reihen gehören dem Feld vorn links am Stamm (Krone) bzw. der Mitte der Rückwand des Baumfußes (Baumhaus): 2D zeichnet
// sie als Ganzes in der Reihe ihrer Vorderkante (`View2D.wide`), schon sortiert; 3D baut sie in das Stück dieses Felds.
// Nichts ist rot. Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { Dir, Fine } from '../../../../lib/games/front';
import { WALD, WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import type { Hull } from '../../mitwachsen-tree-look';
import { mix } from '../../mitwachsen-tree-look';
import { sortBoxes } from '../../mitwachsen-row';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';

const RINDE: Fine = { skin: 'rinde' };
const BLATT: Fine = { skin: 'blatt' };
const HOLZ: Fine = { skin: 'holz' };
const PLATE = 0.02; // Plättchen vorn auf einer Fläche (Spechtloch, Fenster, Lichtblatt)

/** So hoch ragt der Stamm des Riesenbaums über seinen Hügel; darüber sitzt die Krone (`WALD.tree.crown.base`) */
export const TRUNK_H = WALD.tree.crown.base;

/**
 * Hülle der Krone des Riesenbaums relativ zur Mitte des Stamms (Ecken der Felder): quer und nach vorn höchstens
 * `WALD.tree.crown.r` Felder, Höhe über dem Hügel bis `top`
 */
export const RIESEN_HULL: Hull = {
  x: [-WALD.tree.crown.r, WALD.tree.crown.r],
  y: [-WALD.tree.crown.r, WALD.tree.crown.r],
  z: WALD.tree.crown.top,
};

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

/** Ein Quader in Lagen um die Mitte (cx, cy): quer, nach vorn (Süden im Bild), Höhe; Maße; Farben; Laub */
const leafAt = (
  cx: number,
  cy: number,
  h: number,
  [dx, dy, dz, w, d, hh]: readonly [number, number, number, number, number, number],
  side: string,
  top: string,
  fine: Fine = BLATT,
): Box => [cx + dx, cy + dy, h + dz, w, d, hh, side, top, 'see', fine];

/** Ein Büschel Laub: Quadrat mit Halbmesser `r` um (dx, dy) von der Mitte, von `z0` bis `z1` über dem Fuß der Krone */
const tuft = (dx: number, dy: number, r: number, z0: number, z1: number) =>
  [dx - r, dy - r, z0, 2 * r, 2 * r, z1 - z0] as const;

/** Büschel der ersten Stufe an den Seiten: Mitte und Halbmesser (Felder von der Mitte des Stamms), bis 5,4 Felder */
const SIDE = { at: 3.9, r: 1.5 } as const;
/**
 * Vorn (zum Betrachter, +y) sitzt die Krone weiter hinten (Aufgabe 5): Ihr vorderes Büschel ragt nur `FRONT` Felder
 * über die Front des Stamms, so verdeckt sie den Stamm von vorn nicht; die Kamera schaut immer von vorn
 */
export const FRONT = 0.3;
/** Halbmesser des goldenen Kerns der Krone (Felder von der Mitte des Stamms) */
const CORE = 2.0;

/** Die vier Richtungen quer und nach vorn (x, y), dazu die vier Ecken */
const AXES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const CORNERS = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/**
 * Krone des Riesenbaums um die Mitte des Stamms (cx, cy, Ecken der Felder), ihr Fuß `h` (Hügel plus Stamm), filigran
 * aus Büscheln statt aus vollen Platten (zwischen ihnen fällt Licht auf den Hügel, man sieht hindurch): vier Äste aus
 * dem Stamm, ein goldener Kern als Säule auf dem Stamm, unten vier Büschel an den Seiten und vier kleinere an den Ecken
 * (orange), darüber zwei Stufen nach oben schmaler (golden, hell), die Spitze und Lichtblätter vorn. Seit Aufgabe 5
 * niedrig (4 Blöcke statt 6,5) und vorn zurückgesetzt (`FRONT`): So sieht die Kamera Wurzeln, Stamm und Krone
 * zusammen. Teile stoßen aneinander, statt ineinander zu stecken
 */
export function crownBoxes(cx: number, cy: number, h: number): Box[] {
  const [g0, g1, g2, g3] = C.gold;
  const [o0, o1] = C.orange;
  const [bark, barkTop] = C.bark;
  const lit = (c: string) => mix(c, '#ffffff', 0.14);
  const out: Box[] = [];
  const half = WALD.tree.trunk / 2;
  const top = WALD.tree.crown.top - TRUNK_H; // Höhe der Krone über ihrem Fuß
  const leaf = (q: readonly [number, number, number, number, number, number], side: string, top: string) =>
    out.push(leafAt(cx, cy, h, q, side, top));
  const core = CORE; // Halbmesser des Kerns
  const front = half + FRONT; // Vorderkante der Krone
  // Äste: aus der Mitte der Seiten und der Rückseite des Stamms unter die Büschel der ersten Stufe (Rinde); vorn keiner,
  // dort sitzen die Spechte, und die Krone ragt kaum über den Stamm
  for (const [ax, ay] of AXES) {
    if (ay > 0) continue;
    const [w, d] = ax ? [1.2, 0.6] : [0.6, 1.2];
    const x = ax > 0 ? half : ax < 0 ? -half - 1.2 : -0.3;
    const y = ay < 0 ? -half - 1.2 : -0.3;
    out.push([cx + x, cy + y, h - 0.5, w, d, 0.5, bark, barkTop, 'see', RINDE]);
  }
  // erste Stufe: Büschel an den Seiten (bis 5,4 Felder) und kleinere an den Ecken, frei schwebend; vorn ein flaches
  // Büschel vom Kern bis knapp über die Front des Stamms
  for (const [ax, ay] of AXES)
    if (ay > 0) leaf([-1.4, core, 0.2, 2.8, front - core, 1.2], o1, lit(g1));
    else leaf(tuft(ax * SIDE.at, ay * SIDE.at, SIDE.r, 0.2, 1.4), o1, lit(g1));
  for (const [ax, ay] of CORNERS)
    leaf(tuft(ax * 3.6, ay > 0 ? front - 0.9 : ay * 3.6, 0.9, 0.4, 1.3), mix(o0, '#000000', 0.1), lit(o1));
  // Kern: eine Säule vom Stamm bis über die zweite Stufe, golden. Nicht zwei Kerne übereinander: Jede Lage, die die
  // Kamera nah von oben durch die Krone sieht, kostet Füllrate (gemessen, docs/games/waldwelt.md)
  leaf(tuft(0, 0, core, 0, 2.4), g1, lit(g2));
  // zweite Stufe: vier Büschel am Kern, golden (vorn bis an die Front)
  for (const [ax, ay] of AXES)
    if (ay > 0) leaf([-0.9, core, 1.4, 1.8, front - core, 0.9], g0, lit(g2));
    else leaf(tuft(ax * 2.9, ay * 2.9, 0.9, 1.4, 2.3), g0, lit(g2));
  // dritte Stufe: schmaler und heller
  leaf(tuft(0, 0, 1.4, 2.4, 3.2), g2, lit(g3));
  for (const [ax, ay] of AXES) leaf(tuft(ax * 1.9, ay * 1.9, 0.5, 2.4, 3.0), g1, lit(g3));
  leaf(tuft(0, 0, 0.8, 3.2, 3.7), g3, g3); // Spitze
  leaf(tuft(0, 0, 0.35, 3.7, top), g3, '#fbecb4');
  // Lichtblätter vorn: kleine Plättchen auf den Fronten, golden und hell
  for (const [dx, dz, w, hh, at, c] of [
    [-0.7, 0.5, 0.45, 0.3, front, g2], // vorderes Büschel der ersten Stufe
    [0.3, 0.85, 0.4, 0.3, front, g3],
    [-1.85, 0.7, 0.4, 0.3, core, g3], // Kern, unten
    [1.2, 1.6, 0.4, 0.3, core, g0],
    [-0.5, 1.75, 0.45, 0.3, front, g3], // zweite Stufe
    [-0.95, 2.75, 0.4, 0.3, 1.4, '#fbecb4'], // dritte Stufe
  ] as const)
    out.push(leafAt(cx, cy, h, [dx, at, dz, w, PLATE, hh], c, c));
  return out;
}

/**
 * Die Büschel der ersten Stufe der Krone (wie in `crownBoxes`): Mitte quer und nach vorn (Felder von der Mitte des
 * Stamms), halbe Breite und Tiefe, Oberkante über dem Fuß der Krone
 */
const TUFTS: readonly (readonly [number, number, number, number, number])[] = (() => {
  const front = WALD.tree.trunk / 2 + FRONT;
  return [
    ...AXES.filter(([, ay]) => ay <= 0).map(([ax, ay]) => [ax * SIDE.at, ay * SIDE.at, SIDE.r, SIDE.r, 1.4] as const),
    [0, (CORE + front) / 2, 1.4, (front - CORE) / 2, 1.4] as const,
    ...CORNERS.map(([ax, ay]) => [ax * 3.6, ay > 0 ? front - 0.9 : ay * 3.6, 0.9, 0.9, 1.3] as const),
  ];
})();

/**
 * Wo ein junger Specht aus der Krone des Riesenbaums zur Stelle (x, y) hin herausschaut (Aufgabe 6, Höhepunkt
 * Riesenkrone der Eichelgondel): am äußeren Rand des Büschels der ersten Stufe, das (x, y) am nächsten ist, an seiner
 * Oberkante (`z`), Blick nach außen zu (x, y). Lage in Feld-Koordinaten (Ecken); null ohne Riesenbaum
 */
export function crownPeek(world: World, x: number, y: number): { x: number; y: number; z: number; dir: Dir } | null {
  const c = riesenCentre(world);
  if (!c) return null;
  const [u, v] = [x - c[0], y - c[1]];
  let best = TUFTS[0]!;
  for (const t of TUFTS) if (Math.hypot(u - t[0], v - t[1]) < Math.hypot(u - best[0], v - best[1])) best = t;
  const [tx, ty, rx, ry, top] = best;
  const across = Math.abs(u - tx) * ry >= Math.abs(v - ty) * rx; // zur Seite heraus, sonst nach vorn oder hinten
  const ex = across ? Math.sign(u - tx) * rx : 0;
  const ey = across ? 0 : Math.sign(v - ty) * ry;
  const dir: Dir = across ? (ex > 0 ? 'e' : 'w') : ey > 0 ? 's' : 'n';
  return { x: c[0] + tx + ex, y: c[1] + ty + ey, z: c[2] + TRUNK_H + top, dir };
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
    if (x === x0 && y === y0 + n - 1 && isTrunk(world, x0 + n - 1, y0))
      out = sortBoxes(crownBoxes(x0 + n / 2, y0 + n / 2, c.h + TRUNK_H));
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
 * Große Kronen der Wald-Welt für den Durchblick in 3D (`View3D.canopy`): Liegt der Punkt (Feld-Koordinaten x, y, Höhe h)
 * in der Hülle des Riesenbaums (Krone samt Ästen `RIESEN_HULL`, Stamm über seiner Fuge, beides `see`) oder des hohlen
 * Baums über dem Bett (`HOME_HULL`, über 1,5 Blöcken)?
 */
export function waldCanopy(world: World, x: number, y: number, h: number): boolean {
  const c = riesenCentre(world);
  if (c) {
    const [u, v, z] = [x - c[0], y - c[1], h - c[2]];
    const r = WALD.tree.crown.r,
      half = WALD.tree.trunk / 2;
    if (Math.abs(u) <= r && Math.abs(v) <= r && z > TRUNK_H - 0.5 && z < WALD.tree.crown.top) return true;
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
