// Wetter, Abend und Gute Nacht der Wald-Welt (#147 Aufgabe 8, Plan docs/games/waldwelt.md): die Wetterreihe `wald` im
// Kern (Sonnenflecken, Blätterwind, Herbstregen, weich, Pfützen danach, kein Schutz, etwas mehr Wind), das Bild in 2D
// und 3D (Sonnenflecken auf freiem Waldboden, wandernd und am Abend golden, nachts keine; Blätter, Laubhaufen, Tropfen,
// Pfützen; bei reduzierter Bewegung keine Teilchen), das Licht im Baumhaus, die Spechte im Loch und das liegende
// Rehkitz am Abend, die gute Nacht am Waldbett (einmal „hu-hu“, Licht aus, ein Blatt auf der Decke) und die Gondel zur
// Bettzeit. Alles stumm bis auf das „hu-hu“; die zehn Minuten Stillstand prüft mitwachsen-ruhe.test.ts. Bis Aufgabe 12
// nur mit dem Schalter (`tryLive('wald')`), seitdem an. Dazu, wohin ein Sonnenfleck höchstens leuchtet (`fleckNear`, für
// die Messung im Browser-Test „Rand der Wald-Welt“, #239).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { REH_LIES, WALD_FINE_MODELS } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import { BEDTIME, LATE_EVENING, bedtime } from '../../mitwachsen-bedtime';
import { addModels } from '../../mitwachsen-packs';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { atRest, curledOf } from '../../mitwachsen-roost';
import { initialState, step, type Cmd, type State } from '../../mitwachsen-state';
import { BLOCK, FADE, RAINBOW, kindOf, sheltering, weatherLook, windAt } from '../../mitwachsen-weather';
import type { Climate, World } from '../../mitwachsen-world';
import { FAHRT_PACK, WALD_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { decoCells } from './mitwachsen-wald-orte';
import { RAND_HALF, RAND_MARGIN, RAND_REACH, gridOf, randSpots, type RandGrid, type RandWorld } from './test-wald-rand';
import { KRONE, kroneRoute } from './mitwachsen-gondel';
import {
  HUHU,
  LEAF_FALL,
  WETTER,
  duckedAt,
  fleckOn,
  flecksNear,
  forgetNight,
  heapGrowth,
  nightLeaf,
  openFloor,
} from './mitwachsen-wald-wetter';
import {
  WETTER_COLORS,
  fleckNear,
  fleckParts,
  fleckReach,
  heapParts,
  lightsOut,
  waldNight,
  wetterBodies,
} from './mitwachsen-wald-wetter-look';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('wald');
  addModels(pack.models, pack.roosts, {}, pack.outlines, pack.curls); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('wald', false));
beforeEach(() => forgetNight());

const SEEDS = seedsFor(seedRange(1, 20));
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);
const AT: RideAt = { now: 50_000, frac: 1, reduced: false, lit: false };
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 60;
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const colorsOf = (parts: readonly Part[]) => parts.flatMap((p) => [p[6], p[7] ?? p[6]]);

/** Erster Abschnitt (ab 1) eines Tages mit diesem Wetter im Wald */
const blockOf = (seed: number, want: 'sun' | 'leaves' | 'drizzle', day = 0) => {
  let b = 1;
  while (kindOf(seed, day, b, 'wald') !== want) b++;
  return b;
};
/** Erster Abschnitt nach einem Herbstregen ohne neuen Regen */
const afterRain = (seed: number) => {
  let b = 1;
  while (!(kindOf(seed, 0, b - 1, 'wald') === 'drizzle' && kindOf(seed, 0, b, 'wald') !== 'drizzle')) b++;
  return b;
};

