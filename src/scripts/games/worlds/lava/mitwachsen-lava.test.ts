// Die gebaute Lava-Welt (#96, Aufgabe 1 „Grundriss“, Plan docs/games/lavawelt.md) über Seeds, wie die Tests der
// Wolkenwelt: Sie liegt hinter dem Lavator, der Grundriss (`lavaPlan`, geprüft in mitwachsen-lava-plan.test.ts) steht so
// in der Welt, Lava ist nie begehbar, alles ist vom Bett und von der Mündung aus zu Fuß erreichbar, der Ring des
// Stapftopfs ist frei, Lava und Klippen antworten als Rand `lava`, das Vorfeld des Lavators hält Platz für die
// Plattenreihe frei. Nur mit dem Schalter (`tryLive('lava')`); ohne ihn bleibt die Welt des Kindes, wie sie ist
// (mitwachsen-lava-live.test.ts). Ganze Welten: im tiefen Lauf Seeds 1–20 (Regel „Welten bauen ~20 Seeds tief“).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { keyInPlay } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { THEME_COLORS } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { edgeOf } from '../../mitwachsen-edge';
import { glimpse } from '../../mitwachsen-dev';
import { kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { lavaRow } from '../../mitwachsen-apron';
import { PACK_IDS } from '../../mitwachsen-packs';
import { EIS_PACK, LAVA_PACK, PACKS, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lanePath, lavaPlan, onStegOf, placeLava } from './mitwachsen-lava';
import { organSpots } from './mitwachsen-lava-spielorte-place';
import { glutBox, glutTop, knobBoxes } from './mitwachsen-lava-look';
import { FLAT_DECOS } from './mitwachsen-lava-fill';
import { pack } from '.';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
const key = (x: number, y: number) => `${x},${y}`;
const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
/** Die Welt eines Seeds mit Eis-Welt und Lava-Welt (nur mit Schalter gebaut: `beforeAll`) */
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, LAVA_PACK) as ReturnType<typeof placeLava>;
/** Die Säulen der Säulenorgel [quer, vom Tor weg]: Der Bau setzt sie über den Grundriss (Aufgabe 10) */
const ORGAN = new Set(organSpots().steps.map((s) => `${s.at[0]},${s.at[1]}`));

