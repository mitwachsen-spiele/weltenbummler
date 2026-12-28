// Der Biberbau von innen – Dinge in Vorrat, Werkstatt und Teichfenster-Gang (#255 X6c, Schritt c „Zonen 2 und 3“): die
// offenen Rampen aus Ästen, die drei Moosregale in der Wand der Vorratskammer (darauf schlafen Moospuschel), das Moos
// zum Mitnehmen, das Rindenlager, die Nagebank des großen Bibers mit Spänen, die Stöckchen davor, die Fenster in den
// Teich (kühles Blau, Seerosenstiele, im Seerosen-Erker das größte mit dem Rindenschiffchen von unten) und das Loch,
// durch das es zieht. Für das Aussehen des Biberbaus (`biberbauThings` in mitwachsen-biberbau-look.ts), in 2D und 3D
// dieselben Teile. Moos, Stöckchen und Loch sind bis zur Geschichte (Schritt d) nur zum Anschauen; nichts davon ist
// golden (Gold nur für Aktionen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Zonen 2 und 3 (#255 X6c)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { STEP, cellHash, faceBox, floorsBeside, type LookGrid } from '../../mitwachsen-inside-look';
import type { World } from '../../mitwachsen-world';
import { FENSTER, LOCH, MOOS as MOOS_CH, NAGEBANK, REGAL, STOECKCHEN } from './mitwachsen-biberbau';
import { C, MOOS, RINDE, WOOD, cellsOn, groupsOf, wallFace, wallsBeside } from './mitwachsen-biberbau-teile';

/**
 * Die offenen Rampen (seit Schritt c `U` und `V`): auf jedem Feld zwei Äste quer über den Stufen der neutralen Rampe und,
 * wo neben dem Feld Wand ist, ein Pfosten aus einem Stock mit einem Moosbüschel obenauf (wie ein Geländer)
 */
export function openRamps(world: World, grid: LookGrid): Part[] {
  const way = world.insides?.get('biberbau');
  if (!way) return [];
  const out: Part[] = [];
  for (const k of way.stairs.keys()) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    const h = grid.cell(x, y).h;
    for (const q of [0.3, 0.65])
      out.push([x + 0.08, y + q - 0.02, h + 0.04, 0.84, 0.1, 0.05, C.stick, C.stickTop, undefined, WOOD]);
    for (const d of ['n', 'e', 's', 'w'] as const) {
      if (!grid.cell(x + STEP[d][0], y + STEP[d][1]).wall) continue;
      const [px, py] = d === 'n' ? [0.44, 0.05] : d === 's' ? [0.44, 0.83] : d === 'w' ? [0.05, 0.44] : [0.83, 0.44];
      out.push([x + px, y + py, h, 0.12, 0.12, 0.7, C.stickDark, C.stickTop, undefined, WOOD]);
      out.push([x + px - 0.03, y + py - 0.03, h + 0.7, 0.18, 0.18, 0.08, C.moss, C.mossTop, undefined, MOOS]);
    }
  }
  return out;
}

/**
 * Ein Moosregal in der Wand (`R`): ein Brett aus Holz ragt aus der Wand ins Feld davor (`tief`), auf Höhe `z` über dem
 * Boden; darauf ein Polster aus Moos, auf dem ein Moospuschel schläft (mitwachsen-biberbau-wesen-look.ts setzt es
 * darauf)
 */
export const REGAL_BRETT = { z: 0.5, tief: 0.36, dick: 0.07, moos: 0.05 } as const;

/** Die Moosregale der Vorratskammer: Brett, zwei Stützen darunter, Moospolster obenauf, ein Büschel hängt herab */
export function regale(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const { z, tief, dick, moos } = REGAL_BRETT;
  for (const [wx, wy] of cellsOn(world, REGAL))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [bx, by, bw, bd] = faceBox(f.x, f.y, f.to, tief, 0.86);
      out.push([bx, by, h + z, bw, bd, dick, C.shelf, C.shelfTop, undefined, WOOD]); // das Brett
      for (const k of [0.2, 0.8]) {
        const [sx, sy, sw, sd] = faceBox(f.x, f.y, f.to, 0.08, 0.08);
        const along = (k - 0.5) * 0.7;
        const [ax, ay] = STEP[f.to][0] ? [0, along] : [along, 0];
        out.push([sx + ax, sy + ay, h + z - 0.24, sw, sd, 0.24, C.stickDark, C.stick, undefined, WOOD]); // Stütze
      }
      const [mx, my, mw, md] = faceBox(f.x, f.y, f.to, tief - 0.04, 0.78);
      out.push([mx, my, h + z + dick, mw, md, moos, C.moss, C.mossTop, undefined, MOOS]); // das Polster
      const [hx, hy, hw, hd] = faceBox(f.x, f.y, f.to, tief, 0.12);
      out.push([hx, hy, h + z - 0.12, hw, hd, 0.12, C.moss, C.mossTop, undefined, MOOS]); // ein Büschel hängt herab
    }
  return out;
}

