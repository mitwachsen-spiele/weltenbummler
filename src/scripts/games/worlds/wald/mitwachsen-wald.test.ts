// Die gebaute Wald-Welt „Der Baumwald“ (#147, Aufgabe 1 „Gegend, Grundriss und Bäume“, Plan docs/games/waldwelt.md)
// über Seeds, wie die Tests der Lava-Welt: Sie liegt hinter dem Tor im Spechtbaum, der Grundriss (`waldPlan`, geprüft in
// mitwachsen-wald-plan.test.ts) steht so in der Welt, Wasser ist nie begehbar, alles ist vom Bett aus zu Fuß
// erreichbar, ein Waldweg führt vom Gang in den Kessel, das Zuhause liegt im hohlen Baumfuß. Bis Aufgabe 12 nur mit dem
// Schalter (`tryLive('wald')`, hier geblieben wie in den Tests der Lava-Welt); seit der Freischaltung ist `WALD_LIVE` an
// (mitwachsen-wald-live.test.ts). Ganze Welten: im tiefen Lauf Seeds 1–20 (Regel „Welten bauen ~20 Seeds tief“).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WALD, WALD_COLORS } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { WALD_MAP, mapColor } from '../../mitwachsen-map';
import { glimpse } from '../../mitwachsen-dev';
import { kesselPlace, standHeight, stegPlace, type World } from '../../mitwachsen-world';
import { PACK_IDS } from '../../mitwachsen-packs';
import { doorAt, WALD_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { THICKET, cellOf, placeWald, waldPlan, walkable } from './mitwachsen-wald';
import { ORTE_DECOS, orteDeco } from './mitwachsen-wald-orte-look';
import { WALD_DECOS, waldBoxes } from './mitwachsen-wald-look';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const SEEDS = seedsFor(seedRange(1, 20));
const key = (x: number, y: number) => `${x},${y}`;
/** Die Welt eines Seeds mit der Wald-Welt (mit ihrem Paket; bis Aufgabe 12 nur mit Schalter gebaut) */
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, WALD_PACK) as ReturnType<typeof placeWald>;
/** Felder um das Bett (das Zuhause liegt im Raster der Karte, der Grundriss lässt dort Platz) */
const nearBed = (bed: readonly [number, number], x: number, y: number) =>
  Math.hypot(x - bed[0], y - bed[1]) <= WALD.home + 0.5;

