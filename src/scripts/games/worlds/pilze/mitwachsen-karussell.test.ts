// Das Pilzkarussell im Tanzkreis des Pilzwalds (#298 PZ9, Konzept „Die Rundfahrt: das Pilzkarussell“): Eintrag in
// `RIDES` (Rundfahrt, vom ersten Besuch an, Glitzi oben auf der Spitze, seit #352 F2 eine Runde in gut 12 s statt 20 s,
// eigenes Signal), der Einstieg (#352 F2: eine Lücke der Glockenpilze gerade vor dem Halt, davor der Trittpilz, ein
// Schritt vom Ringweg her steigt ein, Antippen auch), die
// Fahrart „drehen am Ort“ (mitwachsen-ride-spin.ts: genau ein Kreis um den Stiel, die Felder ringsum, Drehung gleichmäßig
// und ohne Sprung), Bau (mitten im Kreis der Glockenpilze, nur auf freiem Moos, der Grundriss bleibt), Fahren über `step`
// (einsteigen am Halt und gleich daneben auf den Sitz am Halt, von den anderen Seiten fest, eine Runde, vor dem Halt absteigen, die erste Fahrt
// gemerkt; Aussteigen per Antippen unterwegs, danach dreht es leer zurück an den Halt), Bild (alles dreht sich starr um
// den Stiel, der Hut in drei Streifen je Reihe, Gold nur am Sitz am Halt bis zur ersten Fahrt, Glitzi auf der Spitze,
// bei reduzierter Bewegung in festen Bildern, 2D und 3D gleich) und Töne (eine leise Spieluhr beim Anfahren, ein Ton
// beim Ankommen, sonst still, Pentatonik). Glätte Bild für Bild prüft der Bogen-Guard (mitwachsen-bogen-guard.test.ts,
// Fahrten `karussell` und `karussell-aussteigen`). Ganze Welten mit allen Paketen: Stichprobe, im tiefen Lauf Seeds 1–20.
// Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich (`tryLive('pilze')`).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { bendFor } from '../../../../lib/games/bend';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import {
  SEATS,
  SPITZE_SPARE,
  seatParts,
  hutStrip,
} from '../../../../data/games/worlds/pilze/mitwachsen-karussell-model';
import { PILZE_MAP, mapColor } from '../../mitwachsen-map';
import { tapCmd } from '../../mitwachsen-ride-view';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { parked, stopsOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import { spinLaid, spinSeat, spinTurn } from '../../mitwachsen-ride-spin';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  FAHRT_PACK,
  SAMPLE_SEEDS,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import { pilzField } from './mitwachsen-pilze-feld';
import { karussellSpots } from './mitwachsen-karussell-place';
import {
  KARUSSELL,
  KARUSSELL_SPEC,
  einstiegSight,
  karussell,
  karussellExit,
  karussellRoute,
} from './mitwachsen-karussell';
import {
  ANKUNFT,
  JUMP,
  KARUSSELL_DECOS,
  KARUSSELL_ID,
  SPIELUHR,
  karussellBodies,
  karussellBoxes,
  karussellFx,
} from './mitwachsen-karussell-look';
import { viewWith } from './view-2d';
import { view3d } from './view-3d';
import { pack } from '.';

const LIVE = ['lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
beforeAll(() => LIVE.forEach((g) => tryLive(g)));
afterAll(() => {
  LIVE.forEach((g) => tryLive(g, false));
  forgetWorlds();
});

const RULES = [pack, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));
const manhattan = (a: readonly number[], b: readonly number[]) => Math.abs(a[0]! - b[0]!) + Math.abs(a[1]! - b[1]!);
/** So weit (Felder) liegt die Figur nach dem Aussteigen per Antippen höchstens vom Sitz, auf dem sie saß */
const SEAT_GAP = 1.5;
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
/** Takte je Sekunde der Fahr-Engine */
const TPS = 10;
const OTHERS = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK];
const SAVED = { ...DUG, ...BUILT };
/** Die Welt eines Seeds mit allen Paketen wie im Spiel samt Pilzwald */
const worldFor = (seed: number) => worldOf(seed, [...OTHERS, PILZE_PACK], SAVED);
const SEEDS = seedsFor(seedRange(1, 20), [...SAMPLE_SEEDS, 16]);

