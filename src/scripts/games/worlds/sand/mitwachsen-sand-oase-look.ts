// Aussehen der Oase der Wüstenwelt ums Zeltbett (#217 Aufgabe 3, Zuhause; Plan docs/games/wuestenwelt.md, Entwurf B
// „Ankunft: die kleine Oase“ und C „Futter und Wasser“), gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“):
// - Zelt, ringsum offen: hinten in der Mitte die Zeltstange mit dicken Kissen (`shelterStem`, das einzige feste Feld); sie
//   trägt das gestreifte Giebeldach in Creme und Apricot über dem Unterstand und dem ganzen Zeltbett (das Bett steht im
//   Zelt, nicht davor), in Stufen zum First, vorn ein Volant, an den Seiten und hinten die hochgebundenen Bahnen, an den
//   Ecken vier Stangen aus Palmholz, die vorderen neben dem Bett. Das Dach ist `see` (durchscheinend, solange die Figur zu Hause ist, wie Riesenpilz und Säulendach,
//   `openRoof`).
// - Dattelpalme: Stamm in Ringen, Wedel im Kreuz und schräg (`see`), darunter Dattelbüschel, solange sie hängen
//   (`packs.sand.fruechte`, mitwachsen-apfel-zeit.ts); gepflückt nur ein grüner Fruchtstand.
// - Kaktus mit Kaktusfeigen: runde Glieder ohne Stacheln in Salbeigrün, Blüten in Vanille, obenauf glatte Feigen in
//   Rosa-Orange, solange sie hängen.
// - Schöpfrad-Brunnen am Wasserloch: Becken aus hellem Sandstein mit Wasser, zwei Pfosten mit Achse, ein Ausguss. Das Rad
//   selbst ist ein Körper (`wheelBodies`): Beim Schöpfen (`packs.sand.rad`, mitwachsen-chores.ts) dreht es eine Runde,
//   die Schöpfkästen wandern rundum; bei reduzierter Bewegung steht es still.
// - Futtertrog aus Palmholz (leer oder mit Datteln bzw. Feigen, `fedOf`) und Wasserbecken aus Ton (leer oder voll).
// Gold nirgends (Gold nur für Aktion); Schmuck in Vanille und Apricot, kein Rot. Rein (ohne DOM und Three.js), Teil des
// Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Oase)

import type { Fine, Part } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { OASE_FRUIT as F, type OasisFruit } from '../../../../data/games/mitwachsen-oase';
import { isPicked } from '../../mitwachsen-apfel-zeit';
import { fedOf, wheelOf } from '../../mitwachsen-chores';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Realms } from '../../mitwachsen-home';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { sketch } from '../../mitwachsen-tree-look';
import type { Box, DecoAt, Spot } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';

const STOFF: Fine = { skin: 'stoff' },
  HOLZ: Fine = { skin: 'holz' },
  LACK: Fine = { skin: 'lack' },
  BLATT: Fine = { skin: 'blatt' },
  STEIN: Fine = {};
/**
 * Wedel der Dattelpalme: Laub ohne echten Schattenwurf in 3D (`noShadow`). Man pflückt direkt unter der Krone; ihr
 * Schatten läge als dunkler Fleck auf Figur, Korb und Kaktus, während die Krone darüber durchscheint (die Schattenkarte
 * kennt das Durchscheinen nicht). So bleibt das Pflücken wie in 2D gut lesbar; der Stamm wirft weiter seinen Schatten
 */
const WEDEL: Fine = { skin: 'blatt', noShadow: true };
/** Dicke der Plättchen vorn auf einer Fläche (Glanz, Fuge) */
const PLATE = 0.005;

/** Ein Quader mit Muster und Art */
const q = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [side, top]: readonly [string, string],
  fine?: Fine,
  kind?: 'see',
): Box => [x, y, z, w, d, h, side, top, kind, fine];
const flat = (c: string) => [c, c] as const;

/* ---------- Zelt ---------- */

/** Maße des Zelts (Blöcke, Felder): Unterkante des Dachs, Stufen zum First, Dicke, Breite der Bahnen, Überstand vor dem Bett */
export const TENT = { eave: 1.4, rise: 0.2, layer: 0.2, stripe: 0.5, over: 0.25 } as const;
/** Halbe Breite der Dachstufen vom Rand zum First (Felder), um die Mitte des Unterstands */
const STEPS = [3.7, 2.8, 1.9, 1.0] as const;
/** Bahn i im Wechsel: Creme und Apricot */
const stripe = (i: number) => (i % 2 ? C.zeltCreme : C.zeltApricot);

