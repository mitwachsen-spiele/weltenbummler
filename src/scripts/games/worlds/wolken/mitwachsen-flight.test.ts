// Glitzi fliegt (Lieferung 4, Plan docs/games/wolkenwelt.md, Tests „Strecken“, „Drache“): die drei Strecken des ersten
// Flugs (Lichtung, Gletschertal, Grotte) enden neben der Torplatte des Wolkentors, nie über einer Torplatte, je Fahrt
// 15–30 s; als Begleiter nach dem Glitzerfeuer (#33) seit #47 von Bett zu Bett (Kissen am Lichtungsbett ↔ Kissen am
// Wolkenbett, auch die Festfahrt endet am Lichtungsbett; Regressions-Seeds 48, 6, 147: die längsten Flüge, gemessen in
// #45); einsteigen am Kissen, fliegen, landen, als Bote weiter bis zum
// Glitzerfeuer, danach als Begleiter; nie zwei Glitzis (Bote und Fahrzeug). Reine Regeln über
// `step` mit den Paketen wie im Spiel (Eis-Welt, Grotte, Wolkenwelt, Fahr-Engine), mit eingeschaltetem Schalter.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, animalId, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { BESIDE, inBay, plateRow } from '../../mitwachsen-bay';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { BRIDGE_SIGHTS } from './mitwachsen-bruecken';
import { canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  WOLKEN_PACK,
  seedRange,
  seedsFor,
} from '../../test-worlds';
import { BACK, DRACHE, STAY, cushionOf, saddled } from './mitwachsen-drache';
import { FLIGHT_ID, flightBodies, flightFx } from './mitwachsen-flight-look';
import { HOVER, LOOP_AT, LOOP_R, WOLKEN_SPEC, buddyRoute, drache, feastRoute, flightRoute } from './mitwachsen-flight';
import { bettOf, withBett } from './mitwachsen-wolken-save';

/**
 * Regressions-Seeds der Flüge (#47): die längsten Flüge Lichtungsbett → Wolkenbett über Seeds 1–900 (#45: Seed 48 mit
 * 354 Feldern, dann 6 und 147, alle mit langem Wolkensteg; seit U4 #48, Steg gekürzt: 48 mit 216, 6 mit 207, dann 273
 * mit 202; seit U5 #49, Layout V2: 48 mit 206, 6 mit 197, 273 mit 192, neu 123 mit 191); hier statt in `REGRESSION_SEEDS`, weil sie nur die Flüge prüfen und dort jeden Eigenschafts-Test aller
 * Pakete um drei Welten verlängerten. Nur anhängen, nie streichen
 */
export const FLIGHT_SEEDS: readonly number[] = [48, 6, 147, 273, 123];
/** Seeds der Strecken-Tests: Stichprobe bzw. 1–20 im tiefen Lauf, dazu die Regressions-Seeds der Flüge */
const ROUTE_SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), ...FLIGHT_SEEDS])];
/** Takte eines Flugs der Länge `len` wie `rideTicks` (Paket der Fahrzeuge): nie mehr als 10 % über dem Tempo */
const flightTicks = (len: number) => {
  const pace = WOLKEN_SPEC.pace!;
  return Math.min(Math.max(200, Math.ceil(len / (pace * 1.1))), Math.max(150, Math.round(len / pace)));
};

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK];
const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle'];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const AT = { now: 0, frac: 1, reduced: false, lit: false };

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

const ALL_MET = REGIONS.filter((r) => BEDS.includes(r.id)).flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);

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
const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);
const rides = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'ride' && e.id === 'wolken' ? [e.what] : []));

/** Wach am Bett `realm`, Glitzi wach und bereit an diesem Bett (`packs`: mehr Spielstand), alle Arten getroffen */
function ready(w: World, realm: RegionId, packs: Record<string, unknown> = {}, open = ['eis', 'hoehle']): State {
  const s0 = initialState(w, {
    openGates: open as State['openGates'],
    met: [...ALL_MET],
    packs: withBett({ fahrt: { wolken: { stage: 'bereit' } }, ...packs }, realm),
  });
  const [bx, by] = w.homes[realm].bed;
  return run({ ...s0, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }, ...ticks(2)]).s;
}

