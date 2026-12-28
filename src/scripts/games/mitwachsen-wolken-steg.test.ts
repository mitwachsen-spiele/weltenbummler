// Kurzer Steg zur Wolkenwelt (Umbau U4, #48, docs/games/wolkenwelt.md, Nachtrag „Umbau U1–U8“): Liegt die Wolkenwelt
// gerade hinter ihrem Gang weit draußen (hinter der Eis-Welt, deren Gang daneben in dieselbe Richtung zeigt; vorher bis
// 184 Felder Steg), rückt sie neben den Gang, der Steg biegt einmal (`asideOf` in mitwachsen-behind.ts). Geprüft in allen
// vier Lagen des Gangs, mit und ohne Versatz: Steg kurz und begehbar, ringsum Wulst, die Grotte rückt nicht und liegt
// fern, der Kern kennt das Land der Welt ohne ihr Paket (gespeicherte Positionen, auch auf dem alten Steg). Hier im Kern
// statt in worlds/wolken/, damit der dritte Teil des tiefen Laufs (die Wolkenwelt) nicht länger wird.
import { afterAll, describe, expect, it } from 'vitest';
import { REGIONS, type Point } from '../../data/games/mitwachsen';
import { WOLKEN, WOLKEN_ROOM } from '../../data/games/worlds/wolken/mitwachsen-wolken';
import { DIRS } from '../../lib/games/front';
import { initialState } from './mitwachsen-state';
import { beyondRing, canStep, createWorld, type World } from './mitwachsen-world';
import { packAt } from './mitwachsen-pack';
import { BAHN_PACK, BUILT, DEEP, EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, seedRange, seedsFor } from './test-worlds';

/**
 * Seeds mit langem Steg vor U4 (Steg damals, Lage des Gangs): 48 (184, Ost), 123 (164, Ost, das Höhlentor gleich
 * daneben), 147 (175, Ost), 273 (163, Ost, seit U4 der dritt-längste Flug), 6 (174, West), 39 (174, Süd), 5 (161, Nord),
 * 4 (Nord); dazu je Lage einer, dessen Welt gerade hinter dem Gang bleibt: 7 Ost, 3 West, 1 Süd, 2 Nord
 */
const MOVED = [48, 123, 147, 273, 6, 39, 5, 4];
const STRAIGHT = [7, 3, 1, 2];
/** Längster Steg vom Ende des Gangs bis zur Mündung (zu Fuß), gemessen über Seeds 1–900: 49 (Seed 5) */
const STEG_MAX = 50;
/**
 * Seeds, in denen die Wolkenwelt seit der Lava-Welt (Freischaltung, Aufgabe 12 von #96) nicht mehr nah neben ihrem Gang
 * Platz hat: Sie hält Abstand zur Lava-Welt, die nach ihr kommt, der Steg wird länger (gemessen über Seeds 1–900, zu
 * Fuß; vorher alle unter 50). Je Seed der längste erlaubte Steg: gemessen plus eins. Glitzi fliegt dort weiter in
 * höchstens gut 23 s (gemessen in Aufgabe 12; seit Aufgabe 15 sind 5, 61, 295, 715 und 836 länger, seit dem Krater von #125 wieder etwas kürzer). Offen in docs/todo.md
 */
const LAVA_STEG: ReadonlyMap<number, number> = new Map([
  [5, 148], // gemessen 147 (seit dem Krater, #125 Aufgabe 2; seit Aufgabe 15 von #96 165, vorher 137)
  [836, 136], // 135 (vorher 144, davor 130)
  [71, 121], // 120
  [115, 93], // 92
  [295, 106], // 105 (vorher 117, davor 92)
  [61, 105], // 104 (vorher 118, davor 89)
  [715, 121], // 120 (vorher 89)
  [793, 88], // 87
]);
/**
 * Ohne den tiefen Lauf je Lage einer (48, 6, 39, 5) und 123, im tiefen Lauf alle und dazu 1–40 sowie alle langen Stege
 * hinter der Lava-Welt (`LAVA_STEG`, so ist jede Ausnahme geprüft)
 */
const SEEDS = [
  ...new Set([
    ...(DEEP ? [...MOVED, ...LAVA_STEG.keys()] : [48, 123, 6, 39, 5]),
    ...STRAIGHT,
    ...seedsFor(seedRange(1, 40), []),
  ]),
];
/** So viele Felder bleibt die Wolkenwelt samt Steg mindestens von der Grotte weg (beide Hüllen haben 2 Abstand) */
const GROTTE_GAP = 4;

