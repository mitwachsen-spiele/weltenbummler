// Das Besondere des Pilzwalds (#298 PZ13, Plan docs/games/pilzwelt.md, Konzept „Pilzwelt öffnen“, Variante A): der
// Rückblick auf dem Weltenpilz (nur durch Gehen: an jeder Kehre der nächste Fleck in der Reihe der Reise mit dem Ton
// seiner Torplatte, oben alle übrigen, danach still an), das Fest auf der Lichtung (fällig beim Einschlafen, wenn das
// Pilztor offen und jede Art getroffen ist; am Morgen holt Glitzi das Kind aus jedem Bett zur Lichtung; die Boten sitzen
// auf ihren Blumenplätzen und winken, wenn das Kind kommt; Glitzi hängt die Wimpelkette auf; am Abend gehen die Boten
// heim; genau einmal), die Wimpelkette für immer (nachts glimmend) und die Reise-Geschichte (einmal beim Einschlafen am
// Lichtungsbett, vor den Fahrzeugen). Spielstand ohne neues Format, Farben ohne Gold, Ruhe ohne Ton im Leerlauf. Hier im
// Kern, weil es mehrere Pakete zusammen prüft (die Modelle der Boten bringen ihre Welten mit). Muster:
// mitwachsen-schnirkel-bote.test.ts.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, SPECIES, animalId, type GateId, type RegionId } from '../../data/games/mitwachsen';
import { CARRIER, MEADOW_FLOWERS } from '../../data/games/mitwachsen-abbau';
import { tryLive, withoutLive } from '../../data/games/mitwachsen-live';
import { GOLD } from '../../data/games/mitwachsen-portals';
import { STORIES } from '../../data/games/mitwachsen-stories';
import { FLECKEN } from '../../data/games/worlds/pilze/mitwachsen-pilze';
import { DIRS, type Dir, type Part } from '../../lib/games/front';
import { bedtime, BEDTIME } from './mitwachsen-bedtime';
import { addModels } from './mitwachsen-packs';
import { PILZORT_SIGHT } from './mitwachsen-pilzort-sight';
import type { RideAt, RideBody } from './mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { canStep, standHeight, type World } from './mitwachsen-world';
import { plateTones } from './sfx';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  EIS_PACK,
  HOEHLE_PACK,
  FAHRT_PACK,
  GRUBE_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import {
  FEST_BOTEN,
  FEST_RULES,
  HEIM_GAP,
  KETTE_AFTER,
  RUECKBLICK_SIGHT,
  SEAT_RING,
  WINK_NEAR,
  festOf,
  festWanted,
  fleckSpots,
  forgetFest,
  onHut,
  onRampe,
  rampeFoot,
  rueckblickOf,
  rueckblickStep,
  ringPick,
  scene,
  seatsOf,
  withFest,
  withRueckblick,
} from './worlds/pilze/mitwachsen-pilze-fest';
import {
  BOGEN,
  HEIM,
  KETTE_GAP,
  WIMPEL_BILD,
  botenBodies,
  festBodies,
  festScore,
  ketteAt,
  ketteBodies,
  rueckblickBodies,
} from './worlds/pilze/mitwachsen-pilze-fest-look';
import { festGoodNight, reiseNote, reiseScore } from './worlds/pilze/mitwachsen-pilze-reise-look';
import { GLOW_HALOS } from './worlds/pilze/mitwachsen-pilze-licht-look';
import { weltenpilzOf } from './worlds/pilze/mitwachsen-weltenpilz';

const RULES = [
  EIS_PACK,
  HOEHLE_PACK,
  WOLKEN_PACK,
  FAHRT_PACK,
  LAVA_PACK,
  WALD_PACK,
  SAND_PACK,
  WASSER_PACK,
  PILZE_PACK,
];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };

beforeAll(() => {
  for (const id of ['lava', 'wald', 'sand', 'wasser', 'pilze'] as const) tryLive(id);
  // die Modelle der Boten aus den Paketen aller Welten (Tok kommt mit der Bahn), wie der Entwickler-Schalter sie lädt
  for (const p of new Set([...PACKS, BAHN_PACK, GRUBE_PACK, ...RULES])) {
    const pk = p as { models?: Record<string, readonly Part[]>; roosts?: never; outlines?: never; curls?: never };
    addModels(pk.models, pk.roosts, {}, pk.outlines, pk.curls);
  }
});
afterAll(() => {
  for (const id of ['pilze', 'wasser', 'sand', 'wald', 'lava'] as const) tryLive(id, false);
  forgetWorlds();
});
beforeEach(() => forgetFest());

