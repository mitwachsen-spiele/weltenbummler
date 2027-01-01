// Der Glutballon, das Pendel der Lava-Welt (#96, Aufgabe 6, Plan docs/games/lavawelt.md): Eintrag in `RIDES`, Strecke
// (vom Basaltkreis in der Bucht durch Gang und Tür neben der Torplatte vorbei zum Basaltkreis am Portalstein der
// Lichtung, nie über eine Torplatte, seit Aufgabe 19 geschwungen und so schnell wie Schlitten und Zug), Halte (Basaltkreis frei und begehbar, auf der Lichtung am
// Portalstein, Pünktchens Stein neben dem Sitz), vom ersten Besuch an da (ohne Eintrag im Spielstand), Fahren über
// `step` hin und zurück (die erste Fahrt gemerkt, Pünktchen grüßt in der Bucht), Bild (Basaltkreise, goldener Korbrand
// bis zur ersten Fahrt, Figur im Korb, niedrig in der Luft, reduziert auf den Feldern, Glitzis Platz auf dem Korbrand,
// nichts Rotes, Bild für Bild ohne Ecke und ohne Ruck, sanft abheben und landen) und Töne („Puff“ A2 und E3, Pünktchens Gruß, „Gute Nacht“). Mit eingeschaltetem Schalter
// (`tryLive('lava')`), ganze Welten mit allen Paketen: Stichprobe, im tiefen Lauf Seeds 1–20 und die langen Strecken.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA_SWIMMERS } from '../../../../data/games/mitwachsen-lava';
import { RIDES, RIDE_PRELOAD } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { BALLON_PERCH, PUENKTCHEN_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-ballon-model';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { RideEvent } from '../../mitwachsen-pack-types';
import type { RideRoute } from '../../mitwachsen-rider';
import { haltSight, parked, stopsOf } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { LAVA_TOP, canStep, standHeight, type World } from '../../mitwachsen-world';
import {
  FAHRT_PACK,
  LAVA_PACK,
  PACKS,
  REGRESSION_SEEDS,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import {
  BALLON,
  BALLON_SPEC,
  CIRCLE,
  STOP_REACH,
  ballon,
  circleOf,
  ballonRoute,
  ballonStop,
  bendOf,
  EASE,
  feastDue,
  feastRoute,
  lavaField,
  LOOP_R,
} from './mitwachsen-ballon';
import {
  BALLON_ID,
  BALLON_NIGHT,
  DOT_TICKS,
  GREET,
  ballonBodies,
  ballonFx,
  ballonGoodNight,
  FEST_GAP,
  FEST_PUFFS,
  FEST_RISE,
  festBodies,
  floorAt,
  floorOf,
  forgetFest,
  greeting,
  puff,
} from './mitwachsen-ballon-look';
import { REGIONS, animalId } from '../../../../data/games/mitwachsen';
import { brake, dip, gait, ramp } from '../../../../lib/games/ramp';
import { paced, sharpAt } from '../../../../lib/games/bend';
import { TOPF_SPEC } from './mitwachsen-topf';
import { view } from './view-2d';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const RULES = [LAVA_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava'];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/**
 * Takte einer Fahrt wie `rideTicks` der Fahr-Engine (ein Welt-Paket importiert kein anderes): Länge / Tempo, in `ticks`
 * gehalten, eine lange Strecke bis 10 % über dem Tempo länger
 */
const rideTicks = ({ ticks: [lo, hi], pace }: { ticks: readonly [number, number]; pace?: number }, len: number) =>
  Math.min(Math.max(hi, Math.ceil(len / (pace! * 1.1))), Math.max(lo, Math.round(len / pace!)));
/**
 * Takte seiner Fahrt, gezählt wie die Fahr-Engine fährt (`stepAt`): Tempo aus der sichtbaren Länge (`RideRoute.seen`),
 * je Takt im Bild gleichmäßig (`gait`) weiter, vom sanften An- und Abfahren (`ramp`) und dem Langsamer in engen Kurven
 * (`dip`) das Langsamere (`brake`, #187 E1), der letzte Schritt genau ans Ziel; dazu die Takte ohne Abheben und Landen
 * (`base`)
 */
function flightTicks(r: RideRoute): { all: number; base: number } {
  const len = r.path.length - 1;
  const base = rideTicks(BALLON_SPEC, r.seen!.at(-1)!);
  const speed = len / base;
  let [pos, all] = [0, 0];
  while (pos < len) {
    const slow = r.slow ? dip(pos, r.slow.at, r.slow.width, r.slow.low) : 1; // in engen Kurven langsamer (#175 D6)
    const v = speed * gait(r.seen, pos) * brake(ramp(pos, len, r.ease), slow);
    pos = len - pos - v < 1e-6 ? len : pos + v;
    all++;
  }
  return { all, base };
}
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
/** Die Welt eines Seeds mit allen Paketen samt Wolkenwelt und Lava-Welt (nur mit Schalter: `beforeAll`) */
const worldFor = (seed: number) => worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK]);
/** Stichprobe, im tiefen Lauf Seeds 1–20, dazu die langen Strecken hinter weiten Gängen (20, 27, 56: 302 Felder, die längste über Seeds 1–100) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), ...REGRESSION_SEEDS.slice(0, 2), 20, 27, 56])];

/**
 * Der Bogen der Strecke `r` ist glatt (Aufgabe 19): je 0,1 Felder längs des Bogens springt die Lage höchstens 0,1 Felder
 * und der Kurs höchstens 0,1 / `radius` Bogenmaß (keine Kurve enger als `radius` Felder, keine Ecke); er beginnt und
 * endet an den Halten
 */
function expectSmooth(r: RideRoute, radius = 2) {
  const b = bendOf(r)!;
  expect(b).toBeDefined();
  expect(b.arcs).toHaveLength(r.path.length);
  const [first, last] = [b.curve.at(0), b.curve.at(b.curve.length)];
  expect(Math.hypot(first.x - r.stops.home[0], first.y - r.stops.home[1])).toBeLessThan(0.75);
  expect(Math.hypot(last.x - r.stops.out[0], last.y - r.stops.out[1])).toBeLessThan(0.75);
  let prev = first;
  let [move, turn] = [0, 0];
  for (let s = 0.1; s <= b.curve.length + 0.1; s += 0.1) {
    const p = b.curve.at(s);
    move = Math.max(move, Math.hypot(p.x - prev.x, p.y - prev.y));
    turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(p.yaw - prev.yaw), Math.cos(p.yaw - prev.yaw))));
    prev = p;
  }
  expect(move).toBeLessThanOrEqual(0.1 + 1e-9);
  expect(turn).toBeLessThanOrEqual(0.1 / radius);
}

