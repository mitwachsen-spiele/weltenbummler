// Die runde Runde der Schneeraupe (#197 H1): Linie um eine Ellipse, Felder ohne Berührung, Schnee eben daneben, Bogen
// rund über die Seeds
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { ROUND_NARROW, bendFor, tightest } from '../../../../lib/games/bend';
import type { Cell } from '../../mitwachsen-cell';
import { createWorld } from '../../mitwachsen-world';
import { EIS_PACK, SAMPLE_SEEDS, seedChunks, seedRange, seedsFor } from '../../test-worlds';
import { catRoute } from './mitwachsen-cat';
import { key } from './mitwachsen-flood';
import { LEVEL_BAND, LEVEL_TOP, levelBeside } from './mitwachsen-loop-level';
import { closeLine, roundLoop, simple, steadiest } from './mitwachsen-loop-round';

/** Die Seeds mit der engsten Runde über Seeds 1–300 (#197 H1): laufen in jedem Lauf mit */
const CAT_TIGHTEST = [35, 152, 233, 225, 106, 236, 82];
const SNOW: Cell = { h: 1, ground: 'snow', deco: null, region: 'eis', solid: false };
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const flat = () => 1;
const at = (u: number, v: number): Point => [u, v];

describe('Die runde Runde der Schneeraupe (#197 H1)', () => {
  it('roundLoop: auf freiem Boden eine Runde um die Ellipse, sich nirgends berührend, der Halt am nahen Ende', () => {
    const loop = roundLoop(at, () => true, flat)!;
    expect(simple(loop)).toBe(true);
    // nahes Ende der Ellipse: quer 0, längs out − along = 12 − 42
    expect(Math.abs(loop[0]![0])).toBeLessThanOrEqual(1);
    expect(Math.abs(loop[0]![1] + 30)).toBeLessThanOrEqual(1);
  });

  it('roundLoop: weicht einem See in weitem Bogen aus und legt kein Feld in ihn; ohne Platz keine Runde', () => {
    const lake = (x: number, y: number) => Math.hypot(x - 20, y - 12) <= 6;
    const loop = roundLoop(at, (x, y) => !lake(x, y), flat)!;
    expect(simple(loop)).toBe(true);
    expect(loop.filter(([x, y]) => lake(x, y))).toEqual([]);
    expect(roundLoop(at, () => false, flat)).toBeUndefined();
  });

  it('roundLoop: kein Schritt mehr als eine Stufe (eine Wand aus zwei Stufen quer über alle Weiten: keine Runde)', () => {
    expect(
      roundLoop(
        at,
        () => true,
        (x) => (x > 0 ? 3 : 1),
      ),
    ).toBeUndefined();
  });

  it('steadiest: rundum geschlossen, je Stelle mit Platz, nie mehr als vier Stufen von einer zur nächsten', () => {
    const n = 40;
    // an den Stellen 10 bis 14 ist nur weit draußen Platz (Index 40 bis 50 von 56)
    const room = Array.from({ length: n }, (_, i) =>
      Array.from({ length: 56 }, (_, j) => (i < 10 || i > 14 ? true : j >= 40)),
    );
    const out = steadiest(room, () => true)!;
    expect(out).toHaveLength(n);
    out.forEach((j, i) => {
      expect(room[i]![j], `Stelle ${i}`).toBe(true);
      expect(Math.abs(j - out[(i + 1) % n]!), `Stelle ${i}`).toBeLessThanOrEqual(4);
    });
    // ohne freie Strecke zwischen zwei Stellen keine Wahl
    expect(steadiest(room, (i) => i !== 5)).toBeUndefined();
  });

  it('closeLine: Felder je Schritt eins in x oder y, vom Feld am nächsten an `home` an; berührt sie sich, keine', () => {
    const ring = Array.from({ length: 60 }, (_, i): [number, number] => [
      10 * Math.cos((i / 60) * 2 * Math.PI),
      10 * Math.sin((i / 60) * 2 * Math.PI),
    ]);
    const loop = closeLine(ring, () => true, flat, [0, -10])!;
    expect(simple(loop)).toBe(true);
    expect(key(...loop[0]!)).toBe('0,-10');
    // eine Acht berührt sich: keine Runde
    const eight = Array.from({ length: 80 }, (_, i): [number, number] => {
      const a = (i / 80) * 2 * Math.PI;
      return [10 * Math.sin(a), 10 * Math.sin(a) * Math.cos(a)];
    });
    expect(closeLine(eight, () => true, flat)).toBeUndefined();
  });

  it('levelBeside: Hügel auf und neben der Runde sinken auf LEVEL_TOP, was daneben zu hoch läge, mit; nie eine neue Stufe über eins', () => {
    const map = new Map<string, Cell>();
    for (let y = -12; y <= 12; y++) for (let x = -12; x <= 30; x++) map.set(key(x, y), SNOW);
    const put = (x: number, y: number, c: Partial<Cell>) => map.set(key(x, y), { ...map.get(key(x, y))!, ...c });
    for (let y = -12; y <= 12; y++) for (let x = 4; x <= 10; x++) put(x, y, { h: 3 }); // Hügel über der Runde
    for (let y = -12; y <= 12; y++) for (const x of [3, 11]) put(x, y, { h: 2 }); // Hang zu beiden Seiten
    put(6, 2, { deco: 'tree', solid: true, tree: 'snowpine', h: 3 }); // Tanne auf dem Hügel: sinkt mit
    put(20, 1, { h: 3, ground: 'ice' }); // Eisblock neben der Runde (bleibt), Schnee daneben nie tiefer als 2
    const path: Point[] = Array.from({ length: 30 }, (_, i) => [i - 5, 0]);
    levelBeside(path, map, (k) => k !== key(8, -3));
    const h = (x: number, y: number) => map.get(key(x, y))!.h;
    for (let x = 4; x <= 10; x++) if (x !== 8) expect(h(x, -LEVEL_BAND), `${x}`).toBe(LEVEL_TOP);
    expect(h(8, -3)).toBe(3); // darf nicht sinken
    expect(h(6, 2)).toBeLessThanOrEqual(LEVEL_TOP); // die Tanne sank mit ihrem Boden
    expect(h(20, 1)).toBe(3); // Eisblock bleibt
    expect(h(20, 0)).toBe(1);
    // keine Stufe über eins zwischen zwei Nachbarn auf Boden
    const land = (c: Cell | undefined) => !!c && !c.solid && c.ground !== 'water';
    const steep: string[] = [];
    for (const [k, c] of map) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      if (!land(c) || c.ground === 'ice') continue;
      for (const [dx, dy] of SIDES) {
        const n = map.get(key(x + dx, y + dy));
        if (land(n) && n!.ground !== 'ice' && Math.abs(n!.h - c.h) > 1) steep.push(k);
      }
    }
    expect(steep).toEqual([]);
  });

  // engster Halbmesser des Bogens über Seeds 1–300 mit allen Paketen: ab 2,18 (Seed 35, neben dem Auslauf des
  // Rodelbergs), unter `ROUND` in 7 Seeds (Rodelberg oder Hang, Wiese am Bett, ein Kristall); vor #197 H1 ab 0,31. Im tiefen Lauf
  // Seeds 1–40 (alle 300 bauten zu lange für die Frist von test:deep), sonst die Stichprobe; immer dazu die engsten
  it.each(seedChunks(seedsFor(seedRange(1, 40), [...SAMPLE_SEEDS, ...CAT_TIGHTEST]), 10))(
    'die Runde der Schneeraupe ist rund, nirgends enger als ROUND_NARROW (Seeds $label)',
    ({ seeds }) => {
      const wrong: string[] = [];
      for (const seed of seeds) {
        const r = catRoute(createWorld(seed, [EIS_PACK]));
        const b = r && bendFor(r);
        if (!r) continue; // Täler ohne Runde gibt es (über Seeds 1–300 zwei, vorher elf)
        if (!b) wrong.push(`Seed ${seed}: kein Bogen`);
        else if (tightest(b.curve) < ROUND_NARROW) wrong.push(`Seed ${seed}: ${tightest(b.curve).toFixed(2)}`);
      }
      expect(wrong).toEqual([]);
    },
  );
});