/**
 * Das Moos zum Mitnehmen (`m`, 2 × 2 unter dem Regal in der Nordwand): weiche, flache Hügel aus Moos in zwei Grüntönen,
 * je Feld zwei bis drei, so flach, dass man darüber geht. Bis zur Geschichte (Schritt d) nur zum Anschauen
 */
export function moosHaufen(world: World): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, MOOS_CH)) {
    const h = world.cell(x, y).h;
    const k = cellHash(x, y, 81);
    out.push([x + 0.08, y + 0.1, h, 0.5, 0.46, 0.12, C.moss, C.mossTop, undefined, MOOS]);
    out.push([x + 0.44, y + 0.42, h, 0.46, 0.48, 0.1 + k * 0.04, C.moss, C.mossTop, undefined, MOOS]);
    if (k > 0.4) out.push([x + 0.14, y + 0.58, h, 0.3, 0.3, 0.08, C.mossTop, C.mossTop, undefined, MOOS]);
  }
  return out;
}

/**
 * Die Stöckchen vor der Nagebank (`s`, 2 × 2): je Feld ein langes, abgenagtes Stöckchen, mal längs, mal quer (fest je
 * Feld), hell am genagten Ende, auf manchen ein kurzes obenauf; flach auf dem Boden (man geht darüber). Bis zur
 * Geschichte nur zum Anschauen
 */
export function stoeckchen(world: World): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, STOECKCHEN)) {
    const h = world.cell(x, y).h;
    const k = cellHash(x, y, 83);
    const along = k < 0.5;
    const o = 0.25 + (k % 0.5) * 0.8; // wo es quer liegt
    if (along) {
      out.push([x + 0.1, y + o, h, 0.72, 0.1, 0.08, C.stick, C.stickTop, undefined, WOOD]);
      out.push([x + 0.82, y + o, h, 0.08, 0.1, 0.08, C.chips, C.chips]); // das genagte Ende
    } else {
      out.push([x + o, y + 0.1, h, 0.1, 0.72, 0.08, C.stickDark, C.stickTop, undefined, WOOD]);
      out.push([x + o, y + 0.82, h, 0.1, 0.08, 0.08, C.chips, C.chips]);
    }
    if (k > 0.3 && k < 0.8)
      out.push([x + 0.3, y + 0.35, h + 0.08, 0.36, 0.08, 0.07, C.stickLight, C.stickTop, undefined, WOOD]);
  }
  return out;
}

/** Höhe der Nagebank (Oberkante über dem Boden der Werkstatt) */
export const NAGEBANK_Z = 0.46;

/**
 * Die Nagebank (`n`, fest auf der Höhe der Werkstatt, an die Wand gelehnt): ein breiter Klotz aus Holz, obenauf ein
 * halb genagter Stock (in der Mitte schmal wie eine Sanduhr) und helle Späne; Späne auch auf dem Boden rings um die Bank
 */
