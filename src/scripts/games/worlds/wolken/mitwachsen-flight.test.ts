// Glitzi fliegt (Lieferung 4, Plan docs/games/wolkenwelt.md, Tests „Strecken“, „Drache“): die drei Strecken des ersten
// Flugs (Lichtung, Gletschertal, Grotte) enden neben der Torplatte des Wolkentors, nie über einer Torplatte, je Fahrt
// 15–20 s; das Pendel nach dem Glitzerfeuer; einsteigen am Kissen, fliegen, landen, als Bote weiter bis zum
// Glitzerfeuer, danach mit dem Pendel auf die Ankunftswolke; nie zwei Glitzis (Bote und Fahrzeug). Reine Regeln über
// `step` mit den Paketen wie im Spiel (Eis-Welt, Grotte, Wolkenwelt, Fahr-Engine), mit eingeschaltetem Schalter.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, animalId, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { BESIDE, inBay, plateRow } from '../../mitwachsen-bay';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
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
import { DRACHE, cushionOf, saddled } from './mitwachsen-drache';
import { FLIGHT_ID, flightBodies, flightFx } from './mitwachsen-flight-look';
import {
  CUSHION,
  HOVER,
  WOLKEN_SPEC,
  drache,
  flightRoute,
  lichtungStop,
  pendelRoute,
  wolkenAt,
} from './mitwachsen-flight';
import { withBett } from './mitwachsen-wolken-save';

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
  const SEEDS = seedsFor(seedRange(1, 20));
  it.each(SEEDS)(
    'Seed %i: erster Flug von jedem Bett: vom Kissen bis neben die Torplatte des Wolkentors, nie über eine Torplatte, 15–30 s, höchstens 11 Felder je s; Pendel vom Kissen der Ankunftswolke zum Wolken-Portalstein',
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
        const pace = WOLKEN_SPEC.pace!; // wie `rideTicks` (Paket der Fahrzeuge): nie mehr als 10 % über dem Tempo
        const t = Math.min(Math.max(200, Math.ceil(len / (pace * 1.1))), Math.max(150, Math.round(len / pace)));
        if (len / t > pace * 1.1 || t > 300) bad.push(`${name}: ${len} Felder in ${t / 10} s`);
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
      const p = pendelRoute(w);
      check('Pendel', p);
      if (p) {
        if (key(p.stops.home) !== key(wolkenAt(w, g)(...CUSHION)) || w.realm(...p.stops.home) !== 'wolken')
          bad.push('Pendel: nicht von der Ankunftswolke');
        if (key(p.stops.out) !== key(lichtungStop(w)!) || w.realm(...p.stops.out) !== 'lichtung')
          bad.push('Pendel: nicht zur Lichtung');
        if (p.oneway) bad.push('Pendel: nur hin');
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
      expect(body.key.endsWith(':10')).toBe(true); // Goldsaum, die Figur sitzt noch nicht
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
      expect(glitzi(fire.s)).toBeUndefined();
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

  it('nach dem Glitzerfeuer das Pendel: am Kissen am Portalstein der Lichtung einsteigen, auf die Ankunftswolke fliegen und zurück', () => {
    const w = worldFor(1);
    const s0 = ready(w, 'lichtung', { fahrt: { wolken: { stage: 'offen' } } }, ['eis', 'hoehle', 'wolken']);
    const r = pendelRoute(w)!;
    const stop = parked(WOLKEN_SPEC, r, s0, w)!;
    expect(stop.seat).toEqual(lichtungStop(w));
    expect(glitzi(s0)).toBeUndefined();
    const there = fly(s0, w, stop.seat);
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('wolken');
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'wolken')).toBe(true);
    const back = fly(there.s, w, r.stops.home);
    expect(w.realm(back.s.player.x, back.s.player.y)).toBe('lichtung');
    expect(flightBodies(back.s, w, AT).filter((b) => b.id.startsWith('wolken:kissen')).length).toBe(2);
  });

  it('Töne: Fwupp und Triller in der Pentatonik, nur zu seinen Ereignissen', () => {
    const e = (what: string) => ({ type: 'ride', what, id: 'wolken', x: 0, y: 0 }) as never;
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'snore'])
      expect(flightFx(e(what))!.score.length).toBeGreaterThan(0);
    expect(flightFx({ type: 'ride', what: 'board', id: 'schlitten', x: 0, y: 0 })).toBeUndefined();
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
