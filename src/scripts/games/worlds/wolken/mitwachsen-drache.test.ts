// Glitzi, der Glitzerdrache (Lieferung 3, Plan docs/games/wolkenwelt.md, Tests „Drache“, „Ritual und Text“,
// „Spielstand“): wann er kommt (alle Arten der erreichten Gegenden getroffen, beim Einschlafen in jedem Bett, am Abend
// schlafend bis zum neuen Spieltag), wo er liegt (am Bett der Gegend der Figur, in jeder Lage des Gangs), Wecken und
// Schnarchen, zu Fuß vom Grottenbett bis in die Bucht des Wolkentors (nie auf Torplatte oder Gleis), Glitzerfeuer und
// Öffnen des Tors, was die Torplatte vorher zeigt, Spielstand ohne neues Format. Reine Regeln über `step` mit den Paketen
// wie im Spiel (Eis-Welt, Grotte, Wolkenwelt), mit eingeschaltetem Schalter (`tryWolken`), Welten je Seed einmal.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  GATES,
  REGIONS,
  animalId,
  keyInPlay,
  keyOf,
  type Point,
  type RegionId,
} from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { BESIDE, bay, inBay, plateRow } from '../../mitwachsen-bay';
import { OPENING, allMet, nope, unmet } from '../../mitwachsen-guide';
import { hooksOf } from '../../mitwachsen-herald';
import { wolkenWanted } from '../../mitwachsen-pack';
import { rideOf, stageOf } from '../../mitwachsen-ride-save';
import { VERSION } from '../../mitwachsen-save';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import { BAHN_PACK, BUILT, EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, seedRange, seedsFor } from '../../test-worlds';
import { BEDSIDE, DRACHE, FOLLOW, PUFF_EVERY, STAY, dracheMeet, guestSpot, saddled } from './mitwachsen-drache';
import { GLITTER as SPARKS, dracheFx, glitterAjar, lacks } from './mitwachsen-drache-look';
import { FIRE, GATE, OPEN, OPEN_TICKS, PUFF_GAP, SNEEZE } from './mitwachsen-glitzer';
import { HEAVE_END } from '../../mitwachsen-guide';
import { lageOf, leadTicks } from '../../mitwachsen-turn-pace';
import { bettOf, withBett } from './mitwachsen-wolken-save';

/** Die Pakete wie im Spiel nach der Höhlenwelt: Eis-Welt, Grotte, Wolkenwelt (Glitzi, Glitzerfeuer) */
const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK];
const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle'];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

const built = new Map<number, World>();
/** Welt eines Seeds mit Eis-Welt, Grotte (Gleis ganz gebaut) und Wolkenwelt bei eingeschaltetem Schalter, je Seed einmal */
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

/** Alle Arten von Lichtung, Eis-Welt und Höhlenwelt getroffen */
const ALL_MET = REGIONS.filter((r) => BEDS.includes(r.id)).flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
const OPEN_GATES = ['eis', 'hoehle'] as const;

/** Wach neben dem Bett der Gegend `realm`, alle Arten getroffen (ohne `met`: einer fehlt), Pakete `packs` */
function awake(w: World, realm: RegionId, packs: Record<string, unknown> = {}, met = ALL_MET): State {
  const s0 = initialState(w, { openGates: [...OPEN_GATES], met: [...met], packs });
  const [bx, by] = w.homes[realm].bed;
  const s = { ...s0, player: { x: bx, y: by, dir: 's' as Dir } };
  return run(s, w, [{ type: 'move', dir: 's' }]).s; // aufwachen
}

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
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);
const heralds = (events: GameEvent[]) =>
  events.flatMap((e) => (e.type === 'herald' && e.id === DRACHE ? [e.what] : []));

/** Einschlafen: zum Bett schauen und schlafen gehen, dann so lange warten, bis eine Taste weckt */
function sleepThere(s: State, w: World): Run {
  const bed = w.homes[w.realm(s.player.x, s.player.y)].bed;
  const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => s.player.x + dx === bed[0] && s.player.y + dy === bed[1],
  )?.[0];
  const faced = { ...s, player: { ...s.player, dir: dir ?? s.player.dir } };
  const r = run(faced, w, [{ type: 'action' }, ...ticks(40)]);
  return r;
}

