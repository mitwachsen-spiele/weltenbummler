// Schleife mit Halten (#217 Aufgabe 7, mitwachsen-ride-halts.ts): an einer Runde aus dem Test mit drei Halten die Regeln
// (einsteigen an jedem Halt, an jedem anderen kurz halten, aussteigen an jedem Halt, über das Ende der Runde, leer
// herbeifahren, per Antippen unterwegs), ein Halt allein wie bisher, die Probe. Das Bild an der echten Runde der
// Schneeraupe prüft src/scripts/games/mitwachsen-ride-halts.test.ts.
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import type { LoopSpec } from '../../../../data/games/mitwachsen-rides';
import { CRAWL } from '../../../../lib/games/ramp';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { DEPART, haltAt, haltsOf, loopOk, parked, standOf, stopsOf } from '../../mitwachsen-ride-kit';
import type { MoveCmd, RideRoute, Vehicle } from '../../mitwachsen-rider';
import { initialState, type State } from '../../mitwachsen-state';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { bareOf } from '../../test-worlds';
import { rides } from './mitwachsen-ride';
import { HALT_HOLD, haltEase } from './mitwachsen-ride-halts';
import { haltProbe, haltsFor, withHalts } from './mitwachsen-ride-probe';

/** Die erste Welt ohne Pakete (Seeds 1, 2, …) mit einem ebenen Platz für die Runde aus dem Test */
let W = bareOf(1);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const LOOP: LoopSpec = {
  id: 'grube',
  gate: 'hoehle',
  ticks: [20, 450],
  pace: 0.8,
  signal: [587.33, 880],
  color: '#2f8f8a',
  always: true,
  loop: true,
};

/** Ein ebener Platz nahe dem Bett der Lichtung für ein Rechteck von `w` × `h` Feldern samt Rand */
function flatSpot(w: number, h: number, W = bareOf(1)): Point | undefined {
  const [bx, by] = W.homes.lichtung.bed;
  const flat = (x0: number, y0: number) => {
    const h0 = standHeight(W, [], x0, y0);
    for (let y = y0 - 2; y <= y0 + h + 2; y++)
      for (let x = x0 - 2; x <= x0 + w + 2; x++) {
        const h = standHeight(W, [], x, y);
        if (h === null || h0 === null || Math.abs(h - h0) > 1 || W.cell(x, y).plate || W.cell(x, y).portal)
          return false;
        if ((x === bx && y === by) || W.realm(x, y) !== 'lichtung') return false;
      }
    return true;
  };
  for (let d = 3; d <= 80; d++)
    for (let y = by - d; y <= by + d; y++) for (let x = bx - d; x <= bx + d; x++) if (flat(x, y)) return [x, y];
  return undefined;
}

const [LW, LH] = [24, 6];
let spot = flatSpot(LW, LH);
for (let seed = 2; !spot && seed <= 40; seed++) spot = flatSpot(LW, LH, (W = bareOf(seed)));
if (!spot) throw new Error('kein ebener Platz');
const [X0, Y0] = spot;
/** Rechteck: oben nach Osten, rechts nach Süden, unten nach Westen, links nach Norden, zurück zum Sitz (60 Felder) */
const PATH: Point[] = [];
for (let x = X0; x < X0 + LW; x++) PATH.push([x, Y0]);
for (let y = Y0; y < Y0 + LH; y++) PATH.push([X0 + LW, y]);
for (let x = X0 + LW; x > X0; x--) PATH.push([x, Y0 + LH]);
for (let y = Y0 + LH; y >= Y0; y--) PATH.push([X0, y]);
const LEN = PATH.length - 1;
const SEAT = PATH[0]!;
const ONE: RideRoute = {
  path: PATH,
  stops: { home: SEAT, out: SEAT },
  shed: [],
  seats: { home: [[SEAT[0], SEAT[1] - 1]], out: [[SEAT[0], SEAT[1] - 1]] },
  on: new Set(PATH.map(key)),
  solo: true,
  loop: true,
  ease: 3,
};
/** Drei Halte: der erste am Sitz (0), dann bei 20 (oben rechts) und 40 (unten) */
const HALTS = [20, 40] as const;
const ROUTE: RideRoute = { ...ONE, halts: HALTS };
const GROUND: Vehicle = { spec: LOOP, route: () => ROUTE, laps: () => 3 };