describe('Lava-Welt: gebaut hinter dem Lavator', () => {
  it.each(SEEDS)('Seed %i: Grundriss steht so in der Welt, Bett im Dampftal, Gegend `lava`', (seed) => {
    const w = lavaWorld(seed);
    const { at, bed } = placeOf(seed);
    const onSteg = onStegOf(placeOf(seed));
    expect(w.worlds).toContain('lava');
    expect(w.homes.lava.bed).toEqual(bed);
    expect(w.cell(...bed).deco).toBe('bed');
    expect(w.realm(...bed)).toBe('lava');
    const bad: string[] = [];
    const home = new Set<string>();
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) home.add(key(bed[0] + dx, bed[1] + dy));
    for (const c of lavaPlan().values()) {
      const p = at(c.u, c.o);
      if (home.has(key(...p)) || onSteg(c.u, c.o)) continue; // das Zuhause liegt im Raster der Karte
      if (ORGAN.has(`${c.u},${c.o}`)) continue; // die Säulen der Orgel stehen höher (Aufgabe 10, eigener Test)
      const cell = w.cell(...p);
      const kind =
        cell.ground === 'lava'
          ? 'lava'
          : cell.deco === 'lavaknob'
            ? 'knob'
            : cell.region === 'border'
              ? 'cliff'
              : 'walk';
      const want = c.kind === 'lava' || c.kind === 'knob' || c.kind === 'cliff' ? c.kind : 'walk';
      if (kind !== want || (want !== 'cliff' && cell.h !== c.h))
        bad.push(`${c.u},${c.o}: ${kind} ${cell.h} statt ${want} ${c.h}`);
    }
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Lava nie begehbar; vom Bett aus zu Fuß jede Gegend, jeder Platz, die Mündung, der ganze Ring',
    (seed) => {
      const w = lavaWorld(seed);
      const { at, bed } = placeOf(seed);
      const reach = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(([x, y]) => key(x, y)));
      const bad: string[] = [];
      for (const k of reach) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        if (w.cell(x, y).ground === 'lava') bad.push(`auf Lava ${k}`);
      }
      for (const [name, [u, o]] of [
        ['Mündung', [0, 1]],
        ['Bucht', LAVA.zones.bucht.at],
        ['Insel', LAVA.lake.at],
        ['Gipfel', LAVA.zones.terrassen.at],
        ['Säulenfeld', LAVA.zones.saeulen.at],
        ['Drehkran', LAVA.crane.halt], // sein Halt (der Mast ist fest, Aufgabe 8)
        ['Ballon', LAVA.balloon.at],
      ] as const)
        if (!reach.has(key(...at(u, o)))) bad.push(name);
      for (const [u, o] of lanePath()) if (!reach.has(key(...at(u, o)))) bad.push(`Ring ${u},${o}`);
      // jede Lava der Welt: nie ein Stand, eine Stufe unter jedem begehbaren Nachbarn
      for (const c of lavaPlan().values()) {
        if (c.kind !== 'lava') continue;
        const p = at(c.u, c.o);
        if (standHeight(w, ['lava'], ...p) !== null) bad.push(`Stand auf Lava ${c.u},${c.o}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(reach.has(key(...bed))).toBe(false); // das Bett ist fest (man legt sich hinein)
    },
  );

  it.each(SEEDS)(
    'Seed %i: die Lava der Lava-Welt grenzt nur an die Lava-Welt (Gegend `lava` oder ihre Klippe), nie an Landschaft',
    (seed) => {
      const w = lavaWorld(seed);
      const { at } = placeOf(seed);
      const bad: string[] = [];
      for (const c of lavaPlan().values()) {
        if (c.kind !== 'lava') continue;
        const [x, y] = at(c.u, c.o);
        for (const [dx, dy] of FOUR) {
          const n = w.cell(x + dx, y + dy);
          const ours = w.realm(x + dx, y + dy) === 'lava' && (n.region === 'lava' || n.region === 'border');
          if (!ours) bad.push(`neben ${c.u},${c.o}: ${key(x + dx, y + dy)} ${n.region}`);
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: der Ring des Stapftopfs ist frei: eben, ohne Ding, `lane` mit seinem Platz in der Runde',
    (seed) => {
      const w = lavaWorld(seed);
      const { at } = placeOf(seed);
      const bad = lanePath().flatMap(([u, o], i) => {
        const c = w.cell(...at(u, o));
        const ok =
          c.lane?.ride === 'topf' && c.lane.at === i && c.lane.part === 'open' && !c.deco && !c.solid && c.h === 1;
        return ok ? [] : [`${u},${o}: ${JSON.stringify(c)}`];
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Wohnplätze nur auf Boden der Lava-Welt, nie auf Ring, Brücke, Lava, Wiese, Steg oder Dingen (Flaches erlaubt)',
    (seed) => {
      const w = lavaWorld(seed);
      const { centre } = placeOf(seed);
      const spots = w.spotsOf('lava');
      expect(spots.length).toBeGreaterThan(1500);
      const bad = spots.filter(([x, y]) => {
        const c = w.cell(x, y);
        // flache Fülle (Aufgabe 18) kommt erst nach den Wohnplätzen und liegt auch auf ihnen (begehbar, mit `note`)
        const flat = (FLAT_DECOS as readonly (string | null)[]).includes(c.deco);
        const thing = !flat && (c.note !== undefined || !!c.deco);
        return c.region !== 'lava' || c.ground === 'lava' || !!c.lane || thing || !!c.garden;
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(centre).toBeGreaterThan(0);
    },
  );
});

describe('Lava-Welt: Rand `lava`', () => {
  it('Lava und Basaltklippen der Lava-Welt antworten als Rand `lava`, Knubbel und die Lava draußen nicht', () => {
    const w = lavaWorld(1);
    const { at } = placeOf(1);
    const onSteg = onStegOf(placeOf(1));
    const kinds = new Map<string, Set<string | null>>();
    for (const c of lavaPlan().values()) {
      if (onSteg(c.u, c.o)) continue;
      const set = kinds.get(c.kind) ?? new Set();
      set.add(edgeOf(w.cell(...at(c.u, c.o))));
      kinds.set(c.kind, set);
    }
    expect([...kinds.get('lava')!]).toEqual(['lava']);
    expect([...kinds.get('cliff')!]).toEqual(['lava']);
    expect([...kinds.get('knob')!]).toEqual([null]);
    expect([...kinds.get('floor')!]).toEqual([null]);
    expect(edgeOf({ h: 0, ground: 'lava', deco: null, region: 'wild', solid: false, biome: 'lava' })).toBeNull();
  });

  it('ohne ihr Paket antwortet nur die Klippe hinter dem Lavator als Rand `lava`, keine Lava', () => {
    // bis Aufgabe 12 (Schalter aus) gab es den Rand in der Welt des Kindes gar nicht; seitdem steht ohne Paket hinter dem
    // Tor eine Basaltklippe (wie die Felswand hinter dem Höhlentor), hinter dem geschlossenen Tor nie zu erreichen
    const w = worldOf(1, PACKS);
    const lava = w.gates.get('lava')!;
    const bad: string[] = [];
    let cliff = 0;
    for (let dy = -60; dy <= 60; dy++)
      for (let dx = -60; dx <= 60; dx++) {
        const [x, y] = [lava.mid[0] + dx, lava.mid[1] + dy];
        const c = w.cell(x, y);
        if (edgeOf(c) !== 'lava') continue;
        if (c.solid && c.region === 'border' && c.ground !== 'lava') cliff++;
        else bad.push(key(x, y));
      }
    expect(bad).toEqual([]);
    expect(cliff).toBeGreaterThan(0);
  });
});

describe('Lava-Welt: Vorfeld des Lavators', () => {
  it.each(SEEDS)(
    'Seed %i: Platz für die Plattenreihe neben dem Weg zur Torplatte: eben, frei, von der Lichtung erreichbar',
    (seed) => {
      const w = lavaWorld(seed);
      const g = w.gates.get('lava')!;
      // wie die Lage der Tore (`layouts` in mitwachsen-world.ts): quer zum Tor entlang der Achse, auf der `out` 0 ist
      const across = g.out[0] ? [0, 1] : [1, 0];
      const row = lavaRow({
        at: (u, t) => [g.mid[0] + across[0]! * u + g.out[0] * t, g.mid[1] + across[1]! * u + g.out[1] * t],
        depth: 0,
      });
      const reach = new Set(reachable(w, [], w.homes.lichtung.wake[0]!).map(([x, y]) => key(x, y)));
      const bad = row.flatMap(([x, y]) => {
        const c = w.cell(x, y);
        const ok = c.region === 'lichtung' && !c.solid && c.ground !== 'water' && reach.has(key(x, y));
        return ok ? [] : [`${x},${y}: ${JSON.stringify(c)}`];
      });
      expect(row).toHaveLength(7);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Lava-Welt: Paket und Entwickler-Schalter', () => {
  it('das Paket baut die Welt hinter dem Lavator, der Entwickler-Schalter holt es und weckt die Figur im Lava-Bett', () => {
    expect(pack).toMatchObject({ id: 'lava', gate: 'lava' });
    expect(PACK_IDS).toContain('lava');
    expect(glimpse('?entwickler=lava', PACK_IDS)).toEqual({ packs: ['lava'], home: 'lava' });
    // seit Aufgabe 5 ist Pünktchen der Schlüssel, nach der Wolkenwelt und nur mit Schalter (`beforeAll`)
    expect(keyInPlay('lava', ['eis', 'hoehle', 'wolken'])).toBe(true);
    expect(keyInPlay('lava', ['eis', 'hoehle'])).toBe(false);
  });

  it('Steinknubbel: Sockel, Bauch, Laterne (blass, ohne Spielstand) und Steinhut, in der Hülle des Felds', async () => {
    const c = { h: 1, ground: 'basalt', deco: 'lavaknob', region: 'lava', solid: true, biome: 'lava' } as const;
    const boxes = knobBoxes(c, 3, 4, false);
    expect(boxes).toHaveLength(4);
    expect(boxes[2]!.slice(6, 8)).toEqual([...LAVA_COLORS.lantern.off]); // die Laterne schläft noch
    expect(boxes.every(([x, y, z, wd, d]) => x >= 3 && y >= 4 && x + wd <= 4 && y + d <= 5 && z >= 1)).toBe(true);
    const w = {} as World;
    expect(pack.view?.decos.lavaknob?.(w, { ...c, deco: 'rock' }, 3, 4, { picked: {}, packs: {} } as never)).toBeNull();
    expect(pack.view?.decos.lavaknob?.(w, c, 3, 4, { picked: {}, packs: {} } as never)).toEqual(boxes);
    expect(pack.view?.ground(c, 3, 4, false)).toBeNull();
    const v3 = await pack.view3d!();
    expect(v3.gate).toBe('lava');
    expect(v3.decos.lavaknob?.(w, c, 3, 4, { picked: {}, packs: {} } as never)).toEqual(boxes);
    expect(v3.ground(c, [], 3, 4)).toBeNull();
  });

  it('Lava der Lava-Welt wie Honig: nur Orange und Gelb der Glut, Glanz in Vanille, kein Rot; die Lava draußen bleibt', async () => {
    const red = (c: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
      return r > 150 && g < 90 && b < 90;
    };
    const { glut } = LAVA_COLORS;
    expect([glut.orange, glut.yellow]).toEqual([THEME_COLORS.lava.portal, '#ffd34d']); // die Glut des Tors
    for (const c of Object.values(glut)) expect(red(c), c).toBe(false);
    expect(red('#b8380a')).toBe(true); // die Prüfung erkennt das Rost der Lava draußen
    const lava = { h: 0, ground: 'lava', deco: null, region: 'lava', solid: false, biome: 'lava' } as const;
    const tops = new Map<string, number>();
    for (let y = 0; y < 40; y++)
      for (let x = 0; x < 40; x++) {
        const b = glutBox(lava, x, y)!;
        expect(b.slice(0, 6)).toEqual([x, y, 0, 1, 1, 0.6]); // eine Stufe unter dem Saum wie die Lava draußen
        expect([b[6], b[7]].some(red)).toBe(false);
        expect(b[7]).toBe(glutTop(x, y)); // fest je Feld, flackert nicht
        tops.set(b[7], (tops.get(b[7]) ?? 0) + 1);
      }
    expect([...tops.keys()].sort()).toEqual([glut.orange, glut.yellow, glut.glint].sort());
    expect(tops.get(glut.yellow)!).toBeGreaterThan(tops.get(glut.orange)!); // meist Gelb, …
    expect(tops.get(glut.orange)!).toBeGreaterThan(tops.get(glut.glint)!); // … Glanz nur ab und zu
    expect(pack.view?.ground(lava, 3, 4, false)).toEqual(glutBox(lava, 3, 4));
    const v3 = await pack.view3d!();
    const own = v3.ground(lava, [], 3, 4)!;
    expect(own.glow).toBe(glut.orange); // leuchtet Orange statt Rot-Orange
    expect(own.tiles[0]).not.toBe('lava'); // nicht die Kachel der Lava draußen (mit dunklem Rost)
    for (const c of [own.top!, own.glow!]) expect(red(c), c).toBe(false);
    // 3D wie 2D: oben je Feld dieselbe Farbe wie der Block in 2D (ein Aussehen für beide Ansichten)
    const apart: string[] = [];
    for (let y = 0; y < 40; y++)
      for (let x = 0; x < 40; x++)
        if (v3.ground(lava, [], x, y)?.top !== glutBox(lava, x, y)![7]) apart.push(key(x, y));
    expect(apart).toEqual([]);
    // die Lava draußen in der Landschaft (nicht Gegend `lava`) zeichnet weiter der Kern
    const wild = { ...lava, region: 'wild' } as const;
    expect(pack.view?.ground(wild, 3, 4, false)).toBeNull();
    expect(v3.ground(wild, [], 3, 4)).toBeNull();
  });
});