/** Wach auf `at` mit Blick `dir`, ohne Tiere, alle Tore offen */
function standing(w: World, at: Point, dir: Dir, packs: Record<string, unknown> = {}): State {
  const s = initialState(w, { packs });
  return { ...s, sleeping: false, wokeAt: -100, openGates: OPEN, player: { x: at[0], y: at[1], dir }, animals: [] };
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
const own = (events: readonly GameEvent[]) =>
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === KARUSSELL);

/** Bis die Figur abgestiegen ist; liefert Zustand, Ereignisse und die Takte unterwegs (go → arrive) */
function ride(s: State, w: World, max = 1200) {
  const events: GameEvent[] = [];
  let [go, arrive] = [-1, -1];
  for (let i = 0; i < max && (s.ride || !events.length); i++) {
    const r = step(s, w, TICK, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
    for (const e of own(r.events)) {
      if (e.what === 'go') go = s.tick;
      if (e.what === 'arrive') arrive = s.tick;
    }
  }
  return { s, events, ticks: arrive - go };
}

/** Das Feld vor dem Halt (außerhalb des Rings), von dem ein Schritt auf den Hut führt, und die Richtung */
function beforeHalt(w: World): { at: Point; dir: Dir } {
  const r = karussellRoute(w)!;
  const [hx, hy] = r.stops.home;
  const [cx, cy] = r.spin!.at;
  const at: Point = [2 * hx - cx, 2 * hy - cy];
  const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => at[0] + dx === hx && at[1] + dy === hy,
  )![0];
  return { at, dir };
}

