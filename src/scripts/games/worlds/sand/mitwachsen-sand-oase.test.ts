// Die Oase der Wüstenwelt ums Zeltbett (#217 Aufgabe 3, Zuhause; Pflege-Tests wie im Wald): Grundriss (Brunnen am
// Wasserloch, vier Dattelpalmen, drei Kakteen mit Kaktusfeigen, alle im Ort Oase außerhalb des Kreises des Zuhauses),
// gebaut in den Seeds der Stichprobe (Zelt offen mit Stange hinten, Unterstand, Futtertrog und Wasserbecken, alles
// erreichbar, jedes Ding antwortet beim Hineinlaufen), Pflege (Datteln und Feigen in den Korb, der Korb trägt eine
// Sorte, in den Futtertrog, die Tiere der Wiese freuen sich; Kanne am Brunnen, in das Wasserbecken; Trog und Becken
// voll, bis die Tiere sie leeren), Nachwachsen (wie die Äpfel: `FRUIT_REGROW` wache Takte, eine Frucht nach der anderen,
// nachts nichts, übersteht das Neuladen; 3D baut das Stück neu), Schlafen im Zeltbett, das Bild in 2D und 3D (dieselben
// Quader, Palme voll und gepflückt, Trog mit Datteln oder Feigen, Rad des Brunnens dreht sich eine Runde und steht bei
// reduzierter Bewegung still, niedriges Zeltbett, kein Rot, kein Gold), Korb und Kanne der Figur, Funken.
// Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`); die Welt des Kindes prüft mitwachsen-sand-live.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, BUCKET_PARTS, BASKET_PARTS, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { JUG_PARTS } from '../../../../data/games/mitwachsen-hoehle';
import {
  CLAY_JUG_PARTS,
  DATE_BASKET_PARTS,
  FIG_BASKET_PARTS,
  OASE_FRUIT,
  OASE_SPARKS,
} from '../../../../data/games/mitwachsen-oase';
import { SAND, SAND_BED, SAND_COLORS } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { FRUIT_REGROW, aepfelOf, fruechteOf, isPicked } from '../../mitwachsen-apfel-zeit';
import { carried, carryKey } from '../../mitwachsen-carry';
import { REGROW, fedOf, reshapes, wheelOf } from '../../mitwachsen-chores';
import type { Cell } from '../../mitwachsen-cell';
import { SPARKS, choreSparks } from '../../mitwachsen-glyphs';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { SAND_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { placeSand, sandPlan, walkable } from './mitwachsen-sand';
import {
  OASE_DECOS,
  TENT,
  WHEEL,
  basinBoxes,
  cactusBoxes,
  oaseBoxes,
  palmBoxes,
  troughBoxes,
  wheelBodies,
} from './mitwachsen-sand-oase-look';
import { pack } from '.';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/** Seeds 1–20 im tiefen Lauf (alle Lagen der Wüste), sonst die üblichen; dazu ein Seed neben dem Gang mit schmalem Steg */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 140])];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, SAND_PACK) as ReturnType<typeof placeSand>;
const plan = sandPlan();
const planAt = (u: number, v: number) => plan.get(`${u},${v}`);

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [SAND_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag in der Oase, die Figur neben dem Zeltbett, ohne Tiere im Weg */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.sand.bed;
  return { ...s0, animals: [], sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y: y + 1, dir: 's' } };
}

