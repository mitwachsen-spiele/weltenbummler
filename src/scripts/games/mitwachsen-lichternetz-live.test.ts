// Die Gegend des Lichternetzes (#255 X7b, der Geheimort der Pilzwelt an der Stelle weit weg, Plan
// docs/games/lichternetz.md). Solange ihr Schalter `LICHTERNETZ_LIVE` aus ist, wird kein Netz gebaut, auch mit dem Paket
// des Lichternetzes in der Liste. Draußen steht seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang
// an sichtbar, noch verschlossen) nur die Hutklappe am Fuß des Weltenpilzes: zwei Felder fest, sonst ändert sich nichts.
// Die Abdrücke wie vor der Klappe prüft `withoutTueren` (dieselben wie in mitwachsen-pilz-live.test.ts), was die
// verschlossene Tür im Ganzen ändert, mitwachsen-tueren-live.test.ts. Mit dem Schalter ändert sich draußen auch nichts
// weiter; das Netz liegt im Platz weit weg.
import { afterEach, describe, expect, it } from 'vitest';
import { HALO_MAX } from '../../lib/games/shade';
import { REGIONS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../data/games/mitwachsen-geheimorte';
import { LICHTERNETZ_LIVE, insideOn, tryInside, withoutTueren } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import { PILZE } from '../../data/games/worlds/pilze/mitwachsen-pilze';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  LICHTERNETZ_PACK,
  PACKS,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  printOf,
  reachable,
  seedsFor,
} from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';
import { initialState } from './mitwachsen-state';
import { pilzPlan } from './worlds/pilze/mitwachsen-pilze';
import { HUTKLAPPE, HUTKLAPPE_CELL } from './worlds/pilze/mitwachsen-lichternetz-tuer';
import {
  HUTKLAPPE_COLORS,
  RING_COLORS,
  hutklappeBodies as hutklappeBodiesAll,
  hutklappeOf,
  ringBodies,
  ringCells,
} from './worlds/pilze/mitwachsen-lichternetz-tuer-look';
import { weltenpilzOf } from './worlds/pilze/mitwachsen-weltenpilz';
import { isTor } from './mitwachsen-inside-tor';

/** Die Körper der kleinen Tür (seit #355 steht dazu das große Tor, `isTor`; geprüft in mitwachsen-tore-gross.test.ts) */
const hutklappeBodies = (...a: Parameters<typeof hutklappeBodiesAll>) =>
  hutklappeBodiesAll(...a).filter((b) => !isTor(b));

afterEach(() => tryInside('lichternetz', false));

