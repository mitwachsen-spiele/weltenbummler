// Aussehen der Sandberge am Rand der Wüstenwelt (#217 Aufgabe 2b „Rand Sandberge“, Entwurf „Der Rand neu“, Variante 1),
// gleich für 2D und 3D: runde Dünen statt Stufen. Je Feld höchstens vier Säulen von einem halben Feld, deren Höhe aus
// der Höhe des Felds (`Cell.note`, mitwachsen-sand-berg.ts) und den Nachbarn an seinen Ecken weich gemittelt ist; wo die
// Düne eben liegt, eine einzige; ohne helle Oberkante (Gelände, kein Gitter auf dem Hang). Oben dunkles Bernstein nach
// Höhe (am Fuß dunkler, der Kamm heller), auf der Schattenseite (nach Norden geneigt) etwas rosiger, auf manchen Feldern
// eine weiche Rippel, auf Gipfeln eine runde Kappe. Was vor einem Feld liegt, auf dem man steht, ist Laub-artig
// durchscheinend (`see`): Steht die Figur hinter einer Düne, scheint sie durch (2D `View2D.crowns`, 3D der Durchblick
// des Shaders). Auf einigen Gipfeln weht eine
// kleine Sandfahne (`plumeBodies`): wenige Bänder als Körper, je Stufe ein Modell im Speicher der Ansicht (Instanzen),
// bei reduzierter Bewegung und „Kamera bewegen: aus“ steht sie still. Rein (ohne DOM und Three.js), Teil des
// Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Aufgabe 2b)

