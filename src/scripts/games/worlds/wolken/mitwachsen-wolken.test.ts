// Wolkenwelt (Lieferungen 1, 2 und 5, Plan docs/games/wolkenwelt.md, Tests „Welt“): Lage samt Platz, Inseln und Brücken
// (Buckel und Bogen, Stufen höchstens eins), Zuhause, Regenbogenbüsche, Regenbogenberg und Sternwolke, alles vom Bett
// erreichbar (zu Fuß, die Sternwolke nur mit den Trage-Wölkchen), niemand steht auf dem Himmel, Rand und Geländer federn
// zurück, die Schleife der Glitzerblase bleibt frei, alle acht Arten wohnen auf ihren Inseln und lassen sich treffen,
// kein Aktionsgold an Dingen und Tieren. Gebaut mit eingeschaltetem Schalter (`tryWolken`), je Seed einmal.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, SPECIES, regionAnimalList, roomOf, speciesOf, type Point } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import { WOLKEN_LIVE, tryWolken, wolkenOn } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { CLOUD_STONE } from '../../../../data/games/mitwachsen-stories';
import {
  RAINBOW_SOFT,
  WOLKEN_NEW,
  WOLKEN_SPECIES,
  type WolkenSpeciesId,
} from '../../../../data/games/mitwachsen-wolken';
import {
  WOLKEN,
  WOLKEN_COLORS,
  WOLKEN_ROOM,
  type Bridge,
  type Ferry,
  type Isle,
  type IsleId,
} from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DRACHE_FINE, DRACHE_MODEL } from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import {
  WOLKEN_ANIMAL_FINE,
  WOLKEN_FINE_MODELS,
  WOLKEN_MODELS,
} from '../../../../data/games/worlds/wolken/mitwachsen-wolken-models';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { slots } from '../../mitwachsen-album';
import { edgeOf } from '../../mitwachsen-edge';
import { initialState, step } from '../../mitwachsen-state';
import { canStep, createWorld, kesselPlace, standHeight, type Cell as WCell, type World } from '../../mitwachsen-world';
import { EIS_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor } from '../../test-worlds';
import { BRIDGE_SIGHTS } from './mitwachsen-bruecken';
import { trampolineSpots } from './mitwachsen-spielorte';
import {
  bridgeCells,
  bridgeHead,
  floorH,
  groundAt,
  lanePath,
  switchSpots,
  type placeWolken,
} from './mitwachsen-wolken';
import { flip } from './mitwachsen-wolken-fill';
import { driftBodies, driftTracks } from './mitwachsen-himmel';
import { noteOf } from './mitwachsen-wolken-save';
import { wolkenBoxes } from './mitwachsen-wolken-look';

const built = new Map<number, World>();
/** Die Welt eines Seeds mit dem Paket der Wolkenwelt und eingeschaltetem Schalter, je Seed einmal */
function wolkenWorld(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  try {
    const w = createWorld(seed, [EIS_PACK, WOLKEN_PACK]);
    built.set(seed, w);
    return w;
  } finally {
    tryWolken(false);
  }
}

afterEach(() => tryWolken(false));

const SEEDS = seedsFor(seedRange(1, 40));
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;

/** Lage der Wolkenwelt eines Seeds, wie das Paket sie sagt: Felder samt Rand und die Abbildung [quer, vom Tor weg] → Feld */
function placeOf(seed: number): ReturnType<typeof placeWolken> {
  tryWolken();
  try {
    return kesselPlace(seed, WOLKEN_PACK) as ReturnType<typeof placeWolken>;
  } finally {
    tryWolken(false);
  }
}
/** Alle Felder der Wolkenwelt (Gegend `wolken` samt Rand), aus dem Platz, den das Paket sagt */
const cellsOf = (seed: number): Point[] => [...placeOf(seed).cells];
const FERRIES = WOLKEN.ferries as readonly Ferry[];

/**
 * Was man vom Bett aus erreicht: zu Fuß, dazu von jedem Halt eines Trage-Wölkchens, den man zu Fuß erreicht, die
 * Sternwolke (ihr Halt dort) und was man von dort zu Fuß erreicht; `foot` nur zu Fuß
 */
function reachOf(seed: number, w: World): { all: Set<string>; foot: Set<string> } {
  const foot = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
  const all = new Set(foot);
  for (const f of FERRIES)
    if (foot.has(key(fieldOf(seed, f.home)))) for (const p of reachable(w, [], fieldOf(seed, f.out))) all.add(key(p));
  return { all, foot };
}

describe('Schalter WOLKEN_LIVE', () => {
  it('ist seit Lieferung 4 an (Freischaltung): Die Wolkenwelt hat ihren Platz, auch ohne den Blick hinein', () => {
    tryWolken(false);
    expect(WOLKEN_LIVE).toBe(true);
    expect(wolkenOn()).toBe(true);
    expect(roomOf(REGIONS.find((r) => r.id === 'wolken'))).toEqual(WOLKEN_ROOM);
  });

  it('das geladene Paket baut die Wolkenwelt; ohne Paket steht hinter dem Wolkentor eine Klippe', () => {
    tryWolken(false);
    const [w, bare] = [createWorld(7, [WOLKEN_PACK]), createWorld(7, [])];
    expect(w.worlds).toContain('wolken');
    expect(w.stones.has('wolkenbett')).toBe(true);
    expect(bare.worlds).toContain('wolken'); // gebaut: die Klippe am Ende des Gangs
    expect(bare.stones.has('wolkenbett')).toBe(false);
  });
});

describe('Grundriss der Wolkenwelt', () => {
  it('Platz der Gegend wie im Paket (Fläche, Rand, Abstand)', () => {
    expect(REGIONS.find((r) => r.id === 'wolken')?.room).toEqual(WOLKEN_ROOM);
    expect(HOMES.wolken.food).toEqual([-4, 3]);
    expect(HOMES.wolken.water).toEqual([4, 3]);
  });

  it.each(SEEDS)(
    'Seed %i: Zuhause auf der Kuschelwolke, Klangstein am Wolkenbett, alles gehört zur Wolkenwelt',
    (seed) => {
      const w = wolkenWorld(seed);
      const home = w.homes.wolken;
      expect(w.worlds).toContain('wolken');
      expect(w.realm(...home.bed)).toBe('wolken');
      expect(w.cell(...home.bed).deco).toBe('bed');
      expect(w.cell(...home.food).deco).toBe('cloudtrough');
      expect(w.cell(...home.water).deco).toBe('cloudbowl');
      expect(w.cell(...home.shelterStem).deco).toBe('rainbowroof');
      const stone: Point = [home.bed[0] + CLOUD_STONE[0], home.bed[1] + CLOUD_STONE[1]];
      expect(w.cell(...stone).story).toBe('wolkenbett');
      expect(w.stones.get('wolkenbett')).toEqual(stone);
      const things = cellsOf(seed).filter((p) => w.cell(...p).deco === 'raincloud');
      expect(things).toHaveLength(1);
      expect(cellsOf(seed).filter((p) => w.realm(...p) !== 'wolken')).toEqual([]);
    },
  );

  it('Bettwolke (U5): Ankunft (Höhe 1) und Kuschelwolke (Höhe 2) sind eine Fläche ohne Brücke, Brücke A fiel weg', () => {
    const { ankunft, kuschel } = WOLKEN.isles;
    expect(BRIDGES.some((b) => b.id === 'a' || b.id === 'e')).toBe(false);
    // auf der Linie zwischen den Mitten überall Boden, die Naht eine Stufe
    const heights = new Set<number>();
    for (let i = 0; i <= 20; i++) {
      const [u, o] = [0, 1].map((k) => Math.round(ankunft.at[k]! + ((kuschel.at[k]! - ankunft.at[k]!) * i) / 20));
      const g = groundAt(Object.values(ISLES), u!, o!);
      expect(g?.kind, `${u},${o}`).toBe('floor');
      heights.add(g!.h);
    }
    expect(heights).toEqual(new Set([1, 2]));
  });
});

