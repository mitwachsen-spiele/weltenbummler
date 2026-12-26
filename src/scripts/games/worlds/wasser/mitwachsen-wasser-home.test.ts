// Das Zuhause der Wasserwelt ums Bett im Pfahlhaus (#235 W4; Pflege-Tests wie in der Oase der Wüste): Grundriss (vier
// Kokospalmen am Strand und auf der Insel, drei Büschel Seegras im Wasser am Ufer der Bucht, alle außerhalb des Kreises
// des Zuhauses), gebaut in den Seeds der Stichprobe (Pfahlhaus mit fester Rückwand, Dielen bis in die Reihe des Betts,
// Unterstand unter dem Dach, Tröge aus Treibholz, alles erreichbar, jedes Ding antwortet beim Hineinlaufen), Pflege
// (Kokosnüsse und Seegras in den Korb, der Korb trägt eine Sorte, in den Futtertrog, die Tiere der Wiese freuen sich;
// gepflücktes Seegras ist nur Wasser, der Eimer schöpft dort; Eimer in den Wassertrog; Tröge voll, bis die Tiere sie
// leeren), Nachwachsen (wie die Datteln: `FRUIT_REGROW` wache Takte, eins nach dem anderen, nachts nichts, übersteht das
// Neuladen, getrennt von der Oase; 3D baut das Stück neu), Schlafen im Bett im Pfahlhaus, das Bild in 2D und 3D
// (dieselben Quader, Dach nur über der hinteren Hälfte und durchscheinend, Palme und Seegras voll und gepflückt, Trog mit
// Seegras oder Kokosnüssen, Bett aus Treibholz, kein Rot, kein Gold), Korb der Figur, Funken.
// Bis W12 nur mit Schalter (`tryLive('wasser')`); die Welt des Kindes prüft mitwachsen-wasser-live.test.ts.
// Muster: worlds/sand/mitwachsen-sand-oase.test.ts (#217 Aufgabe 3).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, BASKET_PARTS, BUCKET_PARTS, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import {
  KOKOS_BASKET_PARTS,
  SEEGRAS_BASKET_PARTS,
  STRAND_FRUIT,
  STRAND_SPARKS,
} from '../../../../data/games/mitwachsen-strand';
import { WASSER, WASSER_BED, WASSER_COLORS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { FRUIT_REGROW, fruechteOf, isShorePicked, strandOf } from '../../mitwachsen-apfel-zeit';
import { carried, carryKey } from '../../mitwachsen-carry';
import { REGROW, reshapes, shoreFedOf } from '../../mitwachsen-chores';
import type { Cell } from '../../mitwachsen-cell';
import { SPARKS, choreSparks } from '../../mitwachsen-glyphs';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { WASSER_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { houseOf, placeWasser, walkable, wasserPlan } from './mitwachsen-wasser';
import {
  HOME_DECOS,
  HOUSE,
  deckPlate,
  homeBoxes,
  palmBoxes,
  seegrasBoxes,
  troughBoxes,
  tubBoxes,
} from './mitwachsen-wasser-home-look';
import { pack } from '.';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

/** Seeds 1–20 im tiefen Lauf (alle Lagen), sonst die üblichen; dazu die Seeds aus W0 (gerettet, Grotte gerückt) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 209, 660])];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, WASSER_PACK) as ReturnType<typeof placeWasser>;
const plan = wasserPlan();
const planAt = (u: number, v: number) => plan.get(`${u},${v}`);

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [WASSER_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag, die Figur vor dem Bett im Pfahlhaus, ohne Tiere im Weg */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.wasser.bed;
  return { ...s0, animals: [], sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y: y + 1, dir: 's' } };
}