import type { Fine, Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { SAND, SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { RegionId } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { Box } from '../../mitwachsen-view';
import { bergHeight, isBerg, needAt, standOn } from './mitwachsen-sand-berg';

/** Gelände aus Säulen: ohne helle Oberkante, sonst zeichnete jede Säule ein Gitter auf den Hang (Entwurf `edge: false`) */
const HANG: Fine = { plain: true };
const key = (x: number, y: number) => `${x},${y}`;

/** Was die Sandberge von der Welt brauchen: ihre Felder und die Welt, zu der ein Feld gehört */
export type BergWorld = { cell(x: number, y: number): Cell; realm(x: number, y: number): RegionId };

/** Oberkante eines Sandbergs (Boden plus Höhe; ohne Höhe wie die innerste Reihe), sonst undefined */
function topOf(c: Cell): number | undefined {
  return isBerg(c) ? c.h + (bergHeight(c) || SAND.berg.foot) : undefined;
}

/** So hoch muss der Sandberg bei (x, y) mindestens sein (`needAt`, nur nach Feldern der Wüste) */
export const needOf = (world: BergWorld, c: Cell, x: number, y: number) =>
  needAt(c, x, y, (px, py) => (world.realm(px, py) === 'sand' ? world.cell(px, py) : undefined));

/** Erst ab diesem Unterschied bekommt ein Viertel eine eigene Platte (sonst liegt die Düne dort eben) */
const FLAT = 0.1;
/** Ab dieser Neigung nach Norden (Süden höher als Norden, Blöcke) liegt ein Feld auf der Schattenseite */
const SHADE = 0.25;
/** Farbe nach Höhe (über dem Boden): bis `low` dunkler am Fuß, ab `high` der helle Kamm */
export const BANDS = { low: 2.6, high: 4.6 } as const;
/** So viele Reihen vor einem Feld, auf dem man steht, kann ein Sandberg die Figur verdecken (Kamera aus Süden) */
export const FRONT = 6;

/**
 * Liegt der Sandberg bei (x, y) vor einem Feld der Wüste, auf dem man steht (bis `FRONT` Reihen nach Norden in seiner
 * Spalte; die Landschaft draußen hinter dem Wall zählt nicht)?
 * Nur dort kann er die Figur verdecken (die Kamera schaut in der Wüste immer aus Süden): Seine Säulen sind Laub-artig
 * durchscheinend (`see`)
 */
export function inFront(world: BergWorld, x: number, y: number): boolean {
  for (let s = 1; s <= FRONT; s++) if (standOn(world.cell(x, y - s)) && world.realm(x, y - s) === 'sand') return true;
  return false;
}

/**
 * Grenzt der Sandberg bei (x, y) an einen Weg (ringsum, auch schräg, ein Feld Boden `path`, auf dem man steht: Sandspur,
 * Ringweg)? Dann ist er ganz im dunklen Fuß (`bergPfad`): Der Weg ist dunkler als der Sand, so bleibt auch dort 3 : 1
 */
export function byPath(world: BergWorld, x: number, y: number): boolean {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const n = world.cell(x + dx, y + dy);
      if ((dx || dy) && n.ground === 'path' && standOn(n)) return true;
    }
  return false;
}

/**
 * Quader eines Felds Sandberg bei (x, y) (ohne Zwischenspeicher): je Viertel die Höhe aus der Mitte (doppelt) und der
 * Ecke (Mittel der Sandberge, die sie berühren), nie unter der Regel am Rand (`needAt`); eine Säule bis zum tiefsten
 * Viertel, darauf die höheren Viertel als Platten, hinten zuerst. Oben Farbe nach Höhe, auf der Schattenseite rosiger,
 * die Seiten im Wechsel etwas rosiger (Entwurf)
 */
function build(world: BergWorld, c: Cell, x: number, y: number): Box[] {
  const top = topOf(c)!; // nur für Sandberge gerufen
  const near = (dx: number, dy: number) => topOf(world.cell(x + dx, y + dy));
  const floor = c.h + needOf(world, c, x, y);
  // Ecke (i, j) des Felds: Mittel der Sandberge an ihr (je 0 oder 1 nach rechts bzw. vorn)
  const corner = (i: number, j: number) => {
    const tops = [near(i - 1, j - 1), near(i, j - 1), near(i - 1, j), near(i, j)].filter(
      (t): t is number => t !== undefined,
    );
    return tops.reduce((a, b) => a + b, 0) / tops.length;
  };
  const quarter = [0, 1].flatMap((j) =>
    [0, 1].map((i) => ({ i, j, z: Math.max(floor, (2 * top + corner(i, j)) / 3) })),
  );
  const north = (corner(0, 0) + corner(1, 0)) / 2;
  const south = (corner(0, 1) + corner(1, 1)) / 2;
  const shade = south - north > SHADE;
  const see = inFront(world, x, y) ? ('see' as const) : undefined;
  const path = byPath(world, x, y);
  // Säule oder Platte von `from` bis `z` (Oberkanten): Farbe oben nach der Höhe über dem Boden, am Weg der dunkle Fuß
  const column = (bx: number, by: number, w: number, z: number, odd: number, from: number): Box => {
    const h = z - c.h;
    const roof = path
      ? C.bergPfad[1]
      : shade
        ? C.bergShade[1]
        : h < BANDS.low
          ? C.bergLow
          : h >= BANDS.high
            ? C.rippel
            : C.berg[1];
    const side = path ? C.bergPfad[0] : odd % 2 ? C.bergShade[0] : C.berg[0];
    return [bx, by, from, w, w, z - from, side, roof, see, HANG];
  };
  // eine Säule bis zum tiefsten Viertel, darauf je höheres Viertel nur eine flache Platte: So zeichnet 3D kaum mehr
  // Fläche als mit einer Säule je Feld (die Seiten der Viertel lägen sonst übereinander, gemessen ein Drittel der
  // Bildrate am Rand im Norden)
  const low = Math.min(...quarter.map((q) => q.z));
  const out: Box[] = [column(x, y, 1, low, x + y, c.h)];
  for (const { i, j, z } of quarter)
    if (z - low >= FLAT) out.push(column(x + i / 2, y + j / 2, 0.5, z, x + y + i + j, low));
  const high = Math.max(...out.map((b) => b[2] + b[5]));
  // Gipfel: höher als alle Nachbarn, dort eine flache, runde Kappe obenauf
  const peak = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => (!dx && !dy) || (near(dx, dy) ?? 0) <= top));
  if (peak && top - c.h >= 3)
    out.push([
      x + 0.2,
      y + 0.2,
      high,
      0.6,
      0.6,
      0.16,
      path ? C.bergPfad[0] : C.berg[0],
      path ? C.bergPfad[1] : C.rippel,
      see,
      HANG,
    ]);
  // weiche Rippel auf gut jedem vierten Feld, quer auf dem höchsten Viertel
  const n = hash(217, x, y, 3);
  if (n % 4 === 0 && !peak) {
    const q = out.reduce((a, b) => (b[2] + b[5] > a[2] + a[5] ? b : a));
    const off = 0.12 + ((n >>> 3) % 3) * 0.1;
    const tone = path ? C.bergPfad[1] : C.rippel;
    out.push([q[0] + 0.05, q[1] + off * q[4], q[2] + q[5], q[3] - 0.1, 0.05, 0.02, tone, tone, see, HANG]);
  }
  return out;
}

