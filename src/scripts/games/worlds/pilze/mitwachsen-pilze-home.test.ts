// Das Zuhause am Pilzbett (#298 PZ3; Pflege-Tests wie am Pfahlhaus der Wasserwelt): Grundriss (acht Erdbeerbüsche, zwei
// am Vorplatz außerhalb des Kreises des Zuhauses, je drei in den Plätzen der Walderdbeeren, keiner neben einem anderen
// oder am Pilzwall), gebaut in den Seeds der Stichprobe (Schirmpilz mit festem Stiel in der Mitte des Unterstands,
// Unterstand begehbar, Tröge aus hohlen Pilzhüten, Erdbeerbüsche, alles erreichbar), Pflege (Walderdbeeren in den Korb,
// der Korb trägt eine Sorte, in den Futtertrog, die Tiere der Wiese freuen sich; Wasser am Tauteich in den Eimer, in die
// Wasserschale; Tröge voll, bis die Tiere sie leeren; nie ein Pilz in den Korb), Nachwachsen (wie Datteln und
// Kokosnüsse: `FRUIT_REGROW` wache Takte, einer nach dem anderen, nachts nichts, übersteht das Neuladen, getrennt von
// Oase und Wasserwelt; 3D baut das Stück neu), Schlafen im Pilzbett, das Bild in 2D und 3D (dieselben Quader, der Hut
// über dem ganzen Unterstand und dem Bett, drei gestufte Lagen, durchscheinend; Schuppen sichtbar; Busch voll und
// gepflückt; Tröge; Pilzbett; Rot nur als Erdbeerrot, nie Fliegenpilzrot; kein Gold), Korb der Figur, Funken.
// Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich (`tryLive('pilze')`); die Welt des Kindes prüft mitwachsen-pilz-live.test.ts.
// Muster: worlds/wasser/mitwachsen-wasser-home.test.ts (#235 W4).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, BASKET_PARTS, BUCKET_PARTS, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { ERDBEER_BASKET_PARTS, ERDBEER_FRUIT, ERDBEER_SPARKS } from '../../../../data/games/mitwachsen-erdbeere';
import { PILZE, PILZE_COLORS, PILZ_BED } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { FRUIT_REGROW, erdbeerenOf, fruechteOf, isBerryPicked, strandOf } from '../../mitwachsen-apfel-zeit';
import { carried, carryKey } from '../../mitwachsen-carry';
import { REGROW, reshapes } from '../../mitwachsen-chores';
import type { Cell } from '../../mitwachsen-cell';
import { SPARKS, choreSparks } from '../../mitwachsen-glyphs';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { PILZE_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { pilzPlan, placePilze, pondAt, walkable } from './mitwachsen-pilze';
import {
  HOME_DECOS,
  SCALES,
  SCHIRM,
  erdbeerBoxes,
  homeBoxes,
  hutschaleBoxes,
  huttrogBoxes,
} from './mitwachsen-pilze-home-look';
import { pack } from '.';

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));

/** Seeds 1–20 im tiefen Lauf (alle Lagen), sonst die üblichen; dazu die Seeds, in denen die Grotte am weitesten rückt (PZ0) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 309, 729])];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, PILZE_PACK) as ReturnType<typeof placePilze>;
const plan = pilzPlan();
const planAt = (u: number, v: number) => plan.get(`${u},${v}`);
/** Fliegenpilzrot (nur auf Hüten und beim Marienkäfer, Konzept) */
const FLIEGENPILZROT = PILZE_COLORS.hut.rot.cap[0];

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [PILZE_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag, die Figur vor dem Pilzbett, ohne Tiere im Weg */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.pilze.bed;
  return { ...s0, animals: [], sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y: y + 1, dir: 's' } };
}

/** Ein Feld neben `p`, auf dem man steht (ohne festes Ding), und die Richtung von dort zu `p` */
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

