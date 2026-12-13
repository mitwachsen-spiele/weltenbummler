// Aussteigen per Antippen (#168 Aufgabe C5, mitwachsen-ride-off.ts) an einer Schleife aus dem Test, am Boden und im Flug,
// und an einem Pendel: unterwegs antippen hält sanft am nächsten freien Platz, die Figur steigt aus, das Fahrzeug fährt
// leer seine Runde zu Ende (es wartet vor der Figur und vor Tieren, antwortet auf Antippen nur mit einem Stups), nachts
// steht es gleich wieder am Halt. Vor der Abfahrt steigt Antippen nie aus (Doppeltippen); ein anderes Fahrzeug, ein Pendel
// zwischen den Welten und ein Fahrzeug, das nirgends halten will, winken nur. Mit der Tastatur: ein Pfeil, 1 s gehalten.
// Im Flug setzt es nie auf ein Tier. Die echten Rundfahrten prüft
// src/scripts/games/mitwachsen-ride-off.test.ts
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import type { LoopSpec, ShuttleSpec } from '../../../../data/games/mitwachsen-rides';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { ALIGHT, BRAKE, DEPART, SHOO, offDip, parked, runOf } from '../../mitwachsen-ride-kit';
import type { MoveCmd, RideRoute, Vehicle } from '../../mitwachsen-rider';
import { initialState, progressOf, type State } from '../../mitwachsen-state';
import { standHeight } from '../../mitwachsen-world';
import { bareOf } from '../../test-worlds';
import { rides } from './mitwachsen-ride';
import { HOLD_OFF } from './mitwachsen-ride-off';

const W = bareOf(1);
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
function flatSpot(w: number, h: number): Point {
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
  for (let d = 3; d <= 60; d++)
    for (let y = by - d; y <= by + d; y++) for (let x = bx - d; x <= bx + d; x++) if (flat(x, y)) return [x, y];
  throw new Error('kein ebener Platz');
}

const [LW, LH] = [16, 4];
const [X0, Y0] = flatSpot(LW, LH);
/** Rechteck: oben nach Osten, rechts nach Süden, unten nach Westen, links nach Norden, zurück zum Sitz */
const PATH: Point[] = [];
for (let x = X0; x < X0 + LW; x++) PATH.push([x, Y0]);
for (let y = Y0; y < Y0 + LH; y++) PATH.push([X0 + LW, y]);
for (let x = X0 + LW; x > X0; x--) PATH.push([x, Y0 + LH]);
for (let y = Y0 + LH; y >= Y0; y--) PATH.push([X0, y]);
const SEAT = PATH[0]!;
const ROUTE: RideRoute = {
  path: PATH,
  stops: { home: SEAT, out: SEAT },
  shed: [],
  seats: { home: [[SEAT[0], SEAT[1] - 1]], out: [[SEAT[0], SEAT[1] - 1]] },
  on: new Set(PATH.map(key)),
  solo: true,
  loop: true,
  ease: 3,
};
const GROUND: Vehicle = { spec: LOOP, route: () => ROUTE, laps: () => 3 };
const FLYER: Vehicle = { spec: LOOP, route: () => ({ ...ROUTE, air: true }) };

function awake(): State {
  const s = initialState(W, {});
  return {
    ...s,
    sleeping: false,
    wokeAt: -100,
    tick: 100,
    player: { x: SEAT[0], y: SEAT[1] - 1, dir: 's' },
    animals: [],
  };
}
type Log = RideEvent[];
const sink = (log: Log) => ({ push: (...e: unknown[]) => log.push(...(e as RideEvent[])) });
const TAP: MoveCmd = { type: 'move', dir: 's', fresh: true, tap: true, ride: 'grube' };
const whats = (log: Log) => log.map((e) => e.what);

/** Engine mit `v`: eingestiegen per Antippen, dann Takte, bis `done` gilt */
function engine(v: Vehicle) {
  const r = rides([v]);
  const log: Log = [];
  return {
    log,
    tick(s: State, n = 1) {
      for (let i = 0; i < n; i++) {
        s.tick++;
        r.tick(s, W, sink(log));
      }
    },
    until(s: State, done: (s: State) => boolean, max = 2000) {
      for (let i = 0; i < max && !done(s); i++) {
        s.tick++;
        r.tick(s, W, sink(log));
      }
    },
    move: (s: State, cmd: MoveCmd) => r.move(s, W, cmd, sink(log)),
    blocks: (s: State, x: number, y: number) =>
      r.blocks(s, W, { ...awake().animals[0]!, mode: 'wander' } as never, x, y),
  };
}

