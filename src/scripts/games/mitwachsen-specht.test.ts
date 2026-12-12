// Die Öffnung der Wald-Welt (#147 Aufgabe 9, Plan docs/games/waldwelt.md, Entwurf B und C): Schlüssel und Auslöser
// (alle Arten samt Wolken- und Lava-Welt getroffen, dann in irgendeinem Bett schlafen; offene Tore fragen nie nach
// Wald-Arten), Spielstand des alten Spechts, das goldene Blatt in der Nacht, morgens der Traktor mit dem Specht neben
// genau diesem Bett, von jedem Bett (Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Wolkenbett mit Glitzis kurzem
// Flug zum Fuß der Treppe) die Fahrt über die Baumscheibe, das Ritual (drei Klopfer, das Tor geht auf, ein Vogellied)
// und hinein bis ans Waldbett, ohne Umsteigen; Glitzi fährt mit; „ins Bett“-Zeit (der Specht schläft, der Traktor
// schnarcht, am nächsten Spieltag wach); „Noch nicht“ an der Baumscheibe; die Fahrt Bild für Bild geschmeidig wie Zug und
// Schlitten (abgetastet je Bild, auch das sanfte Halten auf der Baumscheibe und das Wiederanfahren). Reine Regeln über
// `step` mit den Paketen wie im Spiel, Welten je Seed einmal. Hier im Kern, weil es zwei Pakete zusammen prüft
// (Wald-Welt und Glitzi aus der Wolkenwelt; Pakete importieren einander nicht, auch in Tests nicht).
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, keyInPlay, keyOf, type RegionId } from '../../data/games/mitwachsen';
import { WALD_LIVE, liveOn, tryLive } from '../../data/games/mitwachsen-live';
import { WALD_SPECIES } from '../../data/games/mitwachsen-wald';
import { DIRS, type Dir } from '../../lib/games/front';
import { OPENING, unmet } from './mitwachsen-guide';
import { waldWanted } from './mitwachsen-pack';
import { parked } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { RideAt } from './mitwachsen-ride-view';
import { dawnWald, spechtBett, spechtOf, spechtWaits, withSpecht, withSpechtBett } from './mitwachsen-specht-save';
import { migrate, newWorld, progressFrom, withProgress, type SavedWorld } from './mitwachsen-save';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { plateTones } from './sfx';
import { canStep, standHeight, type World } from './mitwachsen-world';
import { cushionAt } from './mitwachsen-bedside';
import {
  BAHN_PACK,
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  PACKS,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { DRACHE, cushionOf, saddled } from './worlds/wolken/mitwachsen-drache';
import { drache, footRoute } from './worlds/wolken/mitwachsen-flight';
import { KNOCK, KNOCK_TICKS, OPEN, waldAjar } from './worlds/wald/mitwachsen-ritual';
import { SPECHT, spechtWanted } from './worlds/wald/mitwachsen-specht';
import { MORNING, SONG, lacks, spechtBodies, spechtFx } from './worlds/wald/mitwachsen-specht-look';
import { TRAKTOR_SPEC, traktor, traktorRoute } from './worlds/wald/mitwachsen-traktor';
import { TRACTOR_ID, TRAKTOR_ID, traktorBodies, traktorFx } from './worlds/wald/mitwachsen-traktor-look';
import {
  BEDS,
  footOf,
  holdOf,
  seatAt,
  torAsleep,
  torOn,
  torRoute,
  torSight,
} from './worlds/wald/mitwachsen-traktor-tor';
import { HITCH } from '../../data/games/worlds/wald/mitwachsen-traktor-model';

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK, LAVA_PACK, WALD_PACK];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);

beforeEach(() => {
  tryLive('lava');
  tryLive('wald');
});
afterEach(() => {
  tryLive('wald', false);
  tryLive('lava', false);
});
afterAll(() => forgetWorlds());

/** Welt eines Seeds mit allen Paketen, ganz gebautem Gleis, Wolken-, Lava- und Wald-Welt bei eingeschalteten Schaltern */
function worldFor(seed: number): World {
  tryLive('lava');
  tryLive('wald');
  return worldOf(seed, [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK], BUILT);
}

/** Alle Arten der Gegenden vor dem Wald getroffen (Lichtung, Eis-, Wolken-, Lava- und Höhlenwelt) */
const ALL_MET = REGIONS.filter((r) => r.id !== 'wald').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
const OPEN_GATES = ['eis', 'hoehle', 'wolken', 'lava'] as const;
/** Glitzi ist Begleiter (nach dem Glitzerfeuer) und liegt am Bett `realm`; Pünktchen hat das Lavator geöffnet */
const glitziAt = (realm: RegionId): Record<string, unknown> => ({
  fahrt: { wolken: { stage: 'offen' } },
  wolken: { bett: realm },
  lava: { punkt: { stage: 'offen' } },
});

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
const spechts = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'herald' && e.id === SPECHT ? [e.what] : []));

