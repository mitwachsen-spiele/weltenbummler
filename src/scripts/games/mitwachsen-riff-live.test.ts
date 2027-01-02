// Die Gegend des Riffs (#255 X2b, der Geheimort der Wasserwelt an der Stelle weit weg, Plan docs/games/riff.md).
// Solange ihr Schalter `RIFF_LIVE` aus ist, wird kein Riff gebaut, auch mit dem Paket des Riffs in der Liste. Draußen
// steht seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) nur der
// Tauchsteg am Südufer der Bucht vor dem Pfahlhaus: zwei Felder fest, sonst ändert sich nichts. Die Abdrücke wie vor dem
// Steg prüft `withoutTueren` (in mitwachsen-wasser-live.test.ts), was die verschlossene Tür im Ganzen ändert,
// mitwachsen-tueren-live.test.ts, das große Korallentor davor mitwachsen-tore-gross.test.ts. Mit dem Schalter ändert sich
// draußen auch nichts weiter; das Riff liegt im Platz weit weg.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../data/games/mitwachsen-geheimorte';
import { RIFF_LIVE, insideOn, tryInside, withoutTueren } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import { WASSER } from '../../data/games/worlds/wasser/mitwachsen-wasser';
import {
  BAHN_PACK,
  BUILT,
  PACKS,
  RIFF_PACK,
  SAND_PACK,
  WASSER_PACK,
  printOf,
  reachable,
  seedsFor,
} from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';
import { initialState } from './mitwachsen-state';
import { isTor } from './mitwachsen-inside-tor';
import { wasserPlan } from './worlds/wasser/mitwachsen-wasser';
import { TAUCHSTEG, TAUCHSTEG_CELL } from './worlds/wasser/mitwachsen-riff-tuer';
import {
  RIFF_TUER_COLORS,
  tauchstegBodies as tauchstegBodiesAll,
  tauchstegOf,
} from './worlds/wasser/mitwachsen-riff-tuer-look';
import { tretGebiet } from './worlds/wasser/mitwachsen-tretboot-gebiet';

/** Die Körper des Stegs (seit #355 steht dazu das große Tor, `isTor`; geprüft in mitwachsen-tore-gross.test.ts) */
const tauchstegBodies = (...a: Parameters<typeof tauchstegBodiesAll>) =>
  tauchstegBodiesAll(...a).filter((b) => !isTor(b));

afterEach(() => tryInside('riff', false));

const RIFF = REGIONS.find((r) => r.id === 'riff') as Region;
/** Eine kleine Welt des Kindes samt Wüste und Wasserwelt, ganz gebautes Gleis */
const CHILD = [...PACKS, BAHN_PACK, SAND_PACK, WASSER_PACK] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = ['#ffd45a', '#f0a531', '#b46a0c', '#ffd47e'];

describe('Gegend `riff` (Geheimort an der Stelle weit weg)', () => {
  it('liegt in der Wasserwelt, weit weg, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(RIFF).toMatchObject({ within: 'wasser', inside: 'riff', far: 'riff', herd: 0, animals: [] });
    expect([RIFF.behind, RIFF.room, roomOf(RIFF)]).toEqual([undefined, undefined, undefined]);
    expect(RIFF_LIVE).toBe(false);
    expect(insideOn('riff')).toBe(false);
    expect(gateOfRegion('riff')).toBe('wasser');
    expect(STAGE_PLACES.find((p) => p.id === 'riff')).toMatchObject({ gate: 'wasser', minAge: 4 });
    expect(FAR_SLOTS.riff.host).toBe('wasser');
  });
});

describe('ohne RIFF_LIVE: kein Riff, draußen nur der verschlossene Tauchsteg', () => {
  it.each([1, 660])('Seed %i: mit dem Paket des Riffs dieselbe Welt wie ohne es (mit dem Steg)', (seed) => {
    expect(printOf(createWorld(seed, [...CHILD, RIFF_PACK], BUILT))).toBe(printOf(createWorld(seed, CHILD, BUILT)));
  });

  it('wie vor #327 (`withoutTueren`) kein Steg: keine Tür, das Bild zeigt nichts', () => {
    const w = withoutTueren(() => createWorld(1, [WASSER_PACK, RIFF_PACK]));
    expect(w.insides?.has('riff') ?? false).toBe(false);
    expect(tauchstegOf(w)).toBeUndefined();
    const s = initialState(w, { openGates: ['wasser'], packs: { innen: { wach: ['riff'] } } }, 1, 4);
    expect(tauchstegBodiesAll(s, w, AT)).toEqual([]);
  });

  it('seit #327 ohne Schalter: der Steg liegt verschlossen, auch wenn der Spielstand ihn wach nennt; kein Riff', () => {
    const w = createWorld(1, [WASSER_PACK, RIFF_PACK]);
    expect(w.insides?.has('riff') ?? false).toBe(false);
    expect(tauchstegOf(w)).toBeDefined();
    const s = initialState(w, { openGates: ['wasser'], packs: { innen: { wach: ['riff'] } } }, 1, 4);
    expect(w.doors?.get('riff')?.open(s.packs, 4)).toBe(false);
    const bodies = tauchstegBodies(s, w, AT);
    expect(bodies.map((b) => b.id)).toEqual(['wasser:tauchsteg']); // kein Blasenring, kein Trittstein, kein Wach-Stern
    const colors = bodies[0]!.parts.flatMap((p) => [p[6], p[7]]);
    for (const c of colors) expect(GOLDS).not.toContain(c);
    expect(colors).not.toContain(RIFF_TUER_COLORS.blase);
  });
});

