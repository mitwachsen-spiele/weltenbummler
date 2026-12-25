// Die gebaute Wüstenwelt „Sandwelt“ (#217, Aufgabe 2 „Grundriss“, Plan docs/games/wuestenwelt.md) über Seeds, wie die
// Tests der Wald-Welt: Sie liegt hinter dem Sandtor, der Grundriss (`sandPlan`, geprüft in mitwachsen-sand-plan.test.ts)
// steht so in der Welt, Wasser, Pyramide und Feuerschalen sind nie begehbar, die Türnische ist frei, alles ist vom
// Zeltbett aus zu Fuß erreichbar, eine Sandspur führt vom Gang in die Wüste. Bis Aufgabe 14 nur mit dem Schalter
// (`tryLive('sand')`). Ganze Welten: im tiefen Lauf Seeds 1–20 (Regel „Welten bauen ~20 Seeds tief“), dazu die drei
// Seeds, die in Aufgabe 0 keinen Platz fanden (140, 320, 628).
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { SAND, SAND_COLORS } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { SAND_MAP, mapColor } from '../../mitwachsen-map';
import { glimpse } from '../../mitwachsen-dev';
import { kesselPlace, standHeight, stegPlace, type World } from '../../mitwachsen-world';
import { PACK_IDS } from '../../mitwachsen-packs';
import { SAND_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { SANDBERG, cellOf, doorSpots, placeSand, sandPlan, walkable } from './mitwachsen-sand';
import { SAND_DECOS, sandBoxes } from './mitwachsen-sand-look';
import { slideCells } from './mitwachsen-sand-rutsche';
import { AROUND, BANK } from './mitwachsen-dattelbahn-place';
import { DUENEN_COLORS } from '../../../../data/games/worlds/sand/mitwachsen-sand-rutsche-model';
import { pack } from '.';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/** Seeds 1–20 im tiefen Lauf, sonst die üblichen; dazu die Seeds ohne Platz aus Aufgabe 0 */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 140, 320, 628])];
const key = (x: number, y: number) => `${x},${y}`;
/** Die Welt eines Seeds mit der Wüste (nur ihr Paket; bis Aufgabe 14 nur mit Schalter gebaut) */
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, SAND_PACK) as ReturnType<typeof placeSand>;
/** Felder um das Zeltbett (das Zuhause liegt im Raster der Karte, der Grundriss lässt dort Platz) */
const nearBed = (bed: readonly [number, number], x: number, y: number) =>
  Math.hypot(x - bed[0], y - bed[1]) <= SAND.home + 0.5;

