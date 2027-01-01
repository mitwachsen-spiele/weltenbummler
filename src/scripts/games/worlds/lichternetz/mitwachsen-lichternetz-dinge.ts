// Das Lichternetz von innen – die Dinge in Knollenkeller und Lamellensaal (#255 X7c; Hub-Seite „Pilzwelt öffnen“, Teil H:
// „Zone 2 Knollenkeller: runde Kammern, in denen die Knollos dösen (4), der zweite Knoten zwischen ihnen (5). Wandfarbe
// Rosa-Grau. Zone 3 Lamellensaal: hohe, dünne Wände wie die Lamellen unter einem Pilzhut, durch die Licht in Streifen
// fällt (6), der dritte Knoten (7). Wandfarbe Creme. Keine Decke, der Hut ist nur am Rand angedeutet“; Nebenräume
// „Knollenlager (C), Lichtfenster (D), durch das man den Tauteich von unten sieht“). Teile für die neutrale Szene drinnen
// (2D und 3D gleich), rein, ohne DOM und Three.js:
// - die offenen Löcher zwischen den Zonen (`U`, `V`): eine dunkle, runde Öffnung im Boden mit einem Kranz aus matten
//   Fäden am Rand; wer darauf tritt, kommt mit kurzem Abblenden in die nächste Zone
// - die Mulden der Knollos: eine kleine, dunkle Höhlung in der Wand mit einem Polster aus Moos, darauf döst ein Knollo
//   (das Wesen, mitwachsen-lichternetz-knollo-look.ts)
// - das Knollenlager: ein Haufen runder Knollen an der Rückwand
// - das Lichtfenster: ein rundes Fenster in der Wand mit einem Rahmen aus Wurzeln, dahinter Wasser von unten (unten
//   tiefer, oben heller), ein Seerosenblatt als Schatten und helle Lichtpunkte
// - im Lamellensaal Streifen aus Licht am Boden in den Gängen zwischen den Lamellen, die nach Süden in den Saal auslaufen,
//   und oben auf den Wänden am Rand des Saals die Kante des Huts in warmem Braun (der Hut ist nur am Rand angedeutet)
// Kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Zonen 2 und 3 (#255 X7c)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { BACK, STEP, across, type LookGrid } from '../../mitwachsen-inside-look';
import { cellGroups, roundOnFloor, roundOnWall, wallFace, wallsBeside } from '../../mitwachsen-inside-stuecke';
import { stairsBuilt, zoneOf } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { LAMELLE, LICHTERNETZ_PLACE, LICHTERNETZ_STAIRS, MULDE } from './mitwachsen-lichternetz';
import { LICHTERNETZ_BUILT } from './mitwachsen-lichternetz-bau';
import { C, MOOS, RINDE, SHINE, cellsOn } from './mitwachsen-lichternetz-teile';

/** Die Felder eines Lochs je Zone (jedes Loch liegt in beiden Zonen, die es verbindet, je 2 Felder) */
function holeGroups(world: World, chs: readonly string[]): (readonly [number, number])[][] {
  return chs.flatMap((ch) => cellGroups(cellsOn(world, ch)));
}

/**
 * Ein offenes Loch zwischen zwei gebauten Zonen (seit Schritt c `U` und `V`): eine dunkle, runde Öffnung im Boden über
 * beiden Feldern, am Rand ein Kranz aus matten Fäden (acht kurze Stücke), zwei Fäden hängen hinein. Auf der Treppe
 * (die neutrale Platte liegt darunter); wer darauf tritt, kommt mit kurzem Abblenden hinüber
 */