/** Ein freies Feld neben dem Feld `i` der Runde (nicht auf ihr), von dem man hinüber und zurück kommt */
function beside(i: number): Point {
  const [x, y] = PATH[i]!;
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ] as const) {
    const p: Point = [x + dx, y + dy];
    if (!ROUTE.on.has(key(p)) && canStep(W, [], x, y, ...p) && canStep(W, [], ...p, x, y)) return p;
  }
  throw new Error(`kein Feld neben ${i}`);
}

function awake(at = 0): State {
  const s = initialState(W, {});
  const [x, y] = beside(at);
  return {
    ...s,
    sleeping: false,
    wokeAt: -100,
    tick: 100,
    player: { x, y, dir: 's' },
    animals: [],
    ...(at && { stand: { grube: at } }),
  };
}
type Log = RideEvent[];
const sink = (log: Log) => ({ push: (...e: unknown[]) => log.push(...(e as RideEvent[])) });
const TAP: MoveCmd = { type: 'move', dir: 's', fresh: true, tap: true, ride: 'grube' };
const whats = (log: Log) => log.map((e) => e.what);
const cheb = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Engine mit `v` (Takte, bis `done` gilt) */
function engine(v: Vehicle, w: World = W) {
  const r = rides([v]);
  const log: Log = [];
  return {
    log,
    tick(s: State, n = 1) {
      for (let i = 0; i < n; i++) {
        s.tick++;
        r.tick(s, w, sink(log));
      }
    },
    until(s: State, done: (s: State) => boolean, max = 4000) {
      for (let i = 0; i < max && !done(s); i++) {
        s.tick++;
        r.tick(s, w, sink(log));
      }
    },
    move: (s: State, cmd: MoveCmd) => r.move(s, w, cmd, sink(log)),
    blocks: (s: State, x: number, y: number) =>
      r.blocks(s, w, { ...awake().animals[0]!, mode: 'wander' } as never, x, y),
  };
}

/** Eine ganze Fahrt ab dem Halt `at`: Stände je Takt (über das Ende der Runde fortgezählt), Halte unterwegs, Ereignisse */
function ride(at: number, v = GROUND) {
  const e = engine(v);
  const s = awake(at);
  e.move(s, TAP);
  const board = { ...s.ride! };
  const steps: number[] = [];
  const stays: { at: number; ticks: number }[] = [];
  let [lap, last] = [0, s.ride!.pos];
  e.until(s, (x) => {
    const r = x.ride;
    if (!r) return true;
    if (r.pos < last - 1e-9) lap += LEN;
    last = r.pos;
    steps.push(lap + r.pos);
    if (r.stay) {
      const open = stays.at(-1);
      if (open?.at === r.stay.at) open.ticks++;
      else stays.push({ at: r.stay.at, ticks: 1 });
    }
    return false;
  });
  return { s, e, board, steps, stays };
}