/** Die Felder des Pilzwalds mit diesem Ding (um das Bett, weit genug für die Plätze der Walderdbeeren) */
function thingsOf(w: World, deco: Cell['deco']): Point[] {
  const [bx, by] = w.homes.pilze.bed;
  const out: Point[] = [];
  for (let y = by - 50; y <= by + 50; y++)
    for (let x = bx - 50; x <= bx + 50; x++)
      if (w.cell(x, y).deco === deco && w.realm(x, y) === 'pilze') out.push([x, y]);
  return out;
}

const red = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test der Wasserwelt */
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
/** Lage und Größe eines Quaders als Text für die Meldung eines Tests */
const where = (b: Box) => [b[0], b[1], b[2], b[3], b[4], b[5]].join(' ');
const colorsOf = (boxes: readonly Box[]) => [...new Set(boxes.flatMap((b) => [b[6], b[7]]))];
/** Die roten Töne der Walderdbeeren: Erdbeerrot darf vorkommen, nur bei ihnen */
const BERRY_RED = new Set<string>([...ERDBEER_FRUIT.beere, ...ERDBEER_FRUIT.beereHell]);
/** Rötliche Töne, die im Zuhause vorkommen dürfen: Erdbeerrot und das Orange des hohlen Huts (wie die Hüte am Tanzkreis) */
const WARM = new Set<string>([...BERRY_RED, ...PILZE_COLORS.trog.futter]);

describe('Zuhause am Pilzbett: Grundriss', () => {
  const berries = PILZE.berries;
  const near = (p: readonly [number, number]) => Math.hypot(p[0] - PILZE.bed[0], p[1] - PILZE.bed[1]);

  it('acht Erdbeerbüsche: zwei am Vorplatz außerhalb des Kreises des Zuhauses, je drei in den Plätzen der Walderdbeeren', () => {
    expect(berries.map((p) => planAt(...p)?.kind)).toEqual(Array(8).fill('beere'));
    expect([...plan.values()].filter((c) => c.kind === 'beere').length).toBe(8);
    const places = berries.map((p) => planAt(...p)?.place ?? 'vorplatz');
    expect(places.filter((p) => p === 'beerenwest').length).toBe(3);
    expect(places.filter((p) => p === 'beerenost').length).toBe(3);
    const home = berries.filter((p) => !planAt(...p)?.place);
    expect(home.length).toBe(2);
    for (const p of home) {
      expect(planAt(...p)?.zone, key(p)).toBe('vorplatz');
      expect(near(p), key(p)).toBeGreaterThan(PILZE.home + 0.5); // im Kreis liegt alles im Raster der Karte
      expect(near(p), key(p)).toBeLessThan(12); // nah am Pilzbett (Skizze: „Tröge, Erdbeerbüsche“)
    }
  });

  it('kein Busch neben einem anderen oder am Pilzwall; jeder hat Moos daneben, auf dem man steht; keiner ist begehbar', () => {
    const bad: string[] = [];
    for (const p of berries)
      for (const du of [-1, 0, 1])
        for (const dv of [-1, 0, 1]) {
          if (!du && !dv) continue;
          const n = planAt(p[0] + du, p[1] + dv);
          if (n?.kind === 'rim' || n?.kind === 'beere') bad.push(`${key(p)} neben ${n.kind}`);
        }
    for (const p of berries)
      if (!Object.values(DIRS).some(([du, dv]) => walkable(planAt(p[0] + du, p[1] + dv))))
        bad.push(`${key(p)} eingesperrt`);
    expect(bad).toEqual([]);
    expect(berries.every((p) => !walkable(planAt(...p)))).toBe(true);
  });
});

