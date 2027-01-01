// Der Traktor, das Pendel der Wald-Welt (#147 Aufgabe 7, Entwurf B): Eintrag in `RIDES`, Halte (am Waldbett im Kreis der
// Portale, auf der Lichtung am Portalstein des Waldes mit Strohballen, Platz neben allen Plattformen und allen anderen
// Fahrzeugen), Strecke (auf dem Boden, Schritt für Schritt befahrbar, durch das Tor im Spechtbaum neben der Baumscheibe
// vorbei, geschwungen, Tempo wie Schlitten und Zug, keine feste Dauer), vom ersten Besuch an da, Fahren über `step` hin
// und zurück (die erste Fahrt gemerkt), Bild für Bild geschmeidig wie Zug und Schlitten (abgetastet je Bild, Anhänger
// und Traktor, auch beim Einsteigen und beim Wenden am Halt), Bild (Strohflecken, Strohballen, goldene Bordwand bis zur
// ersten Fahrt, Glitzi vorn auf der Bordwand, der alte Specht auf dem Dach, Beeren im Futtertrog, kein Rot außer der
// Kappe des Spechts) und Töne (Brummen nur beim Anfahren, zwei Töne beim Ankommen, unterwegs still, Pentatonik).
// Ganze Welten mit allen Paketen: Stichprobe und Regressions-Seeds, im tiefen Lauf Seeds 1–20.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WALD_ANIMAL_COLORS } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import { HITCH, TRAKTOR_COLORS, TRAKTOR_PERCH } from '../../../../data/games/worlds/wald/mitwachsen-traktor-model';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { platformCells } from '../../mitwachsen-portal';
import { preloadOf } from '../../mitwachsen-preload';
import { SIGHT, haltSight, parked, stopsOf } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { vehiclesOf, type RideRoute } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import {
  FAHRT_PACK,
  LAVA_PACK,
  PACKS,
  SAMPLE_SEEDS,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import {
  EASE,
  HALT_RING,
  NEAR_TROUGH,
  STOP_REACH,
  TRAKTOR,
  TRAKTOR_SPEC,
  traktor,
  traktorBend,
  traktorRoute,
  traktorStop,
} from './mitwachsen-traktor';
import { drivable } from './mitwachsen-traktor-weg';
import {
  ANKUNFT,
  BRUMM,
  TIP,
  TRACTOR_ID,
  TRAKTOR_ID,
  TRAKTOR_NIGHT,
  TURN_TICKS,
  throwOf,
  traktorBodies,
  traktorFx,
  traktorGoodNight,
} from './mitwachsen-traktor-look';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => {
  tryLive('lava');
  tryLive('wald');
});
afterAll(() => {
  tryLive('wald', false);
  tryLive('lava', false);
});

const RULES = [pack, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald'];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
/** Rot überwiegt Grün nie deutlich (kein Rot in der Wald-Welt außer der Kappe des Spechts) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 60;
/** Die Welt eines Seeds mit allen Paketen samt Wolkenwelt, Lava-Welt und Wald-Welt (bis Aufgabe 12 nur mit Schalter) */
const worldFor = (seed: number) => worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK, WALD_PACK]);
/**
 * Stichprobe und Regressions-Seeds, im tiefen Lauf Seeds 1–20 (wie der Glutballon); dazu in jedem Lauf die Seeds, an
 * denen der Traktor im tiefen Lauf einmal scheiterte (5: Halt auf der Strecke des Schlittens, 8: Lücke im Felsring vor
 * dem Tor, 17: zu langsam vor lauter Kurven). Nicht in `REGRESSION_SEEDS`: Dort liefen sie in jedem Eigenschafts-Test
 * mit, und das Gletschertal der Eis-Welt scheitert an Seed 17 (vorher, unabhängig vom Traktor)
 */
const SEEDS = seedsFor(seedRange(1, 20), [...SAMPLE_SEEDS, 5, 8, 17]);

/** Ein Feld neben dem Sitz `seat` (in seiner Gegend, begehbar, nicht auf Halt oder Strecke) und die Richtung zu ihm */
function besideSeat(w: World, r: RideRoute, seat: Point): { at: Point; dir: Dir } {
  const realm = w.realm(...seat);
  const halt = new Set([...stopsOf(r).home.cells, ...stopsOf(r).out.cells]);
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const at: Point = [seat[0] - dx, seat[1] - dy];
    if (halt.has(key(at)) || r.on.has(key(at)) || w.realm(...at) !== realm) continue;
    if (standHeight(w, OPEN, ...at) !== null && canStep(w, OPEN, ...at, ...seat)) return { at, dir };
  }
  throw new Error('kein Platz neben dem Sitz');
}