describe('Pilzkarussell: Eintrag', () => {
  it('eine Rundfahrt des Pilzwalds, vom ersten Besuch an da, Glitzi auf der Spitze, eine Runde in gut 12 s, eigenes Signal', () => {
    expect(KARUSSELL_SPEC).toMatchObject({ id: 'karussell', gate: 'pilze', loop: true, always: true, perch: true });
    expect(
      KARUSSELL_SPEC.out ?? KARUSSELL_SPEC.slide ?? KARUSSELL_SPEC.ferry ?? KARUSSELL_SPEC.pennant,
    ).toBeUndefined();
    // Konzept: „Mit einer Runde in etwa 20 Sekunden ist es sehr ruhig“; Rückmeldung 31.12.2026 (#352 F2): „Das Karussell
    // ist langsam“, also schneller, aber ruhig (gemessen unten, „fahren“): ohne An- und Ankommen käme der Sitz in 8 bis
    // 11 s herum (vorher 15 bis 20); `ticks` halten nur Ausreißer
    const bare = (2 * Math.PI * PILZE.karussell.r) / KARUSSELL_SPEC.pace! / TPS;
    expect(bare).toBeGreaterThan(8);
    expect(bare).toBeLessThan(11);
    expect(KARUSSELL_SPEC.ticks[0]).toBeLessThan(bare * TPS);
    expect(KARUSSELL_SPEC.ticks[1]).toBeGreaterThan(bare * TPS * 1.5);
    expect(KARUSSELL_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(pack.rules?.more).toContain(karussell);
    expect(pack.sights!.map((x) => x.id)).toContain('halt:karussell');
    expect('links' in karussell).toBe(false); // es verbindet keine Welten
    expect([KARUSSELL_SPEC.color, ...Object.values(PILZE_COLORS.karussell).flat()]).not.toContain(GOLD.side);
  });

  it('Karte: das Karussell orange wie sein Hut', () => {
    expect(PILZE_MAP.karussell).toBe(PILZE_COLORS.karussell.hut[1]);
  });
});

describe('Fahrart „drehen am Ort“ (mitwachsen-ride-spin.ts)', () => {
  it('genau ein Kreis um die Mitte, Beginn auf dem Halt, die Felder ringsum je einmal', () => {
    const laid = spinLaid([10, 20], [0, -1], [1, 0], 1.05);
    expect(laid.curve.length).toBeCloseTo(2 * Math.PI * 1.05, 3);
    for (let s = 0; s <= laid.curve.length; s += 0.05) {
      const q = laid.curve.at(s);
      expect(Math.hypot(q.x - 10, q.y - 20)).toBeCloseTo(1.05, 3);
    }
    expect(laid.path.map(key)).toEqual(['10,19', '11,19', '11,20', '11,21', '10,21', '9,21', '9,20', '9,19', '10,19']);
  });
});

describe('Pilzkarussell: Bau und Strecke', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)('Seed %i: mitten im Tanzkreis, Stiel und Ring fest, Halt zum Ringweg hin, Plätze frei', (seed) => {
    const w = worldFor(seed);
    const at = pilzField(w)!;
    const spots = karussellSpots().map((s) => at(...s));
    spots.forEach((p, i) => {
      const c = w.cell(...p);
      expect([c.deco, c.solid, c.note], key(p)).toEqual(['karussell', true, i === 0 ? 0 : 1]);
      expect(mapColor(c)).toBe(PILZE_MAP.karussell);
    });
    // die Glockenpilze bleiben, wo sie waren, ringsum im Kreis
    const centre = spots[0]!;
    const bells: Point[] = [];
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const p: Point = [centre[0] + dx, centre[1] + dy];
        if (w.cell(...p).deco === 'glockenpilz') bells.push(p);
      }
    expect(bells.length).toBe(PILZE.orte.glocken.n);
    expect(bells.every((b) => cheb(b, centre) >= 2)).toBe(true);
    const r = karussellRoute(w)!;
    expect(r.loop).toBe(true);
    expect(r.spin).toEqual({ at: centre, r: PILZE.karussell.r });
    expect(r.path[0]).toEqual(at(...PILZE.karussell.halt));
    expect(r.path.at(-1)).toEqual(r.path[0]);
    expect(r.path.slice(1).map(key).sort()).toEqual(spots.slice(1).map(key).sort());
    expect(r.path.every((p) => r.on.has(key(p)))).toBe(true);
    // zum Einsteigen nur der Halt und seine beiden Nachbarn im Ring
    const halt = r.path[0]!;
    expect(r.cars?.home.map(key).sort()).toEqual(
      spots
        .slice(1)
        .filter((p) => manhattan(p, halt) <= 1)
        .map(key)
        .sort(),
    );
    expect(r.cars?.home.length).toBe(3);
    expect(bendFor(r)).toBeDefined();
    // Warteplätze und Plätze zum Absteigen: frei, begehbar, nicht auf dem Karussell
    for (const p of [...r.seats.home, ...karussellExit(w)]) {
      expect(cheb(p, centre), key(p)).toBeGreaterThanOrEqual(2);
      expect(standHeight(w, OPEN, ...p), key(p)).not.toBeNull();
      expect(w.cell(...p).deco, key(p)).toBeNull();
    }
    expect(r.seats.home.length).toBeGreaterThan(2);
  });

  it('ohne Pilzwald kein Karussell', () => {
    const w = worldOf(1, OTHERS, SAVED);
    expect(karussellRoute(w)).toBeUndefined();
  });
});

/**
 * Was am Aussteigen per Antippen nicht stimmt (undefined: alles gut): Hat es einen Halt zum Aussteigen gefunden (`off`),
 * steht die Figur auf freiem Moos neben dem Sitz, gerade neben dem Feld der Runde, an dem es hält (oder ein Feld neben
 * dem Platz, wenn dort jemand stand), nie quer über den Hut am Halt, und höchstens `SEAT_GAP` vom Sitz, der bei
 * Fortschritt `pos` war. Ohne Halt (vor der Abfahrt, in dieser Runde kein freier Platz mehr) fährt es die Runde zu Ende,
 * ab vor dem Halt
 */