/**
 * Die Figur geht vom Kissen weg (weiter als `STAY` Felder, auf begehbares Land der Lichtung): Glitzi steht auf und folgt
 */
function gone(s: State, w: World): State {
  const [bx, by] = w.homes.lichtung.bed;
  for (let d = STAY + 3; d < STAY + 12; d++)
    for (const [dx, dy] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ] as const) {
      const [x, y] = [bx + dx, by + dy];
      if (standHeight(w, s.openGates, x, y) === null || w.realm(x, y) !== 'lichtung') continue;
      const r = run({ ...s, player: { ...s.player, x, y } }, w, ticks(1)).s;
      if (glitzi(r)) return r;
    }
  throw new Error('kein Platz weg vom Kissen');
}

/** Die Figur steht auf einem freien Nachbarfeld von Glitzi und schaut zu ihm */
function besideGlitzi(s: State, w: World): State | null {
  const d = glitzi(s);
  if (!d) return null;
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [d.x - dx, d.y - dy];
    if (standHeight(w, s.openGates, x, y) === null || s.animals.some((a) => a.x === x && a.y === y)) continue;
    if (!canStep(w, s.openGates, x, y, d.x, d.y)) continue;
    return { ...s, player: { x, y, dir } };
  }
  return null;
}

describe('Glitzi kann kommen: Bedingung und Paket', () => {
  it('getroffen genügt: erst fehlende Art in der Reihe Lichtung, Eis, Höhle; die Wolkenwelt zählt nie', () => {
    const lichtung = REGIONS[0].animals[0]!.species;
    const eis = REGIONS.find((r) => r.id === 'eis')!.animals[0]!.species;
    const hoehle = REGIONS.find((r) => r.id === 'hoehle')!.animals[0]!.species;
    expect(unmet({ openGates: [...OPEN_GATES], met: [] }, OPENING.wolken)).toBe(lichtung);
    const withoutIce = ALL_MET.filter((id) => !id.startsWith(`eis:${eis}`));
    expect(unmet({ openGates: [...OPEN_GATES], met: withoutIce }, OPENING.wolken)).toBe(eis);
    const withoutCave = ALL_MET.filter((id) => id !== animalId('hoehle', hoehle));
    expect(unmet({ openGates: [...OPEN_GATES], met: withoutCave }, OPENING.wolken)).toBe(hoehle);
    expect(allMet({ openGates: [...OPEN_GATES], met: ALL_MET }, OPENING.wolken)).toBe(true); // ohne ein einziges Wolken-Tier
    // eine Gegend hinter einem geschlossenen Tor zählt nicht, ein weiteres Tier derselben Art zählt auch
    expect(unmet({ openGates: ['eis'], met: withoutCave }, OPENING.wolken)).toBeUndefined();
    const second = ALL_MET.map((id) => (id === animalId('hoehle', hoehle) ? animalId('hoehle', hoehle, 3) : id));
    expect(allMet({ openGates: [...OPEN_GATES], met: second }, OPENING.wolken)).toBe(true);
    // Tiere der Landschaft zählen nicht
    const wild = ALL_MET.map((id) => (id === animalId('lichtung', lichtung) ? `wild:${lichtung}:1` : id));
    expect(unmet({ openGates: [...OPEN_GATES], met: wild }, OPENING.wolken)).toBe(lichtung);
  });

  it('Schlüssel nach der Höhlenwelt (seit der Freischaltung immer); das Paket kommt schon vor dem Tor (`wolkenWanted`)', () => {
    const gate = GATES.find((g) => g.id === 'wolken')!;
    expect(keyOf('wolken')).toBe('drache');
    expect(gate.opens).toEqual({ key: 'drache', after: 'hoehle' });
    expect(keyInPlay('wolken', ['eis'])).toBe(false);
    expect(wolkenWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
    expect(wolkenWanted({ openGates: [...OPEN_GATES], met: ALL_MET.slice(1) })).toBe(false);
    expect(wolkenWanted({ openGates: ['eis'], met: ALL_MET })).toBe(false);
    tryWolken(false); // der Blick hinein ist aus: Freigeschaltet bleibt es (`WOLKEN_LIVE`)
    expect(gate.opens).toEqual({ key: 'drache', after: 'hoehle' });
    expect(wolkenWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
  });

  it('mehrere Rituale: Das Hau-ruck übernimmt das Glitzerfeuer am Wolkentor nicht', () => {
    const { herald } = hooksOf(RULES);
    const w = worldFor(1);
    const s = { ...awake(w, 'lichtung'), heave: { gate: 'wolken' as const, n: 0, at: 10_000 } };
    expect(herald.meet(s, w, { type: 'move', dir: 'n' }, [])).toBe(true); // nur das Glitzerfeuer: hüpfen
    expect(s.openGates).not.toContain('wolken');
    expect(stageOf(s.packs, 'hoehle')).toBeUndefined();
  });
});

describe('Glitzi kommt nach dem Schlafen', () => {
  it.each(BEDS)(
    'im Bett %s: fällig beim Einschlafen, liegt nach dem Aufwachen an diesem Bett, wacht beim Hineinlaufen auf',
    (realm) => {
      const w = worldFor(1);
      const s = awake(w, realm);
      expect(glitzi(s)).toBeUndefined(); // vorher nicht
      const night = sleepThere(s, w);
      expect(night.s.sleeping).toBe(true);
      expect(stageOf(night.s.packs, 'wolken')).toBe('faellig');
      expect(bettOf(night.s.packs)).toBe(realm);
      expect(heralds(night.events)).toContain('appear'); // die Sternschnuppe
      expect(glitzi(night.s)).toBeUndefined(); // erst nach dem Aufwachen
      const morning = run(night.s, w, [{ type: 'move', dir: 's' }, TICK]).s;
      const d = glitzi(morning)!;
      expect(d).toBeDefined();
      expect(d.nap).toBe(true); // eingerollt
      expect(w.realm(d.x, d.y)).toBe(realm);
      const bed = w.homes[realm].bed;
      expect(cheb(d, { x: bed[0], y: bed[1] })).toBeLessThanOrEqual(BEDSIDE);
      const near = besideGlitzi(morning, w)!;
      const woke = run(near, w, [{ type: 'move', dir: near.player.dir }]);
      expect(heralds(woke.events)).toContain('wake');
      expect(stageOf(woke.s.packs, 'wolken')).toBe('bereit');
      expect(glitzi(woke.s)!.nap).toBeUndefined();
    },
  );

  it('wer vorher schläft (eine Art fehlt), wacht ganz normal auf', () => {
    const w = worldFor(1);
    const s = awake(w, 'lichtung', {}, ALL_MET.slice(1));
    const night = sleepThere(s, w);
    expect(rideOf(night.s.packs).wolken).toBeUndefined();
    expect(glitzi(run(night.s, w, [{ type: 'move', dir: 's' }, TICK]).s)).toBeUndefined();
  });

  it('am Abend kommt er schlafend, schnarcht nur; am neuen Spieltag (`dawn`) lässt er sich wecken', () => {
    const w = worldFor(1);
    const night = sleepThere({ ...awake(w, 'eis'), late: true }, w);
    expect(rideOf(night.s.packs).wolken).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = run({ ...night.s, late: false }, w, [{ type: 'move', dir: 's' }, TICK]).s;
    const near = besideGlitzi(morning, w)!;
    const snore = run(near, w, [{ type: 'move', dir: near.player.dir }]);
    expect(heralds(snore.events)).toEqual(['snore']);
    expect(rideOf(snore.s.packs).wolken).toEqual({ stage: 'faellig', schlaeft: true });
    // ein neuer echter Spieltag: wie beim Laden (`dawnOf`)
    const dawn = { ...snore.s, packs: WOLKEN_PACK.dawn!(snore.s.packs) };
    expect(rideOf(dawn.packs).wolken).toEqual({ stage: 'faellig' });
    const woke = run(dawn, w, [{ type: 'move', dir: near.player.dir }]);
    expect(heralds(woke.events)).toContain('wake');
  });

  it('schläft das Kind woanders, liegt er beim Aufwachen an diesem Bett; nach dem Laden am Bett der Figur', () => {
    const w = worldFor(1);
    const packs = withBett({ fahrt: { wolken: { stage: 'bereit' } } }, 'eis');
    let s = awake(w, 'hoehle', packs);
    let d = glitzi(run(s, w, [TICK]).s)!;
    expect(w.realm(d.x, d.y)).toBe('hoehle'); // geladen: am Bett der Gegend, in der die Figur ist
    expect(d.nap).toBeUndefined(); // schon geweckt
    s = sleepThere(run(s, w, [TICK]).s, w).s;
    expect(bettOf(s.packs)).toBe('hoehle');
    d = glitzi(s)!;
    expect(d.nap).toBe(true); // er schläft mit
    const woke = run(s, w, [{ type: 'move', dir: 's' }]).s;
    expect(glitzi(woke)!.nap).toBeUndefined(); // wach
    const morning = run(woke, w, [TICK]).s;
    // die Figur steht an seinem Kissen: Er liegt mit Sattel darauf, das Fahrzeug zeigt ihn (Lieferung 4)
    expect(glitzi(morning)).toBeUndefined();
    expect(saddled(morning)).toBe(true);
  });
});

describe('Platz am Bett und zu Fuß', () => {
  const SEEDS = seedsFor(seedRange(1, 40));
  it.each(SEEDS)('Seed %i: an jedem Bett ein Wolkenkissen nah am Bett, in seiner Gegend, erreichbar', (seed) => {
    const w = worldFor(seed);
    const bad: string[] = [];
    for (const realm of [...BEDS, 'wolken' as const]) {
      const s = initialState(w, { openGates: [...OPEN_GATES, 'wolken'] });
      const spot = guestSpot({ ...s, sleeping: false }, w, realm);
      const bed = w.homes[realm].bed;
      if (!spot) {
        bad.push(`${seed} ${realm}: kein Platz`);
        continue;
      }
      if (w.realm(...spot) !== realm || cheb({ x: spot[0], y: spot[1] }, { x: bed[0], y: bed[1] }) > BEDSIDE)
        bad.push(`${seed} ${realm}: ${key(spot)}`);
      const cell = w.cell(...spot);
      if (cell.plate || cell.rail || cell.portal || standHeight(w, s.openGates, ...spot) === null)
        bad.push(`${seed} ${realm}: Feld ${key(spot)}`);
      const wake = w.homes[realm].wake.find((p) => standHeight(w, s.openGates, ...p) !== null);
      if (wake && !pathOf(w, s.openGates, wake, spot, 200)) bad.push(`${seed} ${realm}: nicht erreichbar`);
    }
    expect(bad).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: folgt vom Grottenbett bis in die Bucht des Wolkentors, bleibt nie auf Platte oder Gleis stehen',
    (seed) => {
      const w = worldFor(seed);
      const gate = w.gates.get('wolken')!;
      // ein Feld der Bucht neben der Torplatte, auf dem man stehen kann (dort wartet die Figur am Ende)
      const goal = [plateRow(gate, BESIDE + 1), plateRow(gate, -BESIDE - 1), ...bay(gate)].find(
        (p) => standHeight(w, ['eis', 'hoehle'], ...p) !== null && !w.cell(...p).plate,
      )!;
      let s = awake(w, 'hoehle', withBett({ fahrt: { wolken: { stage: 'bereit' } } }, 'hoehle'));
      s = run(s, w, ticks(2)).s;
      expect(glitzi(s), `Seed ${seed}: liegt mit Sattel am Kissen`).toBeUndefined();
      const path = pathOf(w, s.openGates, [s.player.x, s.player.y], goal, 200000);
      expect(path, `Seed ${seed}: Weg`).not.toBeNull();
      const bad: string[] = [];
      let [jumps, n] = [0, 0];
      for (const [x, y] of path!.slice(1)) {
        const on = glitzi(s);
        if (!on) {
          // er liegt noch am Kissen; weiter als `STAY` weg steht er auf und flattert hinterher
          s = run({ ...s, player: { ...s.player, x, y } }, w, [TICK]).s;
          continue;
        }
        if (on.x === x && on.y === y) {
          // in Glitzi hineingelaufen: Er tauscht den Platz (wie im Spiel)
          const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
            ([, [dx, dy]]) => s.player.x + dx === x && s.player.y + dy === y,
          )![0];
          s = run(s, w, [{ type: 'move', dir }]).s;
        }
        s = { ...s, player: { ...s.player, x, y } };
        for (let i = 0; i < 3; i++) {
          const before = glitzi(s)!;
          s = run(s, w, [TICK]).s;
          const d = glitzi(s);
          if (!d) {
            bad.push(`weg bei ${key([x, y])}`);
            break;
          }
          if (cheb(before, d) > 1) {
            jumps++;
            bad.push(`gesprungen ${key([before.x, before.y])} > ${key([d.x, d.y])}, Figur ${key([x, y])}`);
          }
          if (d.x === s.player.x && d.y === s.player.y) bad.push(`auf der Figur ${key([d.x, d.y])}`);
        }
        if (++n % 12) continue;
        // die Figur bleibt stehen: Glitzi bleibt nie auf Torplatte, Gleis oder Plattform stehen (es sei denn, er kommt zu
        // keinem Feld dafür nah bei ihr, ohne an ihr vorbei zu müssen oder nur auf einem Umweg: Sie steht mitten in einem
        // Einschnitt oder auf einem Damm des Gleises, dann schwebt er bei ihr)
        s = run(s, w, ticks(20)).s;
        const d = glitzi(s)!;
        const c = w.cell(d.x, d.y);
        if ((c.plate || c.rail || c.portal) && roomFor(w, s, d))
          bad.push(`steht auf ${c.plate ? 'Platte' : c.rail ? 'Gleis' : 'Plattform'} ${key([d.x, d.y])}`);
      }
      s = run(s, w, ticks(20)).s;
      const d = glitzi(s)!;
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(jumps, `Seed ${seed}: so oft gleich wieder neben ihr`).toBe(0);
      expect(cheb(d, s.player), `Seed ${seed}`).toBeLessThanOrEqual(FOLLOW);
      expect(w.realm(d.x, d.y), `Seed ${seed}`).toBe('lichtung');
    },
  );

  it('wartet die Figur, pustet er höchstens alle 20 s einen Glitzerpuff (am Kissen und folgend); in den wachen gelaufen, tauscht er den Platz', () => {
    const w = worldFor(1);
    const s0 = run(
      awake(w, 'lichtung', withBett({ fahrt: { wolken: { stage: 'bereit' } } }, 'lichtung')),
      w,
      ticks(2),
    ).s;
    for (const s of [s0, gone(s0, w)]) {
      const waited = run(s, w, ticks(PUFF_EVERY * 2 + 5));
      const calls = heralds(waited.events).filter((w) => w === 'call').length;
      expect(calls).toBeGreaterThanOrEqual(1);
      expect(calls).toBeLessThanOrEqual(3);
    }
    const waited = run(gone(s0, w), w, ticks(30));
    const near = besideGlitzi(waited.s, w)!;
    const d = glitzi(near)!;
    const swapped = run(near, w, [{ type: 'move', dir: near.player.dir }]).s;
    expect([swapped.player.x, swapped.player.y]).toEqual([d.x, d.y]);
    expect([glitzi(swapped)!.x, glitzi(swapped)!.y]).toEqual([near.player.x, near.player.y]);
  });

  it('Antippen weckt ihn wie Hineinlaufen, aus mehr als vier Feldern nichts', () => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'lichtung'), w);
    const s = run(night.s, w, [{ type: 'move', dir: 's' }, TICK]).s;
    const d = glitzi(s)!;
    const far = { ...s, player: { ...s.player, x: d.x + 6, y: d.y } };
    const events: GameEvent[] = [];
    expect(dracheMeet(far, w, { dir: 's', tap: true, who: DRACHE }, events)).toBe(true);
    expect(events).toEqual([]);
    const tapped = run(s, w, [{ type: 'move', dir: 's', tap: true, who: DRACHE }]);
    expect(stageOf(tapped.s.packs, 'wolken')).toBe('bereit');
  });
});