/** Ein Feld neben `p`, auf dem man steht (ohne Ding), und die Richtung von dort zu `p` */
function besideOf(w: World, p: Point): [Point, Dir] {
  for (const [d, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const from: Point = [p[0] - dx, p[1] - dy];
    if (standHeight(w, [], ...from) !== null && !w.cell(...from).deco) return [from, d];
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Hinstellen neben `p` und hineinlaufen */
function into(s: State, w: World, p: Point): Run {
  const [from, dir] = besideOf(w, p);
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
}

/** Die Felder der Oase mit diesem Ding (in der Gegend der Wüste, um das Zeltbett) */
function thingsOf(w: World, deco: Cell['deco']): Point[] {
  const [bx, by] = w.homes.sand.bed;
  const out: Point[] = [];
  for (let y = by - 16; y <= by + 16; y++)
    for (let x = bx - 16; x <= bx + 16; x++)
      if (w.cell(x, y).deco === deco && w.realm(x, y) === 'sand') out.push([x, y]);
  return out;
}

const red = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test der Sandberge */
const labOf = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const [fx, fy, fz] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ].map(f) as [number, number, number];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)] as const;
};
const deltaE = (a: string, b: string) => Math.hypot(...labOf(a).map((v, i) => v - labOf(b)[i]!));
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
/** Deutlich kein Gold: mindestens ΔE 15 von jedem Gold des Spiels (wie bei den Sandbergen) */
const notGold = (hex: string) => Math.min(...GOLDS.map((g) => deltaE(hex, g))) >= 15;
const colorsOf = (boxes: readonly Box[]) => [...new Set(boxes.flatMap((b) => [b[6], b[7]]))];

describe('Oase: Grundriss', () => {
  const { well, palms, cacti } = SAND.oasis;
  const all = [well, ...palms, ...cacti];

  it('Brunnen am Ostufer des Wasserlochs, vier Dattelpalmen, drei Kakteen: alle im Ort Oase, auf Sand, außerhalb des Kreises des Zuhauses', () => {
    expect(planAt(...well)?.kind).toBe('well');
    expect(palms.map((p) => planAt(...p)?.kind)).toEqual(['palm', 'palm', 'palm', 'palm']);
    expect(cacti.map((p) => planAt(...p)?.kind)).toEqual(['cactus', 'cactus', 'cactus']);
    const bad: string[] = [];
    for (const p of all) {
      const d = Math.hypot(p[0] - SAND.bed[0], p[1] - SAND.bed[1]);
      if (d <= SAND.home + 0.5) bad.push(`${key(p)} im Kreis des Zuhauses`); // dort liegt alles im Raster der Karte
      if (d > 15) bad.push(`${key(p)} zu weit vom Zeltbett (${d.toFixed(1)})`);
      if (Math.hypot(p[0] - SAND.places.oase.at[0], p[1] - SAND.places.oase.at[1]) > SAND.places.oase.r + 1)
        bad.push(`${key(p)} nicht in der Oase`);
    }
    expect(bad).toEqual([]);
    // der Brunnen steht gleich am Wasser
    expect([...Object.values(DIRS)].some(([du, dv]) => planAt(well[0] + du, well[1] + dv)?.kind === 'water')).toBe(
      true,
    );
  });

  it('jedes Ding der Oase hat ein Feld daneben, auf dem man steht; nichts ist eingesperrt (der Grundriss bleibt ohne Sackgasse)', () => {
    const bad = all.filter((p) => !Object.values(DIRS).some(([du, dv]) => walkable(planAt(p[0] + du, p[1] + dv))));
    expect(bad).toEqual([]);
  });
});

