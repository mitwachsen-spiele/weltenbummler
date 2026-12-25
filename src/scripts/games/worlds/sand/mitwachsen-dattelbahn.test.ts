// Die Dattelbahn, die Rundfahrt der Wüstenwelt (#217 Aufgabe 8): Eintrag (Schleife mit Halten, vom ersten Besuch an,
// Glitzi auf dem Sonnendach der Lok, Tempo wie Funkel, keine feste Dauer, eigenes Signal), Grundriss (Runde durch die
// Wegpunkte auf dem gemeinsamen Bogen-Modul, Halbmesser mindestens 3, nur über begehbaren Boden ohne Ding, die drei Sitze
// je auf einem geraden Stück neben der Bohle ihres Halts, an Palmenhain, Kamm der singenden Düne und Vorplatz vorbei, nie
// ins Zuhause), Lage in jeder Welt (Gleis auf jedem Feld der Runde, drei Halte, alles zu Fuß erreichbar: jedes Feld,
// Zeltbett, Mündung, Rutsche, Vorplatz und Türnische, jede Bohle), fahren mit der echten Fahr-Engine (an jedem Halt
// einsteigen, an jedem anderen 3 s stehen, am Halt aussteigen, leer herbei mit der Glocke nur, wenn das Kind dort wartet),
// Glitzi (oben auf dem Sonnendach, auch am Halt unterwegs), die singende Düne aus der Bahn höchstens einmal je Spieltag,
// Bild für Bild geschmeidig über die Halte hinweg (glatte Uhr wie die Spielseite, Grenzen des Bogen-Guards), Bild (Lok
// und zwei geschlossene Bankwagen, Bohlengleis auf dem Bogen, kein Rot, Gold nur am Tritt bis zur ersten Fahrt) und Töne
// (pentatonisch, die Glocke nie bei jedem Halt). Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`).
// Ganze Welten: Seeds 1–20 im tiefen Lauf (alle vier Lagen des Tors), dazu 140, 320 und 628 (die Wüste neben dem Gang).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { BAHN_COLORS, BAHN_TRACK, bahnParts } from '../../../../data/games/worlds/sand/mitwachsen-dattelbahn-model';
import { ROUND, tightest } from '../../../../lib/games/bend';
import { cellsAlong, roundPath } from '../../../../lib/games/curve';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { HALT_APART, haltsOf, loopOk } from '../../mitwachsen-ride-kit';
import { ridden, withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { FAHRT_PACK, SAND_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { DUNE_NOTE, doorSpots, sandPlan, walkable } from './mitwachsen-sand';
import { forgetOrte } from './mitwachsen-sand-orte';
import { sandField, slideCells } from './mitwachsen-sand-rutsche';
import {
  BAHN_EASE,
  BAHN_HALTS,
  BAHN_SPEC,
  DATTELBAHN,
  bahnRoute,
  bahnStops,
  dattelbahn,
} from './mitwachsen-dattelbahn';
import { bahnLaid } from './mitwachsen-dattelbahn-place';
import {
  BAHN_GAUGE,
  BAHN_ID,
  BELL,
  JUMP,
  bahnBodies,
  bahnFx,
  bahnRails,
  bahnScores,
  trackOf,
} from './mitwachsen-dattelbahn-look';
import { TINY } from '../../mitwachsen-fine-chunk-3d';
import { view } from './view-2d';
import { view3d } from './view-3d';
import { pack } from '.';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/** Seeds 1–20 im tiefen Lauf, sonst je eine Lage des Tors; dazu 140, 320 und 628 (die Wüste neben dem Gang) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3, 4]), 140, 320, 628])];
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
/** Gemessene Länge der Runde (Felder, über die die Figur in den Regeln fährt): in jeder Lage gleich */
const CELLS = 172;

/** Die Runde im Grundriss [quer, nach Norden] (ohne Welt): Bogen und Felder darunter */
const planLaid = () => {
  const curve = roundPath(SAND.bahn.loop, SAND.bahn.bend);
  return { curve, ...cellsAlong(curve) };
};

describe('Dattelbahn: Eintrag', () => {
  it('eine Schleife mit Halten in der Wüste, vom ersten Besuch an, Glitzi auf dem Sonnendach; Tempo wie Funkel, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket; Glitzi lockt bis zur ersten Fahrt', () => {
    expect(BAHN_SPEC).toMatchObject({ id: DATTELBAHN, gate: 'sand', loop: true, always: true, perch: true, pace: 0.8 });
    expect(BAHN_SPEC.pace).toBe(RIDES.find((r) => r.id === 'grube')!.pace);
    expect(BAHN_SPEC.ticks[0]).toBeLessThanOrEqual(20); // keine feste Dauer, die das Tempo erzwingt
    expect(
      BAHN_SPEC.out ?? BAHN_SPEC.pennant ?? BAHN_SPEC.slide ?? BAHN_SPEC.ferry ?? BAHN_SPEC.tunnel,
    ).toBeUndefined();
    expect(BAHN_SPEC.signal).toEqual([392, 523.25, 659.25]); // G4 → C5 → E5
    expect(BAHN_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toEqual(['segler', 'duenenrutsche', DATTELBAHN]); // seit Aufgabe 9 der Sandsegler
    expect(pack.rules?.more).toContain(dattelbahn);
    expect(pack.sights!.map((x) => x.id)).toContain(`halt:${DATTELBAHN}`);
    expect('ready' in dattelbahn).toBe(false); // immer da (`RideSpec.always`), niemand bringt sie
  });
});

describe('Dattelbahn: Grundriss', () => {
  const plan = sandPlan();
  const { curve, path } = planLaid();
  const at = (p: readonly number[]) => plan.get(`${p[0]},${p[1]}`);

  it(`eine geschlossene Runde von ${CELLS} Feldern auf dem gemeinsamen Bogen-Modul, Halbmesser mindestens 3, ohne sich zu kreuzen`, () => {
    expect(path.length - 1).toBe(CELLS);
    expect(key(path[0]!)).toBe(key(path.at(-1)!));
    expect(key(path[0]!)).toBe(key(SAND.bahn.seats.oase));
    expect(SAND.bahn.bend).toBeGreaterThanOrEqual(ROUND);
    expect(tightest(curve)).toBeGreaterThanOrEqual(ROUND - 0.05);
    // ohne Knick am Halt der Oase: Sie fährt dort ab, wohin sie ankommt
    const turn = Math.abs(curve.at(curve.length - 1e-6).yaw - curve.at(0).yaw);
    expect(Math.min(turn, 2 * Math.PI - turn)).toBeLessThan(0.01);
    expect(new Set(path.slice(0, -1).map(key)).size).toBe(path.length - 1); // kein Feld zweimal: keine Kreuzung
  });

  it('nur über begehbaren Boden ohne Ding (Sand, Weg, Düne, Pflaster), nie ins Zuhause, nie auf Rutsche, Wasser, Pyramide oder Feuerschale', () => {
    const bad = path.filter((p) => !walkable(at(p)) || Math.hypot(p[0] - SAND.bed[0], p[1] - SAND.bed[1]) <= SAND.home);
    expect(bad.map(key)).toEqual([]);
  });

  it('drei Halte der Reihe nach (Oase, Rutsche, Vorplatz): Sitz auf einem geraden Stück gleich neben der Bohle, je mindestens 8 Felder auseinander', () => {
    const idx = BAHN_HALTS.map((h) => path.findIndex((p) => key(p) === key(SAND.bahn.seats[h])));
    expect(idx[0]).toBe(0);
    expect(idx.every((i, k) => k === 0 || i > idx[k - 1]!)).toBe(true);
    for (let k = 1; k <= idx.length; k++) {
      const [a, b] = [idx[k - 1]!, idx[k] ?? path.length - 1];
      expect(b - a).toBeGreaterThanOrEqual(HALT_APART);
    }
    for (const h of BAHN_HALTS) {
      const seat = SAND.bahn.seats[h];
      const board = SAND.stops[h];
      expect(Math.abs(seat[0] - board[0]) + Math.abs(seat[1] - board[1])).toBe(1); // die Bohle gleich daneben
      expect(at(board)?.halt).toBe(BAHN_HALTS.indexOf(h));
      expect(path.some((p) => key(p) === key(board))).toBe(false); // die Bohle liegt nicht auf dem Gleis
      // gerades Stück: Lok und hinterer Wagen stehen in einer Linie mit dem Sitz
      const i = path.findIndex((p) => key(p) === key(seat));
      const [prev, next] = [path[(i - 1 + CELLS) % CELLS]!, path[i + 1]!];
      expect(prev[0] + next[0] - 2 * seat[0]).toBe(0);
      expect(prev[1] + next[1] - 2 * seat[1]).toBe(0);
    }
  });

  it('Höhepunkte: durch den Palmenhain, über den Kamm der singenden Düne, über den Pyramiden-Vorplatz', () => {
    const palms = SAND.oasis.palms;
    expect(path.some((p) => palms.some((q) => cheb(p, q) <= 3))).toBe(true);
    expect(path.filter((p) => at(p)?.note === DUNE_NOTE.kamm).length).toBeGreaterThanOrEqual(3);
    expect(path.filter((p) => at(p)?.kind === 'plaza').length).toBeGreaterThanOrEqual(15);
    expect(at(SAND.bahn.seats.vorplatz)?.kind).toBe('plaza');
  });
});

describe.each(SEEDS)('Dattelbahn in der Welt, Seed %i', (seed) => {
  it('das Gleis liegt auf jedem Feld der Runde, drei Halte neben ihren Bohlen, Form einer Schleife mit Halten', () => {
    const w = sandWorld(seed);
    const r = bahnRoute(w)!;
    expect(r).toBeDefined();
    expect(r.path.length - 1).toBe(CELLS);
    expect(loopOk(r)).toBe(true);
    expect(r.path.every((p) => w.cell(...p).ride === DATTELBAHN && w.realm(...p) === 'sand')).toBe(true);
    const stops = bahnStops(w);
    expect(stops.map((s) => s.halt)).toEqual([...BAHN_HALTS]);
    expect(haltsOf(r)).toEqual(stops.map((s) => s.at));
    for (const s of stops) {
      expect(key(r.path[s.at]!)).toBe(key(s.seat));
      expect(w.cell(...s.board).deco).toBe('dattelhalt');
      expect(cheb(s.seat, s.board)).toBe(1);
    }
    expect(r.seats.home.length).toBeGreaterThanOrEqual(4);
    expect(r.seats.home.some((p) => r.on.has(key(p)))).toBe(false);
    expect(BAHN_EASE).toBeGreaterThan(0);
  });

  it('nichts wird abgeschnitten: Vom Zeltbett erreicht man zu Fuß jedes Feld, auf dem man steht, samt Gleis, Bohlen, Mündung, Rutsche, Vorplatz und Türnische', () => {
    const w = sandWorld(seed);
    const r = bahnRoute(w)!;
    const reach = new Set(reachable(w, ['sand'], w.homes.sand.wake[0]!).map(key));
    const field = sandField(w)!;
    const stand: string[] = [];
    for (const c of sandPlan().values()) {
      const p = field(c.u, c.v);
      const cell = w.cell(...p);
      if (walkable(c) && !cell.solid && w.realm(...p) === 'sand') stand.push(key(p));
    }
    expect(stand.filter((k) => !reach.has(k))).toEqual([]);
    expect(r.path.filter((p) => !reach.has(key(p))).map(key)).toEqual([]);
    expect(bahnStops(w).filter((s) => !reach.has(key(s.board)))).toEqual([]);
    expect(reach.has(key(slideCells(w)[0]!))).toBe(true); // Startplatz der Rutsche
    expect(doorSpots().every(([u, v]) => reach.has(key(field(u, v))))).toBe(true);
    expect(reach.has(key(field(...SAND.arrival.from)))).toBe(true); // die Mündung
  });
});

// ── Fahren (Hilfen für die singende Düne; das Fahren selbst prüft der Kern, mitwachsen-dattelbahn.test.ts) ─────────────────────────────────────────────────────────────────────────────

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[], rules = RULES): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, rules);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Richtung von `a` zum Nachbarfeld `b` */
const toward = (a: readonly number[], b: readonly number[]) =>
  b[0]! > a[0]! ? ('e' as const) : b[0]! < a[0]! ? ('w' as const) : b[1]! > a[1]! ? ('s' as const) : ('n' as const);

/** Wach mitten am Tag in der Wüste, beim ersten Besuch, die Figur auf der Bohle des Halts `h`, ohne Tiere */
function onBoard(w: World, h: (typeof BAHN_HALTS)[number], s0 = initialState(w)): State {
  const stop = bahnStops(w).find((s) => s.halt === h)!;
  const dir = toward(stop.board, stop.seat);
  return {
    ...s0,
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    animals: [],
    player: { x: stop.board[0], y: stop.board[1], dir },
  };
}

/** So lange warten (Takte), bis `done` gilt; höchstens `limit` */
function until(cur: Run, w: World, done: (s: State) => boolean, limit = 3000): Run {
  const events = [...cur.events];
  let s = cur.s;
  for (let i = 0; i < limit && !done(s); i++) {
    const r = run(s, w, [TICK]);
    s = r.s;
    events.push(...r.events);
  }
  return { s, events };
}

// ── Die singende Düne aus der Bahn ────────────────────────────────────────────────────────────────────────────────────

describe('Dattelbahn: die singende Düne summt aus der Bahn höchstens einmal je Spieltag', () => {
  it('über den Kamm tanzen die Körner jedes Mal; summen nur einmal am Tag, am nächsten Tag wieder', () => {
    forgetOrte();
    const w = sandWorld(1);
    const lap = (s: State) => {
      let cur = run(s, w, [{ type: 'move', dir: s.player.dir, fresh: true }]);
      cur = until(cur, w, (x) => !x.ride, 4000);
      return {
        s: cur.s,
        hums: cur.events.flatMap((e) => (e.type === 'sandort' && e.ort === 'duene' ? [e.n ?? 0] : [])),
      };
    };
    const first = lap(onBoard(w, 'oase'));
    expect(first.hums.length).toBeGreaterThanOrEqual(1);
    expect(first.hums.filter((n) => n === 1).length).toBe(1);
    const back = onBoard(w, 'oase', first.s);
    const second = lap({ ...back, tick: first.s.tick + 400 });
    expect(second.hums.length).toBeGreaterThanOrEqual(1);
    expect(second.hums.filter((n) => n === 1).length).toBe(0); // derselbe Tag: still
    const third = lap({ ...onBoard(w, 'oase', second.s), tick: second.s.tick + 400, day: second.s.day + 1 });
    expect(third.hums.filter((n) => n === 1).length).toBe(1); // ein neuer Tag
    forgetOrte();
  });
});

// ── Bild und Töne ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** Ein Farbton ist rot (Rot deutlich über Grün und Blau) */
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  return r - Math.max(g, b) >= 90;
};