describe('Wege und Sicherheit', () => {
  it.each(SEEDS)(
    'Seed %i: vom Bett erreichbar sind alle Inseln (die Sternwolke mit den Trage-Wölkchen), alle Brücken, der Steg und alle Dinge',
    (seed) => {
      const w = wolkenWorld(seed);
      const reach = reachOf(seed, w).all;
      const bad: string[] = [];
      for (const p of cellsOf(seed)) {
        const c = w.cell(...p);
        const stand = standHeight(w, [], ...p) !== null;
        if (stand && !reach.has(key(p))) bad.push(`${key(p)} ${c.ground} unerreichbar`);
        // jedes Ding (Trog, Schale, Gieß-Wölkchen, Klangstein, Bett) hat ein erreichbares Nachbarfeld
        if (c.solid && c.deco !== 'cloudpuff' && c.deco !== 'rainbowroof')
          if (!Object.values(DIRS).some(([dx, dy]) => reach.has(key([p[0] + dx, p[1] + dy]))))
            bad.push(`${key(p)} ${c.deco} ohne Zugang`);
      }
      // und zurück zum Tor: Der Steg führt bis in den Gang durch den Felsring
      const gate = w.gates.get('wolken')!;
      const door = gate.cells[Math.floor(gate.cells.length / 2)]!;
      const before: Point = [door[0] + gate.out[0], door[1] + gate.out[1]];
      if (!reach.has(key(before))) bad.push(`Gang vor dem Tor ${key(before)} unerreichbar`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)('Seed %i: niemand steht auf dem Himmel; am Himmel und am Wulst federt der Rand zurück', (seed) => {
    const w = wolkenWorld(seed);
    const bad: string[] = [];
    const reach = [...reachOf(seed, w).all].map((k) => k.split(',').map(Number) as unknown as Point);
    for (const p of reach) {
      if (w.cell(...p).ground === 'sky') bad.push(`${key(p)} steht auf Himmel`);
      for (const [dx, dy] of Object.values(DIRS)) {
        const n = w.cell(p[0] + dx, p[1] + dy);
        if (n.ground === 'sky' && canStep(w, [], p[0], p[1], p[0] + dx, p[1] + dy)) bad.push(`${key(p)} → Himmel`);
        if (
          n.region !== 'wild' &&
          n.biome === 'wolken' &&
          n.deco === 'cloudpuff' &&
          (!n.solid || edgeOf(n) !== 'cloud')
        )
          bad.push(`${key(p)}: Wulst ohne Antwort`);
      }
    }
    for (const p of [...w.spotsOf('wolken'), ...w.homes.wolken.wake])
      if (standHeight(w, [], ...p) === null) bad.push(`${key(p)}: Platz ohne Boden`);
    expect(bad, `Seed ${seed}`).toEqual([]);
  });
});

/** Ist eine Farbe Aktionsgold (oder ihm zum Verwechseln nah: kräftiges Gelborange, nicht heller als `GOLD.light`)? */
function goldish(hex: string): boolean {
  if ([GOLD.top, GOLD.side, GOLD.light, '#ffd45a'].includes(hex.toLowerCase())) return true;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (max === min) return false;
  const sat = (max - min) / (1 - Math.abs(max + min - 1));
  const hue = max === r ? (60 * ((g - b) / (max - min)) + 360) % 360 : max === g ? 60 * ((b - r) / (max - min) + 2) : 0;
  const light = (max + min) / 2; // Pastell (Vanille, Hellgelb) ist heller als jedes Gold und erlaubt (Plan, Teil B)
  return hue >= 35 && hue <= 55 && sat > 0.6 && light > 0.35 && light <= 0.8;
}

/** Die Arten der Füllung (U5 #49), seit U7 (#51) mit den Wolkentürmchen */
const FILLS = ['cloudflower', 'stardust', 'starlantern', 'cloudtower'];

/** Leuchten (`halo`) gibt es in der Wolkenwelt nur in diesen Tönen: Vanille, Hellgelb, Bernstein (Plan, Teil B) */
const SOFT_GLOW = new Set(['#ffe9a8', '#fff6c2', '#ffc06a']);

describe('Bild der Dinge', () => {
  it('kein Aktionsgold an den Dingen der Wolkenwelt; jedes Ding ist fein (Muster) und bleibt in seinem Feld; Leuchten nur kompakt in Vanille-Tönen', () => {
    const w = wolkenWorld(1);
    const bad: string[] = [];
    const things = cellsOf(1).filter((p) => {
      const d = w.cell(...p).deco;
      // Plattformen: Kern; Brückenschalter mit goldenem Rand: mitwachsen-bruecken.test.ts; Wolkenhaufen und Sternchen
      // mit eigenem Bild: mitwachsen-schafe.test.ts
      // Spielorte (#26) mit eigenem Bild: mitwachsen-spielorte.test.ts
      const own = ['cloudpuff', 'bed', 'klangstein', 'rainbowswitch', 'cloudheap', 'numstar'];
      own.push('trampoline', 'fountain', 'starpond', 'dandelion');
      own.push('bubblering', 'cloudstone'); // Glitzerblase (#27) mit eigenem Bild: mitwachsen-blase.test.ts
      own.push('kitepole'); // Papierdrache (#71) mit eigenem Bild: mitwachsen-papierdrache.test.ts
      return d && !own.includes(d) && !w.cell(...p).portal;
    });
    expect(new Set(things.map((p) => w.cell(...p).deco))).toEqual(
      new Set(['cloudtrough', 'cloudbowl', 'raincloud', 'rainbowroof', 'cloudclover', 'rainbowbush', ...FILLS]),
    );
    for (const p of things)
      for (const full of [false, true]) {
        const c = w.cell(...p);
        const boxes = wolkenBoxes(w, c, ...p, full) ?? [];
        if (!boxes.length) bad.push(`${c.deco}: keine Quader`);
        if (!boxes.some((b) => b[9]?.skin)) bad.push(`${c.deco}: nicht fein`);
        for (const b of boxes) {
          if (goldish(b[6]) || goldish(b[7])) bad.push(`${c.deco}: Gold ${b[6]} ${b[7]}`);
          if (b[9]?.halo && (!SOFT_GLOW.has(b[6]) || !haloCompact(b[3], b[4], b[5])))
            bad.push(`${c.deco}: Leuchten ${b[6]}`);
          if (b[9]?.halo && c.deco !== 'rainbowbush') bad.push(`${c.deco}: Leuchten an Deko`);
        }
        if (c.deco !== 'rainbowroof') {
          const out = boxes.filter((b) => b[0] < p[0] - 0.05 || b[1] < p[1] - 0.05 || b[0] + b[3] > p[0] + 1.05);
          if (out.length) bad.push(`${c.deco}: ragt aus dem Feld`);
        }
      }
    expect(bad).toEqual([]);
  });
});

describe('Regenbogenbusch', () => {
  it('voll: sechs Beeren in den Bändern des Regenbogens, zwei glitzern; gepflückt nur Laub', () => {
    const w = wolkenWorld(1);
    const p = cellsOf(1).find((q) => w.cell(...q).deco === 'rainbowbush')!;
    const full = wolkenBoxes(w, w.cell(...p), ...p, false)!;
    const picked = wolkenBoxes(w, w.cell(...p), ...p, true)!;
    expect(new Set(full.filter((b) => b[9]?.skin === 'lack').map((b) => b[6]))).toEqual(new Set(RAINBOW_SOFT));
    expect(full.filter((b) => b[9]?.halo)).toHaveLength(2);
    expect(picked.every((b) => b[9]?.skin === 'blatt')).toBe(true);
  });
});

/** Ein Punkt [quer, vom Tor weg] der Wolkenwelt eines Seeds als Feld */
const fieldOf = (seed: number, [u, o]: readonly [number, number]): Point => placeOf(seed).at(u, o);
const ISLES = WOLKEN.isles as Readonly<Record<IsleId, Isle>>;
const BRIDGES = WOLKEN.bridges as readonly Bridge[];

describe('Erster Teil der Welt: Inseln und Brücken', () => {
  it('Inseln wie im Plan (V2 seit U5: Bettwolke, Blütenwolke mit Rand 3, Berg bis 5, Sternwolke auf 6), Brücken B mit Buckel, C und D mit Bogen', () => {
    expect(ISLES.ankunft).toEqual({ at: [0, 7], r: 7, h: 1 });
    expect(ISLES.kuschel).toEqual({ at: [-9, 14], r: 9, h: 2 });
    expect(ISLES.huepf).toEqual({ at: [15, 21], r: 8, h: 1 });
    expect(ISLES.blueten).toEqual({ at: [-16, 34], r: 8, h: 2, rim: 3 });
    expect(ISLES.berg).toEqual({ at: [14, 44], r: 8, h: 1, peak: { at: [14, 49], h: 5, run: 2 } });
    expect(ISLES.stern).toEqual({ at: [0, 57], r: 6, h: 6 });
    expect(BRIDGES.map((b) => [b.id, b.from, b.to, b.top])).toEqual([
      ['b', 'ankunft', 'huepf', 2],
      ['c', 'kuschel', 'blueten', 3],
      ['d', 'huepf', 'berg', 2],
    ]);
    const heights = (b: Bridge) => new Set([...bridgeCells(ISLES[b.from], ISLES[b.to], b).values()].map((c) => c.h));
    expect(heights(BRIDGES[0]!)).toEqual(new Set([1, 2])); // B: eben 1 mit Buckel 2
    expect(heights(BRIDGES[1]!)).toEqual(new Set([2, 3])); // C: 2 → 3 → 2
    expect(heights(BRIDGES[2]!)).toEqual(new Set([1, 2])); // D: 1 → 2 → 1
    expect(floorH(ISLES.berg, 14, 49)).toBe(5); // Gipfel
    expect(floorH(ISLES.berg, 14, 38)).toBe(1); // Südfuß an Brücke D
    expect(floorH(ISLES.blueten, -16, 34)).toBe(2);
    expect(floorH(ISLES.blueten, -16, 34 + 6)).toBe(3); // innerster Ring am Wulst
    expect(floorH(ISLES.kuschel, -9, 14 + 7)).toBe(2);
  });

  it('jede Brücke: drei Felder breit, Stufen höchstens eins, auch zum Boden beider Inseln; Buckel und Bogen in der Mitte', () => {
    const bad: string[] = [];
    for (const b of BRIDGES) {
      const [from, to] = [ISLES[b.from], ISLES[b.to]];
      const cells = bridgeCells(from, to, b);
      const floorAt = (u: number, o: number) => {
        for (const isle of [from, to])
          if (Math.hypot(u - isle.at[0], o - isle.at[1]) < isle.r - 1) return floorH(isle, u, o);
        return undefined;
      };
      for (const c of cells.values())
        for (const [du, dv] of Object.values(DIRS)) {
          const n = cells.get(`${c.u + du},${c.o + dv}`)?.h ?? floorAt(c.u + du, c.o + dv);
          if (n !== undefined && Math.abs(n - c.h) > 1) bad.push(`${b.from}–${b.to} ${c.u},${c.o}: ${c.h} → ${n}`);
        }
      // an beiden Enden die Höhe der Insel, die höchste Stelle nie an einem Ende
      const touching = (isle: Isle) =>
        [...cells.values()].filter((c) =>
          Object.values(DIRS).some(([du, dv]) => Math.hypot(c.u + du - isle.at[0], c.o + dv - isle.at[1]) < isle.r - 1),
        );
      if (b.top !== undefined)
        for (const isle of [from, to])
          if (touching(isle).some((c) => c.h === b.top)) bad.push(`${b.from}–${b.to}: Gipfel am Ende`);
      if (cells.size < 12) bad.push(`${b.from}–${b.to}: nur ${cells.size} Felder`);
    }
    expect(bad).toEqual([]);
  });

  /** Fehler der Brücken einer Welt: jedes Feld Regenbogen in seiner Höhe, nicht fest, vom Bett erreichbar */
  const bridgeFaults = (seed: number, w: World, reach: ReadonlySet<string>) =>
    BRIDGES.flatMap((b) =>
      [...bridgeCells(ISLES[b.from], ISLES[b.to], b).values()].flatMap((c) => {
        const p = fieldOf(seed, [c.u, c.o]);
        const cell = w.cell(...p);
        if (cell.ground !== 'rainbow' || cell.solid || cell.h !== c.h)
          return [`${b.from}–${b.to} ${key(p)} ${cell.deco}`];
        return reach.has(key(p)) ? [] : [`${b.from}–${b.to} ${key(p)} unerreichbar`];
      }),
    );
  /** Fehler der Inseln einer Welt: Boden wurde Wulst, oder weniger als drei Viertel des Bodens erreichbar */
  const isleFaults = (seed: number, w: World, reach: ReadonlySet<string>) =>
    Object.entries(ISLES).flatMap(([id, isle]) => {
      const bad: string[] = [];
      let [floor, walk] = [0, 0];
      for (let o = isle.at[1] - isle.r; o <= isle.at[1] + isle.r; o++)
        for (let u = isle.at[0] - isle.r; u <= isle.at[0] + isle.r; u++) {
          if (Math.hypot(u - isle.at[0], o - isle.at[1]) >= isle.r - 1) continue;
          floor++;
          const p = fieldOf(seed, [u, o]);
          if (reach.has(key(p))) walk++;
          // Wulst wird nur, was man nie erreicht: der Streifen hinter der Rückwand des Regenbogendachs (Lieferung 1)
          else if (w.cell(...p).deco === 'cloudpuff' && w.cell(p[0], p[1] + 1).deco !== 'rainbowroof')
            bad.push(`${id} ${key(p)} Boden wurde Wulst`);
        }
      return walk < floor * 0.75 ? [...bad, `${id}: nur ${walk} von ${floor} Feldern erreichbar`] : bad;
    });

  it.each(SEEDS)(
    'Seed %i: alle Brücken liegen ganz als Regenbogen (keine wird Wulst), jede Insel ist vom Bett erreichbar (die Sternwolke mit den Trage-Wölkchen), der Rand der Blütenwolke trägt Höhe 3',
    (seed) => {
      const w = wolkenWorld(seed);
      const reach = reachOf(seed, w).all;
      const bad = [...bridgeFaults(seed, w, reach), ...isleFaults(seed, w, reach)];
      const { at, r, h, rim } = ISLES.blueten;
      const mid = fieldOf(seed, at);
      if (w.cell(...mid).h !== h) bad.push('Mitte der Blütenwolke nicht Höhe 2');
      if (w.cell(...fieldOf(seed, [at[0], at[1] + r - 2])).h !== rim) bad.push('Rand der Blütenwolke nicht Höhe 3');
      const bushes = cellsOf(seed).filter((p) => w.cell(...p).deco === 'rainbowbush');
      if (bushes.length !== WOLKEN.bushes.length) bad.push(`${bushes.length} Regenbogenbüsche`);
      for (const p of bushes)
        if (!w.cell(...p).solid || Math.hypot(p[0] - mid[0], p[1] - mid[1]) > r - 2)
          bad.push(`Busch ${key(p)} nicht fest auf der Blütenwolke`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Zweiter Teil der Welt (Lieferung 5): Regenbogenberg und Sternwolke', () => {
  it.each(SEEDS)(
    'Seed %i: Berg in Ringen bis zum Gipfel 5, Stufen höchstens eins, der Gipfel zu Fuß erreichbar',
    (seed) => {
      const w = wolkenWorld(seed);
      const { foot } = reachOf(seed, w);
      const bad: string[] = [];
      const { berg } = ISLES;
      const summit = fieldOf(seed, berg.peak!.at);
      if (w.cell(...summit).h !== 5 || !foot.has(key(summit))) bad.push('Gipfel nicht 5 oder nicht zu Fuß');
      for (let o = berg.at[1] - berg.r; o <= berg.at[1] + berg.r; o++)
        for (let u = berg.at[0] - berg.r; u <= berg.at[0] + berg.r; u++) {
          if (Math.hypot(u - berg.at[0], o - berg.at[1]) >= berg.r - 1) continue;
          const c = w.cell(...fieldOf(seed, [u, o]));
          for (const [du, dv] of Object.values(DIRS)) {
            const n = w.cell(...fieldOf(seed, [u + du, o + dv]));
            if (n.ground !== 'sky' && !n.solid && Math.abs(n.h - c.h) > 1) bad.push(`Berg ${u},${o}: ${c.h} → ${n.h}`);
          }
        }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  /** Fehler eines Felds der Sternwolke: Höhe 6, Wolke ohne Ding, nicht zu Fuß, aber mit den Trage-Wölkchen, niemand wohnt dort */
  const starFaults = (w: World, p: Point, reach: ReturnType<typeof reachOf>, spawns: ReadonlySet<string>) => {
    const c = w.cell(...p);
    if (c.deco === 'fountain' || c.deco === 'starpond') return []; // Spielorte (#26): mitwachsen-spielorte.test.ts
    return [
      // frei bis auf den Sternchen-Pfad (#35, flach und begehbar: mitwachsen-schafe.test.ts) und flachen Sternstaub (U5)
      ...(c.h !== 6 || c.ground !== 'cloud' || (c.deco && c.deco !== 'numstar' && c.deco !== 'stardust') || c.solid
        ? [`${key(p)}: ${c.h} ${c.deco}`]
        : []),
      ...(reach.foot.has(key(p)) ? [`${key(p)} zu Fuß erreichbar`] : []),
      ...(reach.all.has(key(p)) ? [] : [`${key(p)} unerreichbar`]),
      ...(spawns.has(key(p)) ? [`${key(p)}: ein Tier wohnt dort`] : []),
    ];
  };

  it.each(SEEDS)(
    'Seed %i: die Sternwolke auf 6 nur mit den Trage-Wölkchen, leer und frei (Platz für Brunnen, Teich und Sternchenpfad), niemand wohnt dort',
    (seed) => {
      const w = wolkenWorld(seed);
      const reach = reachOf(seed, w);
      const { stern } = ISLES;
      const spawns = new Set([...w.spawns.values()].map(key));
      const floor: Point[] = [];
      for (let o = stern.at[1] - stern.r; o <= stern.at[1] + stern.r; o++)
        for (let u = stern.at[0] - stern.r; u <= stern.at[0] + stern.r; u++)
          if (Math.hypot(u - stern.at[0], o - stern.at[1]) < stern.r - 1) floor.push(fieldOf(seed, [u, o]));
      const bad = floor.flatMap((p) => starFaults(w, p, reach, spawns));
      if (floor.length < 60) bad.push(`Sternwolke nur ${floor.length} Felder`);
      const mid = fieldOf(seed, stern.at);
      for (const p of w.spotsOf('wolken'))
        if (Math.hypot(p[0] - mid[0], p[1] - mid[1]) < stern.r) bad.push(`Wohnplatz ${key(p)} auf der Sternwolke`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: an jedem Brückenkopf (Seite zum Bett) liegt freier Boden für einen Schalter (#34), an B, C und D',
    (seed) => {
      const w = wolkenWorld(seed);
      const foot = reachOf(seed, w).foot;
      const bad: string[] = [];
      for (const b of BRIDGES) {
        const [u, o] = bridgeHead(b);
        const head = fieldOf(seed, [u, o]);
        if (w.cell(...head).ground !== 'rainbow' || !foot.has(key(head)))
          bad.push(`${b.from}–${b.to}: Kopf ${key(head)}`);
        // ein Nachbarfeld auf der Insel `from`: begehbar, ohne Ding, zu Fuß erreichbar
        const free = Object.values(DIRS).some(([dx, dy]) => {
          const p: Point = [head[0] + dx, head[1] + dy];
          const c = w.cell(...p);
          return c.ground === 'cloud' && !c.deco && !c.solid && foot.has(key(p));
        });
        if (!free) bad.push(`${b.from}–${b.to}: kein Boden am Kopf`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Schleife der Glitzerblase (Rundfahrt, Lieferung 7) bleibt frei', () => {
  it('geschlossen, jedes Feld neben dem nächsten, keins doppelt; sie beginnt am künftigen Blasensteg', () => {
    const lane = lanePath();
    const bad: string[] = [];
    lane.forEach((p, i) => {
      const q = lane[(i + 1) % lane.length]!;
      if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
    });
    expect(bad).toEqual([]);
    expect(new Set(lane.map(key)).size).toBe(lane.length);
    expect(lane.length).toBeGreaterThan(40);
    const [start] = lane;
    expect(Math.hypot(start![0] - WOLKEN.lane.start[0], start![1] - WOLKEN.lane.start[1])).toBeLessThan(3);
  });

  it.each(SEEDS)(
    'Seed %i: jedes Feld der Schleife ist Himmel, trägt `Cell.lane` mit seinem Platz, nichts steht darauf',
    (seed) => {
      const w = wolkenWorld(seed);
      const bad: string[] = [];
      const lane = lanePath();
      const on = new Set<string>();
      lane.forEach((q, i) => {
        const p = fieldOf(seed, q);
        on.add(key(p));
        const c = w.cell(...p);
        if (c.ground !== 'sky' || c.deco || c.solid) bad.push(`${key(p)}: ${c.ground} ${c.deco}`);
        if (c.lane?.ride !== 'blase' || c.lane.at !== i || c.lane.part !== 'open')
          bad.push(`${key(p)}: ohne Markierung`);
        if (standHeight(w, [], ...p) !== null) bad.push(`${key(p)}: begehbar`);
      });
      for (const p of cellsOf(seed))
        if (w.cell(...p).lane && !on.has(key(p))) bad.push(`${key(p)}: Markierung daneben`);
      for (const [id, at] of w.spawns)
        if (id.startsWith('wolken:') && on.has(key(at))) bad.push(`${id} auf der Schleife`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

/**
 * Schritte zu Fuß von `from` bis `to` (eine Stufe hinauf, hinab immer); `skip`: Felder, die man meidet; `open`: feste
 * Felder, die als Boden zählen (so zeigt sich, ob ein Ding den kürzesten Weg versperrt)
 */
function stepsTo(w: World, from: Point, to: Point, skip: ReadonlySet<string>, open: ReadonlySet<string> = new Set()) {
  const dist = new Map([[key(from), 0]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    if (key(p) === key(to)) return dist.get(key(p))!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (dist.has(key(q)) || skip.has(key(q))) continue;
      const free = open.has(key(q)) && Math.abs(w.cell(...q).h - w.cell(...p).h) <= 1;
      if (!free && !canStep(w, [], ...p, ...q)) continue;
      dist.set(key(q), dist.get(key(p))! + 1);
      queue.push(q);
    }
  }
  return -1;
}

describe('Ausbuchtung und Gieß-Wölkchen (Umbau U1): nie auf dem Weg von der Mündung zum Bett', () => {
  it('die Seeds der Prüfung liegen in allen vier Lagen des Gangs', () => {
    const lagen = new Set(SEEDS.map((seed) => key(wolkenWorld(seed).gates.get('wolken')!.out)));
    expect(lagen.size).toBe(4);
  });

  it.each(SEEDS)(
    'Seed %i: Ohne die Plattformen des Portals und mit dem Gieß-Wölkchen als Boden ist der Weg Mündung → Bett nicht kürzer',
    (seed) => {
      const w = wolkenWorld(seed);
      const [mouth, bed] = [fieldOf(seed, [0, 1]), w.homes.wolken.wake[0]!];
      const cells = cellsOf(seed);
      const portal = new Set(cells.filter((p) => w.cell(...p).portal).map(key));
      const rain = new Set(cells.filter((p) => w.cell(...p).deco === 'raincloud').map(key));
      const none = new Set<string>();
      const steps = stepsTo(w, mouth, bed, none);
      expect(portal.size, `Seed ${seed}`).toBe(18); // zwei Plattformen 3 × 3
      expect(rain.size, `Seed ${seed}`).toBe(1);
      expect(steps, `Seed ${seed}`).toBeGreaterThan(0);
      expect(stepsTo(w, mouth, bed, portal), `Seed ${seed}: Portal am Weg`).toBe(steps);
      expect(stepsTo(w, mouth, bed, none, rain), `Seed ${seed}: Gieß-Wölkchen am Weg`).toBe(steps);
    },
  );
});

/**
 * Ein kürzester Weg zu Fuß von `from` nach `to` (eine Stufe hinauf, hinab immer; nur in der Wolkenwelt): von den
 * kürzesten der, der der geraden Linie am nächsten bleibt – so läuft das Kind (Gedränge am Tor, U6 #50)
 */
function wayOf(w: World, from: Point, to: Point): Point[] {
  const h = (p: Point) => (w.realm(...p) === 'wolken' ? standHeight(w, [], ...p) : null);
  const dist = new Map([[key(to), 0]]); // rückwärts vom Ziel: Schritt n → p geht, wenn p höchstens eins höher liegt
  const queue: Point[] = [to];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const n: Point = [p[0] + dx, p[1] + dy];
      const hn = h(n);
      if (dist.has(key(n)) || hn === null || h(p)! - hn > 1) continue;
      dist.set(key(n), dist.get(key(p))! + 1);
      queue.push(n);
    }
  }
  const off = (p: Point) => toSegment(p, from, to);
  const way: Point[] = [from];
  for (let p = from; key(p) !== key(to);) {
    const d = dist.get(key(p));
    const next = Object.values(DIRS)
      .map(([dx, dy]): Point => [p[0] + dx, p[1] + dy])
      .filter((n) => d !== undefined && dist.get(key(n)) === d - 1)
      .sort((a, b) => off(a) - off(b))[0];
    if (!next) return [];
    way.push(next);
    p = next;
  }
  return way;
}
/** Abstand des Punkts `p` von der Strecke `a`–`b` */
function toSegment(p: readonly number[], a: readonly number[], b: readonly number[]) {
  const [vx, vy, wx, wy] = [b[0]! - a[0]!, b[1]! - a[1]!, p[0]! - a[0]!, p[1]! - a[1]!];
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(wx - t * vx, wy - t * vy);
}
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));

describe('Plätze (U6 #50): Ausbuchtung, Gieß-Wölkchen, Schalter, Wolkenhaufen, Gedränge am Tor', () => {
  // dazu Welten, die neben dem Gang liegen (Umbau U4 #48, `place.side`), in allen vier Lagen
  const PLACES = [...new Set([...SEEDS, 48, 123, 147, 273, 6, 39, 5, 4])];
  const { kuschel, ankunft, huepf } = ISLES;
  const ring = HOMES.wolken.portalRing;
  /** Felder einer Welt: [quer, vom Tor weg] je Feld der Wolkenwelt */
  function uoOf(seed: number) {
    const place = placeOf(seed);
    const out = new Map<string, [number, number]>();
    for (let o = -WOLKEN.margin; o <= 2 * WOLKEN_ROOM.ry; o++)
      for (let u = -WOLKEN_ROOM.rx; u <= WOLKEN_ROOM.rx; u++) out.set(key(place.at(u, o)), [u, o]);
    return { place, out };
  }
  /** [quer, vom Tor weg] aller Felder mit dem Ding `deco` */
  const decoAt = (w: World, uo: Map<string, [number, number]>, deco: string) =>
    [...uo].filter(([k]) => w.cell(...(k.split(',').map(Number) as [number, number])).deco === deco).map(([, p]) => p);
  const BED_CLOUD = (u: number, o: number, nook: readonly number[]) =>
    [ankunft, kuschel, { at: nook, r: WOLKEN.nook.r }].some((i) => Math.hypot(u - i.at[0], o - i.at[1]) < i.r);

  it('die Seeds der Prüfung liegen in allen vier Lagen, gerade hinter dem Gang und neben ihm', () => {
    const lagen = (seeds: readonly number[]) => new Set(seeds.map((s) => key(wolkenWorld(s).gates.get('wolken')!.out)));
    expect(lagen(PLACES.filter((s) => placeOf(s).side)).size).toBe(4);
    expect(lagen(PLACES.filter((s) => !placeOf(s).side)).size).toBe(4);
  });

  it.each(PLACES)(
    'Seed %i: Ausbuchtung außen, sonst zum Tor hin (9 vom Bett, ≥ 6 vom Portal am Tor); Gieß-Wölkchen fern von Ankunft und Kopf von C; nichts auf o ≤ 1',
    (seed) => {
      const w = wolkenWorld(seed);
      const { place, out: uo } = uoOf(seed);
      const bed = w.homes.wolken.bed;
      const bad: string[] = [];
      const home = [...uo].find(([k]) => {
        const c = w.cell(...(k.split(',').map(Number) as [number, number]));
        return c.portal?.side === 'home' && c.portal.at === 'centre';
      })?.[1];
      const sides = [
        [kuschel.at[0] - ring, kuschel.at[1] - 2],
        [kuschel.at[0], kuschel.at[1] - ring],
      ] as const;
      const nook = sides.find((p) => place.at(...p)[1] - bed[1] >= -2) ?? sides[0];
      if (!home || key(home) !== key(nook)) bad.push(`Ausbuchtung ${home?.join(',')} statt ${nook.join(',')}`);
      if (Math.hypot(nook[0] - WOLKEN.portal[0], nook[1] - WOLKEN.portal[1]) < 6) bad.push('Ausbuchtung am Portal');
      const rain = decoAt(w, uo, 'raincloud');
      const cHead = bridgeHead(BRIDGES.find((b) => b.id === 'c')!);
      const far = (p: readonly number[]) =>
        Math.min(
          Math.hypot(p[0]! - ankunft.at[0], p[1]! - ankunft.at[1]),
          Math.hypot(p[0]! - cHead[0], p[1]! - cHead[1]),
        );
      if (rain.length !== 1 || far(rain[0]!) < 6) bad.push(`Gieß-Wölkchen ${rain.map((p) => p.join(',')).join(' ')}`);
      for (const deco of ['raincloud', 'starlantern', 'rainbowswitch', 'klangstein', 'portal', 'portalrim'])
        for (const [u, o] of decoAt(w, uo, deco)) if (o <= 1) bad.push(`${deco} ${u},${o} an der Mündung`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(PLACES)(
    'Seed %i: Schalter nur an B, C, D auf ihren Plätzen (`switchSpots`), erstes Ziel B; Wolkenhaufen an ihrem Platz, fern von Köpfen, Schaltern, Laternen und Trampolin',
    (seed) => {
      const w = wolkenWorld(seed);
      const { out: uo } = uoOf(seed);
      const bad: string[] = [];
      const switches = [...uo].flatMap(([k, p]) => {
        const c = w.cell(...(k.split(',').map(Number) as [number, number]));
        return c.deco === 'rainbowswitch' ? [{ p, note: c.note }] : [];
      });
      if (switches.length !== 3) bad.push(`${switches.length} Schalter`);
      for (const b of BRIDGES) {
        const sw = switches.find((x) => x.note === noteOf(b.id));
        if (!sw || !switchSpots(b).some((q) => key(q) === key(sw.p))) bad.push(`Schalter ${b.id} ${sw?.p.join(',')}`);
      }
      if (BRIDGE_SIGHTS.find((x) => x.first)?.id !== 'wolken:bruecke-b') bad.push('erstes Ziel nicht B');
      const heaps = decoAt(w, uo, 'cloudheap');
      const want = WOLKEN.heaps.map(([du, dv]) => [huepf.at[0] + du, huepf.at[1] + dv] as const);
      if (heaps.map(key).sort().join(' ') !== want.map(key).sort().join(' ')) bad.push(`Haufen ${heaps.join(' ')}`);
      const heads = BRIDGES.flatMap((b) => [bridgeHead(b), bridgeHead(flip(b))]);
      const fixed = [...switches.map((x) => x.p), ...decoAt(w, uo, 'starlantern')];
      const mid = trampolineSpots()[4]!;
      const k = WOLKEN.fill.keep;
      for (const p of want) {
        if (heads.some((h) => Math.hypot(p[0] - h[0], p[1] - h[1]) < 4)) bad.push(`Haufen ${p.join(',')} am Kopf`);
        if (fixed.some((q) => cheb(p, q) < 2)) bad.push(`Haufen ${p.join(',')} neben Schalter oder Laterne`);
        if (Math.hypot(p[0] - mid[0], p[1] - mid[1]) <= k.play + k.heap) bad.push(`Haufen ${p.join(',')} am Trampolin`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(PLACES)(
    'Seed %i: Gedränge am Tor – zwei Felder um den Weg Mündung → Bett → Köpfe von B, C, D nur Flaches auf der Bettwolke (außer Garten, Bett, Schalter der Brücken am Weg)',
    (seed) => {
      const w = wolkenWorld(seed);
      const { place, out: uo } = uoOf(seed);
      const bed = w.homes.wolken.wake[0]!;
      const nook = [...uo].find(([k]) => {
        const c = w.cell(...(k.split(',').map(Number) as [number, number]));
        return c.portal?.side === 'home' && c.portal.at === 'centre';
      })![1];
      const bad: string[] = [];
      const legs = [
        { from: place.at(0, 1), to: bed, own: -1 },
        ...BRIDGES.map((b) => ({ from: bed, to: place.at(...bridgeHead(b)), own: noteOf(b.id) })),
      ];
      for (const { from, to, own } of legs) {
        const way = wayOf(w, from, to);
        if (!way.length) {
          bad.push(`kein Weg ${key(from)} → ${key(to)}`);
          continue;
        }
        const on = new Set(way.map(key));
        // Schalter stehen wie Pfeiler neben dem Weg auf ihre Brücke: der am Ziel und die der Brücken unterwegs
        const crossed = new Set([
          own,
          ...way.map((q) => w.cell(...q)).flatMap((c) => (c.ground === 'rainbow' ? [c.note] : [])),
        ]);
        for (const [k, [u, o]] of uo) {
          const p = k.split(',').map(Number) as [number, number];
          const c = w.cell(...p);
          if (!c.solid || c.deco === 'cloudpuff' || c.garden || c.deco === 'bed' || on.has(k)) continue;
          if (c.deco === 'rainbowswitch' && crossed.has(c.note)) continue;
          if (!BED_CLOUD(u, o, nook)) continue;
          if (way.some((q) => cheb(q, p) <= 2)) bad.push(`${c.deco} ${u},${o} am Weg nach ${key(to)}`);
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

const WOLKEN_IDS = Object.keys(WOLKEN_SPECIES) as WolkenSpeciesId[];
const wolkenRegion = REGIONS.find((r) => r.id === 'wolken')!;

/**
 * Die Wege des Kinds in einer Welt: Mündung → Bett, Bett → Köpfe von B, C, D; seit U7 (#51) über die Inseln: am anderen
 * Ende von B zum Kopf von D, am anderen Ende von D zum Gipfel (Halt von T1), am anderen Ende von C zum Halt von T2; seit
 * #27 Bett → Blasenring der Glitzerblase
 */
function legsOf(seed: number, w: World): (readonly [Point, Point])[] {
  const at = placeOf(seed).at;
  const bed = w.homes.wolken.wake[0]!;
  const b = (id: string) => BRIDGES.find((x) => x.id === id)!;
  const [t1, t2] = FERRIES.map((f) => at(...f.home)) as [Point, Point];
  return [
    [at(0, 1), bed],
    ...BRIDGES.map((x) => [bed, at(...bridgeHead(x))] as const),
    [at(...bridgeHead(flip(b('b')))), at(...bridgeHead(b('d')))],
    [at(...bridgeHead(flip(b('d')))), t1],
    [at(...bridgeHead(flip(b('c')))), t2],
    [bed, at(...WOLKEN.blase.halt)], // seit #27 zum Blasenring der Glitzerblase
  ];
}

describe('Füllung (Umbau U5 #49): flach, frei an der Sperrliste, mindestens 7 Kulisse je 100 Felder', () => {
  const KULISSE = new Set(['cloudclover', 'kitepole', ...FILLS]); // seit #71 der Papierdrache, er nimmt ein Feld
  /** Fehler der Füllung einer Welt und ihre Zahlen: begehbare Felder, Kulisse, neue Felder, Laternen */
  type Shut = [readonly number[], number][];
  /** Die Sperrliste der Füllung [quer, vom Tor weg] mit Radius */
  function shutOf(): Shut {
    const k = WOLKEN.fill.keep;
    return [
      [[0, 1], k.mouth],
      [WOLKEN.gateStone, k.stone],
      [WOLKEN.portal, k.portal],
      ...BRIDGES.flatMap((b): Shut => [
        [bridgeHead(b), k.head],
        [bridgeHead(flip(b)), k.head],
      ]),
      [[ISLES.huepf.at[0] + WOLKEN.trampoline[0], ISLES.huepf.at[1] + WOLKEN.trampoline[1]], k.play],
      ...WOLKEN.ferries.flatMap((f): Shut => [
        [f.home, k.halt],
        [f.out, k.halt],
      ]),
      [WOLKEN.blase.halt, k.halt], // Blasenring (#27)
    ];
  }
  const AROUND8 = [...Object.values(DIRS), [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
  /** Fehler eines Türmchens (U7 #51): nur auf Hüpfwolke, Blütenwolke und Berg, fern der Sperrliste, nicht am Regenbogenboden */
  function towerFaults(c: WCell, shut: Shut, u: number, o: number, around: readonly WCell[]): string[] {
    const at = `Türmchen ${u},${o}`;
    const bad: string[] = [];
    const isle = WOLKEN.towers.isles.find(
      (id) => Math.hypot(u - ISLES[id].at[0], o - ISLES[id].at[1]) < ISLES[id].r - 1,
    );
    if (!isle) bad.push(`${at}: nicht auf Hüpf-, Blütenwolke oder Berg`);
    if (around.some((x) => x.ground === 'rainbow')) bad.push(`${at}: am Regenbogenboden`);
    if (shut.some(([q, r]) => Math.hypot(u - q[0]!, o - q[1]!) <= r)) bad.push(`${at}: auf der Sperrliste`);
    if (!(WOLKEN_COLORS.blooms as readonly string[]).includes(c.color!)) bad.push(`${at}: Fähnchen ${c.color}`);
    return bad;
  }
  /** Fehler eines festen Dings der Füllung (Laterne, Türmchen): fest, ringsum nichts Festes und keine Plattform */
  function fixedFaults(w: World, shut: Shut, u: number, o: number, p: Point): string[] {
    const c = w.cell(...p);
    const n = AROUND8.map(([dx, dy]) => w.cell(p[0] + dx, p[1] + dy));
    const bad =
      !c.solid || n.some((x) => x.portal || (x.solid && x.deco !== 'cloudpuff'))
        ? [`${c.deco} ${u},${o}: lose oder eng`]
        : [];
    return c.deco === 'cloudtower' ? [...bad, ...towerFaults(c, shut, u, o, n)] : bad;
  }
  /** Fehler eines Felds der Füllung (ohne Klee) an [quer, vom Tor weg], Feld `p` */
  function fillFaults(w: World, shut: Shut, u: number, o: number, p: Point): string[] {
    const c = w.cell(...p);
    const bed = w.homes.wolken.bed;
    const at = `${c.deco} ${u},${o}`;
    const bad: string[] = [];
    if (c.ground !== 'cloud' || c.garden || c.portal || c.lane) bad.push(`${at}: auf ${c.ground}`);
    if ((u / WOLKEN.shape.rx) ** 2 + ((o - WOLKEN.shape.ry) / WOLKEN.shape.ry) ** 2 >= 1 || o <= 1)
      bad.push(`${at}: außerhalb der Fläche`);
    if (c.deco === 'starlantern' || c.deco === 'cloudtower' || c.deco === 'kitepole')
      return [...bad, ...fixedFaults(w, shut, u, o, p)];
    if (c.solid) bad.push(`${at}: fest`);
    if (shut.some(([q, r]) => Math.hypot(u - q[0]!, o - q[1]!) <= r)) bad.push(`${at}: auf der Sperrliste`);
    if (Math.hypot(p[0] - bed[0], p[1] - bed[1]) <= WOLKEN.fill.keep.garden) bad.push(`${at}: im Garten`);
    const onStar = Math.hypot(u - ISLES.stern.at[0], o - ISLES.stern.at[1]) < ISLES.stern.r;
    if (c.deco === 'stardust' && !onStar && c.h < WOLKEN.fill.dust) bad.push(`${at}: Sternstaub unten`);
    if (c.deco === 'cloudflower' && (onStar || !(WOLKEN_COLORS.blooms as readonly string[]).includes(c.color!)))
      bad.push(`${at}: Blume ${c.color}`);
    return bad;
  }
  /** Fehler der Füllung einer Welt und ihre Zahlen: begehbare Felder, Kulisse, neue Felder, Laternen */
  function fillOf(seed: number, w: World) {
    const place = placeOf(seed);
    const shut = shutOf();
    const bad: string[] = [];
    let [walk, kulisse, fresh, lamps, towers] = [0, 0, 0, 0, 0];
    for (let o = 0; o <= 2 * WOLKEN.shape.ry + WOLKEN.margin; o++)
      for (let u = -WOLKEN_ROOM.rx; u <= WOLKEN_ROOM.rx; u++) {
        const p = place.at(u, o);
        const c = w.cell(...p);
        if (c.region === 'wolken' && standHeight(w, [], ...p) !== null) walk++;
        if (!c.deco || !KULISSE.has(c.deco)) continue;
        kulisse++;
        if (c.deco === 'cloudclover') continue;
        fresh++;
        if (c.deco === 'starlantern') lamps++;
        if (c.deco === 'cloudtower') towers++;
        bad.push(...fillFaults(w, shut, u, o, p));
      }
    return { bad, walk, kulisse, fresh, lamps, towers };
  }

  it.each(SEEDS)(
    'Seed %i: Kulisse je 100 begehbare Felder 7 bis 10,5, ≈ 52–61 neue Felder, 6–8 Laternen, bis 12 Türmchen; nichts auf der Sperrliste',
    (seed) => {
      const w = wolkenWorld(seed);
      const { bad, walk, kulisse, fresh, lamps, towers } = fillOf(seed, w);
      // seit U7 (#51) nimmt jedes Türmchen der flachen Füllung ein Feld: Die Kulisse bleibt bei ≈ 8, nicht übertrieben
      if ((kulisse / walk) * 100 < 7 || (kulisse / walk) * 100 > 10.5) bad.push(`Kulisse ${kulisse} je ${walk}`);
      if (towers < 1 || towers > WOLKEN.towers.count) bad.push(`${towers} Türmchen`);
      if (fresh < 52 || fresh > 64) bad.push(`${fresh} neue Felder`);
      if (lamps < 6 || lamps > WOLKEN.fill.lanterns.length) bad.push(`${lamps} Laternen`); // seit U6 (#50) 6–8
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Laternen, Türmchen und Papierdrache machen keinen Weg länger (Mündung → Bett, Bett → Köpfe von B, C, D, über die Inseln zu Brückenkopf und Halt)',
    (seed) => {
      const w = wolkenWorld(seed);
      /** Schritte von `from` zu jedem Feld; `lamps`: Laternen und Türmchen als Boden */
      const stepsFrom = (from: Point, lamps: boolean) => {
        const height = (p: Point) => {
          const c = w.cell(...p);
          const fixed = c.deco === 'starlantern' || c.deco === 'cloudtower' || c.deco === 'kitepole';
          return lamps && fixed ? c.h : standHeight(w, [], ...p);
        };
        const dist = new Map([[key(from), 0]]);
        const queue = [from];
        for (let i = 0; i < queue.length; i++) {
          const p = queue[i]!;
          const h = height(p)!;
          for (const [dx, dy] of Object.values(DIRS)) {
            const q: Point = [p[0] + dx, p[1] + dy];
            const n = height(q);
            if (dist.has(key(q)) || n === null || n - h > 1 || w.realm(...q) !== 'wolken') continue;
            dist.set(key(q), dist.get(key(p))! + 1);
            queue.push(q);
          }
        }
        return dist;
      };
      const bad: string[] = [];
      for (const [from, to] of legsOf(seed, w)) {
        const [real, free] = [stepsFrom(from, false).get(key(to)), stepsFrom(from, true).get(key(to))];
        if (real === undefined || real !== free) bad.push(`${key(from)} → ${key(to)}: ${real} statt ${free}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('Stände von vor U5: eine Position auf jetzt leerem Himmel (alte Blütenwolke, alte Brücke E) wacht im Wolkenbett auf', () => {
    const w = wolkenWorld(1);
    const at = placeOf(1).at;
    for (const old of [
      [-15, 42],
      [-15, 48],
      [2, 46],
    ] as [number, number][]) {
      const p = at(...old);
      expect(w.cell(...p).ground, `${old.join(',')}`).toBe('sky');
      const s = initialState(w, { openGates: ['eis', 'wolken'], position: [p[0], p[1]] });
      expect([s.player.x, s.player.y]).toEqual(w.homes.wolken.bed);
    }
  });
});

describe('Höhe und Himmel (U7 #51): Wolkentürmchen, treibende Wölkchen, Lieblingsorte der Tiere', () => {
  // wie „Plätze (U6 #50)“: dazu Welten neben dem Gang, alle vier Lagen
  const PLACES = [...new Set([...SEEDS, 48, 123, 147, 273, 6, 39, 5, 4])];
  const { ankunft, kuschel } = ISLES;
  /** [quer, vom Tor weg] je Feld der Wolkenwelt */
  function uoOf(seed: number) {
    const place = placeOf(seed);
    const out = new Map<string, [number, number]>();
    for (let o = -WOLKEN.margin; o <= 2 * WOLKEN_ROOM.ry; o++)
      for (let u = -WOLKEN_ROOM.rx; u <= WOLKEN_ROOM.rx; u++) out.set(key(place.at(u, o)), [u, o]);
    return out;
  }
  /** Felder bis zwei (auch schräg) neben den Wegen des Kinds (`legsOf`, je ein kürzester Weg wie das Kind läuft) */
  function stripesOf(seed: number, w: World) {
    const out = new Set<string>();
    const bad: string[] = [];
    for (const [from, to] of legsOf(seed, w)) {
      const way = wayOf(w, from, to);
      if (!way.length) bad.push(`kein Weg ${key(from)} → ${key(to)}`);
      for (const [x, y] of way)
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) out.add(key([x + dx, y + dy]));
    }
    return { out, bad };
  }

  /**
   * Fehler des Papierdrachen (#71): genau ein Pfahl, auf der Blütenwolke, nie im Streifen an den Wegen, ringsum nichts
   * Festes, kein Regenbogenboden, nicht an Schleife, Ring, Brückenköpfen und Halten
   */
  function kiteFaults(w: World, uo: ReadonlyMap<string, [number, number]>, stripes: ReadonlySet<string>): string[] {
    const bad: string[] = [];
    const poles = [...uo].filter(
      ([k]) => w.cell(...(k.split(',').map(Number) as [number, number])).deco === 'kitepole',
    );
    if (poles.length !== 1) bad.push(`${poles.length} Pfähle`);
    const lane = lanePath();
    const { blueten } = ISLES;
    const k = WOLKEN.fill.keep;
    const keep: [readonly number[], number][] = [
      [WOLKEN.blase.halt, k.halt + 2],
      ...WOLKEN.ferries.map((f): [readonly number[], number] => [f.home, k.halt]),
      ...BRIDGES.flatMap((b): [readonly number[], number][] => [
        [bridgeHead(b), k.head],
        [bridgeHead(flip(b)), k.head],
      ]),
    ];
    for (const [pk, [u, o]] of poles) {
      const p = pk.split(',').map(Number) as [number, number];
      const c = w.cell(...p);
      if (!c.solid || c.ground !== 'cloud' || c.lane || c.garden) bad.push(`Pfahl ${u},${o}: ${c.ground}`);
      if (Math.hypot(u - blueten.at[0], o - blueten.at[1]) >= blueten.r - 1)
        bad.push(`Pfahl ${u},${o}: nicht auf der Blütenwolke`);
      if (stripes.has(pk)) bad.push(`Pfahl ${u},${o} am Weg`);
      if (lane.some(([lu, lo]) => Math.hypot(u - lu, o - lo) < 3)) bad.push(`Pfahl ${u},${o} an der Schleife`);
      if (keep.some(([q, r]) => Math.hypot(u - q[0]!, o - q[1]!) <= r)) bad.push(`Pfahl ${u},${o} auf der Sperrliste`);
      for (const [dx, dy] of [...Object.values(DIRS), [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const n = w.cell(p[0] + dx, p[1] + dy);
        if (n.portal || n.ground === 'rainbow' || (n.solid && n.deco !== 'cloudpuff'))
          bad.push(`Pfahl ${u},${o} neben ${n.deco ?? n.ground}`);
      }
    }
    return bad;
  }

  it.each(PLACES)(
    'Seed %i: Türmchen nur auf Hüpfwolke, Blütenwolke und Berg (nie auf der Bettwolke), je Insel höchstens 4, 4 voneinander, nie im Streifen an den Wegen; ebenso frei genau ein Papierdrache am Pfahl auf der Blütenwolke (#71)',
    (seed) => {
      const w = wolkenWorld(seed);
      const uo = uoOf(seed);
      const { out: stripes, bad } = stripesOf(seed, w);
      const towers = [...uo].filter(
        ([k]) => w.cell(...(k.split(',').map(Number) as [number, number])).deco === 'cloudtower',
      );
      if (!towers.length || towers.length > WOLKEN.towers.count) bad.push(`${towers.length} Türmchen`);
      const per = new Map<string, number>();
      for (const [k, [u, o]] of towers) {
        const isle = WOLKEN.towers.isles.find(
          (id) => Math.hypot(u - ISLES[id].at[0], o - ISLES[id].at[1]) < ISLES[id].r - 1,
        );
        per.set(isle ?? '?', (per.get(isle ?? '?') ?? 0) + 1);
        const nook = Math.hypot(u - (kuschel.at[0] - HOMES.wolken.portalRing), o - kuschel.at[1]) < WOLKEN.nook.r + 2;
        if ([ankunft, kuschel].some((i) => Math.hypot(u - i.at[0], o - i.at[1]) < i.r + 1) || nook)
          bad.push(`Türmchen ${u},${o} auf der Bettwolke`);
        if (stripes.has(k)) bad.push(`Türmchen ${u},${o} am Weg`);
        for (const [, q] of towers)
          if ((q[0] !== u || q[1] !== o) && Math.hypot(u - q[0], o - q[1]) < WOLKEN.towers.apart)
            bad.push(`Türmchen ${u},${o} neben ${q.join(',')}`);
      }
      for (const [id, n] of per) if (id === '?' || n > WOLKEN.towers.per) bad.push(`${n} Türmchen auf ${id}`);
      bad.push(...kiteFaults(w, uo, stripes));
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(PLACES)(
    'Seed %i: das erste Tier jeder Art wohnt an seinem Lieblingsort (Trog, Pfütze, Trampolin, Büsche, Hang), nicht im Streifen an den Wegen, nicht auf Plattform, Schalter oder Laterne',
    (seed) => {
      const w = wolkenWorld(seed);
      const uo = uoOf(seed);
      const { out: stripes, bad } = stripesOf(seed, w);
      const theme: Record<string, (c: ReturnType<World['cell']>) => boolean> = {
        trough: (c) => c.deco === 'cloudtrough',
        rain: (c) => c.deco === 'raincloud',
        trampoline: (c) => c.deco === 'trampoline',
        bushes: (c) => c.deco === 'rainbowbush',
        slope: (c) => c.ground === 'cloud' && c.h >= WOLKEN.slope,
      };
      for (const { species, near, isle } of WOLKEN.animals) {
        const home = w.spawns.get(`wolken:${species}`);
        if (!home) {
          bad.push(`${species}: kein Wohnort`);
          continue;
        }
        const c = w.cell(...home);
        // die flache Füllung kommt erst nach den Wohnorten (Blumen, Sternstaub darf darunter liegen), Festes nie
        if (c.solid || c.portal || c.garden || c.ground !== 'cloud') bad.push(`${species}: auf ${c.deco ?? c.ground}`);
        if (stripes.has(key(home))) bad.push(`${species} ${uo.get(key(home))?.join(',')} am Weg`);
        const mid = ISLES[isle].at;
        const spots = [...uo].filter(([k, [u, o]]) => {
          const q = k.split(',').map(Number) as [number, number];
          return Math.hypot(u - mid[0], o - mid[1]) < ISLES[isle].r && theme[near]!(w.cell(...q));
        });
        const d = Math.min(...spots.map(([k]) => cheb(k.split(',').map(Number), home)));
        if (!(d <= 4)) bad.push(`${species} ${d} fern von ${near}`); // so nah, wie `haunt` 4 es hält
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(PLACES)(
    'Seed %i: 6–8 treibende Wölkchen über Himmel: nie auf der Schleife (≥ 2 fern), nicht über Mündung und Steg, fern von Inseln und Brücken, je 7 voneinander',
    (seed) => {
      const w = wolkenWorld(seed);
      const uo = uoOf(seed);
      const lane = lanePath().map((q) => fieldOf(seed, q));
      const tracks = driftTracks(w);
      const bad: string[] = [];
      if (tracks.length < WOLKEN.drift.count[0] || tracks.length > WOLKEN.drift.count[1])
        bad.push(`${tracks.length} Wölkchen`);
      const span = Math.ceil(WOLKEN.drift.swing);
      const near = [-2, -1, 0, 1, 2].flatMap((ey) => [-2, -1, 0, 1, 2].map((ex) => [ex, ey] as const));
      const cells = tracks.flatMap(([x, y]) =>
        Array.from({ length: 2 * span + 1 }, (_, i): Point => [x - span + i, y]),
      );
      for (const [x, y] of cells) {
        const at = uo.get(key([x, y]));
        if (!at || at[1] <= 1) bad.push(`${x},${y}: über Mündung oder Steg`);
        if (lane.some((q) => Math.hypot(x - q[0], y - q[1]) < WOLKEN.drift.gap)) bad.push(`${x},${y}: an der Schleife`);
        if (near.some(([ex, ey]) => w.cell(x + ex, y + ey).ground !== 'sky')) bad.push(`${x},${y}: nah am Boden`);
      }
      tracks.forEach((p, i) =>
        tracks.forEach((q, j) => {
          if (i < j && Math.hypot(p[0] - q[0], p[1] - q[1]) < WOLKEN.drift.apart) bad.push(`${key(p)} neben ${key(q)}`);
        }),
      );
      expect([...new Set(bad)], `Seed ${seed}`).toEqual([]);
    },
  );

  it('die Wölkchen treiben hin und her (höchstens `swing` weit) und stehen still bei reduzierter Bewegung und „Kamera bewegen: aus“; nur in der Wolkenwelt', () => {
    const w = wolkenWorld(7);
    const tracks = driftTracks(w);
    const s = { ...initialState(w, {}), sleeping: false };
    const inside = { ...s, player: { ...s.player, x: w.homes.wolken.bed[0], y: w.homes.wolken.bed[1] + 1 } };
    const at = (now: number, more: { reduced?: boolean; calm?: boolean } = {}) =>
      driftBodies(inside, w, { now, frac: 0, reduced: false, lit: false, ...more });
    const xs = (now: number, more?: { reduced?: boolean; calm?: boolean }) => at(now, more).map((b) => b.x);
    expect(at(0)).toHaveLength(tracks.length);
    expect(xs(0)).not.toEqual(xs(5000)); // es treibt
    for (let t = 0; t < 60000; t += 1000)
      at(t).forEach((b, i) => expect(Math.abs(b.x - tracks[i]![0])).toBeLessThanOrEqual(WOLKEN.drift.swing));
    for (const still of [{ reduced: true }, { calm: true }]) {
      expect(xs(0, still)).toEqual(xs(5000, still));
      expect(xs(0, still)).toEqual(tracks.map((p) => p[0]));
      expect(new Set(at(3000, still).map((b) => b.z))).toEqual(new Set([WOLKEN.drift.z]));
    }
    expect(at(0).every((b) => b.foot === 0 && b.key === 'wolken:drift')).toBe(true);
    const away = { ...s, player: { ...s.player, x: w.homes.lichtung.bed[0], y: w.homes.lichtung.bed[1] } };
    expect(driftBodies(away, w, { now: 0, frac: 0, reduced: false, lit: false })).toEqual([]);
  });
});

describe('Tiere der Wolkenwelt', () => {
  it('acht Arten zu je vier (32): die vier des ersten Teils vorn, die vier neuen dahinter; nur in der Wolkenwelt, nie in der Landschaft', () => {
    expect(WOLKEN_IDS).toEqual([
      'wolkenalpaka',
      'flamingo',
      'ara',
      'einhornfohlen',
      'pfau',
      'regenbogenfalter',
      'wolkenkaetzchen',
      'sternkaefer',
    ]);
    expect(WOLKEN_IDS.slice(4)).toEqual(WOLKEN_NEW);
    expect(WOLKEN_IDS.map((id) => WOLKEN_SPECIES[id].name)).toEqual([
      'Wolkenalpaka',
      'Flamingo',
      'Ara',
      'Einhornfohlen',
      'Pfau',
      'Regenbogenfalter',
      'Wolkenkätzchen',
      'Sternkäfer',
    ]);
    expect(wolkenRegion.animals.map((a) => a.species)).toEqual(WOLKEN_IDS);
    expect(regionAnimalList(wolkenRegion)).toHaveLength(32);
    for (const id of WOLKEN_IDS) {
      expect(SPECIES[id], id).toBe(WOLKEN_SPECIES[id]);
      for (const r of REGIONS.filter((g) => g.id !== 'wolken'))
        expect(r.animals.some((a) => a.species === id)).toBe(false);
      expect(speciesOf(`wolken:${id}:4`)).toBe(id);
    }
    expect(WOLKEN.animals.map((a) => [a.species, a.isle])).toEqual([
      ['wolkenalpaka', 'kuschel'],
      ['flamingo', 'kuschel'],
      ['ara', 'huepf'],
      ['einhornfohlen', 'blueten'],
      ['pfau', 'huepf'],
      ['regenbogenfalter', 'blueten'],
      ['wolkenkaetzchen', 'berg'],
      ['sternkaefer', 'berg'],
    ]);
  });

  it('Töne wie im Plan, pentatonisch, keiner tiefer als 220 Hz; Gangarten', () => {
    const PENTA = [0, 2, 4, 7, 9];
    const tone = (id: WolkenSpeciesId) => WOLKEN_SPECIES[id].tone;
    expect(tone('wolkenalpaka')).toMatchObject({ notes: [261.63], wave: 'sine', len: 0.3 }); // „hmm“, C4
    expect(tone('flamingo')).toMatchObject({ notes: [392], wave: 'triangle', len: 0.2 }); // „tröt“, G4
    expect(tone('ara')).toMatchObject({ notes: [587.33] }); // „rah“, D5
    expect(tone('einhornfohlen')).toMatchObject({ notes: [783.99, 1046.5] }); // Glöckchen G5–C6
    expect(tone('pfau')).toMatchObject({ notes: [523.25, 659.25, 783.99] }); // leiser Akkord C–E–G
    expect(tone('regenbogenfalter')).toMatchObject({ notes: [880] }); // Glöckchen A5
    expect(tone('wolkenkaetzchen')).toMatchObject({ notes: [659.25] }); // „mau“, E5
    expect(tone('sternkaefer').notes[0]).toBe(659.25); // Klick E5
    for (const id of WOLKEN_IDS) {
      expect(Math.min(...tone(id).notes), id).toBeGreaterThanOrEqual(220);
      for (const f of tone(id).notes)
        expect(PENTA, `${id} ${f}`).toContain(((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12);
    }
    expect(Object.fromEntries(WOLKEN_IDS.map((id) => [id, WOLKEN_SPECIES[id].gait]))).toEqual({
      wolkenalpaka: 'huepfen',
      flamingo: 'watscheln',
      ara: 'huepfen',
      einhornfohlen: 'huepfen',
      pfau: 'watscheln',
      regenbogenfalter: 'flattern',
      wolkenkaetzchen: 'huschen',
      sternkaefer: 'huschen',
    });
  });

  it('das Paket trägt die Modelle ein (fein, die Grundform als Umriss)', () => {
    for (const id of WOLKEN_IDS) {
      expect(SPECIES[id].parts, id).toBe(WOLKEN_FINE_MODELS[id]);
      expect(SPECIES[id].outline, id).toBe(WOLKEN_MODELS[id]);
      expect(WOLKEN_MODELS[id].length, id).toBeGreaterThan(8);
    }
    expect(WOLKEN_PACK.models).toEqual({ ...WOLKEN_FINE_MODELS, drache: DRACHE_FINE }); // dazu Glitzi (Lieferung 3)
    expect(WOLKEN_PACK.outlines).toEqual({ ...WOLKEN_MODELS, drache: DRACHE_MODEL });
  });

  it.each(SEEDS)(
    'Seed %i: alle 32 Tiere wohnen auf eigenen, zu Fuß erreichbaren Feldern ihrer Insel (nie auf der Sternwolke); der erste Flamingo an der Pfütze',
    (seed) => {
      const w = wolkenWorld(seed);
      const reach = reachOf(seed, w).foot;
      const bad: string[] = [];
      const seen = new Set<string>();
      for (const { id, species } of regionAnimalList(wolkenRegion)) {
        const at = w.spawns.get(id);
        if (!at) {
          bad.push(`${id}: kein Wohnort`);
          continue;
        }
        if (seen.has(key(at))) bad.push(`${id}: Feld doppelt`);
        seen.add(key(at));
        const c = w.cell(...at);
        if (c.ground !== 'cloud' || c.solid || c.garden || !reach.has(key(at)))
          bad.push(`${id}: ${key(at)} ${c.ground}`);
        const isle = ISLES[WOLKEN.animals.find((a) => a.species === species)!.isle];
        const mid = fieldOf(seed, isle.at);
        if (Math.hypot(at[0] - mid[0], at[1] - mid[1]) >= isle.r - 1) bad.push(`${id}: nicht auf seiner Insel`);
      }
      const rain = cellsOf(seed).find((p) => w.cell(...p).deco === 'raincloud')!;
      const flamingo = w.spawns.get('wolken:flamingo')!;
      if (Math.max(Math.abs(flamingo[0] - rain[0]), Math.abs(flamingo[1] - rain[1])) > 2)
        bad.push('Flamingo fern der Pfütze');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 12)))(
    'Seed %i: jedes Tier lässt sich treffen: Hineinlaufen, dann ist es getroffen und folgt',
    (seed) => {
      const w = wolkenWorld(seed);
      const s0 = { ...initialState(w, {}), sleeping: false };
      const bad: string[] = [];
      for (const { id } of regionAnimalList(wolkenRegion)) {
        const a = s0.animals.find((t) => t.id === id);
        if (!a) {
          bad.push(`${id} fehlt`);
          continue;
        }
        const from = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(([, [dx, dy]]) => {
          const [x, y] = [a.x - dx, a.y - dy];
          return standHeight(w, [], x, y) !== null && canStep(w, [], x, y, a.x, a.y) !== undefined;
        });
        if (!from) {
          bad.push(`${id}: kein Nachbarfeld`);
          continue;
        }
        const [dir, [dx, dy]] = from;
        // ein anderes Tier dort geht aus dem Weg (in einer Ecke kann ein Nachbar den Zugang besetzen, Seed 221)
        const others = s0.animals.filter((t) => t.x !== a.x - dx || t.y !== a.y - dy);
        const s = step({ ...s0, animals: others, player: { x: a.x - dx, y: a.y - dy, dir } }, w, {
          type: 'move',
          dir,
        }).state;
        if (!s.met.includes(id)) bad.push(`${id}: nicht getroffen`);
        if (s.animals.find((t) => t.id === id)?.mode !== 'follow') bad.push(`${id}: folgt nicht`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('die Leiste zeigt in der Wolkenwelt genau ihre acht Arten; getroffen genügt zum Abhaken', () => {
    const w = wolkenWorld(1);
    const s = { ...initialState(w, {}), met: ['wolken:flamingo', 'wolken:ara:3'] };
    const groups = slots(s, 'wolken');
    expect(groups).toHaveLength(1);
    const bar = groups[0]!;
    expect(bar.map((x) => x.species)).toEqual(WOLKEN_IDS);
    expect(Object.fromEntries(bar.map((x) => [x.species, x.met]))).toEqual({
      wolkenalpaka: false,
      flamingo: true,
      ara: true,
      einhornfohlen: false,
      pfau: false,
      regenbogenfalter: false,
      wolkenkaetzchen: false,
      sternkaefer: false,
    });
  });
});

type Q = Part;
const lo = (q: Q) => [q[0], q[1], q[2]] as const;
const hi = (q: Q) => [q[0] + q[3], q[1] + q[4], q[2] + q[5]] as const;
const overlap = (a: Q, b: Q) => [0, 1, 2].map((i) => Math.min(hi(a)[i]!, hi(b)[i]!) - Math.max(lo(a)[i]!, lo(b)[i]!));
const shared = (a: Q, b: Q) => overlap(a, b).reduce((v, o) => v * Math.max(0, o), 1);
const touching = (a: Q, b: Q) => overlap(a, b).every((o) => o >= -1e-6);
const hull = (all: readonly Q[]) =>
  [0, 1, 2].map((i) => [Math.min(...all.map((p) => lo(p)[i]!)), Math.max(...all.map((p) => hi(p)[i]!))] as const);

describe('Feinheit und Farben der Tiere der Wolkenwelt', () => {
  it('Zusatzteile in der Hülle (±0,05), stecken in nichts, berühren ihr Teil; Muster je Material; Grundform bleibt', () => {
    const bad: string[] = [];
    for (const id of WOLKEN_IDS) {
      const { extra, by } = WOLKEN_ANIMAL_FINE[id];
      const base = WOLKEN_MODELS[id];
      const fine = WOLKEN_FINE_MODELS[id];
      if (
        JSON.stringify(fine.slice(0, base.length).map((p) => p.slice(0, 7))) !==
        JSON.stringify(base.map((p) => p.slice(0, 7)))
      )
        bad.push(`${id}: Grundform geändert`);
      const added = fine.slice(base.length);
      if (added.length !== extra.length) bad.push(`${id}: Zusatzteile`);
      const h0 = hull(base);
      for (const p of added) {
        if (hull([p]).some(([a, b], i) => a < h0[i]![0] - 0.05 || b > h0[i]![1] + 0.05)) bad.push(`${id}: ragt heraus`);
        if (fine.some((q) => q !== p && shared(p, q) > 1e-9)) bad.push(`${id}: steckt in etwas ${JSON.stringify(p)}`);
        if (!base.some((q) => touching(p, q))) bad.push(`${id}: lose ${JSON.stringify(p)}`);
      }
      if (!fine.some((p) => p[9]?.skin && by[p[6]])) bad.push(`${id}: ohne Muster`);
    }
    expect(bad).toEqual([]);
  });

  it('kein Aktionsgold an den Tieren; Leuchten nur am runden Hörnchen des Fohlens und an den Augen im Rad des Pfaus, kompakt, in Vanille-Tönen', () => {
    const bad: string[] = [];
    const GLOWING: readonly WolkenSpeciesId[] = ['einhornfohlen', 'pfau'];
    for (const id of WOLKEN_IDS)
      for (const p of WOLKEN_FINE_MODELS[id]) {
        if (goldish(p[6]) || (p[7] && goldish(p[7]))) bad.push(`${id}: Gold ${p[6]}`);
        if (p[9]?.halo && (!GLOWING.includes(id) || !SOFT_GLOW.has(p[6]) || !haloCompact(p[3], p[4], p[5])))
          bad.push(`${id}: Leuchten ${p[6]}`);
      }
    expect(bad).toEqual([]);
    expect(WOLKEN_FINE_MODELS.einhornfohlen.filter((p) => p[9]?.halo)).toHaveLength(2);
    expect(WOLKEN_FINE_MODELS.pfau.filter((p) => p[9]?.halo)).toHaveLength(7); // ein Auge je Fächer
  });

  it('die vier Neuen: Rad des Pfaus und Flügel des Falters in den Bändern des Regenbogens, Käfer mit fünf Punkten in Vanille', () => {
    const colors = (id: WolkenSpeciesId) => new Set(WOLKEN_MODELS[id].map((p) => p[6]));
    for (const c of RAINBOW_SOFT) {
      expect(colors('pfau').has(c), `Pfau ${c}`).toBe(true);
      expect(colors('regenbogenfalter').has(c), `Falter ${c}`).toBe(true);
    }
    expect(WOLKEN_FINE_MODELS.sternkaefer.filter((p) => p[6] === '#ffe9a8')).toHaveLength(5);
  });
});