/** Als Begleiter schläft er morgens am Bett (#33): hineinlaufen weckt ihn, dann liegt er mit Sattel auf dem Kissen */
function woken(s: State, w: World): State {
  const d = glitzi(s);
  if (!d?.nap) return s;
  const near = beside(s, w, [d.x, d.y])!;
  return run(near, w, [{ type: 'move', dir: near.player.dir }, ...ticks(2)]).s;
}

/** Die Figur steht auf einem Nachbarfeld von `p` und schaut dorthin; null, wenn keins frei ist */
function beside(s: State, w: World, p: Point): State | null {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (standHeight(w, s.openGates, x, y) === null || s.animals.some((a) => a.x === x && a.y === y)) continue;
    if (!canStep(w, s.openGates, x, y, ...p)) continue;
    return { ...s, player: { x, y, dir } };
  }
  return null;
}

/** Einsteigen (neuer Druck zum Sitz) und fahren, bis die Figur ausgestiegen ist */
function fly(s: State, w: World, seat: Point): Run {
  const near = beside(s, w, seat)!;
  const r = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
  const all = [...r.events];
  let cur = r.s;
  for (let i = 0; i < 400 && (cur.ride || i === 0); i++) {
    const t = run(cur, w, [TICK]);
    cur = t.s;
    all.push(...t.events);
  }
  return { s: cur, events: all };
}