/** Wach neben dem Sitz `seat`, ohne Tiere, alle Tore offen; `packs`: Stand der Pakete (sonst der erste Besuch) */
function nextTo(w: World, seat: Point, packs: Record<string, unknown> = {}): { s: State; dir: Dir } {
  const r = traktorRoute(w)!;
  const { at, dir } = besideSeat(w, r, seat);
  const s = initialState(w, { packs });
  return {
    s: { ...s, sleeping: false, wokeAt: -100, openGates: OPEN, player: { x: at[0], y: at[1], dir }, animals: [] },
    dir,
  };
}

function play(s: State, w: World, cmds: readonly Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const rides = (events: readonly GameEvent[]) =>
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === TRAKTOR);

/** Bis die Figur ausgestiegen ist; liefert Zustand, Ereignisse und die Takte unterwegs (go → arrive) */
function ride(s: State, w: World, max = 900) {
  const events: GameEvent[] = [];
  let [go, arrive] = [-1, -1];
  for (let i = 0; i < max && (s.ride || !events.length); i++) {
    const r = step(s, w, TICK, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
    for (const e of rides(r.events)) {
      if (e.what === 'go') go = s.tick;
      if (e.what === 'arrive') arrive = s.tick;
    }
  }
  return { s, events, ticks: arrive - go };
}

const bodyOf = (bodies: readonly RideBody[], id: string) => bodies.find((b) => b.id === id);

describe('Traktor: Eintrag', () => {
  it('ein Pendel der Wald-Welt, vom ersten Besuch an da, Glitzi hat einen Platz, Tempo wie Schlitten und Zug, keine feste Dauer, Brummen D3 → A3', () => {
    expect(TRAKTOR_SPEC).toMatchObject({
      id: 'traktor',
      gate: 'wald',
      pace: 0.8,
      out: 'bereit',
      pennant: 'blatt',
      always: true,
      perch: true,
      color: '#5fae3a', // Grasgrün (Entwurf B)
    });
    expect(TRAKTOR_SPEC.pace).toBe(RIDES.find((r) => r.id === 'hoehle')!.pace);
    expect(TRAKTOR_SPEC.ticks[0]).toBeLessThan(30); // keine feste Dauer, die das Tempo erzwingt
    expect(TRAKTOR_SPEC.loop ?? TRAKTOR_SPEC.slide ?? TRAKTOR_SPEC.ferry ?? TRAKTOR_SPEC.tunnel).toBeUndefined();
    expect(TRAKTOR_SPEC.signal).toEqual([146.83, 220]);
    expect(TRAKTOR_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(RIDES.filter((r) => r.perch).map((r) => r.id)).toEqual([
      'topf',
      'kran',
      'ballon',
      'obsidian',
      'krone',
      'traktor',
      'seilzug', // der Korbrand des Seilzugs (#161 Aufgabe B3)
      'baumrutsche', // die Moosmatte der Baumrutsche (#168 Aufgabe C4)
      'duenenrutsche', // die Palmblatt-Schale der Dünenrutsche der Wüstenwelt (#217 Aufgabe 6)
      'dattelbahn', // das Sonnendach der Lok der Dattelbahn der Wüstenwelt (#217 Aufgabe 8)
      'segler', // der Ausguck-Korb am Mast des Sandseglers der Wüstenwelt (#217 Aufgabe 9)
      'muschelrutsche', // die Muschelschale der Muschelrutsche der Wasserwelt (#235 W7)
      'glasboot', // das Glasbodenboot der Wasserwelt (#235 W8)
      'muschelboot', // die eingerollte Spitze des Muschelboots der Wasserwelt (#235 W10b)
      'hutrutsche', // das Blatt der Hutrutsche des Pilzwalds (#298 PZ8)
      'schnirkel', // das Haus von Schnecke Schnirkel des Pilzwalds (#298 PZ10)
      'karussell', // die Spitze des Pilzkarussells im Pilzwald (#298 PZ9)
      'schneckenbahn', // das Haus von Schnirkel auf der Schneckenbahn des Pilzwalds (#352 F5)
    ]);
    expect(vehiclesOf([WALD_PACK]).map((v) => v.spec.id)).toEqual(['traktor', 'krone', 'baumrutsche', 'seilzug']);
    expect(pack.sights!.map((x) => x.id)).toContain('halt:traktor');
    expect('ready' in traktor).toBe(false); // er ist immer da (`RideSpec.always`), kein Bote
  });

  it('Farben: Grasgrün, Holz, Stroh, Heidelbeeren; kein Rot und kein Gold außer im Bild bis zur ersten Fahrt', () => {
    const colors = Object.values(TRAKTOR_COLORS).flatMap((c) => (typeof c === 'string' ? [c] : [...c]));
    expect(colors.filter((c) => !notRed(c))).toEqual([]);
    expect(colors).not.toContain(GOLD.side);
  });
});

describe('Traktor: Halte und Strecke', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)(
    'Seed %i: Waldbett → Waldweg → Gang → Tor neben der Baumscheibe → Weltpfad → Portalstein; auf dem Boden, geschwungen, Platz neben allen Plattformen und Fahrzeugen',
    (seed) => {
      const w = worldFor(seed);
      const r = traktorRoute(w)!;
      expect(r).toBeDefined();
      expect(r.air).toBeUndefined(); // er fährt auf dem Boden
      expect(r.solo).toBeUndefined(); // vor dem Anhänger steht der Traktor (`pull`)
      expect(r.oneway).toBeUndefined();
      expect(r.ease).toBe(EASE);
      // Halt am Waldbett: im Kreis der Portale, außerhalb der Wiese, nicht auf dem Waldweg
      const home = w.homes.wald;
      expect(w.realm(...r.stops.home)).toBe('wald');
      const d = Math.hypot(r.stops.home[0] - home.bed[0], r.stops.home[1] - home.bed[1]);
      expect(d).toBeGreaterThanOrEqual(HALT_RING.from);
      expect(d).toBeLessThanOrEqual(HALT_RING.to);
      expect(w.cell(...r.stops.home).ground).not.toBe('path');
      expect(throwOf(w, r)).toBeLessThanOrEqual(NEAR_TROUGH); // so weit fliegen die Beeren in den Trog: sichtbar hinein
      // Halt auf der Lichtung am Portalstein des Waldes, außerhalb der Wiese und des Kreises der Portalsteine
      const portal = w.portals.get('wald')!;
      const lbed = w.homes.lichtung.bed;
      expect(w.realm(...r.stops.out)).toBe('lichtung');
      expect(traktorStop(w)).toEqual(r.stops.out);
      expect(Math.hypot(r.stops.out[0] - portal.home[0], r.stops.out[1] - portal.home[1])).toBeLessThanOrEqual(
        2 * STOP_REACH,
      );
      expect(Math.hypot(r.stops.out[0] - lbed[0], r.stops.out[1] - lbed[1])).toBeGreaterThan(
        w.homes.lichtung.portalRing + 2,
      );
      // Strohballen neben dem Sitz, nicht auf der Strecke; Sitz, Traktor und Ballen gehören zum Halt
      const [bale] = r.shedOut!;
      expect(r.shedOut).toHaveLength(1);
      expect(cheb(bale!, r.stops.out)).toBe(1);
      expect(r.on.has(key(bale!))).toBe(false);
      const out = stopsOf(r).out;
      expect([...out.cells].sort()).toEqual([key(r.stops.out), key(r.path.at(-2)!), key(bale!)].sort());
      expect([...stopsOf(r).home.cells].sort()).toEqual([key(r.stops.home), key(r.path[1]!)].sort());
      // Schritt für Schritt, befahrbar, höchstens eine Stufe, über keine Torplatte, durch das Tor im Spechtbaum
      const bad: string[] = [];
      r.path.forEach((p, i) => {
        if (!drivable(w, ...p)) bad.push(`nicht befahrbar ${key(p)}`);
        const q = r.path[i - 1];
        if (!q) return;
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
        if (Math.abs((standHeight(w, OPEN, ...p) ?? 0) - (standHeight(w, OPEN, ...q) ?? 0)) > 1) bad.push(`Stufe ${i}`);
      });
      expect(bad).toEqual([]);
      expect(r.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
      expect(r.path.some(([x, y]) => w.cell(x, y).gate === 'wald')).toBe(true);
      expect(r.path.some(([x, y]) => w.cell(x, y).garden)).toBe(false); // nie über eine Wiese
      // Platz neben allen Plattformen: Halt (3 × 3 um den Sitz) und Ballen auf keiner Plattform
      const plates = new Set(
        [...w.portals.values()].flatMap((p) =>
          [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key([f.x, f.y]))),
        ),
      );
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          expect(plates.has(key([r.stops.out[0] + dx, r.stops.out[1] + dy]))).toBe(false);
      // Halte, Strecke und Warteplätze meiden Halte, Sitze, Strecken und Warteplätze aller anderen Fahrzeuge (auch des
      // Glutballons, dessen Halt nur sein Paket kennt); Glitzis Flug hält nur an Betten und fliegt: Er zählt nicht
      const ours = new Set(
        [...out.cells, ...stopsOf(r).home.cells, ...r.seats.out, ...r.seats.home].map((p) =>
          typeof p === 'string' ? p : key(p),
        ),
      );
      const route = new Set(r.path.map(key));
      const others = vehiclesOf([...PACKS, WOLKEN_PACK, LAVA_PACK, WALD_PACK]).filter(
        (v) => !['traktor', 'wolken'].includes(v.spec.id),
      );
      expect(others.length).toBeGreaterThanOrEqual(6);
      for (const v of others) {
        const o = v.route(w, { packs: {}, openGates: OPEN });
        if (!o) continue;
        const halts = [...stopsOf(o).home.cells, ...stopsOf(o).out.cells];
        // über einen Halt des Traktors darf ein Flug hinweg (Glutballon), nie eine Strecke am Boden
        const cells = [...halts, ...(o.air ? [] : o.path.map(key)), ...o.seats.home.map(key), ...o.seats.out.map(key)];
        expect(
          cells.filter((c) => ours.has(c)),
          v.spec.id,
        ).toEqual([]);
        // er fährt durch keinen Halt eines anderen Fahrzeugs (außer wo dessen Strecke fliegt: nur Halte zählen)
        expect(
          halts.filter((c) => route.has(c)),
          v.spec.id,
        ).toEqual([]);
      }
      // Warteplätze in der Gegend ihres Halts, nicht auf der Strecke
      expect(r.seats.home.length).toBeGreaterThanOrEqual(4);
      expect(r.seats.out.length).toBeGreaterThanOrEqual(4);
      for (const p of r.seats.home) expect(w.realm(...p)).toBe('wald');
      for (const p of r.seats.out) expect(w.realm(...p)).toBe('lichtung');
      for (const p of [...r.seats.home, ...r.seats.out]) expect(r.on.has(key(p))).toBe(false);
      // geschwungen: der Bogen beginnt und endet an den Halten
      const b = traktorBend(r)!;
      expect(b.arcs).toHaveLength(r.path.length);
      const [first, last] = [b.curve.at(0), b.curve.at(b.curve.length)];
      expect(Math.hypot(first.x - r.stops.home[0], first.y - r.stops.home[1])).toBeLessThan(1e-6);
      expect(Math.hypot(last.x - r.stops.out[0], last.y - r.stops.out[1])).toBeLessThan(1e-6);
      // die Stelle im Bild für die Engine wächst immer und ist nie kürzer als der Bogen (in engen Kurven gestreckt)
      expect(r.seen!.every((v, i) => i === 0 || v >= r.seen![i - 1]!)).toBe(true);
      expect(r.seen!.at(-1)!).toBeGreaterThanOrEqual(b.curve.length - 1e-6);
    },
  );

  it('nur mit offenem Tor im Spechtbaum und gebauter Wald-Welt; ohne Paket keine Strecke', () => {
    const w = worldFor(1);
    expect(traktor.route(w, { packs: {}, openGates: ['eis', 'hoehle', 'wolken', 'lava'] })).toBeUndefined();
    expect(traktor.route(w, { packs: {}, openGates: OPEN })).toBe(traktorRoute(w));
    const bare = worldOf(1, [...PACKS, WOLKEN_PACK, LAVA_PACK]);
    expect(traktorRoute(bare)).toBeUndefined();
  });
});

