// Der Schirmchenflug im Pilzwald (#352 F6, Entscheidung des Vaters vom 31.12.2026: „Jonas schwebt an einem Schirmchen
// von einem großen Pustepilz über die Hüte zum Weltenpilz und zurück. Er lenkt nicht.“): Eintrag in `RIDES` (Spielgerät
// zwischen zwei Halten, eigenes Signal in der Pentatonik), Bau (der große Pustepilz am Pustepilzhain, nur auf freiem
// Moos, daneben der Halt), Strecke (auf dem gemeinsamen Bogen-Modul, gerade vom Halt am Pustepilz auf den Hut des
// Weltenpilzes, die Höhe über allem darunter), Fahren über `step` (hineinlaufen oder antippen, abheben, oben auf dem Hut
// aussteigen, zurück ebenso; die erste Fahrt gemerkt; gelenkt wird nie), leer herbei (`RideRoute.fetch`: so lange steigt
// niemand ein, genau so lange, wie das Bild fliegt), Bild Bild für Bild (Lage, Höhe und Kurs ohne Sprung und ohne Ruck,
// im Tempo von Zug und Schlitten; die Kamera in 2D ohne Sprung, der Schatten auf dem Boden darunter), reduzierte
// Bewegung (am Start, kurz vor der Ankunft mit Abblenden am Ziel; geholt am Halt erst, wenn man einsteigen kann), 2D und
// 3D aus derselben Quelle,
// Gold nur am Halt bis zur ersten Fahrt, Töne. Die Glätte des Bogens prüft zusätzlich der Bogen-Guard
// (mitwachsen-bogen-guard.test.ts, Fahrt `schirmchen`, ohne weiteres Zutun dabei).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { bendFor } from '../../../../lib/games/bend';
import { slopeSteps } from '../../../../lib/games/slide-slope';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { SCHIRM, schirmchenParts } from '../../../../data/games/worlds/pilze/mitwachsen-schirmchen-model';
import { PILZE_MAP, mapColor } from '../../mitwachsen-map';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import { riseCamera, tapCmd, type RideAt, type RideBody } from '../../mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  FAHRT_PACK,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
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
import { MAX_TURN } from '../../test-bogen';
import { hutTop } from './mitwachsen-pilze-riesen-look';
import { pilzField } from './mitwachsen-pilze-feld';
import {
  EASE,
  SCHIRMCHEN,
  SCHIRMCHEN_SPEC,
  liftFor,
  liftOf,
  schirmchen,
  schirmchenExit,
  schirmchenRoute,
} from './mitwachsen-schirmchen';
import {
  FADE_MS,
  FADE_TICKS,
  SCHIRMCHEN_DECOS,
  SCHIRMCHEN_ID,
  schirmchenBodies,
  schirmchenBoxes,
  schirmchenFx,
  sweepOf,
} from './mitwachsen-schirmchen-look';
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
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
/** Takte je Sekunde der Fahr-Engine */
const TPS = 10;
/**
 * So weit (Felder, im Raum samt Höhe) kommt es von einem Bild zum nächsten höchstens, zwei Bilder je Takt: nicht
 * schneller als Zug und Schlitten je Bild fahren (`FRAME_STEP` 0,4 im Bogen-Modul), bis auf das Runden der Dauer auf
 * ganze Takte (`rideTicks`: gemessen 0,393)
 */
const FRAME_STEP = 0.41;
/**
 * So viel ändert sich der Weg je Bild im Raum (samt Höhe) von einem Bild zum nächsten höchstens, ohne das erste Bild aus
 * dem Stand (`CRAWL`, wie bei jeder Fahrt): kein Ruck. Der Bogen-Guard misst den Weg in der Ebene (`MAX_JERK` 0,022);
 * hier zählt auch das Steigen und Sinken. Gemessen höchstens 0,0255 (Seeds 1 und 16, hin und zurück, leer herbei), + 10 %
 */