/** Wach neben dem Bett der Gegend `realm`, alle Arten getroffen, Glitzi Begleiter dort, Pakete `packs` */
function awake(w: World, realm: RegionId, packs: Record<string, unknown> = {}, met = ALL_MET): State {
  const s0 = initialState(w, { openGates: [...OPEN_GATES], met: [...met], packs: { ...glitziAt(realm), ...packs } });
  const [bx, by] = w.homes[realm].bed;
  return run({ ...s0, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
}

/** Einschlafen: zum Bett schauen und schlafen gehen (`late`: zur „ins Bett“-Zeit), dann warten */
function sleepThere(s: State, w: World, late = false, wait = 40): Run {
  const bed = w.homes[w.realm(s.player.x, s.player.y)].bed;
  const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => s.player.x + dx === bed[0] && s.player.y + dy === bed[1],
  )?.[0];
  return run({ ...s, late, player: { ...s.player, dir: dir ?? s.player.dir } }, w, [
    { type: 'action' },
    ...ticks(wait),
  ]);
}
/** Aufwachen (eine Taste) und zwei Takte */
const wake = (s: State, w: World) => run({ ...s, late: false }, w, [{ type: 'move', dir: 's' }, ...ticks(2)]);

/** Die Figur steht auf einem freien Nachbarfeld von `p` (nicht auf `avoid`) und schaut dorthin; null ohne Platz */
function beside(s: State, w: World, p: readonly [number, number], avoid: ReadonlySet<string> = new Set()) {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (avoid.has(key([x, y])) || standHeight(w, s.openGates, x, y) === null) continue;
    if (s.animals.some((a) => a.x === x && a.y === y) || w.cell(x, y).deco === 'bed') continue;
    if (!canStep(w, s.openGates, x, y, ...p)) continue;
    return { ...s, player: { x, y, dir } };
  }
  return null;
}

/** Wo der Traktor gerade steht (Sitz des Anhängers), wenn er nicht fährt */
const traktorAt = (s: State, w: World) => {
  const r = traktor.route(w, s);
  return r && parked(TRAKTOR_SPEC, r, s, w)?.seat;
};

/** Fällig gemacht am Bett `realm`, aufgewacht */
const due = (w: World, realm: RegionId): Run => {
  const night = sleepThere(awake(w, realm), w);
  const morning = wake(night.s, w);
  return { s: morning.s, events: [...night.events, ...morning.events] };
};

/** In das Fahrzeug am Sitz `seat` steigen (neuer Druck dorthin) und fahren, bis die Figur ausgestiegen ist */
function ride(
  s: State,
  w: World,
  seat: readonly [number, number],
  each?: (s: State, events: GameEvent[]) => void,
): Run {
  const r = traktor.route(w, s);
  const near = beside(s, w, seat, r?.on)!;
  expect(near, 'Platz neben dem Sitz').not.toBeNull();
  const first = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
  const all = [...first.events];
  let cur = first.s;
  for (let i = 0; i < 3000 && (cur.ride || i === 0); i++) {
    const t = run(cur, w, [TICK]);
    cur = t.s;
    each?.(cur, t.events);
    all.push(...t.events);
  }
  return { s: cur, events: all };
}