/** Ein Zustand mit der Figur auf (x, y) bzw. vor dem Waldbett, `into` Takte in den Tag hinein, wach */
function at(w: World, into: number, p?: readonly [number, number], extra: Partial<State> = {}): State {
  const s = initialState(w);
  const [x, y] = p ?? [w.homes.wald.bed[0], w.homes.wald.bed[1] + 2];
  return { ...s, sleeping: false, player: { ...s.player, x, y }, tick: 10_000 + into, dayStart: 10_000, ...extra };
}
const byKind = (bodies: readonly RideBody[], kind: string) => bodies.filter((b) => b.id.startsWith(`wald:${kind}:`));

describe('Wetterreihe der Wald-Welt (Kern, Reihe `wald`)', () => {
  it('Sonnenflecken, Blätterwind und Herbstregen; jeder Tag beginnt mit Sonnenflecken; etwa 50 / 25 / 25 %', () => {
    const kinds = new Map<string, number>();
    for (let seed = 1; seed <= 30; seed++)
      for (let day = 0; day < 4; day++) {
        expect(kindOf(seed, day, 0, 'wald')).toBe('sun');
        for (let b = 1; b <= 20; b++) {
          const k = kindOf(seed, day, b, 'wald');
          kinds.set(k, (kinds.get(k) ?? 0) + 1);
        }
      }
    expect([...kinds.keys()].sort()).toEqual(['drizzle', 'leaves', 'sun']);
    const n = 30 * 4 * 20;
    expect(kinds.get('sun')! / n).toBeGreaterThan(0.42);
    expect(kinds.get('leaves')! / n).toBeGreaterThan(0.18);
    expect(kinds.get('drizzle')! / n).toBeGreaterThan(0.18);
  });

  it('die anderen Gegenden kennen weder Blätterwind noch Herbstregen, ihre Reihen bleiben', () => {
    for (let seed = 1; seed <= 20; seed++)
      for (let b = 0; b < 30; b++)
        for (const realm of ['lichtung', 'eis', 'wolken', 'hoehle', 'lava'] as const) {
          expect(['leaves', 'drizzle']).not.toContain(kindOf(seed, 0, b, realm));
          const look = weatherLook(seed, 0, b * BLOCK + 100, realm);
          expect([look.leaves, look.drizzle, look.puddle]).toEqual([undefined, undefined, undefined]);
        }
  });

  it('weich ein- und ausgeblendet, nie grauer Regen; Pfützen glänzen 1,5 Minuten nach dem Regen; kein Schutz', () => {
    const seed = 2;
    const look = (t: number) => weatherLook(seed, 0, t, 'wald');
    const l = blockOf(seed, 'leaves');
    expect(look(l * BLOCK + FADE).leaves).toBe(1);
    if (kindOf(seed, 0, l - 1, 'wald') !== 'leaves') expect(look(l * BLOCK).leaves ?? 0).toBe(0);
    const d = blockOf(seed, 'drizzle');
    expect(look(d * BLOCK + FADE).drizzle).toBe(1);
    expect(look(d * BLOCK + FADE).rain).toBe(0);
    expect(look(d * BLOCK + FADE).cloud).toBeLessThanOrEqual(0.2);
    const a = afterRain(seed);
    expect(look(a * BLOCK + RAINBOW / 2).puddle).toBe(1);
    expect(look(a * BLOCK + RAINBOW + 1).puddle).toBeUndefined();
    for (let b = 0; b < 30; b++) expect(sheltering(seed, 0, b * BLOCK + FADE, 'wald')).toBe(false);
  });

  it('im Blätterwind wiegen sich die Bäume stärker, nie über 1', () => {
    const mood = { id: 'wald', strength: 1 } as unknown as Climate;
    const calm = weatherLook(2, 0, FADE, 'wald');
    const blow = weatherLook(2, 0, blockOf(2, 'leaves') * BLOCK + FADE, 'wald');
    expect(windAt(mood, blow)).toBeGreaterThan(windAt(mood, calm) + 0.3);
    expect(windAt(mood, blow)).toBeLessThanOrEqual(1);
  });
});

