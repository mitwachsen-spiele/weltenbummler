// Grundriss der Wolkenwelt (Lieferung 1, Plan docs/games/wolkenwelt.md, Tests „Welt“): Lage samt Platz, Inseln und
// Brücke, Zuhause, alles vom Bett zu Fuß erreichbar, niemand steht auf dem Himmel, Rand und Geländer federn zurück,
// kein Aktionsgold an den Dingen. Gebaut mit eingeschaltetem Schalter (`tryWolken`), je Seed einmal.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, roomOf, type Point } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import { WOLKEN_LIVE, tryWolken, wolkenOn } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { CLOUD_STONE } from '../../../../data/games/mitwachsen-stories';
import { WOLKEN, WOLKEN_ROOM } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DIRS } from '../../../../lib/games/front';
import { edgeOf } from '../../mitwachsen-edge';
import { canStep, createWorld, kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor } from '../../test-worlds';
import { bridgeCells } from './mitwachsen-wolken';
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

/** Alle Felder der Wolkenwelt (Gegend `wolken` samt Rand), aus dem Platz, den das Paket sagt */
function cellsOf(seed: number): Point[] {
  tryWolken();
  try {
    return [...kesselPlace(seed, WOLKEN_PACK).cells];
  } finally {
    tryWolken(false);
  }
}

describe('Schalter WOLKEN_LIVE', () => {
  it('ist aus; nur der Blick hinein schaltet ihn für die Seite an', () => {
    expect(WOLKEN_LIVE).toBe(false);
    expect(wolkenOn()).toBe(false);
    const wolken = REGIONS.find((r) => r.id === 'wolken');
    expect(roomOf(wolken)).toBeUndefined(); // ohne Schalter kein Platz: fehlt in der Hüllenrechnung
    tryWolken();
    expect(roomOf(wolken)).toEqual(WOLKEN_ROOM);
  });

  it('ohne Schalter baut auch das geladene Paket nichts: die Welt bleibt wie ohne Paket', () => {
    const [w, bare] = [createWorld(7, [WOLKEN_PACK]), createWorld(7, [])];
    expect(w.worlds).not.toContain('wolken');
    const bed = wolkenWorld(7).homes.wolken.bed;
    expect(w.cell(...bed)).toEqual(bare.cell(...bed));
    expect(w.stones.has('wolkenbett')).toBe(false);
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

  it('Brücke A: drei Felder breit, Stufen höchstens eins, verbindet Ankunft (Höhe 1) und Kuschelwolke (Höhe 2)', () => {
    const { ankunft, kuschel } = WOLKEN.isles;
    const cells = [...bridgeCells(ankunft, kuschel).values()];
    expect(cells.length).toBeGreaterThan(12);
    expect(new Set(cells.map((c) => c.h))).toEqual(new Set([1, 2]));
    expect(new Set(cells.map((c) => c.band)).size).toBe(6); // alle sechs Bänder des Regenbogens
  });
});

describe('Wege und Sicherheit', () => {
  it.each(SEEDS)(
    'Seed %i: vom Bett zu Fuß erreichbar sind beide Inseln, die Brücke, der Steg und alle Dinge',
    (seed) => {
      const w = wolkenWorld(seed);
      const reach = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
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
    const reach = reachable(w, [], w.homes.wolken.wake[0]!);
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

describe('Bild der Dinge', () => {
  it('kein Aktionsgold an den Dingen der Wolkenwelt; jedes Ding ist fein (Muster) und bleibt in seinem Feld', () => {
    const w = wolkenWorld(1);
    const bad: string[] = [];
    const things = cellsOf(1).filter((p) => {
      const d = w.cell(...p).deco;
      return d && d !== 'cloudpuff' && d !== 'bed' && d !== 'klangstein';
    });
    expect(new Set(things.map((p) => w.cell(...p).deco))).toEqual(
      new Set(['cloudtrough', 'cloudbowl', 'raincloud', 'rainbowroof', 'cloudclover']),
    );
    for (const p of things)
      for (const full of [false, true]) {
        const c = w.cell(...p);
        const boxes = wolkenBoxes(w, c, ...p, full) ?? [];
        if (!boxes.length) bad.push(`${c.deco}: keine Quader`);
        if (!boxes.some((b) => b[9]?.skin)) bad.push(`${c.deco}: nicht fein`);
        for (const b of boxes) {
          if (goldish(b[6]) || goldish(b[7])) bad.push(`${c.deco}: Gold ${b[6]} ${b[7]}`);
          if (b[9]?.halo) bad.push(`${c.deco}: Leuchten an Deko`);
        }
        if (c.deco !== 'rainbowroof') {
          const out = boxes.filter((b) => b[0] < p[0] - 0.05 || b[1] < p[1] - 0.05 || b[0] + b[3] > p[0] + 1.05);
          if (out.length) bad.push(`${c.deco}: ragt aus dem Feld`);
        }
      }
    expect(bad).toEqual([]);
  });
});