describe('Schleife mit Halten: Form', () => {
  it('Halte ganz, aufsteigend, je mindestens HALT_APART auseinander und vom ersten; nur an einer Schleife', () => {
    expect(loopOk(ROUTE)).toBe(true);
    expect(haltsOf(ROUTE)).toEqual([0, 20, 40]);
    expect(haltsOf(ONE)).toEqual([0]);
    for (const halts of [[5], [20, 25], [20, 55], [40, 20], [20.5]])
      expect(loopOk({ ...ONE, halts }), String(halts)).toBe(false);
    expect(loopOk({ ...ONE, loop: undefined, halts: [20] })).toBe(false);
    expect(() => stopsOf({ ...ONE, halts: [3] })).toThrow();
    // je Halt ein Sitz auf der Runde, der erste ist der Halt von bisher
    expect(haltAt(ROUTE, 0)).toBe(stopsOf(ROUTE).home);
    expect(haltAt(ROUTE, 20)).toMatchObject({ seat: PATH[20], at: 20, end: 'home' });
  });

  it('Tiere meiden jeden Halt; sie steht am Halt, an dem sie zuletzt hielt (ohne Eintrag am ersten)', () => {
    const e = engine(GROUND);
    const s = awake();
    for (const h of haltsOf(ROUTE)) expect(e.blocks(s, ...PATH[h]!), String(h)).toBe(true);
    expect(e.blocks(s, ...PATH[10]!)).toBe(true); // die Strecke für umherlaufende Tiere wie bisher
    expect(e.blocks(s, ...beside(20))).toBe(false); // daneben nicht
    expect(parked(LOOP, ROUTE, s, W)?.seat).toEqual(SEAT);
    expect(parked(LOOP, ROUTE, { ...s, stand: { grube: 40 } }, W)?.seat).toEqual(PATH[40]);
    expect(standOf({}, 'grube')).toBe(0);
  });
});

describe('Schleife mit Halten: fahren', () => {
  it.each([0, 20, 40])(
    'einsteigen am Halt %i: einmal herum, an jedem anderen Halt kurz stehen, immer vorwärts, am selben Halt aussteigen',
    (at) => {
      const { s, e, board, steps, stays } = ride(at);
      expect(board).toMatchObject({ halt: at, pos: at, phase: 'seated' });
      expect(board.laps).toBeUndefined(); // eine Runde, ohne Wahl
      expect(!!board.wrap).toBe(at > 0); // ein späterer Halt: über das Ende der Runde
      // die anderen Halte der Reihe nach, der erste am Ende der Runde (60)
      const others = { 0: [20, 40], 20: [40, 60], 40: [60, 20] }[at]!;
      expect(stays.map((x) => x.at)).toEqual(others);
      expect(stays.map((x) => x.ticks)).toEqual(others.map(() => HALT_HOLD));
      expect(steps.every((p, i) => i === 0 || p >= steps[i - 1]! - 1e-9)).toBe(true);
      expect(steps.at(-1)).toBeCloseTo(at + LEN, 9); // genau einmal herum
      expect(s.ride).toBeUndefined();
      expect(cheb([s.player.x, s.player.y], PATH[at]!)).toBe(1); // neben dem Halt des Einsteigens
      expect(standOf(s, 'grube')).toBe(at);
      expect(whats(e.log).filter((w) => w === 'halt' || w === 'onward')).toEqual(
        others.flatMap(() => ['halt', 'onward']),
      );
      expect(whats(e.log)).not.toContain('lap'); // über das Ende der Runde ist keine neue Runde
    },
  );

  it('sanft in jeden Halt und sanft wieder an: am Halt kriecht sie, dazwischen volles Tempo', () => {
    const { steps, stays, board } = ride(0);
    const v = steps.slice(1).map((p, i) => p - steps[i]!);
    const full = Math.max(...v);
    expect(full).toBeCloseTo(board.speed, 1);
    const problems: string[] = [];
    for (const { at } of stays) {
      const i = steps.findIndex((p) => Math.abs(p - at) < 1e-9);
      const [before, after] = [v[i - 1]!, v.slice(i).find((x) => x > 1e-9)!];
      if (before > 2 * CRAWL * full) problems.push(`${at}: kommt mit ${before.toFixed(3)} an`);
      if (after > 2 * CRAWL * full) problems.push(`${at}: fährt mit ${after.toFixed(3)} an`);
    }
    expect(problems).toEqual([]);
    expect(haltEase({ v: GROUND, id: 'grube', r: ROUTE }, board)).toBeGreaterThan(ROUTE.ease!);
  });

  it('ein Halt allein: genau wie bisher (dieselben Stände und Ereignisse wie ohne `halts`)', () => {
    const trace = (r: RideRoute) => {
      const e = engine({ spec: LOOP, route: () => r });
      const s = awake();
      e.move(s, TAP);
      const out: string[] = [];
      e.until(s, (x) => {
        out.push(`${x.ride?.phase}:${x.ride?.pos}:${x.ride?.was}:${x.ride?.held}`);
        return !x.ride;
      });
      return { out, log: whats(e.log), at: [s.player.x, s.player.y], stand: s.stand };
    };
    const now = trace(ONE);
    expect(trace({ ...ONE, halts: [] })).toEqual(now);
    expect(now.stand).toBeUndefined();
    expect(now.log).not.toContain('halt');
  });

  it('nach dem Aussteigen am Halt steigt man dort wieder ein (der Halt des Einsteigens ist er)', () => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => !!x.ride?.stay);
    e.move(s, TAP);
    expect(standOf(s, 'grube')).toBe(20);
    e.tick(s);
    expect(s.empty).toBeUndefined(); // sie bleibt stehen
    e.move(s, TAP);
    expect(s.ride).toMatchObject({ halt: 20, pos: 20 });
  });
});