const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const OPEN = ['eis', 'hoehle', 'wolken'] as const;
/** Welten eines Seeds, mit und ohne Wolkenpaket; nur die des Seeds, der gerade dran ist (Speicher im Pre-Commit-Hook) */
const built = new Map<string, World>();
function worldFor(seed: number, wolken = true): World {
  const k = `${seed}${wolken ? '' : '-'}`;
  let w = built.get(k);
  const packs = [EIS_PACK, HOEHLE_PACK, BAHN_PACK, ...(wolken ? [WOLKEN_PACK] : [])];
  if (!w) built.set(k, (w = createWorld(seed, packs, BUILT)));
  return w;
}

/**
 * Schritte zu Fuß von `from` nach `to` (Tore offen), -1 wenn es keinen Weg gibt; `seen` bekommt alles Erreichte, `stay`
 * sagt, wohin die Suche weitergeht
 */
function steps(
  w: World,
  from: Point,
  to: Point,
  seen = new Map<string, number>(),
  stay: (x: number, y: number) => boolean = () => true,
) {
  seen.set(key(from), 0);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    if (key(p) === key(to)) return seen.get(key(p))!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (seen.has(key(q)) || !stay(...q) || !canStep(w, [...OPEN], ...p, ...q)) continue;
      seen.set(key(q), seen.get(key(p))! + 1);
      if (seen.size < 40000) queue.push(q);
    }
  }
  return -1;
}

/** Wolkentor, Ende seines Gangs (Mitte) und die Mündung (erste Reihe auf der Ankunftswolke, vom Wolkenbett aus) */
function ends(w: World) {
  const g = w.gates.get('wolken')!;
  const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
  const across: Point = g.out[0] ? [0, 1] : [1, 0];
  const bed = w.homes.wolken.bed;
  // Wolkenbett in der Mitte der Kuschelwolke (WOLKEN.isles.kuschel.at), Mündung an [0, 1] (`wolkenAt`)
  const [bu, bo] = WOLKEN.isles.kuschel.at;
  const mouth: Point = [bed[0] - across[0] * bu - g.out[0] * (bo - 1), bed[1] - across[1] * bu - g.out[1] * (bo - 1)];
  const side = (mouth[0] - end[0]) * across[0] + (mouth[1] - end[1]) * across[1];
  return { g, end, mouth, side };
}

describe('Steg zur Wolkenwelt (U4 #48)', () => {
  it('der Kern kennt die Mündung: `Region.aside` ist der Rand der Fläche plus eins, Platz und Fläche passen', () => {
    const r = REGIONS.find((g) => g.id === 'wolken')!;
    expect(r.aside).toBe(WOLKEN.margin + 1);
    expect(r.room).toEqual(WOLKEN_ROOM);
    expect(WOLKEN_ROOM.ry).toBe(WOLKEN.shape.ry + WOLKEN.margin);
    // seit Aufgabe 15 von #96 rückt auch die Lava-Welt neben ihren Gang, seit #147 (Aufgabe 1) die Wald-Welt, seit #217
    // (Aufgabe 0) die Wüstenwelt, seit #235 W0 die Wasserwelt, seit #298 PZ0 der Pilzwald
    expect(REGIONS.filter((g) => g.aside).map((g) => g.id)).toEqual([
      'wolken',
      'lava',
      'wald',
      'sand',
      'wasser',
      'pilze',
    ]);
  });
});