describe('Bild: Sonnenflecken, Blätterwind, Herbstregen (2D und 3D, `View2D.bodies`)', () => {
  it.each(SEEDS)(
    'Seed %i: Sonnenflecken nur auf freiem Waldboden um die Figur, durchscheinend, höchstens 14',
    (seed) => {
      const w = waldWorld(seed);
      const s = at(w, 100);
      const flecks = byKind(wetterBodies(s, w, AT), 'fleck');
      expect(flecks.length).toBeGreaterThan(0);
      expect(flecks.length).toBeLessThanOrEqual(WETTER.most);
      for (const f of flecks) {
        const [x, y] = [Math.round(f.x), Math.round(f.y)];
        expect(f.sheer).toBe(true);
        expect(Math.max(Math.abs(x - s.player.x), Math.abs(y - s.player.y))).toBeLessThanOrEqual(WETTER.reach + 1);
      }
      // nur über freiem Waldboden (ihr Feld, ohne das Wandern gerechnet)
      const still = byKind(wetterBodies(s, w, { ...AT, reduced: true }), 'fleck');
      for (const f of still) {
        const [x, y] = [Math.round(f.x), Math.round(f.y)];
        expect(openFloor(w, x, y)).toBe(true);
        expect(f.z).toBe(w.cell(x, y).h); // flach auf seinem Feld
      }
    },
  );

  it('sie wandern langsam (je Bild fast nichts, in 12 s ein Stück), bei reduzierter Bewegung stehen sie', () => {
    const w = waldWorld(1);
    const s = at(w, 100);
    const pos = (now: number, reduced = false) =>
      byKind(wetterBodies(s, w, { ...AT, now, reduced }), 'fleck').map((f) => [f.x, f.y] as const);
    const [a, b, c] = [pos(50_000), pos(50_050), pos(62_000)];
    a.forEach(([x, y], i) => expect(Math.hypot(x - b[i]![0], y - b[i]![1])).toBeLessThan(0.01));
    expect(a.some(([x, y], i) => Math.hypot(x - c[i]![0], y - c[i]![1]) > 0.1)).toBe(true);
    expect(pos(50_000, true)).toEqual(pos(90_000, true));
  });

  it('am goldenen Abend golden und lang (schräges Licht durch die Kronen), nachts keine', () => {
    const w = waldWorld(1);
    const s = at(w, 100);
    const eve = byKind(wetterBodies(s, w, { ...AT, evening: 0.8 }), 'fleck');
    expect(eve.length).toBeGreaterThan(0);
    for (const f of eve) expect(colorsOf(f.parts)).toContain(WETTER_COLORS.dusk);
    const [day, gold] = [fleckParts(1, false)[0]!, fleckParts(1, true)[0]!];
    expect(gold[3] / gold[4]).toBeGreaterThan(day[3] / day[4] + 1); // länger als breit
    expect(byKind(wetterBodies(s, w, { ...AT, night: 1 }), 'fleck')).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Blätterwind: Blätter wehen, der Laubhaufen wächst; keine Tropfen; reduziert keine Blätter',
    (seed) => {
      const w = waldWorld(seed);
      const into = blockOf(seed, 'leaves') * BLOCK + FADE + 10;
      const heap = decoCells(w, 'laubhaufen')[0]!;
      const s = at(w, into, [heap[0], heap[1] + 2]);
      const bodies = wetterBodies(s, w, AT);
      expect(byKind(bodies, 'wind').length).toBeGreaterThan(4);
      expect(byKind(bodies, 'tropfen')).toEqual([]);
      const grown = byKind(bodies, 'haufen').find((b) => b.x === heap[0] && b.y === heap[1]);
      expect(grown?.key).toBe(`wald:haufen:${WETTER.heap}`);
      for (const b of byKind(bodies, 'wind')) expect(w.realm(Math.round(b.x), Math.round(b.y))).toBe('wald');
      for (const b of byKind(bodies, 'wind'))
        expect(b.z - w.cell(Math.round(b.x), Math.round(b.y)).h).toBeLessThanOrEqual(WETTER.from);
      expect(byKind(wetterBodies(s, w, { ...AT, reduced: true }), 'wind')).toEqual([]);
      expect(byKind(wetterBodies(s, w, { ...AT, calm: true }), 'wind')).toEqual([]);
      expect(byKind(wetterBodies(s, w, { ...AT, reduced: true }), 'haufen').length).toBeGreaterThan(0); // fest, kein Teilchen
      expect([0, 0.2, 0.5, 1].map(heapGrowth)).toEqual([0, 1, 2, 3]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: Herbstregen: Tropfen über freiem Waldboden; danach Pfützen; reduziert keine Tropfen',
    (seed) => {
      const w = waldWorld(seed);
      const s = at(w, blockOf(seed, 'drizzle') * BLOCK + FADE + 10);
      const drops = byKind(wetterBodies(s, w, AT), 'tropfen');
      expect(drops.length).toBeGreaterThan(5);
      for (const d of drops) expect(openFloor(w, d.x, d.y)).toBe(true);
      expect(byKind(wetterBodies(s, w, { ...AT, reduced: true }), 'tropfen')).toEqual([]);
      expect(byKind(wetterBodies(s, w, AT), 'fleck')).toEqual([]); // im Regen keine Sonnenflecken
      const after = at(w, afterRain(seed) * BLOCK + RAINBOW / 2);
      const puddles = byKind(wetterBodies(after, w, AT), 'pfuetze');
      expect(puddles.length).toBeGreaterThan(0);
      for (const p of puddles) expect(openFloor(w, p.x, p.y) && p.sheer).toBe(true);
    },
  );

  it('außerhalb der Wald-Welt nichts', () => {
    const w = waldWorld(1);
    const s0 = initialState(w);
    expect(wetterBodies({ ...s0, sleeping: false }, w, AT)).toEqual([]);
  });

  it('Farben: kein Rot, kein Aktionsgold', () => {
    const parts = [
      ...fleckParts(0, false),
      ...fleckParts(2, true),
      ...heapParts(3),
      ...Object.values(WETTER_COLORS)
        .flat()
        .map((c): Part => [0, 0, 0, 1, 1, 1, c, c]),
    ];
    for (const c of colorsOf(parts)) {
      expect(notRed(c)).toBe(true);
      expect(c.toLowerCase()).not.toBe(ACTION_GOLD);
    }
  });
});

describe('Wohin ein Sonnenfleck leuchtet (`fleckNear`, #239)', () => {
  /** Halbe Kante der Messung im Browser-Test „Rand der Wald-Welt“ (Felder quer und längs, mit Rand für das Runden) */
  const HALF = RAND_HALF;
  /**
   * Die Felder, in deren Rechteck `HALF` um die Mitte ein Fleck an seiner Lage (x, y) mit diesen Teilen leuchtet; der
   * Körper steht in der Mitte seines Felds (`drawRide`, 3D), lang quer (`dir` 'e': vorn ist +x)
   */
  const litCells = (f: { x: number; y: number }, parts: readonly Part[]) =>
    parts.flatMap((p) => {
      const [x0, y0] = [f.x + 0.5 + p[0], f.y + 0.5 + p[1]];
      const [x1, y1] = [x0 + p[3], y0 + p[4]];
      const out: [number, number][] = [];
      for (let cy = Math.floor(y0); cy <= Math.floor(y1); cy++)
        for (let cx = Math.floor(x0); cx <= Math.floor(x1); cx++)
          if (x0 < cx + 0.5 + HALF[0] && x1 > cx + 0.5 - HALF[0] && y0 < cy + 0.5 + HALF[1] && y1 > cy + 0.5 - HALF[1])
            out.push([cx, cy]);
      return out;
    });

  it.each(SEEDS)(
    'Seed %i: Wo `fleckNear` nein sagt, leuchtet zu keiner Zeit ein Fleck hinein, am Tag und am goldenen Abend',
    (seed) => {
      const w = waldWorld(seed);
      const { x: px, y: py } = at(w, 100).player;
      let hits = 0;
      const missed: string[] = [];
      for (let k = 0; k < 48; k++)
        for (const f of flecksNear(w, px, py, 1, (k * WETTER.wander) / 48, false))
          for (const [cx, cy] of [false, true].flatMap((gold) => litCells(f, fleckParts(f.size, gold)))) {
            hits++;
            if (!fleckNear(w, cx, cy, HALF)) missed.push(`${cx},${cy} von ${f.x},${f.y}`);
          }
      expect(hits).toBeGreaterThan(0);
      expect(missed).toEqual([]);
    },
  );

  it('ein Fleck leuchtet in die Mitte keines Nachbarfelds: quer unter drei Vierteln eines Felds, längs unter zwei Dritteln', () => {
    const reach = { x: 0, y: 0 };
    let n = 0;
    for (let x = 0; x < 3000; x++) {
      const r = fleckReach(7, x, 3);
      if (!r) continue;
      n++;
      reach.x = Math.max(reach.x, r.x);
      reach.y = Math.max(reach.y, r.y);
    }
    expect(n).toBeGreaterThan(300);
    expect(reach.x).toBeGreaterThan(WETTER.drift); // er wandert und ist breit
    expect(reach.x).toBeLessThan(1 - HALF[0]);
    expect(reach.y).toBeLessThan(1 - HALF[1]);
    expect(fleckReach(7, 0, 0) === null).toBe(fleckOn(7, 0, 0) === null);
  });

  it('Seed 2979050358 (#239): Der Ringweg hat Felder, in die kein Fleck leuchtet; nach der alten Regel keins', () => {
    const seed = 2979050358;
    const w = waldWorld(seed);
    const [bx, by] = w.homes.wald.bed;
    // dieselbe Suche wie der Browser-Test (`randSpots`, test-wald-rand.ts), hier um das Bett statt um die Figur
    const rand: RandWorld = {
      seed,
      bed: w.homes.wald.bed,
      cell: (x, y) => w.cell(x, y),
      realm: (x, y) => w.realm(x, y),
    };
    const all = randSpots(rand, bx, by, () => false).rings;
    expect(all.length).toBeGreaterThan(5);
    // bis #239: kein Feld eines Flecks in der Reihe des Wegs und des Bodens, bis zwei Felder daneben
    const old = (x: number, y: number) => [-2, -1, 0, 1, 2].some((dx) => fleckOn(seed, x + dx, y) !== null);
    expect(randSpots(rand, bx, by, old).rings).toEqual([]);
    const { rings, rims } = randSpots(rand, bx, by);
    expect(rings.length).toBeGreaterThan(5);
    expect(rims.length).toBeGreaterThan(5);
    // nicht mehr der Boden direkt hinter dem Klangholz-Tor (81, 92; Schild und Schatten im Quadrat), sondern frei
    expect(w.cell(81, 93).deco).toBe('klangholz');
    expect(rings.some((r) => r.x === 81 && r.floor.y === 92)).toBe(false);
    expect(rings[0]).toEqual({ x: 86, y: 95, h: 1, floor: { y: 93, h: 1 } });
    const lit = rings.flatMap((r) => [r.y, r.floor.y].filter((y) => fleckNear(w, r.x, y, RAND_HALF)));
    expect(lit).toEqual([]);
    // der Browser-Test sucht im Ausschnitt aus der Seite (`gridOf`): dasselbe Ergebnis wie in der Welt
    const reach = RAND_REACH + RAND_MARGIN;
    const [x0, y0, size] = [bx - reach, by - reach, 2 * reach + 1];
    const cells: RandGrid['cells'] = [];
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const c = w.cell(x0 + i, y0 + j);
        const realm = w.realm(x0 + i, y0 + j);
        cells.push([c.ground, c.solid ? 1 : 0, c.deco, c.trail ? 1 : 0, c.garden ? 1 : 0, c.h, realm]);
      }
    const grid = gridOf({ seed, bed: [bx, by], x0, y0, size, cells });
    expect(randSpots(grid, bx, by)).toEqual({ rings, rims });
    expect(grid.cell(x0 - 1, y0).solid && grid.realm(x0 - 1, y0)).toBe('none');
  });
});

describe('Abend: Licht im Baumhaus, Spechte im Loch, das Rehkitz liegt im Farn', () => {
  it('Fenster und Laterne leuchten am Abend und nachts warm (Halo), am Tag nichts Neues', () => {
    const w = waldWorld(1);
    const s = at(w, 100);
    expect(byKind(wetterBodies(s, w, AT), 'baumhaus')).toEqual([]);
    const [lit] = byKind(wetterBodies(s, w, { ...AT, lit: true, warm: true }), 'baumhaus');
    expect(lit?.glow).toBe(true);
    expect(colorsOf(lit!.parts)).toContain(WETTER_COLORS.lit);
    expect(lit!.parts.some((p) => p[9]?.halo)).toBe(true);
  });

  it('am Abend ducken sich die jungen Spechte in ihre Löcher (`away`), am Tag schauen sie heraus', () => {
    const w = waldWorld(1);
    const holes: [number, number][] = [];
    const [bx, by] = w.homes.wald.bed;
    for (let y = by - 60; y <= by + 60; y++)
      for (let x = bx - 60; x <= bx + 60; x++)
        if (w.cell(x, y).perchDir && w.cell(x, y).perch !== undefined) holes.push([x, y]);
    expect(holes).toHaveLength(4);
    const s = at(w, 100);
    view.bodies!(s, w, AT);
    for (const [x, y] of holes) expect(view.away!(x, y, 0)).toBe(false);
    view.bodies!(s, w, { ...AT, warm: true, evening: 0.5 });
    for (const [x, y] of holes) expect([duckedAt(w, x, y), view.away!(x, y, 0)]).toEqual([true, true]);
    expect(duckedAt(w, bx, by)).toBe(false); // nur die Löcher
    view.bodies!(s, w, AT);
    for (const [x, y] of holes) expect(view.away!(x, y, 0)).toBe(false);
  });

  it('das Rehkitz legt sich am Abend hin (Beine untergeschlagen, Augen offen), folgt es, steht es', () => {
    const w = waldWorld(1);
    const s = at(w, 100);
    const reh = { species: 'rehkitz' as const, mode: 'wild', x: s.player.x, y: s.player.y };
    expect(curledOf(s, w, reh)).toBeUndefined();
    expect(curledOf(s, w, reh, 0.4)).toBe(REH_LIES);
    expect(curledOf(s, w, { ...reh, mode: 'follow' }, 0.4)).toBeUndefined();
    expect(curledOf(s, w, { ...reh, species: 'biber' }, 0.4)).toBeUndefined(); // nur das Rehkitz
    const top = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));
    expect(top(REH_LIES)).toBeLessThan(top(WALD_FINE_MODELS.rehkitz) - 0.15);
    expect(Math.min(...REH_LIES.map((p) => p[2]))).toBeGreaterThanOrEqual(0);
    for (const c of colorsOf(REH_LIES)) expect(notRed(c)).toBe(true);
  });
  it('das Rehkitz liegt nur still: am Abend der Regeln bleibt es auf seinem Feld, hüpft es zum nächsten, steht es', () => {
    const w = waldWorld(1);
    const fawns = (s: State) =>
      s.animals.filter((a) => a.species === 'rehkitz' && (a.mode === 'wander' || a.mode === 'home'));
    // Tag: die Rehkitze laufen umher; Abend der Regeln (`State.late`): keins wechselt das Feld, solange es liegt
    const walk = (late: boolean) => {
      let s = at(w, 100, undefined, { late });
      s = step(s, w, { type: 'tick' }).state; // die Tiere der Landschaft sind da
      const start = new Map(fawns(s).map((a) => [a.id, `${a.x},${a.y}`]));
      let moved = 0;
      for (let i = 0; i < 400; i++) {
        s = step(s, w, { type: 'tick' }).state;
        for (const a of fawns(s)) {
          if (start.get(a.id) !== `${a.x},${a.y}`) moved++;
          if (late) expect(curledOf(s, w, a, LATE_EVENING)).toBe(REH_LIES); // liegt die ganze Zeit
        }
      }
      return { n: start.size, moved };
    };
    const day = walk(false);
    expect(day.n).toBeGreaterThan(0);
    expect(day.moved).toBeGreaterThan(0);
    expect(walk(true).moved).toBe(0);
    // im Bild: liegend nur, solange der Körper auf seinem Feld ruht (kein Hüpfer, kein Gleiten, kein Trick)
    const s = at(w, 100);
    const reh = { species: 'rehkitz' as const, mode: 'wild', x: 5, y: 7 };
    expect(curledOf(s, w, reh, 0.4, { x: 5, y: 7, hop: 0 })).toBe(REH_LIES);
    expect(curledOf(s, w, reh, 0.4, { x: 5.4, y: 7, hop: 0 })).toBeUndefined(); // gleitet zum nächsten Feld
    expect(curledOf(s, w, reh, 0.4, { x: 5, y: 7, hop: 0.12 })).toBeUndefined(); // hüpft
    expect(atRest(reh)).toBe(true); // ohne Körper (3D vor dem ersten Bild)
  });
});