const MAX_JERK_3D = 0.028;
/**
 * So weit (Felder im Bild von vorn) zieht die Kamera in 2D von einem Bild zum nächsten höchstens, und so viel ändert sich
 * das von Bild zu Bild höchstens (Ruck). Sie hebt sich mit dem Hub über dem Boden des Sitzes (`riseCamera`, je Block
 * 40/44 Feld), zieht also mehr als der Weg in der Ebene: Schon mit festem Boden (nur die Höhe des Flugs) misst sie bis
 * 0,427 je Bild und 0,0347 Ruck. Mit dem gleitenden Boden (`Lift.base`) gemessen höchstens 0,501 und 0,0380 (Seeds 1
 * und 16, hin und zurück), + 10 %. Vor dem Review sprang sie mit dem Feld darunter 3,7 Felder in einem Bild
 */
const CAM_STEP = 0.55;
const CAM_JERK = 0.042;
/** So weit (Bogenmaß) dreht sich die Flugrichtung im Raum von einem Bild zum nächsten höchstens, wie jedes Fahrzeug */
const MAX_TURN_3D = MAX_TURN;

type Spot3 = { readonly x: number; readonly y: number; readonly z: number };
/**
 * Bild für Bild im Raum: größter Weg je Bild, größte Änderung des Wegs (ohne das erste Bild aus dem Stand) und größte
 * Drehung der Flugrichtung; Bilder, in denen es stillsteht, zählen nicht
 */
function motionOf(run: readonly Spot3[]) {
  const v = run
    .slice(1)
    .map((f, i) => [f.x - run[i]!.x, f.y - run[i]!.y, f.z - run[i]!.z] as const)
    .filter((q) => Math.hypot(...q) > 1e-9);
  const len = v.map((q) => Math.hypot(...q));
  const jerk = len.slice(2).map((q, i) => Math.abs(q - len[i + 1]!));
  const turn = v.slice(1).map((q, i) => {
    const a = v[i]!;
    const cos = (q[0] * a[0] + q[1] * a[1] + q[2] * a[2]) / (len[i + 1]! * len[i]!);
    return Math.acos(Math.max(-1, Math.min(1, cos)));
  });
  return { step: Math.max(0, ...len), jerk: Math.max(0, ...jerk), turn: Math.max(0, ...turn), frames: len.length };
}
const OTHERS = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK];
const SAVED = { ...DUG, ...BUILT };
/** Die Welt eines Seeds mit allen Paketen wie im Spiel samt Pilzwald */
const worldFor = (seed: number) => worldOf(seed, [...OTHERS, PILZE_PACK], SAVED);
const SEEDS = seedsFor(seedRange(1, 20), [...SAMPLE_SEEDS, 16]);