/** Ein Feld neben dem Sitz `seat` (in seiner Gegend, begehbar, nicht Pünktchens Stein) und die Richtung von dort zu ihm */
function besideSeat(w: World, seat: Point, shed: readonly Point[]): { at: Point; dir: Dir } {
  const realm = w.realm(...seat);
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const at: Point = [seat[0] - dx, seat[1] - dy];
    if (shed.some((p) => key(p) === key(at)) || w.realm(...at) !== realm) continue;
    if (standHeight(w, OPEN, ...at) !== null) return { at, dir };
  }
  throw new Error('kein Platz neben dem Sitz');
}

/** Wach neben dem Sitz `seat`, ohne Tiere, alle Tore offen; `packs`: Stand der Pakete (sonst der erste Besuch) */
function nextTo(w: World, seat: Point, packs: Record<string, unknown> = {}): { s: State; dir: Dir } {
  const r = ballonRoute(w)!;
  const { at, dir } = besideSeat(w, seat, r.shed);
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
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === BALLON);

/** Bis die Figur ausgestiegen ist (höchstens `max` Takte); liefert Zustand, Ereignisse und die Takte der Fahrt (go → arrive) */
function ride(s: State, w: World, max = 400) {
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

describe('Glutballon: Eintrag', () => {
  it('ein Pendel der Lava-Welt, vom ersten Besuch an da, Glitzi hat einen Platz, „Puff“ A2 und E3, kein Gold', () => {
    expect(BALLON_SPEC).toMatchObject({
      id: 'ballon',
      gate: 'lava',
      ticks: [90, 450],
      pace: 0.8,
      out: 'bereit',
      pennant: 'glut',
      always: true,
      perch: true,
    });
    expect(BALLON_SPEC.loop ?? BALLON_SPEC.slide ?? BALLON_SPEC.ferry).toBeUndefined();
    expect(BALLON_SPEC.signal).toEqual([110, 164.81]);
    expect(BALLON_SPEC.signal.every(penta)).toBe(true);
    // nur der Glutballon, das Topfboot und der Hebekran (#125 Aufgabe 3), die Obsidianrutsche (Aufgabe 10) und seit #147
    // Aufgabe 6 die Eichelgondel und Aufgabe 7 der Traktor der Wald-Welt haben einen Platz für Glitzi; die anderen
    // bleiben, wie sie waren
    expect(RIDES.filter((r) => r.perch).map((r) => r.id)).toEqual([
      'topf',
      'kran',
      'ballon',
      'obsidian',
      'krone',
      'traktor',
      'seilzug', // der Korbrand des Seilzugs der Wald-Welt (#161 Aufgabe B3)
      'baumrutsche', // die Moosmatte der Baumrutsche der Wald-Welt (#168 Aufgabe C4)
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
    // samt Topfboot, Hebekran und Obsidianrutsche (`rules.more`, Aufgabe 10)
    expect(vehiclesOf([LAVA_PACK]).map((v) => v.spec.id)).toEqual(['ballon', 'topf', 'kran', 'obsidian']);
    expect(LAVA_PACK.sights!.map((x) => x.id)).toContain('halt:ballon');
  });
});

describe('Glutballon: Strecke und Halte', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)(
    'Seed %i: Bucht → Gang → Tür neben der Platte → Basaltkreis am Portalstein, fliegt geschwungen, Tempo wie Schlitten und Zug',
    (seed) => {
      const w = worldFor(seed);
      const r = ballonRoute(w)!;
      expect(r).toBeDefined();
      expect(r.air).toBe(true);
      expect(r.solo).toBe(true);
      expect(r.oneway).toBeUndefined(); // ein Pendel, hin und zurück
      // Halt in der Bucht: der freigehaltene Platz der Lava-Welt
      const field = lavaField(w)!;
      expect(r.stops.home).toEqual(field(...LAVA.balloon.at));
      expect(w.realm(...r.stops.home)).toBe('lava');
      expect(w.realm(...r.stops.out)).toBe('lichtung');
      expect(ballonStop(w)).toEqual(r.stops.out);
      // Schritt für Schritt, über keine Torplatte, durch das Lavator (die Tür ist Teil des Wegs)
      r.path.slice(1).forEach((p, i) => expect(cheb(p, r.path[i]!)).toBe(1));
      expect(r.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
      expect(r.path.some(([x, y]) => w.cell(x, y).gate === 'lava')).toBe(true);
      // beide Basaltkreise: 3 × 3 begehbar, kein Wasser, keine Lava, nichts darauf; Pünktchens Stein neben dem Sitz
      for (const seat of [r.stops.home, r.stops.out])
        for (let dy = -CIRCLE; dy <= CIRCLE; dy++)
          for (let dx = -CIRCLE; dx <= CIRCLE; dx++) {
            const c = w.cell(seat[0] + dx, seat[1] + dy);
            expect(standHeight(w, OPEN, seat[0] + dx, seat[1] + dy)).not.toBeNull();
            expect(c.deco ?? c.portal ?? c.plate ?? c.ride ?? c.stop ?? c.lane).toBeFalsy();
          }
      const [stone] = r.shed;
      expect(r.shed).toHaveLength(1);
      expect(cheb(stone!, r.stops.home)).toBe(1);
      expect(r.on.has(key(stone!))).toBe(false);
      expect([...stopsOf(r).home.cells].sort()).toEqual([key(r.stops.home), key(stone!)].sort());
      expect([...stopsOf(r).out.cells]).toEqual([key(r.stops.out)]);
      // Reiseknoten: am Portalstein der Lava, außerhalb der Wiese und des Kreises der Portalsteine
      const portal = w.portals.get('lava')!;
      const bed = w.homes.lichtung.bed;
      expect(Math.hypot(r.stops.out[0] - portal.home[0], r.stops.out[1] - portal.home[1])).toBeLessThanOrEqual(
        2 * STOP_REACH,
      );
      expect(Math.hypot(r.stops.out[0] - bed[0], r.stops.out[1] - bed[1])).toBeGreaterThan(
        w.homes.lichtung.portalRing + 2,
      );
      // Warteplätze in der Gegend ihres Halts, nicht auf der Strecke
      expect(r.seats.home.length).toBeGreaterThanOrEqual(4);
      expect(r.seats.out.length).toBeGreaterThanOrEqual(4);
      for (const p of r.seats.home) expect(w.realm(...p)).toBe('lava');
      for (const p of r.seats.out) expect(w.realm(...p)).toBe('lichtung');
      for (const p of [...r.seats.home, ...r.seats.out]) expect(r.on.has(key(p))).toBe(false);
      // Basaltkreis und Warteplätze auf der Lichtung meiden Halte, Sitze und Strecken aller anderen Fahrzeuge (auch
      // Halte, die nur ihr Paket kennt, wie den Schlitten am Eis-Portal); Glitzis Flug hält nur an Betten (in der Wiese,
      // die der Halt ohnehin meidet), fliegt und braucht einen Sattel: Er zählt hier nicht
      const ours = new Set([...circleOf(r.stops.out), ...r.seats.out].map(key));
      const others = vehiclesOf([...PACKS, WOLKEN_PACK, LAVA_PACK]).filter(
        (v) => !['ballon', 'wolken'].includes(v.spec.id),
      );
      expect(others.length).toBeGreaterThanOrEqual(5);
      for (const v of others) {
        const o = v.route(w, { packs: {}, openGates: OPEN });
        expect(o, v.spec.id).toBeDefined();
        const cells = [o!.stops.home, o!.stops.out, ...o!.shed, ...o!.path, ...o!.seats.home, ...o!.seats.out];
        expect(
          cells.map(key).filter((c) => ours.has(c)),
          v.spec.id,
        ).toEqual([]);
      }
      // Tempo wie Schlitten und Zug (Aufgabe 19, gemessen: Schlitten 6,6 bis 9 Felder je s, im Mittel 7,1, Zug bis 8),
      // gemessen längs des Bogens, den man sieht (`RideRoute.seen`, seit #175 D6 in engen Kurven gestreckt: `paced`,
      // dort langsamer): Reiseflug 8 Felder je s, von Halt zu Halt samt sanftem Abheben und Landen und dem Langsamer
      // in Kurven knapp 6 bis gut 7 Felder des Bogens je s (seit D6 gemessen über Seeds 1–300 und die
      // Regressions-Seeds 6,03 bis 7,13, im Mittel 6,42)
      const b = bendOf(r)!;
      expect(r.seen).toEqual(paced(b.curve, b.arcs, sharpAt(b.curve, b.arcs), 0, undefined, EASE));
      const seen = r.seen!.at(-1)!;
      const { all, base } = flightTicks(r);
      expect(base).toBeGreaterThanOrEqual(BALLON_SPEC.ticks[0]);
      expect(base).toBeLessThanOrEqual(BALLON_SPEC.ticks[1]);
      expect((10 * seen) / base).toBeGreaterThanOrEqual(7.9); // Reiseflug
      expect((10 * seen) / base).toBeLessThanOrEqual(8.1);
      expect((10 * seen) / all).toBeGreaterThanOrEqual(5.8); // von Halt zu Halt
      expect((10 * seen) / all).toBeLessThanOrEqual(8);
      // geschwungen (Aufgabe 19): Lage und Kurs ohne Sprung längs des Bogens; Kurven nie enger als 4,5 Felder
      // Halbmesser (seit Aufgabe 15: im Reiseflug knapp 0,4 Felder je Bild, so knickt er je Bild unter 6°)
      expectSmooth(r, 4.5);
    },
  );

  // Aufgabe 15: Die Lava-Welt liegt neben ihrem Gang, der Ballon fliegt um die Ecke ihres Stegs. Das Querstück ist dort
  // nur 6 bis 8 Felder lang; über zwei rechte Winkel flog er Bögen mit Halbmesser 2,5 bis 3 (Knick je Bild bis 8°,
  // gefunden im Browser-Test), jetzt schräg darüber. Gemessen über Seeds 1–300: nie enger als 6 Felder, geprüft 5,5
  it.each([9, 55, 76, 120])('Seed %i: um die Ecke des Stegs ohne engen Bogen', (seed) => {
    const w = worldFor(seed);
    const r = ballonRoute(w)!;
    expect(r).toBeDefined();
    expect(w.realm(...r.stops.home)).toBe('lava');
    expect(r.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
    expectSmooth(r, 5.5);
  });

  it('nur mit offenem Lavator und gebauter Lava-Welt; ohne Paket keine Strecke', () => {
    const w = worldFor(1);
    expect(ballon.route(w, { packs: {}, openGates: ['eis', 'hoehle', 'wolken'] })).toBeUndefined();
    expect(ballon.route(w, { packs: {}, openGates: OPEN })).toBe(ballonRoute(w));
    const bare = worldOf(1, [...PACKS, WOLKEN_PACK]);
    expect(ballonRoute(bare)).toBeUndefined();
    expect(lavaField(bare)).toBeUndefined();
  });
});

describe('Glutballon: fahren', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = ballonRoute(w)!;
  });
  afterAll(() => forgetWorlds());

  it('vom ersten Besuch an steht er an beiden Halten, ohne Eintrag im Spielstand; Tiere meiden Halt und Stein', () => {
    const lava = nextTo(w, r.stops.home).s;
    const lichtung = nextTo(w, r.stops.out).s;
    expect(stageOf(lava.packs, BALLON)).toBeUndefined();
    expect(parked(BALLON_SPEC, r, lava, w)?.end).toBe('home');
    expect(parked(BALLON_SPEC, r, lichtung, w)?.end).toBe('out');
    // sein Halt lockt (Glitzi führt hin), bis zur ersten Fahrt
    const sight = haltSight(ballon);
    expect(sight.cells(w, lava)).toEqual([r.stops.home]);
    expect(sight.cells(w, lichtung)).toEqual([r.stops.out]);
    expect(sight.done!(lava)).toBe(false);
    const engine = FAHRT_PACK.rules!.ride!(vehiclesOf([LAVA_PACK]));
    const walker = { ...initialState(w).animals[0]!, mode: 'wander' as const };
    for (const p of [r.stops.home, r.shed[0]!, r.stops.out]) expect(engine.blocks(lava, w, walker, ...p)).toBe(true);
    // die Strecke selbst sperrt nichts (er fliegt)
    const mid = r.path[Math.floor(r.path.length / 2)]!;
    expect(engine.blocks(lava, w, walker, ...mid)).toBe(false);
  });

  it('hin: hineinlaufen steigt ein („Puff“), 2 s später hebt er ab, fliegt auf die Lichtung, die erste Fahrt ist gemerkt', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]);
    expect(seated.s.ride).toMatchObject({ id: BALLON, to: 'out', phase: 'seated', feast: false });
    expect(rides(seated.events).map((e) => e.what)).toEqual(['board']);
    expect(greeting(seated.s, w, r)).toBe(5); // Pünktchen sieht sie abfliegen
    const there = ride(seated.s, w);
    expect(there.s.ride).toBeUndefined();
    // sanft abheben und landen (`EASE`): etwas länger als die sichtbare Länge / Tempo
    const { all, base } = flightTicks(r);
    expect(there.ticks).toBe(all);
    expect(there.ticks).toBeGreaterThan(base);
    expect(r.ease).toBe(EASE);
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('lichtung');
    expect(cheb([there.s.player.x, there.s.player.y], r.stops.out)).toBeLessThanOrEqual(2);
    expect(there.s.docked?.[BALLON]).toBe('out');
    expect(stageOf(there.s.packs, BALLON)).toBe('bereit');
    expect(ridden(there.s.packs, BALLON)).toBe(true);
    expect(haltSight(ballon).done!(there.s)).toBe(true);
    const whats = rides(there.events).map((e) => e.what);
    expect(whats).toContain('go');
    expect(whats.at(-1)).toBe('alight');
    expect(whats).not.toContain('stop'); // ein Flug hält nie vor Tieren
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'lichtung')).toBe(true);
    // zurück: von der Lichtung in die Bucht; dort grüßt Pünktchen (seine Punkte leuchten nacheinander auf)
    const { s: back, dir: d2 } = nextTo(w, r.stops.out, there.s.packs);
    const home = ride(play(back, w, [{ type: 'move', dir: d2, fresh: true }]).s, w);
    expect(w.realm(home.s.player.x, home.s.player.y)).toBe('lava');
    expect(home.s.docked?.[BALLON]).toBe('home');
    expect(greeting(home.s, w, r)).toBe(0);
    const later = play(
      home.s,
      w,
      Array.from({ length: 5 * DOT_TICKS }, () => TICK),
    ).s;
    expect(greeting(later, w, r)).toBe(5);
    const alight = rides(home.events).find((e) => e.what === 'alight')!;
    expect(ballonFx(alight, home.s)?.score).toEqual(GREET);
    // geht die Figur weiter weg, ist Pünktchen nicht mehr dort
    expect(greeting({ ...later, player: { ...later.player, x: r.stops.home[0] + 9 } }, w, r)).toBeUndefined();
  });

  it('Pünktchen bleibt beim Abflug sitzen, bis der Ballon mehr als 6 Felder weg ist; bei der Landung ist er schon da', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    expect(greeting(s, w, r)).toBe(5); // vom ersten Besuch an
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    let saw = false;
    for (let i = 0; i < 400 && cur.ride; i++) {
      const res = step(cur, w, TICK, undefined, undefined, RULES);
      cur = res.state;
      if (!cur.ride) break;
      const near = cheb([cur.player.x, cur.player.y], r.stops.home) <= RIDE_PRELOAD;
      if (rides(res.events).some((e) => e.what === 'go')) expect(greeting(cur, w, r)).toBe(5); // sein „tschipp“
      if (cur.ride.phase === 'go' && near) saw = true;
      expect(greeting(cur, w, r)).toBe(near ? 5 : undefined);
    }
    expect(saw).toBe(true);
    // zurück: heranschwebend sitzt er schon da, seine Punkte noch aus
    const { s: back, dir: d2 } = nextTo(w, r.stops.out, cur.packs);
    cur = play(back, w, [{ type: 'move', dir: d2, fresh: true }]).s;
    let landing = false;
    for (let i = 0; i < 400 && cur.ride; i++) {
      cur = step(cur, w, TICK, undefined, undefined, RULES).state;
      if (!cur.ride) break;
      const near = cheb([cur.player.x, cur.player.y], r.stops.home) <= RIDE_PRELOAD;
      landing ||= near;
      expect(greeting(cur, w, r)).toBe(near ? 0 : undefined);
    }
    expect(landing).toBe(true);
  });

  it('in den ersten 2 s steigt ein Pfeil weg wieder aus; gelenkt wird nie', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const back = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
    const off = play(seated, w, [{ type: 'move', dir: back, fresh: true }]);
    expect(off.s.ride).toBeUndefined();
    expect(rides(off.events).map((e) => e.what)).toEqual(['leave']);
    expect(canStep(w, OPEN, s.player.x, s.player.y, off.s.player.x, off.s.player.y)).toBe(true);
  });
});