/** Ein Feld neben `p`, auf dem man steht (ohne festes Ding), und die Richtung von dort zu `p` */
function besideOf(w: World, p: Point): [Point, Dir] {
  for (const [d, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const from: Point = [p[0] - dx, p[1] - dy];
    const c = w.cell(...from);
    if (standHeight(w, [], ...from) !== null && (!c.deco || c.deco === 'diele')) return [from, d];
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Hinstellen neben `p` und hineinlaufen */
function into(s: State, w: World, p: Point): Run {
  const [from, dir] = besideOf(w, p);
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
}

/** Die Felder der Wasserwelt mit diesem Ding (um das Bett, weit genug für die Insel) */
function thingsOf(w: World, deco: Cell['deco']): Point[] {
  const [bx, by] = w.homes.wasser.bed;
  const out: Point[] = [];
  for (let y = by - 50; y <= by + 50; y++)
    for (let x = bx - 50; x <= bx + 50; x++)
      if (w.cell(x, y).deco === deco && w.realm(x, y) === 'wasser') out.push([x, y]);
  return out;
}

const red = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test der Oase */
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
/** Deutlich kein Gold: mindestens ΔE 15 von jedem Gold des Spiels */
const notGold = (hex: string) => Math.min(...GOLDS.map((g) => deltaE(hex, g))) >= 15;
const colorsOf = (boxes: readonly Box[]) => [...new Set(boxes.flatMap((b) => [b[6], b[7]]))];

describe('Zuhause der Wasserwelt: Grundriss', () => {
  const { palms, seegras } = WASSER.shore;
  const near = (p: readonly [number, number]) => Math.hypot(p[0] - WASSER.bed[0], p[1] - WASSER.bed[1]);

  it('vier Kokospalmen, zwei am Strand und zwei auf der Insel; drei Büschel Seegras im Wasser am Ufer der Bucht; alle außerhalb des Kreises des Zuhauses', () => {
    expect(palms.map((p) => planAt(...p)?.kind)).toEqual(['palm', 'palm', 'palm', 'palm']);
    // keine Palme engt den Weg ein: Neben ihr wird nichts zu Riff (der Grundriss macht Sackgassen zu Riff)
    const rimNear = palms.flatMap((p) =>
      [-1, 0, 1].flatMap((du) =>
        [-1, 0, 1]
          .filter((dv) => planAt(p[0] + du, p[1] + dv)?.kind === 'rim')
          .map((dv) => `${p[0] + du},${p[1] + dv}`),
      ),
    );
    expect(rimNear).toEqual([]);
    const isle = (p: readonly [number, number]) =>
      Math.hypot(p[0] - WASSER.island.at[0], p[1] - WASSER.island.at[1]) < WASSER.island.r;
    expect(palms.filter(isle).length).toBe(2);
    expect(seegras.map((p) => planAt(...p)).every((c) => c?.kind === 'water' && c.grass)).toBe(true);
    expect([...plan.values()].filter((c) => c.grass).length).toBe(3);
    const bad: string[] = [];
    for (const p of [...palms, ...seegras]) {
      if (near(p) <= WASSER.home + 0.5) bad.push(`${key(p)} im Kreis des Zuhauses`); // dort liegt alles im Raster der Karte
      const place = planAt(...p)?.place;
      if (place && place !== 'insel') bad.push(`${key(p)} im Ort ${place}`); // Orte späterer Lieferungen bleiben frei
    }
    // die Palmen am Strand und das Seegras liegen nah am Pfahlhaus: der Weg bleibt kurz
    for (const p of [...palms.filter((p) => !isle(p)), ...seegras]) if (near(p) > 17) bad.push(`${key(p)} zu weit`);
    expect(bad).toEqual([]);
  });

  it('jede Palme und jedes Seegras hat ein Feld Land daneben, auf dem man steht; nichts ist eingesperrt', () => {
    const bad = [...palms, ...seegras].filter(
      (p) => !Object.values(DIRS).some(([du, dv]) => planAt(p[0] + du, p[1] + dv)?.kind === 'floor'),
    );
    expect(bad).toEqual([]);
    expect(palms.every((p) => !walkable(planAt(...p)))).toBe(true);
  });
});

describe('Zuhause der Wasserwelt: gebaut', () => {
  it.each(SEEDS)(
    'Seed %i: Pfahlhaus (Rückwand fest, Dielen begehbar, Unterstand unter dem Dach), Tröge, Palmen und Seegras; alles vom Bett erreichbar',
    (seed) => {
      const w = wasserWorld(seed);
      const home = w.homes.wasser;
      const { at } = placeOf(seed);
      const bad: string[] = [];
      const want = (p: Point, deco: Cell['deco'], solid = true) => {
        const c = w.cell(...p);
        if (c.deco !== deco || c.solid !== solid) bad.push(`${deco} ${key(p)}: ${c.deco} ${c.solid}`);
      };
      want(home.shelterStem, 'pfahlhaus');
      want(home.food, 'treibholztrog');
      want(home.water, 'treibholzwanne');
      want(home.bed, 'bed');
      for (const p of WASSER.shore.palms) want(at(...p), 'kokospalme');
      for (const p of WASSER.shore.seegras) {
        want(at(...p), 'seegras', false);
        if (w.cell(...at(...p)).ground !== 'water') bad.push(`Seegras ${key(at(...p))} nicht im Wasser`);
      }
      // Dielen: begehbar, Wiese, eben; unter dem Dach (Unterstand) genau die Felder hinter dem Bett
      const { x0, y0, x1, y1 } = home.shelter;
      const house = houseOf(home);
      for (const [x, y] of house) {
        const c = w.cell(x, y);
        if (c.deco !== 'diele' || c.solid || !c.garden || c.h !== WASSER.floor) bad.push(`Diele ${x},${y}`);
        const roof = x >= x0 && x <= x1 && y >= y0 && y <= y1;
        if (!!c.roof !== roof) bad.push(`Dach ${x},${y}`);
      }
      for (const [x, y] of home.wake) if (standHeight(w, [], x, y) === null) bad.push(`Aufwachen ${x},${y}`);
      // jedes Ding hat ein erreichbares Feld daneben
      const reach = new Set(reachable(w, [], home.wake[0]!).map(key));
      if (!house.every((p) => reach.has(key(p)))) bad.push('Dielen nicht alle erreichbar');
      const things = [home.food, home.water, ...[...WASSER.shore.palms, ...WASSER.shore.seegras].map((p) => at(...p))];
      for (const p of things)
        if (!Object.values(DIRS).some(([dx, dy]) => reach.has(key([p[0] + dx, p[1] + dy]))))
          bad.push(`unerreichbar ${key(p)}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

/** Seed 1 mit der Wasserwelt und ihren Dingen (erst im Test gebaut: der Schalter ist erst dann an) */
let seed1: { w: World; palms: Point[]; grass: Point[] } | undefined;
function shore() {
  if (seed1) return seed1;
  const w = wasserWorld(1);
  return (seed1 = { w, palms: thingsOf(w, 'kokospalme'), grass: thingsOf(w, 'seegras') });
}

describe('Zuhause der Wasserwelt: Pflege (wie in der Oase)', () => {
  it('Kokosnüsse: Hineinlaufen in die Kokospalme legt sie in den Korb (`pick` mit `fruit`), die Figur bleibt stehen; die Palme ist leer und versperrt wie ein Busch', () => {
    const { w, palms } = shore();
    expect(palms.length).toBe(4);
    const palm = palms[0]!;
    const r = into(awake(w), w, palm);
    expect(r.s).toMatchObject({ basket: true, shrooms: false, fruit: 'kokos' });
    expect(r.events).toContainEqual({ type: 'pick', x: palm[0], y: palm[1], fruit: 'kokos' });
    expect(isShorePicked(r.s.packs, ...palm)).toBe(true);
    expect([r.s.player.x, r.s.player.y]).toEqual(besideOf(w, palm)[0]);
    const again = run(r.s, w, [{ type: 'move', dir: besideOf(w, palm)[1], fresh: true }]);
    expect(again.events.map((e) => e.type)).not.toContain('pick');
    expect(strandOf(again.s.packs).leer).toEqual([key(palm)]);
    // die Schlange der Oase bleibt leer
    expect(fruechteOf(again.s.packs)).toEqual({ leer: [], wuchs: 0 });
  });

  it('Seegras: der Korb trägt eine Sorte, das Seegras macht den Kokosnüssen Platz; gepflückt ist dort nur Wasser, der leere Eimer schöpft', () => {
    const { w, palms, grass } = shore();
    expect(grass.length).toBe(3);
    let s = into(awake(w), w, palms[1]!).s;
    const r = into(s, w, grass[0]!);
    s = r.s;
    expect(s).toMatchObject({ basket: true, fruit: 'seegras', bucket: false });
    expect(r.events).toContainEqual({ type: 'pick', x: grass[0]![0], y: grass[0]![1], fruit: 'seegras' });
    expect(strandOf(s.packs).leer).toEqual([key(palms[1]!), key(grass[0]!)]);
    // noch einmal hinein: kein Seegras mehr, aber Wasser: der Eimer wird voll, wie an jedem Ufer
    const fill = run(s, w, [{ type: 'move', dir: besideOf(w, grass[0]!)[1], fresh: true }]);
    expect(fill.events.map((e) => e.type)).not.toContain('pick');
    expect(fill.events).toContainEqual({ type: 'fill', x: grass[0]![0], y: grass[0]![1] });
    expect(fill.s.bucket).toBe(true);
    // ins Wasser läuft man nie
    expect(standHeight(w, [], ...grass[0]!)).toBeNull();
    // mit Äpfeln im Korb: Seegras nimmt ihren Platz
    const a = into({ ...awake(w), basket: true, apples: true }, w, grass[1]!);
    expect(a.s.apples).toBeUndefined();
    expect(a.s.fruit).toBe('seegras');
  });

  it('in den Futtertrog: Seegras oder Kokosnüsse samt Korb hinein (`feed` mit `fruit`); der Trog zeigt sie, bis die Tiere ihn leeren', () => {
    const { w, palms, grass } = shore();
    let s = into(awake(w), w, grass[2]!).s;
    const food = w.homes.wasser.food;
    const r = into(s, w, food);
    s = r.s;
    expect(s.basket).toBe(false);
    expect(s.fruit).toBeUndefined();
    expect(r.events.find((e) => e.type === 'feed')).toMatchObject({
      type: 'feed',
      food: 'berries',
      x: food[0],
      y: food[1],
      fruit: 'seegras',
    });
    expect(key(food) in s.picked).toBe(true);
    expect(shoreFedOf(s.packs)).toBe('seegras');
    expect(colorsOf(homeBoxes(w, w.cell(...food), ...food, s)!)).toContain(STRAND_FRUIT.seegras[0]);
    let events: GameEvent[] = [];
    for (let i = 0; i < REGROW; i++) {
      const t = run(s, w, [TICK]);
      s = t.s;
      events = [...events, ...t.events];
    }
    expect(events).toContainEqual({ type: 'regrow', x: food[0], y: food[1] });
    expect(key(food) in s.picked).toBe(false);
    expect(colorsOf(homeBoxes(w, w.cell(...food), ...food, s)!)).not.toContain(STRAND_FRUIT.seegras[0]);
    // mit Kokosnüssen: Kokosnüsse im Trog
    const k = into(into(s, w, palms[2]!).s, w, food).s;
    expect(shoreFedOf(k.packs)).toBe('kokos');
    expect(colorsOf(homeBoxes(w, w.cell(...food), ...food, k)!)).toContain(STRAND_FRUIT.kokos[0]);
    // der Trog der Oase bleibt, wie er war
    expect((k.packs.sand as { trog?: string } | undefined)?.trog).toBeUndefined();
  });

  it('Wasser: mit leerer Hand ans Ufer füllt den Eimer (`fill`); in den Wassertrog (`pour`), er ist voll, bis die Tiere ihn leeren', () => {
    const { w } = shore();
    const water = w.homes.wasser.water;
    // das nächste Wasser des Sees neben dem Ufer
    const { at } = placeOf(1);
    const lake = [...wasserPlan().values()].find(
      (c) =>
        c.kind === 'water' &&
        !c.grass &&
        Object.values(DIRS).some(([du, dv]) => planAt(c.u + du, c.v + dv)?.kind === 'floor'),
    )!;
    const r = into(awake(w), w, at(lake.u, lake.v));
    expect(r.s.bucket).toBe(true);
    expect(r.events.map((e) => e.type)).toContain('fill');
    const p = into(r.s, w, water);
    expect(p.s.bucket).toBe(false);
    expect(p.events.find((e) => e.type === 'pour')).toMatchObject({ x: water[0], y: water[1] });
    expect(key(water) in p.s.picked).toBe(true);
    const shown = homeBoxes(w, w.cell(...water), ...water, p.s)!;
    expect(colorsOf(shown)).toContain(WASSER_COLORS.wasser[0]);
    expect(shown).toEqual(tubBoxes(w.cell(...water), ...water, true));
  });

  it('nachwachsen wie die Datteln: eins nach dem anderen, je `FRUIT_REGROW` wache Takte, nachts nichts; der Stand übersteht das Neuladen; 3D baut das Stück neu', () => {
    const { w, palms, grass } = shore();
    let s = into(awake(w), w, palms[0]!).s;
    s = into({ ...s, basket: false }, w, grass[0]!).s;
    expect(strandOf(s.packs).leer).toEqual([key(palms[0]!), key(grass[0]!)]);
    const until = (n: number) => {
      const out: GameEvent[] = [];
      for (let i = 0; i < n; i++) {
        const r = run(s, w, [TICK]);
        s = r.s;
        for (const e of r.events) if (e.type === 'regrow' && GROWS.has(w.cell(e.x, e.y).deco)) out.push(e);
      }
      return out;
    };
    const grown = strandOf(s.packs).wuchs;
    expect(until(FRUIT_REGROW - grown - 1)).toEqual([]);
    expect([isShorePicked(s.packs, ...palms[0]!), isShorePicked(s.packs, ...grass[0]!)]).toEqual([true, true]);
    const first = until(1);
    expect(first).toEqual([{ type: 'regrow', x: palms[0]![0], y: palms[0]![1] }]);
    expect(first.every((e) => reshapes(e))).toBe(true); // 3D baut die Palme neu, sie trägt wieder Kokosnüsse
    expect([isShorePicked(s.packs, ...palms[0]!), isShorePicked(s.packs, ...grass[0]!)]).toEqual([false, true]);
    const half = Math.floor(FRUIT_REGROW / 2);
    expect(until(half)).toEqual([]);
    let n = { ...s, sleeping: true };
    for (let i = 0; i < FRUIT_REGROW; i++) n = run(n, w, [TICK]).s;
    expect(strandOf(n.packs)).toEqual(strandOf(s.packs)); // nachts wartet das Seegras
    const loaded = initialState(w, progressOf(s));
    expect(loaded.tick).toBe(0);
    expect(strandOf(loaded.packs)).toEqual({ leer: [key(grass[0]!)], wuchs: half });
    s = { ...loaded, animals: [], sleeping: false, wokeAt: -1000, player: s.player };
    expect(until(FRUIT_REGROW - half - 1)).toEqual([]);
    expect(until(1)).toEqual([{ type: 'regrow', x: grass[0]![0], y: grass[0]![1] }]);
    expect(strandOf(s.packs)).toEqual({ leer: [], wuchs: 0 });
  });

  it('kaputter oder alter Spielstand: ohne Eintrag ist alles voll, Kaputtes fällt weg; andere Pakete bleiben', () => {
    expect(strandOf({})).toEqual({ leer: [], wuchs: 0 });
    expect(strandOf({ wasser: 3 })).toEqual({ leer: [], wuchs: 0 });
    expect(strandOf({ wasser: { fruechte: { leer: ['1,2', 7, '1,2', 'x'], wuchs: 1e9 } } })).toEqual({
      leer: ['1,2'],
      wuchs: FRUIT_REGROW - 1,
    });
    expect(shoreFedOf({})).toBe('seegras');
    expect(shoreFedOf({ wasser: { trog: 'kokos' } })).toBe('kokos');
    expect(shoreFedOf({ wasser: { trog: 'datteln' } })).toBe('seegras');
  });

  it('schlafen im Bett im Pfahlhaus wie in jedem Bett: hineinlaufen, Gute Nacht; am Morgen wacht die Figur neben dem Bett auf', () => {
    const { w } = shore();
    const bed = w.homes.wasser.bed;
    const r = run({ ...awake(w), player: { x: bed[0], y: bed[1] + 1, dir: 'n' } }, w, [
      { type: 'move', dir: 'n', fresh: true },
    ]);
    expect(r.s.sleeping).toBe(true);
    expect(r.events.map((e) => e.type)).toContain('sleep');
    let t = r.s;
    for (let i = 0; i < 40; i++) t = run(t, w, [TICK]).s;
    const m = run(t, w, [{ type: 'move', dir: 's', fresh: true }]);
    expect(m.s.sleeping).toBe(false);
    expect(m.events.map((e) => e.type)).toContain('wake');
    expect(w.homes.wasser.wake.map(key)).toContain(key([m.s.player.x, m.s.player.y]));
  });
});

/** Dinge des Zuhauses, die nachwachsen (Palmen und Seegras) */
const GROWS = new Set<Cell['deco']>(['kokospalme', 'seegras']);

describe('Zuhause der Wasserwelt: Bild', () => {
  const at = { now: 0, reduced: false, picked: {}, packs: {} };

  it('in 2D und 3D dieselben Quader (2D legt auf Dielen und Rückwand zuerst das Brett des Bodens); nie rot, nie Gold (ΔE ≥ 15 von jedem Gold des Spiels)', async () => {
    const { w } = shore();
    const v3 = await pack.view3d!();
    const bad: string[] = [];
    for (const deco of HOME_DECOS) {
      const [p] = thingsOf(w, deco);
      expect(p, deco).toBeDefined();
      const c = w.cell(...p!);
      const flat = pack.view!.decos[deco]!(w, c, ...p!, at)!;
      const floor = deco === 'diele' || deco === 'pfahlhaus' ? [deckPlate(c, ...p!)] : [];
      expect(flat, deco).toEqual([...floor, ...v3.decos[deco]!(w, c, ...p!, at)!]);
      for (const col of colorsOf(flat)) {
        if (red(col) >= 90) bad.push(`${deco} rot ${col}`);
        if (!notGold(col)) bad.push(`${deco} Gold ${col}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('das Schilfdach liegt nur über der hinteren Hälfte (man sieht das Bett von oben) und scheint durch; Pfähle, Stufen vor dem Haus, Dielen als Boden', async () => {
    const { w } = shore();
    const home = w.homes.wasser;
    const stem = home.shelterStem;
    const h = w.cell(...stem).h;
    const house = homeBoxes(w, w.cell(...stem), ...stem, at)!;
    const roof = house.filter((b) => b[2] >= h + HOUSE.eave);
    expect(roof.length).toBeGreaterThan(15);
    expect(roof.every((b) => b[8] === 'see')).toBe(true);
    expect(colorsOf(roof)).toContain(WASSER_COLORS.schilf[0]);
    const [bx, by] = home.bed;
    // über dem ganzen Unterstand ...
    const { x0, y0, x1, y1 } = home.shelter;
    expect(Math.min(...roof.map((b) => b[0]))).toBeLessThanOrEqual(x0);
    expect(Math.max(...roof.map((b) => b[0] + b[3]))).toBeGreaterThanOrEqual(x1 + 1);
    expect(Math.min(...roof.map((b) => b[1]))).toBeLessThanOrEqual(y0);
    expect(Math.max(...roof.map((b) => b[1] + b[4]))).toBeGreaterThanOrEqual(y1 + 1);
    // ... aber nicht über dem Bett: höchstens ein Saum über dem Kopfende
    expect(Math.max(...roof.map((b) => b[1] + b[4]))).toBeLessThanOrEqual(by + 0.25);
    // Pfähle an den Ecken bis unter das Dach, unten dunkel
    const piles = house.filter((b) => b[2] === h && b[6] === WASSER_COLORS.pfahl[0]);
    expect(piles.length).toBe(6);
    // drei Stufen vor dem Haus, jede niedriger als die davor, in der Reihe vor dem Bett
    const stairs = house.filter((b) => b[1] >= by + 1 && b[5] <= HOUSE.deck);
    expect(stairs.map((b) => b[5])).toEqual([...HOUSE.stairs]);
    expect(stairs.every((b) => b[0] <= bx && b[0] + b[3] >= bx + 1)).toBe(true);
    // die Dielen sind der Boden (kein Quader darüber, Füllrate in 3D): in 3D Bretter als Kachel, auch unter Bett und
    // Rückwand, nicht im Sand daneben; in 2D ein flaches Brett zuerst (unter dem Bett der Boden `path`). Nur vorn in der
    // Reihe des Betts liegt eine flache Kante
    const v3 = await pack.view3d!();
    for (const p of [...houseOf(home), home.bed, stem])
      expect(v3.ground(w.cell(...p), [], ...p)?.tiles, key(p)).toEqual(['planks', 'planks', 'planks']);
    const sand = w.cell(home.food[0], home.food[1] - 1);
    expect(v3.ground(sand, [], 0, 0)).toBeNull();
    expect(w.cell(...home.bed).ground).toBe('path');
    for (const p of houseOf(home)) {
      const c = w.cell(...p);
      const [plate, ...rest] = pack.view!.decos.diele!(w, c, ...p, at)!;
      expect(plate, key(p)).toEqual(deckPlate(c, ...p));
      expect(plate![5]).toBeLessThan(0.01);
      expect(colorsOf([plate!])).toContain(WASSER_COLORS.planks[0]);
      expect(rest.length, key(p)).toBe(p[1] === by ? 2 : 0);
      for (const b of rest) expect(b[2] + b[5] - h, key(p)).toBeLessThanOrEqual(HOUSE.deck + 1e-9);
    }
  });

  it('Palme und Seegras voll oder gepflückt: Kokosnüsse bzw. lange Halme nur, solange sie da sind; der Trog zeigt, was darin liegt', () => {
    const c = { h: 1 } as Cell;
    const nuts = (b: readonly Box[]) =>
      b.filter((x) => x[6] === STRAND_FRUIT.kokos[0] || x[6] === STRAND_FRUIT.kokosHell[0]);
    expect(nuts(palmBoxes(c, 0, 0, true)).length).toBe(4);
    expect(nuts(palmBoxes(c, 0, 0, false))).toEqual([]);
    const crown = palmBoxes(c, 0, 0, true).filter((x) => x[8] === 'see');
    expect(crown.length).toBeGreaterThan(8);
    expect(crown.every((x) => x[9]?.noShadow)).toBe(true);
    const water = { h: 0 } as Cell;
    const tall = (b: readonly Box[]) => Math.max(...b.map((x) => x[2] + x[5]));
    expect(seegrasBoxes(water, 0, 0, true).length).toBeGreaterThan(5);
    expect(tall(seegrasBoxes(water, 0, 0, true))).toBeGreaterThan(tall(seegrasBoxes(water, 0, 0, false)) + 0.2);
    expect(colorsOf(troughBoxes(c, 0, 0, true, 'kokos'))).toContain(STRAND_FRUIT.kokos[0]);
    expect(colorsOf(troughBoxes(c, 0, 0, true, 'seegras'))).toContain(STRAND_FRUIT.seegras[0]);
    expect(colorsOf(troughBoxes(c, 0, 0, false, 'seegras'))).not.toContain(STRAND_FRUIT.seegras[0]);
    expect(colorsOf(tubBoxes(c, 0, 0, false))).not.toContain(WASSER_COLORS.wasser[0]);
  });

  it('Bett aus Treibholz mit Decke in Meertürkis, in 2D und 3D', async () => {
    const { w } = shore();
    const v3 = await pack.view3d!();
    const bed = w.cell(...w.homes.wasser.bed);
    expect(pack.view!.bedFrame!(bed)).toEqual(WASSER_BED);
    expect(v3.bedFrame!(bed)).toEqual(WASSER_BED);
    expect(pack.view!.bedFrame!({ ...bed, biome: 'sand' })).toBeNull();
    for (const col of WASSER_BED.filter((x) => x.startsWith('#'))) expect(notGold(col), col).toBe(true);
  });

  it('Korb der Figur: Kokosnüsse, Seegras; Wasser im Eimer wie auf der Lichtung; Funken in Kokosbraun und Meergrün', () => {
    const base = { basket: true, shrooms: false, bucket: false, fish: false };
    expect(carried({ ...base, fruit: 'kokos' }, 'wasser')).toEqual(KOKOS_BASKET_PARTS);
    expect(carried({ ...base, fruit: 'seegras' }, 'wasser')).toEqual(SEEGRAS_BASKET_PARTS);
    expect(carryKey({ ...base, fruit: 'seegras' }, 'wasser')).toBe('-seegras');
    expect(carried(base, 'wasser')).toEqual(BASKET_PARTS); // Beeren von anderswo bleiben Beeren
    expect(carried({ basket: false, shrooms: false, bucket: true, fish: false }, 'wasser')).toEqual(BUCKET_PARTS);
    const here = { realm: () => 'wasser' as const };
    expect(choreSparks('pick', here, { x: 0, y: 0 })).toBe(STRAND_SPARKS);
    expect(choreSparks('berries', here, { x: 0, y: 0 })).toBe(STRAND_SPARKS);
    expect(choreSparks('pour', here, { x: 0, y: 0 })).toBe(SPARKS.pour);
    for (const col of [
      ...STRAND_SPARKS,
      ...KOKOS_BASKET_PARTS.map((p) => p[6]),
      ...SEEGRAS_BASKET_PARTS.map((p) => p[6]),
    ]) {
      expect(red(col), col).toBeLessThan(90);
      expect(notGold(col), col).toBe(true);
    }
  });
});