function offProblem(w: World, r: RideRoute, s: State, off: Ride['off'], pos: number): string | undefined {
  const p: Point = [s.player.x, s.player.y];
  const cell = off && r.path[Math.round(off.at)];
  if (!off || !cell)
    return karussellExit(w).some((q) => key(q) === key(p)) ? undefined : `${key(p)} nicht vor dem Halt`;
  if (standHeight(w, OPEN, ...p) === null || w.cell(...p).solid) return `${key(p)} nicht frei`;
  const aside = key(p) !== key(off.spot) && cheb(p, off.spot) <= 1;
  if (manhattan(p, cell) !== 1 && !aside) return `${key(p)} nicht neben ${key(cell)}`;
  const seat = spinSeat(r, pos)!;
  const gap = Math.hypot(seat.x - p[0], seat.y - p[1]);
  return gap > SEAT_GAP ? `${key(p)} ${gap.toFixed(2)} vom Sitz` : undefined;
}

describe('Pilzkarussell: fahren', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)(
    'Seed %i: hineinlaufen, eine Runde in gut 12 s, vor dem Halt absteigen, die erste Fahrt gemerkt',
    (seed) => {
      const w = worldFor(seed);
      const r = karussellRoute(w)!;
      const { at, dir } = beforeHalt(w);
      let s = standing(w, at, dir);
      expect(parked(KARUSSELL_SPEC, r, s, w)?.seat).toEqual(r.stops.home);
      const b = play(s, w, [{ type: 'move', dir, fresh: true }]);
      expect(own(b.events).map((e) => e.what)).toContain('board');
      expect(b.s.ride?.id).toBe(KARUSSELL);
      const done = ride(b.s, w);
      s = done.s;
      expect(s.ride).toBeUndefined();
      expect(done.ticks / TPS).toBeGreaterThan(10);
      expect(done.ticks / TPS).toBeLessThan(14);
      expect(karussellExit(w).map(key)).toContain(key([s.player.x, s.player.y]));
      expect(ridden(s.packs, KARUSSELL)).toBe(true);
      const whats = own(done.events).map((e) => e.what);
      expect(whats).toContain('go');
      expect(whats).toContain('arrive');
      expect(whats).toContain('alight');
    },
  );

  it('am Halt und gleich daneben steigt ein, wer auf den Hut läuft, ohne Sprung; von den anderen Seiten fest wie eine Wand', () => {
    const w = worldFor(1);
    const r = karussellRoute(w)!;
    const [cx, cy] = r.spin!.at;
    const halt = r.stops.home;
    const ring = new Set(stopsOf(r).home.board);
    const cars = new Set(r.cars!.home.map(key));
    let [boarded, walled] = [0, 0];
    for (const p of r.path.slice(1))
      for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
        const from: Point = [p[0] - dx, p[1] - dy];
        if (cheb(from, [cx, cy]) !== 2 || standHeight(w, OPEN, ...from) === null || w.cell(...from).deco) continue;
        const b = play(standing(w, from, dir), w, [{ type: 'move', dir, fresh: true }]);
        if (cars.has(key(p))) {
          expect(b.s.ride?.id, `${key(from)} ${dir}`).toBe(KARUSSELL);
          // auf den Sitz am Halt, höchstens zwei Felder weit (Schachbrett), nie quer über den Hut
          expect(cheb(from, halt), `${key(from)} ${dir}`).toBeLessThanOrEqual(2);
          boarded++;
        } else {
          expect(b.s.ride, `${key(from)} ${dir}`).toBeUndefined();
          expect([b.s.player.x, b.s.player.y], `${key(from)} ${dir}`).toEqual(from);
          expect(own(b.events), `${key(from)} ${dir}`).toEqual([]);
          walled++;
        }
      }
    expect(boarded).toBeGreaterThanOrEqual(3);
    expect(walled).toBeGreaterThan(5);
    expect(ring.size).toBe(3);
    expect(ring.has(key([cx, cy]))).toBe(false);
  });

  it.each([1, 16])(
    'Seed %i: Aussteigen per Antippen an vielen Stellen der Runde: neben dem Karussell auf freiem Moos, dann dreht es leer zurück an den Halt',
    (seed) => {
      const w = worldFor(seed);
      const r = karussellRoute(w)!;
      const { at, dir } = beforeHalt(w);
      const bad: string[] = [];
      let tapped = 0;
      // über die ganze Runde verteilt (seit #352 F2 gut 12 s statt 20 s, vorher 15 … 160 Takte)
      for (const after of [10, 18, 25, 35, 48, 60, 72, 84, 96]) {
        let cur = play(standing(w, at, dir, {}), w, [{ type: 'move', dir, fresh: true }]);
        cur = play(
          cur.s,
          w,
          Array.from({ length: after }, () => TICK),
        );
        if (!cur.s.ride) continue;
        cur = play({ ...cur.s, wokeAt: cur.s.tick - 100 }, w, [
          { type: 'move', dir: 'n', fresh: true, tap: true, ride: KARUSSELL },
        ]);
        const off = cur.s.ride?.off;
        let pos = cur.s.ride?.pos ?? 0; // wo der Sitz im Moment des Aussteigens ist
        for (let i = 0; i < 300 && cur.s.ride; i++) {
          pos = cur.s.ride.pos;
          cur = play(cur.s, w, [TICK]);
        }
        if (off) tapped++;
        const problem = cur.s.ride ? 'fährt noch' : offProblem(w, r, cur.s, off, pos);
        if (problem) bad.push(`${after}: ${problem}`);
        // leer zurück an den Halt, dann steht es wieder dort
        for (let i = 0; i < 400 && !parked(KARUSSELL_SPEC, r, cur.s, w); i++) cur = play(cur.s, w, [TICK]);
        if (!parked(KARUSSELL_SPEC, r, cur.s, w)) bad.push(`${after}: nicht zurück am Halt`);
      }
      expect(tapped).toBeGreaterThanOrEqual(5);
      expect(bad).toEqual([]);
    },
  );
});