describe('Glitzi fliegt: Strecken', () => {
  it('die Seeds der Strecken liegen in allen vier Lagen des Gangs (Süd, Nord, West, Ost)', () => {
    const lagen = new Set(ROUTE_SEEDS.map((seed) => worldFor(seed).gates.get('wolken')!.out.join()));
    expect([...lagen].sort()).toEqual(['-1,0', '0,-1', '0,1', '1,0']);
  });

  it.each(ROUTE_SEEDS)(
    'Seed %i: erster Flug von jedem Bett: vom Kissen bis neben die Torplatte des Wolkentors, nie über eine Torplatte, 15–30 s, höchstens 13,2 Felder je s; als Begleiter von Bett zu Bett (Lichtung ↔ Wolkenbett, Festfahrt bis zum Lichtungsbett), aus Gletschertal und Grotte bis neben die Platte',
    (seed) => {
      const w = worldFor(seed);
      const g = w.gates.get('wolken')!;
      const bad: string[] = [];
      const check = (name: string, r: ReturnType<typeof flightRoute>) => {
        if (!r) return void bad.push(`${name}: keine Strecke`);
        if (!r.air) bad.push(`${name}: fliegt nicht`);
        if (r.path.some(([x, y]) => w.cell(x, y).plate)) bad.push(`${name}: über eine Torplatte`);
        if (r.path.some((p, i) => i > 0 && Math.abs(p[0] - r.path[i - 1]![0]) + Math.abs(p[1] - r.path[i - 1]![1]) > 1))
          bad.push(`${name}: springt`);
        for (const end of [r.stops.home, r.stops.out])
          if (standHeight(w, [], ...end) === null) bad.push(`${name}: Halt ${key(end)} nicht begehbar`);
        const len = r.path.length - 1;
        const t = flightTicks(len);
        if (len / t > WOLKEN_SPEC.pace! * 1.1 || t > 300) bad.push(`${name}: ${len} Felder in ${t / 10} s`);
      };
      for (const bett of BEDS) {
        const r = flightRoute(w, bett);
        check(bett, r);
        if (!r) continue;
        if (key(r.stops.home) !== key(cushionOf(w, bett)!)) bad.push(`${bett}: nicht vom Kissen`);
        if (![BESIDE, -BESIDE].some((u) => key(plateRow(g, u)) === key(r.stops.out))) bad.push(`${bett}: Landung`);
        if (!r.oneway) bad.push(`${bett}: nicht nur hin`);
        const up = r.path.filter((p) => key(p) === key(r.path[0]!)).length - 1;
        if (up !== (bett === 'eis' ? 0 : HOVER)) bad.push(`${bett}: Aufstieg ${up}`);
      }
      // als Begleiter (#33): von jedem Bett, an dem er liegen kann; seit #47 von Bett zu Bett (Lichtung ↔ Wolkenbett)
      const other: Partial<Record<RegionId, RegionId>> = { lichtung: 'wolken', wolken: 'lichtung' };
      const deep = [BESIDE, -BESIDE].map((u) =>
        key([g.mid[0] + g.out[0] * g.deep - g.out[1] * u, g.mid[1] + g.out[1] * g.deep + g.out[0] * u]),
      );
      for (const bett of [...BEDS, 'wolken'] as const) {
        const p = buddyRoute(w, bett);
        check(`Begleiter ${bett}`, p);
        if (!p) continue;
        if (key(p.stops.home) !== key(cushionOf(w, bett)!)) bad.push(`Begleiter ${bett}: nicht vom Kissen`);
        // zwischen Lichtung und Wolkenwelt bis aufs Kissen am anderen Bett; aus Gletschertal und Grotte neben die Platte
        const there = other[bett];
        const beside = [BESIDE, -BESIDE].some((u) => key(plateRow(g, u)) === key(p.stops.out));
        const goal = there ? key(p.stops.out) === key(cushionOf(w, there)!) : beside;
        if (!goal) bad.push(`Begleiter ${bett}: Ziel ${key(p.stops.out)}`);
        if (!p.oneway) bad.push(`Begleiter ${bett}: nicht nur hin`);
        // durch den Gang des Wolkentors (nie über Felsen in die Wolkenwelt)
        if (there && !p.path.some((c) => deep.includes(key(c)))) bad.push(`Begleiter ${bett}: nicht durch den Gang`);
      }
      // die Festfahrt (#26): Schleife über die Lichtung vor der Bucht, dann wie der Heimflug aufs Kissen am Lichtungsbett
      const f = feastRoute(w);
      check('Festfahrt', f);
      if (f) {
        if (key(f.stops.home) !== key(cushionOf(w, 'wolken')!)) bad.push('Festfahrt: nicht vom Kissen');
        if (key(f.stops.out) !== key(cushionOf(w, 'lichtung')!)) bad.push(`Festfahrt: Ziel ${key(f.stops.out)}`);
        // die Schleife: eine Raute um ihre Mitte (`LOOP_AT` vor der Landung neben der Platte, Halbmesser `LOOP_R`)
        const loop = Math.max(
          ...[BESIDE, -BESIDE].map((u) => {
            const land = plateRow(g, u);
            const mid: Point = [land[0] - g.out[0] * LOOP_AT, land[1] - g.out[1] * LOOP_AT];
            return f.path.filter(([x, y]) => Math.abs(Math.abs(x - mid[0]) + Math.abs(y - mid[1]) - LOOP_R) <= 1)
              .length;
          }),
        );
        if (loop < LOOP_R * 4) bad.push(`Festfahrt: keine Schleife (${loop})`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Glitzi fliegt: Regeln', () => {
  it.each(BEDS)(
    'vom Bett %s: am Kissen mit Sattel, einsteigen, fliegen, neben der Torplatte landen, dann als Bote zum Glitzerfeuer',
    (bett) => {
      const w = worldFor(1);
      const s = ready(w, bett);
      expect(glitzi(s)).toBeUndefined(); // kein Wesen: Er liegt mit Sattel auf dem Kissen
      expect(saddled(s)).toBe(true);
      const r = drache.route(w, s)!;
      expect(parked(WOLKEN_SPEC, r, s, w)?.seat).toEqual(cushionOf(w, bett));
      const body = flightBodies(s, w, AT).find((b) => b.id === FLIGHT_ID)!;
      expect([body.x, body.y]).toEqual(cushionOf(w, bett));
      expect(body.key.endsWith(':100')).toBe(true); // Goldsaum, die Figur sitzt noch nicht, Flügel in Ruhe
      const flown = fly(s, w, r.stops.home);
      expect(rides(flown.events)).toEqual(expect.arrayContaining(['board', 'go', 'arrive', 'alight']));
      const g = w.gates.get('wolken')!;
      const { x, y } = flown.s.player;
      expect(
        inBay(g, x, y) ||
          Math.max(...[BESIDE, -BESIDE].map((u) => -Math.hypot(x - plateRow(g, u)[0], y - plateRow(g, u)[1]))) >= -2,
      ).toBe(true);
      expect(ridden(flown.s.packs, 'wolken')).toBe(true);
      expect(stageOf(flown.s.packs, 'wolken')).toBe('bereit');
      const d = glitzi(flown.s)!;
      expect(d).toBeDefined(); // wieder der Bote, neben der Figur
      expect(saddled(flown.s)).toBe(false);
      expect(flightBodies(flown.s, w, AT).some((b) => b.id === FLIGHT_ID)).toBe(false); // nie zwei Glitzis
      // auf die Torplatte, still stehen: das Glitzerfeuer, das Tor geht auf, ab dann das Pendel
      const onPlate = { ...flown.s, player: { x: plateRow(g, 0)[0], y: plateRow(g, 0)[1], dir: 'n' as Dir } };
      const fire = run(onPlate, w, ticks(140));
      expect(fire.s.openGates).toContain('wolken');
      expect(stageOf(fire.s.packs, 'wolken')).toBe('offen');
      expect(glitzi(fire.s)?.buddy).toBe(true); // er bleibt als Begleiter (#33)
      expect(flightBodies(fire.s, w, AT).some((b) => b.id === FLIGHT_ID)).toBe(false);
    },
  );

  it('im Flug: er hält nie vor Tieren, die Figur steht in den Regeln auf dem Feld unter ihm; im Bild hoch in der Luft, mit ihr im Sattel', () => {
    const w = worldFor(1);
    const s = ready(w, 'lichtung');
    const r = drache.route(w, s)!;
    const near = beside(s, w, r.stops.home)!;
    let cur = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, ...ticks(80)]).s;
    expect(cur.ride?.id).toBe('wolken');
    const mid = r.path[Math.floor(cur.ride!.pos)]!;
    expect([cur.player.x, cur.player.y]).toEqual(mid);
    const b = flightBodies(cur, w, AT).find((x) => x.id === FLIGHT_ID)!;
    expect(b.seat).toBe(true);
    expect(b.aloft).toBe(true);
    expect(b.z - w.cell(...mid).h).toBeGreaterThan(1.5);
    // ein Tier auf den nächsten Feldern hält ihn nicht auf
    const ahead = r.path[Math.floor(cur.ride!.pos) + 2]!;
    cur = { ...cur, animals: [...cur.animals.slice(0, 1).map((a) => ({ ...a, x: ahead[0], y: ahead[1] }))] };
    const next = run(cur, w, [TICK]);
    expect(rides(next.events)).not.toContain('stop');
    // reduzierte Bewegung: in Sprüngen
    const jumpy = flightBodies(cur, w, { ...AT, reduced: true }).find((x) => x.id === FLIGHT_ID)!;
    expect(Number.isInteger(jumpy.x) && Number.isInteger(jumpy.y)).toBe(true);
  });

  it('geht die Figur weg, steht er auf und folgt (ohne Sattel zu zeigen); zurück am Kissen liegt er wieder mit Sattel', () => {
    const w = worldFor(1);
    const s = ready(w, 'lichtung');
    const [bx, by] = w.homes.lichtung.bed;
    const far = [10, 11, 12]
      .flatMap(
        (d) =>
          [
            [bx + d, by],
            [bx - d, by],
            [bx, by + d],
            [bx, by - d],
          ] as Point[],
      )
      .find((p) => standHeight(w, s.openGates, ...p) !== null && w.realm(...p) === 'lichtung')!;
    const away = run({ ...s, player: { ...s.player, x: far[0], y: far[1] } }, w, ticks(3)).s;
    expect(glitzi(away)).toBeDefined();
    expect(drache.route(w, away)).toBeUndefined();
    expect(flightBodies(away, w, AT)).toEqual([]);
    const back = run({ ...away, player: { ...away.player, x: bx, y: by } }, w, ticks(2)).s;
    expect(glitzi(back)).toBeUndefined();
    expect(drache.route(w, back)).toBeDefined();
  });

  it('als Begleiter (#33): am Kissen am Lichtungsbett einsteigen, zur Ankunftswolke fliegen, dort steht er neben der Figur; vom Wolkenbett zum Wolkentor auf der Lichtung', () => {
    const w = worldFor(1);
    const s0 = woken(ready(w, 'lichtung', { fahrt: { wolken: { stage: 'offen' } } }, ['eis', 'hoehle', 'wolken']), w);
    const r = buddyRoute(w, 'lichtung')!;
    const stop = parked(WOLKEN_SPEC, r, s0, w)!;
    expect(stop.seat).toEqual(cushionOf(w, 'lichtung'));
    expect(glitzi(s0)).toBeUndefined();
    expect(flightBodies(s0, w, AT).some((b) => b.id === 'wolken:kissen')).toBe(true);
    const there = fly(s0, w, stop.seat);
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('wolken');
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'wolken')).toBe(true);
    expect(glitzi(there.s)).toBeDefined(); // gelandet: als Begleiter neben ihr
    expect(drache.route(w, there.s)).toBeUndefined();
    const s1 = woken(ready(w, 'wolken', { fahrt: { wolken: { stage: 'offen' } } }, ['eis', 'hoehle', 'wolken']), w);
    const home = parked(WOLKEN_SPEC, buddyRoute(w, 'wolken')!, s1, w)!;
    expect(home.seat).toEqual(cushionOf(w, 'wolken'));
    const back = fly(s1, w, home.seat);
    expect(w.realm(back.s.player.x, back.s.player.y)).toBe('lichtung');
  });

  it('im Flug schlagen die Flügel, dahinter eine Glitzerspur; bei reduzierter Bewegung ruhig und ohne Spur', () => {
    const w = worldFor(1);
    const s = ready(w, 'lichtung');
    const r = drache.route(w, s)!;
    const near = beside(s, w, r.stops.home)!;
    const cur = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, ...ticks(60)]).s;
    expect(cur.ride?.phase).toBe('go');
    const keys = new Set(
      [0, 140, 280, 420].map((now) => flightBodies(cur, w, { ...AT, now }).find((b) => b.id === FLIGHT_ID)!.key),
    );
    expect(keys.size).toBeGreaterThan(1); // verschiedene Bilder des Flügelschlags
    expect(flightBodies(cur, w, AT).filter((b) => b.id.startsWith('wolken:spur')).length).toBeGreaterThan(0);
    const calm = flightBodies(cur, w, { ...AT, now: 140, reduced: true });
    expect(calm.find((b) => b.id === FLIGHT_ID)!.key.endsWith('0')).toBe(true);
    expect(calm.some((b) => b.id.startsWith('wolken:spur'))).toBe(false);
  });

  it('Töne: Fwupp und Triller in der Pentatonik, nur zu seinen Ereignissen', () => {
    const e = (what: string) => ({ type: 'ride', what, id: 'wolken', x: 0, y: 0 }) as never;
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'snore'])
      expect(flightFx(e(what))!.score.length).toBeGreaterThan(0);
    expect(flightFx({ type: 'ride', what: 'board', id: 'schlitten', x: 0, y: 0 })).toBeUndefined();
  });
});