export function nagebank(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const cells = cellsOn(world, NAGEBANK);
  const z = NAGEBANK_Z;
  for (const [x, y] of cells) {
    const h = world.cell(x, y).h;
    out.push([x + 0.02, y + 0.02, h, 0.96, 0.96, z, C.stick, C.stickTop, undefined, WOOD]);
    const k = cellHash(x, y, 85);
    out.push([x + 0.2 + k * 0.3, y + 0.3, h + z, 0.12, 0.08, 0.02, C.chips, C.chips]);
    out.push([x + 0.5, y + 0.6 - k * 0.2, h + z, 0.1, 0.1, 0.02, C.chipsDark, C.chipsDark]);
  }
  // der halb genagte Stock auf dem Feld der Bank, das am weitesten in den Raum ragt (fester Platz)
  const front = [...cells].sort((a, b) => b[0] - a[0] || a[1] - b[1])[0];
  if (front) {
    const [x, y] = front;
    const h = world.cell(x, y).h + z;
    out.push([x + 0.12, y + 0.4, h, 0.28, 0.2, 0.18, C.stick, C.stickTop, undefined, WOOD]);
    out.push([x + 0.4, y + 0.45, h + 0.04, 0.16, 0.1, 0.1, C.chips, C.chipsDark]); // die genagte Mitte
    out.push([x + 0.56, y + 0.4, h, 0.28, 0.2, 0.18, C.stick, C.stickTop, undefined, WOOD]);
  }
  // Späne auf dem Boden neben der Bank (je Feld fest)
  const bank = new Set(cells.map(([x, y]) => `${x},${y}`));
  for (const [x, y] of cells)
    for (const d of ['n', 'e', 's', 'w'] as const) {
      const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
      if (bank.has(`${nx},${ny}`) || grid.cell(nx, ny).wall || cellHash(nx, ny, 87) < 0.35) continue;
      const nh = world.cell(nx, ny).h;
      out.push([nx + 0.2, ny + 0.3, nh, 0.14, 0.08, 0.015, C.chips, C.chips]);
      out.push([nx + 0.55, ny + 0.6, nh, 0.1, 0.12, 0.015, C.chipsDark, C.chipsDark]);
    }
  return out;
}

/** Der Fund am Ende des Rindenlagers `C`: Platten aus Rinde an der Rückwand, schräg gelehnt und gestapelt */
export function rindenlager(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'C'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1)) {
      const h = grid.cell(x, y).h;
      for (let i = 0; i < 4; i++) {
        const [bx, by, bw, bd] = faceBox(x, y, w, 0.16 + i * 0.08, 0.86 - i * 0.12);
        out.push([bx, by, h, bw, bd, 1.1 - i * 0.22, i % 2 ? C.barkTop : C.bark, C.barkTop, undefined, RINDE]);
      }
      // ein Stapel flacher Rinde davor auf dem Boden
      const [sx, sy, sw, sd] = faceBox(x, y, w, 0.62, 0.6);
      for (let i = 0; i < 3; i++)
        out.push([sx, sy, h + i * 0.07, sw, sd, 0.06, i % 2 ? C.bark : C.barkTop, C.barkTop, undefined, RINDE]);
    }
  return out;
}

/** Wo im Fenster das Wasser liegt (über dem Boden): Unter- und Oberkante, wie die Fenster der Eisgrotte */
export const FENSTER_GLAS = { z0: 0.4, z1: 1.6 } as const;

/** Die Felder vor einem Fenster (`O`-Stück in der Wand) und die Richtung von dort in die Wand */
export function fensterFronts(
  grid: LookGrid,
  group: readonly (readonly [number, number])[],
): { cells: [number, number][]; to: Dir } | undefined {
  const fronts = group.flatMap(([wx, wy]) => floorsBeside(grid, wx, wy));
  const to = fronts[0]?.to;
  if (!to) return undefined;
  return { cells: fronts.filter((f) => f.to === to).map((f): [number, number] => [f.x, f.y]), to };
}

/**
 * Die Fenster in den Teich (`O`, jedes Stück ein Fenster): auf die Seite zum Gang gemalt ein Rahmen aus Stöcken, darin
 * das kühle Blau des Wassers (oben heller, wo das Licht hereinfällt), Seerosenstiele von oben herab, oben die Blätter der
 * Seerosen von unten; im größten Fenster (dem Seerosen-Erker) dazu das Rindenschiffchen von unten. Die Fische sind
 * Wesen (mitwachsen-biberbau-wesen-look.ts) und schwimmen davor, als wären sie dahinter
 */
