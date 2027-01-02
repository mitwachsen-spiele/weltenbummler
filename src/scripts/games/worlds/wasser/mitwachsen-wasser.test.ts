// Die gebaute Wasserwelt (#235 W1 „Grundriss“, Plan docs/games/wasserwelt.md) über Seeds, wie die Tests der Wüste: Sie
// liegt hinter dem Muscheltor, der Grundriss (`wasserPlan`, geprüft in mitwachsen-wasser-plan.test.ts) steht so in der
// Welt, Wasser und der Sockel des Leuchtturms sind nie begehbar, alles ist vom Bett aus zu Fuß erreichbar (auch die
// Insel, über die Brücke), kein Feld weiter als 80 Schritte, ein Sandweg führt vom Gang an den Strand. Bis W12 nur mit
// dem Schalter (`tryLive('wasser')`). Ganze Welten: im tiefen Lauf Seeds 1–20 (Regel „Welten bauen ~20 Seeds tief“),
// dazu die vier Seeds, die in W0 keinen Platz fanden oder der Grotte keinen ließen (209, 745, 851, 660).
// Muster: worlds/sand/mitwachsen-sand.test.ts (#217 Aufgabe 2).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { RUN_X, WASSER, WASSER_COLORS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { WASSER_MAP, mapColor } from '../../mitwachsen-map';
import { glimpse } from '../../mitwachsen-dev';
import { kesselPlace, standHeight, stegPlace, type World } from '../../mitwachsen-world';
import { PACK_IDS } from '../../mitwachsen-packs';
import { WASSER_PACK, reachable, seedRange, seedsFor, walkSteps, worldOf } from '../../test-worlds';
import { RIFF, cellOf, islandAt, placeWasser, wasserPlan, walkable } from './mitwachsen-wasser';
import { TAUCHSTEG } from './mitwachsen-riff-tuer';
import { WASSER_DECOS, wasserBoxes } from './mitwachsen-wasser-look';
import { MUSCHEL_DECOS } from './mitwachsen-wasser-rutsche-look';
import { pack } from '.';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

/** Seeds 1–20 im tiefen Lauf, sonst die üblichen; dazu die Seeds ohne Platz und die Grotte ohne Platz aus W0 */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 209, 745, 851, 660])];
const key = (x: number, y: number) => `${x},${y}`;
/** Dinge der Muschelrutsche (W7) */
const SLIDE: ReadonlySet<string> = new Set(MUSCHEL_DECOS);
/** Die Welt eines Seeds mit der Wasserwelt (nur ihr Paket; bis W12 nur mit Schalter gebaut) */
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, WASSER_PACK) as ReturnType<typeof placeWasser>;
/** Felder um das Bett (das Zuhause liegt im Raster der Karte, der Grundriss lässt dort Platz) */
const nearBed = (bed: readonly [number, number], x: number, y: number) =>
  Math.hypot(x - bed[0], y - bed[1]) <= WASSER.home + 0.5;
/** Die Mündung: die erste Reihe der Fläche vor dem Gang */
const MOUTH = [0, WASSER.centre[1] - WASSER.shape.ry + 1] as const;

