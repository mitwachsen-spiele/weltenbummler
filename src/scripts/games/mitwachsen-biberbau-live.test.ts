// Die Gegend des Biberbaus (#255 X6b, der Geheimort der Wald-Welt an der Stelle weit weg, Plan docs/games/biberbau.md).
// Solange ihr Schalter `BIBERBAU_LIVE` aus ist, ändert sich an der Welt des Kindes nichts: dieselben Abdrücke wie in
// mitwachsen-wolkenschloss-live.test.ts, auch mit dem Paket des Biberbaus in der Liste. Ändert eine Lieferung von X6 sie
// ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit dem Schalter ändert sich draußen nur die Wald-Welt, und dort
// nur die zwei Felder des runden Eingangs am Ufer vor der Biberburg (fest); davor Waldboden, vom Waldbett aus
// erreichbar. Der Bau selbst liegt im Platz weit weg.
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) steht die Tür
// auch ohne den Schalter in ihrer Welt (`TUEREN_LIVE`); die Abdrücke „ohne Schalter“ unten gelten darum wie vor #327 mit
// `withoutTueren` (sonst ändert sich nichts), was die verschlossene Tür ändert, prüft mitwachsen-tueren-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { BIBERBAU_LICHTER, FAR_SLOTS } from '../../data/games/mitwachsen-geheimorte';
import { BIBERBAU_LIVE, insideOn, tryInside, withoutTueren } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import { WALD } from '../../data/games/worlds/wald/mitwachsen-wald';
import {
  BAHN_PACK,
  BIBERBAU_PACK,
  BUILT,
  EISGROTTE_PACK,
  GARTEN_PACK,
  GLUTKUECHE_PACK,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKENSCHLOSS_PACK,
  WOLKEN_PACK,
  printOf,
  reachable,
  seedsFor,
} from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';
import { initialState } from './mitwachsen-state';
import { waldPlan } from './worlds/wald/mitwachsen-wald';
import { EINGANG, EINGANG_CELL } from './worlds/wald/mitwachsen-biberbau-tuer';
import { isTor } from './mitwachsen-inside-tor';
import { ANDENKEN_KETTE, andenkenParts, eingangBodies, eingangOf } from './worlds/wald/mitwachsen-biberbau-tuer-look';

afterEach(() => tryInside('biberbau', false));

const BIBERBAU = REGIONS.find((r) => r.id === 'biberbau') as Region;
const ALL = [
  ...PACKS,
  BAHN_PACK,
  WOLKEN_PACK,
  LAVA_PACK,
  WALD_PACK,
  SAND_PACK,
  PYRAMIDE_PACK,
  GARTEN_PACK,
  EISGROTTE_PACK,
  GLUTKUECHE_PACK,
  WOLKENSCHLOSS_PACK,
  BIBERBAU_PACK,
] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;

describe('Gegend `biberbau` (Geheimort an der Stelle weit weg)', () => {
  it('liegt in der Wald-Welt, weit weg, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(BIBERBAU).toMatchObject({ within: 'wald', inside: 'biberbau', far: 'biberbau', herd: 0, animals: [] });
    expect([BIBERBAU.behind, BIBERBAU.room, roomOf(BIBERBAU)]).toEqual([undefined, undefined, undefined]);
    expect(BIBERBAU_LIVE).toBe(false);
    expect(insideOn('biberbau')).toBe(false);
    expect(gateOfRegion('biberbau')).toBe('wald');
    expect(STAGE_PLACES.find((p) => p.id === 'biberbau')).toMatchObject({ gate: 'wald', minAge: 4 });
    expect(FAR_SLOTS.biberbau.host).toBe('wald');
  });
});

