// Äpfel oben auf der Krone des Riesenbaums (#161 Aufgabe B4): die Nester (zehn, auf der begehbaren Krone, frei um das
// Loch des Seilzugs, über Feldern ohne Ding, verteilt, rot und grün, das erste gleich neben dem Feld zum Aussteigen; in
// allen vier Lagen des Tors), sammeln (vom ersten Besuch an: hinauf, auf ein Nest gehen, die Äpfel kommen in den Korb,
// die Figur bleibt nicht stehen, ein Pflück-Ton statt des Schritts; leer gibt es nichts), nachwachsen (#168 C3: nach
// `APPLE_REGROW` wachen Takten wieder voll, stumm, eins nach dem anderen, nachts nicht, übersteht das Neuladen), füttern (unten in den Futtertrog wie Beeren, die Tiere der Wiese freuen sich), der Korb
// trägt eine Sorte (Beeren oder Pilze machen Platz, das Netz daneben nicht), die Beerenhecken zählen Äpfel nicht, das
// Bild in 2D und 3D (Körper oben auf der Krone, voll und leer, Farben, Reihenfolge in 2D, kein Durchblick), der Korb der
// Figur und die Funken, und dass kein Nest stumm bleibt.
// Ganze Welten: Seeds 1–20 (alle vier Lagen des Tors).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { APPLE_BASKET_PARTS, APPLE_COLORS, APPLE_SPARKS } from '../../../../data/games/mitwachsen-apfel';
import { BASKET_PARTS, PUMPKIN_SPARKS, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { NEST_COLORS, NEST_H, nestParts } from '../../../../data/games/worlds/wald/mitwachsen-apfel-model';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { carried, carryKey } from '../../mitwachsen-carry';
import { APPLE_REGROW, aepfelOf } from '../../mitwachsen-apfel-zeit';
import { reshapes } from '../../mitwachsen-chores';
import { ridesByRow, seenOf } from '../../mitwachsen-crowns';
import { SPARKS, choreSparks, isApple } from '../../mitwachsen-glyphs';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { FAHRT_PACK, WALD_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { CLEAR, GAP, NESTS, appleNests, hasApples, isNest, pickApples } from './mitwachsen-wald-aepfel';
import { appleBodies, nestId } from './mitwachsen-wald-aepfel-look';
import { TUFT, crownDeck } from './mitwachsen-wald-baum-look';
import { fundStep } from './mitwachsen-wald-orte';
import { SEILZUG, crownWalk, seilzug, shaftOf, topExits } from './mitwachsen-seilzug';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const SEEDS = seedsFor(seedRange(1, 20), [1, 2, 9, 42]); // in der kurzen Stichprobe je eine Lage des Tors
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);
const red = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16);

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag in der Wald-Welt, die Figur am Bett, beim ersten Besuch (kein Eintrag im Spielstand) */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.wald.bed;
  return { ...s0, sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y: y + 1, dir: 's' } };
}

/** Hinauf: vor den Korb (Tiere in der Nähe gehen aus dem Weg), einsteigen, fahren, bis sie oben ausgestiegen ist */
function up(w: World, s = awake(w)): Run {
  const at = shaftOf(w)!.at;
  const animals = s.animals.filter((a) => a.aloft || a.buddy || cheb([a.x, a.y], at) > 2);
  let cur = run({ ...s, animals, player: { x: at[0], y: at[1] + 1, dir: 'n' } }, w, [TICK]);
  cur = run(cur.s, w, [{ type: 'move', dir: 'n', fresh: true }]);
  const events = [...cur.events];
  for (let i = 0; i < 400 && cur.s.ride; i++) {
    cur = run(cur.s, w, [TICK]);
    events.push(...cur.events);
  }
  return { s: cur.s, events };
}

/** Richtung von `a` zum Nachbarfeld `b` */
const toward = (a: Point, b: Point): Dir => (b[0] > a[0] ? 'e' : b[0] < a[0] ? 'w' : b[1] > a[1] ? 's' : 'n');