describe('Traktor: fahren', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = traktorRoute(w)!;
  });
  afterAll(() => forgetWorlds());

  it('vom ersten Besuch an steht er an beiden Halten; Tiere meiden Halt und Ballen; Traktor und Ballen sind fest, der Sitz steigt ein', () => {
    const wald = nextTo(w, r.stops.home).s;
    const lichtung = nextTo(w, r.stops.out).s;
    expect(stageOf(wald.packs, TRAKTOR)).toBeUndefined();
    expect(parked(TRAKTOR_SPEC, r, wald, w)?.end).toBe('home');
    expect(parked(TRAKTOR_SPEC, r, lichtung, w)?.end).toBe('out');
    const sight = haltSight(traktor);
    expect(sight.cells(w, wald)).toEqual([r.stops.home]);
    expect(sight.cells(w, lichtung)).toEqual([r.stops.out]);
    const engine = FAHRT_PACK.rules!.ride!(vehiclesOf([WALD_PACK]));
    const walker = { ...initialState(w).animals[0]!, mode: 'wander' as const };
    for (const p of [r.stops.home, r.path[1]!, r.stops.out, r.path.at(-2)!, r.shedOut![0]!])
      expect(engine.blocks(lichtung, w, walker, ...p)).toBe(true);
    // er fährt auf dem Boden: Seine Strecke sperrt er für umherlaufende Tiere (wie Schlitten und Zug)
    const mid = r.path[Math.floor(r.path.length / 2)]!;
    expect(engine.blocks(lichtung, w, walker, ...mid)).toBe(true);
    // in den Ballen gelaufen: wie gegen eine Wand
    const bale = r.shedOut![0]!;
    const into = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(([, [dx, dy]]) => {
      const from: Point = [bale[0] - dx, bale[1] - dy];
      return !stopsOf(r).out.cells.has(key(from)) && !r.on.has(key(from)) && standHeight(w, OPEN, ...from) !== null;
    })!;
    const s0 = { ...lichtung, player: { x: bale[0] - into[1][0], y: bale[1] - into[1][1], dir: into[0] } };
    const bumped = play(s0, w, [{ type: 'move', dir: into[0], fresh: true }]);
    expect(bumped.events.some((e) => e.type === 'bump')).toBe(true);
    expect(bumped.s.ride).toBeUndefined();
  });

  it('hin: hineinlaufen steigt ein, 2 s später fährt er los, über den Weltpfad auf die Lichtung, die erste Fahrt ist gemerkt; zurück ans Waldbett', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]);
    expect(seated.s.ride).toMatchObject({ id: TRAKTOR, to: 'out', phase: 'seated' });
    expect(rides(seated.events).map((e) => e.what)).toEqual(['board']);
    const there = ride(seated.s, w);
    expect(there.s.ride).toBeUndefined();
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('lichtung');
    expect(cheb([there.s.player.x, there.s.player.y], r.stops.out)).toBeLessThanOrEqual(2);
    expect(there.s.docked?.[TRAKTOR]).toBe('out');
    expect(ridden(there.s.packs, TRAKTOR)).toBe(true);
    expect(haltSight(traktor).done!(there.s)).toBe(true);
    const whats = rides(there.events).map((e) => e.what);
    expect(whats).toContain('go');
    expect(whats.at(-1)).toBe('alight');
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'lichtung')).toBe(true);
    // gemessen: Seed 1 knapp 14 s unterwegs (8 Felder je s längs des Bogens, sanft an- und abfahren, langsamer in engen Kurven)
    expect(there.ticks / 10).toBeGreaterThan(10);
    expect(there.ticks / 10).toBeLessThan(30);
    // zurück: von der Lichtung ans Waldbett
    const { s: back, dir: d2 } = nextTo(w, r.stops.out, there.s.packs);
    const home = ride(play(back, w, [{ type: 'move', dir: d2, fresh: true }]).s, w);
    expect(w.realm(home.s.player.x, home.s.player.y)).toBe('wald');
    expect(home.s.docked?.[TRAKTOR]).toBe('home');
    // hin wie zurück: dieselben Kurven gleich langsam (dazu höchstens einmal 1 s, wenn ein Tier auf der Strecke wartet)
    expect(Math.abs(home.ticks - there.ticks)).toBeLessThanOrEqual(3 + 10);
  });

  it('in den ersten 2 s steigt ein Pfeil weg wieder aus; gelenkt wird nie; Vorladen am Halt holt die Fahr-Engine', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const back = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
    const off = play(seated, w, [{ type: 'move', dir: back, fresh: true }]);
    expect(off.s.ride).toBeUndefined();
    expect(rides(off.events).map((e) => e.what)).toEqual(['leave']);
    const near: Point = [r.stops.out[0] + 3, r.stops.out[1]];
    expect(preloadOf([pack], w, { packs: {}, openGates: OPEN }, [near])).toContain('fahrt');
  });
});