export function fenster(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const groups = groupsOf(cellsOn(world, FENSTER));
  const biggest = Math.max(0, ...groups.map((g) => g.length));
  for (const g of groups) {
    const front = fensterFronts(grid, g);
    if (!front) continue;
    const { cells, to } = front;
    const h = grid.cell(cells[0]![0], cells[0]![1]).h;
    const face = wallFace(cells, to);
    const flat = !STEP[to][0];
    const a = Math.min(...cells.map(([x, y]) => (flat ? x : y)));
    const b = Math.max(...cells.map(([x, y]) => (flat ? x : y))) + 1;
    const { z0, z1 } = FENSTER_GLAS;
    // das Wasser: unten tief, oben heller
    out.push(face(a + 0.12, b - 0.12, h + z0, z1 - z0 - 0.3, 0.06, C.waterDeep, C.water));
    out.push(face(a + 0.12, b - 0.12, h + z1 - 0.3, 0.3, 0.06, C.water, C.waterLight));
    // Seerosenstiele, von oben herab, je Feld zwei, verschieden lang
    for (let u = a; u < b; u++)
      for (const k of [0.3, 0.72]) {
        const long = 0.35 + cellHash(u, Math.round(k * 10), 89) * 0.6;
        out.push(face(u + k - 0.02, u + k + 0.02, h + z1 - long, long, 0.07, C.stem, C.stem));
      }
    // die Seerosenblätter von unten: dunkle Flecken oben im Wasser
    for (let u = a; u < b; u++) out.push(face(u + 0.15, u + 0.6, h + z1 - 0.12, 0.08, 0.075, C.pad, C.padTop));
    if (g.length === biggest && groups.length > 1) {
      // das Rindenschiffchen von unten: ein dunkler Rumpf oben in der Mitte, darunter sein Kiel
      const m = (a + b) / 2;
      out.push(face(m - 0.5, m + 0.5, h + z1 - 0.18, 0.1, 0.08, C.boat, C.boat));
      out.push(face(m - 0.3, m + 0.3, h + z1 - 0.26, 0.08, 0.08, C.boat, C.boat));
    }
    // der Rahmen aus Stöcken: oben, unten und an beiden Seiten, ein Stück vor dem Wasser
    out.push(face(a + 0.04, b - 0.04, h + z0 - 0.1, 0.12, 0.12, C.stickDark, C.stickTop, WOOD));
    out.push(face(a + 0.04, b - 0.04, h + z1, 0.12, 0.12, C.stick, C.stickTop, WOOD));
    for (const u of [a + 0.04, b - 0.16])
      out.push(face(u, u + 0.12, h + z0 - 0.1, z1 - z0 + 0.22, 0.12, C.stick, C.stickTop, WOOD));
    // zwischen zwei Feldern ein dünner Steg aus Holz
    for (let u = a + 1; u < b; u++)
      out.push(face(u - 0.03, u + 0.03, h + z0, z1 - z0, 0.1, C.stickDark, C.stick, WOOD));
    // ein heller Glanz schräg über dem Glas
    out.push(face(a + 0.3, a + 0.38, h + z0 + 0.5, 0.5, 0.075, C.glass, C.glass));
  }
  return out;
}

/**
 * Das Loch, durch das es zieht (`L`, bis zur Geschichte offen): rund und dunkel in der Wand, ein Kranz aus Erde und
 * Wurzeln darum; davor auf dem Boden ein paar Blätter, die der Zug hereingeweht hat (so sieht man es auch von oben)
 */
export function loch(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [wx, wy] of cellsOn(world, LOCH))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const face = wallFace([[f.x, f.y]], f.to);
      const flat = !STEP[f.to][0];
      const mid = (flat ? f.x : f.y) + 0.5;
      const R = 0.38;
      for (let i = 0; i < 5; i++) {
        const dz = -R + ((2 * R) / 5) * (i + 0.5);
        const half = Math.sqrt(R * R - dz * dz);
        out.push(face(mid - half - 0.08, mid + half + 0.08, h + 0.75 + dz - R / 5, (2 * R) / 5, 0.05, C.root, C.root));
        out.push(face(mid - half, mid + half, h + 0.75 + dz - R / 5, (2 * R) / 5, 0.07, C.hole, C.hole));
      }
      const [lx, ly] = [f.x + 0.5 - STEP[f.to][0] * 0.1, f.y + 0.5 - STEP[f.to][1] * 0.1];
      out.push([lx - 0.3, ly - 0.1, h, 0.18, 0.12, 0.012, C.leaf1, C.leafTop]);
      out.push([lx + 0.08, ly + 0.12, h, 0.14, 0.16, 0.012, C.leaf2, C.leaf2]);
      out.push([lx - 0.05, ly - 0.3, h, 0.12, 0.1, 0.012, C.leaf3, C.leaf3]);
    }
  return out;
}

/** Alle Dinge der Zonen 2 und 3 (nur, was gebaut ist: ohne die Zonen keine) */
export const zoneTwoThreeThings = (world: World, grid: LookGrid): Part[] => [
  ...openRamps(world, grid),
  ...regale(world, grid),
  ...moosHaufen(world),
  ...stoeckchen(world),
  ...nagebank(world, grid),
  ...rindenlager(world, grid),
  ...fenster(world, grid),
  ...loch(world, grid),
];