/** Oben über die Felder der Krone von `s.player` nach `goal` (Breitensuche), Schritt für Schritt; `moves` je Schritt */
function walkTo(s: State, w: World, goal: Point): Run & { moves: Run[] } {
  const deck = crownWalk(w)!;
  const from: Point = [s.player.x, s.player.y];
  const prev = new Map<string, Point | null>([[key(from), null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length && !prev.has(key(goal)); i++)
    for (const [dx, dy] of Object.values(DIRS)) {
      const n: Point = [queue[i]![0] + dx, queue[i]![1] + dy];
      if (prev.has(key(n)) || !deck.cells.has(key(n))) continue;
      prev.set(key(n), queue[i]!);
      queue.push(n);
    }
  const path: Point[] = [];
  for (let p: Point | null | undefined = goal; p; p = prev.get(key(p))) path.unshift(p);
  let cur: Run = { s, events: [] };
  const moves: Run[] = [];
  for (let i = 1; i < path.length; i++) {
    const r = run(cur.s, w, [{ type: 'move', dir: toward(path[i - 1]!, path[i]!), fresh: true }, TICK]);
    moves.push(r);
    cur = { s: r.s, events: [...cur.events, ...r.events] };
  }
  return { ...cur, moves };
}

const picks = (events: readonly GameEvent[]) => events.filter((e) => e.type === 'pick');

describe('Äpfel: die Nester auf der Krone', () => {
  it('zehn Nester auf der begehbaren Krone, frei um das Loch, über Feldern ohne Ding, je drei Felder auseinander, rot und grün im Wechsel; das erste gleich neben dem Feld zum Aussteigen; in allen vier Lagen des Tors', () => {
    const lagen = new Set<string>();
    for (const seed of SEEDS) {
      const w = waldWorld(seed);
      lagen.add(String(w.gates.get('wald')?.out));
      const nests = appleNests(w);
      const deck = crownWalk(w)!;
      const s = shaftOf(w)!;
      expect(nests, `Seed ${seed}`).toHaveLength(NESTS);
      for (const n of nests) {
        expect(deck.cells.has(key(n.at)), `Seed ${seed} ${key(n.at)}`).toBe(true);
        expect(cheb(n.at, s.at)).toBeGreaterThanOrEqual(CLEAR); // nicht am Loch, nicht am Galgen, nicht vor dem Korb
        expect(w.cell(...n.at).deco, `Seed ${seed}: kein Busch oder Trog darunter`).toBeFalsy();
        for (const m of nests) if (m !== n) expect(cheb(n.at, m.at)).toBeGreaterThanOrEqual(GAP);
      }
      expect(nests.filter((n) => n.red)).toHaveLength(NESTS / 2);
      const exit = topExits(w)[0]!;
      // wer oben aussteigt, steht gleich vor Äpfeln: einen Schritt geradeaus
      expect(Math.abs(nests[0]!.at[0] - exit[0]) + Math.abs(nests[0]!.at[1] - exit[1]), `Seed ${seed}`).toBe(1);
      // über die Krone verteilt: auch weit vom Loch
      expect(Math.max(...nests.map((n) => cheb(n.at, s.at)))).toBeGreaterThanOrEqual(8);
      expect(appleNests(w)).toBe(nests); // je Welt einmal
      expect(appleNests(waldWorld(seed))).toEqual(nests); // dieselbe Welt, dieselben Nester
      expect(isNest(w, ...nests[3]!.at)).toBe(true);
      expect(isNest(w, ...s.at)).toBe(false);
    }
    if (SEEDS.length > 10) expect(lagen.size).toBe(4);
  });

  it('ohne Wald-Welt keine Nester, keine Körper', () => {
    const w = worldOf(1, []);
    expect(appleNests(w)).toEqual([]);
    expect(appleBodies(initialState(w), w)).toEqual([]);
  });
});

describe('Äpfel: sammeln, nachwachsen, füttern', () => {
  it('vom ersten Besuch an: hinauf, auf das erste Nest gehen, die Äpfel kommen in den Korb; sie geht weiter (bleibt nicht stehen), ein Pflück-Ton statt des Schritts; das leere Nest gibt nichts, dort klingt der Schritt', () => {
    for (const seed of [1, 2, 9, 42]) {
      const w = waldWorld(seed);
      const top = up(w).s;
      expect(top.deck?.ride, `Seed ${seed}`).toBe(SEILZUG);
      expect(top.basket).toBe(false);
      const nest = appleNests(w)[0]!;
      expect(hasApples(top, w, ...nest.at)).toBe(true);
      const got = run(top, w, [{ type: 'move', dir: toward([top.player.x, top.player.y], nest.at), fresh: true }]);
      expect([got.s.player.x, got.s.player.y], `Seed ${seed}`).toEqual(nest.at); // darübergegangen
      expect(got.s).toMatchObject({ basket: true, shrooms: false, apples: true });
      expect(got.s.deck?.ride).toBe(SEILZUG); // weiter oben
      expect(picks(got.events)).toEqual([{ type: 'pick', x: nest.at[0], y: nest.at[1], apple: true }]);
      expect(got.events.filter((e) => e.type === 'step')).toEqual([]); // ein Ton: der Pflück-Ton
      expect(got.events.some((e) => e.type === 'waldbeeren')).toBe(false); // die Beerenhecken zählen Äpfel nicht
      expect(hasApples(got.s, w, ...nest.at)).toBe(false);
      // herunter vom Nest und wieder hinauf: leer, nur der Schritt
      const back: Point = [top.player.x, top.player.y];
      const off = run(got.s, w, [{ type: 'move', dir: toward(nest.at, back), fresh: true }, TICK]);
      const again = run(off.s, w, [{ type: 'move', dir: toward(back, nest.at), fresh: true }]);
      expect(picks(again.events)).toEqual([]);
      expect(again.events.filter((e) => e.type === 'step')).toHaveLength(1);
      expect([again.s.player.x, again.s.player.y]).toEqual(nest.at);
    }
  });

  it('alle zehn Nester lassen sich oben erreichen und sammeln; jedes antwortet (kein stummer Platz)', () => {
    for (const seed of [1, 2, 9, 42]) {
      const w = waldWorld(seed);
      let s = up(w).s;
      const got = new Set<string>();
      for (const n of appleNests(w)) {
        const r = walkTo(s, w, n.at);
        expect([r.s.player.x, r.s.player.y], `Seed ${seed} ${key(n.at)}`).toEqual(n.at);
        for (const e of picks(r.events)) got.add(`${(e as { x: number }).x},${(e as { y: number }).y}`);
        // jeder Schritt oben klingt: ein Schritt oder ein Pflücken, nie beides
        for (const m of r.moves) {
          const sounds = m.events.filter((e) => e.type === 'step' || e.type === 'pick' || e.type === 'bump');
          expect(sounds, `Seed ${seed}`).toHaveLength(1);
        }
        s = r.s;
      }
      expect(got.size, `Seed ${seed}`).toBe(NESTS);
      expect(s.deck?.ride).toBe(SEILZUG);
    }
  });

  it('nach `APPLE_REGROW` Takten (4 min am Tag) liegen wieder Äpfel im Nest, stumm (`regrow` mit `apple`); vorher nicht; dann lässt es sich wieder sammeln', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const nest = appleNests(w)[0]!;
    const got = run(top, w, [{ type: 'move', dir: toward([top.player.x, top.player.y], nest.at), fresh: true }]);
    const back: Point = [top.player.x, top.player.y];
    let s = run(got.s, w, [{ type: 'move', dir: toward(nest.at, back), fresh: true }]).s;
    const regrown: GameEvent[] = [];
    let ticks = 0;
    while (!hasApples(s, w, ...nest.at) && ticks < APPLE_REGROW + 5) {
      const r = run(s, w, [TICK]);
      s = r.s;
      regrown.push(...r.events.filter((e) => e.type === 'regrow'));
      ticks++;
    }
    expect(APPLE_REGROW).toBe(2400); // 4 Minuten zu je 600 Takten (100 ms)
    expect(ticks).toBeGreaterThanOrEqual(APPLE_REGROW - 2);
    expect(ticks).toBeLessThanOrEqual(APPLE_REGROW + 1);
    expect(regrown).toEqual([{ type: 'regrow', x: nest.at[0], y: nest.at[1], apple: true }]);
    const again = run(s, w, [{ type: 'move', dir: toward(back, nest.at), fresh: true }]);
    expect(picks(again.events)).toHaveLength(1);
  });

  it('Pflücken und Nachwachsen der Äpfel bauen in 3D kein Stück neu (die Nester sind Körper, das Stück unter dem Baum ist schwer); Busch, Trog und Futter mit Äpfeln schon', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const nest = appleNests(w)[0]!;
    const got = run(top, w, [{ type: 'move', dir: toward([top.player.x, top.player.y], nest.at), fresh: true }]);
    const back: Point = [top.player.x, top.player.y];
    let s = run(got.s, w, [{ type: 'move', dir: toward(nest.at, back), fresh: true }]).s;
    const events: GameEvent[] = [...got.events];
    for (let i = 0; i < APPLE_REGROW + 5 && !hasApples(s, w, ...nest.at); i++) {
      const r = run(s, w, [TICK]);
      s = r.s;
      events.push(...r.events);
    }
    const own = events.filter(
      (e) => (e.type === 'pick' || e.type === 'regrow') && e.x === nest.at[0] && e.y === nest.at[1],
    );
    expect(own.map((e) => e.type)).toEqual(['pick', 'regrow']);
    expect(own.filter((e) => reshapes(e))).toEqual([]);
    // am Busch und am Trog bleibt es beim Neubau
    expect(reshapes({ type: 'pick' })).toBe(true);
    expect(reshapes({ type: 'regrow' })).toBe(true);
    expect(reshapes({ type: 'feed', apple: true })).toBe(true);
  });

  it('eins nach dem anderen (#168 C3): zwei Nester gesammelt, das zuerst gepflückte wächst zuerst, das zweite erst danach volle `APPLE_REGROW` Takte; nachts wächst nichts; der Stand übersteht das Neuladen', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const [a, b] = appleNests(w);
    let s = walkTo(top, w, a!.at).s;
    s = walkTo(s, w, b!.at).s;
    expect(aepfelOf(s.packs).leer).toEqual([key(a!.at), key(b!.at)]);
    const until = (n: number) => {
      const out: GameEvent[] = [];
      for (let i = 0; i < n; i++) {
        const r = run(s, w, [TICK]);
        s = r.s;
        out.push(...r.events.filter((e) => e.type === 'regrow'));
      }
      return out;
    };
    // bis kurz vor Ablauf: beide leer, dann wächst nur das erste
    const grown = aepfelOf(s.packs).wuchs;
    expect(until(APPLE_REGROW - grown - 1)).toEqual([]);
    expect([hasApples(s, w, ...a!.at), hasApples(s, w, ...b!.at)]).toEqual([false, false]);
    expect(until(1)).toEqual([{ type: 'regrow', x: a!.at[0], y: a!.at[1], apple: true }]);
    expect([hasApples(s, w, ...a!.at), hasApples(s, w, ...b!.at)]).toEqual([true, false]);
    // nachts wartet das zweite: viele Takte im Schlaf, kein Wachsen
    const half = Math.floor(APPLE_REGROW / 2);
    expect(until(half)).toEqual([]);
    const night = { ...s, sleeping: true };
    let n = night;
    for (let i = 0; i < APPLE_REGROW; i++) n = run(n, w, [TICK]).s;
    expect(aepfelOf(n.packs)).toEqual(aepfelOf(s.packs));
    // Neuladen: Spielstand speichern, neu laden (der Takt beginnt bei 0), weiter am Tag
    const loaded = initialState(w, progressOf(s));
    expect(loaded.tick).toBe(0);
    expect(aepfelOf(loaded.packs)).toEqual({ leer: [key(b!.at)], wuchs: half });
    s = { ...loaded, sleeping: false, wokeAt: -1000, player: s.player, deck: s.deck };
    expect(hasApples(s, w, ...b!.at)).toBe(false);
    expect(until(APPLE_REGROW - half - 1)).toEqual([]);
    expect(until(1)).toEqual([{ type: 'regrow', x: b!.at[0], y: b!.at[1], apple: true }]);
    expect(aepfelOf(s.packs)).toEqual({ leer: [], wuchs: 0 });
  });

  it('unten in den Futtertrog wie Beeren: Äpfel samt Korb hinein, die Tiere der Wiese am Waldbett freuen sich (`feed` mit `apple`); mit dem Korb voller Äpfel hinunter', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const nest = appleNests(w)[0]!;
    let s = run(top, w, [{ type: 'move', dir: toward([top.player.x, top.player.y], nest.at), fresh: true }]).s;
    // zurück in den Korb und hinunter: Der Korb voller Äpfel bleibt auf dem Rücken
    const hole = shaftOf(w)!.at;
    for (let i = 0; i < 6 && !s.ride; i++) {
      const p: Point = [s.player.x, s.player.y];
      const next = cheb(p, hole) === 1 ? hole : topExits(w)[0]!;
      s = run(s, w, [{ type: 'move', dir: toward(p, next), fresh: true }, TICK]).s;
    }
    expect(s.ride?.id).toBe(SEILZUG);
    for (let i = 0; i < 400 && s.ride; i++) s = run(s, w, [TICK]).s;
    expect(s.deck).toBeUndefined();
    expect(s).toMatchObject({ basket: true, apples: true });
    // an den Futtertrog am Waldbett (hingestellt: der Weg dorthin ist ein Weg wie jeder)
    const food = w.homes.wald.food;
    const from = Object.values(DIRS)
      .map(([dx, dy]): Point => [food[0] + dx, food[1] + dy])
      .find((p) => standHeight(w, s.openGates, ...p) !== null && !w.cell(...p).deco && !w.cell(...p).solid)!;
    expect(w.cell(...food).deco).toBe('trough');
    // ein Tier wohnt auf der Wiese am Waldbett
    const deer = s.animals.find((a) => !a.buddy && !a.aloft && a.mode !== 'home')!;
    s = {
      ...s,
      animals: s.animals.map((a) => (a.id === deer.id ? { ...a, mode: 'home' as const, realm: 'wald' as const } : a)),
      player: { x: from[0], y: from[1], dir: 'n' },
    };
    const fed = run(s, w, [{ type: 'move', dir: toward(from, food), fresh: true }]);
    const feed = fed.events.find((e) => e.type === 'feed');
    expect(feed).toMatchObject({ type: 'feed', food: 'berries', apple: true, x: food[0], y: food[1] });
    expect((feed as { ids: string[] }).ids).toContain(deer.id);
    expect(fed.s.basket).toBe(false);
    expect(fed.s.apples).toBeUndefined();
  });

  it('der Korb trägt eine Sorte: Beeren oder Pilze machen den Äpfeln Platz, Äpfel den Beeren; das Netz mit Fischen trägt sie daneben', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const nest = appleNests(w)[0]!;
    const withBerries = { ...top, basket: true, fish: true };
    const got = run(withBerries, w, [
      { type: 'move', dir: toward([top.player.x, top.player.y], nest.at), fresh: true },
    ]);
    expect(got.s).toMatchObject({ basket: true, apples: true, fish: true });
    const shrooms = { ...top, basket: false, shrooms: true };
    expect(
      run(shrooms, w, [{ type: 'move', dir: toward([top.player.x, top.player.y], nest.at), fresh: true }]).s,
    ).toMatchObject({ basket: true, shrooms: false, apples: true });
    // direkt am Haken: neben einem Nest nichts
    const events: GameEvent[] = [];
    expect(pickApples(top, w, ...shaftOf(w)!.at, events)).toBe(false);
    expect(events).toEqual([]);
    expect(seilzug).toHaveProperty('tread', pickApples);
  });

  it('die Beerenhecken zählen nur Beeren: ein Pflücken mit `apple` meldet nichts', () => {
    const w = waldWorld(1);
    const nest = appleNests(w)[0]!;
    const events: GameEvent[] = [{ type: 'pick', x: nest.at[0], y: nest.at[1], apple: true }];
    fundStep({} as never, w, 'move', events, () => true);
    expect(events).toHaveLength(1);
  });
});