export function openHoleParts(cells: readonly (readonly [number, number])[], h: number): Part[] {
  const { x0, x1, y0, y1 } = across(cells, 'n');
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const [rx, ry] = [(x1 - x0) / 2 - 0.15, (y1 - y0) / 2 - 0.15];
  const z = h + 0.035;
  const out = roundOnFloor(cx, cy, rx, ry, z, 0.02, 6, C.hole, C.hole);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const [px, py] = [cx + Math.cos(a) * (rx + 0.05), cy + Math.sin(a) * (ry + 0.05)];
    out.push([px - 0.09, py - 0.09, z, 0.18, 0.18, 0.05, C.thread, C.threadTop]);
  }
  out.push([cx - 0.3, cy - 0.02, z + 0.02, 0.04, 0.04, 0.03, C.threadTop, C.threadTop]);
  out.push([cx + 0.25, cy + 0.1, z + 0.02, 0.04, 0.04, 0.03, C.threadTop, C.threadTop]);
  return out;
}

/** Die offenen Löcher der gebauten Zonen */
function openHoles(world: World, grid: LookGrid): Part[] {
  const chs = stairsBuilt(LICHTERNETZ_STAIRS, LICHTERNETZ_BUILT).map((s) => s.ch);
  return holeGroups(world, chs).flatMap((g) => openHoleParts(g, grid.cell(g[0]![0], g[0]![1]).h));
}

/** Höhe des Moospolsters in einer Mulde (ein Knollo liegt darauf) */
export const MULDE_POLSTER = 0.08;

/** Die Richtung von einer Mulde zum Boden davor (die Mulde ist nur von einer Seite offen) */
export function muldeOpen(grid: LookGrid, x: number, y: number): Dir | undefined {
  return (['s', 'n', 'e', 'w'] as const).find((d) => {
    const [dx, dy] = STEP[d];
    return !grid.cell(x + dx, y + dy).wall;
  });
}

/**
 * Die Mulden der Knollos: hinten an der Wand eine dunkle, runde Höhlung (die Mulde reicht tiefer in die Erde), am Boden
 * ein flaches Polster aus Moos; dort döst ein Knollo
 */
function mulden(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, MULDE)) {
    const open = muldeOpen(grid, x, y);
    if (!open) continue;
    const back = BACK[open];
    const h = grid.cell(x, y).h;
    const face = wallFace([[x, y]], back);
    const flat = !STEP[back][0];
    const mid = flat ? x + 0.5 : y + 0.5;
    out.push(...roundOnWall(face, mid, h + 0.55, 0.45, 5, 0.06, C.nook, C.nook));
    out.push(...roundOnFloor(x + 0.5, y + 0.5, 0.42, 0.42, h, MULDE_POLSTER, 5, C.moss, C.mossTop, MOOS));
  }
  return out;
}

/**
 * Eine Knolle im Lager: rund aus drei Lagen (unten und oben schmal, in der Mitte breit), mit einem dunklen Auge der
 * Knolle; `s` die Größe (Felder)
 */
export function knolleParts(x: number, y: number, z: number, s: number): Part[] {
  const l = s * 0.7;
  return [
    [x - l / 2, y - l / 2, z, l, l, s * 0.2, C.knolleDark, C.knolle],
    [x - s / 2, y - s / 2, z + s * 0.2, s, s, s * 0.45, C.knolle, C.knolleTop, undefined, RINDE],
    [x - l / 2, y - l / 2, z + s * 0.65, l, l, s * 0.2, C.knolle, C.knolleTop],
    [x + s * 0.1, y - s * 0.05, z + s * 0.85, s * 0.1, s * 0.1, s * 0.04, C.knolleDark, C.knolleDark],
  ];
}

/** Das Knollenlager `C`: fünf Knollen an der Rückwand, drei unten, zwei oben darauf */
function knollenlager(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'C'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1)) {
      const h = grid.cell(x, y).h;
      const [dx, dy] = STEP[w];
      const [ax, ay] = [-dy, dx]; // entlang der Wand
      const [mx, my] = [x + 0.5 + dx * 0.22, y + 0.5 + dy * 0.22];
      for (const [k, up, s] of [
        [-0.3, 0, 0.36],
        [0.02, 0, 0.4],
        [0.32, 0, 0.32],
        [-0.15, 0.3, 0.3],
        [0.17, 0.3, 0.28],
      ] as const)
        out.push(...knolleParts(mx + ax * k + dx * (up ? 0.08 : 0), my + ay * k + dy * (up ? 0.08 : 0), h + up, s));
    }
  return out;
}