/**
 * Die Zeltstange hinten in der Mitte (`shelterStem`, das einzige feste Feld des Zelts): eine Stange aus Palmholz bis
 * unter den First, davor ein Stapel dicker Kissen in Apricot und Creme; sie trägt das ganze Dach (`roofBoxes`)
 */
export function zeltBoxes(world: Realms, c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const top = TENT.eave + STEPS.length * TENT.rise;
  return [
    q(x + 0.42, y + 0.42, h, 0.16, 0.16, top, C.palmholz, HOLZ), // Stange bis unter den First
    q(x + 0.08, y + 0.5, h, 0.84, 0.46, 0.24, stripe(0), STOFF), // dickes Kissen unten
    q(x + 0.14, y + 0.56, h + 0.24, 0.72, 0.36, 0.2, stripe(1), STOFF), // Kissen darauf
    q(x + 0.2, y + 0.62, h + 0.44, 0.6, 0.26, 0.05, stripe(1), STOFF), // runde Oberseite
    ...roofBoxes(world, c, y),
  ];
}

/**
 * Das gestreifte Giebeldach des offenen Zelts über dem Unterstand und dem Zeltbett (von der Stange hinten bis `TENT.over`
 * vor das Fußende des Betts; die Felder des Unterstands, `roof`, bleiben die hinter dem Bett): Stufen zum First, quer in
 * Bahnen in Creme und Apricot (von vorn ein gestreifter Giebel), vorn ein Volant, an allen drei offenen Seiten die
 * hochgebundenen Bahnen als Rolle mit Band, an den Ecken vier Stangen (die vorderen links und rechts neben dem Bett), auf
 * dem First ein Knauf in Vanille
 */
function roofBoxes(world: Realms, c: Cell, y: number): Box[] {
  const h = c.h;
  const { x0, x1, y0 } = world.homes.sand.shelter;
  const bedY = world.homes.sand.bed[1];
  const mid = (x0 + x1 + 1) / 2;
  const [back, front] = [y + 0.3, bedY + 1 + TENT.over];
  const deep = front - back;
  const out: Box[] = [];
  const grid = mid - STEPS[0]; // Bahnen auf einem festen Raster: von vorn laufen sie über alle Stufen durch
  // je Stufe nur der Streifen, den die nächste nicht deckt (links und rechts), die oberste ganz: Von oben liegt keine
  // Fläche über einer anderen (Füllrate in 3D), von vorn ein gestufter Giebel, darunter hohl wie ein Zelt
  const span = (a0: number, b0: number, z: number) => {
    for (let i = 0; grid + i * TENT.stripe < b0; i++) {
      const a = Math.max(a0, grid + i * TENT.stripe);
      const b = Math.min(b0, grid + (i + 1) * TENT.stripe);
      if (b - a > 0.01) out.push(q(a, back, z, b - a, deep, TENT.layer, stripe(i), STOFF, 'see'));
    }
  };
  STEPS.forEach((half, k) => {
    const z = h + TENT.eave + k * TENT.rise;
    const inner = STEPS[k + 1];
    if (inner === undefined) return span(mid - half, mid + half, z);
    span(mid - half, mid - inner, z);
    span(mid + inner, mid + half, z);
  });
  const top = h + TENT.eave + STEPS.length * TENT.rise;
  out.push(q(mid - 0.08, front - 0.24, top, 0.16, 0.16, 0.14, flat(C.vanille), LACK, 'see')); // Knauf auf dem First
  // Volant vorn: kleine hängende Zacken im Wechsel
  for (let i = 0; grid + i * TENT.stripe < mid + STEPS[0]; i++)
    out.push(
      q(
        grid + i * TENT.stripe + 0.05,
        front - 0.02,
        h + TENT.eave - 0.16,
        0.4,
        0.02,
        0.16,
        stripe(i + 1),
        STOFF,
        'see',
      ),
    );
  // hochgebundene Bahnen: eine Rolle längs an jeder Traufe und quer hinten, je mit Band in Vanille
  for (const sx of [mid - STEPS[0] - 0.12, mid + STEPS[0] - 0.12])
    out.push(
      q(sx, back + 0.2, h + TENT.eave - 0.2, 0.24, deep - 0.4, 0.22, C.zeltCreme, STOFF, 'see'),
      q(sx - 0.01, back + deep / 2 - 0.05, h + TENT.eave - 0.22, 0.26, 0.1, 0.26, flat(C.vanille), STOFF, 'see'),
    );
  out.push(
    q(mid - STEPS[0] + 0.3, back, h + TENT.eave - 0.2, 2 * STEPS[0] - 0.6, 0.22, 0.22, C.zeltCreme, STOFF, 'see'),
    q(mid - 0.05, back - 0.01, h + TENT.eave - 0.22, 0.1, 0.24, 0.26, flat(C.vanille), STOFF, 'see'),
  );
  // vier Stangen an den Ecken: hinten im Unterstand, vorn in der Reihe des Betts links und rechts daneben
  for (const px of [x0 + 0.04, x1 + 0.8])
    for (const py of [y0 + 0.04, bedY + 0.8]) out.push(q(px, py, h, 0.16, 0.16, TENT.eave, C.palmholz, HOLZ));
  return out;
}

