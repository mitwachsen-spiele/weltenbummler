// Höhencheck beim Durchsichtigwerden an der echten Krone des Riesenbaums (#168 Aufgabe C1, mitwachsen-crowns.ts): Mit der
// begehbaren Krone gibt es zwei Ebenen. Unten wie bisher: Laub über einem Körper darunter scheint durch (2D) bzw. wird
// durchsichtig (3D). Steht die Figur oben, bleibt die Krone unter ihr ganz, auch über Tieren darunter, dahinter und
// gleich daneben; wer oben steht (Korb des Seilzugs oben, Glitzi über der Figur), macht sie nie durchsichtig. Der
// Durchblick vor der Figur oben lässt Büschel und Lichtflecken der Krone stehen. 2D und 3D, Seeds 1, 2, 9, 42 (je eine
// Lage des Tors). Die reinen Regeln stehen in mitwachsen-crowns.test.ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import {
  DECK_LEVEL,
  SEE,
  SEE_LIFT,
  SEE_REACH,
  bodySeen,
  boxesRect,
  covers,
  crossesCrown,
  deckHas,
  ghostless,
  levelSeen,
  levelTargets,
  onDeck,
  seeCut,
  standsOn,
  treeCrownAt,
  wideAlphas,
  wideRow,
} from '../../mitwachsen-crowns';
import type { Box, Deck } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { WALD_PACK, worldOf } from '../../test-worlds';
import { treeBoxes } from '../../mitwachsen-tree-look';
import { kroneRoute } from './mitwachsen-gondel';
import { ALOFT, baseOf, heightAt } from './mitwachsen-gondel-look';
import { TUFT, crownDeck, riesenCentre, shaftOf, waldAnchors, waldWide } from './mitwachsen-wald-baum-look';
import { view } from './view-2d';
import { view3d } from './view-3d';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

type V3 = readonly [number, number, number];
const SEEDS = [1, 2, 9, 42];

/** Die Welt eines Seeds mit Krone (als großes Ding in 2D: Quader, Reihe) und ihrer Ebene */
function crownOf(seed: number) {
  const w = worldOf(seed, [WALD_PACK]);
  const deck = crownDeck(w)!;
  const [ax, ay] = waldAnchors(w)[0]!;
  const boxes = waldWide(w, w.cell(ax, ay), ax, ay)!;
  return { w, deck, boxes, row: wideRow(ay, boxes) };
}

/** Freie Felder am Boden unter der Ebene und bis `ring` Felder um sie herum (Tiere, Gondel an der Station) */
function groundAround(w: World, deck: Deck, ring: number): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const [cx, cy] of deck.cells)
    for (let dy = -ring; dy <= ring; dy++)
      for (let dx = -ring; dx <= ring; dx++) {
        const [x, y] = [cx + dx, cy + dy];
        const k = `${x},${y}`;
        if (seen.has(k)) continue;
        seen.add(k);
        const c = w.cell(x, y);
        if (!c.solid && c.ground !== 'water' && w.realm(x, y) === 'wald') out.push([x, y]);
      }
  return out;
}

const seenAt = (id: string, x: number, y: number, z: number) => ({ id, x, y, z, ...bodySeen(x, y, z) });

describe('Höhencheck: Krone des Riesenbaums in 2D', () => {
  it('beide Teile der Welt melden dieselbe Ebene, je Welt dasselbe Objekt', () => {
    const { w, deck } = crownOf(1);
    expect(view.deck!(w)).toBe(deck);
    expect(view3d.deck!(w)).toBe(deck);
    expect(deck.z).toBeCloseTo(riesenCentre(w)![2] + 3.6, 9);
  });

  it('unten wie bisher: über Tieren darunter scheint Laub durch; steht die Figur oben, bleibt die ganze Krone ganz (auch über allen zugleich)', () => {
    for (const seed of SEEDS) {
      const { w, deck, boxes, row } = crownOf(seed);
      const bodies = groundAround(w, deck, 2).map(([x, y]) => seenAt(`${x},${y}`, x, y, w.cell(x, y).h));
      const faded = bodies.filter((b) => wideAlphas(boxes, row, [b], 1)?.some((a) => a < 1));
      expect(faded.length, `Seed ${seed}`).toBeGreaterThan(40);
      for (const b of faded) expect(wideAlphas(boxes, row, [b], 1, deck.z), `Seed ${seed} ${b.id}`).toBeNull();
      expect(wideAlphas(boxes, row, bodies, 1, deck.z)).toBeNull();
      // die Figur oben auf einer anderen Höhe (keine Ebene dieses Dings): wie unten
      expect(wideAlphas(boxes, row, faded, 1, deck.z + 1)).not.toBeNull();
      // und wer unter ihr steht, liegt unter dem Dach: kein Laub (auch nicht am Stamm) macht ihn zum Geist obenauf
      expect(
        bodies.filter((b) => !ghostless(b, deck, true)),
        `Seed ${seed}`,
      ).toEqual([]);
      expect(bodies.filter((b) => ghostless(b, deck, false))).toEqual([]);
      expect(levelSeen(bodies, deck)).toHaveLength(bodies.length);
    }
  });

  it('wer oben steht, macht die Krone nie durchscheinend: Körper auf der Ebene (sonst täten sie es), der Korb des Seilzugs oben im Loch', () => {
    for (const seed of SEEDS) {
      const { w, deck, boxes, row } = crownOf(seed);
      const top = deck.cells.map(([x, y]) => seenAt(`${x},${y}`, x, y, deck.z));
      expect(levelSeen(top, deck), `Seed ${seed}`).toEqual([]);
      // ohne Höhencheck machten sie Laub der Krone vor ihnen durchscheinend
      expect(top.filter((b) => wideAlphas(boxes, row, [b], 1)).length, `Seed ${seed}`).toBeGreaterThan(20);
      const shaft = shaftOf(w)!;
      expect(onDeck(deck, ...shaft.at, deck.z), `Seed ${seed}`).toBe(true);
      expect(onDeck(deck, ...shaft.at, shaft.floor), `Seed ${seed}`).toBe(false); // unten am Halt nicht
    }
  });
});