describe('Glutballon: Bild und Töne', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = ballonRoute(w)!;
  });
  afterAll(() => forgetWorlds());
  // Der Ballon und Pünktchen fliegen zur Lichtung, dort gilt „kein Rot“ weiter (auch nach #137)
  const red = (c: string | null | undefined) => {
    if (!c) return false;
    const [rr, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
    return rr > 0xc0 && g < 0x70 && b < 0x70;
  };
  const gold = (parts: readonly Part[]) => parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top);

  it('am Halt: Basaltkreise, Pünktchens Stein, goldener Korbrand bis zur ersten Fahrt; alles fein, nichts Rotes', () => {
    const { s } = nextTo(w, r.stops.home);
    const all = ballonBodies(s, w, AT);
    expect(all.filter((b) => b.id.startsWith('ballon:kreis')).map((b) => [b.x, b.y])).toEqual([
      r.stops.home,
      r.stops.out,
    ]);
    expect(all.find((b) => b.id === 'ballon:stein')).toMatchObject({ x: r.shed[0]![0], y: r.shed[0]![1] });
    // vom ersten Besuch an sitzt Pünktchen auf seinem Stein, alle fünf Punkte leuchten
    expect(all.find((b) => b.id === 'ballon:puenktchen')).toMatchObject({ key: 'ballon:puenktchen:5' });
    expect(greeting(nextTo(w, r.stops.out).s, w, r)).toBeUndefined(); // auf der Lichtung nicht
    const body = all.find((b) => b.id === BALLON_ID)!;
    expect([body.x, body.y]).toEqual(r.stops.home);
    expect(body.seat).toBeUndefined();
    expect(gold(body.parts)).toBe(true);
    for (const b of all)
      for (const p of b.parts) {
        if (!p[8]) expect(p[9]).toBeDefined(); // fein (Muster, Leuchten oder ausdrücklich ohne); Gesichtsteile wie bei `dress`
        expect(red(p[6]) || red(p[7])).toBe(false);
      }
    const after = { ...s, packs: { fahrt: { ballon: { stage: 'bereit', gefahren: true } } } };
    expect(gold(ballonBodies(after, w, AT).find((b) => b.id === BALLON_ID)!.parts)).toBe(false);
    // Lavator zu: nichts
    expect(ballonBodies({ ...s, openGates: ['eis'] }, w, AT)).toEqual([]);
  });

  it('unterwegs: die Figur im Korb, niedrig in der Luft, bei reduzierter Bewegung auf den Feldern; Glitzi auf dem Korbrand', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const puffed = ballonBodies(cur, w, AT).find((b) => b.id === BALLON_ID)!;
    expect(puffed.key.endsWith('10')).toBe(true); // „Puff“: die Hülle ist kurz praller (dahinter: keine Punkte des Ereignisses)
    cur = play(
      cur,
      w,
      Array.from({ length: 80 }, () => TICK),
    ).s;
    expect(cur.ride?.phase).toBe('go');
    const body = ballonBodies(cur, w, AT).find((b) => b.id === BALLON_ID)!;
    expect(body.seat).toBe(true);
    expect(body.aloft).toBe(true);
    const ground = w.cell(cur.player.x, cur.player.y).h;
    expect(body.z - ground).toBeGreaterThan(1);
    expect(body.z - ground).toBeLessThan(8); // niedrig
    expect(body.spare).toBeUndefined();
    const reduced = ballonBodies(cur, w, { ...AT, reduced: true }).find((b) => b.id === BALLON_ID)!;
    expect(Number.isInteger(reduced.x) && Number.isInteger(reduced.y)).toBe(true);
    // Glitzi fährt mit (`aboard`, aus den Regeln der Wolkenwelt): Platz auf dem Korbrand neben der Figur
    const glitzi = { ...cur.animals[0]!, id: 'drache', aboard: true as const, aloft: true as const };
    const perched = ballonBodies({ ...cur, animals: [glitzi] }, w, AT).find((b) => b.id === BALLON_ID)!;
    expect(perched.spare).toEqual(BALLON_PERCH);
    expect(BALLON_PERCH.r).toBeGreaterThan(0.2); // neben der Figur, auf dem Rand
  });

  it('Bild für Bild (Aufgabe 19): ohne Sprung, ohne Ecke und ohne Ruck, sanft abheben und landen, wiegt sich sacht', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    type Frame = { x: number; y: number; yaw: number; go: boolean };
    const frames: Frame[] = [];
    const still: { x: number; y: number }[] = []; // ohne Wiegen (`calm`): Stelle auf dem Bogen
    let calmBank = 0;
    for (let k = 0; k < 600 && cur.ride; k++) {
      for (const frac of [0, 0.5]) {
        const at = { ...AT, now: (cur.tick + frac) * 100, frac };
        const b = ballonBodies(cur, w, at).find((x) => x.id === BALLON_ID)!;
        frames.push({ x: b.x, y: b.y, yaw: b.yaw ?? NaN, go: cur.ride.phase === 'go' });
        const calm = ballonBodies(cur, w, { ...at, calm: true }).find((x) => x.id === BALLON_ID)!;
        calmBank = Math.max(calmBank, Math.abs(calm.bank ?? 0));
        if (cur.ride.phase === 'go') still.push(calm);
      }
      cur = play(cur, w, [TICK]).s;
    }
    expect(cur.ride).toBeUndefined();
    const flying = frames.filter((f) => f.go);
    expect(flying.length).toBeGreaterThan(300);
    const steps = flying.slice(1).map((f, i) => Math.hypot(f.x - flying[i]!.x, f.y - flying[i]!.y));
    const turns = flying
      .slice(1)
      .map((f, i) => Math.abs(Math.atan2(Math.sin(f.yaw - flying[i]!.yaw), Math.cos(f.yaw - flying[i]!.yaw))));
    const cruise = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)]!;
    // je Bild (50 ms) höchstens ein knappes halbes Feld, der Kurs höchstens knapp 6° (keine Ecke), kein Ruck im Tempo
    expect(Math.max(...steps)).toBeLessThan(0.45);
    expect(Math.max(...turns)).toBeLessThan(0.1);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(Math.max(...jerk)).toBeLessThan(0.08);
    // Reisetempo längs des Bogens wie Schlitten (6,6 bis 9 Felder je s) und Zug (bis 8)
    expect(cruise * 20).toBeGreaterThanOrEqual(6.6);
    expect(cruise * 20).toBeLessThanOrEqual(9);
    // nie zurück, auch nicht beim letzten, kürzeren Schritt auf den Halt: die Stelle auf dem Bogen (die nächste in der
    // Nähe der vorigen) wächst von Bild zu Bild
    const bend = bendOf(r)!;
    let at = 0;
    for (const f of still) {
      let [best, near] = [at, Infinity];
      for (let q = Math.max(0, at - 1); q <= Math.min(bend.curve.length, at + 1); q += 0.002) {
        const c = bend.curve.at(q);
        const d = Math.hypot(c.x - f.x, c.y - f.y);
        if (d < near) [best, near] = [q, d];
      }
      expect(near).toBeLessThan(0.01);
      expect(best).toBeGreaterThanOrEqual(at - 0.003);
      at = best;
    }
    expect(at).toBeGreaterThan(bend.curve.length - 0.3); // im letzten Takt unterwegs schon fast auf dem Halt
    // sanft abheben und landen: die ersten und letzten Bilder deutlich langsamer als unterwegs
    const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(mean(steps.slice(0, 6))).toBeLessThan(0.4 * cruise);
    expect(mean(steps.slice(-6))).toBeLessThan(0.4 * cruise);
    // bei „Kamera bewegen: aus“ wiegt er sich nicht (nur die Neigung in die Kurve bleibt aus)
    expect(calmBank).toBe(0);
  });

  it('Töne: „Puff“ in A2 und E3, Pünktchens Gruß in der Bucht, sonst ein Herz; „Gute Nacht“ in Sichtweite des Betts', () => {
    const ev = (what: RideEvent['what']): RideEvent => ({ type: 'ride', what, id: BALLON, x: 0, y: 0 });
    const s = nextTo(w, r.stops.out).s;
    expect(ballonFx(ev('board'), s)?.score).toEqual(puff());
    expect(puff().map((n) => n[0])).toEqual([110, 164.81]);
    expect(ballonFx(ev('nudge'), s)?.score).toEqual(puff());
    expect(ballonFx(ev('alight'), { ...s, docked: { ballon: 'out' } })?.heart).toBe(true);
    expect(ballonFx(ev('alight'), { ...s, docked: { ballon: 'home' } })?.score).toEqual(GREET);
    expect(ballonFx({ ...ev('board'), id: 'schlitten' }, s)).toBeUndefined();
    expect(view.rideFx?.(ev('board'), s)).toEqual(ballonFx(ev('board'), s));
    expect(PUENKTCHEN_COLORS.dot.every((c) => !red(c))).toBe(true);
    // Gute Nacht: schläft die Figur im Lichtungsbett und steht der Ballon in Sichtweite
    const bed = w.homes.lichtung.bed;
    const asleep: State = { ...s, sleeping: true, player: { x: bed[0], y: bed[1], dir: 's' } };
    const night = ballonGoodNight(asleep, w);
    expect(night).toEqual(cheb(r.stops.out, bed) <= 20 ? { id: BALLON, score: BALLON_NIGHT } : undefined);
    expect(ballonGoodNight({ ...asleep, sleeping: false }, w)).toBeUndefined();
    // nach „Gute Nacht“ glimmt der Glutstein nicht mehr (eine eigene Variante ohne Leuchten)
    const lit = ballonBodies(asleep, w, AT).find((b) => b.id === BALLON_ID)!;
    const dark = ballonBodies(asleep, w, { ...AT, asleep: [BALLON] }).find((b) => b.id === BALLON_ID)!;
    expect(dark.key).not.toBe(lit.key);
    expect(dark.parts.filter((p) => p[9]?.halo).length).toBeLessThan(lit.parts.filter((p) => p[9]?.halo).length);
  });
});