/* ---------- Dattelpalme ---------- */

/**
 * Dattelpalme: Stamm in Ringen, leicht schräg, oben Wedel im Kreuz und schräg mit hängenden Spitzen (`see`, wie die
 * Palme des Kerns, aber ohne Schattenwurf in 3D: `WEDEL`); solange Datteln hängen (`full`), darunter drei Büschel in Braun und Bernstein; gepflückt ein kleiner
 * grüner Fruchtstand, bis sie nachwachsen
 */
export function palmBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const [side, top] = C.wedel;
  const { out, add } = sketch(x + 0.55, y + 0.55, c.h, 1, 0.83);
  for (let i = 0; i < 6; i++)
    add(
      -0.14 + (i - 5) * 0.022,
      i * 0.45,
      -0.14,
      0.28,
      Math.min(0.45, 2.65 - i * 0.45),
      0.28,
      C.stamm[i % 2]!,
      C.stamm[2],
      HOLZ,
    );
  add(-0.25, 2.77, -0.25, 0.5, 0.13, 0.5, side, top, WEDEL, true); // Schopf
  for (const [dx, dz] of [
    [-1.2, 0],
    [1.2, 0],
    [0, -0.75], // nach vorn kürzer: Darunter sieht man die Datteln
    [0, 1],
    [-0.85, -0.75],
    [0.85, 0.75],
    [0.8, -0.7],
    [-0.8, 0.7],
  ] as const)
    add(
      Math.min(0, dx) - 0.1,
      2.65,
      Math.min(0, dz) - 0.1,
      Math.abs(dx) + 0.2,
      0.12,
      Math.abs(dz) + 0.2,
      side,
      top,
      WEDEL,
      true,
    );
  for (const [tx, tz, w, d] of [
    [-1.3, -0.1, 0.25, 0.2],
    [1.05, -0.1, 0.25, 0.2],
    [-0.1, -0.85, 0.2, 0.22],
    [-0.1, 0.88, 0.2, 0.22],
  ] as const)
    add(tx, 2.35, tz, w, 0.3, d, side, top, WEDEL, true); // Wedelspitzen hängen
  if (!full) {
    add(-0.08, 2.45, -0.3, 0.16, 0.18, 0.12, side, top, BLATT); // grüner Fruchtstand
    return out;
  }
  // drei große Büschel Datteln an langen Stielen aus dem Kronenansatz, vorn am Stamm: so tief und so weit vorn, dass man
  // sie auch schräg von oben unter den Wedeln sieht (2D wie 3D); je eine dichte Traube, unten spitz
  for (const [bx, up, back] of [
    [-0.52, 1.5, -0.56],
    [0.16, 1.56, -0.56],
    [-0.18, 1.3, -0.66],
  ] as const) {
    add(bx + 0.16, up + 0.42, back + 0.14, 0.06, 2.45 - up - 0.42, 0.06, F.stiel, F.stiel); // Stiel vom Kronenansatz
    for (let i = 0; i < 9; i++) {
      const [col, row] = [i % 3, Math.floor(i / 3)];
      if (row === 2 && col !== 1) continue; // unten spitz
      const tone = (i + row) % 2 ? F.dattelHell : F.dattel;
      add(
        bx + col * 0.12,
        up + 0.3 - row * 0.13,
        back + (col === 1 ? -0.03 : 0),
        0.13,
        0.14,
        0.15,
        tone[0],
        tone[1],
        LACK,
      );
    }
  }
  return out;
}

/* ---------- Kaktus mit Kaktusfeigen ---------- */