describe('Dattelbahn: Bild', () => {
  it('am Halt: Lok und zwei Bankwagen hintereinander auf dem Gleis, der goldene Tritt nur bis zur ersten Fahrt; dieselben Körper in 2D und 3D', () => {
    const w = sandWorld(1);
    const r = bahnRoute(w)!;
    const s = onBoard(w, 'oase');
    const bodies = bahnBodies(s, w, AT);
    expect(bodies.map((b) => b.id)).toEqual([`${BAHN_ID}:loco`, `${BAHN_ID}:seat`, `${BAHN_ID}:rear`]);
    const [loco, seat, rear] = bodies as [(typeof bodies)[number], (typeof bodies)[number], (typeof bodies)[number]];
    expect(Math.hypot(seat.x - r.path[0]![0], seat.y - r.path[0]![1])).toBeLessThan(0.05);
    expect(Math.hypot(loco.x - seat.x, loco.y - seat.y)).toBeCloseTo(1, 1);
    expect(Math.hypot(rear.x - seat.x, rear.y - seat.y)).toBeCloseTo(1, 1);
    const gold = (b: (typeof bodies)[number]) => b.parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top);
    expect(gold(seat)).toBe(true);
    expect(gold(loco) || gold(rear)).toBe(false);
    const packs = withRiddenAlways({}, DATTELBAHN); // nach der ersten Fahrt
    expect(ridden(packs, DATTELBAHN)).toBe(true);
    expect(bahnBodies({ ...s, packs }, w, AT).some(gold)).toBe(false);
    expect(view.bodies!(s, w, AT).filter((b) => b.id.startsWith(BAHN_ID)).length).toBe(3);
    // an einem anderen Halt, an dem sie zuletzt hielt
    const v = bahnStops(w)[2]!;
    const there = bahnBodies({ ...s, stand: { [DATTELBAHN]: v.at } }, w, AT).find((b) => b.id === `${BAHN_ID}:seat`)!;
    expect(Math.hypot(there.x - v.seat[0], there.y - v.seat[1])).toBeLessThan(0.05);
    // bei reduzierter Bewegung steht sie am Halt genau dort
    const calm = bahnBodies({ ...s, stand: { [DATTELBAHN]: v.at } }, w, { ...AT, reduced: true });
    expect(calm.find((b) => b.id === `${BAHN_ID}:seat`)!.yaw).toBeUndefined();
  });

  it('während der Fahrt des Kinds: das Sonnendach über der Figur durchscheinend (Review der Wüste), Lok und zweiter Wagen gestreift wie bisher, am Halt wie bisher', () => {
    const w = sandWorld(1);
    let cur = run(onBoard(w, 'oase'), w, [{ type: 'move', dir: onBoard(w, 'oase').player.dir, fresh: true }]);
    cur = until(cur, w, (x) => !!x.ride && x.ride.pos > 6);
    const bodies = bahnBodies(cur.s, w, AT);
    expect(bodies.map((b) => b.id)).toEqual([
      `${BAHN_ID}:loco`,
      `${BAHN_ID}:seat`,
      `${BAHN_ID}:seat:dach`,
      `${BAHN_ID}:rear`,
    ]);
    const roofCols = new Set<string>([...BAHN_COLORS.cream, ...BAHN_COLORS.apricot]);
    const onTop = (b: (typeof bodies)[number]) => b.parts.some((p) => roofCols.has(p[6]) && p[2] >= 0.79);
    const car = bodies.find((b) => b.id === `${BAHN_ID}:seat`)!;
    const roof = bodies.find((b) => b.id === `${BAHN_ID}:seat:dach`)!;
    expect(roof.sheer).toBe(true);
    expect(roof.veil).toBeUndefined(); // so durchscheinend wie das Zeltdach, kein Schleier
    expect(roof.foot).toBe(0);
    expect(roof.seat).toBeUndefined();
    expect([roof.x, roof.y, roof.z, roof.yaw]).toEqual([car.x, car.y, car.z, car.yaw]);
    // das ganze Dach (vorher in der Mitte offen): nur Bahnen in Creme und Apricot, ganz oben; der Wagen selbst ohne sie
    expect(roof.parts.length).toBe(5);
    expect(roof.parts.every((p) => roofCols.has(p[6]) && p[2] >= 0.79)).toBe(true);
    expect(onTop(car)).toBe(false);
    expect(car.seat).toBe(true);
    // Lok und zweiter Bankwagen: festes, gestreiftes Dach wie am Halt, nichts durchscheinend
    for (const kind of ['loco', 'rear'] as const) {
      const b = bodies.find((x) => x.id === `${BAHN_ID}:${kind}`)!;
      expect(b.sheer).toBeUndefined();
      expect(onTop(b)).toBe(true);
    }
    // am Halt ohne Kind: wie bisher drei Körper mit festem Dach
    const after = until(cur, w, (x) => !x.ride, 4000);
    const still = bahnBodies(after.s, w, AT);
    expect(still.map((b) => b.id)).toEqual([`${BAHN_ID}:loco`, `${BAHN_ID}:seat`, `${BAHN_ID}:rear`]);
    expect(still.some((b) => b.sheer)).toBe(false);
    expect(still.every(onTop)).toBe(true);
  });

  it('Modell: geschlossene Bankwagen mit Lehne und Sonnendach, Lok mit Kessel; kein Rot, Gold nur am Tritt', () => {
    const colours = (parts: ReturnType<typeof bahnParts>) =>
      parts.flatMap((p) => [p[6], p[7]]).filter((c): c is string => !!c);
    for (const look of [{ kind: 'loco' }, { kind: 'seat', rider: true }, { kind: 'rear' }] as const) {
      const cols = colours(bahnParts(look));
      expect(cols.filter(red)).toEqual([]);
      expect(cols.filter((c) => c === GOLD.side || c === GOLD.top)).toEqual([]);
    }
    // ringsum geschlossen: Die Wand des Bankwagens umschließt die ganze Länge und Breite bis über den Boden der Bank
    const wall = bahnParts({ kind: 'rear' }).find((p) => p[6] === BAHN_COLORS.body[0] && p[3] > 0.8 && p[4] > 0.6);
    expect(wall).toBeDefined();
    expect(wall![2] + wall![5]).toBeGreaterThanOrEqual(0.44);
    expect([...BAHN_TRACK.plank, ...BAHN_TRACK.rail].filter(red)).toEqual([]);
  });

  it('Bohlengleis auf jedem Feld der Runde, genau auf dem Bogen, in 2D und 3D dasselbe; sonst nirgends', () => {
    const w = sandWorld(1);
    const r = bahnRoute(w)!;
    const track = trackOf(w);
    expect(
      r.path
        .slice(0, -1)
        .filter((p) => !(track.get(key(p))?.length ?? 0))
        .map(key),
    ).toEqual([]);
    expect(view.rails).toBe(bahnRails);
    expect(view3d.rails).toBe(bahnRails);
    const [x, y] = r.path[5]!;
    expect(bahnRails(w.cell(x, y), x, y, { packs: {}, reduced: false }, w)).toBe(track.get(key([x, y])));
    const off = bahnStops(w)[0]!.board;
    expect(bahnRails(w.cell(...off), off[0], off[1], { packs: {}, reduced: false }, w)).toBeNull();
    // die Bahn liegt in jeder Lage gleich: dieselbe Zahl Bohlen und Leisten
    expect([...track.values()].flat().length).toBeGreaterThan(CELLS * 3);
    expect(bahnLaid(sandField(w)!).path.length - 1).toBe(CELLS);
    // Bohlen dicht an dicht: Die Fuge zwischen zwei Bohlen ist schmal (auf dem Geraden höchstens ein Zehntel ihres
    // Abstands), so liest man in 3D auch im Bogen und von weitem Bohlen, keine Schwellen mit Lücken
    const { depth, every } = BAHN_GAUGE.sleeper;
    expect(every - depth).toBeLessThanOrEqual(every / 10);
    // flach wie die Schwellen der Grubenbahn: kein eigener Schattenwurf (`TINY`), ohne Maserung (das kostete in 3D
    // Bilder, docs/games/wuestenwelt.md „Bildrate“)
    for (const b of [...track.values()].flat()) {
      expect(b[10]!.h).toBeLessThan(TINY);
      expect(b[9]?.skin).toBeUndefined();
    }
  });
});