describe('Schleife mit Halten: aussteigen', () => {
  it.each([20, 40])('am Halt %i: Antippen steigt gleich aus, sie bleibt dort stehen', (h) => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => x.ride?.stay?.at === h);
    e.tick(s, 3);
    e.log.length = 0;
    expect(e.move(s, TAP)).toBe(true);
    expect(s.ride).toBeUndefined();
    expect(whats(e.log)).toContain('alight');
    expect(cheb([s.player.x, s.player.y], PATH[h]!)).toBe(1);
    expect(standOf(s, 'grube')).toBe(h);
    expect(parked(LOOP, ROUTE, s, W)?.seat).toEqual(PATH[h]);
  });

  it('am Halt: ein Pfeil weg vom Fahrzeug auf ein freies Feld steigt aus; längs der Strecke nur Winken', () => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => x.ride?.stay?.at === 20);
    const [x, y] = PATH[20]!;
    const [ox, oy] = beside(20);
    const away = ox > x ? 'e' : ox < x ? 'w' : oy > y ? 's' : 'n';
    const [nx, ny] = PATH[21]!;
    const along = nx > x ? 'e' : nx < x ? 'w' : ny > y ? 's' : 'n';
    e.log.length = 0;
    e.move(s, { type: 'move', dir: along, fresh: true });
    expect(s.ride?.stay).toBeDefined();
    expect(whats(e.log)).toEqual(['wave']);
    e.move(s, { type: 'move', dir: away, fresh: true });
    expect(s.ride).toBeUndefined();
    expect([s.player.x, s.player.y]).toEqual([ox, oy]);
    expect(standOf(s, 'grube')).toBe(20);
  });

  it('nach dem Halten fährt sie weiter; danach Antippen wie bei jeder Rundfahrt: sanft zum nächsten Platz, leer zum nächsten Halt, dort bleibt sie', () => {
    // halb so schnell: Der Bremsweg (`brakeOf`, 24 Takte) passt dann zwischen zwei Halte der kurzen Runde aus dem Test
    const e = engine({ ...GROUND, spec: { ...LOOP, pace: 0.4 } });
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => (x.ride?.pos ?? 0) > 22 && !x.ride?.stay);
    e.move(s, TAP);
    const off = s.ride!.off!;
    expect(off.at).toBeLessThan(40);
    e.until(s, (x) => !x.ride);
    expect([s.player.x, s.player.y]).toEqual(off.spot);
    expect(s.empty).toMatchObject({ halt: 40 });
    e.until(s, (x) => !x.empty);
    expect(standOf(s, 'grube')).toBe(40);
  });

  it('unterwegs angetippt ohne Platz bis zum nächsten Halt: Die Figur steigt dort aus', () => {
    const e = engine({ ...GROUND, offAt: () => false });
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => (x.ride?.pos ?? 0) > 3);
    e.move(s, TAP);
    expect(s.ride).toMatchObject({ offNext: true });
    expect(s.ride!.off).toBeUndefined();
    e.until(s, (x) => !x.ride);
    expect(cheb([s.player.x, s.player.y], PATH[20]!)).toBe(1);
    expect(standOf(s, 'grube')).toBe(20);
    expect(whats(e.log).filter((w) => ['halt', 'arrive', 'alight'].includes(w))).toEqual(['halt', 'arrive', 'alight']);
  });
});