/** Gäbe es für Glitzi (bei `d`) ein Feld zum Bleiben nah bei der Figur, ohne an ihr vorbei und ohne großen Umweg? */
function roomFor(w: World, s: State, d: { x: number; y: number }): boolean {
  const direct = pathOf(w, s.openGates, [d.x, d.y], [s.player.x, s.player.y], 400, { x: NaN, y: NaN });
  return cellsAround(w, s, FOLLOW).some(([a, b]) => {
    const e = w.cell(a, b);
    if (e.plate || e.rail || e.portal || standHeight(w, s.openGates, a, b) === null) return false;
    const way = pathOf(w, s.openGates, [d.x, d.y], [a, b], 400, s.player);
    return !!way && (!direct || way.length <= direct.length + FOLLOW);
  });
}

/** Felder höchstens `r` (Schachbrett) um die Figur, ohne ihr eigenes, mit Weg zu ihr über höchstens `r` Schritte */
function cellsAround(w: World, s: State, r: number): Point[] {
  const out: Point[] = [];
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const p: Point = [s.player.x + dx, s.player.y + dy];
      if ((dx || dy) && pathOf(w, s.openGates, p, [s.player.x, s.player.y], 4 * r * r)) out.push(p);
    }
  return out;
}

/**
 * Weg zu Fuß (A* über `canStep`, Abstand Manhattan, also kürzester Weg), höchstens `limit` besuchte Felder; null ohne
 * Weg. `past`: an diesem Feld kommt der Weg nicht vorbei (die Figur); ohne `past` meidet er Torplatten
 */