describe('Glitzi fliegt von Bett zu Bett (#47)', () => {
  const OPEN = ['eis', 'hoehle', 'wolken'];
  const OFFEN = { fahrt: { wolken: { stage: 'offen' } } };
  const cheb = (p: { x: number; y: number }, [x, y]: Point) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y));
  const far = (p: { x: number; y: number }, [x, y]: Point) => Math.hypot(p.x - x, p.y - y);
  /** Ein begehbares, freies Feld der Gegend `realm`, `d` bis `d + 8` Felder (Schachbrett) von `c` */
  function farFrom(s: State, w: World, realm: RegionId, c: Point, d: number): Point {
    for (let k = d; k < d + 8; k++)
      for (const [dx, dy] of [
        [k, 0],
        [-k, 0],
        [0, k],
        [0, -k],
      ] as const) {
        const [x, y] = [c[0] + dx, c[1] + dy];
        if (standHeight(w, s.openGates, x, y) === null || w.realm(x, y) !== realm) continue;
        if (!s.animals.some((a) => a.x === x && a.y === y)) return [x, y];
      }
    throw new Error('kein Feld weit weg');
  }
  /** Weiter drücken nach der Landung: frische Pfeile zu Glitzi und Antippen, je 2,5 s; liefert den Stand und die Fahrten */
  function keepPressing(s: State, w: World): Run {
    const events: GameEvent[] = [];
    let cur = s;
    for (let i = 0; i < 6; i++) {
      const d = glitzi(cur);
      const dir = d ? dirOf(d.x - cur.player.x, d.y - cur.player.y) : cur.player.dir;
      const cmd: Cmd = i % 2 ? { type: 'move', dir, tap: true, ride: 'wolken' } : { type: 'move', dir, fresh: true };
      const r = run(cur, w, [cmd, ...ticks(25)]);
      cur = r.s;
      events.push(...r.events);
    }
    return { s: cur, events };
  }
  const dirOf = (dx: number, dy: number): Dir =>
    Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';

  it.each([1, ...FLIGHT_SEEDS])(
    'Seed %i: vom Lichtungsbett bis aufs Kissen am Wolkenbett, absteigen zur Seite des Betts, er übernimmt das Bett; weiter drücken fliegt nicht zurück; erst nach einmal Weggehen wieder mit Sattel, dann zurück bis aufs Kissen am Lichtungsbett',
    (seed) => {
      const w = worldFor(seed);
      const s0 = woken(ready(w, 'lichtung', OFFEN, OPEN), w);
      expect(saddled(s0)).toBe(true);
      const hin = fly(s0, w, cushionOf(w, 'lichtung')!);
      const cloud = cushionOf(w, 'wolken')!;
      const bed = w.homes.wolken.bed;
      expect(rides(hin.events)).toEqual(expect.arrayContaining(['board', 'go', 'arrive', 'alight']));
      expect(hin.events.some((e) => e.type === 'ride' && e.what === 'alight' && e.persist)).toBe(true); // gleich gespeichert
      expect(bettOf(hin.s.packs)).toBe('wolken');
      expect(w.realm(hin.s.player.x, hin.s.player.y)).toBe('wolken');
      const d = glitzi(hin.s)!;
      expect(d).toMatchObject({ x: cloud[0], y: cloud[1], landed: true, buddy: true, solo: true });
      expect(cheb(hin.s.player, cloud)).toBeLessThanOrEqual(2);
      expect(far(hin.s.player, bed)).toBeLessThan(far({ x: cloud[0], y: cloud[1] }, bed)); // zur Seite des Betts
      expect(drache.route(w, hin.s)).toBeUndefined(); // als Wesen: kein Fahrzeug, nie zwei Glitzis
      // weiter drücken (frisch zu ihm, antippen): kein Rückflug, er bleibt als Wesen nah
      const pressed = keepPressing(hin.s, w);
      expect(rides(pressed.events)).not.toContain('board');
      expect(pressed.s.ride).toBeUndefined();
      expect(glitzi(pressed.s)?.landed).toBe(true);
      // einmal weg vom Kissen: Er folgt; zurück am Kissen liegt er mit Sattel darauf, der Flug geht zur Lichtung (ohne
      // Hinführen: Führt er voraus, fliegt er, statt sich hinzulegen)
      const [x, y] = farFrom(pressed.s, w, 'wolken', cloud, STAY + 2);
      const hush = { lure: undefined, wokeAt: pressed.s.tick };
      const away = run({ ...pressed.s, ...hush, player: { ...pressed.s.player, x, y } }, w, ticks(5)).s;
      expect(glitzi(away)?.landed).toBeUndefined();
      const near = beside(away, w, cloud)!;
      expect(cheb(near.player, cloud)).toBeLessThanOrEqual(BACK);
      const back = run(near, w, ticks(2)).s;
      expect(glitzi(back)).toBeUndefined();
      const r = drache.route(w, back)!;
      expect(r.stops.home).toEqual(cloud);
      expect(r.stops.out).toEqual(cushionOf(w, 'lichtung'));
      const heim = fly(back, w, cloud);
      expect(bettOf(heim.s.packs)).toBe('lichtung');
      const home = cushionOf(w, 'lichtung')!;
      expect(glitzi(heim.s)).toMatchObject({ x: home[0], y: home[1], landed: true });
      expect(far(heim.s.player, w.homes.lichtung.bed)).toBeLessThan(
        far({ x: home[0], y: home[1] }, w.homes.lichtung.bed),
      );
      expect(rides(keepPressing(heim.s, w).events)).not.toContain('board');
    },
  );

  it('zu Fuß mit ihm am Kissen angekommen, übernimmt er das Bett (Lichtung und Wolkenwelt); am Schneebett nicht (#52)', () => {
    const w = worldFor(1);
    const s0 = woken(ready(w, 'lichtung', OFFEN, OPEN), w);
    // in der Wolkenwelt, weit weg vom Wolkenbett: Er steht auf und folgt
    const cloud = cushionOf(w, 'wolken')!;
    const [x, y] = farFrom(s0, w, 'wolken', cloud, STAY + 3);
    const walking = run({ ...s0, player: { ...s0.player, x, y } }, w, ticks(30)).s;
    expect(glitzi(walking)).toBeDefined();
    expect(bettOf(walking.packs)).toBe('lichtung');
    // an das Kissen am Wolkenbett: Er übernimmt das Bett und liegt mit Sattel darauf
    const there = run(beside(walking, w, cloud)!, w, ticks(2)).s;
    expect(bettOf(there.packs)).toBe('wolken');
    expect(glitzi(there)).toBeUndefined();
    expect(drache.route(w, there)?.stops.home).toEqual(cloud);
    // am Schneebett: Er folgt weiter, das Bett bleibt (der Flug aus dem Gletschertal kommt mit #52)
    const ice = cushionOf(w, 'eis')!;
    const [ix, iy] = farFrom(there, w, 'eis', ice, STAY + 3);
    const inIce = run({ ...there, player: { ...there.player, x: ix, y: iy } }, w, ticks(30)).s;
    const atIce = run(beside(inIce, w, ice)!, w, ticks(2)).s;
    expect(bettOf(atIce.packs)).toBe('wolken');
    expect(glitzi(atIce)).toBeDefined();
  });

  it('der Tag nach einem Flug: im Wolkenbett geschlafen liegt er morgens dort; neu geladen liegt er am Bett, in dem die Figur aufwacht', () => {
    const w = worldFor(1);
    const hin = fly(woken(ready(w, 'lichtung', OFFEN, OPEN), w), w, cushionOf(w, 'lichtung')!).s;
    expect(bettOf(hin.packs)).toBe('wolken');
    // ins Wolkenbett: zum Bett schauen und schlafen
    const bed = w.homes.wolken.bed;
    const spot = w.homes.wolken.wake.find(([x, y]) => standHeight(w, hin.openGates, x, y) !== null)!;
    const dir = dirOf(bed[0] - spot[0], bed[1] - spot[1]);
    const night = run({ ...hin, player: { x: spot[0], y: spot[1], dir } }, w, [{ type: 'action' }, ...ticks(40)]).s;
    expect(night.sleeping).toBe(true);
    const morning = run(night, w, [{ type: 'move', dir: 's' }, ...ticks(20)]).s;
    const d = glitzi(morning)!;
    expect(d.nap).toBe(true);
    expect(w.realm(d.x, d.y)).toBe('wolken');
    expect(bettOf(morning.packs)).toBe('wolken');
    // neu geladen im Lichtungsbett (nach dem Flug ohne Schlaf): Er liegt dort und merkt sich dieses Bett
    const s0 = initialState(w, {
      openGates: OPEN as State['openGates'],
      met: [...ALL_MET],
      packs: hin.packs,
      position: [...w.homes.lichtung.bed],
    });
    const loaded = run(s0, w, ticks(2)).s;
    expect(w.realm(glitzi(loaded)!.x, glitzi(loaded)!.y)).toBe('lichtung');
    expect(bettOf(loaded.packs)).toBe('lichtung');
  });

  it('Hinführen nach der Landung: der erste Schalter (`first`) der Wolkenwelt ist eine Sehenswürdigkeit dort', () => {
    const w = worldFor(1);
    const first = BRIDGE_SIGHTS.find((x) => x.first)!;
    const hin = fly(woken(ready(w, 'lichtung', OFFEN, OPEN), w), w, cushionOf(w, 'lichtung')!).s;
    const cells = first.cells(w, hin);
    expect(cells.length).toBeGreaterThan(0);
    expect(cells.every(([x, y]) => w.realm(x, y) === 'wolken')).toBe(true);
  });
});