describe('Schleife mit Halten: leer herbei', () => {
  it('steht die Figur an einem anderen Halt, kommt sie leer dorthin (vorwärts, über das Ende der Runde), bis dahin steigt niemand ein', () => {
    const e = engine(GROUND);
    const s = awake();
    [s.player.x, s.player.y] = beside(40);
    e.tick(s);
    expect(s.empty).toMatchObject({ halt: 40, pos: 0 });
    expect(s.empty!.wrap).toBeUndefined();
    expect(parked(LOOP, ROUTE, s, W)).toBeUndefined();
    e.log.length = 0;
    e.move(s, TAP); // noch nicht da: nur ein Stups
    expect(s.ride).toBeUndefined();
    expect(whats(e.log)).toEqual(['nudge']);
    const seen: number[] = [];
    e.until(s, (x) => (seen.push(x.empty?.pos ?? -1), !x.empty));
    expect(standOf(s, 'grube')).toBe(40);
    expect(seen.slice(0, -1).every((p, i) => i === 0 || p >= seen[i - 1]!)).toBe(true);
    e.move(s, TAP);
    expect(s.ride).toMatchObject({ halt: 40 });
    // zurück zu Halt 20: vorwärts über das Ende der Runde
    delete s.ride;
    [s.player.x, s.player.y] = beside(20);
    e.tick(s);
    expect(s.empty).toMatchObject({ halt: 20, pos: 40, wrap: true });
    let wrapped = false;
    e.until(s, (x) => ((wrapped ||= (x.empty?.pos ?? 99) < 20), !x.empty));
    expect(wrapped).toBe(true);
    expect(standOf(s, 'grube')).toBe(20);
  });

  it('am Halt, an dem sie steht, oder weit weg: sie bleibt', () => {
    const e = engine(GROUND);
    const s = awake(20);
    e.tick(s, 5);
    expect(s.empty).toBeUndefined();
    s.player = { ...s.player, x: X0 - 6, y: Y0 - 2 }; // weit von jedem Halt
    e.tick(s, 5);
    expect(s.empty).toBeUndefined();
  });
});