function pathOf(
  w: World,
  open: readonly string[],
  from: Point,
  to: Point,
  limit: number,
  past?: { x: number; y: number },
): Point[] | null {
  const h = ([x, y]: Point) => Math.abs(x - to[0]) + Math.abs(y - to[1]);
  const prev = new Map<string, string | null>([[key(from), null]]);
  const cost = new Map<string, number>([[key(from), 0]]);
  const heap: [number, Point][] = [[h(from), from]];
  const push = (e: [number, Point]) => {
    heap.push(e);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (heap[p]![0] <= heap[i]![0]) break;
      [heap[p], heap[i]] = [heap[i]!, heap[p]!];
      i = p;
    }
  };
  const pop = (): [number, Point] => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const [l, r] = [2 * i + 1, 2 * i + 2];
        let m = i;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        i = m;
      }
    }
    return top;
  };
  for (let seen = 0; heap.length && seen < limit; seen++) {
    const [, at] = pop();
    const [x, y] = at;
    if (x === to[0] && y === to[1]) {
      const out: Point[] = [];
      for (let k: string | null = key(to); k; k = prev.get(k) ?? null) {
        const [a, b] = k.split(',').map(Number);
        out.unshift([a!, b!]);
      }
      return out;
    }
    const g = cost.get(key(at))! + 1;
    for (const [dx, dy] of Object.values(DIRS)) {
      const n: Point = [x + dx, y + dy];
      if (g >= (cost.get(key(n)) ?? Infinity) || !canStep(w, open as never, x, y, ...n)) continue;
      if ((past && n[0] === past.x && n[1] === past.y) || (!past && w.cell(...n).plate)) continue;
      cost.set(key(n), g);
      prev.set(key(n), key(at));
      push([g + h(n), n]);
    }
  }
  return null;
}