const cache = new WeakMap<BergWorld, Map<string, readonly Box[]>>();

/**
 * Quader eines Felds Sandberg bei (x, y) für 2D und 3D: Säulen von einem halben Feld (oder eine, wo es eben ist),
 * Rippel, Kappe; je Welt und Feld einmal gerechnet
 */
export function duneBoxes(world: BergWorld, c: Cell, x: number, y: number): readonly Box[] {
  let byField = cache.get(world);
  if (!byField) cache.set(world, (byField = new Map<string, readonly Box[]>()));
  const k = `${key(x, y)},${c.h},${c.note ?? ''}`;
  let got = byField.get(k);
  if (!got) byField.set(k, (got = build(world, c, x, y)));
  return got;
}

/**
 * Sandfahnen: so viele Bänder je Fahne, Stufen der Bewegung und Takt, ab welcher Höhe ein Gipfel tief im Wall eine trägt
 * (Blöcke), ab welcher Höhe ein Buckel vorn am Wall, höchstens so viele Reihen hinter einem Feld der Wüste, auf dem man
 * steht (sonst läge sie im Querformat über dem Bildrand), so weit quer höher als jeder andere Buckel, wie weit um die
 * Figur gezeichnet, Größe der Blöcke beim Suchen der Gipfel
 */
export const PLUME = {
  bands: 6,
  stages: 8,
  stepMs: 260,
  min: 4,
  front: 3,
  rows: 3,
  apart: 4,
  near: 14,
  block: 16,
} as const;

/**
 * Teile einer Sandfahne in Stufe `stage` (0 … `PLUME.stages` − 1): schmale Bänder, die vom Gipfel schräg nach oben
 * wehen und dabei schmaler werden; höchstens knapp zwei Felder lang und anderthalb Blöcke hoch. Gezeichnet halb
 * durchsichtig (`RideBody.sheer`, 2D und 3D gleich): ein Schleier, kein fester Körper
 */
export function plumeParts(stage: number): Part[] {
  const drift = stage / PLUME.stages;
  return Array.from({ length: PLUME.bands }, (_, i): Part => {
    const k = (i / PLUME.bands + drift) % 1;
    return [
      k * 1.5 - 0.3,
      ((i % 3) - 1) * 0.12 - 0.06,
      0.25 + k * 1.1 + (i % 2) * 0.08,
      0.45 - k * 0.2,
      0.12,
      0.08,
      C.fahne[i % 2]!,
    ];
  });
}

/**
 * Liegt der Sandberg bei (x, y) vorn am Wall: höchstens `PLUME.rows` Reihen hinter einem Feld der Wüste, auf dem man
 * steht (in seiner Spalte nach Süden, zur Kamera hin)? Nur dort sieht man eine Fahne im Querformat vor den Sandbergen;
 * die Kämme weiter hinten liegen dort über dem Bildrand
 */
export function plumeFront(world: BergWorld, x: number, y: number): boolean {
  for (let s = 1; s <= PLUME.rows; s++)
    if (standOn(world.cell(x, y + s)) && world.realm(x, y + s) === 'sand') return true;
  return false;
}

/** Kann der Sandberg bei (x, y) als Buckel vorn am Wall eine Fahne tragen (`plumeFront`, ab `PLUME.front` hoch)? */
function bumpCandidate(world: BergWorld, x: number, y: number): boolean {
  const c = world.cell(x, y);
  return isBerg(c) && bergHeight(c) >= PLUME.front && plumeFront(world, x, y);
}

const peakCache = new WeakMap<BergWorld, Map<string, readonly (readonly [number, number])[]>>();

/** Ist der Sandberg bei (x, y) ein Gipfel tief im Wall: ab `PLUME.min` hoch und höher als alles in 3 Feldern? */
function deepPeak(world: BergWorld, x: number, y: number): boolean {
  const c = world.cell(x, y);
  if (!isBerg(c) || bergHeight(c) < PLUME.min) return false;
  const top = topOf(c)!;
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      if (!dx && !dy) continue;
      const t = topOf(world.cell(x + dx, y + dy));
      if (t !== undefined && (t > top || (t === top && (dy < 0 || (!dy && dx < 0))))) return false;
    }
  return true;
}