describe('Traktor: Bild für Bild (wie Zug und Schlitten)', () => {
  afterEach(() => forgetWorlds(1));
  type Frame = { x: number; y: number; yaw: number; tx: number; ty: number; tyaw: number; go: boolean };

  /** Fährt eine Fahrt zum Halt `to` und tastet dabei je Bild ab (zwei je Takt), vom Einsteigen bis nach dem Wenden */
  function frames(w: World, r: RideRoute, from: Point, packs: Record<string, unknown> = {}): Frame[] {
    const { s, dir } = nextTo(w, from, packs);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const out: Frame[] = [];
    const sample = (st: State, frac: number) => {
      const bodies = traktorBodies(st, w, { ...AT, now: (st.tick + frac) * 100, frac, calm: true });
      const t = bodyOf(bodies, TRAKTOR_ID)!;
      const z = bodyOf(bodies, TRACTOR_ID)!;
      out.push({ x: t.x, y: t.y, yaw: t.yaw!, tx: z.x, ty: z.y, tyaw: z.yaw!, go: st.ride?.phase === 'go' });
    };
    sample(play(s, w, []).s, 0); // am Halt, bevor sie einsteigt
    for (let k = 0; k < 900 && cur.ride; k++) {
      for (const frac of [0, 0.5]) sample(cur, frac);
      cur = play(cur, w, [TICK]).s;
    }
    expect(cur.ride).toBeUndefined();
    for (let k = 0; k < TURN_TICKS + 2; k++) {
      for (const frac of [0, 0.5]) sample(cur, frac);
      cur = play(cur, w, [TICK]).s;
    }
    void r;
    return out;
  }

  const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  it.each(SEEDS)(
    'Seed %i: ohne Sprung, ohne Ecke, ohne Ruck, sanft an- und abfahren, hin und zurück, auch beim Wenden',
    (seed) => {
      const w = worldFor(seed);
      const r = traktorRoute(w)!;
      for (const from of [r.stops.home, r.stops.out]) {
        const f = frames(w, r, from, { fahrt: { traktor: { stage: 'bereit', gefahren: true } } });
        const all = f.slice(1).map((g, i) => ({ g, h: f[i]! }));
        // je Bild höchstens ein knappes halbes Feld, Anhänger wie Traktor, auch am Halt und beim Wenden
        const jumps = all.map(({ g, h }) =>
          Math.max(Math.hypot(g.x - h.x, g.y - h.y), Math.hypot(g.tx - h.tx, g.ty - h.ty)),
        );
        expect(Math.max(...jumps)).toBeLessThan(0.45);
        // der Anhänger hängt immer `HITCH` hinter dem Traktor
        const hitch = f.map((g) => Math.abs(Math.hypot(g.tx - g.x, g.ty - g.y) - HITCH));
        expect(Math.max(...hitch)).toBeLessThan(0.06); // in der Kurve die Sehne
        // unterwegs: der Kurs je Bild unter 0,1 (er regelt auf `TURN`), kein Ruck im Tempo
        const going = all.filter(({ g, h }) => g.go && h.go);
        expect(going.length).toBeGreaterThan(100);
        const turns = going.map(({ g, h }) => Math.max(turn(g.yaw, h.yaw), turn(g.tyaw, h.tyaw)));
        expect(Math.max(...turns)).toBeLessThan(0.1); // wie der Glutballon: knapp 6° je Bild
        const steps = going.map(({ g, h }) => Math.hypot(g.x - h.x, g.y - h.y));
        const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
        expect(Math.max(...jerk)).toBeLessThan(0.08);
        // Reisetempo längs des Bogens wie Schlitten (6,6 bis 9 Felder je s) und Zug (bis 8)
        const cruise = [...steps].sort((a, b) => a - b)[Math.floor(steps.length * 0.75)]!;
        expect(cruise * 20).toBeGreaterThanOrEqual(6.6);
        expect(cruise * 20).toBeLessThanOrEqual(9);
        // sanft anfahren und ankommen
        const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
        expect(mean(steps.slice(0, 4))).toBeLessThan(0.4 * cruise);
        expect(mean(steps.slice(-4))).toBeLessThan(0.4 * cruise);
        // beim Wenden am Halt: der Traktor schwenkt in kleinen Schritten um den Anhänger
        const after = all.slice(-2 * TURN_TICKS);
        expect(Math.max(...after.map(({ g, h }) => turn(g.yaw, h.yaw)))).toBeLessThan(0.45);
        // nie durch den Strohballen (auch nicht beim Wenden am Halt auf der Lichtung), nur über befahrbare Felder
        const [bale] = r.shedOut!;
        const both = f.flatMap((g): Point[] => [
          [g.tx, g.ty],
          [g.x, g.y],
        ]);
        expect(Math.min(...both.map(([x, y]) => Math.hypot(x - bale![0], y - bale![1])))).toBeGreaterThanOrEqual(0.8);
        const off = both.filter(([x, y]) => !drivable(w, Math.round(x), Math.round(y)));
        expect(off.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)).toEqual([]);
      }
    },
  );
});