/** Wie groß das Lichtfenster ist: Mitte über dem Boden und Halbmesser (Felder) */
export const LICHTFENSTER = { z: 1.0, r: 0.72 } as const;

/**
 * An welcher Wand neben einem Feld ein Ding hängt, das man auch von oben (2D) sehen soll: lieber die Wand im Norden (ihre
 * Seite zum Gang zeigt die Ansicht von oben, wie bei den Mulden), sonst die erste Wand (`wallsBeside`)
 */
export function seenWall(grid: LookGrid, x: number, y: number): Dir | undefined {
  const all = wallsBeside(grid, x, y);
  return all.includes('n') ? 'n' : all[0];
}

/**
 * Das Lichtfenster `D`: in der Wand hinter dem Feld ein runder Rahmen aus Wurzeln, darin Wasser von unten gesehen
 * (unten tiefer, oben heller, leuchtet weich), oben der Schatten eines Seerosenblatts, zwei helle Lichtpunkte. So sieht
 * Jonas den Tauteich des Pilzwalds von unten. Es hängt in der Nordwand eines Erkers (`seenWall`): in 2D deckt eine Wand
 * bis zu zwei Reihen nördlich von ihr, an der Westwand des Gangs dicht über der Südwand sah man es von oben nicht
 */
function lichtfenster(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'D'))
    for (const w of [seenWall(grid, x, y)].filter((d) => d !== undefined)) {
      const h = grid.cell(x, y).h;
      const face = wallFace([[x, y]], w);
      const mid = STEP[w][0] ? y + 0.5 : x + 0.5;
      const { z, r } = LICHTFENSTER;
      out.push(...roundOnWall(face, mid, h + z, r + 0.14, 7, 0.08, C.root, C.root, RINDE));
      out.push(...roundOnWall(face, mid, h + z - r * 0.35, r * 0.62, 4, 0.1, C.waterDeep, C.water, SHINE));
      out.push(...roundOnWall(face, mid, h + z + r * 0.25, r * 0.7, 5, 0.1, C.water, C.waterLight, SHINE));
      out.push(face(mid - 0.34, mid + 0.1, h + z + r * 0.55, 0.12, 0.12, C.pad, C.padTop));
      out.push(face(mid + 0.18, mid + 0.26, h + z + 0.05, 0.08, 0.12, C.waterLight, C.waterLight, SHINE));
      out.push(face(mid - 0.2, mid - 0.13, h + z - 0.2, 0.07, 0.12, C.waterLight, C.waterLight, SHINE));
    }
  return out;
}

/** Die Lamellen des Saals als Stücke (je eine dünne Wand), von West nach Ost */
export function lamellenOf(world: World): (readonly [number, number])[][] {
  return cellGroups(cellsOn(world, LAMELLE)).sort((a, b) => a[0]![0] - b[0]![0]);
}

/** Wie weit die Streifen aus Licht südlich der Lamellen in den Saal auslaufen (Felder) */
export const STREIFEN_AUSLAUF = 3;

/**
 * Streifen aus Licht am Boden des Lamellensaals (Hub-Seite: „durch die Licht in Streifen fällt“): in der Mitte jedes
 * Gangs zwischen zwei Lamellen ein schmaler, heller Streifen über die ganze Länge der kürzeren Lamelle, nach Süden in den
 * Saal weiter, immer schmaler. Nur auf Boden des Saals; leuchtet weich (kein Gold)
 */