/**
 * Runder Kaktus ohne Stacheln: ein großes Glied auf einem schmalen Fuß, zwei kleinere links und rechts darauf, oben ein
 * kleines; zwei Blüten in Vanille; solange Feigen hängen (`full`), vier glatte Feigen in Rosa-Orange auf den Kanten
 */
export function cactusBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const h = c.h;
  const [side, top] = C.kaktus;
  const g = (bx: number, by: number, z: number, w: number, d: number, hh: number) =>
    q(x + bx, y + by, h + z, w, d, hh, [side, top], BLATT);
  const out: Box[] = [
    g(0.36, 0.4, 0, 0.28, 0.22, 0.14), // Fuß
    g(0.24, 0.34, 0.14, 0.52, 0.32, 0.62), // großes Glied
    g(0.2, 0.37, 0.24, 0.6, 0.26, 0.4), // seine runden Flanken
    g(0.02, 0.38, 0.5, 0.3, 0.24, 0.38), // Glied links
    g(0.68, 0.38, 0.6, 0.3, 0.24, 0.34), // Glied rechts
    g(0.36, 0.38, 0.76, 0.28, 0.24, 0.26), // Glied oben
    q(x + 0.08, y + 0.62, h + 0.72, 0.13, 0.03, 0.13, ['#efdcae', C.vanille], STOFF), // Blüte links
    q(x + 0.52, y + 0.66, h + 0.44, 0.13, 0.03, 0.13, ['#efdcae', C.vanille], STOFF), // Blüte vorn
  ];
  if (!full) return out;
  for (const [fx, fy, fz, s] of [
    [0.06, 0.42, 0.88, 0.17],
    [0.74, 0.42, 0.94, 0.17],
    [0.42, 0.42, 1.02, 0.16],
    [0.24, 0.6, 0.62, 0.15],
  ] as const)
    out.push(q(x + fx, y + fy, h + fz, s, s * 0.9, s * 0.9, F.feige, LACK));
  return out;
}

/* ---------- Schöpfrad-Brunnen ---------- */

/**
 * Rad des Brunnens: Mitte über dem Becken (Höhe über dem Boden), Halbmesser, Schöpfkästen und Speichen (gleich viele,
 * so wiederholt sich das Bild nach einem Kasten), Stücke des Kranzes, Stufen je Kasten, Takte für eine Runde
 */
export const WHEEL = { r: 0.46, z: 0.82, buckets: 8, ring: 20, stages: 12, turn: 40 } as const;

/**
 * Schöpfrad-Brunnen: ein Becken aus hellem Sandstein mit Wasser und Glanz, vorn und hinten ein Pfosten aus Holz mit der
 * Achse quer, seitlich ein kleiner Ausguss. Das Rad zeichnet `wheelBodies` (es dreht sich beim Schöpfen)
 */
export function wellBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  return [
    q(x + 0.06, y + 0.16, h, 0.88, 0.72, 0.28, C.brunnenStein, STEIN), // Becken
    q(x + 0.14, y + 0.24, h + 0.28, 0.72, 0.56, 0.012, C.wasser), // Wasser
    q(x + 0.22, y + 0.62, h + 0.292, 0.22, 0.04, PLATE, flat(C.wasser[1])), // Glanz
    q(x + 0.06, y + 0.87, h + 0.24, 0.88, PLATE, 0.03, flat(C.brunnenStein[1])), // heller Rand vorn
    q(x + 0.44, y + 0.06, h + 0.28, 0.12, 0.1, WHEEL.z - 0.2, C.rad, HOLZ), // Pfosten hinten
    q(x + 0.44, y + 0.84, h + 0.28, 0.12, 0.1, WHEEL.z - 0.2, C.rad, HOLZ), // Pfosten vorn
    q(x + 0.46, y + 0.1, h + WHEEL.z - 0.03, 0.08, 0.8, 0.06, C.rad, HOLZ), // Achse
    q(x + 0.86, y + 0.44, h + 0.2, 0.14, 0.12, 0.06, C.brunnenStein, STEIN), // Ausguss
  ];
}

/**
 * Teile des Rads in Stufe `stage` (0 … `WHEEL.stages` − 1; nach einer Stufe stehen Kästen und Speichen um
 * 45°/stages weiter): ein runder Kranz aus Holz, acht Speichen aus kleinen Klötzchen, außen acht Schöpfkästen mit Wasser
 * obenauf, in der Mitte die Nabe. Das Rad steht quer zur Kamera (seine Fläche nach Süden)
 */