describe('ohne BIBERBAU_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-wolkenschloss-live.test.ts (seit #235 W12 mit der Wasserwelt), hier dazu mit
  // dem Paket des Biberbaus
  it.each([
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 5d07e200)
    [1, '457d093d'],
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher f2833ed9)
    [42, '581ab78a'],
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket des Biberbaus', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...PACKS, BIBERBAU_PACK])))).toBe(print);
  });

  it.each([
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4af8a0dc)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 1a5d9840)
    [7, '982be5fd'],
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 1d28f091)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher c5fa0768)
    [861, 'c18e35b8'],
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher dc3f66af)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 733749a3)
    [367, '37387645'],
  ])('Seed %i mit allen Paketen samt Geheimorten und Biberbau, ganz gebautem Gleis', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, ALL, BUILT)))).toBe(print);
  });

  // die Welt, die das Kind wirklich hat: mit dem Paket des Biberbaus in der Liste dieselben Abdrücke
  const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
  it.each([
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 5e8a9f2a)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 8e5e9242)
    [7, '66665ae9'],
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher cf798f88)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 370f149d)
    [861, 'cb4ad62d'],
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher b0b08978)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 044cb470)
    [367, '4f13030e'],
  ])('Seed %i wie beim Kind auf Stufe 3: alle Pakete samt Wüste und Biberbau, ohne Pyramide', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...CHILD, SAND_PACK, BIBERBAU_PACK], BUILT)))).toBe(print);
  });

  it('wie vor #327 (`withoutTueren`) ohne Schalter kein Eingang, auch mit dem Paket: keine Tür, das Bild zeigt nichts', () => {
    const w = withoutTueren(() => createWorld(1, [WALD_PACK, BIBERBAU_PACK]));
    expect(w.insides?.has('biberbau') ?? false).toBe(false);
    expect(eingangOf(w)).toBeUndefined();
    const s = initialState(w, { openGates: ['wald'], packs: { innen: { wach: ['biberbau'] } } }, 1, 4);
    expect(eingangBodies(s, w, { now: 0, frac: 0, reduced: false, lit: true })).toEqual([]);
  });

  it('seit #327 ohne Schalter: der Eingang steht verschlossen, auch wenn der Spielstand ihn wach nennt; kein Bau', () => {
    const w = createWorld(1, [WALD_PACK, BIBERBAU_PACK]);
    expect(w.insides?.has('biberbau') ?? false).toBe(false);
    expect(eingangOf(w)).toBeDefined();
    const s = initialState(w, { openGates: ['wald'], packs: { innen: { wach: ['biberbau'] } } }, 1, 4);
    expect(w.doors?.get('biberbau')?.open(s.packs, 4)).toBe(false);
    const bodies = eingangBodies(s, w, { now: 0, frac: 0, reduced: false, lit: true });
    // kein Trittstein, kein Wach-Stern; seit #355 dazu das große Damm-Tor
    expect(bodies.filter((b) => !isTor(b)).map((b) => b.id)).toEqual(['wald:biberbau']);
    expect(bodies.some(isTor)).toBe(true);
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

describe('Grundriss: der Eingang am Ufer vor der Biberburg (in jedem Seed gleich)', () => {
  const plan = waldPlan();
  const kind = (u: number, v: number) => plan.get(`${u},${v}`)?.kind;

  it('zwei Felder Waldboden nebeneinander am Ufer, die Burg schräg hinter dem ersten, davor Waldboden', () => {
    expect(EINGANG.gate).toHaveLength(2);
    const [[u0, v0], [u1, v1]] = EINGANG.gate as [[number, number], [number, number]];
    expect([u1 - u0, v1 - v0]).toEqual([1, 0]);
    const [ou, ov] = EINGANG.out;
    for (const [u, v] of EINGANG.gate) {
      expect(kind(u, v), `${u},${v}`).toBe('floor');
      expect(kind(u + ou, v + ov), `vor ${u},${v}`).toBe('floor');
    }
    expect(kind(u0 - ou - 1, v0 - ov)).toBe('burg'); // schräg hinter dem ersten Feld die Biberburg im Teich
    // das Feld gleich vor der Burg (der Platz des ersten Bibers) bleibt frei, links neben dem Eingang
    expect(kind(u0 - 1, v0)).toBe('floor');
    // gleich daneben liegt der Teich: der Eingang ist am Ufer, höchstens zwei Felder vom Wasser
    const nearWater = EINGANG.gate.every(([u, v]) =>
      [-2, -1, 0, 1, 2].some((du) => [-2, -1, 0, 1, 2].some((dv) => kind(u + du, v + dv) === 'water')),
    );
    expect(nearWater).toBe(true);
  });

  it('nicht auf dem Landeplatz, nicht auf Damm oder Weg, kein Baum davor', () => {
    const [ou, ov] = EINGANG.out;
    for (const [u, v] of EINGANG.gate) {
      expect([u, v]).not.toEqual(WALD.orte.anleger);
      for (const k of [kind(u, v), kind(u + ou, v + ov), kind(u + 2 * ou, v + 2 * ov)]) expect(['floor']).toContain(k);
    }
  });
});

describe('mit dem Schalter: der runde Eingang am Ufer, der Bau weit weg', () => {
  it.each([1, 42, 96, 7])('Seed %i: draußen ändern sich nur die zwei Felder des Eingangs; davor Waldboden', (seed) => {
    const before = withoutTueren(() => createWorld(seed, [WALD_PACK])); // wie vor #327: ohne Tür
    tryInside('biberbau');
    const after = createWorld(seed, [WALD_PACK, BIBERBAU_PACK]);
    const bed = after.homes.wald.bed;
    expect(bed).toEqual(before.homes.wald.bed);
    const way = after.insides!.get('biberbau')!;
    expect(way.gate).toHaveLength(2);
    expect(changes(before, after, bed, 60)).toEqual(way.gate.map(key).sort());
    for (const g of way.gate) expect(after.cell(...g)).toMatchObject(EINGANG_CELL);
    // davor Waldboden, vom Waldbett aus zu Fuß erreichbar
    const reach = new Set(reachable(after, ['wald'], after.homes.wald.wake[0]!).map(key));
    for (const p of way.porch) {
      expect(after.cell(...p)).toMatchObject({ solid: false, region: 'wald', h: WALD.floor });
      expect(reach.has(key(p)), key(p)).toBe(true);
    }
    // kein Tier wohnt auf dem Eingang oder davor; beides ist kein Wohnplatz
    const taken = new Set([...way.gate, ...way.porch].map(key));
    for (const s of after.spotsOf('wald')) expect(taken.has(key(s)), `Wohnplatz ${key(s)}`).toBe(false);
    for (const p of after.spawns.values()) expect(taken.has(key(p)), `Tier ${key(p)}`).toBe(false);
    // die Tiere wohnen, wo sie ohne Schalter wohnen (der erste Biber gleich neben seinem Eingang)
    expect([...after.spawns]).toEqual([...before.spawns]);
    // gebaut wird der Bau in seinem Platz, mit dem Blätterbett drinnen
    const a = FAR_SLOTS.biberbau.area;
    const inSlot = ([x, y]: readonly [number, number]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1;
    expect(way.landing.every(inSlot)).toBe(true);
    expect(inSlot(after.homes.biberbau.bed)).toBe(true);
    // das Bild nimmt dieselbe Tür
    expect(eingangOf(after)).toMatchObject({ gate: way.gate, porch: way.porch });
  });

  // in jedem Seed (tiefer Lauf: 1 bis 40, sonst die Stichprobe): Der Wald liegt je Seed anders hinter seinem Gang
  it.each(seedsFor(Array.from({ length: 40 }, (_, i) => i + 1)))('Seed %i: Eingang fest, davor frei', (seed) => {
    tryInside('biberbau');
    const w = createWorld(seed, [WALD_PACK, BIBERBAU_PACK]);
    const e = eingangOf(w)!;
    expect(e.gate).toHaveLength(2);
    e.gate.forEach((g, i) => {
      const p = e.porch[i]!;
      expect(w.cell(...g).solid).toBe(true);
      expect(w.cell(...p).solid).toBe(false);
      expect(Math.abs(g[0] - p[0]) + Math.abs(g[1] - p[1])).toBe(1);
    });
  });

  it('das Bild: schlafend die Kuppel ohne Gold, wach dazu Trittstein und Wach-Stern', () => {
    tryInside('biberbau');
    const w = createWorld(1, [WALD_PACK, BIBERBAU_PACK]);
    const at = { now: 0, frac: 0, reduced: false, lit: true };
    const asleep = eingangBodies(initialState(w, { openGates: ['wald'] }, 1, 4), w, at).filter((b) => !isTor(b));
    expect(asleep.map((b) => b.id)).toEqual(['wald:biberbau']);
    const gold = (parts: readonly (readonly unknown[])[]) => parts.some((p) => p[7] === '#f0a531');
    expect(gold(asleep[0]!.parts)).toBe(false);
    const awake = eingangBodies(
      initialState(w, { openGates: ['wald'], packs: { innen: { wach: ['biberbau'] } } }, 1, 4),
      w,
      at,
    ).filter((b) => !isTor(b)); // seit #355 dazu das große Damm-Tor (eigener Test)
    expect(awake.map((b) => b.id)).toEqual(['wald:biberbau', 'wald:biberbau-tritt', 'wald:biberbau-stern']);
    expect(gold(awake[0]!.parts)).toBe(false);
    expect(gold(awake[1]!.parts)).toBe(true);
    // der Trittstein liegt auf der Reihe davor (eigener Körper, damit 2D ihn nicht mit dem Boden davor zudeckt)
    const way = w.insides!.get('biberbau')!;
    expect(way.porch.map(([, y]) => y)).toContain(awake[1]!.y);
    // der Stern steht über dem Eingang, nicht auf ihm
    expect(awake[2]!.z).toBeGreaterThan(awake[0]!.z + 1.5);
  });
});

describe('Andenken draußen: die Lichterkette über dem runden Eingang (#255 X6d)', () => {
  const GOLDS = ['#ffd45a', '#f0a531', '#b46a0c', '#ffd47e'];
  it('genau eins, kein Tier: erst wenn die Geschichte erzählt ist, schlafend wie wach, sieben warme Lichter', () => {
    tryInside('biberbau');
    const w = createWorld(1, [WALD_PACK, BIBERBAU_PACK]);
    const at = { now: 0, frac: 0, reduced: false, lit: true };
    const s = initialState(w, { openGates: ['wald'] }, 1, 4);
    const kuppel = (packs: Record<string, unknown>) =>
      eingangBodies({ ...s, packs }, w, at).find((b) => b.id === 'wald:biberbau')!;
    const plain = kuppel({});
    const keep = kuppel({ innen: { andenken: ['biberbau'] } });
    const awake = kuppel({ innen: { andenken: ['biberbau'], wach: ['biberbau'] } });
    expect(keep.parts.length - plain.parts.length).toBe(andenkenParts().length);
    expect(awake.parts.length - kuppel({ innen: { wach: ['biberbau'] } }).parts.length).toBe(andenkenParts().length);
    expect(keep.key).not.toBe(plain.key);
    const bulbs = andenkenParts().filter((p) => p[9]?.halo && (BIBERBAU_LICHTER as readonly string[]).includes(p[6]));
    expect(bulbs).toHaveLength(ANDENKEN_KETTE.n);
    for (const p of andenkenParts()) expect(GOLDS).not.toContain(p[6]);
    // das Andenken ist kein eigener Körper und kein Tier, nur Bild an der Kuppel
    expect(
      eingangBodies({ ...s, packs: { innen: { andenken: ['biberbau'] } } }, w, at).filter((b) => !isTor(b)),
    ).toHaveLength(1);
  });
});