describe('Dattelbahn: Töne', () => {
  it('alle pentatonisch und leise; am Halt unterwegs still, die Glocke nur leer am Halt, an dem das Kind wartet', () => {
    const near = { ride: undefined, player: { x: 0, y: 1 } } as unknown as State;
    const whats: RideEvent['what'][] = [
      'nudge',
      'board',
      'go',
      'wave',
      'stop',
      'arrive',
      'alight',
      'leave',
      'halt',
      'onward',
      'snore',
      'shoo',
    ];
    for (const what of whats)
      for (const ring of [false, true]) {
        const e: RideEvent = { type: 'ride', what, id: DATTELBAHN, x: 0, y: 0, ...(ring && { ring: true as const }) };
        const score = bahnFx(e, near)?.score ?? [];
        expect(score.every((t) => penta(t[0]) && t[3] <= 0.06)).toBe(true);
      }
    expect(bahnScores({ type: 'ride', what: 'onward', id: DATTELBAHN, x: 0, y: 0 }, near)).toEqual([]);
    expect(bahnFx({ type: 'ride', what: 'go', id: 'grube', x: 0, y: 0 })).toBeUndefined();
    expect(BELL.length).toBe(1);
    expect(BELL[0]![0]).toBe(392); // G4
    expect(JUMP).toBeGreaterThan(0);
  });
});
