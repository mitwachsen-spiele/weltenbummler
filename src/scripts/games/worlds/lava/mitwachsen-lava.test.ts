// Die gebaute Lava-Welt (#96, Aufgabe 1 „Grundriss“, Plan docs/games/lavawelt.md) über Seeds, wie die Tests der
// Wolkenwelt: Sie liegt hinter dem Lavator, der Grundriss (`lavaPlan`, geprüft in mitwachsen-lava-plan.test.ts) steht so
// in der Welt, Lava ist nie begehbar, alles ist vom Bett und von der Mündung aus zu Fuß erreichbar, der Ring des
// Stapftopfs ist frei, Lava und Dampfbank antworten als Rand `lava`, der Lava-Damm führt vom Gang in die Bucht (#125
// Aufgabe 2), das Vorfeld des Lavators hält Platz für die Plattenreihe frei. Nur mit dem Schalter (`tryLive('lava')`); ohne ihn bleibt die Welt des Kindes, wie sie ist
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
import { doorAt, EIS_PACK, LAVA_PACK, PACKS, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lanePath, lavaPlan, onStegOf, placeLava } from './mitwachsen-lava';
import { organSpots } from './mitwachsen-lava-spielorte-place';
import { bankBoxes, plinthBoxes } from './mitwachsen-lava-rand-look';
import { TRAIL } from '../../mitwachsen-ground-2d';
import { TRAIL_3D } from './view-3d';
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
      if (doorAt(w, ...p)) continue; // #327: die Ofenklappe steht von Anfang an (Vater, 28.12.2026), eigener Test
      const cell = w.cell(...p);
      const kind =
        cell.ground === 'lava'
          ? 'lava'
          : cell.deco === 'dampfbank'
            ? 'steam'
            : cell.region === 'border'
              ? 'cliff'
              : 'walk';
      const want =
        c.kind === 'isle' ? 'cliff' : c.kind === 'lava' || c.kind === 'steam' || c.kind === 'cliff' ? c.kind : 'walk'; // die Tierinsel ist fest wie die Insel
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
      const onSteg = onStegOf(placeOf(seed));
      const reach = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(([x, y]) => key(x, y)));
      const bad: string[] = [];
      for (const k of reach) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        if (w.cell(x, y).ground === 'lava') bad.push(`auf Lava ${k}`);
      }
      for (const [name, [u, o]] of [
        ['Mündung', [0, 1]],
        ['Bucht', LAVA.zones.bucht.at],
        ['am Gipfel', [LAVA.nest[0] + 1, LAVA.nest[1]]], // auf dem Gipfel steht der große Glutbaum
        ['Säulenfeld', LAVA.zones.saeulen.at],
        ['Farnhain', [LAVA.zones.farnhain.at[0] + 2, LAVA.zones.farnhain.at[1]]], // in der Mitte steht sein Wegzeichen
        ['Hebekran unten', LAVA.crane.halt], // seine Halte (der Mast ist fest, #125 Aufgabe 3)
        ['Hebekran oben', LAVA.crane.top],
        ['Ballon', LAVA.balloon.at],
      ] as const)
        if (!reach.has(key(...at(u, o)))) bad.push(name);
      for (const [u, o] of lanePath()) if (!reach.has(key(...at(u, o)))) bad.push(`Ring ${u},${o}`);
      // jede Lava der Welt: nie ein Stand, eine Stufe unter jedem begehbaren Nachbarn
      for (const c of lavaPlan().values()) {
        if (c.kind !== 'lava' || onSteg(c.u, c.o)) continue; // über den Rand vorn führt der Damm
        const p = at(c.u, c.o);
        if (standHeight(w, ['lava'], ...p) !== null) bad.push(`Stand auf Lava ${c.u},${c.o}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(reach.has(key(...bed))).toBe(false); // das Bett ist fest (man legt sich hinein)
      expect(reach.has(key(...at(...LAVA.lake.at)))).toBe(false); // die Insel des Kochtopfbergs nur mit dem Topfboot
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
    'Seed %i: Wohnplätze nur auf Boden der Lava-Welt, nie auf Ring, Lava, Wiese, Damm oder Dingen (Farn erlaubt)',
    (seed) => {
      const w = lavaWorld(seed);
      const { centre } = placeOf(seed);
      const spots = w.spotsOf('lava');
      expect(spots.length).toBeGreaterThan(1200);
      const bad = spots.filter(([x, y]) => {
        const c = w.cell(x, y);
        // Farne im Farnhain (#125 Aufgabe 4) kommen erst nach den Wohnplätzen und liegen auch auf ihnen (begehbar, mit `note`)
        const flat = c.deco === 'lavafarn';
        const thing = !flat && (c.note !== undefined || !!c.deco);
        return c.region !== 'lava' || c.ground === 'lava' || !!c.lane || thing || !!c.garden;
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(centre).toBeGreaterThan(0);
    },
  );
});

describe('Lava-Welt: Ankunft über den Lava-Damm (#125 Aufgabe 2, Bett-Tor A)', () => {
  it.each(SEEDS)(
    'Seed %i: vom Gang bis zur Mündung ein Damm, links und rechts zwei Felder Lava, dahinter Dampf; nirgends eine Klippe',
    (seed) => {
      const w = lavaWorld(seed);
      const place = placeOf(seed);
      const { at } = place;
      const bad: string[] = [];
      if (!place.side) {
        // gerade hinter dem Gang: Reihe für Reihe ab der Mündung zurück bis zum Felsring
        let o = 0;
        for (; o > -40 && w.cell(...at(3, o)).ground === 'lava'; o--) {
          for (let u = -2; u <= 2; u++) {
            const c = w.cell(...at(u, o));
            if (c.solid || c.ground === 'lava' || c.region !== 'lava') bad.push(`Damm ${u},${o}`);
            if (!!c.crust !== (Math.abs(u) === 2)) bad.push(`Kruste ${u},${o}`);
          }
          for (const u of [-4, -3, 3, 4]) if (w.cell(...at(u, o)).ground !== 'lava') bad.push(`Lava ${u},${o}`);
          for (const u of [-5, 5]) {
            const c = w.cell(...at(u, o));
            if (c.deco !== 'dampfbank' && c.ground !== 'lava') bad.push(`Dampf ${u},${o}`);
          }
        }
        const rows = -o;
        expect(rows, `Seed ${seed}`).toBeGreaterThanOrEqual(LAVA.margin);
        expect(rows, `Seed ${seed}`).toBeLessThanOrEqual(LAVA.margin + 6);
      }
      // keine Klippe mehr in der Welt außer der Insel des Kochtopfbergs (früher Wände am Steg und Klippen ringsum)
      for (const c of lavaPlan().values()) {
        const p = at(c.u, c.o);
        const cell = w.cell(...p);
        if (cell.deco === 'rock' && c.kind !== 'cliff') bad.push(`Klippe ${c.u},${c.o}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Lava-Welt: Rand `lava`', () => {
  it('Lava, Dampfbank und die Insel der Lava-Welt antworten als Rand `lava`, Boden, Saum und die Lava draußen nicht', () => {
    const w = lavaWorld(1);
    const { at } = placeOf(1);
    const onSteg = onStegOf(placeOf(1));
    const kinds = new Map<string, Set<string | null>>();
    for (const c of lavaPlan().values()) {
      if (onSteg(c.u, c.o) || Math.hypot(c.u - LAVA.bed[0], c.o - LAVA.bed[1]) < 9) continue; // Damm, Glutpfütze am Bett
      if (doorAt(w, ...at(c.u, c.o))) continue; // #327: die Ofenklappe steht von Anfang an (Vater, 28.12.2026)
      const set = kinds.get(c.kind) ?? new Set();
      set.add(edgeOf(w.cell(...at(c.u, c.o))));
      kinds.set(c.kind, set);
    }
    expect([...kinds.get('lava')!]).toEqual(['lava']);
    expect([...kinds.get('steam')!]).toEqual(['lava']);
    expect([...kinds.get('cliff')!]).toEqual(['lava']);
    expect([...kinds.get('floor')!]).toEqual([null]);
    expect([...kinds.get('crust')!]).toEqual([null]);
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

  it('Dampfbank und Sockel der Wegzeichen: in 2D und 3D dieselben Quader, in der Hülle des Felds; der Rundweg in hellen Platten', async () => {
    const bank = { h: 0, ground: 'basalt', deco: 'dampfbank', region: 'border', solid: true, biome: 'lava' } as const;
    const mark = {
      h: 1,
      ground: 'basalt',
      deco: 'wegzeichen',
      region: 'lava',
      solid: true,
      biome: 'lava',
      note: 0,
    } as const;
    const w = {} as World;
    const at = { picked: {}, packs: {} } as never;
    const v3 = await pack.view3d!();
    expect(v3.gate).toBe('lava');
    for (const [c, boxes] of [
      [bank, bankBoxes(3, 4)],
      [mark, plinthBoxes(mark, 3, 4)],
    ] as const) {
      expect(boxes.every(([x, y, , wd, d]) => x >= 3 && y >= 4 && x + wd <= 4 && y + d <= 5)).toBe(true);
      expect(pack.view?.decos[c.deco]?.(w, c, 3, 4, at)).toEqual(boxes);
      expect(v3.decos[c.deco]?.(w, c, 3, 4, at)).toEqual(boxes);
      expect(pack.view?.decos[c.deco]?.(w, { ...c, deco: 'rock' }, 3, 4, at)).toBeNull();
    }
    // die Dampfbank ist warmweiß und hoch genug, dass man über sie nicht hinwegsieht; je Feld etwas anders
    const tops = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((x) => Math.max(...bankBoxes(x, 0).map((b) => b[2] + b[5]))));
    expect(tops.size).toBeGreaterThan(1);
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(1);
    expect(
      bankBoxes(0, 0).every((b) => [b[6], b[7]].every((c) => c === LAVA_COLORS.bank[0] || c === LAVA_COLORS.bank[1])),
    ).toBe(true);
    const trail = {
      h: 1,
      ground: 'basalt',
      deco: null,
      region: 'lava',
      solid: false,
      biome: 'lava',
      trail: true,
    } as const;
    expect(v3.ground(trail, [], 3, 4)).toEqual(TRAIL_3D);
    expect([TRAIL_3D.top, TRAIL_3D.side]).toEqual([TRAIL.top, TRAIL.side]);
  });

  it('Lava der Lava-Welt zeichnet der Kern als Block-Lava wie jede andere Lava; das Paket nur den Saum (#125)', async () => {
    const red = (c: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
      return r > 150 && g < 90 && b < 90;
    };
    // Feuerfarben (#137 Aufgabe 3): der äußere Ring Rot, das Herz hell
    expect(red(LAVA_COLORS.glut.orange)).toBe(true);
    expect(red(LAVA_COLORS.glut.glint)).toBe(false);
    expect(red('#b8380a')).toBe(true); // die Prüfung erkennt Rot
    expect(THEME_COLORS.lava.glow).toBeDefined();
    // die Lava der Torhäuser leuchtet warm in Orangerot, nie Rosa
    const [gr, gg, gb] = [1, 3, 5].map((i) => parseInt(THEME_COLORS.lava.glow!.slice(i, i + 2), 16)) as [
      number,
      number,
      number,
    ];
    expect(gr > gg && gg > gb).toBe(true);
    const lava = { h: 0, ground: 'lava', deco: null, region: 'lava', solid: false, biome: 'lava' } as const;
    const wild = { ...lava, region: 'wild' } as const;
    const v3 = await pack.view3d!();
    for (const c of [lava, wild]) {
      expect(pack.view?.ground(c, 3, 4, false)).toBeNull();
      expect(v3.ground(c, [], 3, 4)).toBeNull();
    }
  });
});