describe('Gute Nacht am Waldbett', () => {
  /** Die Figur schläft im Waldbett */
  const asleep = (w: World): State => ({ ...at(w, 100, w.homes.wald.bed), sleeping: true });

  it('einmal „hu-hu“ des Waldkauzes (E4, C4), leise, unter der Kennung des Traktors; sonst nicht', () => {
    const w = waldWorld(1);
    const night = waldNight(asleep(w), w);
    expect(night).toEqual({ id: 'traktor', score: HUHU });
    expect(view.goodNight!(asleep(w), w)).toEqual(night);
    expect(HUHU.map((n) => n[0])).toEqual([329.63, 261.63]);
    for (const [f, len, , gain] of HUHU) {
      expect(penta(f)).toBe(true);
      expect(gain).toBeLessThanOrEqual(0.04);
      expect(len).toBeLessThanOrEqual(0.6);
    }
    expect(waldNight({ ...asleep(w), sleeping: false }, w)).toBeUndefined();
  });

  it('danach sind Fenster und Laterne dunkel (kein Halo), das Licht der Nacht davor warm', () => {
    const w = waldWorld(1);
    const s = asleep(w);
    const [warm] = byKind(wetterBodies(s, w, { ...AT, lit: true, night: 0.6 }), 'baumhaus');
    expect(warm?.glow).toBe(true);
    const out = { ...AT, lit: true, night: 0.6, asleep: ['traktor' as const] };
    expect(lightsOut(out)).toBe(true);
    const [dark] = byKind(wetterBodies(s, w, out), 'baumhaus');
    expect(dark?.glow).toBeUndefined();
    expect(colorsOf(dark!.parts)).toContain(WETTER_COLORS.off);
    expect(dark!.parts.some((p) => p[9]?.halo)).toBe(false);
  });

  it('ein einzelnes Blatt segelt nach dem „hu-hu“ von der Krone auf die Bettdecke und bleibt dort; reduziert liegt es gleich da', () => {
    const w = waldWorld(1);
    const s = asleep(w);
    const h = w.cell(...w.homes.wald.bed).h;
    const leaf = (now: number) => wetterBodies(s, w, { ...AT, now }).filter((b) => b.id === 'wald:nachtblatt');
    expect(leaf(1000)).toEqual([]); // eingeschlafen bei 1000, erst nach dem Schlaflied und dem Ruf
    // erst nach dem Ruf: wenn der letzte Ton des „hu-hu“ verklungen und das Licht im Baumhaus aus ist (Plan der guten Nacht)
    const plan = bedtime([waldNight(s, w)!]);
    const lastTone = Math.max(...plan.tones.map(([, len, , , , t0]) => t0 + len));
    expect(lastTone).toBeGreaterThan(BEDTIME.from);
    expect(LEAF_FALL.from).toBeGreaterThanOrEqual(lastTone * 1000);
    expect(LEAF_FALL.from).toBeGreaterThanOrEqual((plan.off.traktor ?? Infinity) * 1000);
    expect(nightLeaf(w, s, 1000 + LEAF_FALL.from - 10, false)).toBeNull();
    for (const q of [0.2, 0.5, 0.8, 1])
      expect(nightLeaf(w, s, 1000 + LEAF_FALL.from + q * LEAF_FALL.ms, false)).toBeCloseTo(q, 5);
    const [end] = wetterBodies(s, w, { ...AT, now: 1000 + LEAF_FALL.from + LEAF_FALL.ms + 5000 }).filter(
      (b) => b.id === 'wald:nachtblatt',
    );
    expect(end?.z).toBeCloseTo(h + 0.45, 5);
    forgetNight();
    const [lying] = wetterBodies(s, w, { ...AT, now: 1000, reduced: true }).filter((b) => b.id === 'wald:nachtblatt');
    expect(lying?.z).toBeCloseTo(h + 0.45, 5);
    // aufgewacht: kein Blatt mehr
    expect(wetterBodies({ ...s, sleeping: false }, w, AT).filter((b) => b.id === 'wald:nachtblatt')).toEqual([]);
  });
});