describe('Wüstenwelt: gebaut hinter dem Sandtor', () => {
  it.each(SEEDS)('Seed %i: Grundriss steht so in der Welt, Zeltbett in der Oase, Gegend `sand`', (seed) => {
    const w = sandWorld(seed);
    const { at, bed } = placeOf(seed);
    expect(w.worlds).toContain('sand');
    expect(w.homes.sand.bed).toEqual(bed);
    expect(w.cell(...bed).deco).toBe('bed');
    expect(w.realm(...bed)).toBe('sand');
    const bad: string[] = [];
    const steg = new Set(stegPlace(seed, 'sand').map(([x, y]) => key(x, y)));
    // die Dünenrutsche (Aufgabe 6) setzt der Bau unter ihren Bogen (geprüft in mitwachsen-sand-rutsche.test.ts)
    const slide = new Set(slideCells(w).map(([x, y]) => key(x, y)));
    expect(slide.size, `Seed ${seed}`).toBeGreaterThan(10);
    for (const c of sandPlan().values()) {
      const p = at(c.u, c.v);
      if (nearBed(bed, ...p) || steg.has(key(...p)) || slide.has(key(...p))) continue;
      const cell = w.cell(...p);
      const kind = cell.ground === 'water' ? 'water' : cell.solid ? 'solid' : 'walk';
      const want = c.kind === 'water' ? 'water' : walkable(c) ? 'walk' : 'solid';
      // das Gleis der Dattelbahn liegt quer durch eine Düne im Sand, daneben ist sie höchstens eine Stufe hoch (#217
      // Review B, ein Durchstich mit Böschung); abgesenkt nur gleich neben dem Gleis (auch schräg), nirgends sonst
      const byTrack = AROUND.some(([dx, dy]) => w.cell(p[0] + dx, p[1] + dy).ride === 'dattelbahn');
      const bank =
        cell.ride !== 'dattelbahn' && byTrack && c.kind === 'dune' && c.h > cell.h && cell.h === SAND.floor + BANK;
      const h = cell.ride === 'dattelbahn' ? Math.min(c.h, SAND.floor) : bank ? cell.h : c.h;
      if (kind !== want || cell.h !== h) bad.push(`${c.u},${c.v}: ${kind} ${cell.h} statt ${want} ${h}`);
      if (cell.biome !== 'sand') bad.push(`${c.u},${c.v}: Biom ${cell.biome}`);
    }
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Wasser, Pyramide und Feuerschalen nie begehbar, die Türnische frei; vom Zeltbett aus jedes begehbare Feld',
    (seed) => {
      const w = sandWorld(seed);
      const { at, bed } = placeOf(seed);
      const reach = new Set(reachable(w, [], w.homes.sand.wake[0]!).map(([x, y]) => key(x, y)));
      const bad: string[] = [];
      for (const c of sandPlan().values()) {
        const p = at(c.u, c.v);
        const cell = w.cell(...p);
        // Startplatz und Rinne der Dünenrutsche sind fest (Aufgabe 6), ihr Kissen begehbar
        const open = walkable(c) && (cell.deco !== 'duenenrutsche' || !cell.solid);
        if (open && !nearBed(bed, ...p) && !reach.has(key(...p))) bad.push(`nicht erreicht ${c.u},${c.v}`);
        if (['water', 'pyramid', 'bowl'].includes(c.kind) && standHeight(w, ['sand'], ...p) !== null)
          bad.push(`Stand auf ${c.kind} ${c.u},${c.v}`);
        if (c.kind === 'pyramid' && (cell.deco !== 'pyramide' || !cell.solid)) bad.push(`Pyramide ${c.u},${c.v}`);
        if (c.kind === 'bowl' && cell.deco !== 'feuerschale') bad.push(`Schale ${c.u},${c.v}`);
      }
      for (const d of doorSpots()) if (!reach.has(key(...at(...d)))) bad.push(`Türnische ${d.join()}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(reach.has(key(...at(0, SAND.centre[1] - SAND.shape.ry + 1)))).toBe(true); // die Mündung
    },
  );

  it.each(SEEDS)('Seed %i: Zuhause in der Oase (seit Aufgabe 3): Wiese, Tröge, Zelt, auf einem Boden', (seed) => {
    const w = sandWorld(seed);
    const home = w.homes.sand;
    const [bx, by] = home.bed;
    expect(w.cell(...home.food).deco).toBe('oasentrog');
    expect(w.cell(...home.water).deco).toBe('oasenbecken');
    expect(w.cell(...home.shelterStem).deco).toBe('zelt');
    const bad: string[] = [];
    for (let dy = -home.meadow; dy <= home.meadow; dy++)
      for (let dx = -home.meadow; dx <= home.meadow; dx++)
        if (Math.hypot(dx, dy) <= home.meadow && w.cell(bx + dx, by + dy).h !== SAND.floor)
          bad.push(`Höhe ${dx},${dy}`);
    for (const [x, y] of home.wake) if (standHeight(w, [], x, y) === null) bad.push(`Aufwachen ${x},${y}`);
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: eine Sandspur vom Ende des Gangs bis in die Wüste, daneben Sandberge; sie gehört zur Wüste',
    (seed) => {
      const w = sandWorld(seed);
      const g = w.gates.get('sand')!;
      const end: [number, number] = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const reach = new Set(reachable(w, ['sand'], end).map(([x, y]) => key(x, y)));
      const { at } = placeOf(seed);
      expect(reach.has(key(...at(0, SAND.centre[1] - SAND.shape.ry + 1))), `Seed ${seed}`).toBe(true);
      const steg = stegPlace(seed, 'sand');
      expect(steg.length, `Seed ${seed}`).toBeGreaterThan(0);
      const bad = steg.filter(([x, y]) => {
        const c = w.cell(x, y);
        return (
          w.realm(x, y) !== 'sand' || c.region !== 'sand' || c.ground !== 'path' || c.solid || !reach.has(key(x, y))
        );
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
      const on = new Set(steg.map(([x, y]) => key(x, y)));
      const beside = steg.flatMap(([x, y]) =>
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].flatMap(([dx, dy]): string[] => {
          const k = key(x + dx!, y + dy!);
          const c = w.cell(x + dx!, y + dy!);
          const ours = on.has(k) || c.region === 'sand' || c.solid || w.realm(x + dx!, y + dy!) === 'sand';
          return ours ? [] : [`${k} ${c.region}`];
        }),
      );
      expect(beside, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)('Seed %i: Wohnplätze nur auf Sand, nie auf Wiese, Weg vom Gang, Halten oder Dingen', (seed) => {
    const w = sandWorld(seed);
    const spots = w.spotsOf('sand');
    expect(spots.length).toBeGreaterThan(2500);
    const bad = spots.filter(([x, y]) => {
      const c = w.cell(x, y);
      return c.region !== 'sand' || c.ground === 'water' || !!c.deco || !!c.garden || c.solid;
    });
    expect(bad, `Seed ${seed}`).toEqual([]);
  });
});

describe('Wüstenwelt: Paket, Entwickler-Schalter und Bild', () => {
  it('das Paket baut die Welt hinter dem Sandtor, der Entwickler-Schalter holt es und weckt die Figur im Zeltbett', () => {
    expect(pack).toMatchObject({ id: 'sand', gate: 'sand' });
    expect(PACK_IDS).toContain('sand');
    expect(glimpse('?entwickler=sand', PACK_IDS)).toEqual({ packs: ['sand'], home: 'sand' });
  });

  // die Pyramide (Aufgabe 11) zeichnet 2D je Reihe als großes Ding, 3D je Feld: geprüft in mitwachsen-sand-pyramide.test.ts
  it('die Dinge der Wüste (Sandberge, Feuerschalen, Felsen): in 2D und 3D dieselben Quader, im eigenen Feld, nie rot und nie golden', async () => {
    const w = {
      cell: () => ({ h: 1, ground: 'sand', deco: null }),
      realm: () => 'sand',
      homes: {},
    } as unknown as World;
    const at = { picked: {}, packs: {} } as never;
    const v3 = await pack.view3d!();
    expect(SAND_DECOS.sort()).toEqual([
      'feuerschale',
      'katzensockel',
      'pyramide',
      'pyramidenplatte',
      'pyramidentreppe',
      'sandberg',
      'sandfels',
    ]);
    // Pyramide und Eingang (Aufgabe 11c) zeichnet 2D je Reihe, 3D je Feld (mitwachsen-sand-eingang.test.ts)
    const WIDE = ['pyramide', 'pyramidenplatte', 'pyramidentreppe', 'katzensockel'];
    for (const deco of SAND_DECOS.filter((d) => !WIDE.includes(d))) {
      const c = { ...SANDBERG, deco };
      const flat = pack.view!.decos[deco]!(w, c, 4, 7, at);
      expect(flat, deco).toEqual(v3.decos[deco]!(w, c, 4, 7, at));
      expect(flat, deco).toEqual(sandBoxes(w, c, 4, 7));
      for (const [x, y, , wd, dp, , side, top] of flat!) {
        expect(x >= 4 && x + wd <= 5 && y >= 7 && y + dp <= 8, deco).toBe(true);
        for (const col of [side, top]) {
          const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
          expect(r - Math.max(g, b) < 90, `${deco} ${col}`).toBe(true); // kein Rot
          expect(col.toLowerCase() === '#e0b23c' || col.toLowerCase() === '#ffd98a', `${deco} ${col}`).toBe(false); // kein Gold
        }
      }
    }
  });

  it('Farben der Karte: Pyramide, Feuerschalen und Felsen wie oben im Bild, Sandberge im Ton ihres Saums am Fuß', () => {
    expect(SAND_MAP).toEqual({
      berg: SAND_COLORS.bergFuss[1],
      pyramid: SAND_COLORS.pyramid[1],
      bowl: SAND_COLORS.bowl[1],
      rock: SAND_COLORS.rock[1],
      zelt: SAND_COLORS.zeltApricot[1], // die Oase (Aufgabe 3)
      palm: SAND_COLORS.wedel[0],
      well: SAND_COLORS.brunnenStein[0],
      ton: SAND_COLORS.ton[0], // Klangkrüge und Sandburg (Aufgabe 5)
      bau: SAND_COLORS.bau[0], // Erdmännchenbau
      rutsche: DUENEN_COLORS.wall[0], // Dünenrutsche (Aufgabe 6)
      plate: ACTION_GOLD, // die goldene Pyramidenplatte (Aufgabe 11c): Gold heißt Aktion
    });
    expect(mapColor(SANDBERG)).toBe(SAND_MAP.berg);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'pyramid', h: 1 }))).toBe(SAND_MAP.pyramid);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'bowl', h: 1 }))).toBe(SAND_MAP.bowl);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'rock', h: 1 }))).toBe(SAND_MAP.rock);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'palm', h: 1 }))).toBe(SAND_MAP.palm);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'cactus', h: 1 }))).toBe(SAND_MAP.palm);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'well', h: 1 }))).toBe(SAND_MAP.well);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'jug', h: 1 }))).toBe(SAND_MAP.ton);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'castle', h: 1 }))).toBe(SAND_MAP.ton);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'garden', h: 1 }))).toBe(SAND_MAP.palm);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'burrow', h: 1 }))).toBe(SAND_MAP.bau);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'dune', h: 2, stair: true }))).toBe(SAND_MAP.well); // Treppe zur Rutsche
    // Aufgabe 11c: Treppe vor der Tür wie heller Sandstein, die Platte golden, die Sockel der Katzen wie die Pyramide
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'plaza', h: 1, step: 2 }))).toBe(SAND_MAP.well);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'plaza', h: 1, plate: true }))).toBe(SAND_MAP.plate);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'socle', h: 1 }))).toBe(SAND_MAP.pyramid);
    expect(mapColor({ ...SANDBERG, deco: 'duenenrutsche' })).toBe(SAND_MAP.rutsche);
  });
});