describe('Glitzerfeuer am Wolkentor', () => {
  /** Wach auf der Mitte der Torplatte vor dem Wolkentor, Glitzi bereit neben der Figur */
  function onPlate(w: World, packs: Record<string, unknown> = { fahrt: { wolken: { stage: 'bereit' } } }) {
    const gate = w.gates.get('wolken')!;
    let s = run(awake(w, 'lichtung', packs), w, ticks(2)).s;
    const [x, y] = plateRow(gate, 0);
    s = { ...s, player: { x, y, dir: 'n' }, still: 0 };
    return { s, gate };
  }

  it('Figur still auf der Platte: Glitzi landet daneben, pustet, das Tor ist offen und gespeichert, er bleibt als Begleiter', () => {
    const w = worldFor(1);
    const { s, gate } = onPlate(w);
    const lead = leadTicks(lageOf(gate.out));
    const start = run(s, w, ticks(OPEN_TICKS));
    expect(start.s.heave).toEqual({ gate: GATE, n: 0, at: start.s.tick + lead });
    const d = glitzi(start.s)!;
    expect(inBay(gate, d.x, d.y)).toBe(true);
    expect(w.cell(d.x, d.y).plate).toBeUndefined();
    expect(heralds(start.events)).toEqual(['arrive']);
    const fire = run(start.s, w, ticks(lead + OPEN));
    expect(fire.s.openGates).toContain('wolken');
    expect(stageOf(fire.s.packs, 'wolken')).toBe('offen');
    expect(fire.events.filter((e) => e.type === 'gate')).toEqual([{ type: 'gate', id: 'wolken', at: 0 }]);
    const steps = fire.events.flatMap((e) => (e.type === 'herald' && e.what === 'glitter' ? [e.n] : []));
    expect(steps).toEqual([0, 1, 2, 3]);
    const end = run(fire.s, w, ticks(HEAVE_END));
    expect(end.s.heave).toBeUndefined();
    expect(glitzi(end.s)).toBeDefined();
    expect(heralds(end.events)).toContain('board');
    const after = run(end.s, w, ticks(5)).s;
    expect(glitzi(after)).toMatchObject({ buddy: true, solo: true }); // Begleiter ohne Sattel (#33)
    expect(glitzi(after)!.nap).toBeUndefined();
  });

  it('jede Taste lässt hüpfen, Glitzi pustet höchstens alle 1,5 s ein Extra-Wölkchen; kein Fehlerton, keine Zeitgrenze', () => {
    const w = worldFor(1);
    const { s } = onPlate(w);
    const started = run(s, w, ticks(OPEN_TICKS)).s;
    const presses = run(started, w, [
      ...Array.from({ length: 10 }, (): Cmd => ({ type: 'move', dir: 'n', fresh: true })),
    ]);
    expect(presses.events.filter((e) => e.type === 'hop')).toHaveLength(10);
    const puffs = presses.events.filter((e) => e.type === 'herald' && e.what === 'glitter' && e.n === 4);
    expect(puffs).toHaveLength(1); // ohne Takte dazwischen nur einmal
    expect([presses.s.player.x, presses.s.player.y]).toEqual([started.player.x, started.player.y]);
    const later = run(presses.s, w, [...ticks(PUFF_GAP), { type: 'move', dir: 'n', fresh: true }]);
    expect(later.events.filter((e) => e.type === 'herald' && e.what === 'glitter' && e.n === 4)).toHaveLength(1);
  });

  it('ohne bereiten Glitzi kein Glitzerfeuer: Die Torplatte zeigt, was fehlt (Art, dann Glitzi), ohne Schalter das Zeichen', () => {
    const w = worldFor(1);
    for (const packs of [
      {},
      { fahrt: { wolken: { stage: 'faellig' } } },
      { fahrt: { wolken: { stage: 'bereit', schlaeft: true } } },
    ]) {
      const { s } = onPlate(w, packs);
      const r = run(s, w, ticks(20));
      expect(r.s.heave).toBeUndefined();
      expect(nope(r.s, w, -1e9)).toBe('wolken');
      expect(lacks(r.s, 'wolken')).toBe('drache');
    }
    const cave = REGIONS.find((r) => r.id === 'hoehle')!.animals[2]!.species;
    expect(
      lacks(
        { openGates: [...OPEN_GATES], met: ALL_MET.filter((id) => id !== animalId('hoehle', cave)), packs: {} },
        'wolken',
      ),
    ).toBe(cave);
    expect(
      lacks({ openGates: [...OPEN_GATES], met: ALL_MET, packs: { fahrt: { wolken: { stage: 'bereit' } } } }, 'wolken'),
    ).toBeUndefined();
    expect(lacks({ openGates: [...OPEN_GATES], met: ALL_MET, packs: {} }, 'hoehle')).toBeUndefined();
    expect(lacks({ openGates: ['eis'], met: ALL_MET, packs: {} }, 'wolken')).toBeUndefined(); // vor der Höhlenwelt
  });

  it('Öffnungsgrad: bis zum Niesen kaum, dann bis ganz offen; bei reduzierter Bewegung erst beim Öffnen', () => {
    const at = 100;
    const ajar = (t: number, n: number, reduced = false) =>
      glitterAjar({ tick: at + t, heave: { gate: GATE, n, at } }, reduced)?.[1];
    expect(ajar(-5, 0)).toBe(0.01);
    expect(ajar(FIRE, 2)).toBe(0.01);
    expect(ajar(SNEEZE + 5, 2)).toBeCloseTo(0.2);
    expect(ajar(OPEN, 2)).toBe(1);
    const grades = Array.from({ length: OPEN }, (_, t) => ajar(t, 2)!);
    expect(grades.every((g, i) => i === 0 || g >= grades[i - 1]!)).toBe(true);
    expect(ajar(SNEEZE + 10, 2, true)).toBe(0.01);
    expect(ajar(0, 3, true)).toBe(1);
    expect(glitterAjar({ tick: 5, heave: { gate: 'hoehle', n: 0, at: 0 } }, false)).toBeNull();
  });
});