describe('Glutballon: Boden unter dem Korb (#137 Aufgabe 1)', () => {
  /** So viel (Felder) ändert sich seine Höhe höchstens von Bild zu Bild */
  const HOP = 0.64;
  /** Kleine Welt aus Feldern: x < 0 Basalt auf `hi`, sonst Lava (Feld 0, im Bild `LAVA_TOP`) */
  const tiny = (hi: number) =>
    ({
      cell: (x: number) => (x < 0 ? { ground: 'basalt', h: hi } : { ground: 'lava', h: 0 }),
    }) as unknown as World;

  it('über Lava zählt die Lava, wie sie im Bild liegt, nicht ihr Feld (0)', () => {
    const floor = floorOf(tiny(1), OPEN);
    expect(floor(3, 0)).toBe(LAVA_TOP);
    expect(floorAt(floor, 3, 0)).toBe(LAVA_TOP);
    expect(floorAt(floor, 3.4, 0.3)).toBe(LAVA_TOP);
  });

  it('über einer Stufe zählt die höhere Seite, nie ein Mittel; mitten im Feld nur dieses', () => {
    const floor = floorOf(tiny(3), OPEN);
    // halb über der Stufe (Korb 0,7 breit, seine Mitte bei x + 0,5): ganz auf der Höhe des Basalts
    expect(floorAt(floor, -0.5, 0)).toBe(3);
    expect(floorAt(floor, -0.2, 0)).toBe(3);
    expect(floorAt(floor, -0.16, 0)).toBe(3); // der Rand reicht noch über die Stufe
    // mitten auf dem Lavafeld neben der Stufe und knapp davor: nur die Lava
    expect(floorAt(floor, 0, 0)).toBe(LAVA_TOP);
    expect(floorAt(floor, -0.14, 0)).toBe(LAVA_TOP);
    // wiegt er sich, ist er um so viel breiter
    expect(floorAt(floor, -0.14, 0, 0.06)).toBe(3);
  });

  it.each([1, 42])(
    'Seed %i, hin und zurück: Bild für Bild ohne Sprung in der Höhe, landet so hoch, wie er am Halt steht',
    (seed) => {
      const w = worldFor(seed);
      const r = ballonRoute(w)!;
      for (const seat of [r.stops.home, r.stops.out]) {
        const { s, dir } = nextTo(w, seat);
        let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
        const zs: number[] = [];
        for (let k = 0; k < 600 && cur.ride; k++) {
          for (const frac of [0, 0.5]) {
            const at = { ...AT, now: (cur.tick + frac) * 100, frac, calm: true };
            zs.push(ballonBodies(cur, w, at).find((x) => x.id === BALLON_ID)!.z);
          }
          cur = play(cur, w, [TICK]).s;
        }
        expect(cur.ride).toBeUndefined();
        const parkedZ = ballonBodies(cur, w, { ...AT, calm: true }).find((x) => x.id === BALLON_ID)!.z;
        const jumps = zs.slice(1).map((z, i) => Math.abs(z - zs[i]!));
        // je Bild (50 ms) höchstens `HOP`: so schnell sinkt er hinter einer Stufe vor dem Halt (gemessen 0,58 + 10 %),
        // unterwegs steigt und sinkt er nur etwa 0,25
        expect(Math.max(...jumps), `Seed ${seed}: Sprung in der Höhe`).toBeLessThan(HOP);
        expect(zs.at(-1)!, `Seed ${seed}: landet nicht so hoch, wie er steht`).toBeCloseTo(parkedZ, 5);
      }
    },
  );
});

