// Glitzi fährt im Zug mit (#74): Sitzt der Begleiter mit im Zug (`aboard`, Regeln in worlds/wolken/mitwachsen-drache.ts),
// gibt der mittlere Wagen ihm Platz hinter der Figur (`RideBody.spare`, Dach hinten offen) und der Kern setzt sein Modell
// hinein (`withPillion`). Im Kern, weil ein Welt-Paket kein anderes importiert (world-packs-stay-apart)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DIRS, type Dir, type Part } from '../../lib/games/front';
import { LOOK, figureParts, type Point } from '../../data/games/mitwachsen';
import { FIGURE_LEGS } from '../../data/games/mitwachsen-fine';
import { PILLION, PUFF, carParts } from '../../data/games/worlds/bahn/mitwachsen-train-model';
import { dracheFly } from '../../data/games/worlds/wolken/mitwachsen-drache-model';
import { BALLON_PERCH } from '../../data/games/worlds/lava/mitwachsen-ballon-model';
import { tryLive } from '../../data/games/mitwachsen-live';
import { withTok } from './mitwachsen-ride-save';
import { ownSeat, withPillion, type RideAt, type RideBody } from './mitwachsen-ride-view';
import { initialState, step, type Cmd, type State } from './mitwachsen-state';
import { BAHN_PACK, FAHRT_PACK, HOEHLE_PACK, LAVA_PACK, forgetWorlds, worldOf } from './test-worlds';
import { ballonRoute } from './worlds/lava/mitwachsen-ballon';
import { BALLON_ID, ballonBodies } from './worlds/lava/mitwachsen-ballon-look';
import { withBuilt } from './worlds/bahn/mitwachsen-built';
import { stationBodies, stationOf } from './worlds/bahn/mitwachsen-station-look';
import { SEAT } from './worlds/bahn/mitwachsen-train';
import { DRACHE, dracheAt } from './worlds/wolken/mitwachsen-drache';
import { flightBodies } from './worlds/wolken/mitwachsen-flight-look';

const W = worldOf(1, [HOEHLE_PACK, BAHN_PACK], { bahn: { built: 1 } });
const PACKS = withBuilt(withTok({}, { stage: 'bereit' }), 1);
const AT: RideAt = { now: 0, frac: 0.5, reduced: false, lit: false };
const TICK: Cmd = { type: 'tick' };

/** Auf dem Bahnsteig neben dem mittleren Wagen, samt Richtung zum Zug */
function onPlatform(): { at: Point; dir: Dir } {
  const st = stationOf(W)!;
  const row = st.rows[SEAT]!;
  const lane = st.line[SEAT]!;
  const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => row.edge[0] + dx === lane[0] && row.edge[1] + dy === lane[1],
  )![0];
  return { at: row.edge, dir };
}
function play(s: State, cmds: readonly Cmd[]): State {
  for (const c of cmds) s = step(s, W, c, undefined, undefined, [BAHN_PACK, FAHRT_PACK]).state;
  return s;
}
/** Glitzi sitzt mit im Zug, auf dem Feld der Figur (wie die Regeln ihn setzen) */
const aboard = (s: State): State => {
  const d = dracheAt([s.player.x, s.player.y], [s.player.x, s.player.y + 1]);
  return { ...s, animals: [...s.animals, { ...d, buddy: true, solo: true, aloft: true, aboard: true }] };
};
/** Wie die Spielseite: Körper der Pakete, die Figur nur im Fahrzeug ihrer Fahrt, der Mitfahrer im Wagen mit Platz */
const bodiesOf = (s: State): readonly RideBody[] =>
  withPillion(ownSeat([...stationBodies(s, W, AT), ...flightBodies(s, W, AT)], s.ride?.id));