describe('Gondel zur Bettzeit (Entwurf E „Ins Bett“)', () => {
  const RULES = [pack, FAHRT_PACK];
  const TICK: Cmd = { type: 'tick' };

  /** Wach am Waldbett, dann in die Gondel (wie im Test der Gondel: von der Seite der Station hineinlaufen) */
  function seated(w: World, extra: Partial<State>): State {
    const r = kroneRoute(w)!;
    const [hx, hy] = r.stops.home;
    const base = { ...initialState(w), sleeping: false, wokeAt: -1000, tick: 5000, ...extra };
    for (const [dx, dy, dir] of [
      [-1, 0, 'e'],
      [1, 0, 'w'],
      [0, -1, 's'],
      [0, 1, 'n'],
    ] as const) {
      const s = { ...base, player: { x: hx + dx, y: hy + dy, dir } };
      const next = step(s, w, { type: 'move', dir, fresh: true }, undefined, undefined, RULES).state;
      if (next.ride?.id === KRONE) return next;
    }
    throw new Error('nicht eingestiegen');
  }
  /** Fährt bis zum Aussteigen; `lateAt`: ab diesem Takt der Fahrt ist Bettzeit. Liefert die Zahl der Runden */
  function laps(w: World, s0: State, lateAt = Infinity): number {
    let s = s0;
    let n = 1;
    for (let i = 0; i < 2000 && s.ride; i++) {
      if (i === lateAt) s = { ...s, late: true };
      const r = step(s, w, TICK, undefined, undefined, RULES);
      s = r.state;
      n += r.events.filter((e) => e.type === 'ride' && e.what === 'lap').length;
    }
    expect(s.ride).toBeUndefined();
    return n;
  }

  it('drei Runden gewählt, unterwegs wird es Bettzeit: Sie fährt die laufende Runde zu Ende und hält an der Station', () => {
    const w = waldWorld(1);
    expect(laps(w, seated(w, { laps: { [KRONE]: 3 } }))).toBe(3);
    expect(laps(w, seated(w, { laps: { [KRONE]: 3 } }), 40)).toBe(1);
  });

  it('zur Bettzeit eingestiegen: nur eine Runde, auch wenn eine Baumscheibe drei wählte', () => {
    const w = waldWorld(1);
    expect(laps(w, seated(w, { laps: { [KRONE]: 3 }, late: true }))).toBe(1);
  });
});