describe('Aussteigen per Antippen: an einer Schleife', () => {
  it('am Boden: es bremst sanft zum nächsten freien Platz neben der Strecke, die Figur steigt aus, es fährt leer seine Runde zu Ende (nur diese), danach steigt man am Halt wieder ein', () => {
    const e = engine(GROUND);
    const s = awake();
    expect(e.move(s, TAP)).toBe(true);
    expect(s.ride?.laps).toBe(3);
    e.until(s, (x) => (x.ride?.pos ?? 0) > LW / 2);
    const pos = s.ride!.pos;
    e.log.length = 0;
    e.move(s, TAP);
    expect(whats(e.log)).toEqual(['wave']);
    expect(e.log[0]!.ring).toBe(true);
    const off = s.ride!.off!;
    expect(s.ride!.laps).toBeUndefined(); // weitere gewählte Runden fallen weg
    expect(off.d).toBeCloseTo(Math.max(3, s.ride!.speed * BRAKE), 9);
    expect(off.at).toBe(Math.ceil(pos + off.d - 1e-6)); // gleich der erste Platz nach dem Bremsweg
    expect(ROUTE.on.has(key(off.spot))).toBe(false);
    expect(Math.abs(off.spot[0] - PATH[off.at]![0]) + Math.abs(off.spot[1] - PATH[off.at]![1])).toBe(1);
    // ein zweites Antippen ändert nichts mehr (nur Winken)
    e.move(s, TAP);
    expect(s.ride!.off).toBe(off);
    e.until(s, (x) => x.ride?.phase === 'arrive');
    expect(s.ride!.pos).toBeCloseTo(off.at, 9);
    expect(whats(e.log)).toContain('arrive');
    e.tick(s, ALIGHT);
    expect(s.ride).toBeUndefined();
    expect([s.player.x, s.player.y]).toEqual(off.spot);
    expect(whats(e.log)).toContain('alight');
    expect(s.alighted?.id).toBe('grube');
    expect(s.empty).toMatchObject({ id: 'grube', phase: 'go', held: off.at, off });
    expect(s.empty!.laps).toBeUndefined();
    expect(runOf(s, 'grube')).toEqual({ ride: s.empty, rider: false });
    expect(parked(LOOP, ROUTE, s, W)).toBeUndefined(); // unterwegs steht es an keinem Halt
    expect(JSON.stringify(progressOf(s))).not.toContain('empty');
    // leer weiter bis zum Halt, nur vorwärts
    let prev = s.empty!.pos;
    let forward = true;
    e.until(s, (x) => {
      forward &&= (x.empty?.pos ?? Infinity) >= prev;
      prev = x.empty?.pos ?? prev;
      return !x.empty;
    });
    expect(forward).toBe(true);
    expect(parked(LOOP, ROUTE, s, W)?.seat).toEqual(SEAT);
    s.player = { x: SEAT[0], y: SEAT[1] - 1, dir: 's' };
    e.move(s, TAP);
    expect(s.ride?.id).toBe('grube');
  });

  it('vor der Abfahrt: Antippen steigt nie aus (ein Kind tippt doppelt), nur Winken; beim Ankommen und für ein anderes Fahrzeug oder einen Boten nur Winken', () => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    expect(s.ride?.phase).toBe('seated');
    e.tick(s); // gleich noch einmal getippt (ungeduldig, der Finger federt)
    e.log.length = 0;
    e.move(s, TAP);
    expect(s.ride?.phase).toBe('seated');
    expect(s.ride!.off).toBeUndefined();
    expect(whats(e.log)).toEqual(['wave']);
    e.tick(s, DEPART - 5);
    e.move(s, TAP);
    expect(s.ride?.phase).toBe('seated');
    expect(whats(e.log)).not.toContain('leave');
    e.until(s, (x) => (x.ride?.pos ?? 0) > 5);
    for (const cmd of [
      { ...TAP, ride: 'raupe' as const },
      { ...TAP, ride: undefined, who: 'tok' },
    ]) {
      e.log.length = 0;
      e.move(s, cmd);
      expect(s.ride!.off).toBeUndefined();
      expect(whats(e.log)).toEqual(['wave']);
    }
    // beim Ankommen ist es ohnehin gleich da
    s.ride!.laps = 1;
    e.until(s, (x) => x.ride?.phase === 'arrive');
    e.move(s, TAP);
    expect(s.ride!.off).toBeUndefined();
  });

  it('Tastatur: ein Pfeil, 1 s ohne Absetzen gehalten, hält wie Antippen; kürzer, neu gedrückt oder ein anderer Pfeil nur Winken', () => {
    const arrow = (dir: MoveCmd['dir'], fresh = false): MoveCmd => ({
      type: 'move',
      dir,
      ...(fresh && { fresh: true }),
    });
    const riding = () => {
      const e = engine(GROUND);
      const s = awake();
      e.move(s, TAP); // vor der Abfahrt steigt ein Pfeil weg vom Fahrzeug wie immer gleich aus (`leave`)
      e.until(s, (x) => (x.ride?.pos ?? 0) > 2);
      /** `n` Takte lang den Pfeil `dir` halten (der erste Befehl ein neuer Druck), je Takt eine Wiederholung */
      const hold = (dir: MoveCmd['dir'], n: number) => {
        e.move(s, arrow(dir, true));
        for (let i = 0; i < n; i++) {
          e.tick(s);
          e.move(s, arrow(dir));
        }
      };
      return { e, s, hold };
    };
    const short = riding();
    short.hold('s', HOLD_OFF - 1);
    short.hold('s', HOLD_OFF - 1); // neu gedrückt: fängt von vorn an
    short.hold('n', 3); // ein anderer Pfeil ebenso
    short.hold('s', HOLD_OFF - 4);
    expect(short.s.ride!.off).toBeUndefined();
    expect(short.s.ride!.laps).toBe(3); // nichts geändert
    const { e, s, hold } = riding();
    e.log.length = 0;
    hold('s', HOLD_OFF);
    expect(s.ride!.off).toBeDefined();
    expect(s.ride!.laps).toBeUndefined();
    expect(whats(e.log).filter((w) => w !== 'wave')).toEqual([]);
    e.until(s, (x) => !x.ride);
    expect([s.player.x, s.player.y]).toEqual(s.empty!.off!.spot);
  });

  it('leer: Es wartet vor der Figur und vor Tieren auf der Strecke (ein Tier hüpft nach einer Weile beiseite), hineinlaufen und antippen stupsen es nur an', () => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => (x.ride?.pos ?? 0) > 4);
    e.move(s, TAP);
    e.until(s, (x) => !x.ride);
    const at = s.empty!;
    // die Figur stellt sich zwei Felder vor das Fahrzeug auf die Strecke
    const i = Math.floor(at.pos);
    const [fx, fy] = PATH[i + 2]!;
    s.player = { x: fx, y: fy, dir: 'w' };
    e.tick(s, 30);
    expect(s.empty!.phase).toBe('stop');
    expect(Math.floor(s.empty!.pos)).toBe(i);
    // hineinlaufen: Sie bleibt stehen, es stupst (gedrosselt)
    const [bx, by] = PATH[i + 1]!;
    s.player = { x: bx, y: by - 1, dir: 's' };
    e.log.length = 0;
    expect(e.move(s, { type: 'move', dir: 's', fresh: true })).toBe(true);
    expect(e.move(s, { type: 'move', dir: 's', fresh: true })).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([bx, by - 1]);
    expect(whats(e.log)).toEqual(['nudge']);
    // antippen: nur ein Stups, eingestiegen wird nicht
    s.tick += 20;
    e.log.length = 0;
    expect(e.move(s, TAP)).toBe(true);
    expect(s.ride).toBeUndefined();
    expect(whats(e.log)).toEqual(['nudge']);
    // die Figur geht weg, ein Tier steht im Weg: nach `SHOO` Takten hüpft es beiseite, es fährt weiter
    s.player = { x: SEAT[0], y: SEAT[1] - 1, dir: 's' };
    e.tick(s);
    expect(s.empty!.phase).toBe('go');
    const j = Math.floor(s.empty!.pos);
    const [ax, ay] = PATH[j + 2]!;
    s.animals = [{ ...initialState(W, {}).animals[0]!, id: 'x', x: ax, y: ay, mode: 'wander' as const }];
    e.tick(s, 2);
    expect(s.empty!.phase).toBe('stop');
    expect(Math.floor(s.empty!.pos)).toBe(j);
    e.tick(s, SHOO + 2);
    expect(key([s.animals[0]!.x, s.animals[0]!.y])).not.toBe(key([ax, ay]));
    e.tick(s, 5);
    expect(s.empty!.pos).toBeGreaterThan(j + 1);
  });

  it('nachts oder ohne Strecke steht es gleich wieder am Halt', () => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => (x.ride?.pos ?? 0) > 4);
    e.move(s, TAP);
    e.until(s, (x) => !x.ride);
    expect(s.empty).toBeDefined();
    s.sleeping = true;
    e.tick(s);
    expect(s.empty).toBeUndefined();
    const gone = engine({ ...GROUND, route: () => undefined });
    s.sleeping = false;
    s.empty = {
      id: 'grube',
      phase: 'go',
      at: 0,
      pos: 5,
      speed: 0.5,
      to: 'home',
      feast: false,
      jingleAt: 0,
      greeted: [],
    };
    gone.tick(s);
    expect(s.empty).toBeUndefined();
  });

  it('ist der Platz beim Ankommen besetzt, steigt die Figur aufs nächste freie Feld aus, von dem sie zum Halt zurückkommt', () => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => (x.ride?.pos ?? 0) > 4);
    e.move(s, TAP);
    const off = s.ride!.off!;
    e.until(s, (x) => x.ride?.phase === 'arrive');
    s.animals = [{ ...initialState(W, {}).animals[0]!, id: 'x', x: off.spot[0], y: off.spot[1] }];
    e.tick(s, ALIGHT);
    expect(s.ride).toBeUndefined();
    const p: Point = [s.player.x, s.player.y];
    expect(key(p)).not.toBe(key(off.spot));
    expect(ROUTE.on.has(key(p))).toBe(false);
    expect(standHeight(W, [], ...p)).not.toBeNull();
  });

  it('Glitzi wartete am Halt (Runde durch einen Tunnel): Mit dem Aussteigen kommt er ihr nach', () => {
    const e = engine(GROUND);
    const s = awake();
    e.move(s, TAP);
    const g = { ...initialState(W, {}).animals[0]!, id: 'drache', buddy: true as const, bench: true as const };
    s.animals = [{ ...g, x: SEAT[0] - 3, y: SEAT[1] - 3 }];
    e.until(s, (x) => (x.ride?.pos ?? 0) > 4);
    e.move(s, TAP);
    e.until(s, (x) => !x.ride);
    expect(s.animals[0]!.bench).toBeUndefined();
  });

  it('im Flug: Die Figur steigt auf das Feld darunter aus; das Bild sinkt über den Bremsweg weich hinab und steigt danach wieder auf (`offDip`)', () => {
    const e = engine(FLYER);
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => (x.ride?.pos ?? 0) > LW / 2);
    e.move(s, TAP);
    const off = s.ride!.off!;
    expect(off.spot).toEqual(PATH[off.at]); // auf das Feld unter ihm
    expect(offDip(s.ride!, off.at)).toBe(1);
    expect(offDip(s.ride!, off.at - off.d)).toBe(0);
    expect(offDip(s.ride!, off.at + off.d / 2)).toBeCloseTo(0.5, 9);
    expect(offDip({}, off.at)).toBe(0);
    e.until(s, (x) => !x.ride);
    expect([s.player.x, s.player.y]).toEqual(off.spot);
    // die leere Fahrt im Flug wartet vor niemandem
    s.player = { x: PATH[off.at + 2]![0], y: PATH[off.at + 2]![1], dir: 's' };
    e.tick(s, 10);
    expect(s.empty!.pos).toBeGreaterThan(off.at + 0.5);
    expect(e.move(s, { type: 'move', dir: 'e', fresh: true })).toBe(false); // hindurch läuft sie unten
  });

  it('im Flug setzt es nie auf ein Tier: nicht auf dem Feld, wo eins steht; dorthin, wo es aufsetzt, geht keins, solange es sinkt, steht und aufsteigt; kam eins vorher hin, hüpft es beiseite', () => {
    const fly = () => {
      const e = engine(FLYER);
      const s = awake();
      e.move(s, TAP);
      e.until(s, (x) => (x.ride?.pos ?? 0) > LW / 2);
      return { e, s };
    };
    const probe = fly();
    const at0 = structuredClone(probe.s);
    probe.e.move(probe.s, TAP);
    const free = probe.s.ride!.off!.at;
    // ein Tier steht auf dem Feld, auf dem es sonst aufsetzte: Es nimmt ein späteres
    const deer = { ...initialState(W, {}).animals[0]!, id: 'reh', mode: 'wander' as const };
    const s = at0;
    s.animals = [{ ...deer, x: PATH[free]![0], y: PATH[free]![1] }];
    const e = engine(FLYER);
    e.move(s, TAP);
    const off = s.ride!.off!;
    expect(off.at).toBeGreaterThan(free);
    expect(cheb(PATH[off.at]!, [s.animals[0]!.x, s.animals[0]!.y])).toBeGreaterThan(0);
    // dorthin geht kein Tier (ein fliegendes schon), solange es sinkt
    const down = PATH[off.at]!;
    expect(e.blocks(s, ...down)).toBe(false); // noch weit weg: frei
    e.until(s, (x) => (x.ride?.pos ?? 0) > off.at - off.d + 1);
    expect(e.blocks(s, ...down)).toBe(true);
    expect(rides([FLYER]).blocks(s, W, { ...deer, aloft: true } as never, ...down)).toBe(false);
    // ein Tier, das vorher hinkam (spawnte, folgte), hüpft beiseite, bevor es aufsetzt
    s.animals = [{ ...deer, x: down[0], y: down[1] }];
    e.log.length = 0;
    e.until(s, (x) => x.ride?.phase === 'arrive');
    expect([s.animals[0]!.x, s.animals[0]!.y]).not.toEqual(down);
    expect(whats(e.log)).toContain('shoo');
    expect(e.blocks(s, ...down)).toBe(true); // es steht dort
    e.until(s, (x) => !x.ride);
    expect(e.blocks(s, ...down)).toBe(true); // es steigt leer wieder auf
    e.until(s, (x) => (x.empty?.pos ?? Infinity) >= off.at + off.d);
    expect(e.blocks(s, ...down)).toBe(false);
  });

  it('will das Fahrzeug nirgends halten (`Vehicle.offAt`), fährt es diese Runde zu Ende und hält am Halt wie immer', () => {
    const e = engine({ ...GROUND, offAt: () => false });
    const s = awake();
    e.move(s, TAP);
    e.until(s, (x) => (x.ride?.pos ?? 0) > 4);
    e.move(s, TAP);
    expect(s.ride!.off).toBeUndefined();
    expect(s.ride!.laps).toBeUndefined();
    e.until(s, (x) => !x.ride);
    expect(s.empty).toBeUndefined();
    expect(s.ride).toBeUndefined();
    expect(cheb([s.player.x, s.player.y], SEAT)).toBeLessThanOrEqual(2); // am Halt ausgestiegen
  });

  it('Fahrten zwischen Halten (Pendel: Zug, Traktor, Glutballon) halten weiter nur an ihren Halten: Antippen winkt', () => {
    const SHUTTLE: ShuttleSpec = { ...LOOP, loop: undefined, pennant: 'blatt', out: 'bereit', always: true };
    const line = PATH.slice(0, LW);
    const route: RideRoute = { ...ROUTE, path: line, loop: undefined, stops: { home: line[0]!, out: line.at(-1)! } };
    const e = engine({ spec: SHUTTLE, route: () => route });
    const s: State = { ...awake(), docked: { grube: 'home' } };
    e.move(s, TAP);
    expect(s.ride?.id).toBe('grube');
    e.until(s, (x) => (x.ride?.pos ?? 0) > 4);
    e.log.length = 0;
    e.move(s, TAP);
    expect(s.ride!.off).toBeUndefined();
    expect(whats(e.log)).toEqual(['wave']);
  });
});

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