describe('Höhencheck: Krone des Riesenbaums in 3D', () => {
  /** Punkte auf den Quadern aus Laub (Mitte und Ecken der Oberseite, Mitte der Vorderseite), wie der Shader sie sieht */
  const leafPoints = (boxes: readonly Box[]): V3[] =>
    boxes
      .filter((b) => b[8] === 'see')
      .flatMap(([x, y, z, wd, d, h]): V3[] => [
        [x + wd / 2, z + h, y + d / 2],
        [x, z + h, y],
        [x + wd, z + h, y],
        [x, z + h, y + d],
        [x + wd, z + h, y + d],
        [x + wd / 2, z + h / 2, y + d],
      ]);

  /** Die Figur oben auf jedem `every`-ten Feld der Ebene (nicht im Loch des Seilzugs), Kamera in Ruhe, Quer- und Hochformat */
  const poses = (every: number) =>
    SEEDS.flatMap((seed) => {
      const c = crownOf(seed);
      const hole = shaftOf(c.w)!.at;
      return c.deck.cells
        .filter(([x, y], i) => i % every === 0 && !(x === hole[0] && y === hole[1]))
        .flatMap(([px, py]) =>
          [1, 1.8].map((k) => ({
            seed,
            ...c,
            px,
            py,
            k,
            eye: camPose([px + 0.5, c.deck.z, py + 0.5], CAM_REST, k, [0, 0]).eye,
          })),
        );
    });

  it('steht die Figur oben, wird die Krone für kein Tier darunter, dahinter oder daneben durchsichtig; unten bekommen sie den Durchblick wie bisher', () => {
    let below = 0,
      kept = 0;
    const bad: string[] = [];
    const all = poses(7);
    const grounds = new Map(SEEDS.map((seed) => [seed, groundAround(crownOf(seed).w, crownOf(seed).deck, 3)]));
    for (const { seed, w, deck, boxes, px, py, k, eye } of all) {
      const leaves = leafPoints(boxes);
      const near = grounds
        .get(seed)!
        .filter(([x, y]) => Math.hypot(x - px, y - py) <= SEE_REACH)
        .map(([x, y]) => ({ x, y, z: w.cell(x, y).h }));
      const under = near.filter((b) => deckHas(deck, b.x, b.y));
      below += under.length;
      // unten (die Figur nicht oben): Tiere unter dem Dach bleiben Ziele des Durchblicks
      expect(levelTargets(under, eye, deck, false)).toHaveLength(under.length);
      const left = levelTargets(near, eye, deck, true);
      kept += left.length;
      for (const b of left) {
        const t: V3 = [b.x + 0.5, b.z + SEE_LIFT, b.y + 0.5];
        const hole = leaves.find((p) => seeCut(eye, t, p, SEE.nearMore) > 0);
        if (hole)
          bad.push(`Seed ${seed} oben ${px},${py} k ${k}: Tier ${b.x},${b.y} macht ${hole.join(',')} durchsichtig`);
      }
    }
    expect(all.length).toBeGreaterThan(100);
    expect(below).toBeGreaterThan(1000);
    expect(kept).toBeGreaterThan(100); // was weiter weg steht, behält seinen Durchblick
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('oben macht der Durchblick vor der Figur selbst kein Loch in Büschel und Lichtflecken der Krone unter ihr', () => {
    let checked = 0;
    const bad: string[] = [];
    for (const { seed, deck, boxes, px, py, k, eye } of poses(5)) {
      const chest: V3 = [px + 0.5, deck.z + 0.9, py + 0.5]; // Ziel des Durchblicks vor der Figur (`mwTarget`)
      for (const p of leafPoints(boxes).filter((q) => q[1] <= deck.z + DECK_LEVEL.above)) {
        checked++;
        if (seeCut(eye, chest, p) > 0) bad.push(`Seed ${seed} ${px},${py} k ${k}: ${p.join(',')}`);
      }
    }
    expect(DECK_LEVEL.above).toBeGreaterThanOrEqual(TUFT); // die Büschel zählen zur Ebene
    expect(checked).toBeGreaterThan(10000);
    expect(bad.slice(0, 10)).toEqual([]);
  });
});

describe('Höhencheck: die anderen, die durchscheinen lassen', () => {
  it('3D, die Figur unten: Die Gondel auf ihrer echten Runde und Glitzi in der Luft über dem Rand der Krone bleiben Ziele des Durchblicks', () => {
    let near = 0;
    for (const seed of SEEDS) {
      const { w, deck } = crownOf(seed);
      const r = kroneRoute(w)!;
      const base = baseOf(r, w);
      const [sx, sy] = r.path[0]!;
      const eye = camPose([sx + 0.5, w.cell(sx, sy).h, sy + 0.5], CAM_REST, 1, [0, 0]).eye; // die Figur an der Station
      // in der Luft, Lage auf den Feldern der Runde, Höhe wie beim Fahren
      const flying = r.path
        .map(([x, y], i) => ({ id: `${i}`, x, y, z: heightAt(r, w, i) }))
        .filter((b) => b.z - base > ALOFT);
      expect(flying.length, `Seed ${seed}`).toBeGreaterThan(50);
      near += flying.filter((b) => onDeck(deck, b.x, b.y, b.z)).length; // so nah, dass der alte Check sie wegnahm
      expect(
        flying.filter((b) => standsOn(deck, b.x, b.y, b.z)),
        `Seed ${seed}`,
      ).toEqual([]);
      expect(levelTargets(flying, eye, deck, false), `Seed ${seed}`).toHaveLength(flying.length);
      // Glitzi eine Höhe über jedem Feld am Rand der Krone: unten Ziel, oben (die Figur auf der Krone) nicht
      const edge = deck.cells.filter(([x, y]) => !deckHas(deck, x + 1, y) || !deckHas(deck, x, y + 1));
      const glitzi = edge.map(([x, y]) => ({ x, y, z: deck.z + 1 }));
      expect(levelTargets(glitzi, eye, deck, false)).toHaveLength(glitzi.length);
      expect(levelTargets(glitzi, eye, deck, true)).toEqual([]);
    }
    expect(near).toBeGreaterThan(0);
  });

  it('ein kleiner Baum gleich neben der Krone mit einem Tier dahinter: steht die Figur oben, scheint er in 2D und 3D weiter durch', () => {
    let both = 0;
    for (const seed of SEEDS) {
      const { w, deck } = crownOf(seed);
      const [cx, cy] = [deck.cells.reduce((a, c) => a + c[0], 0), deck.cells.reduce((a, c) => a + c[1], 0)].map((v) =>
        Math.round(v / deck.cells.length),
      ) as [number, number];
      const eye = camPose([cx + 0.5, deck.z, cy + 0.5], CAM_REST, 1, [0, 0]).eye; // die Figur oben in der Mitte
      for (const [tx, ty] of groundAround(w, deck, 4).concat(treesAround(w, deck, 4))) {
        const c = w.cell(tx, ty);
        if (c.deco !== 'tree' || !c.tree || deckHas(deck, tx, ty)) continue;
        const [ax, ay] = [tx, ty - 1]; // das Tier dahinter
        const a = w.cell(ax, ay);
        if (a.solid || a.ground === 'water') continue;
        const animal = seenAt('tier', ax, ay, a.h);
        // 2D: Der Baum verdeckt es und scheint durch; das Tier zählt weiter (`levelSeen`)
        const seen = levelSeen([animal], deck);
        const in2d = seen.length === 1 && covers(boxesRect(treeBoxes(c.tree, tx, ty, c.h)), ty, seen);
        // 3D: Das Tier bleibt Ziel, wenn sein Durchblick die Ebene nicht erreicht, und der Baum liegt davor
        const t: V3 = [ax + 0.5, a.h + SEE_LIFT, ay + 0.5];
        const in3d =
          levelTargets([{ x: ax, y: ay, z: a.h }], eye, deck, true).length === 1 &&
          crossesCrown(eye, t, (x, y, h) => treeCrownAt(w, x, y, h));
        if (in2d && in3d) both++;
      }
    }
    expect(both).toBeGreaterThan(0);
  });
});

/** Felder mit Baum bis `ring` Felder um die Ebene (nicht darunter) */
function treesAround(w: World, deck: Deck, ring: number): [number, number][] {
  const out = new Map<string, [number, number]>();
  for (const [cx, cy] of deck.cells)
    for (let dy = -ring; dy <= ring; dy++)
      for (let dx = -ring; dx <= ring; dx++) {
        const [x, y] = [cx + dx, cy + dy];
        if (w.cell(x, y).deco === 'tree' && !deckHas(deck, x, y)) out.set(`${x},${y}`, [x, y]);
      }
  return [...out.values()];
}
