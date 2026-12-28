// Der gebaute Pilzwald (#298 PZ1 „Grundriss“, Plan docs/games/pilzwelt.md) über Seeds, wie die Tests der Wasserwelt: Er
// liegt hinter dem Pilztor, der Grundriss (`pilzPlan`, geprüft in mitwachsen-pilze-plan.test.ts) steht so in der Welt,
// der Tauteich und der Stiel des Weltenpilzes sind nie begehbar, alles ist vom Bett aus zu Fuß erreichbar, kein Feld
// weiter als 80 Schritte, ein Erdpfad führt vom Gang auf den Vorplatz. Bis PZ15 nur mit dem Schalter
// (`tryLive('pilze')`). Ganze Welten: im tiefen Lauf Seeds 1–20 (Regel „Welten bauen ~20 Seeds tief“), dazu die Seeds,
// in denen der Pilzwald die Grotte am weitesten rückt (309, 729; Messung in PZ0).
// Muster: worlds/wasser/mitwachsen-wasser.test.ts (#235 W1).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { ERDBEER_FRUIT } from '../../../../data/games/mitwachsen-erdbeere';
import { PILZE_MAP, mapColor } from '../../mitwachsen-map';
import { glimpse } from '../../mitwachsen-dev';
import { kesselPlace, standHeight, stegPlace, type World } from '../../mitwachsen-world';
import { PACK_IDS } from '../../mitwachsen-packs';
import { PILZE_PACK, reachable, seedRange, seedsFor, walkSteps, worldOf } from '../../test-worlds';
import { PILZWALL, cellOf, pilzPlan, placePilze, walkable } from './mitwachsen-pilze';
import { PILZE_DECOS, pilzBoxes } from './mitwachsen-pilze-look';
import { pack } from '.';

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));

/** Seeds 1–20 im tiefen Lauf, sonst die üblichen; dazu die Seeds, in denen die Grotte am weitesten rückt (PZ0) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 309, 729])];
const key = (x: number, y: number) => `${x},${y}`;
/** Die Welt eines Seeds mit dem Pilzwald (nur sein Paket; bis PZ15 nur mit Schalter gebaut) */
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, PILZE_PACK) as ReturnType<typeof placePilze>;
/** Felder um das Bett (das Zuhause liegt im Raster der Karte, der Grundriss lässt dort Platz) */
const nearBed = (bed: readonly [number, number], x: number, y: number) =>
  Math.hypot(x - bed[0], y - bed[1]) <= PILZE.home + 0.5;
/** Die Mündung: die erste Reihe der Fläche vor dem Gang */
const MOUTH = [0, PILZE.centre[1] - PILZE.shape.ry + 1] as const;