describe('Äpfel: der Korb der Figur und die Funken', () => {
  const none = { basket: false, shrooms: false, bucket: false, fish: false };

  it('derselbe Korb wie bei den Beeren, obenauf rote und grüne Äpfel, in jeder Gegend; eigener Schlüssel für 3D', () => {
    expect(carried({ ...none, basket: true, apples: true }, 'wald')).toEqual(APPLE_BASKET_PARTS);
    expect(carried({ ...none, basket: true, apples: true }, 'lava')).toEqual(APPLE_BASKET_PARTS);
    expect(carried({ ...none, basket: true }, 'wald')).toEqual(BASKET_PARTS);
    expect(APPLE_BASKET_PARTS.slice(0, 5)).toEqual(BASKET_PARTS.slice(0, 5));
    const colors = APPLE_BASKET_PARTS.map((p) => p[6]);
    expect(colors).toContain(APPLE_COLORS.red[0]);
    expect(colors).toContain(APPLE_COLORS.green[0]);
    expect(carryKey({ ...none, basket: true, apples: true }, 'wald')).toBe('-apples');
    expect(carryKey({ ...none, basket: true }, 'wald')).toBe('-basket');
    expect(carryKey({ ...none, apples: true }, 'wald')).toBe(''); // ohne Korb nichts
  });

  it('Funken beim Pflücken und Füttern: rot und grün statt der Beeren (auch in der Lava-Welt keine Kürbisse)', () => {
    const lava = { realm: () => 'lava' as const };
    const wald = { realm: () => 'wald' as const };
    for (const kind of ['pick', 'berries'] as const) {
      expect(choreSparks(kind, wald, { x: 0, y: 0 }, true)).toEqual(APPLE_SPARKS);
      expect(choreSparks(kind, lava, { x: 0, y: 0 }, true)).toEqual(APPLE_SPARKS);
      expect(choreSparks(kind, lava, { x: 0, y: 0 })).toEqual(PUMPKIN_SPARKS);
      expect(choreSparks(kind, wald, { x: 0, y: 0 })).toEqual(SPARKS[kind]);
    }
    expect(choreSparks('pour', wald, { x: 0, y: 0 }, true)).toEqual(SPARKS.pour);
    expect(isApple({ type: 'pick', apple: true })).toBe(true);
    expect(isApple({ type: 'pick' })).toBe(false);
    expect(APPLE_SPARKS.some((c) => red(c) >= 60)).toBe(true);
    expect(APPLE_SPARKS.some((c) => c === APPLE_COLORS.green[1])).toBe(true);
  });
});