describe('Oase: gebaut', () => {
  it.each(SEEDS)(
    'Seed %i: Zelt (Stange hinten fest, Unterstand offen), Futtertrog, Wasserbecken, Brunnen, Palmen und Kakteen; alles vom Bett erreichbar',
    (seed) => {
      const w = sandWorld(seed);
      const home = w.homes.sand;
      const { at } = placeOf(seed);
      const bad: string[] = [];
      const want = (p: Point, deco: Cell['deco']) => {
        if (w.cell(...p).deco !== deco || !w.cell(...p).solid) bad.push(`${deco} ${key(p)}: ${w.cell(...p).deco}`);
      };
      want(home.shelterStem, 'zelt');
      want(home.food, 'oasentrog');
      want(home.water, 'oasenbecken');
      want(home.bed, 'bed');
      want(at(...SAND.oasis.well), 'brunnen');
      for (const p of SAND.oasis.palms) want(at(...p), 'dattelpalme');
      for (const p of SAND.oasis.cacti) want(at(...p), 'kaktusfeige');
      // nur die Stange ist fest: unter dem Dach steht man (Unterstand), auch hinten neben der Stange
      const { x0, y0, x1, y1 } = home.shelter;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) if (!w.cell(x, y).roof || w.cell(x, y).solid) bad.push(`Dach ${x},${y}`);
      for (const x of [x0, x1]) if (w.cell(x, y0 - 1).solid) bad.push(`hinten ${x},${y0 - 1} fest`);
      // jedes Ding hat ein erreichbares Feld daneben
      const reach = new Set(reachable(w, [], home.wake[0]!).map(key));
      const things = [
        home.food,
        home.water,
        at(...SAND.oasis.well),
        ...[...SAND.oasis.palms, ...SAND.oasis.cacti].map((p) => at(...p)),
      ];
      for (const p of things)
        if (!Object.values(DIRS).some(([dx, dy]) => reach.has(key([p[0] + dx, p[1] + dy]))))
          bad.push(`unerreichbar ${key(p)}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

/** Seed 1 mit der Wüste und ihren Dingen (erst im Test gebaut: der Schalter ist erst dann an) */
let seed1: { w: World; palms: Point[]; cacti: Point[]; well: Point } | undefined;
function oase() {
  if (seed1) return seed1;
  const w = sandWorld(1);
  return (seed1 = {
    w,
    palms: thingsOf(w, 'dattelpalme'),
    cacti: thingsOf(w, 'kaktusfeige'),
    well: thingsOf(w, 'brunnen')[0]!,
  });
}

describe('Oase: Pflege (wie im Wald)', () => {
  it('Datteln: Hineinlaufen in die Dattelpalme legt sie in den Korb (`pick` mit `fruit`), die Figur bleibt stehen; die Palme ist leer und versperrt wie ein Busch', () => {
    const { w, palms } = oase();
    const palm = palms[0]!;
    const r = into(awake(w), w, palm);
    expect(r.s).toMatchObject({ basket: true, shrooms: false, fruit: 'datteln' });
    expect(r.events).toContainEqual({ type: 'pick', x: palm[0], y: palm[1], fruit: 'datteln' });
    expect(isPicked(r.s.packs, ...palm)).toBe(true);
    expect([r.s.player.x, r.s.player.y]).toEqual(besideOf(w, palm)[0]);
    // noch einmal: nichts mehr da, nur Anstoßen
    const again = run(r.s, w, [{ type: 'move', dir: besideOf(w, palm)[1], fresh: true }]);
    expect(again.events.map((e) => e.type)).not.toContain('pick');
    expect(fruechteOf(again.s.packs).leer).toEqual([key(palm)]);
  });

  it('Kaktusfeigen: der Korb trägt eine Sorte, die Feigen machen den Datteln Platz; Beeren, Äpfel und Pilze bleiben getrennt', () => {
    const { w, palms, cacti } = oase();
    let s = into(awake(w), w, palms[0]!).s;
    s = into(s, w, cacti[0]!).s;
    expect(s).toMatchObject({ basket: true, fruit: 'feigen' });
    expect(fruechteOf(s.packs).leer).toEqual([key(palms[0]!), key(cacti[0]!)]);
    // mit Äpfeln im Korb (von der Krone): Datteln nehmen ihren Platz, kein Apfel bleibt übrig
    const r = into({ ...awake(w), basket: true, apples: true }, w, palms[1]!);
    expect(r.s.apples).toBeUndefined();
    expect(r.s.fruit).toBe('datteln');
  });

  it('in den Futtertrog: Früchte samt Korb hinein, die Tiere der Wiese freuen sich (`feed` mit `fruit`); der Trog zeigt sie, bis die Tiere ihn leeren', () => {
    const { w, palms, cacti } = oase();
    let s = into(awake(w), w, cacti[1]!).s;
    const food = w.homes.sand.food;
    const r = into(s, w, food);
    s = r.s;
    expect(s.basket).toBe(false);
    expect(s.fruit).toBeUndefined();
    const fed = r.events.find((e) => e.type === 'feed');
    expect(fed).toMatchObject({ type: 'feed', food: 'berries', x: food[0], y: food[1], fruit: 'feigen' });
    expect(key(food) in s.picked).toBe(true);
    expect(fedOf(s.packs)).toBe('feigen');
    // im Bild Feigen im Trog, in 2D und 3D gleich (`oaseBoxes`)
    const full = oaseBoxes(w, w.cell(...food), ...food, s)!;
    expect(colorsOf(full)).toContain(OASE_FRUIT.feige[0]);
    // nach `REGROW` Takten haben die Tiere ihn leer gefressen
    let events: GameEvent[] = [];
    for (let i = 0; i < REGROW; i++) {
      const t = run(s, w, [TICK]);
      s = t.s;
      events = [...events, ...t.events];
    }
    expect(events).toContainEqual({ type: 'regrow', x: food[0], y: food[1] });
    expect(key(food) in s.picked).toBe(false);
    expect(colorsOf(oaseBoxes(w, w.cell(...food), ...food, s)!)).not.toContain(OASE_FRUIT.feige[0]);
    // mit Datteln: Datteln im Trog
    const d = into(into(s, w, palms[2]!).s, w, food).s;
    expect(fedOf(d.packs)).toBe('datteln');
    expect(colorsOf(oaseBoxes(w, w.cell(...food), ...food, d)!)).toContain(OASE_FRUIT.dattel[0]);
  });

  it('Wasser: mit leerer Hand in den Brunnen füllt die Kanne (`fill`), das Rad dreht sich; in das Wasserbecken (`pour`), es ist voll, bis die Tiere es leeren', () => {
    const { w, well } = oase();
    const r = into(awake(w), w, well);
    expect(r.s.bucket).toBe(true);
    expect(r.events).toContainEqual({ type: 'fill', x: well[0], y: well[1] });
    // das Rad merkt sich das Schöpfen in `packs.sand.rad`, nicht in `picked` (der Brunnen ist nie leer)
    expect(wheelOf(r.s.packs)).toEqual({ at: key(well), tick: r.s.tick });
    expect(key(well) in r.s.picked).toBe(false);
    // später kein `regrow` am Brunnen: 3D baut sein Stück nicht umsonst neu
    let later = r.s;
    const rebuilt: GameEvent[] = [];
    for (let i = 0; i <= REGROW + 1; i++) {
      const t = run(later, w, [TICK]);
      later = t.s;
      rebuilt.push(...t.events.filter((e) => 'x' in e && 'y' in e && e.x === well[0] && e.y === well[1]));
    }
    expect(rebuilt.filter((e) => reshapes(e))).toEqual([]);
    // voll schöpft man nicht noch einmal
    const again = run(r.s, w, [{ type: 'move', dir: besideOf(w, well)[1], fresh: true }]);
    expect(again.events.map((e) => e.type)).not.toContain('fill');
    const water = w.homes.sand.water;
    const p = into(r.s, w, water);
    expect(p.s.bucket).toBe(false);
    expect(p.events.find((e) => e.type === 'pour')).toMatchObject({ x: water[0], y: water[1] });
    expect(key(water) in p.s.picked).toBe(true);
    const shown = oaseBoxes(w, w.cell(...water), ...water, p.s)!;
    expect(colorsOf(shown)).toContain(SAND_COLORS.wasser[0]);
    expect(shown).toEqual(basinBoxes(w.cell(...water), ...water, true));
  });

  it('nachwachsen wie die Äpfel: eine Frucht nach der anderen, je `FRUIT_REGROW` wache Takte (4 min), nachts nichts; der Stand übersteht das Neuladen; 3D baut das Stück neu', () => {
    const { w, palms, cacti } = oase();
    let s = into(awake(w), w, palms[0]!).s;
    s = into({ ...s, basket: false }, w, cacti[0]!).s;
    expect(fruechteOf(s.packs).leer).toEqual([key(palms[0]!), key(cacti[0]!)]);
    const until = (n: number) => {
      const out: GameEvent[] = [];
      for (let i = 0; i < n; i++) {
        const r = run(s, w, [TICK]);
        s = r.s;
        for (const e of r.events) if (e.type === 'regrow' && SAND_THINGS.has(w.cell(e.x, e.y).deco)) out.push(e);
      }
      return out;
    };
    const grown = fruechteOf(s.packs).wuchs;
    expect(until(FRUIT_REGROW - grown - 1)).toEqual([]);
    expect([isPicked(s.packs, ...palms[0]!), isPicked(s.packs, ...cacti[0]!)]).toEqual([true, true]);
    const first = until(1);
    expect(first).toEqual([{ type: 'regrow', x: palms[0]![0], y: palms[0]![1] }]);
    expect(first.every((e) => reshapes(e))).toBe(true); // 3D baut die Palme neu, sie trägt wieder Datteln
    expect([isPicked(s.packs, ...palms[0]!), isPicked(s.packs, ...cacti[0]!)]).toEqual([false, true]);
    // nachts wartet der Kaktus
    const half = Math.floor(FRUIT_REGROW / 2);
    expect(until(half)).toEqual([]);
    let n = { ...s, sleeping: true };
    for (let i = 0; i < FRUIT_REGROW; i++) n = run(n, w, [TICK]).s;
    expect(fruechteOf(n.packs)).toEqual(fruechteOf(s.packs));
    // Neuladen: der Takt beginnt bei 0, die Schlange bleibt
    const loaded = initialState(w, progressOf(s));
    expect(loaded.tick).toBe(0);
    expect(fruechteOf(loaded.packs)).toEqual({ leer: [key(cacti[0]!)], wuchs: half });
    s = { ...loaded, animals: [], sleeping: false, wokeAt: -1000, player: s.player };
    expect(until(FRUIT_REGROW - half - 1)).toEqual([]);
    expect(until(1)).toEqual([{ type: 'regrow', x: cacti[0]![0], y: cacti[0]![1] }]);
    expect(fruechteOf(s.packs)).toEqual({ leer: [], wuchs: 0 });
    // die Äpfel der Wald-Welt laufen getrennt
    expect(aepfelOf(s.packs)).toEqual({ leer: [], wuchs: 0 });
  });

  it('kaputter oder alter Spielstand: ohne Eintrag hängen überall Früchte, Kaputtes fällt weg; andere Pakete bleiben', () => {
    expect(fruechteOf({})).toEqual({ leer: [], wuchs: 0 });
    expect(fruechteOf({ sand: 3 })).toEqual({ leer: [], wuchs: 0 });
    expect(fruechteOf({ sand: { fruechte: { leer: ['1,2', 7, '1,2', 'x'], wuchs: 1e9 } } })).toEqual({
      leer: ['1,2'],
      wuchs: FRUIT_REGROW - 1,
    });
    expect(fedOf({})).toBe('datteln');
    expect(fedOf({ sand: { trog: 'feigen' } })).toBe('feigen');
    expect(fedOf({ sand: { trog: 'x' } })).toBe('datteln');
  });

  it('schlafen im Zeltbett wie in jedem Bett: hineinlaufen, Gute Nacht; am Morgen wacht die Figur neben dem Zeltbett auf', () => {
    const { w } = oase();
    const s = awake(w);
    const bed = w.homes.sand.bed;
    const r = run({ ...s, player: { x: bed[0], y: bed[1] + 1, dir: 'n' } }, w, [
      { type: 'move', dir: 'n', fresh: true },
    ]);
    expect(r.s.sleeping).toBe(true);
    expect(r.events.map((e) => e.type)).toContain('sleep');
    let t = r.s;
    for (let i = 0; i < 40; i++) t = run(t, w, [TICK]).s;
    const m = run(t, w, [{ type: 'move', dir: 's', fresh: true }]);
    expect(m.s.sleeping).toBe(false);
    expect(m.events.map((e) => e.type)).toContain('wake');
    expect(w.homes.sand.wake.map(key)).toContain(key([m.s.player.x, m.s.player.y]));
  });
});

/** Dinge der Oase, die nachwachsen (Palmen und Kakteen) */
const SAND_THINGS = new Set<Cell['deco']>(['dattelpalme', 'kaktusfeige']);

describe('Oase: Bild', () => {
  const at = { now: 0, reduced: false, picked: {}, packs: {} };

  it('in 2D und 3D dieselben Quader; nie rot, nie Gold (ΔE ≥ 15 von jedem Gold des Spiels); das Dach des Zelts durchscheinend (`see`)', async () => {
    const { w } = oase();
    const v3 = await pack.view3d!();
    const bad: string[] = [];
    for (const deco of OASE_DECOS) {
      const [p] = thingsOf(w, deco);
      expect(p, deco).toBeDefined();
      const c = w.cell(...p!);
      const flat = pack.view!.decos[deco]!(w, c, ...p!, at)!;
      expect(flat, deco).toEqual(v3.decos[deco]!(w, c, ...p!, at));
      for (const col of colorsOf(flat)) {
        if (red(col) >= 90) bad.push(`${deco} rot ${col}`);
        if (!notGold(col)) bad.push(`${deco} Gold ${col}`);
      }
    }
    expect(bad).toEqual([]);
    const stem = w.homes.sand.shelterStem;
    const tent = oaseBoxes(w, w.cell(...stem), ...stem, at)!;
    const roof = tent.filter((b) => b[2] >= w.cell(...stem).h + 1.3);
    expect(roof.length).toBeGreaterThan(20);
    expect(roof.every((b) => b[8] === 'see')).toBe(true);
    // gestreift: Creme und Apricot im Wechsel; das Bett steht ganz unter dem Dach (nicht davor im Sand)
    expect(colorsOf(roof)).toEqual(expect.arrayContaining([SAND_COLORS.zeltCreme[0], SAND_COLORS.zeltApricot[0]]));
    const [bx, by] = w.homes.sand.bed;
    expect(Math.min(...roof.map((b) => b[0]))).toBeLessThanOrEqual(bx);
    expect(Math.max(...roof.map((b) => b[0] + b[3]))).toBeGreaterThanOrEqual(bx + 1);
    expect(Math.min(...roof.map((b) => b[1]))).toBeLessThanOrEqual(by);
    expect(Math.max(...roof.map((b) => b[1] + b[4]))).toBeGreaterThanOrEqual(by + 1);
    // die vorderen Stangen stehen in der Reihe des Betts, links und rechts daneben
    const poles = tent.filter((b) => b[2] === w.cell(...stem).h && b[5] === TENT.eave);
    expect(
      poles
        .filter((b) => b[1] >= by && b[1] + b[4] <= by + 1)
        .map((b) => Math.sign(b[0] - bx))
        .sort(),
    ).toEqual([-1, 1]);
    // der Unterstand der Tiere bleibt hinter dem Bett
    expect(w.cell(bx, by - 1).roof).toBe(true);
    expect(w.cell(bx - 1, by).roof).toBeFalsy();
  });

  it('Palme und Kaktus voll oder gepflückt: Datteln bzw. Feigen nur, solange sie hängen', () => {
    const c = { h: 1 } as Cell;
    const dates = (b: readonly Box[]) =>
      b.filter((x) => x[6] === OASE_FRUIT.dattel[0] || x[6] === OASE_FRUIT.dattelHell[0]);
    expect(dates(palmBoxes(c, 0, 0, true)).length).toBeGreaterThanOrEqual(12);
    expect(dates(palmBoxes(c, 0, 0, false))).toEqual([]);
    // die Krone scheint durch, wirft in 3D aber keinen Schatten auf die Figur beim Pflücken; der Stamm wirft seinen
    const crown = palmBoxes(c, 0, 0, true).filter((x) => x[8] === 'see');
    expect(crown.length).toBeGreaterThan(8);
    expect(crown.every((x) => x[9]?.noShadow)).toBe(true);
    expect(palmBoxes(c, 0, 0, true).filter((x) => x[8] !== 'see' && x[9]?.noShadow)).toEqual([]);
    const figs = (b: readonly Box[]) => b.filter((x) => x[6] === OASE_FRUIT.feige[0]);
    expect(figs(cactusBoxes(c, 0, 0, true)).length).toBe(4);
    expect(figs(cactusBoxes(c, 0, 0, false))).toEqual([]);
    // der Trog zeigt, was darin liegt
    expect(colorsOf(troughBoxes(c, 0, 0, true, 'datteln'))).toContain(OASE_FRUIT.dattel[0]);
    expect(colorsOf(troughBoxes(c, 0, 0, true, 'feigen'))).toContain(OASE_FRUIT.feige[0]);
    expect(colorsOf(troughBoxes(c, 0, 0, false, 'feigen'))).not.toContain(OASE_FRUIT.feige[0]);
  });

  it('das Rad des Brunnens: still, bis die Figur schöpft; dann eine Runde in `WHEEL.turn` Takten (die Kästen wandern), danach wieder still; bei reduzierter Bewegung immer still', () => {
    const { w, well } = oase();
    const s = awake(w);
    const near = { ...s, player: { x: well[0] + 1, y: well[1] } };
    const keyOf = (st: typeof near, a = AT) => wheelBodies(st, w, a).map((b) => b.key);
    expect(keyOf(near)).toEqual(['sand:rad:0']);
    const filled = { ...near, packs: { sand: { rad: { at: key(well), tick: near.tick } } } };
    const seen = new Set<string>();
    for (let t = 0; t < WHEEL.turn; t++)
      for (const frac of [0, 0.25, 0.5, 0.75]) seen.add(keyOf({ ...filled, tick: near.tick + t }, { ...AT, frac })[0]!);
    expect(seen.size).toBeGreaterThanOrEqual(WHEEL.stages - 1);
    expect(keyOf({ ...filled, tick: near.tick + WHEEL.turn })).toEqual(['sand:rad:0']);
    expect(keyOf({ ...filled, tick: near.tick + 5 }, { ...AT, reduced: true })).toEqual(['sand:rad:0']);
    // weit weg kein Rad
    expect(wheelBodies({ ...near, player: { x: well[0] + 40, y: well[1] } }, w, AT)).toEqual([]);
  });

  it('niedriges Zeltbett (`low`) mit Decke in Apricot, in 2D und 3D', async () => {
    const { w } = oase();
    const v3 = await pack.view3d!();
    const bed = w.cell(...w.homes.sand.bed);
    expect(pack.view!.bedFrame!(bed)).toEqual(SAND_BED);
    expect(v3.bedFrame!(bed)).toEqual(SAND_BED);
    expect(SAND_BED[4]).toBe('low');
    expect(pack.view!.bedFrame!({ ...bed, biome: 'wald' })).toBeNull();
  });

  it('Korb und Kanne der Figur: Datteln, Feigen; in der Wüste eine Kanne aus Ton, anderswo wie bisher; Funken in Dattelbraun und Rosa-Orange', () => {
    const base = { basket: true, shrooms: false, bucket: false, fish: false };
    expect(carried({ ...base, fruit: 'datteln' }, 'sand')).toEqual(DATE_BASKET_PARTS);
    expect(carried({ ...base, fruit: 'feigen' }, 'sand')).toEqual(FIG_BASKET_PARTS);
    expect(carryKey({ ...base, fruit: 'feigen' }, 'sand')).toBe('-feigen');
    expect(carried(base, 'sand')).toEqual(BASKET_PARTS); // Beeren von anderswo bleiben Beeren
    const jug = { basket: false, shrooms: false, bucket: true, fish: false };
    expect(carried(jug, 'sand')).toEqual(CLAY_JUG_PARTS);
    expect(carried(jug, 'lichtung')).toEqual(BUCKET_PARTS);
    expect(carried(jug, 'hoehle')).toEqual(JUG_PARTS);
    expect([carryKey(jug, 'sand'), carryKey(jug, 'lichtung'), carryKey(jug, 'hoehle')]).toEqual([
      '-clay',
      '-bucket',
      '-jug',
    ]);
    const sandHere = { realm: () => 'sand' as const };
    expect(choreSparks('pick', sandHere, { x: 0, y: 0 })).toBe(OASE_SPARKS);
    expect(choreSparks('berries', sandHere, { x: 0, y: 0 })).toBe(OASE_SPARKS);
    expect(choreSparks('pick', { realm: () => 'lichtung' as const }, { x: 0, y: 0 })).toBe(SPARKS.pick);
    for (const col of [...OASE_SPARKS, ...DATE_BASKET_PARTS.map((p) => p[6]), ...FIG_BASKET_PARTS.map((p) => p[6])])
      expect(red(col), col).toBeLessThan(90);
  });
});