describe('Traktor: Bild und Töne', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = traktorRoute(w)!;
  });
  afterAll(() => forgetWorlds());
  const gold = (parts: readonly Part[]) => parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top);
  const cap = WALD_ANIMAL_COLORS.cap;

  it('am Halt: Strohflecken an beiden Halten, Strohballen, goldene Bordwand bis zur ersten Fahrt, Specht auf dem Dach; fein, kein Rot außer seiner Kappe', () => {
    const { s } = nextTo(w, r.stops.out);
    const all = traktorBodies(s, w, AT);
    expect(all.filter((b) => b.id.startsWith('traktor:stroh')).map((b) => [b.x, b.y])).toEqual([
      r.stops.home,
      r.stops.out,
    ]);
    expect(bodyOf(all, 'traktor:ballen')).toMatchObject({ x: r.shedOut![0]![0], y: r.shedOut![0]![1] });
    const trailer = bodyOf(all, TRAKTOR_ID)!;
    const tractor = bodyOf(all, TRACTOR_ID)!;
    expect([trailer.x, trailer.y]).toEqual(r.stops.out);
    expect(trailer.seat).toBeUndefined();
    expect(gold(trailer.parts)).toBe(true);
    // der Traktor steht vor dem Anhänger in Richtung der nächsten Fahrt (zum Feld davor auf der Strecke)
    const pull = r.path.at(-2)!;
    expect(Math.hypot(tractor.x - pull[0], tractor.y - pull[1])).toBeLessThan(1);
    // der alte Specht auf dem Dach: die einzige rote Farbe ist seine Kappe
    expect(tractor.parts.some((p) => p[6] === cap)).toBe(true);
    for (const b of all)
      for (const p of b.parts) {
        if (!p[8]) expect(p[9]).toBeDefined(); // fein (Muster, Leuchten oder ausdrücklich ohne)
        // Gold ist die Aktionsfarbe (Bordwand bis zur ersten Fahrt), Rot nur die Kappe des Spechts
        if (p[6] !== cap && p[6] !== GOLD.side) expect(notRed(p[6]) && (!p[7] || notRed(p[7])), p[6]).toBe(true);
      }
    const after = { ...s, packs: { fahrt: { traktor: { stage: 'bereit', gefahren: true } } } };
    expect(gold(bodyOf(traktorBodies(after, w, AT), TRAKTOR_ID)!.parts)).toBe(false);
    // Tor im Spechtbaum zu: nichts
    expect(traktorBodies({ ...s, openGates: ['eis'] }, w, AT)).toEqual([]);
    // in 2D und 3D dieselben Körper (der Haken des Pakets)
    expect(view.bodies!(s, w, AT).map((b) => b.id)).toEqual(expect.arrayContaining([TRAKTOR_ID, TRACTOR_ID]));
  });

  it('unterwegs: die Figur im Anhänger, Glitzi vorn auf der Bordwand, bei reduzierter Bewegung auf den Feldern', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    cur = play(
      cur,
      w,
      Array.from({ length: 60 }, () => TICK),
    ).s;
    expect(cur.ride?.phase).toBe('go');
    const trailer = bodyOf(traktorBodies(cur, w, AT), TRAKTOR_ID)!;
    expect(trailer.seat).toBe(true);
    expect(trailer.spare).toBeUndefined();
    const glitzi = { ...cur.animals[0]!, id: 'drache', aboard: true as const, aloft: true as const };
    const perched = bodyOf(traktorBodies({ ...cur, animals: [glitzi] }, w, AT), TRAKTOR_ID)!;
    expect(perched.spare).toEqual(TRAKTOR_PERCH);
    expect(TRAKTOR_PERCH.f).toBeGreaterThan(0.3); // vorn auf der Bordwand
    const reduced = traktorBodies(cur, w, { ...AT, reduced: true });
    for (const id of [TRAKTOR_ID]) {
      const b = bodyOf(reduced, id)!;
      expect(Number.isInteger(b.x) && Number.isInteger(b.y)).toBe(true);
    }
  });

  it('am Waldbett kippt er den Beerenkorb aus: fünf Beeren fliegen in den Futtertrog, dort liegen seither Beeren', () => {
    const { s, dir } = nextTo(w, r.stops.out, { fahrt: { traktor: { stage: 'bereit', gefahren: true } } });
    let cur = ride(play(s, w, [{ type: 'move', dir, fresh: true }]).s, w).s;
    expect(cur.docked?.[TRAKTOR]).toBe('home');
    const food = w.homes.wald.food;
    let flew = 0;
    let pile = true;
    for (let k = 0; k < TIP.berries * TIP.gap + TIP.flight + 20; k++) {
      const bodies = traktorBodies(cur, w, AT);
      const b = bodyOf(bodies, 'traktor:beeren');
      pile &&= b?.x === food[0] && b.y === food[1];
      flew = Math.max(flew, bodies.filter((x) => x.id.startsWith('traktor:beere:')).length);
      cur = play(cur, w, [TICK]).s;
    }
    expect(pile).toBe(true);
    expect(flew).toBeGreaterThan(0);
    expect(traktorBodies(cur, w, AT).filter((b) => b.id.startsWith('traktor:beere:'))).toEqual([]);
    // vor der ersten Fahrt ist der Trog ohne Beeren
    expect(bodyOf(traktorBodies(nextTo(w, r.stops.home).s, w, AT), 'traktor:beeren')).toBeUndefined();
  });

  it('Töne: Brummen D3 → A3 nur beim Anfahren, zwei Töne beim Ankommen, sonst nur leise und nie im Takt; „Gute Nacht“ in Sichtweite des Betts', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]);
    const there = ride(seated.s, w);
    const loud = [...seated.events, ...there.events]
      .filter((e): e is RideEvent => e.type === 'ride' && e.id === TRAKTOR)
      .filter((e) => (traktorFx(e)?.score.length ?? 0) > 0)
      .map((e) => e.what);
    // unterwegs still; nur wenn ein Tier auf der Strecke steht, ein leises Tut (`stop`)
    expect(loud.filter((x) => x !== 'stop')).toEqual(['board', 'go', 'arrive']);
    const ev = (what: RideEvent['what']): RideEvent => ({ type: 'ride', what, id: TRAKTOR, x: 0, y: 0 });
    expect(traktorFx(ev('go'))!.score).toBe(BRUMM);
    expect(traktorFx(ev('arrive'))!.score).toBe(ANKUNFT);
    expect(ANKUNFT).toHaveLength(2);
    expect(traktorFx(ev('wave'))!.score).toEqual([]);
    expect(traktorFx({ ...ev('go'), id: 'krone' })).toBeUndefined();
    for (const what of ['board', 'go', 'arrive', 'nudge', 'stop', 'snort', 'leave'] as const)
      for (const [f, , , gain] of traktorFx(ev(what))!.score) {
        expect(penta(f)).toBe(true);
        expect(gain).toBeLessThanOrEqual(0.05); // leise
      }
    expect(BRUMM.every(([, len]) => len <= 0.6)).toBe(true);
    // Gute Nacht: schläft die Figur im Lichtungsbett und steht er in Sichtweite, brummt er leise und tief
    const [bx, by] = w.homes.lichtung.bed;
    const asleep = { ...nextTo(w, r.stops.out).s, sleeping: true, player: { x: bx, y: by, dir: 's' as Dir } };
    const sight = cheb(r.stops.out, [bx, by]) <= SIGHT;
    expect(traktorGoodNight(asleep, w)?.score).toEqual(sight ? TRAKTOR_NIGHT : undefined);
    expect(TRAKTOR_NIGHT.every(([f]) => penta(f))).toBe(true);
    expect(traktorGoodNight({ ...asleep, sleeping: false }, w)).toBeUndefined();
  });
});