describe('Pilzkarussell: Einstieg (#352 F2)', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)(
    'Seed %i: gerade vom Ringweg zum Einstieg: Lücke zwischen zwei Glockenpilzen, davor der Trittpilz, ein Schritt mehr steigt ein',
    (seed) => {
      const w = worldFor(seed);
      const r = karussellRoute(w)!;
      const { at, dir } = beforeHalt(w);
      const [dx, dy] = DIRS[dir];
      // der Einstieg ist das erste Feld zum Absteigen (dort liegt der Trittpilz), frei und begehbar
      expect(karussellExit(w)[0]).toEqual(at);
      // davor die Lücke: frei, links und rechts davon je ein Glockenpilz (die Pforte)
      const gap: Point = [at[0] - dx, at[1] - dy];
      expect(w.cell(...gap).deco, key(gap)).toBeNull();
      expect(standHeight(w, OPEN, ...gap)).not.toBeNull();
      const sides: Point[] = [
        [gap[0] + dy, gap[1] + dx],
        [gap[0] - dy, gap[1] - dx],
      ];
      expect(sides.map((p) => w.cell(...p).deco)).toEqual(['glockenpilz', 'glockenpilz']);
      // vom Ringweg (zwei Felder vor der Lücke) gerade hinein: drei Schritte bis auf den Trittpilz, der vierte steigt ein
      const start: Point = [gap[0] - 2 * dx, gap[1] - 2 * dy];
      expect(w.cell(...start).ground).toBe('path');
      let cur = standing(w, start, dir);
      for (let i = 0; i < 3; i++) {
        cur = play(cur, w, [{ type: 'move', dir, fresh: true }, TICK, TICK, TICK]).s;
        expect(cur.ride, `Schritt ${i + 1}`).toBeUndefined();
      }
      expect([cur.player.x, cur.player.y]).toEqual(at);
      const b = play(cur, w, [{ type: 'move', dir, fresh: true }]);
      expect(b.s.ride?.id).toBe(KARUSSELL);
      expect(own(b.events).map((e) => e.what)).toContain('board');
      expect(parked(KARUSSELL_SPEC, r, cur, w)?.seat).toEqual(r.stops.home);
    },
  );

  it('der Trittpilz: ein flacher Körper des Karussells auf dem Einstieg, immer da, Antippen steigt ein wie am Hut', () => {
    const w = worldFor(1);
    const { at, dir } = beforeHalt(w);
    const [dx, dy] = DIRS[dir];
    const s = standing(w, [at[0] - dx, at[1] - dy], dir);
    const tritt = karussellBodies(s, w, AT).find((b) => b.id === `${KARUSSELL_ID}:tritt`)!;
    expect([tritt.x, tritt.y, tritt.z, tritt.flat]).toEqual([at[0], at[1], w.cell(...at).h, true]);
    // nach der ersten Fahrt bleibt er (ohne Gold)
    const after = { ...s, packs: { fahrt: { karussell: { stage: 'bereit', gefahren: true } } } } as State;
    expect(karussellBodies(after, w, AT).some((b) => b.id === `${KARUSSELL_ID}:tritt`)).toBe(true);
    // Antippen des Trittpilzes von der Lücke aus: steigt ein
    const tap = tapCmd(tritt, s.player);
    expect(tap.ride).toBe(KARUSSELL);
    expect(play(s, w, [tap]).s.ride?.id).toBe(KARUSSELL);
  });
  it('Glitzi führt zum Einstieg: auf den Trittpilz vor dem Halt, bis zur ersten Fahrt; dieselbe Kennung wie jeder Halt', () => {
    const w = worldFor(1);
    const { at, dir } = beforeHalt(w);
    const [dx, dy] = DIRS[dir];
    const s = standing(w, [at[0] - 2 * dx, at[1] - 2 * dy], dir);
    expect(pack.sights).toContain(einstiegSight);
    expect(einstiegSight.id).toBe(`halt:${KARUSSELL}`);
    expect(einstiegSight.cells(w, s)).toEqual([at]);
    expect(standHeight(w, OPEN, ...at)).not.toBeNull();
    const after = { ...s, packs: { fahrt: { karussell: { stage: 'bereit', gefahren: true } } } } as State;
    expect(einstiegSight.done?.(after)).toBe(true);
  });
});