describe('Klangstein des Tors und Portal der Wolkenwelt (Lieferung 4)', () => {
  const SEEDS = seedsFor(seedRange(1, 20));
  it.each(SEEDS)(
    'Seed %i: Klangstein `wolken-offen` auf der Ankunftswolke; Portal `wolkenhimmel` auf der Ankunftswolke und 9 Felder vom Wolkenbett, alle Felder begehbar und vom Bett zu Fuß erreichbar',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      const stone = w.stones.get('wolken-offen');
      if (!stone || w.cell(...stone).story !== 'wolken-offen' || w.realm(...stone) !== 'wolken') bad.push('Klangstein');
      const p = w.portals.get('wolkenhimmel');
      const bed = w.homes.wolken.bed;
      if (!p) bad.push('kein Portal');
      else {
        if (Math.round(Math.hypot(p.home[0] - bed[0], p.home[1] - bed[1])) !== 9)
          bad.push('nicht im Kreis um das Bett');
        const open = ['eis', 'hoehle', 'wolken'] as const;
        const seen = new Set([key(w.homes.wolken.wake[0]!)]);
        const queue: Point[] = [w.homes.wolken.wake[0]!];
        for (let i = 0; i < queue.length; i++)
          for (const [dx, dy] of Object.values(DIRS)) {
            const [x, y] = [queue[i]![0] + dx, queue[i]![1] + dy];
            if (seen.has(key([x, y])) || w.realm(x, y) !== 'wolken' || !canStep(w, [...open], ...queue[i]!, x, y))
              continue;
            seen.add(key([x, y]));
            queue.push([x, y]);
          }
        const cells = (['gate', 'home'] as const).flatMap((side) =>
          [-1, 0, 1].flatMap((dy) =>
            [-1, 0, 1].map((dx): [string, Point] => [side, [p[side][0] + dx, p[side][1] + dy]]),
          ),
        );
        for (const [side, c] of cells) {
          if (w.cell(...c).portal?.id !== 'wolkenhimmel' || !seen.has(key(c))) bad.push(`${side} ${key(c)}`);
          if (w.cell(...c).garden) bad.push(`${side} ${key(c)} in der Wiese`);
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});