describe.each(SEEDS)('Steg zur Wolkenwelt (U4 #48), Seed %i', (seed) => {
  afterAll(() => built.clear());

  it('kurz (außer in Seeds, wo die Lava-Welt im Weg ist), begehbar vom Gang bis auf die Ankunftswolke und zurück', () => {
    const w = worldFor(seed);
    const { end, mouth, side } = ends(w);
    expect(w.realm(...mouth)).toBe('wolken');
    expect(w.cell(...mouth).ground).toBe('cloud');
    const n = steps(w, end, mouth);
    expect(n, `Seed ${seed}`).toBeGreaterThan(0);
    expect(n, `Seed ${seed}`).toBeLessThanOrEqual(LAVA_STEG.get(seed) ?? STEG_MAX);
    expect(steps(w, mouth, end)).toBe(n);
    if (MOVED.includes(seed)) expect(side).not.toBe(0);
    if (STRAIGHT.includes(seed)) expect(side).toBe(0);
  });

  it('vom Steg kommt niemand in die Landschaft, ringsum fester Wulst', () => {
    const w = worldFor(seed);
    const { mouth } = ends(w);
    const seen = new Map<string, number>();
    steps(w, mouth, [Infinity, Infinity], seen, beyondRing); // alles, was man hinter dem Felsring von dort erreicht
    // (Gang und Steg sind Boden ohne Gegend, `wild`, aber Felder der Wolkenwelt)
    const bad = [...seen.keys()].filter((k) => w.realm(...(k.split(',').map(Number) as [number, number])) !== 'wolken');
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.runIf(MOVED.includes(seed))('gerückt; die Grotte liegt wie ohne die Wolkenwelt und weit genug weg', () => {
    const w = worldFor(seed);
    expect(ends(w).side).not.toBe(0);
    const bare = worldFor(seed, false);
    const grotte: Point[] = [];
    const g = w.homes.hoehle.bed;
    for (let y = g[1] - 260; y <= g[1] + 260; y++)
      for (let x = g[0] - 260; x <= g[0] + 260; x++) if (bare.realm(x, y) === 'hoehle') grotte.push([x, y]);
    expect(grotte.length).toBeGreaterThan(1000);
    const wolken = new Set<string>();
    const b = w.homes.wolken.bed;
    for (let y = b[1] - 120; y <= b[1] + 120; y++)
      for (let x = b[0] - 120; x <= b[0] + 120; x++)
        if (w.realm(x, y) === 'wolken' && beyondRing(x, y)) wolken.add(key([x, y]));
    const bad: string[] = [];
    for (const p of grotte) {
      if (JSON.stringify(w.cell(...p)) !== JSON.stringify(bare.cell(...p))) bad.push(`${key(p)} anders`);
      for (let dy = -GROTTE_GAP; dy <= GROTTE_GAP; dy++)
        for (let dx = -GROTTE_GAP; dx <= GROTTE_GAP; dx++)
          if (wolken.has(key([p[0] + dx, p[1] + dy]))) bad.push(`${key(p)} nah an der Wolkenwelt`);
      if (bad.length > 5) break;
    }
    expect(bad, `Seed ${seed}`).toEqual([]);
    expect(w.homes.hoehle).toEqual(bare.homes.hoehle);
  });

  it.runIf(MOVED.includes(seed))(
    'das Land der Wolkenwelt kennt der Kern ohne ihr Paket, auch den alten Steg; dort gespeichert, wacht die Figur in einem Bett auf',
    () => {
      const w = worldFor(seed);
      const { g, mouth } = ends(w);
      const bare = worldFor(seed, false);
      // auf dem alten Steg (gerade hinter dem Gang, vor U4 bis 184 Felder lang, hier die ersten 150). Er lief meist mitten durch das
      // Gletschertal (dessen Gang liegt daneben, 34–44 Felder quer): Wer dort gespeichert hat, wacht jetzt im Schneebett
      // auf, sonst im Wolkenbett
      const old = seedRange(1, 30).map((i): [number, number] => [
        g.mid[0] + g.out[0] * (g.deep + 5 * i),
        g.mid[1] + g.out[1] * (g.deep + 5 * i),
      ]);
      const eis = old.filter((p) => bare.gates.get('eis')!.land!(...p));
      for (const p of eis) {
        const s = initialState(w, { openGates: [...OPEN], position: p });
        expect([s.player.x, s.player.y], `${seed}: ${key(p)}`).toEqual(w.homes.eis.bed);
      }
      const own: [number, number][] = [...old.filter((p) => !eis.includes(p)), [...mouth], [...w.homes.wolken.bed]];
      expect(own.length).toBeGreaterThan(4);
      for (const p of own) {
        expect(packAt(p, bare.gates, beyondRing, 'wolken'), `${seed}: ${key(p)}`).toBe(true);
        expect(packAt(p, bare.gates, beyondRing, 'hoehle'), `${seed}: ${key(p)}`).toBe(false);
        const s = initialState(w, { openGates: [...OPEN], position: p });
        expect([s.player.x, s.player.y], `${seed}: ${key(p)}`).toEqual(w.homes.wolken.bed);
        // ohne ihr Paket hält der Spielstand die Position, bis es da ist
        expect(initialState(bare, { openGates: [...OPEN], position: p }).held, `${seed}: ${key(p)}`).toEqual(p);
      }
    },
  );
});