describe('Pilzkarussell: Bild', () => {
  afterEach(() => forgetWorlds(1));

  const turning = (bodies: readonly RideBody[]) =>
    bodies.filter((b) => !b.id.includes(':hut:') && !b.id.endsWith(':tritt'));
  const angleOf = (b: RideBody, [cx, cy]: Point) => Math.atan2(b.y - cy, b.x - cx);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

  it('Drehung gleichmäßig, ohne Sprung: der Sitz immer auf seinem Kreis, Bild für Bild ein kleines Stück weiter, einmal ganz herum', () => {
    const w = worldFor(1);
    const r = karussellRoute(w)!;
    const len = r.path.length - 1;
    const steps = 2000;
    let last = 0;
    const deltas: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const p = (i / steps) * len;
      const seat = spinSeat(r, p)!;
      expect(Math.hypot(seat.x - r.spin!.at[0], seat.y - r.spin!.at[1])).toBeCloseTo(PILZE.karussell.r, 3);
      const t = spinTurn(r, p);
      if (i) deltas.push(t - last);
      last = t;
    }
    expect(last).toBeCloseTo(2 * Math.PI, 3);
    expect(Math.min(...deltas)).toBeGreaterThan(0); // nie zurück
    const mean = (2 * Math.PI) / steps;
    // gleich viel Drehung je Stück des Fortschritts, bis auf die Felder, die der Kreis nur streift
    expect(Math.max(...deltas)).toBeLessThan(mean * 2);
  });

  it('alles dreht sich starr um den Stiel: Sitze, Tupfen und Spitze um denselben Winkel; der Hut liegt still in drei Reihen', () => {
    const w = worldFor(1);
    const r = karussellRoute(w)!;
    const at = beforeHalt(w);
    const s0 = play(standing(w, at.at, at.dir), w, [{ type: 'move', dir: at.dir, fresh: true }]).s;
    const s1 = play(
      s0,
      w,
      Array.from({ length: 90 }, () => TICK),
    ).s;
    const a = karussellBodies(s0, w, AT);
    const b = karussellBodies(s1, w, AT);
    expect(a.filter((x) => x.id.includes(':hut:')).map((x) => [x.x, x.y])).toEqual(
      [-1, 0, 1].map((d) => [r.spin!.at[0], r.spin!.at[1] + d]),
    );
    expect(b.filter((x) => x.id.includes(':hut:')).map((x) => [x.x, x.y])).toEqual(
      a.filter((x) => x.id.includes(':hut:')).map((x) => [x.x, x.y]),
    );
    const turn = wrap(
      angleOf(
        b.find((x) => x.id.endsWith(':sitz:0'))!,
        r.spin!.at,
      ) -
        angleOf(
          a.find((x) => x.id.endsWith(':sitz:0'))!,
          r.spin!.at,
        ),
    );
    expect(Math.abs(turn)).toBeGreaterThan(0.3);
    for (const x of turning(a)) {
      if (x.id.endsWith(':spitze')) continue;
      const y = b.find((q) => q.id === x.id)!;
      expect(wrap(angleOf(y, r.spin!.at) - angleOf(x, r.spin!.at) - turn), x.id).toBeCloseTo(0, 4);
      expect(Math.hypot(y.x - r.spin!.at[0], y.y - r.spin!.at[1])).toBeCloseTo(
        Math.hypot(x.x - r.spin!.at[0], x.y - r.spin!.at[1]),
        4,
      );
    }
    // jeder Körper gehört dem Karussell (Antippen trifft es), der Sitz trägt die Figur
    expect(b.every((x) => x.id.startsWith(KARUSSELL_ID))).toBe(true);
    expect(b.filter((x) => x.seat).map((x) => x.id)).toEqual([`${KARUSSELL_ID}:sitz:0`]);
    expect(b.filter((x) => x.id.includes(':sitz:')).length).toBe(SEATS);
  });

  it('Gold nur am Sitz am Halt und am Trittpilz davor bis zur ersten Fahrt; Glitzi oben auf der Spitze, solange er mitfährt', () => {
    const w = worldFor(1);
    const { at, dir } = beforeHalt(w);
    const gold = (bodies: readonly RideBody[]) =>
      bodies.flatMap((b) => (b.parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top) ? [b.id] : []));
    const s = standing(w, at, dir);
    expect(gold(karussellBodies(s, w, AT)).sort()).toEqual([`${KARUSSELL_ID}:sitz:0`, `${KARUSSELL_ID}:tritt`]);
    const after = {
      ...s,
      packs: { ...s.packs, ...ride(play(s, w, [{ type: 'move', dir, fresh: true }]).s, w).s.packs },
    };
    expect(gold(karussellBodies(after, w, AT))).toEqual([]);
    const riding = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const glitzi = { ...riding, animals: [{ aboard: true }] } as unknown as State;
    expect(karussellBodies(glitzi, w, AT).find((b) => b.spare)?.spare).toEqual(SPITZE_SPARE);
    expect(karussellBodies(riding, w, AT).some((b) => b.spare)).toBe(false);
    // kein Rot außer den kleinen Hüten der Sitze, kein Gold am Hut: der Hut in den Farben des Karussells
    const own: readonly string[] = Object.values(PILZE_COLORS.karussell).flat();
    for (const row of [-1, 0, 1] as const) expect(hutStrip(row).filter((p) => !own.includes(p[6]))).toEqual([]);
    const reds: readonly string[] = PILZE_COLORS.hut.rot.cap;
    expect(seatParts({ hat: 'blau' }).some((p) => reds.includes(p[6]))).toBe(false);
    expect(seatParts({ hat: 'rot' }).some((p) => reds.includes(p[6]))).toBe(true);
  });

  it('bei reduzierter Bewegung dreht es in festen Bildern (je ein Feld des Rings)', () => {
    const w = worldFor(1);
    const { at, dir } = beforeHalt(w);
    let s = play(standing(w, at, dir), w, [{ type: 'move', dir, fresh: true }]).s;
    const seen = new Set<string>();
    for (let i = 0; i < 120; i++) {
      s = play(s, w, [TICK]).s;
      const seat = karussellBodies(s, w, { ...AT, reduced: true }).find((b) => b.seat)!;
      seen.add(`${seat.x.toFixed(3)},${seat.y.toFixed(3)}`);
    }
    expect(JUMP).toBe(1);
    expect(seen.size).toBeLessThanOrEqual(Math.ceil(120 * KARUSSELL_SPEC.pace!) + 2);
  });

  it('2D und 3D gleich: die Felder zeichnen nichts, Hut, Sitze und Spitze sind Körper aus derselben Quelle', () => {
    const v2 = viewWith(null);
    for (const d of KARUSSELL_DECOS) {
      expect(v2.decos[d]).toBe(karussellBoxes);
      expect(view3d.decos[d]).toBe(karussellBoxes);
    }
    expect(karussellBoxes()).toEqual([]);
    const w = worldFor(1);
    const { at, dir } = beforeHalt(w);
    const s = standing(w, at, dir);
    const ids = v2.bodies!(s, w, AT)
      .filter((b) => b.id.startsWith(KARUSSELL_ID))
      .map((b) => b.id);
    expect(ids.length).toBe(3 + 8 + 1 + SEATS + 1); // samt Trittpilz
  });
});