/** Felder, die sich zwischen zwei Welten im Umkreis `r` um `at` unterscheiden */
function changes(a: World, b: World, at: readonly [number, number], r: number): string[] {
  const out: string[] = [];
  for (let y = at[1] - r; y <= at[1] + r; y++)
    for (let x = at[0] - r; x <= at[0] + r; x++)
      if (JSON.stringify(a.cell(x, y)) !== JSON.stringify(b.cell(x, y))) out.push(`${x},${y}`);
  return out.sort();
}

describe('Grundriss: der Tauchsteg am Südufer der Bucht (in jedem Seed gleich)', () => {
  const plan = wasserPlan();
  const kind = (u: number, v: number) => plan.get(`${u},${v}`)?.kind;

  it('zwei Felder Wasser nebeneinander, davor Strand nach Süden, gleich rechts vom langen Steg, nah am Bett', () => {
    expect(TAUCHSTEG.gate).toHaveLength(2);
    const [[u0, v0], [u1, v1]] = TAUCHSTEG.gate as [[number, number], [number, number]];
    expect([u1 - u0, v1 - v0]).toEqual([1, 0]);
    expect(TAUCHSTEG.out).toEqual([0, -1]);
    const [ou, ov] = TAUCHSTEG.out;
    for (const [u, v] of TAUCHSTEG.gate) {
      expect(kind(u, v), `${u},${v}`).toBe('water');
      expect(kind(u + ou, v + ov), `vor ${u},${v}`).toBe('floor'); // Strand
    }
    // nicht auf dem langen Steg (dort geht Jonas zum Glasbodenboot), aber gleich daneben
    expect(kind(u0 - 1, v0)).toBe('steg');
    expect(kind(u0 - 2, v0)).toBe('steg');
    // nah am Bett: höchstens 16 Felder quer und nach Norden zusammen
    const [bu, bv] = WASSER.bed;
    expect(Math.abs(u0 - bu) + Math.abs(v0 - bv)).toBeLessThanOrEqual(16);
  });
});

describe('ohne Schalter: der Tauchsteg in der Wasserwelt, sonst nichts', () => {
  it.each([1, 7, 42, 2026])('Seed %i: draußen ändern sich nur die zwei Felder des Stegs; davor Strand', (seed) => {
    const before = withoutTueren(() => createWorld(seed, [WASSER_PACK])); // wie vor #327: ohne Tür
    const after = createWorld(seed, [WASSER_PACK, RIFF_PACK]);
    const bed = after.homes.wasser.bed;
    expect(bed).toEqual(before.homes.wasser.bed);
    const k = tauchstegOf(after)!;
    expect(k.gate).toHaveLength(2);
    expect(changes(before, after, bed, 70)).toEqual(k.gate.map(key).sort());
    for (const g of k.gate) expect({ ...after.cell(...g), note: 0 }).toMatchObject({ ...TAUCHSTEG_CELL, note: 0 });
    // davor Strand, vom Bett aus zu Fuß erreichbar, in wenigen Schritten
    const reach = new Set(reachable(after, ['wasser'], after.homes.wasser.wake[0]!).map(key));
    for (const p of k.porch) {
      expect(after.cell(...p)).toMatchObject({ solid: false, region: 'wasser', h: WASSER.floor });
      expect(reach.has(key(p)), key(p)).toBe(true);
    }
    // kein Tier wohnt auf dem Steg oder davor; beides ist kein Wohnplatz
    const taken = new Set([...k.gate, ...k.porch].map(key));
    for (const s of after.spotsOf('wasser')) expect(taken.has(key(s)), `Wohnplatz ${key(s)}`).toBe(false);
    for (const p of after.spawns.values()) expect(taken.has(key(p)), `Tier ${key(p)}`).toBe(false);
    // die Tiere wohnen, wo sie ohne den Steg wohnen
    expect([...after.spawns]).toEqual([...before.spawns]);
  });

  it.each([1, 7, 42, 2026])(
    'Seed %i: weit weg vom Tretboot Plitsch, seinem Steg, der Durchfahrt unter der Brücke und seinen Bojen',
    (seed) => {
      const w = createWorld(seed, [WASSER_PACK, RIFF_PACK]);
      const before = withoutTueren(() => createWorld(seed, [WASSER_PACK]));
      const k = tauchstegOf(w)!;
      const g = tretGebiet(w)!;
      // das Gebiet des Tretboots ist dasselbe wie ohne den Steg
      const g0 = tretGebiet(before)!;
      expect([...g.cells].sort()).toEqual([...g0.cells].sort());
      expect([...g.steg].sort()).toEqual([...g0.steg].sort());
      expect(g.home).toEqual(g0.home);
      const far = (p: readonly [number, number], q: readonly [number, number]) =>
        Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) >= 4;
      for (const p of [...k.gate, ...k.porch]) {
        for (const c of g.cells)
          expect(far(p, c.split(',').map(Number) as [number, number]), `${key(p)} ${c}`).toBe(true);
        for (const c of g.steg)
          expect(far(p, c.split(',').map(Number) as [number, number]), `${key(p)} ${c}`).toBe(true);
        for (const b of g.buoys) expect(far(p, b), key(p)).toBe(true);
      }
    },
  );

  // in jedem Seed (tiefer Lauf: 1 bis 40, sonst die Stichprobe)
  it.each(seedsFor(Array.from({ length: 40 }, (_, i) => i + 1)))('Seed %i: Steg fest, davor frei', (seed) => {
    const w = createWorld(seed, [WASSER_PACK, RIFF_PACK]);
    const k = tauchstegOf(w);
    if (!w.worlds.includes('wasser')) return expect(k).toBeUndefined();
    expect(k!.gate).toHaveLength(2);
    k!.gate.forEach((g, i) => {
      const p = k!.porch[i]!;
      expect(w.cell(...g).solid).toBe(true);
      expect(w.cell(...p).solid).toBe(false);
      expect(Math.abs(g[0] - p[0]) + Math.abs(g[1] - p[1])).toBe(1);
    });
  });
});