/** Wach auf `at` mit Blick `dir`, ohne Tiere, alle Tore offen */
function standing(w: World, at: Point, dir: Dir, more: Partial<State> = {}): State {
  const s = initialState(w, {});
  return {
    ...s,
    sleeping: false,
    wokeAt: -100,
    openGates: OPEN,
    player: { x: at[0], y: at[1], dir },
    animals: [],
    ...more,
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
const own = (events: readonly GameEvent[]) =>
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === SCHIRMCHEN);

/** Die Richtung von `a` zum Nachbarfeld `b` */
const dirOf = (a: Point, b: Point): Dir =>
  (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => a[0] + dx === b[0] && a[1] + dy === b[1],
  )![0];

/** Vor dem Halt `end`: das erste Feld zum Aussteigen dort und die Richtung zum Halt */
function before(w: World, end: 'home' | 'out'): { at: Point; dir: Dir } {
  const r = schirmchenRoute(w)!;
  const at = schirmchenExit(w, end)[0]!;
  return { at, dir: dirOf(at, r.stops[end]) };
}

/**
 * Bis die Figur ausgestiegen ist; liefert Zustand, Ereignisse, die Takte unterwegs (go → arrive) und je Bild (zwei je
 * Takt, nach der glatten Uhr einen halben Takt hinterher) Lage, Höhe und Kurs des Schirmchens, mit reduzierter Bewegung
 * wie bei `reduced`
 */
function fly(s: State, w: World, reduced = false) {
  const events: GameEvent[] = [];
  const frames: RideBody[] = [];
  let [go, arrive] = [-1, -1];
  for (let i = 0; i < 1200 && (s.ride || !events.length); i++) {
    const r = step(s, w, TICK, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
    for (const e of own(r.events)) {
      if (e.what === 'go') go = s.tick;
      if (e.what === 'arrive') arrive = s.tick;
    }
    if (s.ride?.phase === 'go' || own(r.events).some((e) => e.what === 'go'))
      for (const frac of [0, 0.5]) {
        const b = schirmchenBodies(s, w, { ...AT, frac, glide: frac - 0.5, reduced }).find((x) => x.seat);
        if (b) frames.push(b);
      }
  }
  return { s, events, ticks: arrive - go, frames };
}

describe('Schirmchenflug: Eintrag', () => {
  it('ein Spielgerät zwischen zwei Halten im Pilzwald, vom ersten Besuch an da, eigenes Signal in der Pentatonik', () => {
    expect(SCHIRMCHEN_SPEC).toMatchObject({ id: 'schirmchen', gate: 'pilze', ferry: true });
    expect(SCHIRMCHEN_SPEC.loop ?? SCHIRMCHEN_SPEC.slide ?? SCHIRMCHEN_SPEC.out).toBeUndefined();
    expect(SCHIRMCHEN_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(pack.rules?.more).toContain(schirmchen);
    expect(pack.sights!.map((x) => x.id)).toContain('halt:schirmchen');
    expect('links' in schirmchen).toBe(false); // es verbindet keine Welten
    // Tempo wie Zug und Schlitten (je Takt höchstens 0,8 Felder), keine feste Dauer: `ticks` halten nur Ausreißer
    expect(SCHIRMCHEN_SPEC.pace).toBeLessThanOrEqual(0.8);
    const own: readonly string[] = [SCHIRMCHEN_SPEC.color, ...Object.values(PILZE_COLORS.schirmchen).flat()];
    expect(own).not.toContain(GOLD.side);
    expect(own).not.toContain(GOLD.top);
  });

  it('Karte: der große Pustepilz cremeweiß wie das Schirmchen', () => {
    expect(PILZE_MAP.schirmchen).toBe(SCHIRMCHEN_SPEC.color);
  });
});

describe('Schirmchenflug: Bau und Strecke', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)(
    'Seed %i: der große Pustepilz am Hain, der Halt daneben auf Moos, gerade auf den Hut des Weltenpilzes, hoch über allem',
    (seed) => {
      const w = worldFor(seed);
      const at = pilzField(w)!;
      const pilz = at(...PILZE.schirmchen.pilz);
      expect([w.cell(...pilz).deco, w.cell(...pilz).solid]).toEqual(['schirmchenpilz', true]);
      expect(mapColor(w.cell(...pilz))).toBe(PILZE_MAP.schirmchen);
      const r = schirmchenRoute(w)!;
      expect(r).toBeDefined();
      expect(r.stops).toEqual({ home: at(...PILZE.schirmchen.halt), out: at(...PILZE.schirmchen.hut) });
      expect(r.path[0]).toEqual(r.stops.home);
      expect(r.path.at(-1)).toEqual(r.stops.out);
      expect(r.path.every((p) => r.on.has(key(p)))).toBe(true);
      expect(r).toMatchObject({ air: true, solo: true, both: true, fetch: true, ease: EASE });
      const home = w.cell(...r.stops.home);
      expect([home.deco, home.ground, home.solid]).toEqual([null, 'moss', false]);
      const out = w.cell(...r.stops.out);
      expect([out.deco, out.h, out.note]).toEqual(['weltenpilz', PILZE.weltenpilz.hut.top, undefined]);
      // die Höhe: vom Moos über alles darunter auf den Hut, nie darin (Riesenpilze bis unter ihren Hut gezählt)
      const b = bendFor(r)!;
      const lift = liftFor(r)!;
      expect([lift.from, lift.to]).toEqual([home.h, out.h]);
      expect(lift.length).toBeCloseTo(b.curve.length, 6);
      for (let s = 0.5; s <= b.curve.length - 0.5; s += 0.05) {
        const q = b.curve.at(s);
        const c = w.cell(Math.round(q.x), Math.round(q.y));
        const under = c.deco === 'riesenpilz' ? c.h + hutTop(c.note ?? 0) : c.h;
        expect(lift.at(s), `${s.toFixed(2)} über ${c.deco ?? c.ground}`).toBeGreaterThanOrEqual(under);
      }
      // Aussteigen: frei und begehbar, unten auf Moos, oben auf dem Hut
      for (const end of ['home', 'out'] as const)
        for (const p of schirmchenExit(w, end)) {
          expect(standHeight(w, OPEN, ...p), key(p)).toBe(end === 'home' ? home.h : out.h);
          expect(w.cell(...p).deco === null || w.cell(...p).deco === 'weltenpilz', key(p)).toBe(true);
        }
    },
  );

  it('ohne Pilzwald kein Schirmchen', () => {
    expect(schirmchenRoute(worldOf(1, OTHERS, SAVED))).toBeUndefined();
  });

  it('die Höhe: an beiden Enden flach, dazwischen eben über den Hüten, stetig; der Weg samt Höhe länger als ohne', () => {
    const l = liftOf(20, 1, 5, 6.6);
    const mid = (20 * (PILZE.schirmchen.vorn + 1 - PILZE.schirmchen.hinten)) / 2;
    expect([l.at(0), l.at(20), l.at(mid)]).toEqual([1, 5, 6.6]);
    const d = 1e-3;
    expect(Math.abs(l.at(d) - l.at(0)) / d).toBeLessThan(0.05);
    expect(Math.abs(l.at(20) - l.at(20 - d)) / d).toBeLessThan(0.05);
    const z = Array.from({ length: 401 }, (_, i) => l.at(i / 20));
    const steps = slopeSteps(z);
    expect(steps.step).toBeLessThan(0.05);
    expect(l.way(20)).toBeGreaterThan(20.5);
    expect(l.way(20)).toBeLessThan(20 + 5.6 + 1.6);
    expect(l.way(0)).toBe(0);
  });
});

describe('Schirmchenflug: fahren', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)(
    'Seed %i: hineinlaufen, hinauf auf den Hut, dort aussteigen; zurück ebenso; die erste Fahrt gemerkt',
    (seed) => {
      const w = worldFor(seed);
      const r = schirmchenRoute(w)!;
      const a = before(w, 'home');
      let s = standing(w, a.at, a.dir);
      expect(parked(SCHIRMCHEN_SPEC, r, s, w)?.seat).toEqual(r.stops.home);
      const b = play(s, w, [{ type: 'move', dir: a.dir, fresh: true }]);
      expect(own(b.events).map((e) => e.what)).toContain('board');
      expect(b.s.ride?.id).toBe(SCHIRMCHEN);
      const done = fly(b.s, w);
      s = done.s;
      expect(s.ride).toBeUndefined();
      expect(schirmchenExit(w, 'out').map(key)).toContain(key([s.player.x, s.player.y]));
      expect(ridden(s.packs, SCHIRMCHEN)).toBe(true);
      const whats = own(done.events).map((e) => e.what);
      expect(whats).toContain('arrive');
      expect(whats).toContain('alight');
      // zurück: oben steht es jetzt, hineinlaufen, unten aussteigen
      expect(parked(SCHIRMCHEN_SPEC, r, s, w)?.seat).toEqual(r.stops.out);
      const o = before(w, 'out');
      expect([s.player.x, s.player.y]).toEqual(o.at);
      const back = play({ ...s, player: { ...s.player, dir: o.dir } }, w, [{ type: 'move', dir: o.dir, fresh: true }]);
      expect(back.s.ride?.id).toBe(SCHIRMCHEN);
      const home = fly(back.s, w);
      expect(schirmchenExit(w, 'home').map(key)).toContain(key([home.s.player.x, home.s.player.y]));
      expect(parked(SCHIRMCHEN_SPEC, r, home.s, w)?.seat).toEqual(r.stops.home);
      // gut 3 s in der Luft, hin wie zurück gleich (Tempo wie Zug und Schlitten längs dessen, was man sieht)
      expect(done.ticks / TPS).toBeGreaterThan(2.5);
      expect(done.ticks / TPS).toBeLessThan(6);
      expect(Math.abs(home.ticks - done.ticks)).toBeLessThanOrEqual(1);
    },
  );

  it('gelenkt wird nie: ein Pfeil unterwegs winkt nur, es fliegt weiter', () => {
    const w = worldFor(1);
    const a = before(w, 'home');
    let s = play(standing(w, a.at, a.dir), w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    s = play(
      s,
      w,
      Array.from({ length: 30 }, () => TICK),
    ).s;
    expect(s.ride?.phase).toBe('go');
    const pos = s.ride!.pos;
    const waved = play(s, w, [{ type: 'move', dir: 'n', fresh: true }]);
    expect(waved.s.ride?.id).toBe(SCHIRMCHEN);
    expect(waved.s.ride?.pos).toBe(pos);
    expect(own(waved.events).map((e) => e.what)).toEqual(['wave']);
  });

  it('Antippen von nah steigt ein wie hineinlaufen', () => {
    const w = worldFor(1);
    const a = before(w, 'home');
    const s = standing(w, a.at, a.dir);
    const body = schirmchenBodies(s, w, AT)[0]!;
    const tap = tapCmd(body, s.player);
    expect(tap.ride).toBe(SCHIRMCHEN);
    expect(play(s, w, [tap]).s.ride?.id).toBe(SCHIRMCHEN);
  });

  it('leer herbei: an den leeren Halt gerufen, schwebt es so lange, wie das Bild fliegt; bis dahin steigt niemand ein', () => {
    const w = worldFor(1);
    const r = schirmchenRoute(w)!;
    const a = before(w, 'home');
    // es steht oben (zuletzt dort angekommen), das Kind unten neben dem Halt
    let s = standing(w, a.at, a.dir, { docked: { schirmchen: 'out' } });
    expect(parked(SCHIRMCHEN_SPEC, r, s, w)?.seat).toEqual(r.stops.out);
    const called = play(s, w, [TICK]);
    s = called.s;
    expect(own(called.events).map((e) => e.what)).toEqual(['appear']);
    expect(parked(SCHIRMCHEN_SPEC, r, s, w)?.seat).toEqual(r.stops.home);
    // so viele Takte wie das Bild fliegt (`sweepOf`, gerechnet wie die Engine fährt)
    const n = sweepOf(r, 'home').length - 1;
    expect(s.fetching).toEqual({ id: SCHIRMCHEN, until: s.tick + n + 1 });
    expect(n / TPS).toBeGreaterThan(2.5);
    // im Bild: vom Hut herab zum Halt, Bild für Bild ohne Sprung, leer
    const spots: RideBody[] = [];
    let cur = s;
    for (let k = 0; k <= n + 2; k++) {
      for (const frac of [0, 0.5]) {
        const b = schirmchenBodies(cur, w, { ...AT, frac, glide: frac - 0.5 })[0]!;
        expect(b.seat).toBeUndefined();
        spots.push(b);
      }
      // hineinlaufen stößt nur an, bis es da ist
      const t = play(cur, w, [{ type: 'move', dir: a.dir, fresh: true }]);
      if (cur.tick + 1 < cur.fetching!.until) expect(t.s.ride, `Takt ${k}`).toBeUndefined();
      cur = play(cur, w, [TICK]).s;
    }
    expect(spots[0]!.z).toBeCloseTo(w.cell(...r.stops.out).h, 1);
    expect(spots.at(-1)!.z).toBe(w.cell(...r.stops.home).h);
    const m = motionOf(spots);
    expect(m.frames).toBeGreaterThan(40);
    expect(m.step).toBeLessThanOrEqual(FRAME_STEP);
    expect(m.jerk).toBeLessThanOrEqual(MAX_JERK_3D);
    expect(m.turn).toBeLessThanOrEqual(MAX_TURN_3D);
    // danach steigt es ein
    expect(play(cur, w, [{ type: 'move', dir: a.dir, fresh: true }]).s.ride?.id).toBe(SCHIRMCHEN);
  });
});