describe('Glutballon: Festfahrt (Aufgabe 10)', () => {
  const lava = REGIONS.find((r) => r.id === 'lava')!;
  /** Von jeder Art der Lava-Welt eines zu Hause: die Leiste ist voll */
  const FULL = lava.animals.map(({ species }) => ({ id: animalId('lava', species), species }));
  afterEach(() => forgetFest());

  it('fällig mit voller Lava-Leiste bis zur Stufe `fest`; vorher, danach und ohne volle Leiste nicht', () => {
    const bereit = { fahrt: { ballon: { stage: 'bereit', gefahren: true } } };
    expect(feastDue({ packs: bereit, garden: FULL })).toBe(true);
    expect(feastDue({ packs: {}, garden: FULL })).toBe(true); // auch ohne erste Fahrt
    expect(feastDue({ packs: bereit, garden: FULL.slice(1) })).toBe(false);
    // die Lavaschwimmer kommen nie mit nach Hause (#137 Aufgabe 5): voll ist die Leiste schon mit den Wesen an Land
    const land = FULL.filter((a) => !(LAVA_SWIMMERS as readonly string[]).includes(a.species));
    expect(land).toHaveLength(6);
    expect(feastDue({ packs: bereit, garden: land })).toBe(true);
    expect(feastDue({ packs: bereit, garden: land.slice(1) })).toBe(false);
    expect(feastDue({ packs: { fahrt: { ballon: { stage: 'fest' } } }, garden: FULL })).toBe(false);
  });

  it.each(SEEDS.slice(0, 6))(
    'Seed %i: Runde über der Lichtung um den Basaltkreis, dieselben Halte, nie über eine Platte',
    (seed) => {
      const w = worldFor(seed);
      const r = ballonRoute(w)!;
      const f = feastRoute(w)!;
      expect(f).toBeDefined();
      expect(f.stops).toEqual(r.stops);
      expect(f.air).toBe(true);
      expect(f.path.length).toBeGreaterThan(r.path.length + 3 * LOOP_R);
      expect(f.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
      // die Runde: um den Halt herum, auf allen vier Seiten etwa `LOOP_R` weit
      const [sx, sy] = r.stops.out;
      const far = f.path.filter(([x, y]) => Math.max(Math.abs(x - sx), Math.abs(y - sy)) === LOOP_R);
      expect(new Set(far.map(([x, y]) => `${Math.sign(x - sx)},${Math.sign(y - sy)}`)).size).toBeGreaterThanOrEqual(4);
      // auch die Runde und die Spirale ohne Ecke (Aufgabe 19); nur die Spirale wird zum Halt hin enger, beim Landen
      // fährt er dort aber schon langsam (`EASE`)
      expectSmooth(f, 0.8);
    },
  );

  it('aus der Bucht mit voller Leiste: die Festfahrt (Runde), am Ziel Stufe `fest`, die Fahrzeuge tuten, fünf Dampfwölkchen', () => {
    const w = worldFor(1);
    const r = ballonRoute(w)!;
    const home = stopsOf(r).home.seat;
    const { s, dir } = nextTo(w, home, { fahrt: { ballon: { stage: 'bereit', gefahren: true } } });
    const full = { ...s, garden: FULL };
    expect(ballon.route(w, full)).toBe(feastRoute(w));
    const [ox, oy] = stopsOf(r).out.seat;
    const onLichtung: State = { ...full, player: { ...full.player, x: ox, y: oy } };
    expect(ballon.route(w, onLichtung)).toBe(r); // auf der Lichtung: die gewohnte Strecke
    const seated = play(full, w, [{ type: 'move', dir, fresh: true }]);
    expect(seated.s.ride).toMatchObject({ id: BALLON, feast: true, to: 'out' });
    const there = ride(seated.s, w, 600);
    expect(there.s.ride).toBeUndefined();
    expect(stageOf(there.s.packs, BALLON)).toBe('fest');
    const feast = rides(there.events).find((e) => e.what === 'feast')!;
    expect(feast).toBeDefined();
    const fx = ballonFx(feast, there.s)!;
    expect(fx.heart).toBe(true);
    const heard = fx.score.map((t) => t[0]);
    expect(heard).toEqual(expect.arrayContaining([...TOPF_SPEC.signal])); // das Topfboot tutet mit (immer da)
    expect(Math.max(...fx.score.map((t) => t[5]))).toBeLessThanOrEqual(6.5);
    // fünf Dampfwölkchen an der Plattenreihe nacheinander, bei reduzierter Bewegung keine
    const puffsAt = (dt: number, reduced = false) =>
      festBodies({ ...there.s, tick: there.s.tick + dt }, w, { ...AT, reduced }).length;
    expect(puffsAt(0)).toBe(1);
    expect(puffsAt((FEST_PUFFS - 1) * FEST_GAP)).toBe(FEST_PUFFS);
    expect(puffsAt((FEST_PUFFS - 1) * FEST_GAP + FEST_RISE + 1)).toBe(0);
    expect(puffsAt(FEST_GAP, true)).toBe(0);
    // die nächste Heimfahrt ist kein Fest mehr
    expect(feastDue(there.s)).toBe(false);
  });
});