describe('Bild, Ton und Spielstand', () => {
  it('Töne in der C-Pentatonik, Funken ohne Rot und ohne Aktionsgold; Glitzi antwortet nur auf seine', () => {
    const PENTA = new Set([0, 2, 4, 7, 9]);
    const semis = (f: number) => ((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12;
    const bad: string[] = [];
    const whats = ['appear', 'nap', 'snore', 'wake', 'call', 'arrive', 'board', 'glitter'] as const;
    for (const what of whats)
      for (const n of what === 'glitter' ? [0, 1, 2, 3, 4] : [0]) {
        const e = { type: 'herald', what, id: DRACHE, x: 0, y: 0, n } as const;
        const fx = dracheFx(e);
        if (!fx) bad.push(`${what}: still`);
        for (const [f] of fx?.score ?? []) if (!PENTA.has(semis(f))) bad.push(`${what} ${n}: ${f} Hz`);
      }
    expect(bad).toEqual([]);
    expect(dracheFx({ type: 'herald', what: 'call', id: animalId('hoehle', 'tok'), x: 0, y: 0 })).toBeUndefined();
    for (const c of SPARKS) expect(c.toLowerCase()).not.toMatch(/^#(ffd45a|e8504a)$/);
  });

  it('kein neues Format: alte Stände ohne Eintrag gelten als „noch nicht da“, kaputte Einträge fallen weg', () => {
    expect(VERSION).toBe(5);
    expect(rideOf({}).wolken).toBeUndefined();
    expect(bettOf({})).toBeUndefined();
    expect(rideOf({ fahrt: { wolken: { stage: 'kaputt' } } }).wolken).toBeUndefined();
    expect(rideOf({ fahrt: { wolken: 'faellig' } }).wolken).toBeUndefined();
    expect(rideOf({ fahrt: { wolken: { stage: 'faellig', schlaeft: 'ja' } } }).wolken).toEqual({ stage: 'faellig' });
    expect(bettOf({ wolken: { bett: 'mond' } })).toBeUndefined();
    expect(bettOf({ wolken: 'eis' })).toBeUndefined();
    expect(bettOf({ wolken: { bett: 'eis', gast: 2 } })).toBe('eis');
    expect(withBett({ wolken: 'kaputt', eis: { x: 1 } }, 'hoehle')).toEqual({
      wolken: { bett: 'hoehle' },
      eis: { x: 1 },
    });
    expect(withBett({ wolken: { gast: 2 } }, 'eis')).toEqual({ wolken: { gast: 2, bett: 'eis' } });
    // ein kaputter Eintrag stört das Spiel nicht: Er kommt beim nächsten Einschlafen ganz normal
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'lichtung', { fahrt: { wolken: { stage: 'kaputt' } }, wolken: 7 }), w);
    expect(rideOf(night.s.packs).wolken).toEqual({ stage: 'faellig' });
    expect(bettOf(night.s.packs)).toBe('lichtung');
  });
});
