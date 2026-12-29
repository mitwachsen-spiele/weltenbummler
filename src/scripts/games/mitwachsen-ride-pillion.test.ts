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
import { SCHALE_SPARE, schaleParts } from '../../data/games/worlds/sand/mitwachsen-sand-rutsche-model';
import {
  SCHALE_SPARE as MUSCHEL_SPARE,
  schaleParts as muschelParts,
} from '../../data/games/worlds/wasser/mitwachsen-muschelrutsche-model';
import { BLATT_SPARE, blattParts } from '../../data/games/worlds/pilze/mitwachsen-hutrutsche-model';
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

describe('Glitzi in der Palmblatt-Schale der Dünenrutsche (#217 Aufgabe 6)', () => {
  it('in der Schale sieht man ihn von vorn, von hinten und von beiden Seiten: Er ragt aus dem Umriss des Kinds und über den Rand der Schale', () => {
    const rider = schaleParts({ rider: true });
    const bowl = schaleParts({});
    const kid = rider.slice(bowl.length);
    const him = dracheFly(0).map(([f, r, z, l, wd, h]) => [
      SCHALE_SPARE.f + f * SCHALE_SPARE.scale,
      SCHALE_SPARE.r + r * SCHALE_SPARE.scale,
      SCHALE_SPARE.z + z * SCHALE_SPARE.scale,
      l * SCHALE_SPARE.scale,
      wd * SCHALE_SPARE.scale,
      h * SCHALE_SPARE.scale,
    ]);
    type Box6 = readonly number[];
    const hi = (ps: readonly Box6[], i: number) => Math.max(...ps.map((p) => p[i]! + p[i + 3]!));
    const k = kid as readonly Box6[];
    // so weit (Felder) ragt er mindestens hervor: vorn vor dem Kind, seitlich und oben aus seinem Umriss
    const OUT = 0.05;
    // von vorn sitzt er vor dem Kind (näher an der Kamera); von der Seite ragt er vorn aus seinem Umriss
    expect(hi(him, 0) - hi(k, 0), 'von vorn und von der Seite: vor dem Kind').toBeGreaterThan(OUT);
    // von hinten ragt er rechts aus seinem Umriss
    expect(hi(him, 1) - hi(k, 1), 'von hinten: rechts neben dem Kind').toBeGreaterThan(OUT);
    // über den Rand der Schale (dort, wo er sitzt)
    const rim = (bowl as readonly Box6[]).filter((p) => p[2]! > 0);
    expect(hi(him, 2) - hi(rim, 2), 'über dem Rand').toBeGreaterThan(0.2);
    // und doch in der Schale: nicht breiter als ihr Rand; vorn auf dem Rand (Review der Wüste, #217) schaut nur sein
    // Kopf über die Spitze hinaus wie eine Galionsfigur (bis zum Review höchstens 0,1, da saß er neben dem Kind)
    expect(hi(him, 1)).toBeLessThanOrEqual(hi(bowl as readonly Box6[], 1) + 0.01);
    expect(hi(him, 0)).toBeLessThanOrEqual(hi(bowl as readonly Box6[], 0) + 0.2);
    // vorn auf dem Rand: seine Mitte über dem vorderen Rand, nicht neben dem Kind
    // (der vordere Rand reicht von 0,3 bis 0,38 nach vorn, `schaleParts`)
    expect(SCHALE_SPARE.f).toBeGreaterThanOrEqual(0.3);
    expect(SCHALE_SPARE.f).toBeLessThanOrEqual(0.38);
  });
});

describe('Glitzi auf dem Schoß in der Muschelschale der Muschelrutsche (#235 W7)', () => {
  it('größer als in der Dünenrutsche; man sieht ihn von vorn, von hinten und von beiden Seiten: Er ragt aus dem Umriss des Kinds und über den Rand der Schale', () => {
    const rider = muschelParts({ rider: true });
    const bowl = muschelParts({});
    const kid = rider.slice(bowl.length);
    const S = MUSCHEL_SPARE;
    const him = dracheFly(0).map(([f, r, z, l, wd, h]) => [
      S.f + f * S.scale,
      S.r + r * S.scale,
      S.z + z * S.scale,
      l * S.scale,
      wd * S.scale,
      h * S.scale,
    ]);
    type Box6 = readonly number[];
    const hi = (ps: readonly Box6[], i: number) => Math.max(...ps.map((p) => p[i]! + p[i + 3]!));
    const k = kid as readonly Box6[];
    const OUT = 0.05;
    expect(S.scale).toBeGreaterThan(SCHALE_SPARE.scale); // Konzept: „größer als in der Dünenrutsche“
    expect(hi(him, 0) - hi(k, 0), 'von vorn und von der Seite: vor dem Kind').toBeGreaterThan(OUT);
    expect(hi(him, 1) - hi(k, 1), 'von hinten: rechts neben dem Kind').toBeGreaterThan(OUT);
    const rim = (bowl as readonly Box6[]).filter((p) => p[2]! > 0 && p[5]! < 0.2); // der niedrige Rand, nicht der Fächer hinten
    expect(hi(him, 2) - hi(rim, 2), 'über dem Rand').toBeGreaterThan(0.2);
    // auf dem Schoß, in der Schale: nicht breiter als ihr Rand, vorn höchstens mit dem Kopf über den Rand hinaus
    expect(hi(him, 1)).toBeLessThanOrEqual(hi(bowl as readonly Box6[], 1) + 0.05);
    expect(hi(him, 0)).toBeLessThanOrEqual(hi(bowl as readonly Box6[], 0) + 0.25);
  });
});

describe('Glitzi vorn im Blatt der Hutrutsche des Pilzwalds (#298 PZ8)', () => {
  it('größer als in der Dünenrutsche; man sieht ihn von vorn, von hinten und von beiden Seiten: Er ragt aus dem Umriss des Kinds und über den Rand des Blatts', () => {
    const rider = blattParts({ rider: true });
    const leaf = blattParts({});
    const kid = rider.slice(leaf.length);
    const S = BLATT_SPARE;
    const him = dracheFly(0).map(([f, r, z, l, wd, h]) => [
      S.f + f * S.scale,
      S.r + r * S.scale,
      S.z + z * S.scale,
      l * S.scale,
      wd * S.scale,
      h * S.scale,
    ]);
    type Box6 = readonly number[];
    const hi = (ps: readonly Box6[], i: number) => Math.max(...ps.map((p) => p[i]! + p[i + 3]!));
    const k = kid as readonly Box6[];
    const OUT = 0.05;
    expect(S.scale).toBeGreaterThan(SCHALE_SPARE.scale); // Konzept: „groß genug, dass man sie sieht“
    expect(hi(him, 0) - hi(k, 0), 'von vorn und von der Seite: vor dem Kind').toBeGreaterThan(OUT);
    expect(hi(him, 1) - hi(k, 1), 'von hinten: rechts neben dem Kind').toBeGreaterThan(OUT);
    const rim = (leaf as readonly Box6[]).filter((p) => p[2]! > 0 && p[5]! > 0.05); // der Rand des Blatts
    expect(hi(him, 2) - hi(rim, 2), 'über dem Rand').toBeGreaterThan(0.2);
    // im Blatt: nicht breiter als sein Rand, vorn höchstens mit dem Kopf über die Spitze hinaus
    expect(hi(him, 1)).toBeLessThanOrEqual(hi(leaf as readonly Box6[], 1) + 0.05);
    expect(hi(him, 0)).toBeLessThanOrEqual(hi(leaf as readonly Box6[], 0) + 0.25);
  });
});