describe('Pilzwald: gebaut hinter dem Pilztor', () => {
  it.each(SEEDS)('Seed %i: Grundriss steht so in der Welt, Pilzbett am Vorplatz, Gegend `pilze`', (seed) => {
    const w = pilzWorld(seed);
    const { at, bed } = placeOf(seed);
    expect(w.worlds).toContain('pilze');
    expect(w.homes.pilze.bed).toEqual(bed);
    expect(w.cell(...bed).deco).toBe('bed');
    expect(w.realm(...bed)).toBe('pilze');
    const bad: string[] = [];
    const way = new Set(stegPlace(seed, 'pilze').map(([x, y]) => key(x, y)));
    for (const c of pilzPlan().values()) {
      const p = at(c.u, c.v);
      if (nearBed(bed, ...p) || way.has(key(...p))) continue;
      const cell = w.cell(...p);
      const kind = cell.ground === 'water' ? 'water' : cell.solid ? 'solid' : 'walk';
      const want = c.kind === 'water' ? 'water' : walkable(c) ? 'walk' : 'solid';
      if (kind !== want || cell.h !== c.h) bad.push(`${c.u},${c.v}: ${kind} ${cell.h} statt ${want} ${c.h}`);
      if (cell.biome !== 'pilze') bad.push(`${c.u},${c.v}: Biom ${cell.biome}`);
      if (c.kind === 'path' && cell.ground !== 'path') bad.push(`${c.u},${c.v}: Weg aus ${cell.ground}`);
      if (c.kind === 'floor' && cell.ground !== 'moss') bad.push(`${c.u},${c.v}: Moos aus ${cell.ground}`);
    }
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Tauteich und Weltenpilz nie begehbar; vom Bett aus jedes begehbare Feld, höchstens 80 Schritte',
    (seed) => {
      const w = pilzWorld(seed);
      const { at, bed } = placeOf(seed);
      const dist = walkSteps(w, [], w.homes.pilze.wake[0]!);
      const bad: string[] = [];
      let far = 0;
      for (const c of pilzPlan().values()) {
        const p = at(c.u, c.v);
        const n = dist.get(key(...p));
        if (walkable(c) && !nearBed(bed, ...p) && n === undefined) bad.push(`nicht erreicht ${c.u},${c.v}`);
        if (n !== undefined) far = Math.max(far, n);
        if ((c.kind === 'water' || c.kind === 'stem') && standHeight(w, ['pilze'], ...p) !== null)
          bad.push(`Stand auf ${c.kind} ${c.u},${c.v}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(far, `Seed ${seed}`).toBeLessThanOrEqual(80);
      expect(dist.has(key(...at(...MOUTH)))).toBe(true);
    },
  );

  // das Zuhause im Einzelnen (Schirmpilz, Unterstand, Erdbeerbüsche, Pflege) prüft mitwachsen-pilze-home.test.ts (PZ3)
  it.each(SEEDS)('Seed %i: Zuhause am Pilzbett: Moos, Tröge aus Pilzhüten, Schirmpilz, auf einem Boden', (seed) => {
    const w = pilzWorld(seed);
    const home = w.homes.pilze;
    const [bx, by] = home.bed;
    expect(w.cell(...home.food).deco).toBe('huttrog');
    expect(w.cell(...home.water).deco).toBe('hutschale');
    expect(w.cell(...home.shelterStem).deco).toBe('schirmpilz');
    const bad: string[] = [];
    for (let dy = -home.meadow; dy <= home.meadow; dy++)
      for (let dx = -home.meadow; dx <= home.meadow; dx++)
        if (Math.hypot(dx, dy) <= home.meadow && w.cell(bx + dx, by + dy).h !== PILZE.floor)
          bad.push(`Höhe ${dx},${dy}`);
    for (const [x, y] of home.wake) if (standHeight(w, [], x, y) === null) bad.push(`Aufwachen ${x},${y}`);
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: ein Erdpfad vom Ende des Gangs auf den Vorplatz, daneben Pilzwall; er gehört zum Pilzwald',
    (seed) => {
      const w = pilzWorld(seed);
      const g = w.gates.get('pilze')!;
      const end: [number, number] = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const reach = new Set(reachable(w, ['pilze'], end).map(([x, y]) => key(x, y)));
      const { at } = placeOf(seed);
      expect(reach.has(key(...at(...MOUTH))), `Seed ${seed}`).toBe(true);
      const way = stegPlace(seed, 'pilze');
      expect(way.length, `Seed ${seed}`).toBeGreaterThan(0);
      const bad = way.filter(([x, y]) => {
        const c = w.cell(x, y);
        return (
          w.realm(x, y) !== 'pilze' || c.region !== 'pilze' || c.ground !== 'path' || c.solid || !reach.has(key(x, y))
        );
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
      const on = new Set(way.map(([x, y]) => key(x, y)));
      const beside = way.flatMap(([x, y]) =>
        (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const
        ).flatMap(([dx, dy]): string[] => {
          const k = key(x + dx, y + dy);
          const c = w.cell(x + dx, y + dy);
          const ours = on.has(k) || c.region === 'pilze' || c.solid || w.realm(x + dx, y + dy) === 'pilze';
          return ours ? [] : [`${k} ${c.region}`];
        }),
      );
      expect(beside, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Wohnplätze nur auf Moos und Weg, nie im Wasser, auf dem Moos am Bett oder an Dingen',
    (seed) => {
      const w = pilzWorld(seed);
      const spots = w.spotsOf('pilze');
      expect(spots.length).toBeGreaterThan(3000);
      const bad = spots.filter(([x, y]) => {
        const c = w.cell(x, y);
        // die kleinen Pilze (PZ4) liegen flach und begehbar zuletzt auch auf Wohnplätzen, wie die Fülle der Lava-Welt
        const thing = !!c.deco && c.deco !== 'pilzchen';
        return c.region !== 'pilze' || c.ground === 'water' || thing || !!c.garden || c.solid;
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Pilzwald: Paket, Entwickler-Schalter und Bild', () => {
  it('das Paket baut die Welt hinter dem Pilztor, der Entwickler-Schalter holt es und weckt die Figur im Pilzbett', () => {
    expect(pack).toMatchObject({ id: 'pilze', gate: 'pilze' });
    expect('build' in pack && 'place' in pack).toBe(true);
    expect(PACK_IDS).toContain('pilze');
    expect(glimpse('?entwickler=pilze', PACK_IDS)).toEqual({ packs: ['pilze'], home: 'pilze' });
  });

  // den Pilzwall (seit PZ2) prüft worlds/pilze/mitwachsen-pilzwall.test.ts
  it('die Platzhalter des Pilzwalds: in 2D und 3D dieselben Quader, im eigenen Feld, nie rot und nie golden', async () => {
    const w = { cell: () => ({ h: 1, ground: 'moss', deco: null }), homes: {} } as unknown as World;
    const at = { picked: {}, packs: {} } as never;
    const v3 = await pack.view3d!();
    expect([...PILZE_DECOS].sort()).toEqual(['weltenpilz']);
    for (const deco of PILZE_DECOS) {
      const c = { ...PILZWALL, deco };
      const flat = pack.view!.decos[deco]!(w, c, 4, 7, at);
      expect(flat, deco).toEqual(v3.decos[deco]!(w, c, 4, 7, at));
      expect(flat, deco).toEqual(pilzBoxes(c, 4, 7));
      for (const [x, y, , wd, dp, , side, top] of flat!) {
        expect(x >= 4 && x + wd <= 5 && y >= 7 && y + dp <= 8, deco).toBe(true);
        for (const col of [side, top]) {
          const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
          expect(r - Math.max(g, b) < 90, `${deco} ${col}`).toBe(true); // kein Rot
          expect(['#e0b23c', '#ffd98a', '#ffd45a'].includes(col.toLowerCase()), `${deco} ${col}`).toBe(false); // kein Gold
        }
      }
    }
  });

  it('Farben der Karte: Pilzwall im Ton seiner Moosbank, Weltenpilz wie sein Platzhalter oben, Schirmpilz wie sein Hut, Erdbeerbusch wie seine Blätter', () => {
    expect(PILZE_MAP).toEqual({
      wall: PILZE_COLORS.bank[1],
      stem: PILZE_COLORS.stem[1],
      schirm: PILZE_COLORS.schirm.hut[1],
      busch: ERDBEER_FRUIT.blatt[1],
    });
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'beere', h: 1 }))).toBe(PILZE_MAP.busch);
    expect(mapColor(PILZWALL)).toBe(PILZE_MAP.wall);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'stem', h: 1 }))).toBe(PILZE_MAP.stem);
  });
});