export function wheelParts(stage: number): Part[] {
  const out: Part[] = [];
  const [side, top] = C.rad;
  const wood = (f: number, z: number, s: number, d: number): Part => [
    f - s / 2,
    -d / 2,
    z - s / 2,
    s,
    d,
    s,
    side,
    top,
    undefined,
    HOLZ,
  ];
  for (let i = 0; i < WHEEL.ring; i++) {
    const a = (2 * Math.PI * i) / WHEEL.ring;
    out.push(wood(Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, 0.14, 0.1));
  }
  const step = (2 * Math.PI) / WHEEL.buckets / WHEEL.stages;
  for (let i = 0; i < WHEEL.buckets; i++) {
    const a = (2 * Math.PI * i) / WHEEL.buckets + stage * step;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (const r of [0.14, 0.22, 0.3, 0.38]) out.push(wood(c * r, s * r, 0.06, 0.05)); // Speiche
    const [f, z] = [c * (WHEEL.r + 0.08), s * (WHEEL.r + 0.08)];
    out.push([f - 0.07, -0.09, z - 0.06, 0.14, 0.18, 0.12, C.rad[0], C.wasser[1], undefined, HOLZ]); // Schöpfkasten
  }
  out.push([-0.09, -0.12, -0.09, 0.18, 0.24, 0.18, C.rad[0], C.rad[1], undefined, HOLZ]); // Nabe
  return out;
}

/** Brunnen der Oase in der Welt (je Welt einmal gesucht): Felder mit `brunnen` in der Gegend der Wüste */
const wells = new WeakMap<World, readonly (readonly [number, number])[]>();
function wellsOf(world: World): readonly (readonly [number, number])[] {
  let out = wells.get(world);
  if (out) return out;
  out = [];
  const home = world.homes.sand;
  const [bx, by] = home.bed;
  for (let y = by - 14; y <= by + 14; y++)
    for (let x = bx - 14; x <= bx + 14; x++)
      if (world.cell(x, y).deco === 'brunnen' && world.realm(x, y) === 'sand') (out as [number, number][]).push([x, y]);
  wells.set(world, out);
  return out;
}

/** So nah (Felder) an der Figur zeichnet sich das Rad: weiter weg sieht man es nicht */
const NEAR = 16;

/**
 * Das Rad jedes Brunnens nah der Figur als Körper (gleich in 2D und 3D): Es steht still, bis die Figur schöpft
 * (`packs.sand.rad`, `wheelOf` in mitwachsen-chores.ts); dann dreht es in `WHEEL.turn` Takten (4 s) gemächlich eine Runde, die Schöpfkästen wandern
 * rundum (je Stufe ein Modell, `WHEEL.stages`, wiederholt sich je Kasten). Bei reduzierter Bewegung steht es still
 */
export function wheelBodies(
  state: { tick: number; packs: Readonly<Record<string, unknown>>; player: { x: number; y: number } },
  world: World,
  at: RideAt,
): RideBody[] {
  if (!world.worlds.includes('sand')) return [];
  const last = wheelOf(state.packs);
  return wellsOf(world)
    .filter(([x, y]) => Math.hypot(x - state.player.x, y - state.player.y) <= NEAR)
    .map(([x, y]): RideBody => {
      const since = last?.at === `${x},${y}` ? state.tick - last.tick + at.frac : Infinity;
      const turning = !at.reduced && since >= 0 && since < WHEEL.turn;
      const s = turning ? Math.floor((since / WHEEL.turn) * WHEEL.buckets * WHEEL.stages) % WHEEL.stages : 0;
      return {
        id: `sand:rad:${x},${y}`,
        key: `sand:rad:${s}`,
        x,
        y,
        z: world.cell(x, y).h + WHEEL.z,
        dir: 'e',
        parts: wheelParts(s),
        foot: 0,
      };
    });
}

/* ---------- Futtertrog und Wasserbecken ---------- */

/** Früchte im Futtertrog: drei Büschel Datteln oder drei Feigen */
const fruitIn = (x: number, y: number, z: number, fruit: OasisFruit): Box[] =>
  fruit === 'feigen'
    ? [0.16, 0.4, 0.64].map((fx, i) => q(x + fx, y + 0.34 + (i % 2) * 0.04, z, 0.18, 0.16, 0.15, F.feige, LACK))
    : [0.14, 0.38, 0.62].flatMap((fx, i) => [
        q(x + fx, y + 0.32, z, 0.1, 0.12, 0.1, F.dattel, LACK),
        q(x + fx + 0.1, y + 0.36, z, 0.1, 0.12, 0.1, i % 2 ? F.dattel : F.dattelHell, LACK),
        q(x + fx + 0.05, y + 0.34, z + 0.09, 0.1, 0.12, 0.09, F.dattelHell, LACK),
      ]);