describe('Der alte Specht: Schlüssel und Auslöser', () => {
  it('er ist der Schlüssel des Tors im Spechtbaum nach der Lava-Welt, freigeschaltet seit Aufgabe 12 (ohne Blick hinein)', () => {
    tryLive('wald', false); // der Blick hinein ändert nichts: `WALD_LIVE` ist an
    expect(keyOf('wald')).toBe('specht');
    expect(GATES.find((g) => g.id === 'wald')?.opens).toEqual({ key: 'specht', after: 'lava' });
    expect(keyInPlay('wald', ['eis', 'hoehle', 'wolken'])).toBe(false);
    expect(keyInPlay('wald', [...OPEN_GATES])).toBe(true);
    expect(waldWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
  });

  it('getroffen genügt, samt Wolken- und Lava-Welt; Wald-Arten braucht es nicht; das Tor muss zu sein', () => {
    const s = { openGates: [...OPEN_GATES], met: ALL_MET };
    expect(waldWanted(s)).toBe(true);
    expect(spechtWanted(s)).toBe(true);
    const lavaMissing = ALL_MET.filter((id) => !id.startsWith('lava:'));
    expect(waldWanted({ ...s, met: lavaMissing })).toBe(false);
    expect(spechtWanted({ ...s, met: ALL_MET.filter((id) => !id.startsWith('wolken:')) })).toBe(false);
    // die Lavaschwimmer zählen wie in der Leiste: getroffen genügt (auch vom Topfboot aus)
    expect(waldWanted({ ...s, openGates: [...OPEN_GATES, 'wald'] })).toBe(false);
    expect(spechtWanted({ ...s, openGates: ['eis', 'hoehle', 'wolken'] })).toBe(false);
  });

  it('offene Tore fragen nie nach Wald-Arten: Glitzi, Pünktchen und der Specht selbst, auch mit offenem Wald', () => {
    const wald = new Set(Object.keys(WALD_SPECIES));
    const open = [...OPEN_GATES, 'wald'] as const;
    for (const opening of [OPENING.wolken, OPENING.lava, OPENING.wald]) {
      expect(unmet({ openGates: [...open], met: ALL_MET }, opening)).toBeUndefined();
      // fehlt jede Art: was gefragt wird, ist nie eine Art des Waldes
      for (let n = 0; n < ALL_MET.length; n++) {
        const missing = unmet({ openGates: [...open], met: ALL_MET.slice(n + 1) }, opening);
        if (missing) expect(wald.has(missing), `${missing}`).toBe(false);
      }
    }
    // der alte Specht ist keine Art der Leiste
    expect(REGIONS.find((r) => r.id === 'wald')!.animals.map((a) => a.species)).not.toContain('specht');
  });
});

describe('Der alte Specht: Spielstand', () => {
  it('liest und schreibt `packs.wald` ohne neues Format; kaputte Einträge fallen weg, andere Felder bleiben', () => {
    expect(spechtOf({})).toBeUndefined();
    expect(spechtOf({ wald: { specht: { stage: 'kaputt' } } })).toBeUndefined();
    expect(spechtOf({ wald: { specht: 'faellig' } })).toBeUndefined();
    const p = withSpechtBett(withSpecht({ wald: { anderes: 1 }, lava: { x: 2 } }, { stage: 'faellig' }), 'eis');
    expect(p).toEqual({ wald: { anderes: 1, specht: { stage: 'faellig' }, bett: 'eis' }, lava: { x: 2 } });
    expect(spechtBett({ wald: { bett: 'mond' } })).toBeUndefined();
    expect(spechtOf(withSpecht({}, { stage: 'faellig', schlaeft: true }))).toEqual({
      stage: 'faellig',
      schlaeft: true,
    });
    // am nächsten echten Spieltag wacht er auf; sonst dasselbe Objekt
    const nap = withSpecht({}, { stage: 'faellig', schlaeft: true });
    expect(spechtOf(dawnWald(nap))).toEqual({ stage: 'faellig' });
    const same = withSpecht({}, { stage: 'faellig' });
    expect(dawnWald(same)).toBe(same);
    // er wartet nur, solange das Tor zu ist und der Schlüssel im Spiel
    expect(spechtWaits(same, [...OPEN_GATES])).toBe(true);
    expect(spechtWaits(same, [...OPEN_GATES, 'wald'])).toBe(false);
    expect(spechtWaits(withSpecht({}, { stage: 'offen' }), [...OPEN_GATES])).toBe(false);
    expect(spechtWaits(nap, [...OPEN_GATES])).toBe(false); // seit dem Abend schlafend: erst am nächsten Spieltag
  });
});

describe('Der alte Specht: Nacht und Morgen', () => {
  it.each(BEDS)(
    'Bett %s: fällig beim Einschlafen, das goldene Blatt still auf der Decke, morgens der Traktor',
    (realm) => {
      const w = worldFor(7);
      const night = sleepThere(awake(w, realm), w);
      expect(spechtOf(night.s.packs)).toEqual({ stage: 'faellig' });
      expect(spechtBett(night.s.packs)).toBe(realm);
      expect(spechts(night.events)).toContain('appear');
      expect(spechtFx({ type: 'herald', what: 'appear', id: SPECHT, x: 0, y: 0 })?.score).toEqual([]); // stumm
      expect(traktor.route(w, night.s)).toBeUndefined(); // nachts steht er noch nicht da
      const leaf = spechtBodies(night.s, w, AT).filter((b) => b.id === 'wald:specht:blatt');
      expect(leaf).toHaveLength(1);
      const [bx, by] = w.homes[realm].bed;
      expect(Math.abs(leaf[0]!.x - bx)).toBeLessThan(0.5);
      expect(Math.abs(leaf[0]!.y - by)).toBeLessThan(0.5);
      // es löst sich oben und liegt am Ende auf der Decke
      const early = spechtBodies({ ...night.s, tick: night.s.sleptAt + 11 }, w, { ...AT, frac: 0 })[0]!;
      const late = spechtBodies({ ...night.s, tick: night.s.sleptAt + 200 }, w, AT)[0]!;
      expect(early.z).toBeGreaterThan(late.z + 1.5);
      expect(spechtBodies(night.s, w, { ...AT, reduced: true })[0]!.z).toBeCloseTo(late.z);
      const morning = wake(night.s, w);
      expect(torOn(morning.s)).toBe(true);
      // morgens einmal tock-tock-tock, wo das Kind ihn sieht; am Wolkenbett erst am Fuß der Treppe (unten)
      if (realm === 'wolken') expect(spechts(morning.events)).not.toContain('tap');
      else expect(spechts(morning.events)).toContain('tap');
      expect(spechtFx({ type: 'herald', what: 'tap', id: SPECHT, x: 0, y: 0 })?.score).toEqual(MORNING);
      expect(spechtBodies(morning.s, w, AT)).toEqual([]); // wach: kein Blatt mehr
      const seat = seatAt(w, realm)!;
      if (realm === 'wolken') {
        // am Wolkenbett wartet er am Fuß der Treppe auf der Lichtung; Glitzi liegt mit Sattel am Kissen
        expect(w.realm(...seat)).toBe('lichtung');
        expect(saddled(morning.s)).toBe(true);
        expect(traktorAt(morning.s, w)).toBeUndefined(); // in der Wolkenwelt ist er nicht zu sehen
        return;
      }
      expect(key(traktorAt(morning.s, w)!)).toBe(key(seat));
      expect(w.realm(...seat)).toBe(realm);
      expect(Math.max(Math.abs(seat[0] - bx), Math.abs(seat[1] - by))).toBeLessThanOrEqual(7);
      expect(key(seat)).not.toBe(key(cushionOf(w, realm)!)); // nie auf Glitzis Kissen
      // Glitzi führt zum Traktor am Bett, mit Vorrang
      const sight = torSight(traktor);
      expect(sight.first).toBe(true);
      expect(sight.cells(w, morning.s as never).map(key)).toEqual([key(seat)]);
      // am Bett ohne Strohfleck; auf dem Dach der Specht, wach
      const bodies = traktorBodies(morning.s, w, AT);
      expect(bodies.some((b) => b.id.startsWith('traktor:stroh'))).toBe(false);
      expect(bodies.find((b) => b.id === TRACTOR_ID)?.key).toBe(TRACTOR_ID);
    },
  );

  it('Glitzis Kissen rechnet die Wald-Welt mit derselben Regel wie die Wolkenwelt (die Pakete importieren einander nicht)', () => {
    for (const seed of [7, 42]) {
      const w = worldFor(seed);
      for (const realm of BEDS) expect(cushionAt(w, realm), `Seed ${seed} ${realm}`).toEqual(cushionOf(w, realm));
    }
  });

  it('schläft das Kind vor der Fahrt wieder ein, wartet der Traktor morgens am neuen Bett', () => {
    const w = worldFor(7);
    const first = due(w, 'lichtung').s;
    const [bx, by] = w.homes.eis.bed;
    const there = run({ ...first, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
    const again = sleepThere(there, w);
    expect(spechts(again.events)).toContain('nap'); // schon fällig: nur das neue Bett
    expect(spechtBett(again.s.packs)).toBe('eis');
    expect(key(traktorAt(wake(again.s, w).s, w)!)).toBe(key(seatAt(w, 'eis')!));
  });

  it('zur „ins Bett“-Zeit: Der Specht schläft, der Traktor schnarcht beim Anstoßen; am nächsten Spieltag wach', () => {
    const w = worldFor(7);
    const night = sleepThere(awake(w, 'lichtung'), w, true);
    expect(spechtOf(night.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = wake(night.s, w);
    expect(spechts(morning.events)).not.toContain('tap'); // er klopft erst am nächsten Spieltag
    expect(torAsleep(morning.s)).toBe(true);
    expect(torSight(traktor).cells(w, morning.s as never)).toEqual([]);
    const seat = seatAt(w, 'lichtung')!;
    // schlafend: geduckt auf dem Dach
    expect(traktorBodies(morning.s, w, AT).find((b) => b.id === TRACTOR_ID)?.key).toBe(`${TRACTOR_ID}:schlaeft`);
    const near = beside(morning.s, w, seat, traktor.route(w, morning.s)!.on)!;
    const nudge = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
    expect(nudge.s.ride).toBeUndefined(); // niemand steigt ein
    const snore = nudge.events.find((e) => e.type === 'ride' && e.what === 'snore');
    expect(snore).toBeDefined();
    // still: nur „Zzz“ im Bild, kein Ton (er schnarcht auch von selbst, wenn die Figur nah ist, nie hörbar im Takt)
    expect(traktorFx(snore as never)).toEqual({ score: [], zzz: true });
    // ein neuer echter Spieltag
    const next = { ...morning.s, packs: dawnWald(morning.s.packs) as Record<string, unknown> };
    expect(torAsleep(next)).toBe(false);
    expect(
      torSight(traktor)
        .cells(w, next as never)
        .map(key),
    ).toEqual([key(seat)]);
  });

  it('zur „ins Bett“-Zeit am Wolkenbett: Glitzi fliegt wie sonst (nicht zum schlafenden Traktor), am nächsten Spieltag zum Fuß', () => {
    const w = worldFor(7);
    const foot = footRoute(w)!;
    const lichtung = key(cushionOf(w, 'lichtung')!);
    // eingeschlafen zur „ins Bett“-Zeit
    const night = sleepThere(awake(w, 'wolken'), w, true);
    expect(spechtOf(night.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = wake(night.s, w).s;
    expect(spechtWaits(morning.packs, morning.openGates)).toBe(false);
    const r = drache.route(w, morning)!;
    expect(r).toBeDefined();
    expect(r).not.toBe(foot);
    expect(key(r.stops.out)).toBe(lichtung); // heim ans Bett der Lichtung, nicht weit davon
    // ein neuer echter Spieltag: Er wacht auf, Glitzi fliegt wieder zum Fuß der Treppe
    const next = { ...morning, packs: dawnWald(morning.packs) as Record<string, unknown> };
    expect(drache.route(w, next)).toBe(foot);
    // es wird Abend, bevor das Kind eingestiegen ist
    const s = due(w, 'wolken').s;
    expect(drache.route(w, s)).toBe(foot);
    const evening = run({ ...s, late: true }, w, [TICK]).s;
    expect(spechtOf(evening.packs)?.schlaeft).toBe(true);
    const r2 = drache.route(w, evening)!;
    expect(r2).not.toBe(foot);
    expect(key(r2.stops.out)).toBe(lichtung);
    expect(drache.route(w, { ...evening, packs: dawnWald(evening.packs) })).toBe(foot);
  });

  it('wird es Abend, bevor das Kind einsteigt, steckt er den Kopf ins Gefieder (gleich gespeichert)', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const evening = run({ ...s, late: true }, w, [TICK]);
    expect(spechtOf(evening.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    expect(evening.events.some((e) => e.type === 'herald' && e.what === 'nap' && e.persist)).toBe(true);
    expect(torAsleep(evening.s)).toBe(true);
  });

  it('vor der Lava-Welt kommt er nie, auch wenn jede Art getroffen ist, und die Baumscheibe zeigt nichts von ihm', () => {
    // bis Aufgabe 12 prüfte dieser Fall den Schalter (aus: nie); seitdem ist es die Reihe der Welten (`after: 'lava'`)
    const w = worldFor(7);
    const s = { ...awake(w, 'lichtung'), openGates: ['eis', 'hoehle', 'wolken'] as State['openGates'] };
    expect(waldWanted(s)).toBe(false);
    const night = sleepThere(s, w);
    expect(spechtOf(night.s.packs)).toBeUndefined();
    expect(lacks(night.s, 'wald')).toBeUndefined();
  });
});

describe('Mit dem Traktor zum Spechtbaum: Strecke', () => {
  it('von jedem Bett eine Strecke auf dem Boden: über keine fremde Torplatte, gerade über die Baumscheibe, bis ans Waldbett', () => {
    for (const seed of [7, 42, 2026]) {
      const w = worldFor(seed);
      const halt = traktorRoute(w)!.stops.home;
      for (const bett of BEDS) {
        const r = torRoute(w, bett, halt)!;
        expect(r, `Seed ${seed} ${bett}`).toBeDefined();
        expect(r.oneway).toBe(true);
        expect(key(r.path[0]!)).toBe(key(seatAt(w, bett)!));
        expect(key(r.path.at(-1)!)).toBe(key(halt));
        expect(r.path.filter((p) => w.cell(...p).plate && w.cell(...p).plate !== 'wald')).toEqual([]);
        // Schritt für Schritt ein Nachbarfeld, nie zurück auf ein Feld
        expect(
          r.path.every(
            (p, i) => !i || Math.max(Math.abs(p[0] - r.path[i - 1]![0]), Math.abs(p[1] - r.path[i - 1]![1])) === 1,
          ),
        ).toBe(true);
        expect(new Set(r.path.map(key)).size).toBe(r.path.length);
        // der Halt liegt auf der Baumscheibe, danach geht es durch die Tür in die Wald-Welt
        const hold = holdOf(r)!;
        expect(w.cell(...r.path[hold]!).plate).toBe('wald');
        const after = r.path.slice(hold);
        expect(after.some((p) => w.cell(...p).gate === 'wald')).toBe(true);
        expect(w.realm(...r.path.at(-1)!)).toBe('wald');
        // aus der Welt des Betts durch ihr Tor (vom Wolkenbett ab dem Fuß der Treppe auf der Lichtung)
        const realms = new Set(r.path.map((p) => w.realm(...p)));
        expect([...realms].sort()).toEqual(
          [...new Set(['lichtung', 'wald', ...(bett === 'wolken' ? [] : [bett])])].sort(),
        );
      }
      forgetWorlds(1);
    }
  });

  // jede Welt eine Strecke von jedem Bett: sonst schliefe das Kind dort ein, und nichts antwortete (kein Blatt, kein
  // Traktor); im tiefen Lauf Seeds 1–100
  it.each(seedsFor(seedRange(1, 100)))('Seed %i: an jedem Bett Platz für den Traktor und eine Strecke', (seed) => {
    const w = worldFor(seed);
    const halt = traktorRoute(w)?.stops.home;
    expect(halt, 'Halt am Waldbett').toBeDefined();
    expect(footRoute(w), 'Glitzis Flug zum Fuß der Treppe').toBeDefined();
    for (const bett of BEDS) {
      expect(seatAt(w, bett), `Platz am Bett ${bett}`).not.toBeNull();
      expect(torRoute(w, bett, halt), `Strecke vom Bett ${bett}`).toBeDefined();
    }
    forgetWorlds(1);
  });

  it('am Wolkenbett fliegt Glitzi nur bis zum Fuß der Treppe; der Traktor wartet dort, nicht auf Glitzis Landeplatz', () => {
    const w = worldFor(7);
    const fr = footRoute(w)!;
    expect(fr.oneway).toBe(true);
    expect(key(fr.stops.home)).toBe(key(cushionOf(w, 'wolken')!));
    expect(key(fr.stops.out)).toBe(key(footOf(w)!));
    const seat = seatAt(w, 'wolken')!;
    expect(w.realm(...seat)).toBe('lichtung');
    expect(Math.max(Math.abs(seat[0] - fr.stops.out[0]), Math.abs(seat[1] - fr.stops.out[1]))).toBeGreaterThanOrEqual(
      3,
    );
    expect(Math.max(Math.abs(seat[0] - fr.stops.out[0]), Math.abs(seat[1] - fr.stops.out[1]))).toBeLessThanOrEqual(11);
  });
});

describe('Mit dem Traktor zum Spechtbaum: von jedem Bett bis ans Waldbett', () => {
  afterEach(() => forgetWorlds(1));

  it.each(BEDS)(
    'vom Bett %s: Traktor mit Glitzi, Halt auf der Baumscheibe, drei Klopfer, offen, Vogellied, Waldbett',
    (realm) => {
      const w = worldFor(7);
      let s = due(w, realm).s;
      if (realm === 'wolken') {
        // Glitzi fliegt das Kind kurz zum Fuß der Treppe
        const cushion = cushionOf(w, 'wolken')!;
        const near = beside(s, w, cushion)!;
        let cur = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]).s;
        expect(cur.ride?.id).toBe('wolken');
        const taps: (number | undefined)[] = [];
        for (let i = 0; i < 2000 && cur.ride; i++) {
          const t = run(cur, w, [TICK]);
          cur = t.s;
          for (const e of t.events) if (e.type === 'herald' && e.id === SPECHT && e.what === 'tap') taps.push(e.n);
        }
        expect(w.realm(cur.player.x, cur.player.y)).toBe('lichtung');
        // erst hier, beim Absteigen am Fuß der Treppe, klopft er einmal sein Morgen-„tock-tock-tock“
        expect(taps).toEqual([undefined]);
        expect(spechts(run(cur, w, ticks(20)).events)).not.toContain('tap');
        expect(cur.animals.some((a) => a.id === DRACHE)).toBe(true); // Glitzi steht als Begleiter neben ihr
        s = run(cur, w, ticks(2)).s;
      }
      const seat = traktorAt(s, w)!;
      expect(seat).toBeDefined();
      let perched = false;
      let onPlate = false;
      let heldTicks = 0;
      let ajar = 0;
      let flown = false;
      const knocks: number[] = [];
      const done = ride(s, w, seat, (cur, events) => {
        if (cur.ride?.id === 'traktor' && cur.animals.some((a) => a.id === DRACHE && a.aboard)) perched = true;
        if (cur.heave?.gate === 'wald') {
          heldTicks++;
          if (w.cell(cur.player.x, cur.player.y).plate === 'wald') onPlate = true;
          expect(lacks(cur, 'wald')).toBeUndefined(); // kein „Noch nicht“ im Ritual
          if (traktorBodies(cur, w, AT).find((b) => b.id === TRACTOR_ID)?.key === `${TRACTOR_ID}:weg`) flown = true;
        }
        ajar = Math.max(ajar, waldAjar(cur, false)?.[1] ?? 0);
        for (const e of events) if (e.type === 'herald' && e.id === SPECHT && e.what === 'tap') knocks.push(e.n ?? -1);
      });
      const all = done.events;
      expect(perched).toBe(true); // Glitzi sitzt vorn auf der Bordwand
      expect(onPlate).toBe(true); // der Anhänger hält auf der Baumscheibe, das Kind sitzt darin
      expect(flown).toBe(true); // der Specht ist vom Dach ins Spechtloch geflogen
      expect(heldTicks).toBeGreaterThanOrEqual(OPEN);
      expect(knocks).toEqual([0, 1, 2]);
      expect(ajar).toBe(1);
      expect(all.some((e) => e.type === 'gate' && e.id === 'wald')).toBe(true);
      expect(spechts(all).filter((x) => x === 'song')).toHaveLength(1); // einmal ein Vogellied
      expect(all.filter((e) => e.type === 'ride' && e.what === 'alight')).toHaveLength(1); // niemand steigt um
      // angekommen am Waldbett: die Wald-Welt offen, der Traktor pendelt ab jetzt
      expect(done.s.openGates).toContain('wald');
      expect(spechtOf(done.s.packs)?.stage).toBe('offen');
      expect(ridden(done.s.packs, 'traktor')).toBe(true);
      expect(w.realm(done.s.player.x, done.s.player.y)).toBe('wald');
      expect(torOn(done.s)).toBe(false);
      expect(traktor.route(w, done.s)).toBe(traktorRoute(w));
      expect(done.s.heave).toBeUndefined();
    },
  );

  it('Töne: morgens und im Ritual nur das „tock“ der Spechte (G3, A3, C4), offen das Vogellied, alles Pentatonik', () => {
    expect(KNOCK).toEqual([0.1, 0.4, 0.7]);
    expect(KNOCK_TICKS).toEqual([4, 14, 25]);
    const tap = (n?: number) =>
      spechtFx({ type: 'herald', what: 'tap', id: SPECHT, x: 0, y: 0, ...(n !== undefined && { n }) })!;
    expect([0, 1, 2].map((n) => tap(n).score[0]![0])).toEqual([196, 220, 261.63]);
    expect(MORNING.map((t) => t[0])).toEqual([196, 220, 261.63]);
    expect(SONG.map((t) => t[0])).toEqual([659.25, 783.99, 880, 783.99, 659.25]);
    const song = spechtFx({ type: 'herald', what: 'song', id: SPECHT, x: 0, y: 0 })!;
    expect(song.heart).toBe(true);
    for (const t of [...MORNING, ...SONG, ...[0, 1, 2].flatMap((n) => tap(n).score)]) {
      expect(penta(t[0])).toBe(true);
      expect(t[3]).toBeLessThanOrEqual(0.12);
    }
    // was aufstiebt: Grün und Gold, kein Rot
    for (const c of song.burst!) expect(parseInt(c.slice(1, 3), 16) - parseInt(c.slice(3, 5), 16)).toBeLessThan(60);
    // Einnicken und das Blatt sind still; beim Halt auf der Baumscheibe nur ihr hohler Ton (gebaut), der Flug still
    for (const what of ['nap', 'appear'] as const)
      expect(spechtFx({ type: 'herald', what, id: SPECHT, x: 0, y: 0 })?.score).toEqual([]);
    expect(spechtFx({ type: 'herald', what: 'arrive', id: SPECHT, x: 0, y: 0 })?.score).toEqual([
      plateTones('wald', 0)[0],
    ]);
  });

  it('„Noch nicht“ an der Baumscheibe: erst eine nicht getroffene Art, dann der Umriss des alten Spechts', () => {
    const w = worldFor(7);
    const s = awake(
      w,
      'lichtung',
      {},
      ALL_MET.filter((id) => !id.startsWith('lava:')),
    );
    expect(lacks(s, 'wald')).toBe(REGIONS.find((r) => r.id === 'lava')!.animals[0]!.species);
    const all = awake(w, 'lichtung');
    expect(lacks(all, 'wald')).toBe('specht');
    expect(lacks(due(w, 'lichtung').s, 'wald')).toBe('specht'); // zu Fuß geht es nicht auf: Er kommt mit dem Traktor
    expect(lacks({ ...all, openGates: [...OPEN_GATES, 'wald'] }, 'wald')).toBeUndefined();
    expect(lacks(all, 'lava')).toBeUndefined();
  });

  it('zu Fuß auf der Baumscheibe geht das Tor nie auf, auch nicht mit fälligem Specht', () => {
    const w = worldFor(7);
    const g = w.gates.get('wald')!;
    const plate = [g.mid[0] - g.out[0] * 2, g.mid[1] - g.out[1] * 2] as const;
    let s: State = { ...due(w, 'lichtung').s, player: { x: plate[0], y: plate[1], dir: 'n' }, still: 0 };
    s = run(s, w, ticks(120)).s;
    expect(s.openGates).not.toContain('wald');
    expect(s.heave).toBeUndefined();
  });

  it('nach dem Laden mitten in der Fahrt hinein (Tor offen, ohne Fahrt): Der Specht ist offen, der Traktor pendelt', () => {
    const w = worldFor(7);
    const s0 = due(w, 'lichtung').s;
    const loaded = run({ ...s0, openGates: [...OPEN_GATES, 'wald'] }, w, [TICK]).s;
    expect(spechtOf(loaded.packs)?.stage).toBe('offen');
    expect(traktor.route(w, loaded)).toBe(traktorRoute(w));
  });
});

// Freischalten (Aufgabe 12): für das Kind, ohne Blick hinein (`tryLive`): Lava- und Wald-Welt an, nur weil `LAVA_LIVE` und
// `WALD_LIVE` an sind. Vom fälligen Specht über Einschlafen, Aufwachen, Traktor, Baumscheibe und Ritual bis ans Waldbett,
// dann gespeichert (durch JSON wie im localStorage) und neu geladen: Das Tor im Spechtbaum bleibt offen, der Specht
// offen, kein neues Format. Ergänzt den Browser-Test „Spiel: Wald-Welt für das Kind …“, der beim wartenden Traktor endet
describe('Freigeschaltet: das Tor im Spechtbaum geht für das Kind auf und bleibt gespeichert', () => {
  beforeEach(() => {
    tryLive('wald', false);
    tryLive('lava', false);
  });
  afterEach(() => forgetWorlds(1));

  it('ohne Blick hinein: fällig, Fahrt, Ritual, offen; gespeichert und neu geladen weiter offen', () => {
    expect(liveOn('wald')).toBe(WALD_LIVE);
    expect(WALD_LIVE).toBe(true);
    const w = worldOf(7, [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK], BUILT);
    // eingeschlafen im Bett der Lichtung: der Specht wird fällig, das Tor ist noch zu
    const night = sleepThere(awake(w, 'lichtung'), w);
    expect(spechtOf(night.s.packs)?.stage).toBe('faellig');
    expect(night.s.openGates).not.toContain('wald');
    // gespeichert in der Nacht und neu geladen: morgens wartet der Traktor am Bett
    const asleep = progressFrom(
      JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(night.s)))) as SavedWorld,
    );
    const morning = wake(run(initialState(w, asleep), w, [TICK]).s, w).s;
    expect(spechtOf(morning.packs)?.stage).toBe('faellig');
    const seat = traktorAt(morning, w)!;
    expect(seat).toBeDefined();
    expect(w.realm(...seat)).toBe('lichtung');
    // mitfahren bis ans Waldbett: das Tor geht auf
    const done = ride(morning, w, seat);
    expect(done.events.some((e) => e.type === 'gate' && e.id === 'wald')).toBe(true);
    expect(done.s.openGates).toContain('wald');
    expect(spechtOf(done.s.packs)?.stage).toBe('offen');
    expect(w.realm(done.s.player.x, done.s.player.y)).toBe('wald');
    // gespeichert wie immer (kein neues Format) und neu geladen: weiter offen, der Traktor pendelt
    const file = JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(done.s)))) as SavedWorld;
    expect(migrate(file)).toEqual(file);
    expect(file.openGates).toContain('wald');
    const again = run(initialState(w, progressFrom(file)), w, [TICK]).s;
    expect(again.openGates).toContain('wald');
    expect(spechtOf(again.packs)?.stage).toBe('offen');
    expect(traktor.route(w, again)).toBe(traktorRoute(w));
    expect(liveOn('wald')).toBe(true); // niemand hat den Blick hinein eingeschaltet
  });
});