describe('Schleife mit Halten: leer herbei nur, wenn nichts anderes fährt', () => {
  /** Eine zweite Rundfahrt ohne Halte auf derselben Runde (nur für die Regeln, nie zugleich im Bild) */
  const OTHER: Vehicle = { spec: { ...LOOP, id: 'raupe' }, route: () => ONE };

  it('fährt eine andere Rundfahrt gerade leer ihre Runde zu Ende, bleibt ihre leere Fahrt, wie sie ist', () => {
    const r = rides([GROUND, OTHER]);
    const log: Log = [];
    const s = awake();
    [s.player.x, s.player.y] = beside(40); // nah am Halt 40: sonst käme sie leer dorthin
    s.empty = {
      id: 'raupe',
      phase: 'go',
      at: s.tick,
      pos: 5,
      speed: 0.4,
      to: 'home',
      feast: false,
      jingleAt: s.tick,
      greeted: [],
    };
    const seen: number[] = [];
    const ids = new Set<string | undefined>();
    for (let i = 0; i < 20; i++) {
      s.tick++;
      r.tick(s, W, sink(log));
      ids.add(s.empty?.id);
      seen.push(s.empty?.pos ?? -1);
    }
    expect([...ids]).toEqual(['raupe']);
    expect(s.empty?.halt).toBeUndefined(); // nicht überschrieben
    expect(seen.every((p, i) => p >= (i ? seen[i - 1]! : 5))).toBe(true); // weiter vorwärts, kein Sprung zurück
    expect(seen.at(-1)).toBeGreaterThan(5);
    expect(standOf(s, 'grube')).toBe(0); // die Schleife mit Halten steht noch am ersten
    // ist die andere angekommen, kommt sie leer zum Halt 40
    for (let i = 0; i < 2000 && s.empty?.id !== 'grube'; i++) {
      s.tick++;
      r.tick(s, W, sink(log));
    }
    expect(s.empty).toMatchObject({ id: 'grube', halt: 40 });
  });

  it('zur Bettzeit kommt sie nicht mehr leer herbei', () => {
    const e = engine(GROUND);
    const s = { ...awake(), late: true };
    [s.player.x, s.player.y] = beside(40);
    e.tick(s, 5);
    expect(s.empty).toBeUndefined();
    s.late = false;
    e.tick(s);
    expect(s.empty).toMatchObject({ halt: 40 });
  });
});

describe('Schleife mit Halten: Probe', () => {
  it('nur mit Entwickler-Schalter und einer Rundfahrt', () => {
    expect(haltProbe('?entwickler=eis&halte=raupe')).toBe('raupe');
    expect(haltProbe('?halte=raupe')).toBeNull();
    expect(haltProbe('?entwickler=eis&halte=schlitten')).toBeNull();
    expect(haltProbe('?entwickler=eis')).toBeNull();
  });

  it('eine Runde bekommt zwei Halte bei einem und zwei Dritteln; ohne Probe bleibt die Engine dieselbe', () => {
    const h = withHalts(ONE);
    expect(h.halts).toEqual([20, 40]);
    expect(withHalts(ONE)).toBe(h);
    expect(loopOk(h)).toBe(true);
    expect(withHalts({ ...ONE, loop: undefined })).toEqual({ ...ONE, loop: undefined }); // ein Pendel bleibt
    const v: Vehicle = { spec: LOOP, route: () => ONE };
    const engine = (vs: readonly Vehicle[]) => ({ vs });
    expect((haltsFor(engine as never, null)([v]) as unknown as { vs: Vehicle[] }).vs[0]).toBe(v);
    expect((haltsFor(engine as never, 'raupe')([v]) as unknown as { vs: Vehicle[] }).vs[0]).toBe(v);
    const probed = (haltsFor(engine as never, 'grube')([v]) as unknown as { vs: Vehicle[] }).vs[0]!;
    expect(probed.route(W, { packs: {}, openGates: [] })).toBe(h);
  });
});

// DEPART bleibt der Takt der Abfahrt (vor ihm steigt ein Pfeil weg wieder aus)
it('vor der Abfahrt am Halt 20: ein Pfeil weg steigt dort aus, sie bleibt dort', () => {
  const e = engine(GROUND);
  const s = awake(20);
  e.move(s, TAP);
  expect(s.ride?.phase).toBe('seated');
  e.tick(s, DEPART - 2);
  const [x, y] = PATH[20]!;
  const [ox, oy] = beside(20);
  const away = ox > x ? 'e' : ox < x ? 'w' : oy > y ? 's' : 'n';
  e.move(s, { type: 'move', dir: away, fresh: true });
  expect(s.ride).toBeUndefined();
  expect(standOf(s, 'grube')).toBe(20);
  expect(parked(LOOP, ROUTE, s, W)?.seat).toEqual(PATH[20]);
});