/** Futtertrog aus Palmholz auf zwei Füßen: leer sein dunkler Boden, gefüllt (`full`) Datteln oder Feigen darin */
export function troughBoxes(c: Cell, x: number, y: number, full: boolean, fruit: OasisFruit): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.14, y + 0.3, h, 0.12, 0.4, 0.1, C.palmholz, HOLZ),
    q(x + 0.74, y + 0.3, h, 0.12, 0.4, 0.1, C.palmholz, HOLZ),
    q(x + 0.08, y + 0.22, h + 0.1, 0.84, 0.56, 0.26, C.palmholz, HOLZ),
    q(x + 0.08, y + 0.78, h + 0.24, 0.84, PLATE, 0.02, flat(C.rad[0])), // Fuge vorn
  ];
  if (!full) return [...out, q(x + 0.16, y + 0.3, h + 0.36, 0.68, 0.4, 0.01, flat(C.rad[0]))];
  return [...out, ...fruitIn(x, y, h + 0.36, fruit)];
}

/** Rundes Wasserbecken aus Ton auf kurzem Fuß: leer sein dunkler Boden, gefüllt (`full`) Wasser mit Glanz */
export function basinBoxes(c: Cell, x: number, y: number, full: boolean): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.3, y + 0.36, h, 0.4, 0.3, 0.08, C.ton, STEIN), // Fuß
    q(x + 0.12, y + 0.22, h + 0.08, 0.76, 0.56, 0.22, C.ton, STEIN),
    q(x + 0.12, y + 0.78, h + 0.24, 0.76, PLATE, 0.04, flat(C.ton[1])), // heller Rand vorn
  ];
  if (!full) return [...out, q(x + 0.18, y + 0.28, h + 0.3, 0.64, 0.44, 0.01, flat(C.rad[0]))];
  return [
    ...out,
    q(x + 0.18, y + 0.28, h + 0.3, 0.64, 0.44, 0.015, C.wasser),
    q(x + 0.28, y + 0.36, h + 0.315, 0.2, 0.04, PLATE, flat(C.wasser[1])), // Glanz auf dem Wasser
  ];
}

/* ---------- alles zusammen ---------- */

/** Die Deko-Arten der Oase */
export const OASE_DECOS: readonly Deco[] = [
  'zelt',
  'dattelpalme',
  'kaktusfeige',
  'brunnen',
  'oasentrog',
  'oasenbecken',
];

/**
 * Ein Ding der Oase als Quader (null: keins von hier): Palmen und Kakteen voll, solange sie nicht in der Schlange der
 * Gepflückten stehen (`packs.sand.fruechte`); Trog und Becken voll, solange `picked` sie führt (gefüllt, bis die Tiere sie
 * leeren)
 */
export function oaseBoxes(
  world: Realms,
  c: Cell,
  x: number,
  y: number,
  at: Pick<DecoAt, 'picked' | 'packs'>,
): readonly Box[] | null {
  const marked = `${x},${y}` in at.picked;
  switch (c.deco) {
    case 'zelt':
      return zeltBoxes(world, c, x, y);
    case 'dattelpalme':
      return palmBoxes(c, x, y, !isPicked(at.packs, x, y));
    case 'kaktusfeige':
      return cactusBoxes(c, x, y, !isPicked(at.packs, x, y));
    case 'brunnen':
      return wellBoxes(c, x, y);
    case 'oasentrog':
      return troughBoxes(c, x, y, marked, fedOf(at.packs));
    case 'oasenbecken':
      return basinBoxes(c, x, y, marked);
    default:
      return null;
  }
}

/** Dinge der Oase mit weichem Fleck darunter in 2D (das Zelt steht selbst am Boden) */
const FOOTED: ReadonlySet<Deco | null> = new Set<Deco | null>([
  'dattelpalme',
  'kaktusfeige',
  'brunnen',
  'oasentrog',
  'oasenbecken',
]);
/** Weicher Fleck unter einem Ding der Oase in 2D, sonst null */
export const oaseFoot = (c: Cell, x: number, y: number): Spot | null =>
  FOOTED.has(c.deco) ? [x + 0.5, y + 0.5, c.h, c.deco === 'dattelpalme' ? 0.3 : 0.42, 0.32] : null;