describe('mit dem Schalter: der Steg, das Riff weit weg', () => {
  it.each([1, 42])(
    'Seed %i: draußen dieselbe Welt wie mit dem verschlossenen Steg; das Riff im Platz weit weg',
    (seed) => {
      const shut = createWorld(seed, [WASSER_PACK, RIFF_PACK]);
      tryInside('riff');
      const after = createWorld(seed, [WASSER_PACK, RIFF_PACK]);
      const bed = after.homes.wasser.bed;
      expect(changes(shut, after, bed, 70)).toEqual([]);
      const way = after.insides!.get('riff')!;
      expect(way.gate).toEqual(tauchstegOf(shut)!.gate);
      const a = FAR_SLOTS.riff.area;
      const inSlot = ([x, y]: readonly [number, number]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1;
      expect(way.landing.every(inSlot)).toBe(true);
      expect(after.realm(...way.landing[0]!)).toBe('riff');
      // kein Bett drinnen: geschlafen wird im Pfahlhaus
      expect(after.homes.riff.bed).toEqual(after.homes.wasser.bed);
    },
  );

  it('das Bild: schlafend Planken mit Algen ohne Gold; wach steigt ein Blasenring auf, Trittstein und Wach-Stern', () => {
    tryInside('riff');
    const w = createWorld(1, [WASSER_PACK, RIFF_PACK]);
    const asleep = tauchstegBodies(initialState(w, { openGates: ['wasser'] }, 1, 4), w, AT);
    expect(asleep.map((b) => b.id)).toEqual(['wasser:tauchsteg']);
    const gold = (parts: readonly (readonly unknown[])[]) => parts.some((p) => p[7] === '#f0a531');
    expect(gold(asleep[0]!.parts)).toBe(false);
    const wach = initialState(w, { openGates: ['wasser'], packs: { innen: { wach: ['riff'] } } }, 1, 4);
    const awake = tauchstegBodies(wach, w, AT);
    expect(awake.map((b) => b.id)).toEqual([
      'wasser:tauchsteg',
      'wasser:tauchsteg-blasen',
      'wasser:tauchsteg-tritt',
      'wasser:tauchsteg-stern',
    ]);
    expect(gold(awake[0]!.parts)).toBe(false);
    expect(gold(awake[2]!.parts)).toBe(true);
    expect(awake[1]!.parts.some((p) => p[6] === RIFF_TUER_COLORS.blase)).toBe(true);
    expect(awake[0]!.key).not.toBe(asleep[0]!.key);
    // der Trittstein liegt mitten auf den zwei Feldern davor, der Stern über dem Steg
    const way = w.insides!.get('riff')!;
    const [p0, p1] = way.porch as [[number, number], [number, number]];
    expect([awake[2]!.x, awake[2]!.y]).toEqual([(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]);
    expect(awake[3]!.z).toBeGreaterThan(awake[0]!.z + 1.5);
    // der Blasenring steht still bei reduzierter Bewegung, sonst steigt er
    const still0 = tauchstegBodies(wach, w, { ...AT, reduced: true, now: 0 })[1]!;
    const still1 = tauchstegBodies(wach, w, { ...AT, reduced: true, now: 2000 })[1]!;
    expect(still1.key).toBe(still0.key);
    expect(tauchstegBodies(wach, w, { ...AT, now: 2000 })[1]!.key).not.toBe(still0.key);
  });
});