/** Welt eines Seeds mit allen Paketen wie im Spiel samt Pilzwald */
const worldFor = (seed: number): World =>
  worldOf(
    seed,
    [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK],
    { ...DUG, ...BUILT },
  );

const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
const ALL_GATES = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
/** Alle Boten haben geöffnet, Glitzi ist Begleiter am Lichtungsbett, Schnirkel pendelt */
const OPENED: Record<string, unknown> = {
  fahrt: { wolken: { stage: 'offen' } },
  wolken: { bett: 'lichtung' },
  lava: { punkt: { stage: 'offen' } },
  wald: { specht: { stage: 'offen' } },
  sand: { erdmaennchen: { stage: 'offen' } },
  wasser: { otter: { stage: 'offen' } },
  pilze: { bote: { stage: 'offen' } },
};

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
const orte = (events: readonly GameEvent[], ort?: string) =>
  events.flatMap((e) => (e.type === 'pilzort' && (!ort || e.ort === ort) ? [e] : []));

/** Wach neben dem Bett der Gegend `realm`, alle Arten getroffen, alle Tore offen */
function awake(w: World, realm: RegionId, packs: Record<string, unknown> = {}, met = ALL_MET): State {
  const s0 = initialState(w, { openGates: [...ALL_GATES], met: [...met], packs: { ...OPENED, ...packs } });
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
const wake = (s: State, w: World) => run({ ...s, late: false }, w, [{ type: 'move', dir: 's' }, ...ticks(2)]);

/** Weg (Richtungen) von der Figur zu einem Feld, das `goal` erfüllt, über Schritte wie im Spiel (Breitensuche) */
function pathTo(
  s: State,
  w: World,
  goal: (x: number, y: number) => boolean,
  blocked: ReadonlySet<string> = new Set(),
  limit = 4000,
): Dir[] | null {
  const k = (x: number, y: number) => `${x},${y}`;
  const from = new Map<string, [string, Dir] | null>([[k(s.player.x, s.player.y), null]]);
  const queue: [number, number][] = [[s.player.x, s.player.y]];
  for (let i = 0; i < queue.length && i < limit; i++) {
    const [x, y] = queue[i]!;
    if (goal(x, y)) {
      const out: Dir[] = [];
      let at = k(x, y);
      for (let p = from.get(at); p; p = from.get(at)) [at, out[out.length]] = [p[0], p[1]];
      return out.reverse();
    }
    for (const [d, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
      const [nx, ny] = [x + dx, y + dy];
      if (from.has(k(nx, ny)) || blocked.has(k(nx, ny)) || standHeight(w, s.openGates, nx, ny) === null) continue;
      if (!canStep(w, s.openGates, x, y, nx, ny) || w.cell(nx, ny).h < w.cell(x, y).h - 1) continue;
      from.set(k(nx, ny), [k(x, y), d]);
      queue.push([nx, ny]);
    }
  }
  return null;
}
/** Gehen (je Richtung ein frischer Druck und ein paar Takte, bis die Figur da ist) */
function walk(s: State, w: World, dirs: readonly Dir[]): Run {
  const all: GameEvent[] = [];
  let cur = s;
  for (const dir of dirs) {
    const r = run(cur, w, [{ type: 'move', dir, fresh: true }, ...ticks(3)]);
    cur = r.s;
    all.push(...r.events);
  }
  return { s: cur, events: all };
}
/**
 * Zu einem Feld gehen, das `goal` erfüllt, Schritt für Schritt wie im Spiel: Steht etwas im Weg (ein Tier, ein Pilzchen),
 * wird der Weg neu gesucht; null, wenn es keinen gibt
 */
function walkTo(s: State, w: World, goal: (x: number, y: number) => boolean): Run | null {
  const blocked = new Set<string>();
  const all: GameEvent[] = [];
  let cur = s;
  for (let i = 0; i < 400 && !goal(cur.player.x, cur.player.y); i++) {
    const dirs = pathTo(cur, w, goal, blocked);
    if (!dirs?.length) return null;
    const [dx, dy] = DIRS[dirs[0]!];
    const r = walk(cur, w, [dirs[0]!]);
    all.push(...r.events);
    if (r.s.player.x === cur.player.x && r.s.player.y === cur.player.y) {
      // nur gedreht: noch ein Druck; steht sie dann noch, ist das Feld zu
      const again = walk(r.s, w, [dirs[0]!]);
      all.push(...again.events);
      if (again.s.player.x === cur.player.x && again.s.player.y === cur.player.y)
        blocked.add(`${cur.player.x + dx},${cur.player.y + dy}`);
      cur = again.s;
    } else cur = r.s;
  }
  return goal(cur.player.x, cur.player.y) ? { s: cur, events: all } : null;
}

const colorsOf = (bodies: readonly RideBody[]) => bodies.flatMap((b) => b.parts.flatMap((p) => [p[6], p[7] ?? p[6]]));
const GOLDS: readonly string[] = [GOLD.top, GOLD.side, GOLD.light];
const noGold = (colors: readonly (string | null)[]) => colors.every((c) => !c || !GOLDS.includes(c.toLowerCase()));

describe('Spielstand des Besonderen (#298 PZ13)', () => {
  it('Rückblick 0 … 8, Fest mit Stufe, Kette und Erzählt; Kaputtes fällt weg, andere Felder bleiben', () => {
    expect(rueckblickOf({})).toBe(0);
    expect(rueckblickOf({ pilze: { rueckblick: 'drei' } })).toBe(0);
    expect(rueckblickOf({ pilze: { rueckblick: 12 } })).toBe(8);
    const p = withRueckblick({ pilze: { trog: 1 }, sand: { x: 1 } }, 3);
    expect(p).toEqual({ pilze: { trog: 1, rueckblick: 3 }, sand: { x: 1 } });
    expect(festOf({})).toBeUndefined();
    expect(festOf({ pilze: { fest: { stage: 'party' } } })).toBeUndefined();
    expect(festOf({ pilze: { fest: { stage: 'tag', kette: 'ja' } } })).toEqual({ stage: 'tag' });
    const f = withFest({ pilze: { bote: { stage: 'offen' } } }, { stage: 'vorbei', kette: true, erzaehlt: true });
    expect(festOf(f)).toEqual({ stage: 'vorbei', kette: true, erzaehlt: true });
    expect((f.pilze as Record<string, unknown>).bote).toEqual({ stage: 'offen' });
  });
});

describe('Rückblick auf dem Weltenpilz (#298 PZ13)', () => {
  // erst nach dem Schalter bauen (`worldOf` merkt sich die Welt)
  let w: World;
  beforeAll(() => {
    w = worldOf(1, [PILZE_PACK]);
  });

  it('acht Flecken in der Welt, der Fuß der Rampe, Rampe und Hut erkannt', () => {
    expect(fleckSpots(w)).toHaveLength(8);
    const [foot] = rampeFoot(w);
    expect(foot).toBeDefined();
    expect(onRampe(w, ...foot!)).toBe(true);
    const pilz = weltenpilzOf(w)!;
    expect(pilz.cells.every(([x, y]) => onHut(w, x, y) && !onRampe(w, x, y))).toBe(true);
    expect(PILZORT_SIGHT.fleck).toBe(RUECKBLICK_SIGHT.id);
    expect(RUECKBLICK_SIGHT.cells(w, {} as never)).toEqual([foot]);
  });

  it('rundherum in Reihe (rein): jedes Ding auf einem späteren Platz, über den Anfang hinweg, Nachbarn mit Abstand', () => {
    // acht Plätze im Kreis, drei Dinge, die gern auf 7, 0 und 1 säßen: in Reihe, über den Anfang hinweg
    const want = [7, 0, 1];
    const far = (a: number, b: number) => Math.min((a - b + 8) % 8, (b - a + 8) % 8) >= 2;
    const ring = (a: number, b: number) => Math.min((a - b + 8) % 8, (b - a + 8) % 8);
    expect(
      ringPick(
        3,
        8,
        (g, c) => ring(c, want[g]!),
        () => true,
      ),
    ).toEqual([7, 0, 1]);
    expect(ringPick(3, 8, (g, c) => ring(c, want[g]!), far)).toEqual([6, 0, 2]);
    expect(ringPick(5, 8, () => 0, far)).toBeUndefined(); // passt nicht
    expect(ringPick(0, 8, () => 0, far)).toBeUndefined();
  });

  it.each([1, 2, 5, 16])(
    'Seed %i: nur durch Gehen: die Rampe hinauf je Kehre der nächste Fleck in der Reihe der Reise, oben alle übrigen; danach still',
    (seed) => {
      const w = worldOf(seed, [PILZE_PACK]);
      let s = awake(w, 'pilze', {}, ALL_MET);
      // Takte allein tun nichts
      const idle = run(s, w, ticks(50));
      expect(orte(idle.events)).toEqual([]);
      const [foot] = rampeFoot(w);
      let r = walkTo(s, w, (x, y) => x === foot![0] && y === foot![1])!;
      expect(r, 'Weg zum Fuß der Rampe').not.toBeNull();
      s = r.s;
      const top = walkTo(s, w, (x, y) => w.cell(x, y).h === 6 && onHut(w, x, y))!;
      expect(top, 'Weg auf die Kuppe').not.toBeNull();
      const events = [...r.events, ...top.events];
      const flecken = orte(events, 'fleck').map((e) => e.n);
      const oben = orte(events, 'oben');
      expect(oben).toHaveLength(1);
      // die Flecken der Rampe in der Reihe, dann oben die übrigen bis zum Pilzwald
      expect(flecken).toEqual(flecken.map((_, i) => i));
      expect(flecken.length).toBeGreaterThanOrEqual(5);
      expect(oben[0]!.n).toBe(flecken.length);
      expect(rueckblickOf(top.s.packs)).toBe(8);
      // nur einmal: wieder hinab und hinauf, kein Ton
      s = top.s;
      r = walkTo(s, w, (x, y) => w.cell(x, y).region === 'pilze' && w.cell(x, y).h === 1 && !onRampe(w, x, y))!;
      const second = walkTo(r.s, w, (x, y) => onHut(w, x, y))!;
      expect(orte([...r.events, ...second.events], 'fleck')).toEqual([]);
      expect(orte([...r.events, ...second.events], 'oben')).toEqual([]);
    },
  );

  it('rein: auf der Rampe nur der nächste Fleck in seiner Kehre, auf dem Hut `oben`, sonst nichts', () => {
    const pilz = weltenpilzOf(w)!;
    const [foot] = rampeFoot(w);
    expect(rueckblickStep(w, 0, ...foot!)).toEqual({ what: 'fleck', n: 0 });
    expect(rueckblickStep(w, 1, ...foot!)).toBeUndefined(); // der zweite liegt eine Kehre weiter
    const [hx, hy] = pilz.cells[0]!;
    expect(rueckblickStep(w, 3, hx, hy)).toEqual({ what: 'oben', n: 3 });
    expect(rueckblickStep(w, 8, hx, hy)).toBeUndefined();
    const bed = w.homes.pilze.bed;
    expect(rueckblickStep(w, 0, bed[0], bed[1] + 1)).toBeUndefined();
  });

  it('Bild: leuchtende Flecken in der Farbe ihrer Welt, beim Aufleuchten mit Schein; oben Bogen und Sporen, reduziert nicht', () => {
    const s0 = awake(w, 'pilze');
    const pilz = weltenpilzOf(w)!;
    const s = { ...s0, player: { ...s0.player, x: Math.floor(pilz.mid[0]), y: Math.floor(pilz.mid[1]) - 7 } };
    expect(rueckblickBodies({ ...s, packs: withRueckblick(s.packs, 0) }, w, AT)).toEqual([]);
    const lit = { ...s, packs: withRueckblick(s.packs, 3) };
    const bodies = rueckblickBodies(lit, w, AT);
    expect(bodies.map((b) => b.id)).toEqual(['pilze:fleck:0', 'pilze:fleck:1', 'pilze:fleck:2']);
    bodies.forEach((b, i) => expect(b.parts[0]![6]).toBe(MEADOW_FLOWERS[FLECKEN[i]!][0]));
    expect(bodies.every((b) => b.shadowless && !b.parts.some((p) => p[9]?.halo))).toBe(true); // nach dem Laden: einfach an
    scene.fleck.set(2, s.tick);
    expect(rueckblickBodies(lit, w, AT)[2]!.parts.some((p) => p[9]?.halo)).toBe(true);
    // oben: alle acht, Glitzi im Bogen mit Glitzer, Sporen
    const all = { ...s, packs: withRueckblick(s.packs, 8) };
    scene.oben = s.tick - 10;
    const oben = rueckblickBodies(all, w, AT);
    expect(oben.filter((b) => b.id.startsWith('pilze:fleck:'))).toHaveLength(8);
    expect(oben.some((b) => b.id.startsWith('pilze:glitzer:'))).toBe(true);
    expect(oben.some((b) => b.id.startsWith('pilze:oben:spore:'))).toBe(true);
    const still = rueckblickBodies(all, w, { ...AT, reduced: true });
    expect(still.every((b) => b.id.startsWith('pilze:fleck:'))).toBe(true);
    expect(noGold(colorsOf(oben))).toBe(true);
  });

  it('Glitzi fliegt den Bogen selbst: genau ein Glitzi im Bild, der Begleiter neben dem Kind so lange nicht (`aside`)', () => {
    const s0 = awake(w, 'pilze');
    const pilz = weltenpilzOf(w)!;
    const [px, py] = [Math.floor(pilz.mid[0]), Math.floor(pilz.mid[1]) - 7];
    const pal = { ...s0.animals[0]!, id: animalId('wolken', 'drache'), species: 'drache' as const, x: px + 1, y: py };
    const s = {
      ...s0,
      player: { ...s0.player, x: px, y: py },
      animals: [...s0.animals.filter((a) => a.species !== 'drache'), pal],
      packs: withRueckblick(s0.packs, 8),
    };
    scene.oben = s.tick - 10;
    const glitzis = (b: readonly RideBody[]) => b.filter((x) => x.parts === SPECIES.drache.parts);
    expect(SPECIES.drache.parts.length).toBeGreaterThan(0);
    expect(glitzis(festBodies(s, w, AT)).map((b) => b.id)).toEqual(['pilze:bogen:glitzi']);
    const aside = (x: State, ww: World, still: boolean) => PILZE_PACK.view!.aside!(x, ww, still);
    expect(aside(s, w, false)).toEqual([pal.id]);
    expect(aside(s, w, true)).toEqual([]); // reduziert: kein Bogen, er bleibt beim Kind
    expect(glitzis(festBodies(s, w, { ...AT, reduced: true }))).toEqual([]);
    const after = { ...s, tick: scene.oben + BOGEN.ticks + 1 };
    expect(aside(after, w, false)).toEqual([]);
    expect(glitzis(festBodies(after, w, AT))).toEqual([]);
  });

  it('Ton: je Fleck der Klang der Torplatte seiner Welt; oben die übrigen nacheinander; der stille Ruf ohne Ton', () => {
    expect(festScore({ type: 'pilzort', x: 0, y: 0, ort: 'fleck', n: 3 })).toEqual(plateTones('lava', 0));
    expect(festScore({ type: 'pilzort', x: 0, y: 0, ort: 'fleck', n: -1 })).toEqual([]);
    const oben = festScore({ type: 'pilzort', x: 0, y: 0, ort: 'oben', n: 5 })!;
    expect(oben).toHaveLength(3);
    expect(oben.map((t) => t[5])).toEqual([...oben.map((t) => t[5])].sort((a, b) => a - b));
    expect(festScore({ type: 'pilzort', x: 0, y: 0, ort: 'hut', n: 1 })).toBeUndefined();
  });
});

describe('Fest auf der Lichtung (#298 PZ13)', () => {
  let w: World;
  beforeAll(() => {
    w = worldFor(1);
  });

  it('fällig beim Einschlafen nur mit offenem Pilztor und jeder Art getroffen, genau einmal', () => {
    const unmet = ALL_MET.filter((id) => id !== animalId('pilze', 'huetchen'));
    expect(festWanted({ openGates: [...ALL_GATES], met: unmet, packs: {} })).toBe(false);
    expect(festWanted({ openGates: ALL_GATES.filter((g) => g !== 'pilze'), met: ALL_MET, packs: {} })).toBe(false);
    expect(festWanted({ openGates: [...ALL_GATES], met: ALL_MET, packs: {} })).toBe(true);
    const night = sleepThere(awake(w, 'lichtung', {}, unmet), w);
    expect(festOf(night.s.packs)).toBeUndefined();
    const due = sleepThere(awake(w, 'lichtung'), w);
    expect(festOf(due.s.packs)).toEqual({ stage: 'faellig' });
    expect(festWanted({ ...due.s, packs: withFest(due.s.packs, { stage: 'vorbei' }) })).toBe(false);
  });

  it.each([1, 2, 5, 16])(
    'Seed %i: sieben Plätze im Kreis nah um das Lichtungsbett, frei, auseinander, keiner winkt schon beim Aufwachen',
    (seed) => {
      const ws = worldFor(seed);
      const home = ws.homes.lichtung;
      const [bx, by] = home.bed;
      const seats = seatsOf(ws);
      expect(seats.map((x) => x.gate)).toEqual(FEST_BOTEN);
      for (const { gate, at } of seats) {
        const [x, y] = at;
        const d = Math.max(Math.abs(x - bx), Math.abs(y - by));
        expect(d).toBeGreaterThanOrEqual(SEAT_RING.near);
        expect(d).toBeLessThanOrEqual(5); // im Blick beim Aufwachen, 2D und 3D
        const c = ws.cell(x, y);
        expect(c.region).toBe('lichtung');
        expect(c.solid || !!c.roof || !!c.portal || !!c.plate).toBe(false);
        for (const [dx, dy] of [
          [-1, -1],
          [0, -1],
          [1, -1],
          [-1, 0],
          [1, 0],
          [-1, 1],
          [0, 1],
          [1, 1],
        ] as const)
          expect(ws.cell(x + dx, y + dy).solid).toBeFalsy(); // nichts Festes daneben (Stein, Trog)
        // auf der Seite seines Portals (weniger als eine Dritteldrehung daneben: Wessen Portal hinter dem Hut liegt, rückt
        // zur Seite)
        const home2 = ws.portals.get(gate)!.home;
        const off = Math.abs(
          ((Math.atan2(y - by, x - bx) - Math.atan2(home2[1] - by, home2[0] - bx) + 3 * Math.PI) % (2 * Math.PI)) -
            Math.PI,
        );
        expect(off).toBeLessThan((2 * Math.PI) / 3);
        // vom Aufwachplatz aus winkt keiner gleich (erst, wenn das Kind zu ihm geht)
        for (const [wx, wy] of home.wake)
          expect(Math.max(Math.abs(x - wx), Math.abs(y - wy))).toBeGreaterThan(WINK_NEAR);
      }
      // rundherum in derselben Reihe wie die Portale
      const turn = (p: readonly [number, number]) => (Math.atan2(p[1] - by, p[0] - bx) + 2 * Math.PI) % (2 * Math.PI);
      const order = (ps: (readonly [number, number])[]) =>
        ps
          .map((p, i) => [turn(p), i] as const)
          .sort((a, b) => a[0] - b[0])
          .map(([, i]) => FEST_BOTEN[i]);
      const bySeat = order(seats.map((x) => x.at));
      const byPortal = order(seats.map((x) => ws.portals.get(x.gate)!.home));
      const k = bySeat.indexOf(byPortal[0]);
      expect([...bySeat.slice(k), ...bySeat.slice(0, k)]).toEqual(byPortal);
      // die meisten auf dem inneren Ring
      expect(
        seats.filter(({ at }) => Math.max(Math.abs(at[0] - bx), Math.abs(at[1] - by)) === 4).length,
      ).toBeGreaterThanOrEqual(4);
      for (const a of seats)
        for (const b of seats)
          if (a !== b) expect(Math.max(Math.abs(a.at[0] - b.at[0]), Math.abs(a.at[1] - b.at[1]))).toBeGreaterThan(1);
    },
  );

  it.each(['pilze', 'wald', 'lichtung'] as const)(
    'am Morgen holt Glitzi das Kind aus dem Bett „%s“ zur Lichtung, das Fest ist da',
    (bett) => {
      const night = sleepThere(awake(w, bett), w);
      expect(festOf(night.s.packs)?.stage).toBe('faellig');
      const morning = wake(night.s, w);
      expect(w.cell(morning.s.player.x, morning.s.player.y).region).toBe('lichtung');
      expect(festOf(morning.s.packs)?.stage).toBe('tag');
      const fade = morning.events.filter((e) => e.type === 'inside');
      expect(fade).toHaveLength(bett === 'lichtung' ? 0 : 1);
    },
  );

  it('Glitzi hängt die Kette auf (einmal, die acht Töne der Torplatten), die Boten winken, wenn das Kind kommt', () => {
    const morning = wake(sleepThere(awake(w, 'pilze'), w).s, w);
    const hang = run(morning.s, w, ticks(KETTE_AFTER + 2));
    expect(orte(hang.events, 'kette')).toHaveLength(1);
    expect(festOf(hang.s.packs)?.kette).toBe(true);
    const score = festScore(orte(hang.events, 'kette')[0]!)!;
    expect(score).toHaveLength(8);
    // die Boten: auf den Plätzen der Portale um das Bett, jeder winkt einmal, wenn das Kind nah kommt
    const seats = seatsOf(w);
    expect(seats.map((x) => x.gate)).toEqual(FEST_BOTEN);
    // alle sieben Boten sind da, keiner fehlt (jedes Modell geladen, jeder Platz gefunden)
    const bodies = botenBodies(hang.s, w, AT);
    expect(bodies.map((b) => b.id)).toEqual(FEST_BOTEN.map((g) => `pilze:fest:${g}`));
    const seat = seats[0]!;
    const there = walkTo(
      hang.s,
      w,
      (x, y) => Math.max(Math.abs(x - seat.at[0]), Math.abs(y - seat.at[1])) <= WINK_NEAR,
    )!;
    const winks = orte(there.events, 'bote').filter((e) => e.n === FLECKEN.indexOf(seat.gate));
    expect(winks).toHaveLength(1);
    const tone = SPECIES[CARRIER[seat.gate]].tone;
    expect(festScore(winks[0]!)!.map((t) => t[0])).toEqual(tone.notes);
    // stehen bleiben: kein zweites Winken, kein Ton im Leerlauf
    const idle = run(there.s, w, ticks(200));
    expect(orte(idle.events)).toEqual([]);
  });

  it('am Abend gehen die Boten einer nach dem anderen heim; im Schlaf ist das Fest vorbei, der Stein erzählt einmal die Reise', () => {
    const morning = wake(sleepThere(awake(w, 'lichtung'), w).s, w);
    const day = run(morning.s, w, ticks(KETTE_AFTER + 2));
    const eve = run({ ...day.s, late: true }, w, ticks(1));
    expect(festOf(eve.s.packs)?.stage).toBe('abend');
    const n0 = botenBodies(eve.s, w, AT).length;
    const later = run(eve.s, w, ticks(HEIM_GAP * 2 + HEIM.gone));
    expect(botenBodies(later.s, w, AT).length).toBeLessThan(n0);
    const gone = run(later.s, w, ticks(HEIM_GAP * FEST_BOTEN.length + HEIM.gone));
    expect(botenBodies(gone.s, w, AT)).toEqual([]);
    // schlafen am Lichtungsbett: vorbei, erzählt, die Reise-Geschichte vor allen Fahrzeugen
    const atBed = walkTo(gone.s, w, (x, y) => w.homes.lichtung.wake.some(([a, b]) => a === x && b === y))!;
    const night = sleepThere(atBed.s, w, true);
    expect(festOf(night.s.packs)).toEqual({ stage: 'vorbei', kette: true, erzaehlt: true });
    const told = festGoodNight(night.s);
    expect(told?.first).toBe(true);
    expect(told!.score).toEqual(reiseScore());
    // Schnirkel steht in Sichtweite des Betts: Sie sagt nach der Geschichte gute Nacht und macht ihr Licht aus
    const nights = [PILZE_PACK.view!.goodNight!(night.s, w) ?? []].flat();
    expect(nights[0]).toEqual(told);
    expect(nights.map((g) => g.id)).toEqual([undefined, 'schnirkel']);
    expect(bedtime(nights).off.schnirkel).toBeDefined();
    const plan = bedtime([{ id: 'hoehle', score: [[880, 0.3, 'sine', 0.03, 1, 0]] }, told!]);
    expect(plan.tones[0]![5]).toBe(BEDTIME.from);
    expect(plan.tones).toHaveLength(STORIES.reise.melody.notes.length + 1);
    // die nächste Nacht: kein Fest, keine Geschichte
    const next = wake(night.s, w);
    expect(next.s.sleeping).toBe(false);
    const again = sleepThere(run(next.s, w, ticks(5)).s, w);
    expect(again.s.sleeping).toBe(true);
    expect(festOf(again.s.packs)).toEqual({ stage: 'vorbei', kette: true, erzaehlt: true });
    expect(festGoodNight(again.s)).toBeUndefined();
  });

  it('Reise-Geschichte: jeder Wimpel leuchtet zu seinem Ton, einer nach dem anderen', () => {
    const notes = Array.from({ length: 120 }, (_, t) => reiseNote(t)).filter((n) => n >= 0);
    expect([...new Set(notes)]).toEqual(FLECKEN.map((_, i) => i));
    expect(reiseNote(0)).toBe(-1);
  });
});

describe('Wimpelkette (#298 PZ13)', () => {
  let w: World;
  beforeAll(() => {
    w = worldFor(1);
  });

  it('hängt vom Rand des Huts am Riesenpilz hinab über das Bett, acht Wimpel in den Farben der Welten mit dem Bild ihrer Torplatte', () => {
    const points = ketteAt(w);
    const home = w.homes.lichtung;
    const [bx, by] = home.bed;
    expect(points).toHaveLength(8);
    const h = w.cell(bx, by).h;
    for (const p of points) {
      expect(p.x + 0.5).toBeGreaterThan(home.shelter.x0 - 0.3);
      expect(p.x + 0.5).toBeLessThan(home.shelter.x1 + 1.3);
      expect(p.z).toBeGreaterThan(h + 1.6); // über Kind und Bett
      expect(p.y + 0.5).toBeGreaterThan(home.shelter.y1 + 1); // vor dem Hut
      expect(p.y).toBeLessThan(by + 0.5);
    }
    // die Enden am Rand des Huts, hoch; die Mitte über dem Bett (höchstens ein Feld davon)
    for (const end of [points[0]!, points[7]!]) {
      expect(end.y + 0.5 - (home.shelter.y1 + 1)).toBeLessThan(1);
      expect(end.z).toBeGreaterThan(h + 2.8);
    }
    for (const mid of [points[3]!, points[4]!]) {
      expect(Math.hypot(mid.x - bx, mid.y - by)).toBeLessThanOrEqual(1);
      expect(mid.z).toBeLessThan(h + 2.2);
    }
    expect(Object.values(WIMPEL_BILD).map((b) => b.join('/')).length).toBe(
      new Set(Object.values(WIMPEL_BILD).map((b) => b.join('/'))).size,
    );
    const s = { ...awake(w, 'lichtung'), packs: withFest({ ...OPENED }, { stage: 'vorbei', kette: true }) };
    const day = ketteBodies(s, w, AT);
    expect(day).toHaveLength(8);
    day.forEach((b, i) => expect(b.parts.some((p) => p[6] === MEADOW_FLOWERS[FLECKEN[i] as GateId][0])).toBe(true));
    expect(day.some((b) => b.parts.some((p) => p[9]?.halo))).toBe(false);
    const night = ketteBodies(s, w, { ...AT, night: 1 });
    expect(night.every((b) => b.parts.some((p) => p[9]?.halo))).toBe(true); // nachts glimmt sie
    // Schein: höchstens einer je Wimpel und einer für das Glitzern, zusammen mit dem Leuchten der Hüte im Rahmen des Pakets
    const halos = night.flatMap((b) => b.parts.filter((p) => p[9]?.halo)).length;
    expect(halos + 1 + GLOW_HALOS).toBeLessThanOrEqual(48);
    expect(noGold(colorsOf([...day, ...night]))).toBe(true);
    // ohne Kette nichts
    expect(ketteBodies({ ...s, packs: OPENED }, w, AT)).toEqual([]);
  });

  it('beim Aufhängen kommt ein Wimpel nach dem anderen, Glitzern vorneweg; reduziert hängt sie gleich', () => {
    const s0 = awake(w, 'lichtung');
    const [bx, by] = w.homes.lichtung.bed;
    const glitzi = {
      ...s0.animals[0]!,
      id: animalId('wolken', 'drache'),
      species: 'drache' as const,
      x: bx + 2,
      y: by,
    };
    const s = {
      ...s0,
      animals: [...s0.animals.filter((a) => a.species !== 'drache'), glitzi],
      packs: withFest({ ...OPENED }, { stage: 'tag', kette: true }),
    };
    scene.kette = s.tick;
    expect(ketteBodies(s, w, AT).filter((b) => b.id.startsWith('pilze:wimpel:'))).toHaveLength(1);
    expect(ketteBodies(s, w, AT).some((b) => b.id === 'pilze:kette:glitzer')).toBe(true);
    // Glitzi selbst trägt die Kette vorneweg; der Begleiter neben dem Kind ist so lange nicht zu sehen
    expect(
      ketteBodies(s, w, AT)
        .filter((b) => b.parts === SPECIES.drache.parts)
        .map((b) => b.id),
    ).toEqual(['pilze:kette:glitzi']);
    expect(PILZE_PACK.view!.aside!(s, w, false)).toEqual([glitzi.id]);
    expect(PILZE_PACK.view!.aside!(s, w, true)).toEqual([]);
    expect(PILZE_PACK.view!.aside!({ ...s, tick: s.tick + 8 * KETTE_GAP }, w, false)).toEqual([]);
    expect(ketteBodies(s, w, { ...AT, reduced: true })).toHaveLength(8);
    const done = { ...s, tick: s.tick + 100 };
    expect(ketteBodies(done, w, AT)).toHaveLength(8);
  });

  it('mit dem Schalter aus: kein Pilztor offen, kein Fest', () => {
    withoutLive('pilze', () => {
      expect(festWanted({ openGates: ALL_GATES.filter((g) => g !== 'pilze'), met: ALL_MET, packs: {} })).toBe(false);
    });
    expect(festBodies({ ...awake(w, 'lichtung'), packs: OPENED }, w, AT)).toEqual([]);
    expect(FEST_RULES.meet({} as never, w, { type: 'move', dir: 's' }, [] as never)).toBe(false);
  });
});