describe('Schirmchenflug: Bild', () => {
  afterEach(() => forgetWorlds(1));

  it.each([1, 16])(
    'Seed %i: Bild für Bild glatt: Lage, Höhe und Kurs ohne Sprung und ohne Ruck, im Tempo von Zug und Schlitten',
    (seed) => {
      const w = worldFor(seed);
      const a = before(w, 'home');
      const s = play(standing(w, a.at, a.dir), w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
      const { frames, s: after } = fly(s, w);
      const o = before(w, 'out');
      const back = play(after, w, [{ type: 'move', dir: o.dir, fresh: true }]).s;
      for (const run of [frames, fly(back, w).frames]) {
        expect(run.length).toBeGreaterThan(40);
        const m = motionOf(run);
        expect(m.step).toBeLessThanOrEqual(FRAME_STEP);
        expect(m.jerk).toBeLessThanOrEqual(MAX_JERK_3D);
        expect(m.turn).toBeLessThanOrEqual(MAX_TURN_3D);
        // geradeaus: der Kurs bleibt (ohne Lenken, ohne Schaukeln)
        expect(
          slopeSteps(
            run.map((f) => f.yaw!),
            true,
          ).step,
        ).toBeLessThan(0.01);
        // hoch in der Luft über den Reihen gezeichnet, ohne Fleck unter den Füßen, dafür einer auf dem Boden darunter;
        // die Kamera in 2D hebt sich mit
        const top = PILZE.weltenpilz.hut.top + PILZE.schirmchen.ueber;
        const high = run.filter((f) => Math.abs(f.z - top) < 1e-6);
        expect(high.length).toBeGreaterThan(5);
        for (const f of high) {
          expect(f).toMatchObject({ aloft: true, foot: 0, seat: true, rise: true });
          expect(f.shade).toBeLessThan(f.z - 0.5);
        }
        // in der Luft immer ein Fleck auf dem Boden darunter (nie darüber)
        for (const f of run) if (f.foot === 0) expect(f.shade).toBeLessThanOrEqual(f.z + 1e-9);
      }
    },
  );

  it.each([1, 16])(
    'Seed %i: die Kamera in 2D Bild für Bild ruhig: ohne Sprung und ohne Ruck, hin und zurück (Review: sprang über Rampe, Moos und Hut)',
    (seed) => {
      const w = worldFor(seed);
      const a = before(w, 'home');
      const s = play(standing(w, a.at, a.dir), w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
      const out = fly(s, w);
      const o = before(w, 'out');
      const back = fly(play(out.s, w, [{ type: 'move', dir: o.dir, fresh: true }]).s, w);
      for (const run of [out.frames, back.frames]) {
        // wie `camera()` der Spielseite: die Figur sitzt im Sitz, die Kamera hebt sich vom Boden des Sitzes aus
        const cam = run.map((f) => ({
          ...riseCamera(f, f, w.cell(Math.round(f.x), Math.round(f.y)).h),
          z: 0,
        }));
        const m = motionOf(cam);
        expect(m.frames).toBeGreaterThan(40);
        expect(m.step, 'Weg der Kamera je Bild').toBeLessThanOrEqual(CAM_STEP);
        expect(m.jerk, 'Ruck der Kamera').toBeLessThanOrEqual(CAM_JERK);
        // an beiden Enden (fast) auf dem Boden des Halts, am Halt selbst genau: kein Sprung beim Ein- und Aussteigen
        for (const f of [run[0]!, run.at(-1)!]) expect(f.z - f.base!).toBeCloseTo(0, 1);
        const lift = liftFor(schirmchenRoute(w)!)!;
        expect([lift.base(0), lift.base(lift.length)]).toEqual([lift.from, lift.to]);
      }
    },
  );

  it('das Kind hängt mit beiden Händen am Samenkorn, über dem Kopf', () => {
    const with_ = schirmchenParts({ rider: true, gold: false });
    const without = schirmchenParts({ rider: false, gold: false });
    expect(with_.length).toBeGreaterThan(without.length);
    const hands = with_.filter((p) => p[6] === '#e9b48e' && p[5] === 0.08 && p[4] === 0.09);
    expect(hands.length).toBe(2);
    for (const h of hands) expect(h[2] + h[5]).toBeCloseTo(SCHIRM.grip + SCHIRM.gripH, 6);
    const head = Math.max(...with_.filter((p) => p[6] === '#c9a35b').map((p) => p[2] + p[5]));
    expect(SCHIRM.grip).toBeGreaterThan(head);
  });

  it('Gold nur im Ring am Halt bis zur ersten Fahrt; unterwegs und danach ohne', () => {
    const w = worldFor(1);
    const a = before(w, 'home');
    const gold = (bodies: readonly RideBody[]) =>
      bodies.filter((b) => b.parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top)).map((b) => b.id);
    const s = standing(w, a.at, a.dir);
    expect(gold(schirmchenBodies(s, w, AT))).toEqual([SCHIRMCHEN_ID]);
    const riding = play(s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    expect(gold(schirmchenBodies(riding, w, AT))).toEqual([]);
    const done = fly(riding, w).s;
    expect(gold(schirmchenBodies(done, w, AT))).toEqual([]);
    // außerhalb des Pilzwalds kein Schirmchen
    const away = standing(w, w.homes.lichtung.bed, 's');
    expect(schirmchenBodies(away, w, AT)).toEqual([]);
  });

  it('bei reduzierter Bewegung kein Flug: am Start, solange die Regeln fliegen, kurz vor der Ankunft mit Abblenden ans Ziel, dann gleich aussteigen', () => {
    const w = worldFor(1);
    const r = schirmchenRoute(w)!;
    const a = before(w, 'home');
    const reduced = { ...AT, reduced: true };
    let s = play(standing(w, a.at, a.dir), w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    const spot = (b: RideBody) => `${b.x.toFixed(3)},${b.y.toFixed(3)},${b.z.toFixed(3)}`;
    const home = { x: r.stops.home[0], y: r.stops.home[1], z: w.cell(...r.stops.home).h };
    const out = { x: r.stops.out[0], y: r.stops.out[1], z: w.cell(...r.stops.out).h };
    // Takt für Takt bis zum Aussteigen: wo es steht, ob es abblendet, wann es aufsetzt und das Kind aussteigt
    const seen: { tick: number; at: string; fade?: string; phase?: string }[] = [];
    let [arrive, alight] = [-1, -1];
    for (let i = 0; i < 400 && alight < 0; i++) {
      const b = schirmchenBodies(s, w, reduced)[0]!;
      seen.push({ tick: s.tick, at: spot(b), fade: b.fade?.key, phase: s.ride?.phase });
      if (b.fade) expect(b.fade.ms).toBe(FADE_MS);
      const t = play(s, w, [TICK]);
      s = t.s;
      for (const e of own(t.events)) {
        if (e.what === 'arrive') arrive = s.tick;
        if (e.what === 'alight') alight = s.tick;
      }
    }
    const flying = seen.filter((f) => f.phase);
    // zwei Stände: am Start (auch in der Luft der Regeln), dann am Ziel; nie dazwischen
    expect([...new Set(flying.map((f) => f.at))]).toEqual([spot(home as RideBody), spot(out as RideBody)]);
    const jump = flying.findIndex((f) => f.at === spot(out as RideBody));
    // erst kurz vor der Ankunft, genau dann blendet es ab (ein neuer Schlüssel, der bis zum Aufsetzen bleibt)
    expect(flying.slice(0, jump).every((f) => f.fade === undefined)).toBe(true);
    expect(flying.slice(jump).every((f) => f.fade === 'flug:out')).toBe(true);
    const at = flying[jump]!.tick;
    expect(arrive - at).toBeGreaterThanOrEqual(FADE_TICKS - 1);
    expect(arrive - at).toBeLessThanOrEqual(FADE_TICKS + 1);
    // aussteigen gleich danach: höchstens gut 2 s nach dem Sprung, nicht mehr gut 4 s am Ziel ohne Regung
    expect(alight - at).toBeLessThanOrEqual(FADE_TICKS + 12);
    expect((arrive - flying.find((f) => f.phase === 'go')!.tick) / TPS).toBeGreaterThan(2.5);
    expect(FADE_MS).toBeLessThanOrEqual(1000);
    expect(FADE_TICKS * 100).toBeGreaterThanOrEqual(FADE_MS);
    // das Abheben selbst blendet nicht mehr ab (der Sprung kommt erst kurz vor dem Ziel)
    expect(schirmchenFx({ type: 'ride', what: 'go', id: SCHIRMCHEN, x: 0, y: 0 })).not.toHaveProperty('fade');
  });

  it('bei reduzierter Bewegung geholt: am anderen Halt, bis man einsteigen kann; dann mit Abblenden am Halt', () => {
    const w = worldFor(1);
    const r = schirmchenRoute(w)!;
    const a = before(w, 'home');
    const reduced = { ...AT, reduced: true };
    let s = play(standing(w, a.at, a.dir, { docked: { schirmchen: 'out' } }), w, [TICK]).s;
    const until = s.fetching!.until;
    const keys = new Set<string>();
    for (let k = 0; s.tick < until + FADE_TICKS + 2; k++) {
      const b = schirmchenBodies(s, w, reduced)[0]!;
      const stop = [Math.round(b.x), Math.round(b.y)];
      const boards = play(s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s.ride?.id === SCHIRMCHEN;
      // am Halt im Bild genau dann, wenn Hineinlaufen einsteigt; vorher steht es oben auf dem Hut
      expect(stop, `Takt ${s.tick}`).toEqual(boards ? r.stops.home : r.stops.out);
      expect(b.z).toBe(w.cell(...(boards ? r.stops.home : r.stops.out)).h);
      // abblenden genau in dem Bild, in dem es am Halt erscheint, danach nicht wieder
      expect(!!b.fade, `Takt ${s.tick}`).toBe(s.tick >= until && s.tick < until + FADE_TICKS);
      if (b.fade) keys.add(b.fade.key);
      s = play(s, w, [TICK]).s;
    }
    expect(keys.size).toBe(1);
  });

  it('2D und 3D gleich: der große Pustepilz aus derselben Quelle, das Schirmchen ein Körper', () => {
    const v2 = viewWith(null);
    for (const d of SCHIRMCHEN_DECOS) {
      expect(v2.decos[d]).toBe(schirmchenBoxes);
      expect(view3d.decos[d]).toBe(schirmchenBoxes);
    }
    const w = worldFor(1);
    const pilz = pilzField(w)!(...PILZE.schirmchen.pilz);
    const boxes = schirmchenBoxes(w, w.cell(...pilz), ...pilz);
    expect(boxes.length).toBeGreaterThan(10);
    // groß (gut doppelt so breit wie der größte Pustepilz im Hain), höchstens ein Viertel Feld über sein Feld hinaus, nie
    // bis an das Kind am Halt daneben; vorn durchscheinend
    const r = schirmchenRoute(w)!;
    const halt = r.stops.home;
    const kid = 0.25; // halbe Breite der Figur mit Rand
    for (const bx of boxes) {
      expect(bx[0]).toBeGreaterThanOrEqual(pilz[0] - 0.25);
      expect(bx[0] + bx[3]).toBeLessThanOrEqual(pilz[0] + 1.25);
      expect(bx[1]).toBeGreaterThanOrEqual(pilz[1] - 0.25);
      expect(bx[1] + bx[4]).toBeLessThanOrEqual(pilz[1] + 1.25);
      // Ecke eines Felds bei ganzen Zahlen: das Kind steht um die Mitte des Halts (+ 0,5)
      const apart =
        bx[0] + bx[3] <= halt[0] + 0.5 - kid ||
        bx[0] >= halt[0] + 0.5 + kid ||
        bx[1] + bx[4] <= halt[1] + 0.5 - kid ||
        bx[1] >= halt[1] + 0.5 + kid;
      expect(apart).toBe(true);
    }
    expect(Math.max(...boxes.map((bx) => bx[3]))).toBeGreaterThan(2 * 0.66);
    expect(boxes.some((bx) => bx[8] === 'see')).toBe(true);
    const a = before(w, 'home');
    const s = standing(w, a.at, a.dir);
    expect(v2.bodies!(s, w, AT).filter((b) => b.id === SCHIRMCHEN_ID).length).toBe(1);
  });
});

describe('Schirmchenflug: Töne', () => {
  it('leise, in der Pentatonik, nichts im Takt: beim Abheben einmal das Signal, sonst je Ereignis ein, zwei Töne', () => {
    const fx = (what: RideEvent['what']) => schirmchenFx({ type: 'ride', what, id: SCHIRMCHEN, x: 0, y: 0 });
    expect(fx('go')!.score.map((t) => t[0])).toEqual([...SCHIRMCHEN_SPEC.signal]);
    for (const what of ['board', 'go', 'arrive', 'alight', 'appear', 'nudge', 'wave', 'snore'] as const)
      for (const [f, , , gain] of fx(what)!.score) {
        expect(penta(f), `${what} ${f}`).toBe(true);
        expect(gain, what).toBeLessThanOrEqual(0.035);
      }
    expect(fx('board')).toMatchObject({ who: 'player', heart: true });
    expect(fx('alight')).toMatchObject({ who: 'player', heart: true });
    expect(fx('stop')?.score).toEqual([]);
    expect(schirmchenFx({ type: 'ride', what: 'go', id: 'karussell', x: 0, y: 0 })).toBeUndefined();
  });
});