describe('Zuhause am Pilzbett: gebaut', () => {
  it.each(SEEDS)(
    'Seed %i: Schirmpilz (Stiel fest in der Mitte des Unterstands), Unterstand begehbar, Tröge, Erdbeerbüsche; alles vom Bett erreichbar',
    (seed) => {
      const w = pilzWorld(seed);
      const home = w.homes.pilze;
      const { at } = placeOf(seed);
      const bad: string[] = [];
      const want = (p: Point, deco: Cell['deco']) => {
        const c = w.cell(...p);
        if (c.deco !== deco || !c.solid) bad.push(`${deco} ${key(p)}: ${c.deco} ${c.solid}`);
      };
      want(home.shelterStem, 'schirmpilz');
      want(home.food, 'huttrog');
      want(home.water, 'hutschale');
      want(home.bed, 'bed');
      for (const p of PILZE.berries) want(at(...p), 'erdbeerbusch');
      const { x0, y0, x1, y1 } = home.shelter;
      expect([(x0 + x1) / 2, (y0 + y1) / 2]).toEqual(home.shelterStem); // der Stiel steht in der Mitte
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          if (key([x, y]) === key(home.shelterStem)) continue;
          const c = w.cell(x, y);
          if (!c.roof || !c.garden || c.deco || c.h !== PILZE.floor) bad.push(`Unterstand ${x},${y}`);
        }
      for (const [x, y] of home.wake) if (standHeight(w, [], x, y) === null) bad.push(`Aufwachen ${x},${y}`);
      const reach = new Set(reachable(w, [], home.wake[0]!).map(key));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++)
          if (key([x, y]) !== key(home.shelterStem) && !reach.has(key([x, y])))
            bad.push(`Unterstand ${x},${y} unerreichbar`);
      const things = [home.food, home.water, ...PILZE.berries.map((p) => at(...p))];
      for (const p of things)
        if (!Object.values(DIRS).some(([dx, dy]) => reach.has(key([p[0] + dx, p[1] + dy]))))
          bad.push(`unerreichbar ${key(p)}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

/** Seed 1 mit dem Pilzwald und seinen Erdbeerbüschen (erst im Test gebaut: der Schalter ist erst dann an) */
let seed1: { w: World; bushes: Point[] } | undefined;
function forest() {
  if (seed1) return seed1;
  const w = pilzWorld(1);
  return (seed1 = { w, bushes: thingsOf(w, 'erdbeerbusch') });
}

describe('Zuhause am Pilzbett: Pflege (wie am Pfahlhaus)', () => {
  it('Walderdbeeren: Hineinlaufen in den Erdbeerbusch legt sie in den Korb (`pick` mit `fruit`), die Figur bleibt stehen; der Busch ist leer und versperrt', () => {
    const { w, bushes } = forest();
    expect(bushes.length).toBe(8);
    const bush = bushes[0]!;
    const r = into(awake(w), w, bush);
    expect(r.s).toMatchObject({ basket: true, shrooms: false, fruit: 'walderdbeeren' });
    expect(r.events).toContainEqual({ type: 'pick', x: bush[0], y: bush[1], fruit: 'walderdbeeren' });
    expect(isBerryPicked(r.s.packs, ...bush)).toBe(true);
    expect([r.s.player.x, r.s.player.y]).toEqual(besideOf(w, bush)[0]);
    const again = run(r.s, w, [{ type: 'move', dir: besideOf(w, bush)[1], fresh: true }]);
    expect(again.events.map((e) => e.type)).not.toContain('pick');
    expect(erdbeerenOf(again.s.packs).leer).toEqual([key(bush)]);
    // die Schlangen der Oase und der Wasserwelt bleiben leer
    expect(fruechteOf(again.s.packs)).toEqual({ leer: [], wuchs: 0 });
    expect(strandOf(again.s.packs)).toEqual({ leer: [], wuchs: 0 });
  });

  it('der Korb trägt eine Sorte: Walderdbeeren nehmen Äpfeln und Kokosnüssen den Platz; ein Pilz kommt nie in den Korb', () => {
    const { w, bushes } = forest();
    const a = into({ ...awake(w), basket: true, apples: true }, w, bushes[1]!);
    expect(a.s.apples).toBeUndefined();
    expect(a.s.fruit).toBe('walderdbeeren');
    const k = into({ ...awake(w), basket: true, fruit: 'kokos' }, w, bushes[2]!);
    expect(k.s.fruit).toBe('walderdbeeren');
    // Schirmpilz, Pilzwall und Weltenpilz geben nichts: Pilze sind hier nie Futter
    for (const deco of ['schirmpilz', 'pilzwall', 'weltenpilz'] as const) {
      const [p] = thingsOf(w, deco).filter((q) => {
        try {
          return !!besideOf(w, q);
        } catch {
          return false;
        }
      });
      expect(p, deco).toBeDefined();
      const r = into(awake(w), w, p!);
      expect(r.s.basket, deco).toBe(false);
      expect(r.s.shrooms, deco).toBe(false);
      expect(
        r.events.map((e) => e.type),
        deco,
      ).not.toContain('pick');
    }
  });

  it('in den Futtertrog aus dem hohlen Pilzhut: Walderdbeeren samt Korb hinein (`feed` mit `fruit`); der Trog zeigt sie, bis die Tiere ihn leeren', () => {
    const { w, bushes } = forest();
    let s = into(awake(w), w, bushes[3]!).s;
    const food = w.homes.pilze.food;
    const r = into(s, w, food);
    s = r.s;
    expect(s.basket).toBe(false);
    expect(s.fruit).toBeUndefined();
    expect(r.events.find((e) => e.type === 'feed')).toMatchObject({
      type: 'feed',
      food: 'berries',
      x: food[0],
      y: food[1],
      fruit: 'walderdbeeren',
    });
    expect(key(food) in s.picked).toBe(true);
    expect(colorsOf(homeBoxes(w, w.cell(...food), ...food, s)!)).toContain(ERDBEER_FRUIT.beere[0]);
    let events: GameEvent[] = [];
    for (let i = 0; i < REGROW; i++) {
      const t = run(s, w, [TICK]);
      s = t.s;
      events = [...events, ...t.events];
    }
    expect(events).toContainEqual({ type: 'regrow', x: food[0], y: food[1] });
    expect(key(food) in s.picked).toBe(false);
    expect(colorsOf(homeBoxes(w, w.cell(...food), ...food, s)!)).not.toContain(ERDBEER_FRUIT.beere[0]);
    // Beeren von der Lichtung nimmt er auch (der Korb ist der Korb), er zeigt Walderdbeeren
    const b = into({ ...s, basket: true }, w, food);
    expect(b.events.map((e) => e.type)).toContain('feed');
  });

  it('Wasser: mit leerer Hand an den Tauteich füllt den Eimer (`fill`); in die Wasserschale (`pour`), sie ist voll, bis die Tiere sie leeren', () => {
    const { w } = forest();
    const water = w.homes.pilze.water;
    const { at } = placeOf(1);
    const pond = [...plan.values()].find(
      (c) => pondAt(c.u, c.v) && Object.values(DIRS).some(([du, dv]) => walkable(planAt(c.u + du, c.v + dv))),
    )!;
    const r = into(awake(w), w, at(pond.u, pond.v));
    expect(r.s.bucket).toBe(true);
    expect(r.events.map((e) => e.type)).toContain('fill');
    const p = into(r.s, w, water);
    expect(p.s.bucket).toBe(false);
    expect(p.events.find((e) => e.type === 'pour')).toMatchObject({ x: water[0], y: water[1] });
    expect(key(water) in p.s.picked).toBe(true);
    const shown = homeBoxes(w, w.cell(...water), ...water, p.s)!;
    expect(colorsOf(shown)).toContain(PILZE_COLORS.trog.wasser[0]);
    expect(shown).toEqual(hutschaleBoxes(w.cell(...water), ...water, true));
    // mit Walderdbeeren in die Wasserschale: nichts geschieht, sie bleiben im Korb
    const { bushes } = forest();
    const f = into(into(awake(w), w, bushes[4]!).s, w, water);
    expect(f.s.basket).toBe(true);
    expect(f.events.map((e) => e.type)).not.toContain('feed');
  });

  it('nachwachsen wie Datteln und Kokosnüsse: einer nach dem anderen, je `FRUIT_REGROW` wache Takte, nachts nichts; der Stand übersteht das Neuladen; 3D baut das Stück neu', () => {
    const { w, bushes } = forest();
    let s = into(awake(w), w, bushes[0]!).s;
    s = into({ ...s, basket: false }, w, bushes[5]!).s;
    expect(erdbeerenOf(s.packs).leer).toEqual([key(bushes[0]!), key(bushes[5]!)]);
    const until = (n: number) => {
      const out: GameEvent[] = [];
      for (let i = 0; i < n; i++) {
        const r = run(s, w, [TICK]);
        s = r.s;
        for (const e of r.events) if (e.type === 'regrow' && w.cell(e.x, e.y).deco === 'erdbeerbusch') out.push(e);
      }
      return out;
    };
    const grown = erdbeerenOf(s.packs).wuchs;
    expect(until(FRUIT_REGROW - grown - 1)).toEqual([]);
    expect([isBerryPicked(s.packs, ...bushes[0]!), isBerryPicked(s.packs, ...bushes[5]!)]).toEqual([true, true]);
    const first = until(1);
    expect(first).toEqual([{ type: 'regrow', x: bushes[0]![0], y: bushes[0]![1] }]);
    expect(first.every((e) => reshapes(e))).toBe(true); // 3D baut den Busch neu, er trägt wieder Beeren
    expect([isBerryPicked(s.packs, ...bushes[0]!), isBerryPicked(s.packs, ...bushes[5]!)]).toEqual([false, true]);
    const half = Math.floor(FRUIT_REGROW / 2);
    expect(until(half)).toEqual([]);
    let n = { ...s, sleeping: true };
    for (let i = 0; i < FRUIT_REGROW; i++) n = run(n, w, [TICK]).s;
    expect(erdbeerenOf(n.packs)).toEqual(erdbeerenOf(s.packs)); // nachts warten die Walderdbeeren
    const loaded = initialState(w, progressOf(s));
    expect(loaded.tick).toBe(0);
    expect(erdbeerenOf(loaded.packs)).toEqual({ leer: [key(bushes[5]!)], wuchs: half });
    s = { ...loaded, animals: [], sleeping: false, wokeAt: -1000, player: s.player };
    expect(until(FRUIT_REGROW - half - 1)).toEqual([]);
    expect(until(1)).toEqual([{ type: 'regrow', x: bushes[5]![0], y: bushes[5]![1] }]);
    expect(erdbeerenOf(s.packs)).toEqual({ leer: [], wuchs: 0 });
  });

  it('kaputter oder alter Spielstand: ohne Eintrag ist alles voll, Kaputtes fällt weg; andere Pakete bleiben', () => {
    expect(erdbeerenOf({})).toEqual({ leer: [], wuchs: 0 });
    expect(erdbeerenOf({ pilze: 3 })).toEqual({ leer: [], wuchs: 0 });
    expect(erdbeerenOf({ pilze: { fruechte: { leer: ['1,2', 7, '1,2', 'x'], wuchs: 1e9 } } })).toEqual({
      leer: ['1,2'],
      wuchs: FRUIT_REGROW - 1,
    });
    expect(erdbeerenOf({ wasser: { fruechte: { leer: ['1,2'], wuchs: 3 } } })).toEqual({ leer: [], wuchs: 0 });
  });

  it('schlafen im Pilzbett wie in jedem Bett: hineinlaufen, Gute Nacht; am Morgen wacht die Figur neben dem Bett auf', () => {
    const { w } = forest();
    const bed = w.homes.pilze.bed;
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
    expect(w.homes.pilze.wake.map(key)).toContain(key([m.s.player.x, m.s.player.y]));
  });
});

describe('Zuhause am Pilzbett: Bild', () => {
  const at = { now: 0, reduced: false, picked: {}, packs: {} };

  it('in 2D und 3D dieselben Quader; kein Gold (ΔE ≥ 15 von jedem Gold des Spiels); Rot nur als Erdbeerrot der Walderdbeeren (dazu das Orange des hohlen Huts), nie Fliegenpilzrot', async () => {
    const { w } = forest();
    const v3 = await pack.view3d!();
    const bad: string[] = [];
    for (const deco of HOME_DECOS) {
      const [p] = thingsOf(w, deco);
      expect(p, deco).toBeDefined();
      const c = w.cell(...p!);
      for (const full of [at, { ...at, picked: { [key(p!)]: 0 } }]) {
        const flat = pack.view!.decos[deco]!(w, c, ...p!, full)!;
        expect(flat, deco).toEqual(v3.decos[deco]!(w, c, ...p!, full)!);
        for (const col of colorsOf(flat)) {
          if (red(col) >= 90 && !WARM.has(col)) bad.push(`${deco} rot ${col}`);
          if (col === FLIEGENPILZROT) bad.push(`${deco} Fliegenpilzrot`);
          if (!notGold(col)) bad.push(`${deco} Gold ${col}`);
        }
      }
    }
    expect(bad).toEqual([]);
    // Erdbeerrot ist nicht Fliegenpilzrot: deutlich heller und rosiger (ΔE ≥ 10); das Orange des Futtertrogs ist das der Hüte
    expect(PILZE_COLORS.trog.futter).toEqual(PILZE_COLORS.hut.orange.cap);
    for (const col of BERRY_RED) expect(deltaE(col, FLIEGENPILZROT), col).toBeGreaterThanOrEqual(10);
  });

  it('der Schirmpilz: Hut über dem ganzen Unterstand und dem Bett bis über das Fußende, drei gestufte Lagen, durchscheinend (`see`); der Stiel bleibt fest im Bild', () => {
    const { w } = forest();
    const home = w.homes.pilze;
    const stem = home.shelterStem;
    const h = w.cell(...stem).h;
    const all = homeBoxes(w, w.cell(...stem), ...stem, at)!;
    const hat = all.filter((b) => b[2] >= h + SCHIRM.base - 0.06);
    const foot = all.filter((b) => b[2] < h + SCHIRM.base - 0.06);
    expect(hat.every((b) => b[8] === 'see')).toBe(true);
    expect(foot.every((b) => b[8] !== 'see')).toBe(true);
    expect(colorsOf(hat)).toContain(PILZE_COLORS.schirm.hut[0]);
    expect(colorsOf(hat)).toContain(PILZE_COLORS.schirm.schuppe[0]);
    const { x0, y0, x1 } = home.shelter;
    const [bx, by] = home.bed;
    expect(Math.min(...hat.map((b) => b[0]))).toBeLessThanOrEqual(x0);
    expect(Math.max(...hat.map((b) => b[0] + b[3]))).toBeGreaterThanOrEqual(x1 + 1);
    expect(Math.min(...hat.map((b) => b[1]))).toBeLessThanOrEqual(y0);
    // das Bett liegt unter dem Hut: vorn bis über sein Fußende (`SCHIRM.front` Felder davor), aber nicht bis an die Tröge
    expect(Math.max(...hat.map((b) => b[1] + b[4]))).toBeGreaterThanOrEqual(by + 1);
    expect(Math.max(...hat.map((b) => b[1] + b[4]))).toBeCloseTo(by + 1 + SCHIRM.front + SCHIRM.over, 1); // vorn die Schuppen auf der Kante
    expect(Math.max(...hat.map((b) => b[1] + b[4]))).toBeLessThan(Math.min(home.food[1], home.water[1]));
    expect(Math.min(...hat.map((b) => b[0]))).toBeLessThanOrEqual(bx);
    expect(Math.max(...hat.map((b) => b[0] + b[3]))).toBeGreaterThanOrEqual(bx + 1);
    // drei gestufte Lagen (je drei Quader: Mitte und zwei Seiten mit abgeschnittenen Ecken, die einander nicht
    // überlappen), jede kleiner als die darunter und genau auf ihr; der Buckel oben braun
    const tones = new Set<string>([PILZE_COLORS.schirm.hut[0], PILZE_COLORS.schirm.buckel[0]]);
    const parts = hat.filter((b) => tones.has(b[6]) && b[5] >= 0.2);
    const zs = [...new Set(parts.map((b) => b[2]))].sort((a, b) => a - b);
    expect(zs.length).toBe(SCHIRM.layers.length);
    const layers = zs.map((z) => parts.filter((b) => b[2] === z));
    const extent = (l: readonly Box[]): [number, number, number, number] => [
      Math.min(...l.map((b) => b[0])),
      Math.min(...l.map((b) => b[1])),
      Math.max(...l.map((b) => b[0] + b[3])),
      Math.max(...l.map((b) => b[1] + b[4])),
    ];
    const overlap = (a: Box, b: Box) =>
      a[0] < b[0] + b[3] - 1e-9 && a[0] + a[3] > b[0] + 1e-9 && a[1] < b[1] + b[4] - 1e-9 && a[1] + a[4] > b[1] + 1e-9;
    const within = (a: Box, b: Box) =>
      a[0] >= b[0] - 1e-9 &&
      a[0] + a[3] <= b[0] + b[3] + 1e-9 &&
      a[1] >= b[1] - 1e-9 &&
      a[1] + a[4] <= b[1] + b[4] + 1e-9;
    layers.forEach((l, i) => {
      expect(l.length).toBe(3);
      expect(l.some((a) => l.some((b) => a !== b && overlap(a, b)))).toBe(false);
      if (!i) return;
      const [ax0, ay0, ax1, ay1] = extent(layers[i - 1]!);
      const [bx0, by0, bx1, by1] = extent(l);
      expect(bx0 > ax0 && by0 > ay0 && bx1 < ax1 && by1 < ay1).toBe(true);
      expect(l[0]![2]).toBeCloseTo(layers[i - 1]![0]![2] + layers[i - 1]![0]![5], 9);
      for (const b of l) expect(layers[i - 1]!.some((a) => overlap(a, b))).toBe(true);
    });
    expect(layers[2]!.every((b) => b[6] === PILZE_COLORS.schirm.buckel[0])).toBe(true);
    // jede Schuppe liegt auf ihrer Lage im Streifen, den die nächste nicht deckt (sonst steckte sie im Hut)
    const scales = hat.filter((b) => b[6] === PILZE_COLORS.schirm.schuppe[0] && b[5] < 0.05);
    expect(scales.length).toBe(SCALES.length);
    for (const s of scales) {
      const k = layers.findIndex((l) => Math.abs(l[0]![2] + l[0]![5] - s[2]) < 1e-9);
      expect(k, where(s)).toBeGreaterThanOrEqual(0);
      expect(
        layers[k]!.some((b) => within(s, b)),
        where(s),
      ).toBe(true);
      expect(
        layers[k + 1]!.some((b) => overlap(s, b)),
        where(s),
      ).toBe(false);
    }
    // der Stiel: schlank, so hoch wie die Unterkante des Huts, im eigenen Feld
    for (const b of foot) {
      expect(b[0] >= stem[0] && b[0] + b[3] <= stem[0] + 1 + 1e-9, where(b)).toBe(true);
      expect(b[1] >= stem[1] && b[1] + b[4] <= stem[1] + 1 + 1e-9, where(b)).toBe(true);
    }
    expect(Math.max(...foot.map((b) => b[2] + b[5]))).toBeLessThanOrEqual(h + SCHIRM.base);
  });

  it('Erdbeerbusch voll oder gepflückt: rote Walderdbeeren nur, solange sie hängen; die Tröge zeigen, ob sie voll sind', () => {
    const c = { h: 1 } as Cell;
    const ripe = (b: readonly Box[]) => b.filter((x) => BERRY_RED.has(x[6]));
    expect(ripe(erdbeerBoxes(c, 0, 0, true)).length).toBe(6);
    expect(ripe(erdbeerBoxes(c, 0, 0, false))).toEqual([]);
    expect(colorsOf(erdbeerBoxes(c, 0, 0, false))).toContain(ERDBEER_FRUIT.unreif[0]);
    // niedrig: die Figur sieht darüber hinweg
    expect(Math.max(...erdbeerBoxes(c, 0, 0, true).map((x) => x[2] + x[5]))).toBeLessThan(c.h + 0.5);
    for (const b of erdbeerBoxes(c, 0, 0, true))
      expect(b[0] >= 0 && b[0] + b[3] <= 1 && b[1] >= 0 && b[1] + b[4] <= 1).toBe(true);
    expect(colorsOf(huttrogBoxes(c, 0, 0, true))).toContain(ERDBEER_FRUIT.beere[0]);
    expect(colorsOf(huttrogBoxes(c, 0, 0, false))).not.toContain(ERDBEER_FRUIT.beere[0]);
    expect(colorsOf(huttrogBoxes(c, 0, 0, false))).toContain(PILZE_COLORS.trog.futter[0]);
    expect(colorsOf(hutschaleBoxes(c, 0, 0, false))).not.toContain(PILZE_COLORS.trog.wasser[0]);
    expect(colorsOf(hutschaleBoxes(c, 0, 0, true))).toContain(PILZE_COLORS.trog.wasser[0]);
  });

  it('das Pilzbett mit moosgrüner Decke, in 2D und 3D', async () => {
    const { w } = forest();
    const v3 = await pack.view3d!();
    const bed = w.cell(...w.homes.pilze.bed);
    expect(pack.view!.bedFrame!(bed)).toEqual(PILZ_BED);
    expect(v3.bedFrame!(bed)).toEqual(PILZ_BED);
    expect(pack.view!.bedFrame!({ ...bed, biome: 'wasser' })).toBeNull();
    for (const col of PILZ_BED.filter((x) => x.startsWith('#'))) {
      expect(notGold(col), col).toBe(true);
      expect(red(col), col).toBeLessThan(90);
    }
  });

  it('Korb der Figur: Walderdbeeren; Wasser im Eimer wie auf der Lichtung; Funken in Erdbeerrot, Weiß und Waldgrün', () => {
    const base = { basket: true, shrooms: false, bucket: false, fish: false };
    expect(carried({ ...base, fruit: 'walderdbeeren' }, 'pilze')).toEqual(ERDBEER_BASKET_PARTS);
    expect(carryKey({ ...base, fruit: 'walderdbeeren' }, 'pilze')).toBe('-walderdbeeren');
    expect(carried(base, 'pilze')).toEqual(BASKET_PARTS); // Beeren von anderswo bleiben Beeren
    expect(carried({ basket: false, shrooms: false, bucket: true, fish: false }, 'pilze')).toEqual(BUCKET_PARTS);
    const here = { realm: () => 'pilze' as const };
    expect(choreSparks('pick', here, { x: 0, y: 0 })).toBe(ERDBEER_SPARKS);
    expect(choreSparks('berries', here, { x: 0, y: 0 })).toBe(ERDBEER_SPARKS);
    expect(choreSparks('pour', here, { x: 0, y: 0 })).toBe(SPARKS.pour);
    for (const col of [...ERDBEER_SPARKS, ...ERDBEER_BASKET_PARTS.map((p) => p[6])]) {
      expect(notGold(col), col).toBe(true);
      if (red(col) >= 90) expect(BERRY_RED.has(col), col).toBe(true);
    }
  });
});