describe('Wald-Welt: gebaut hinter dem Tor im Spechtbaum', () => {
  it.each(SEEDS)('Seed %i: Grundriss steht so in der Welt, Bett im hohlen Baumfuß, Gegend `wald`', (seed) => {
    const w = waldWorld(seed);
    const { at, bed } = placeOf(seed);
    expect(w.worlds).toContain('wald');
    expect(w.homes.wald.bed).toEqual(bed);
    expect(w.cell(...bed).deco).toBe('bed');
    expect(w.realm(...bed)).toBe('wald');
    const bad: string[] = [];
    // vor der Mündung führt der Waldweg durch das Dickicht (neben dem Gang mit seiner Ecke auch quer davor)
    const steg = new Set(stegPlace(seed, 'wald').map(([x, y]) => key(x, y)));
    for (const c of waldPlan().values()) {
      const p = at(c.u, c.v);
      if (nearBed(bed, ...p) || steg.has(key(...p))) continue;
      if (doorAt(w, ...p)) continue; // #327: der Eingang zum Biberbau steht von Anfang an (Vater, 28.12.2026)
      const cell = w.cell(...p);
      const kind = cell.ground === 'water' ? 'water' : cell.solid ? 'solid' : 'walk';
      // die Biberburg steht im Teich (Aufgabe 4): fest, darunter Wasser; ein Mast des Seils der Gondel steht fest auf
      // freiem Boden (#168 Aufgabe C2, mitwachsen-gondel-seil.test.ts)
      // ebenso Startbrett und Rinne der Baumrutsche (#168 Aufgabe C4, mitwachsen-rutsche.test.ts)
      const mast = (cell.deco === 'gondelmast' || cell.deco === 'baumrutsche') && walkable(c);
      const want = c.kind === 'water' || c.kind === 'burg' ? 'water' : walkable(c) && !mast ? 'walk' : 'solid';
      if (kind !== want || cell.h !== c.h) bad.push(`${c.u},${c.v}: ${kind} ${cell.h} statt ${want} ${c.h}`);
      if (c.kind === 'tree' && (cell.deco !== 'tree' || cell.tree !== c.tree)) bad.push(`Baum ${c.u},${c.v}`);
    }
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Wasser nie begehbar; vom Bett aus zu Fuß jedes begehbare Feld des Grundrisses und die Mündung',
    (seed) => {
      const w = waldWorld(seed);
      const { at, bed } = placeOf(seed);
      const reach = new Set(reachable(w, [], w.homes.wald.wake[0]!).map(([x, y]) => key(x, y)));
      const bad: string[] = [];
      for (const k of reach) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        if (w.cell(x, y).ground === 'water') bad.push(`auf Wasser ${k}`);
      }
      for (const c of waldPlan().values()) {
        const p = at(c.u, c.v);
        // jedes begehbare Feld außer den Masten des Seils der Gondel (#168 Aufgabe C2): Sie versperren keinen Weg
        // ebenso Startbrett und Rinne der Baumrutsche (#168 Aufgabe C4): Sie stehen abseits der Wege
        const mast = w.cell(...p).deco === 'gondelmast' || w.cell(...p).deco === 'baumrutsche';
        // #327: der Eingang zum Biberbau steht von Anfang an, fest (Vater, 28.12.2026)
        if (walkable(c) && !mast && !doorAt(w, ...p) && !nearBed(bed, ...p) && !reach.has(key(...p)))
          bad.push(`nicht erreicht ${c.u},${c.v}`);
        if (c.kind === 'water' && standHeight(w, ['wald'], ...p) !== null) bad.push(`Stand auf Wasser ${c.u},${c.v}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(reach.has(key(...at(0, -WALD.shape.ry + 1)))).toBe(true); // die Mündung
    },
  );

  it.each(SEEDS)(
    'Seed %i: Zuhause im hohlen Baumfuß: Wiese, Tröge, Höhlung mit Rinde ringsum, vorn offen, auf einem Boden',
    (seed) => {
      const w = waldWorld(seed);
      const home = w.homes.wald;
      const [bx, by] = home.bed;
      const { x0, y0, x1, y1 } = home.shelter;
      const bad: string[] = [];
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const c = w.cell(x, y);
          if (!c.roof || c.solid || c.h !== WALD.floor) bad.push(`Höhlung ${x},${y}`);
        }
      for (let x = x0 - 1; x <= x1 + 1; x++) if (w.cell(x, y0 - 1).deco !== 'baumfuss') bad.push(`Rückwand ${x}`);
      for (let y = y0; y <= y1; y++)
        for (const x of [x0 - 1, x1 + 1]) if (w.cell(x, y).deco !== 'baumfuss') bad.push(`Seite ${x},${y}`);
      expect(w.cell(...home.shelterStem).deco).toBe('baumfuss');
      expect(w.cell(...home.food).deco).toBe('trough');
      expect(w.cell(...home.water).deco).toBe('watertrough');
      // Wiese, Tröge und Höhlung auf einem Boden: alles ums Bett auf Höhe des Waldbodens
      for (let dy = -home.meadow; dy <= home.meadow; dy++)
        for (let dx = -home.meadow; dx <= home.meadow; dx++)
          if (Math.hypot(dx, dy) <= home.meadow && w.cell(bx + dx, by + dy).h !== WALD.floor)
            bad.push(`Höhe ${dx},${dy}`);
      for (const [x, y] of home.wake) if (standHeight(w, [], x, y) === null) bad.push(`Aufwachen ${x},${y}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: ein Waldweg vom Ende des Gangs bis in den Kessel, daneben Dickicht; er gehört zum Wald',
    (seed) => {
      const w = waldWorld(seed);
      const g = w.gates.get('wald')!;
      const end: [number, number] = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const reach = new Set(reachable(w, ['wald'], end).map(([x, y]) => key(x, y)));
      const { at } = placeOf(seed);
      expect(reach.has(key(...at(0, -WALD.shape.ry + 1))), `Seed ${seed}`).toBe(true);
      // jeder Schritt hinter dem Ende des Gangs ist Weg oder Boden des Waldes, nie Landschaft
      const steg = stegPlace(seed, 'wald');
      expect(steg.length, `Seed ${seed}`).toBeGreaterThan(0);
      const bad = steg.filter(([x, y]) => {
        const c = w.cell(x, y);
        return (
          w.realm(x, y) !== 'wald' || c.region !== 'wald' || c.ground !== 'path' || c.solid || !reach.has(key(x, y))
        );
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
      // daneben Dickicht, der Felsring oder der Gang, nie Landschaft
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
          // das Ende des Gangs gehört schon zum Wald (dort wechselt die Tieranzeige)
          const ours = on.has(k) || c.region === 'wald' || c.solid || w.realm(x + dx!, y + dy!) === 'wald';
          return ours ? [] : [`${k} ${c.region}`];
        }),
      );
      expect(beside, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Klangstein des Tors rechts vorn an der Ankunft (wald-offen, Aufgabe 10): fest, in Höhe des Bodens, zu Fuß erreichbar, fern vom Zuhause, nicht im Wasser',
    (seed) => {
      const w = waldWorld(seed);
      const { at } = placeOf(seed);
      const p = w.stones.get('wald-offen');
      expect(p, `Seed ${seed}`).toEqual(at(...WALD.gateStone));
      const [sx, sy] = p!;
      const c = w.cell(sx, sy);
      expect([c.deco, c.story, c.solid, c.h, w.realm(sx, sy)], `Seed ${seed}`).toEqual([
        'klangstein',
        'wald-offen',
        true,
        WALD.floor,
        'wald',
      ]);
      const home = w.homes.wald;
      const reach = new Set(reachable(w, ['wald'], home.wake[0]!).map(([x, y]) => key(x, y)));
      const N4 = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const;
      expect(
        N4.some(([dx, dy]) => reach.has(key(sx + dx, sy + dy))),
        `Seed ${seed}`,
      ).toBe(true);
      expect(Math.hypot(sx - home.bed[0], sy - home.bed[1]), `Seed ${seed}`).toBeGreaterThan(home.meadow + 1);
      expect(
        N4.filter(([dx, dy]) => w.cell(sx + dx, sy + dy).ground === 'water'),
        `Seed ${seed}`,
      ).toEqual([]);
      // nur dieser eine Klangstein in der Wald-Welt
      let stones = 0;
      for (const q of waldPlan().values()) if (w.cell(...at(q.u, q.v)).deco === 'klangstein') stones++;
      expect(stones, `Seed ${seed}`).toBe(1);
    },
  );

  it.each(SEEDS)('Seed %i: Wohnplätze nur auf Waldboden, nie auf Wiese, Weg vom Gang, Station oder Dingen', (seed) => {
    const w = waldWorld(seed);
    const spots = w.spotsOf('wald');
    expect(spots.length).toBeGreaterThan(2500);
    const bad = spots.filter(([x, y]) => {
      const c = w.cell(x, y);
      return c.region !== 'wald' || c.ground === 'water' || !!c.deco || !!c.garden || !!c.roof || c.solid;
    });
    expect(bad, `Seed ${seed}`).toEqual([]);
  });
});

describe('Wald-Welt: Paket und Entwickler-Schalter', () => {
  it('das Paket baut die Welt hinter dem Tor im Spechtbaum, der Entwickler-Schalter holt es und weckt die Figur im Waldbett', () => {
    expect(pack).toMatchObject({ id: 'wald', gate: 'wald' });
    expect(PACK_IDS).toContain('wald');
    expect(glimpse('?entwickler=wald', PACK_IDS)).toEqual({ packs: ['wald'], home: 'wald' });
  });

  it('die Dinge der Wald-Welt: in 2D und 3D dieselben Quader, im eigenen Feld, nie rot', async () => {
    // eine Welt ohne Nachbarn: Der Stamm steht allein (ohne Spechtloch, ohne Krone; die prüft mitwachsen-wald-baum.test.ts)
    const w = { cell: () => ({ h: 1, ground: 'grass', deco: null }), homes: {} } as unknown as World;
    const at = { picked: {}, packs: {} } as never;
    const v3 = await pack.view3d!();
    expect(v3.gate).toBe('wald');
    for (const deco of WALD_DECOS) {
      const c = { h: 1, ground: 'grass', deco, region: 'wald', solid: true, biome: 'wald' } as const;
      const boxes = waldBoxes(w, c, 3, 4)!;
      expect(boxes.length, deco).toBeGreaterThan(0);
      expect(
        boxes.every(([x, y, , wd, d]) => x >= 3 && y >= 4 && x + wd <= 4 && y + d <= 5),
        deco,
      ).toBe(true);
      expect(pack.view?.decos[deco]?.(w, c, 3, 4, at)).toEqual(boxes);
      expect(v3.decos[deco]?.(w, c, 3, 4, at)).toEqual(boxes);
      // kein Rot: in keiner Farbe überwiegt Rot deutlich vor Grün (die Spechtkappe kommt erst mit den Tieren)
      for (const [, , , , , , side, top] of boxes)
        for (const hex of [side, top]) {
          const [r, g] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16)];
          expect(r - g, `${deco} ${hex}`).toBeLessThan(60);
        }
    }
    expect(waldBoxes(w, { h: 1, ground: 'grass', deco: 'rock', region: 'wald', solid: true }, 3, 4)).toBeNull();
  });

  it('jedes Ding im Grundriss wird gezeichnet: was nicht der Kern zeichnet (Felsen, Bäume), hat seine Quader in 2D und 3D', async () => {
    const w = { cell: () => ({ h: 1, ground: 'grass', deco: null }), homes: {} } as unknown as World;
    const v3 = await pack.view3d!();
    // Felsen, Bäume, Beerenbüsche und den Klangstein (Aufgabe 10) zeichnet der Kern wie überall
    const CORE = new Set(['rock', 'tree', 'bush', 'klangstein']);
    const decos = new Set([...waldPlan().values()].map((c) => cellOf(c).deco).filter((d) => d !== null));
    expect(decos).toContain('biberburg');
    expect(decos).toContain('weidenstumpf');
    for (const deco of decos) {
      if (CORE.has(deco)) continue;
      const c = { ...THICKET, deco, region: 'wald' as const };
      expect(pack.view?.decos[deco], deco).toBeDefined();
      expect(v3.decos[deco], deco).toBeDefined();
      if (deco === 'dickicht') continue; // das Dickicht zeichnet mitwachsen-wald-rand-look.ts (eigener Test)
      if ((ORTE_DECOS as readonly string[]).includes(deco)) {
        // die Orte zeichnet mitwachsen-wald-orte-look.ts (Aufgabe 5)
        expect(orteDeco(w, c, 3, 4, {} as never)?.length ?? 0, deco).toBeGreaterThan(0);
        continue;
      }
      expect(WALD_DECOS, deco).toContain(deco);
      expect(waldBoxes(w, c, 3, 4)?.length ?? 0, deco).toBeGreaterThan(0);
    }
  });

  it('Biberburg: ein runder Haufen über ihren 2 × 2 Feldern, der Weidenstumpf öffnet sich zum Bach', () => {
    const [bx, by] = [10, 20];
    const burg = (x: number, y: number) => x >= bx && x < bx + 2 && y >= by && y < by + 2;
    const water = { h: 0, ground: 'water', deco: null };
    const w = {
      cell: (x: number, y: number) =>
        burg(x, y)
          ? { ...water, deco: 'biberburg', solid: true }
          : x === 7
            ? water
            : { h: 1, ground: 'grass', deco: null },
      homes: {},
    } as unknown as World;
    const cell = { h: 0, ground: 'water', deco: 'biberburg', region: 'wald', solid: true, biome: 'wald' } as const;
    // der höchste Teil jedes Viertels liegt an der gemeinsamen Ecke, alles im eigenen Feld
    for (const [x, y] of [
      [bx, by],
      [bx + 1, by],
      [bx, by + 1],
      [bx + 1, by + 1],
    ] as const) {
      const boxes = waldBoxes(w, cell, x, y)!;
      expect(
        boxes.every(([x0, y0, , wd, d]) => x0 >= x && y0 >= y && x0 + wd <= x + 1 + 1e-9 && y0 + d <= y + 1 + 1e-9),
      ).toBe(true);
      const tip = boxes.reduce((a, b) => (b[2] + b[5] > a[2] + a[5] ? b : a));
      const touches = (v: number, lo: number, len: number) => Math.abs(lo - v) < 1e-9 || Math.abs(lo + len - v) < 1e-9;
      expect(touches(bx + 1, tip[0], tip[3]) && touches(by + 1, tip[1], tip[4])).toBe(true);
      expect(tip[2] + tip[5]).toBeGreaterThan(1);
    }
    // Weidenstumpf in x = 8, der Bach in x = 7: die dunkle Öffnung sitzt an der Seite nach -x
    const stump = { h: 1, ground: 'grass', deco: 'weidenstumpf', region: 'wald', solid: true, biome: 'wald' } as const;
    const hole = waldBoxes(w, stump, 8, 4)!.filter((b) => b[6] === WALD_COLORS.hole && b[5] > 0.3);
    expect(hole).toHaveLength(1);
    expect(hole[0]![0]).toBeLessThan(8.2);
  });

  it('Karte (`mapColor`): Rand dunkelgrün wie die Dachplatte des Dickichts, Riesenbaum und Baumfuß in Rinde, nie wie der Waldboden', () => {
    expect(WALD_MAP).toEqual({ thicket: WALD_COLORS.roof[1], bark: WALD_COLORS.bark[1] });
    const kinds = new Map([...waldPlan().values()].map((c) => [c.kind, cellOf(c)]));
    const floor = mapColor(kinds.get('floor')!);
    const fixed = { h: 1, ground: 'grass', region: 'wald', solid: true, biome: 'wald' } as const;
    const seen = {
      rand: mapColor(THICKET),
      stamm: mapColor(kinds.get('trunk')!),
      wurzel: mapColor(kinds.get('root')!),
      baumfuss: mapColor({ ...fixed, deco: 'baumfuss', garden: true }),
    };
    expect(seen).toEqual({
      rand: WALD_MAP.thicket,
      stamm: WALD_MAP.bark,
      wurzel: WALD_MAP.bark,
      baumfuss: WALD_MAP.bark,
    });
    expect(Object.values(seen)).not.toContain(floor);
    // was man betritt, bleibt Boden: der Wurzelbogen wie der Waldboden auf seiner Höhe (am Hügel)
    const arch = kinds.get('arch')!;
    expect(mapColor(arch)).toBe(mapColor({ ...arch, deco: null }));
  });
});