/**
 * Ist der Sandberg bei (x, y) ein Buckel vorn am Wall mit Fahne: ein Kandidat (`bumpCandidate`), höher als jeder andere
 * bis `PLUME.apart` Felder quer und zwei Reihen nach vorn und hinten, und kein Gipfel tief im Wall in 3 Feldern?
 */
function frontBump(world: BergWorld, x: number, y: number): boolean {
  if (!bumpCandidate(world, x, y)) return false;
  const top = topOf(world.cell(x, y))!;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -PLUME.apart; dx <= PLUME.apart; dx++) {
      if ((!dx && !dy) || !bumpCandidate(world, x + dx, y + dy)) continue;
      const t = topOf(world.cell(x + dx, y + dy))!;
      if (t > top || (t === top && (dy < 0 || (!dy && dx < 0)))) return false;
    }
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) <= 3 && deepPeak(world, x + dx, y + dy)) return false;
  return true;
}

/**
 * Trägt der Sandberg bei (x, y) eine Fahne: ein Gipfel tief im Wall (zu sehen an den Seitenwänden und im Hochformat)
 * oder ein Buckel vorn am Wall (zu sehen im Querformat vor den Sandbergen im Norden)?
 */
const plumeAt = (world: BergWorld, x: number, y: number) => deepPeak(world, x, y) || frontBump(world, x, y);

/** Gipfel mit Fahne im Block (bx, by) (je `PLUME.block` Felder), je Welt einmal gesucht */
export function plumePeaks(world: BergWorld, bx: number, by: number): readonly (readonly [number, number])[] {
  let byBlock = peakCache.get(world);
  if (!byBlock) peakCache.set(world, (byBlock = new Map<string, readonly (readonly [number, number])[]>()));
  const k = key(bx, by);
  let got = byBlock.get(k);
  if (!got) {
    const out: [number, number][] = [];
    for (let y = by * PLUME.block; y < (by + 1) * PLUME.block; y++)
      for (let x = bx * PLUME.block; x < (bx + 1) * PLUME.block; x++) if (plumeAt(world, x, y)) out.push([x, y]);
    byBlock.set(k, (got = out));
  }
  return got;
}

/**
 * Sandfahnen auf den Gipfeln um die Figur bei (px, py) (höchstens `PLUME.near` Felder weit) als Körper: je Gipfel eine,
 * oben auf ihm; jede in ihrer eigenen Stufe (nie alle im Gleichschritt), bei reduzierter Bewegung und „Kamera bewegen:
 * aus“ still
 */
export function plumeBodies(world: BergWorld, px: number, py: number, at: RideAt): RideBody[] {
  const still = at.reduced || !!at.calm;
  const tick = Math.floor(at.now / PLUME.stepMs);
  return peaksNear(world, px, py).map(([x, y]): RideBody => {
    const off = hash(217, x, y, 13) % PLUME.stages;
    const s = still ? off : (tick + off) % PLUME.stages;
    return {
      id: `sand:fahne:${x},${y}`,
      key: `sand:fahne:${s}`,
      x,
      y,
      z: topOf(world.cell(x, y))! - 0.1, // ein Gipfel ist ein Sandberg
      dir: 'e',
      parts: plumeParts(s),
      foot: 0,
      sheer: true, // halb durchsichtig, ein Schleier
    };
  });
}

/** Gipfel mit Fahne höchstens `PLUME.near` Felder um (px, py) */
function peaksNear(world: BergWorld, px: number, py: number): (readonly [number, number])[] {
  const [b0, b1] = [Math.floor((px - PLUME.near) / PLUME.block), Math.floor((px + PLUME.near) / PLUME.block)];
  const [c0, c1] = [Math.floor((py - PLUME.near) / PLUME.block), Math.floor((py + PLUME.near) / PLUME.block)];
  const out: (readonly [number, number])[] = [];
  for (let by = c0; by <= c1; by++)
    for (let bx = b0; bx <= b1; bx++)
      out.push(...plumePeaks(world, bx, by).filter(([x, y]) => Math.hypot(x - px, y - py) <= PLUME.near));
  return out;
}