describe('Mit dem Traktor zum Spechtbaum: Bild für Bild (wie Zug und Schlitten)', () => {
  afterEach(() => forgetWorlds(1));
  type Frame = { x: number; y: number; yaw: number; tx: number; ty: number; tyaw: number; go: boolean; held: boolean };
  const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  it.each([
    [7, 'lichtung'],
    [42, 'hoehle'],
    [2026, 'lava'],
  ] as const)(
    'Seed %i, Bett %s: ohne Sprung, ohne Ecke, ohne Ruck, sanft auf die Baumscheibe und wieder an',
    (seed, realm) => {
      const w = worldFor(seed);
      const s = due(w, realm).s;
      const seat = traktorAt(s, w)!;
      const out: Frame[] = [];
      const sample = (st: State, frac: number) => {
        const bodies = traktorBodies(st, w, { ...AT, now: (st.tick + frac) * 100, frac, calm: true });
        const t = bodies.find((b) => b.id === TRAKTOR_ID)!;
        const z = bodies.find((b) => b.id === TRACTOR_ID)!;
        out.push({
          x: t.x,
          y: t.y,
          yaw: t.yaw!,
          tx: z.x,
          ty: z.y,
          tyaw: z.yaw!,
          go: st.ride?.phase === 'go',
          held: !!st.heave,
        });
      };
      ride(s, w, seat, (cur) => {
        if (cur.ride) for (const frac of [0, 0.5]) sample(cur, frac);
      });
      const all = out.slice(1).map((g, i) => ({ g, h: out[i]! }));
      const jumps = all.map(({ g, h }) =>
        Math.max(Math.hypot(g.x - h.x, g.y - h.y), Math.hypot(g.tx - h.tx, g.ty - h.ty)),
      );
      expect(Math.max(...jumps)).toBeLessThan(0.45);
      const hitch = out.map((g) => Math.abs(Math.hypot(g.tx - g.x, g.ty - g.y) - HITCH));
      expect(Math.max(...hitch)).toBeLessThan(0.06);
      const going = all.filter(({ g, h }) => g.go && h.go);
      expect(going.length).toBeGreaterThan(100);
      const turns = going.map(({ g, h }) => Math.max(turn(g.yaw, h.yaw), turn(g.tyaw, h.tyaw)));
      expect(Math.max(...turns)).toBeLessThan(0.1);
      const steps = going.map(({ g, h }) => Math.hypot(g.x - h.x, g.y - h.y));
      const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
      expect(Math.max(...jerk)).toBeLessThan(0.08);
      // Reisetempo wie Schlitten und Zug
      const cruise = [...steps].sort((a, b) => a - b)[Math.floor(steps.length * 0.75)]!;
      expect(cruise * 20).toBeGreaterThanOrEqual(6.6);
      expect(cruise * 20).toBeLessThanOrEqual(9);
      // auf der Baumscheibe steht er still; davor wird er weich langsamer, danach fährt er weich an
      const heldAt = out.findIndex((f) => f.held);
      expect(heldAt).toBeGreaterThan(8);
      const before = out
        .slice(heldAt - 4, heldAt)
        .map((f, i, a) => (i ? Math.hypot(f.x - a[i - 1]!.x, f.y - a[i - 1]!.y) : 0));
      expect(Math.max(...before)).toBeLessThan(0.4 * cruise);
      const resume = out.findIndex((f, i) => i > heldAt && !f.held);
      const again = out
        .slice(resume, resume + 5)
        .map((f, i, a) => (i ? Math.hypot(f.x - a[i - 1]!.x, f.y - a[i - 1]!.y) : 0));
      expect(Math.max(...again)).toBeLessThan(0.4 * cruise);
    },
  );
});