export function lichtstreifen(world: World, grid: LookGrid): Part[] {
  const lam = lamellenOf(world);
  const out: Part[] = [];
  for (let i = 0; i + 1 < lam.length; i++) {
    const [a, b] = [lam[i]!, lam[i + 1]!];
    const cx = (a[0]![0] + 1 + b[0]![0]) / 2; // Mitte des Gangs zwischen ihnen (Kanten der Felder)
    const ys = [...a, ...b].map(([, y]) => y);
    const [top, foot] = [Math.max(Math.min(...a.map(([, y]) => y)), Math.min(...b.map(([, y]) => y))), Math.max(...ys)];
    for (let y = top; y <= foot + STREIFEN_AUSLAUF; y++) {
      const fx = Math.floor(cx - 0.01);
      if (grid.cell(fx, y).wall || grid.cell(Math.ceil(cx), y).wall) continue;
      const w = y <= foot ? 0.34 : 0.34 * (1 - (y - foot) / (STREIFEN_AUSLAUF + 1));
      out.push([cx - w / 2, y, grid.cell(fx, y).h, w, 1, 0.012, C.stripe, C.stripe, undefined, SHINE]);
    }
  }
  return out;
}

/** So weit ragt die Kante des Huts über den Rand des Saals (Felder) und so dick ist sie */
export const HUTRAND = { over: 0.34, dz: 0.16 } as const;

/**
 * Die Kante des Huts (Hub-Seite: „Keine Decke, der Hut ist nur am Rand angedeutet“): oben auf jeder Wand am Rand des
 * Lamellensaals, von der Reihe der Lamellen an nach Norden, eine Kante aus Pilzhut in warmem Braun, die ein Stück über
 * den Boden ragt; nicht auf den Lamellen
 */
export function hutrand(world: World, grid: LookGrid): Part[] {
  const lam = cellsOn(world, LAMELLE);
  if (!lam.length) return [];
  const lamSet = new Set(lam.map(([x, y]) => `${x},${y}`));
  const south = Math.max(...lam.map(([, y]) => y));
  const out: Part[] = [];
  const seen = new Set<string>();
  for (const [x, y] of grid.floors) {
    if (y > south || zoneOf(world, 'lichternetz', LICHTERNETZ_PLACE, [x, y]) !== 'lamellensaal') continue;
    for (const d of ['n', 'e', 'w'] as const) {
      const [wx, wy] = [x + STEP[d][0], y + STEP[d][1]];
      const k = `${wx},${wy},${d}`;
      if (!grid.cell(wx, wy).wall || lamSet.has(`${wx},${wy}`) || seen.has(k)) continue;
      seen.add(k);
      const top = grid.cell(wx, wy).h;
      const { over, dz } = HUTRAND;
      // die Kante liegt auf der Wand und ragt zum Boden hin über ihren Rand
      if (d === 'n') out.push([wx, wy + 1 - 0.2, top, 1, 0.2 + over, dz, C.cap, C.capTop]);
      else if (d === 'e') out.push([wx - over, wy, top, 0.2 + over, 1, dz, C.cap, C.capTop]);
      else out.push([wx + 1 - 0.2, wy, top, 0.2 + over, 1, dz, C.cap, C.capTop]);
    }
  }
  return out;
}

/** Felder, an die in Knollenkeller und Lamellensaal nichts an die Wand kommt: Mulden, Lager, Fenster */
export const keptDinge = (world: World): (readonly [number, number])[] =>
  [MULDE, 'C', 'D'].flatMap((ch) => cellsOn(world, ch));

/** Liegt das Feld gleich neben einer Lamelle (dort kommt nichts an die Wand, die Lamelle bleibt glatt)? */
export function besideLamelle(world: World): (x: number, y: number) => boolean {
  const lam = new Set(cellsOn(world, LAMELLE).map(([x, y]) => `${x},${y}`));
  return (x, y) => Object.values(STEP).some(([dx, dy]) => lam.has(`${x + dx},${y + dy}`));
}

/** Alle Dinge von Knollenkeller und Lamellensaal */
export const lichternetzDinge = (world: World, grid: LookGrid): Part[] => [
  ...openHoles(world, grid),
  ...mulden(world, grid),
  ...knollenlager(world, grid),
  ...lichtfenster(world, grid),
  ...lichtstreifen(world, grid),
  ...hutrand(world, grid),
];