describe('Glitzi fährt im Zug mit (#74)', () => {
  const { at, dir } = onPlatform();
  const start = initialState(W, { packs: PACKS });
  const awake: State = {
    ...start,
    sleeping: false,
    wokeAt: -100,
    player: { x: at[0], y: at[1], dir: 's' },
    animals: [],
  };
  const seated = play(awake, [{ type: 'move', dir, fresh: true }]);
  const going = play(
    seated,
    Array.from({ length: 30 }, () => TICK),
  );
  const glitzi = dracheFly(0).length;

  it('beim Einsteigen und unterwegs sitzt er im mittleren Wagen hinter der Figur, das Dach ist dort offen', () => {
    for (const s of [seated, going]) {
      expect(s.ride?.id).toBe('hoehle');
      const all = bodiesOf(aboard(s));
      expect(all.some((b) => b.pillion || b.id.startsWith('glitzi:'))).toBe(false); // kein eigener Körper, kein Flieger
      const mid = all.find((b) => b.id === 'ride:hoehle:mid')!;
      expect(mid.seat).toBe(true);
      expect(mid.spare).toEqual(PILLION);
      expect(mid.key.endsWith('+glitzi:zug')).toBe(true);
      const car = carParts({ kind: 'mid', tok: false, door: 0, rider: true, pillion: true });
      const roofed = carParts({ kind: 'mid', tok: false, door: 0, rider: true });
      expect(roofed.length - car.length).toBe(1); // das hintere Dachstück fehlt
      expect(mid.parts.length - glitzi).toBeGreaterThanOrEqual(car.length);
    }
  });

  it('er passt in den Wagen: hinter der Figur, nicht breiter als der Wagen, in der Dampfkugel beim Umdrehen', () => {
    const mid = bodiesOf(aboard(seated)).find((b) => b.id === 'ride:hoehle:mid')!;
    const him = mid.parts.slice(-glitzi);
    const rest = mid.parts.slice(0, -glitzi);
    // die Figur sitzt im Wagen ohne Beine, 0,05 nach hinten gerückt (mitwachsen-train-model.ts)
    const figure = figureParts(LOOK).slice(FIGURE_LEGS);
    const front = (ps: readonly Part[]) => Math.max(...ps.map((p) => p[0] + p[3]));
    const back = (ps: readonly Part[]) => Math.min(...ps.map((p) => p[0]));
    expect(front(him)).toBeLessThanOrEqual(back(figure) - 0.05 + 0.01); // Schnauze hinter dem Rücken der Figur
    expect(back(him)).toBeGreaterThanOrEqual(-PUFF / 2 - 0.02); // der Schwanz bleibt in der Kugel
    expect(Math.max(...him.map((p) => Math.max(Math.abs(p[1]), Math.abs(p[1] + p[4]))))).toBeLessThan(0.46); // halbe Breite
    expect(Math.max(...him.map((p) => p[2] + p[5]))).toBeGreaterThan(0.86 + 0.1); // der Kopf schaut über die Wand
    expect(him.some((p) => p[6].toLowerCase() === '#ffd45a')).toBe(false); // ohne Sattel, ohne Gold
    expect(rest.length).toBe(carParts({ kind: 'mid', tok: false, door: 0, rider: true, pillion: true }).length);
  });

  it('ohne Mitfahrer bleibt der Wagen, wie er war; ohne Fahrt sitzt niemand drin', () => {
    const mid = bodiesOf(going).find((b) => b.id === 'ride:hoehle:mid')!;
    expect(mid.spare).toBeUndefined();
    expect(mid.key).not.toContain('+');
    const parked = bodiesOf(aboard({ ...going, ride: undefined })).find((b) => b.id === 'ride:hoehle:mid');
    expect(parked?.key ?? '').not.toContain('+');
    expect(aboard(going).animals.find((a) => a.id === DRACHE)?.aboard).toBe(true);
  });
});

describe('Glitzi im Glutballon (#96, Aufgabe 6): auf dem Korbrand neben der Figur', () => {
  beforeAll(() => tryLive('lava'));
  afterAll(() => {
    tryLive('lava', false);
    forgetWorlds();
  });

  it('der Korb gibt ihm den Platz (`BALLON_PERCH`), er sitzt klein auf dem Rand rechts neben der Figur, ohne Sattel', () => {
    const w = worldOf(1, [HOEHLE_PACK, LAVA_PACK]);
    const r = ballonRoute(w)!;
    const s0 = initialState(w);
    const s: State = {
      ...s0,
      sleeping: false,
      openGates: ['lava'],
      player: { x: r.stops.home[0], y: r.stops.home[1], dir: 's' },
      animals: [],
      ride: { id: 'ballon', phase: 'go', at: 0, pos: 5, speed: 0.5, to: 'out', feast: false, jingleAt: 0, greeted: [] },
    };
    const all = withPillion(ownSeat([...ballonBodies(aboard(s), w, AT), ...flightBodies(aboard(s), w, AT)], 'ballon'));
    const body = all.find((b) => b.id === BALLON_ID)!;
    expect(body.seat).toBe(true);
    expect(body.spare).toEqual(BALLON_PERCH);
    expect(body.key.endsWith('+glitzi:zug')).toBe(true);
    expect(all.some((b) => b.pillion || b.id.startsWith('glitzi:'))).toBe(false);
    const him = body.parts.slice(-dracheFly(0).length);
    const lo = Math.min(...him.map((p) => p[1]));
    const bottom = Math.min(...him.map((p) => p[2]));
    expect(lo).toBeGreaterThan(0); // rechts neben der Figur (sie steht in der Mitte des Korbs, leicht links)
    expect(bottom).toBeGreaterThanOrEqual(BALLON_PERCH.z - 0.1); // auf dem Rand, nicht im Korb
    expect(Math.max(...him.map((p) => p[2] + p[5]))).toBeLessThan(1.2); // unter der Hülle
    expect(him.some((p) => p[6].toLowerCase() === '#ffd45a')).toBe(false); // ohne Sattel, ohne Gold
  });
});