const LICHTERNETZ = REGIONS.find((r) => r.id === 'lichternetz') as Region;
/** Die Welt des Kindes samt Wüste, Wasserwelt und Pilzwald, ganz gebautes Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = ['#ffd45a', '#f0a531', '#b46a0c', '#ffd47e'];

describe('Gegend `lichternetz` (Geheimort an der Stelle weit weg)', () => {
  it('liegt im Pilzwald, weit weg, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(LICHTERNETZ).toMatchObject({
      within: 'pilze',
      inside: 'lichternetz',
      far: 'lichternetz',
      herd: 0,
      animals: [],
    });
    expect([LICHTERNETZ.behind, LICHTERNETZ.room, roomOf(LICHTERNETZ)]).toEqual([undefined, undefined, undefined]);
    expect(LICHTERNETZ_LIVE).toBe(false);
    expect(insideOn('lichternetz')).toBe(false);
    expect(gateOfRegion('lichternetz')).toBe('pilze');
    expect(STAGE_PLACES.find((p) => p.id === 'lichternetz')).toMatchObject({ gate: 'pilze', minAge: 4 });
    expect(FAR_SLOTS.lichternetz.host).toBe('pilze');
  });
});

describe('ohne LICHTERNETZ_LIVE: kein Netz, draußen nur die verschlossene Hutklappe (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-pilz-live.test.ts (`PILZ_OHNE_TUEREN`, gemessen vor der Klappe): Das Paket des
  // Lichternetzes in der Liste ändert nichts
  it.each([
    [1, '88fe5e1c'], // #352 F6: der große Pustepilz (vorher 5d812a92); #352 F5: Moosbahn (vorher 18135a3b); #352 F2/F3 (vorher f64e2b3f)
    [309, '9e3a54f2'], // #352 F6 (vorher c4965f4a); #352 F5 (vorher ef665abb); #352 F2/F3 (vorher 8bfd567d)
    [672, '16db29b1'],
  ])('Seed %i mit allen Paketen samt Pilzwald und Lichternetz, wie vor der Klappe (`withoutTueren`)', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...CHILD, LICHTERNETZ_PACK], BUILT)))).toBe(print);
  });

  it.each([1, 309])('Seed %i: mit dem Paket des Lichternetzes dieselbe Welt wie ohne es (mit der Klappe)', (seed) => {
    expect(printOf(createWorld(seed, [...CHILD, LICHTERNETZ_PACK], BUILT))).toBe(
      printOf(createWorld(seed, CHILD, BUILT)),
    );
  });

  it('wie vor #327 (`withoutTueren`) keine Klappe: keine Tür, das Bild zeigt nichts', () => {
    const w = withoutTueren(() => createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]));
    expect(w.insides?.has('lichternetz') ?? false).toBe(false);
    expect(hutklappeOf(w)).toBeUndefined();
    const s = initialState(w, { openGates: ['pilze'], packs: { innen: { wach: ['lichternetz'] } } }, 1, 4);
    expect(hutklappeBodies(s, w, AT)).toEqual([]);
  });

  it('seit #327 ohne Schalter: die Klappe liegt verschlossen, auch wenn der Spielstand sie wach nennt; kein Netz', () => {
    const w = createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]);
    expect(w.insides?.has('lichternetz') ?? false).toBe(false);
    expect(hutklappeOf(w)).toBeDefined();
    const s = initialState(w, { openGates: ['pilze'], packs: { innen: { wach: ['lichternetz'] } } }, 1, 4);
    expect(w.doors?.get('lichternetz')?.open(s.packs, 4)).toBe(false);
    const bodies = hutklappeBodies(s, w, AT);
    expect(bodies.map((b) => b.id)).toEqual(['pilze:hutklappe']); // kein Trittstein, kein Wach-Stern
    // verschlossen: kein Gold, kein Licht unter der Klappe
    const colors = bodies[0]!.parts.flatMap((p) => [p[6], p[7]]);
    for (const c of colors) expect(GOLDS).not.toContain(c);
    expect(colors).not.toContain(HUTKLAPPE_COLORS.glow);
    expect(colors).not.toContain(HUTKLAPPE_COLORS.threadLit);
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

describe('Grundriss: die Hutklappe am Fuß des Weltenpilzes (in jedem Seed gleich)', () => {
  const plan = pilzPlan();
  const kind = (u: number, v: number) => plan.get(`${u},${v}`)?.kind;

  it('zwei Felder auf ihrem Platz nebeneinander, davor der Hauptweg nach Süden', () => {
    expect(HUTKLAPPE.gate).toHaveLength(2);
    const [[u0, v0], [u1, v1]] = HUTKLAPPE.gate as [[number, number], [number, number]];
    expect([u1 - u0, v1 - v0]).toEqual([1, 0]);
    expect([u0, v0]).toEqual(PILZE.places.hutklappe.at);
    const [ou, ov] = HUTKLAPPE.out;
    expect([ou, ov]).toEqual([0, -1]);
    for (const [u, v] of HUTKLAPPE.gate) {
      expect(['floor', 'path'], `${u},${v}`).toContain(kind(u, v));
      expect(kind(u + ou, v + ov), `vor ${u},${v}`).toBe('path'); // der Hauptweg davor
    }
  });
});

describe('ohne Schalter: die Hutklappe im Pilzwald, sonst nichts', () => {
  it.each([1, 7, 42, 2026])('Seed %i: draußen ändern sich nur die zwei Felder der Klappe; davor Weg', (seed) => {
    const before = withoutTueren(() => createWorld(seed, [PILZE_PACK])); // wie vor #327: ohne Tür
    const after = createWorld(seed, [PILZE_PACK, LICHTERNETZ_PACK]);
    const bed = after.homes.pilze.bed;
    expect(bed).toEqual(before.homes.pilze.bed);
    const k = hutklappeOf(after)!;
    expect(k.gate).toHaveLength(2);
    expect(changes(before, after, bed, 70)).toEqual(k.gate.map(key).sort());
    for (const g of k.gate) expect(after.cell(...g)).toMatchObject(HUTKLAPPE_CELL);
    // davor der Hauptweg, vom Pilzbett aus zu Fuß erreichbar
    const reach = new Set(reachable(after, ['pilze'], after.homes.pilze.wake[0]!).map(key));
    for (const p of k.porch) {
      expect(after.cell(...p)).toMatchObject({ solid: false, region: 'pilze', h: PILZE.floor });
      expect(reach.has(key(p)), key(p)).toBe(true);
    }
    // kein Tier wohnt auf der Klappe oder davor; beides ist kein Wohnplatz
    const taken = new Set([...k.gate, ...k.porch].map(key));
    for (const s of after.spotsOf('pilze')) expect(taken.has(key(s)), `Wohnplatz ${key(s)}`).toBe(false);
    for (const p of after.spawns.values()) expect(taken.has(key(p)), `Tier ${key(p)}`).toBe(false);
    // die Tiere wohnen, wo sie ohne die Klappe wohnen
    expect([...after.spawns]).toEqual([...before.spawns]);
  });

  // in jedem Seed (tiefer Lauf: 1 bis 40, sonst die Stichprobe): Der Pilzwald liegt je Seed anders hinter seinem Gang
  it.each(seedsFor(Array.from({ length: 40 }, (_, i) => i + 1)))('Seed %i: Klappe fest, davor frei', (seed) => {
    const w = createWorld(seed, [PILZE_PACK, LICHTERNETZ_PACK]);
    const k = hutklappeOf(w);
    if (!w.worlds.includes('pilze')) return expect(k).toBeUndefined(); // ohne Platz kein Pilzwald, keine Klappe
    expect(k!.gate).toHaveLength(2);
    k!.gate.forEach((g, i) => {
      const p = k!.porch[i]!;
      expect(w.cell(...g).solid).toBe(true);
      expect(w.cell(...p).solid).toBe(false);
      expect(Math.abs(g[0] - p[0]) + Math.abs(g[1] - p[1])).toBe(1);
    });
  });
});

describe('mit dem Schalter: die Klappe, das Netz weit weg', () => {
  it.each([1, 42])(
    'Seed %i: draußen dieselbe Welt wie mit der verschlossenen Klappe; das Netz im Platz weit weg',
    (seed) => {
      const shut = createWorld(seed, [PILZE_PACK, LICHTERNETZ_PACK]);
      tryInside('lichternetz');
      const after = createWorld(seed, [PILZE_PACK, LICHTERNETZ_PACK]);
      const bed = after.homes.pilze.bed;
      expect(changes(shut, after, bed, 70)).toEqual([]);
      const way = after.insides!.get('lichternetz')!;
      expect(way.gate).toEqual(hutklappeOf(shut)!.gate);
      const a = FAR_SLOTS.lichternetz.area;
      const inSlot = ([x, y]: readonly [number, number]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1;
      expect(way.landing.every(inSlot)).toBe(true);
      expect(inSlot(after.homes.lichternetz.bed)).toBe(true);
      expect(after.realm(...after.homes.lichternetz.bed)).toBe('lichternetz');
    },
  );

  it('das Bild: schlafend die Klappe flach ohne Gold, wach gehoben mit Licht, Trittstein und Wach-Stern', () => {
    tryInside('lichternetz');
    const w = createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]);
    const asleep = hutklappeBodies(initialState(w, { openGates: ['pilze'] }, 1, 4), w, AT);
    expect(asleep.map((b) => b.id)).toEqual(['pilze:hutklappe']);
    const gold = (parts: readonly (readonly unknown[])[]) => parts.some((p) => p[7] === '#f0a531');
    expect(gold(asleep[0]!.parts)).toBe(false);
    const awake = hutklappeBodies(
      initialState(w, { openGates: ['pilze'], packs: { innen: { wach: ['lichternetz'] } } }, 1, 4),
      w,
      AT,
    );
    expect(awake.map((b) => b.id)).toEqual(['pilze:hutklappe', 'pilze:hutklappe-tritt', 'pilze:hutklappe-stern']);
    expect(gold(awake[0]!.parts)).toBe(false);
    expect(gold(awake[1]!.parts)).toBe(true);
    expect(awake[0]!.parts.some((p) => p[6] === HUTKLAPPE_COLORS.glow)).toBe(true); // das Netz leuchtet darunter
    expect(awake[0]!.key).not.toBe(asleep[0]!.key);
    // der Trittstein liegt mitten auf den zwei Feldern davor, der Stern über der Klappe
    const way = w.insides!.get('lichternetz')!;
    const [p0, p1] = way.porch as [[number, number], [number, number]];
    expect([awake[1]!.x, awake[1]!.y]).toEqual([(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]);
    expect(awake[2]!.z).toBeGreaterThan(awake[0]!.z + 1.5);
  });

  it('von oben in 2D bleibt die wache Klappe ein flacher Hut wie schlafend, mit Licht; der Körper ist je Welt gemerkt', () => {
    tryInside('lichternetz');
    const w = createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]);
    const top = (parts: readonly (readonly unknown[])[]) =>
      Math.max(...parts.map((p) => (p[2] as number) + (p[5] as number)));
    const zu = initialState(w, { openGates: ['pilze'] }, 1, 4);
    const wach = initialState(w, { openGates: ['pilze'], packs: { innen: { wach: ['lichternetz'] } } }, 1, 4);
    const oben = { ...AT, plan: true };
    const asleep = hutklappeBodies(zu, w, oben)[0]!;
    const awake2d = hutklappeBodies(wach, w, oben)[0]!;
    const awake3d = hutklappeBodies(wach, w, AT)[0]!;
    expect(top(awake2d.parts)).toBeCloseTo(top(asleep.parts), 5); // nicht höher als die schlafende Klappe
    expect(top(awake3d.parts)).toBeGreaterThan(top(asleep.parts) + 0.2); // in 3D hebt sie sich vorn
    expect(awake2d.parts.some((p) => p[6] === HUTKLAPPE_COLORS.glow)).toBe(true);
    expect(awake2d.key).not.toBe(awake3d.key);
    // gemerkt: dasselbe Objekt in jedem Bild, schlafend in 2D und 3D gleich
    expect(hutklappeBodies(wach, w, oben)[0]).toBe(awake2d);
    expect(hutklappeBodies(zu, w, AT)[0]).toBe(asleep);
  });
});

describe('das Andenken: ein Ring leuchtender Fäden im Moos um den Fuß des Weltenpilzes (#255 X7d)', () => {
  const told = { innen: { wach: ['lichternetz'], andenken: ['lichternetz'] } };
  const ids = (bs: readonly { id: string }[]) => bs.map((b) => b.id).filter((id) => id.startsWith('pilze:faden-ring'));

  it('erst nach der Geschichte und nur mit dem Schalter; im Moos rund um den Fuß (Hut und Rampe), nicht auf der Klappe', () => {
    const shut = createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]);
    expect(ringBodies(initialState(shut, { openGates: ['pilze'], packs: told }, 1, 4), shut, AT)).toEqual([]); // ohne Schalter
    tryInside('lichternetz');
    const w = createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]);
    const k = hutklappeOf(w)!;
    const without = initialState(w, { openGates: ['pilze'], packs: { innen: { wach: ['lichternetz'] } } }, 1, 4);
    expect(ids(hutklappeBodiesAll(without, w, AT))).toEqual([]);
    const s = initialState(w, { openGates: ['pilze'], packs: told }, 1, 4);
    expect(ids(hutklappeBodiesAll(s, w, AT))).toEqual(['pilze:faden-ring']); // in 3D ein Körper
    const cells = ringCells(w);
    expect(cells.length).toBeGreaterThan(20); // rundherum, nicht nur ein paar Stücke
    const hut = new Set(weltenpilzOf(w)!.cells.map(key));
    const klappe = new Set([...k.gate, ...k.porch].map(key));
    for (const { at, sides } of cells) {
      expect(w.cell(...at)).toMatchObject({ solid: false, ground: 'moss', region: 'pilze' });
      expect(w.cell(...at).deco ?? null).toBeNull();
      expect(klappe.has(key(at)), key(at)).toBe(false);
      expect(hut.has(key(at))).toBe(false);
      expect(sides.length).toBeGreaterThan(0);
      // jede Seite zeigt zum Fuß: Hut oder Rampe (kein Moos)
      for (const [dx, dy] of sides) {
        const p = [at[0] + dx, at[1] + dy] as const;
        expect(hut.has(key(p)) || w.cell(...p).ground !== 'moss', key(p)).toBe(true);
      }
    }
    // rundherum: auf allen vier Seiten des Huts liegen Fäden
    const mid = weltenpilzOf(w)!.mid;
    const quarter = new Set(
      cells.map(
        ({ at }) => `${Math.sign(Math.round(at[0] + 0.5 - mid[0]))}${Math.sign(Math.round(at[1] + 0.5 - mid[1]))}`,
      ),
    );
    for (const q of ['-1-1', '1-1', '-11', '11']) expect(quarter.has(q), q).toBe(true);
    // von oben in 2D je Feld ein flacher Körper
    const plan = ringBodies(s, w, { ...AT, plan: true });
    expect(plan).toHaveLength(cells.length);
    for (const b of plan) expect(b.flat).toBe(true);
  });

  it('wer zuerst fragt, ist gleich: Der Ring sucht die Klappe selbst und liegt nie auf ihr oder dem Feld davor', () => {
    tryInside('lichternetz');
    const w = createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]);
    const s = initialState(w, { openGates: ['pilze'], packs: told }, 1, 4);
    // zuerst das Bild (wie der Farbtest), dann die Felder: dieselbe gemerkte Liste, ohne Klappe und Feld davor
    const plan = ringBodies(s, w, { ...AT, plan: true });
    const k = hutklappeOf(w)!;
    const klappe = new Set([...k.gate, ...k.porch].map(key));
    expect(plan.length).toBeGreaterThan(0);
    for (const b of plan) expect(klappe.has(key([b.x, b.y])), key([b.x, b.y])).toBe(false);
    expect(ringCells(w).map(({ at }) => key(at))).toEqual(plan.map((b) => key([b.x, b.y])));
  });

  it('tags blass, abends, nachts und im Schlaf leuchtend lila; nie Gold', () => {
    tryInside('lichternetz');
    const w = createWorld(1, [PILZE_PACK, LICHTERNETZ_PACK]);
    const s = { ...initialState(w, { openGates: ['pilze'], packs: told }, 1, 4), sleeping: false }; // wach
    const colors = (bs: readonly { parts: readonly (readonly unknown[])[] }[]) =>
      new Set(bs.flatMap((b) => b.parts.flatMap((p) => [p[6], p[7]])));
    const day = colors(ringBodies(s, w, AT));
    const night = colors(ringBodies(s, w, { ...AT, night: 1 }));
    const evening = colors(ringBodies(s, w, { ...AT, evening: 1 }));
    const asleep = colors(ringBodies({ ...s, sleeping: true }, w, AT));
    expect(day.has(RING_COLORS.day)).toBe(true);
    expect(day.has(RING_COLORS.night)).toBe(false);
    for (const c of [night, evening, asleep]) expect(c.has(RING_COLORS.night)).toBe(true);
    for (const c of [...day, ...night]) expect(GOLDS).not.toContain(c);
    expect(ringBodies(s, w, { ...AT, night: 1 })[0]!.shine).toBe(true);
    // nachts kleine Knoten mit Schein (klein genug für `haloCompact`), tags keine
    const compact = (p: readonly unknown[]) => Math.max(p[3] as number, p[4] as number) <= HALO_MAX;
    const glowing = (b: { parts: readonly (readonly unknown[])[] }[]) =>
      b.flatMap((x) => x.parts).filter((p) => (p[9] as { halo?: boolean } | undefined)?.halo && compact(p));
    expect(glowing(ringBodies(s, w, { ...AT, night: 1 })).length).toBeGreaterThan(5);
    expect(glowing(ringBodies(s, w, AT))).toHaveLength(0);
  });
});