describe('Wasserwelt: gebaut hinter dem Muscheltor', () => {
  it.each(SEEDS)('Seed %i: Grundriss steht so in der Welt, Bett am Pfahlhaus, Gegend `wasser`', (seed) => {
    const w = wasserWorld(seed);
    const { at, bed } = placeOf(seed);
    expect(w.worlds).toContain('wasser');
    expect(w.homes.wasser.bed).toEqual(bed);
    expect(w.cell(...bed).deco).toBe('bed');
    expect(w.realm(...bed)).toBe('wasser');
    const bad: string[] = [];
    const way = new Set(stegPlace(seed, 'wasser').map(([x, y]) => key(x, y)));
    for (const c of wasserPlan().values()) {
      const p = at(c.u, c.v);
      if (nearBed(bed, ...p) || way.has(key(...p))) continue;
      // der Tauchsteg zum Riff (#255 X2b) legt zwei feste Planken aufs Wasser: geprüft in mitwachsen-riff-live.test.ts
      if (TAUCHSTEG.gate.some(([u, v]) => u === c.u && v === c.v)) continue;
      const cell = w.cell(...p);
      // die Muschelrutsche (W7) setzt Fels, Rinne, Treppe und Becken auf den Strand: geprüft in mitwachsen-wasser-rutsche.test.ts
      if (SLIDE.has(cell.deco ?? '')) continue;
      const kind = cell.ground === 'water' ? 'water' : cell.solid ? 'solid' : 'walk';
      const want = c.kind === 'water' ? 'water' : walkable(c) ? 'walk' : 'solid';
      if (kind !== want || cell.h !== c.h) bad.push(`${c.u},${c.v}: ${kind} ${cell.h} statt ${want} ${c.h}`);
      if (cell.biome !== 'wasser') bad.push(`${c.u},${c.v}: Biom ${cell.biome}`);
    }
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Wasser und Leuchtturm nie begehbar; vom Bett aus jedes begehbare Feld, auch die Insel, höchstens 80 Schritte',
    (seed) => {
      const w = wasserWorld(seed);
      const { at, bed } = placeOf(seed);
      const dist = walkSteps(w, [], w.homes.wasser.wake[0]!);
      const bad: string[] = [];
      let far = 0;
      for (const c of wasserPlan().values()) {
        const p = at(c.u, c.v);
        const n = dist.get(key(...p));
        const slid = w.cell(...p).solid && SLIDE.has(w.cell(...p).deco ?? ''); // Fels und Rinne der Muschelrutsche (W7)
        if (walkable(c) && !slid && !nearBed(bed, ...p) && n === undefined) bad.push(`nicht erreicht ${c.u},${c.v}`);
        if (n !== undefined) far = Math.max(far, n);
        if ((c.kind === 'water' || c.kind === 'tower') && standHeight(w, ['wasser'], ...p) !== null)
          bad.push(`Stand auf ${c.kind} ${c.u},${c.v}`);
        if (c.kind === 'steg' && w.cell(...p).deco !== 'steg') bad.push(`Steg ${c.u},${c.v}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(far, `Seed ${seed}`).toBeLessThanOrEqual(80);
      expect(dist.has(key(...at(...MOUTH)))).toBe(true);
      expect(dist.has(key(...(at(...WASSER.island.at).map((n, i) => n + (i ? 2 : 0)) as [number, number])))).toBe(true);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Zuhause im Pfahlhaus (seit W4): Wiese, Tröge aus Treibholz, Rückwand, auf einem Boden',
    (seed) => {
      const w = wasserWorld(seed);
      const home = w.homes.wasser;
      const [bx, by] = home.bed;
      expect(w.cell(...home.food).deco).toBe('treibholztrog');
      expect(w.cell(...home.water).deco).toBe('treibholzwanne');
      expect(w.cell(...home.shelterStem).deco).toBe('pfahlhaus');
      const bad: string[] = [];
      for (let dy = -home.meadow; dy <= home.meadow; dy++)
        for (let dx = -home.meadow; dx <= home.meadow; dx++)
          if (Math.hypot(dx, dy) <= home.meadow && w.cell(bx + dx, by + dy).h !== WASSER.floor)
            bad.push(`Höhe ${dx},${dy}`);
      for (const [x, y] of home.wake) if (standHeight(w, [], x, y) === null) bad.push(`Aufwachen ${x},${y}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: ein Sandweg vom Ende des Gangs an den Strand, daneben Riff; er gehört zur Wasserwelt',
    (seed) => {
      const w = wasserWorld(seed);
      const g = w.gates.get('wasser')!;
      const end: [number, number] = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const reach = new Set(reachable(w, ['wasser'], end).map(([x, y]) => key(x, y)));
      const { at } = placeOf(seed);
      expect(reach.has(key(...at(...MOUTH))), `Seed ${seed}`).toBe(true);
      const way = stegPlace(seed, 'wasser');
      expect(way.length, `Seed ${seed}`).toBeGreaterThan(0);
      const bad = way.filter(([x, y]) => {
        const c = w.cell(x, y);
        return (
          w.realm(x, y) !== 'wasser' || c.region !== 'wasser' || c.ground !== 'sand' || c.solid || !reach.has(key(x, y))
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
          const ours = on.has(k) || c.region === 'wasser' || c.solid || w.realm(x + dx, y + dy) === 'wasser';
          return ours ? [] : [`${k} ${c.region}`];
        }),
      );
      expect(beside, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Wohnplätze nur auf dem Land, nie auf Wiese am Bett, Weg vom Gang, Stegen oder Dingen',
    (seed) => {
      const w = wasserWorld(seed);
      const spots = w.spotsOf('wasser');
      // seit W7 etwas weniger (2 348 in Seed 1): Fels, Rinne, Treppe und Becken der Muschelrutsche sind keine Wohnplätze
      expect(spots.length).toBeGreaterThan(2300);
      const bad = spots.filter(([x, y]) => {
        const c = w.cell(x, y);
        return c.region !== 'wasser' || c.ground === 'water' || !!c.deco || !!c.garden || c.solid;
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
      // auch auf der Insel wohnen später Tiere (Möwe am Leuchtturm, W5)
      const { at } = placeOf(seed);
      const isle = new Set(
        [...wasserPlan().values()]
          .filter((c) => c.kind === 'floor' && islandAt(c.u, c.v))
          .map((c) => key(...at(c.u, c.v))),
      );
      expect(spots.some(([x, y]) => isle.has(key(x, y)))).toBe(true);
    },
  );
});

describe('Wasserwelt: Paket, Entwickler-Schalter und Bild', () => {
  it('das Paket baut die Welt hinter dem Muscheltor, der Entwickler-Schalter holt es und weckt die Figur am Pfahlhaus', () => {
    expect(pack).toMatchObject({ id: 'wasser', gate: 'wasser' });
    expect('build' in pack && 'place' in pack).toBe(true);
    expect(PACK_IDS).toContain('wasser');
    expect(glimpse('?entwickler=wasser', PACK_IDS)).toEqual({ packs: ['wasser'], home: 'wasser' });
  });

  it('die Platzhalter der Wasserwelt: in 2D und 3D dieselben Quader, im eigenen Feld, nie rot und nie golden', async () => {
    const w = { cell: () => ({ h: 1, ground: 'sand', deco: null }), homes: {} } as unknown as World;
    const at = { picked: {}, packs: {} } as never;
    const v3 = await pack.view3d!();
    expect([...WASSER_DECOS].sort()).toEqual(['leuchtturm', 'planke', 'steg']); // das Riff: mitwachsen-wasser-riff.test.ts
    for (const deco of WASSER_DECOS) {
      const c = { ...RIFF, deco };
      const flat = pack.view!.decos[deco]!(w, c, 4, 7, at);
      expect(flat, deco).toEqual(v3.decos[deco]!(w, c, 4, 7, at));
      expect(flat, deco).toEqual(wasserBoxes(c, 4, 7));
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

  // Seed 1: der Gang zeigt in der Karte nach Norden oder Süden, Seed 16 nach Osten oder Westen (gedreht); gemessen
  it.each([1, 16])(
    'Seed %i: Bretter der Stege und der Brücke liegen quer zur Laufrichtung, auch wenn der Gang gedreht ist',
    (seed) => {
      const w = wasserWorld(seed);
      const { at } = placeOf(seed);
      const turned = at(0, 1)[0] !== at(0, 0)[0]; // nach Norden im Grundriss ist in der Karte längs x
      expect(turned).toBe(seed === 16);
      const bad: string[] = [];
      const runs = new Set<string>();
      for (const c of wasserPlan().values()) {
        if (c.kind !== 'steg' && c.kind !== 'bridge') continue;
        const { x0, y0, x1, y1 } = c.kind === 'bridge' ? WASSER.bridge : WASSER.stegs[c.steg!];
        const alongV = y1 - y0 > x1 - x0; // Laufrichtung im Grundriss: die lange Seite
        const cell = w.cell(...at(c.u, c.v));
        const runX = ((cell.note ?? 0) & RUN_X) > 0;
        if (runX !== (alongV === turned)) bad.push(`${c.kind} ${c.steg ?? ''} ${c.u},${c.v}`);
        runs.add(`${c.steg ?? 'brücke'} ${runX}`);
        // die zwei Bretter: lang quer zur Laufrichtung (längs x gelaufen: schmal in x, lang in y)
        // nur die Bretter oben (im Bogen der Brücke liegen darunter noch Wasser und Platte, #336 R3a)
        for (const [, , z, wd, dp] of wasserBoxes(cell, 0, 0)!)
          if (z === cell.h && runX !== wd < dp) bad.push(`Brett ${c.u},${c.v}`);
      }
      expect(bad).toEqual([]);
      // beide Richtungen kommen vor: Insel- und Buchtsteg laufen quer zu langem Steg, Tauchsteg und Brücke
      expect(new Set([...runs].map((r) => r.split(' ')[1])).size).toBe(2);
    },
  );

  it('Farben der Karte: Riff im Ton seines nassen Fußes (W2), Planken und Leuchtturm wie ihre Platzhalter oben, Pfahlhaus und Kokospalmen (W4)', () => {
    expect(WASSER_MAP).toEqual({
      riff: WASSER_COLORS.riffNass[1],
      planks: WASSER_COLORS.planks[1],
      tower: WASSER_COLORS.tower[1],
      schilf: WASSER_COLORS.schilf[1],
      palm: WASSER_COLORS.wedel[0],
      // die Muschelrutsche (W7), gleich ihren Farben: mitwachsen-wasser-rutsche.test.ts
      rutsche: WASSER_MAP.rutsche,
      fels: WASSER_MAP.fels,
      stufe: WASSER_MAP.stufe,
      becken: WASSER_MAP.becken,
    });
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'palm', h: 1, ground: 'sand' }))).toBe(WASSER_MAP.palm);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'water', h: 0, grass: true }))).toBe(
      mapColor(cellOf({ u: 0, v: 0, kind: 'water', h: 0 })),
    ); // Seegras: Wasser
    expect(mapColor(RIFF)).toBe(WASSER_MAP.riff);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'steg', h: 1, steg: 'lang' }))).toBe(WASSER_MAP.planks);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'bridge', h: 1 }))).toBe(WASSER_MAP.planks);
    expect(mapColor(cellOf({ u: 0, v: 0, kind: 'tower', h: 1 }))).toBe(WASSER_MAP.tower);
  });
});