describe('Pilzkarussell: Töne', () => {
  it('eine ganz leise Spieluhr beim Anfahren, ein leises G5 beim Ankommen, sonst still; Pentatonik; Bild wie jede Rundfahrt', () => {
    const fx = (what: RideEvent['what']) => karussellFx({ type: 'ride', what, id: KARUSSELL, x: 0, y: 0 });
    expect(fx('go')?.score).toEqual(SPIELUHR);
    expect(fx('arrive')?.score).toEqual(ANKUNFT);
    for (const what of ['board', 'alight', 'nudge', 'wave', 'stop', 'halt', 'shoo', 'snore'] as const)
      expect(fx(what)?.score, what).toEqual([]);
    expect(fx('board')).toMatchObject({ who: 'player', heart: true });
    expect(fx('nudge')).toMatchObject({ who: 'player', heart: true });
    expect(fx('alight')).toMatchObject({ who: 'player', heart: true });
    // wie jede Rundfahrt (`loopFx`): döst es, bis sein Paket geladen ist, Zzz; das Tier, das beiseitehüpft
    expect(fx('snore')).toMatchObject({ zzz: true });
    expect(karussellFx({ type: 'ride', what: 'shoo', id: KARUSSELL, x: 0, y: 0, who: 'pilze:igel' })).toMatchObject({
      who: 'pilze:igel',
    });
    for (const [f, , , gain] of [...SPIELUHR, ...ANKUNFT]) {
      expect(penta(f)).toBe(true);
      expect(gain).toBeLessThanOrEqual(0.02);
    }
    expect(karussellFx({ type: 'ride', what: 'go', id: 'schnirkel', x: 0, y: 0 })).toBeUndefined();
  });
});