describe('Äpfel: Bild in 2D und 3D', () => {
  it('je Nest ein Körper oben auf der Krone (`deck`, ohne Fleck), voll mit roten und grünen Äpfeln, nach dem Sammeln leer bis zum Nachwachsen; nur in der Wald-Welt; 2D und 3D dieselben Körper', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const deck = crownDeck(w)!;
    const bodies = appleBodies(top, w);
    expect(bodies).toHaveLength(NESTS);
    for (const b of bodies) {
      expect(b).toMatchObject({ z: deck.z, deck: true, foot: 0, dir: 's' });
      expect(b.id).toBe(nestId(b.x, b.y));
      expect(b.parts.some((p) => p[6] === APPLE_COLORS.red[0])).toBe(true); // in jedem Nest beide Farben
      expect(b.parts.some((p) => p[6] === APPLE_COLORS.green[0])).toBe(true);
    }
    // die Körper kommen aus `bodies`, 2D und 3D zeichnen sie gleich
    expect(view.bodies!(top, w, AT).filter((b) => b.id.startsWith('wald:apfel:'))).toEqual(bodies);
    const nest = appleNests(w)[0]!;
    const got = run(top, w, [{ type: 'move', dir: toward([top.player.x, top.player.y], nest.at), fresh: true }]).s;
    const after = appleBodies(got, w).find((b) => b.id === nestId(...nest.at))!;
    expect(after.parts.some((p) => p[6] === APPLE_COLORS.red[0] || p[6] === APPLE_COLORS.green[0])).toBe(false);
    expect(after.key).not.toBe(bodies.find((b) => b.id === after.id)!.key);
    // in einer anderen Gegend keine
    const away = { ...top, player: { x: w.homes.lichtung.bed[0], y: w.homes.lichtung.bed[1], dir: 's' as const } };
    expect(appleBodies(away, w)).toEqual([]);
  });

  it('Nest: Laub dunkler als die Krone, nie rot, kein Gold, nichts leuchtet, höher als die Büschel der Krone, im eigenen Feld; Äpfel obenauf, nichts steckt ineinander', () => {
    expect(NEST_H).toBeGreaterThan(TUFT);
    for (const full of [true, false])
      for (const isRed of [true, false]) {
        const parts = nestParts(full, isRed);
        for (const p of parts) {
          expect(p[0]).toBeGreaterThanOrEqual(-0.5);
          expect(p[0] + p[3]).toBeLessThanOrEqual(0.5);
          expect(p[1]).toBeGreaterThanOrEqual(-0.5);
          expect(p[1] + p[4]).toBeLessThanOrEqual(0.5);
          expect(p[9]?.halo).toBeUndefined();
          for (const c of [p[6], p[7] ?? p[6]]) expect([GOLD.side, GOLD.top]).not.toContain(c);
        }
        for (const c of [...NEST_COLORS.leaf, ...NEST_COLORS.twig]) expect(red(c)).toBeLessThan(60);
        const apples = parts.filter((p) => p[6] === APPLE_COLORS.red[0] || p[6] === APPLE_COLORS.green[0]);
        expect(apples).toHaveLength(full ? 3 : 0);
        for (const a of apples) {
          expect(a[2]).toBeCloseTo(NEST_H, 6);
          expect(a[0] + a[3] / 2).toBeGreaterThan(0); // vor der Mitte des Nests: 2D malt sie danach
        }
        for (let i = 0; i < apples.length; i++)
          for (let j = i + 1; j < apples.length; j++) {
            const [a, b] = [apples[i]!, apples[j]!];
            const overlap = a[0] < b[0] + b[3] && b[0] < a[0] + a[3] && a[1] < b[1] + b[4] && b[1] < a[1] + a[4];
            expect(overlap).toBe(false);
          }
        if (full) {
          const reds = apples.filter((p) => p[6] === APPLE_COLORS.red[0]).length;
          expect(reds).toBe(isRed ? 2 : 1);
        }
      }
    expect(red(APPLE_COLORS.red[0])).toBeGreaterThanOrEqual(60); // seit #161 dürfen Äpfel rot sein
    expect(red(APPLE_COLORS.green[0])).toBeLessThan(0);
  });

  it('2D: in der Reihe der Krone wie die Figur oben, was vor ihr liegt erst nach ihr; Laub scheint für die Nester nicht durch (in 3D zählen sie nicht für den Durchblick)', () => {
    const wides = [{ row: 20, boxes: [[0, 0, 4, 10, 30, 1.6, '', ''] as const] }] as never;
    const nests = [
      { id: 'a', x: 3, y: 12, z: 5.6, deck: true as const },
      { id: 'b', x: 3, y: 18, z: 5.6, deck: true as const },
      { id: 'c', x: 3, y: 24, z: 5.6, deck: true as const },
      { id: 'boden', x: 3, y: 12, z: 2 },
      { id: 'luft', x: 3, y: 12, z: 9, aloft: true as const },
    ];
    const { rows, late } = ridesByRow(nests, 40, wides, { y: 15, z: 5.6 });
    expect(rows.get(20)!.map((r) => r.id)).toEqual(['a', 'b']); // nach der Krone, in ihrer Reihe
    expect(rows.get(24)!.map((r) => r.id)).toEqual(['c']); // weiter vorn als die Krone: in der eigenen Reihe
    expect(rows.get(12)!.map((r) => r.id)).toEqual(['boden']);
    expect(rows.get(40)!.map((r) => r.id)).toEqual(['luft']);
    expect([...late].map((r) => r.id)).toEqual(['b']); // vor der Figur in derselben Reihe: nach ihr
    expect(ridesByRow(nests, 40, wides).late.size).toBe(0); // ohne Figur oben nichts danach
    const sc = { bodies: new Map(), rides: nests, explored: () => true };
    expect(seenOf({}, sc, new Map()).map((s) => s.id)).toEqual(['boden']);
  });
});
