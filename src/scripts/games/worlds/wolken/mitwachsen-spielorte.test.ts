// Spielorte der Wolkenwelt (#26): je Seed Trampolin auf der Hüpfwolke, Bahn der Regenbogenrutsche am Regenbogenberg,
// Glitzerbrunnen und Sternenteich auf der Sternwolke (Halte und Sternchen bleiben erreichbar), Pusteblumen auf der
// Blütenwolke, niemand wohnt darauf; Trampolin federt mit steigenden Tönen, Brunnen und Teich klingen, Pusteblumen
// fliegen, nichts gespeichert; die Rutsche fährt auf dem Bogen ohne feste Dauer bergab (immer da, erste Fahrt gemerkt); Sehenswürdigkeiten
// (die erste Brücke bleibt erstes Ziel, seit U5 B, Brunnen und Teich erst auf der Sternwolke); Festfahrt Glitzis beim ersten Heimflug vom
// Wolkenbett mit voller Wolken-Leiste (Schleife, Stufe `fest`, Regenbogen und Stern); Bild (fein, im Feld, kein Gold)
// und Töne. Lagen relativ zu den Inseln aus `WOLKEN.isles`. Reine Regeln über `step`, mit eingeschaltetem Schalter.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, animalId, regionAnimalList, type Point } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { SADDLE_GOLD } from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import { WOLKEN, WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { stageOf } from '../../mitwachsen-ride-save';
import { SIGHT_OF, goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, standHeight, type World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  WOLKEN_PACK,
  reachable,
  seedRange,
  seedsFor,
} from '../../test-worlds';
import { ferryRoute, wolkenField } from './mitwachsen-ferry';
import { feastBodies, feastFx, forgetFeast, toots, TOOT_MAX } from './mitwachsen-fest-look';
import { buddyRoute, drache, feastDue, feastRoute } from './mitwachsen-flight';
import { DRACHE, cushionOf } from './mitwachsen-drache';
import { onStarCloud, starsIn } from './mitwachsen-schafe';
import { ROUND, bendFor, tightest } from '../../../../lib/games/bend';
import { BAND_TEXEL } from '../../../../lib/games/band-fine';
import {
  BOUNCES,
  PLAY_SIGHTS,
  SLIDE,
  SLIDE_SPEC,
  slide,
  slidePath,
  slideRoute,
  trampolineSpots,
} from './mitwachsen-spielorte';
import {
  DANDELION,
  FOUNTAIN,
  bounceScore,
  dandelionBoxes,
  fountainBoxes,
  playDeco,
  pondBoxes,
  pondScore,
  slideBodies,
  slideFx,
  slideRails,
  slideRinne,
  trampolineBoxes,
} from './mitwachsen-spielorte-look';
import { bettOf, withBett } from './mitwachsen-wolken-save';

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const AT = { now: 0, frac: 1, reduced: false, lit: false };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const ISLES = WOLKEN.isles;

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

function run(s: State, w: World, cmds: readonly Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach in der Wolkenwelt (Tor offen), mit Spielstand `packs` */
function awake(w: World, packs: Record<string, unknown> = {}): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs, position: [...w.homes.wolken.bed] });
  return run(s0, w, [{ type: 'move', dir: 's' }, TICK, TICK, TICK]).s;
}

/** Die Figur auf einem begehbaren Nachbarfeld von `p`, zu ihm schauend (Tiere dort gehen aus dem Weg) */
function beside(s: State, w: World, p: Point, ok: (q: Point) => boolean = () => true): { s: State; dir: Dir } {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const q: Point = [p[0] - dx, p[1] - dy];
    if (standHeight(w, s.openGates, ...q) === null || !ok(q)) continue;
    const animals = s.animals.filter((a) => a.aloft || a.x !== q[0] || a.y !== q[1]);
    return { s: { ...s, animals, player: { x: q[0], y: q[1], dir } }, dir };
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Feld relativ zur Mitte der Insel `isle` */
const onIsle = (w: World, isle: keyof typeof ISLES, [du, dv]: readonly [number, number]): Point =>
  wolkenField(w)!(ISLES[isle].at[0] + du, ISLES[isle].at[1] + dv);
const dist = (w: World, isle: keyof typeof ISLES, p: Point) => {
  const m = onIsle(w, isle, [0, 0]);
  return Math.hypot(p[0] - m[0], p[1] - m[1]);
};

describe('Spielorte: Lage', () => {
  /** Trampolin und Pusteblumen, niemand wohnt auf Spielorten */
  function groundFaults(w: World, foot: ReadonlySet<string>): string[] {
    const bad: string[] = [];
    const spawns = new Set([...w.spawns.values()].map(key));
    // Trampolin: 3 × 3 in der Mitte der Hüpfwolke, begehbar, zu Fuß erreichbar
    const at = wolkenField(w)!;
    trampolineSpots().forEach((p, i) => {
      const q = at(...p);
      const c = w.cell(...q);
      if (c.deco !== 'trampoline' || c.note !== i || c.solid || c.h !== ISLES.huepf.h)
        bad.push(`Trampolin ${i}: ${c.deco}`);
      if (!foot.has(key(q))) bad.push(`Trampolin ${i} unerreichbar`);
      if (dist(w, 'huepf', q) > 2) bad.push(`Trampolin ${i} nicht in der Mitte`);
    });
    // Pusteblumen: begehbar auf der Blütenwolke, erreichbar
    for (const p of WOLKEN.dandelions.map((d) => onIsle(w, 'blueten', d))) {
      const c = w.cell(...p);
      if (c.deco !== 'dandelion' || c.solid || !foot.has(key(p))) bad.push(`Pusteblume ${key(p)}`);
    }
    for (const p of spawns) {
      const c = w.cell(...(p.split(',').map(Number) as [number, number]));
      if (c.deco === 'trampoline' || c.deco === 'dandelion' || c.ground === 'rainbow') bad.push(`Tier wohnt auf ${p}`);
    }
    return bad;
  }

  /** Bahn der Rutsche */
  function slideFaults(w: World, foot: ReadonlySet<string>): string[] {
    const bad: string[] = [];
    // Rutsche: Regenbogenboden auf dem Berg, vom Gipfel hinab, beide Enden zu Fuß erreichbar
    const r = slideRoute(w);
    if (!r) return ['keine Rutsche'];
    for (const p of r.path) {
      const c = w.cell(...p);
      if (c.ground !== 'rainbow' || c.note !== undefined || c.solid || dist(w, 'berg', p) >= ISLES.berg.r - 1)
        bad.push(`Bahn ${key(p)}: ${c.ground}`);
    }
    const [top, end] = [w.cell(...r.stops.home).h, w.cell(...r.stops.out).h];
    if (top < ISLES.berg.peak.h - 1 || end !== ISLES.berg.h) bad.push(`Höhen ${top} → ${end}`);
    if (!foot.has(key(r.stops.home)) || !foot.has(key(r.stops.out))) bad.push('Rutsche ohne Zugang');
    for (let i = 1; i < r.path.length; i++)
      if (w.cell(...r.path[i]!).h > w.cell(...r.path[i - 1]!).h) bad.push(`bergauf bei ${i}`);
    return bad;
  }

  /** Glitzerbrunnen und Sternenteich */
  function starFaults(w: World): string[] {
    const bad: string[] = [];
    const at = wolkenField(w)!;
    // Sternwolke: Brunnen und Teich fest, in der vorderen Hälfte, fern der Halte; Halte und Sternchen erreichbar
    const halts = WOLKEN.ferries.map((f) => at(...f.out));
    const lanes = new Set(WOLKEN.ferries.flatMap((f) => [...(ferryRoute(w, f)?.on ?? [])]));
    const things = [WOLKEN.fountain, ...WOLKEN.pond].map((p) => onIsle(w, 'stern', p));
    things.forEach((p, i) => {
      const c = w.cell(...p);
      if (c.deco !== (i ? 'starpond' : 'fountain') || !c.solid || !onStarCloud(w, ...p))
        bad.push(`Stern ${i}: ${c.deco}`);
      if (halts.some((h) => cheb(h, p) < 2) || lanes.has(key(p))) bad.push(`Stern ${i} am Halt`);
    });
    const from = new Set(reachable(w, [], halts[0]!).map(key));
    if (!from.has(key(halts[1]!))) bad.push('Halte getrennt');
    for (const p of starsIn(w)) if (!from.has(key(p))) bad.push(`Sternchen ${key(p)} unerreichbar`);
    return bad;
  }

  function faults(w: World): string[] {
    const foot = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
    return [...groundFaults(w, foot), ...slideFaults(w, foot), ...starFaults(w)];
  }

  it.each(seedsFor(seedRange(1, 40)))('Seed %i: alle Spielorte liegen, erreichbar, niemand wohnt darauf', (seed) => {
    expect(faults(worldFor(seed)), `Seed ${seed}`).toEqual([]);
  });
});

describe('Trampolin, Brunnen, Teich, Pusteblumen', () => {
  it.each(seedsFor(seedRange(1, 8)))(
    'Seed %i: das Trampolin federt bei jedem Schritt, die Töne steigen der Folge nach; Brunnen und Teich klingen (die Figur bleibt stehen), Pusteblumen fliegen; nichts gespeichert',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      const at = wolkenField(w)!;
      const spots = trampolineSpots().map((p) => at(...p));
      // von außen auf die Mitte und hin und her: jeder Schritt ein Sprung
      // kein Spielstand des Spielzeugs: Die Pakete bleiben, wie sie sind
      const by = beside(awake(w, {}), w, spots[4]!, (q) => w.cell(...q).deco === 'trampoline');
      let s = by.s;
      const ns: number[] = [];
      for (let i = 0; i < 6; i++) {
        const back = (['n', 's', 'e', 'w'] as Dir[]).find((d) => {
          const [dx, dy] = DIRS[d];
          return w.cell(s.player.x + dx, s.player.y + dy).deco === 'trampoline';
        })!;
        const clear = { ...s, animals: s.animals.filter((a) => w.cell(a.x, a.y).deco !== 'trampoline') };
        const r = run(clear, w, [{ type: 'move', dir: back }, TICK]);
        const e = r.events.find((x) => x.type === 'bounce');
        if (e?.type === 'bounce') ns.push(e.n);
        s = r.s;
      }
      if (ns.join() !== [0, 1, 2, 3, 4, 0].join()) bad.push(`Folge ${ns.join()}`);
      if (JSON.stringify(s.packs) !== JSON.stringify(by.s.packs)) bad.push('gespeichert');
      const paused = run(s, w, ticks(30)).s; // nach einer Pause beginnt die Folge von vorn
      // Tiere, die inzwischen aufs Trampolin gehüpft sind, gehen aus dem Weg (Seeds 90, 146)
      const later = { ...paused, animals: paused.animals.filter((a) => w.cell(a.x, a.y).deco !== 'trampoline') };
      const step2 = (['n', 's', 'e', 'w'] as Dir[]).find((d) => {
        const [dx, dy] = DIRS[d];
        return w.cell(later.player.x + dx, later.player.y + dy).deco === 'trampoline';
      })!;
      const again = run(later, w, [{ type: 'move', dir: step2 }]).events.find((x) => x.type === 'bounce');
      if (again?.type !== 'bounce' || again.n !== 0) bad.push('nach der Pause nicht von vorn');
      // Brunnen und Teich auf der Sternwolke
      const s0 = awake(w);
      for (const [p, type] of [
        [onIsle(w, 'stern', WOLKEN.fountain), 'fountain'],
        [onIsle(w, 'stern', WOLKEN.pond[0]), 'pond'],
      ] as const) {
        const b = beside(s0, w, p);
        const r = run(b.s, w, [{ type: 'move', dir: b.dir }]);
        if (!r.events.some((e) => e.type === type)) bad.push(`${type} still`);
        if (key([r.s.player.x, r.s.player.y]) !== key([b.s.player.x, b.s.player.y])) bad.push(`${type}: ging weiter`);
      }
      const flower = onIsle(w, 'blueten', WOLKEN.dandelions[0]);
      const b = beside(s0, w, flower, (q) => w.cell(...q).deco !== 'dandelion');
      const r = run(b.s, w, [{ type: 'move', dir: b.dir }]);
      if (!r.events.some((e) => e.type === 'dandelion') || key([r.s.player.x, r.s.player.y]) !== key(flower))
        bad.push('Pusteblume');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

/** Glatte Fahrt (#75): unterwegs mit stufenlosem Kurs; oben ohne Kurs, nach Süden */
function glideIssues(s: State, w: World): string[] {
  const cushion = slideBodies(s, w, AT).find((b) => b.id === `ride:${SLIDE}`);
  if (s.ride) return cushion?.yaw === undefined ? ['ohne stufenlosen Kurs'] : [];
  return cushion?.yaw !== undefined || cushion?.dir !== 's' ? ['Polster oben nicht nach Süden'] : [];
}

/** Steht das Polster nach der Fahrt wieder genau oben am Halt `home` (auf dem Anfang seines Bogens)? */
function cushionIssues(s: State, w: World, home: Point): string[] {
  const cushion = slideBodies(s, w, AT).find((b) => b.id === `ride:${SLIDE}`);
  if (!cushion) return ['Polster nicht oben'];
  return Math.hypot(cushion.x - home[0], cushion.y - home[1]) > 1e-6 ? ['Polster nicht oben'] : [];
}

describe('Regenbogenrutsche', () => {
  it('Eintrag: nur bergab (`slide`), Wolkentor, ohne feste Dauer, eigenes Signal, in `rules.more`', () => {
    // seit #175 D5 auf dem Bogen: `ticks` halten nur Ausreißer, das Tempo kommt aus dem Bogen
    expect(SLIDE_SPEC).toMatchObject({ id: SLIDE, gate: 'wolken', ticks: [20, 450], slide: true });
    expect(WOLKEN_PACK.rules?.more).toContain(slide);
  });

  it.each(seedsFor(seedRange(1, 12)))(
    'Seed %i: hinein, 2 s, dann auf dem Bogen die Spirale hinab bis zum Südfuß (4 bis 10 s), aussteigen, erste Fahrt gemerkt; das Polster steht wieder oben',
    (seed) => {
      const w = worldFor(seed);
      const r = slideRoute(w)!;
      const bad: string[] = [];
      const on = new Set(r.path.map(key));
      const by = beside(awake(w), w, r.stops.home, (q) => !on.has(key(q)));
      let s = run(by.s, w, [{ type: 'move', dir: by.dir, fresh: true }]).s;
      if (s.ride?.id !== SLIDE) bad.push('nicht eingestiegen');
      let go = -1;
      let arrive = -1;
      for (let t = 0; t < 200 && (s.ride || go < 0); t++) {
        const step1 = run(s, w, [TICK]);
        s = step1.s;
        for (const e of step1.events)
          if (e.type === 'ride' && e.id === SLIDE) {
            if (e.what === 'go') go = t;
            if (e.what === 'arrive') arrive = t;
          }
        if (s.ride && standHeight(w, s.openGates, s.player.x, s.player.y) === null) bad.push('auf dem Himmel');
        bad.push(...glideIssues(s, w));
      }
      // ohne feste Dauer (#175 D5): mit 4 Feldern je s längs des Bogens, im engen Bogen langsamer (gemessen 8,1 s)
      const least = bendFor(r)!.curve.length / SLIDE_SPEC.pace!;
      if (arrive - go < least || arrive - go > 100) bad.push(`Dauer ${arrive - go}`);
      if (s.ride || cheb([s.player.x, s.player.y], r.stops.out) > 2) bad.push('nicht unten ausgestiegen');
      if (stageOf(s.packs, SLIDE) !== 'offen') bad.push('erste Fahrt nicht gemerkt');
      bad.push(...cushionIssues(s, w, r.stops.home));
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Regenbogenrutsche auf dem Bogen (#175 Aufgabe D5)', () => {
  it('die Spirale ist geschwungen: Felder unter dem Bogen tragen den Regenbogenboden, nie bergauf, kein Warteplatz darauf', () => {
    const w = worldFor(1);
    const r = slideRoute(w)!;
    const b = bendFor(r)!;
    const at = wolkenField(w)!;
    const stair = slidePath().map((p) => at(...p));
    expect(r.path[0]).toEqual(stair[0]);
    expect(r.path.at(-1)).toEqual(stair.at(-1));
    expect(r.path).not.toEqual(stair);
    // #188 F1: mindestens `ROUND` (gemessen 3,57 im Bogen westlich hinab; bis dahin 0,91 am Ostrand des Bergs)
    expect(tightest(b.curve)).toBeGreaterThanOrEqual(ROUND);
    r.path.slice(1).forEach((p, i) => {
      const q = r.path[i]!;
      expect(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])).toBe(1);
      expect(w.cell(...p).h).toBeLessThanOrEqual(w.cell(...q).h);
      expect(w.cell(...p).ground).toBe('rainbow');
      expect(r.on.has(key(p))).toBe(true);
    });
    // nur die Felder unter dem Bogen sind Regenbogenboden der Rutsche (ohne Brücke in `note`): keine alte Treppe daneben
    for (const p of stair)
      if (!r.on.has(key(p))) expect(w.cell(...p).ground === 'rainbow' && w.cell(...p).note === undefined).toBe(false);
    expect([...r.seats.home, ...r.seats.out].filter((p) => r.on.has(key(p)))).toEqual([]);
    expect(r.ease).toBe(2);
  });

  it('die Rinne liegt als feines Modell längs des Bogens: fünf Bänder des Regenbogens zwischen zwei Wällen aus Wolke', () => {
    const w = worldFor(1);
    const r = slideRoute(w)!;
    const rinne = slideRinne(w);
    expect([...rinne.keys()].sort()).toEqual(r.path.map(key).sort());
    const all = [...rinne.values()].flat();
    const colors = new Set(all.flatMap((b) => [b[6], b[7]]));
    for (const c of RAINBOW_SOFT.slice(0, 5)) expect(colors.has(c)).toBe(true);
    expect(colors.has(WOLKEN_COLORS.cloud[1])).toBe(true);
    for (const box of all) expect((box[3] / BAND_TEXEL) % 1).toBeCloseTo(0, 6);
    const [x, y] = r.path[4]!;
    const at = { packs: {}, reduced: false } as Parameters<typeof slideRails>[3];
    expect(slideRails(w.cell(x, y), x, y, at, w)).toBe(rinne.get(key([x, y])));
    expect(WOLKEN_PACK.view?.rails?.(w.cell(x, y), x, y, at, w)).toBe(rinne.get(key([x, y])));
  });

  it('das Polster gleitet genau auf dem Bogen, mit stufenlosem Kurs', () => {
    const w = worldFor(1);
    const r = slideRoute(w)!;
    const b = bendFor(r)!;
    const go = { id: SLIDE, phase: 'go', at: 0, pos: 6.5, speed: 1, to: 'out', feast: false, jingleAt: 0, greeted: [] };
    const s = { ...awake(w), ride: go as State['ride'] };
    const cushion = slideBodies(s, w, { ...AT, frac: 0 }).find((x) => x.id === `ride:${SLIDE}`)!;
    expect(cushion.yaw).toBeDefined();
    const nearest = Math.min(
      ...Array.from({ length: 400 }, (_, i) => {
        const p = b.curve.at((b.curve.length * i) / 399);
        return Math.hypot(p.x - cushion.x, p.y - cushion.y);
      }),
    );
    expect(nearest).toBeLessThan(0.05);
  });
});

describe('Hinführen zu den Spielorten', () => {
  const sights = sightsOf([WOLKEN_PACK]);
  it('Sehenswürdigkeiten des Pakets (auch der Halt der Rutsche), Ereignisse in `SIGHT_OF`; kein Vorrang, kein Gold', () => {
    const ids = (WOLKEN_PACK.sights ?? []).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining([...PLAY_SIGHTS.map((x) => x.id), `halt:${SLIDE}`]));
    expect(SIGHT_OF.bounce).toBe('wolken:trampolin');
    expect(SIGHT_OF.fountain).toBe('wolken:brunnen');
    expect(SIGHT_OF.pond).toBe('wolken:teich');
    expect(SIGHT_OF.dandelion).toBe('wolken:pusteblumen');
    for (const x of PLAY_SIGHTS) {
      expect(x.first).toBeUndefined();
      expect(x.color).not.toBe(SADDLE_GOLD);
    }
  });

  it.each(seedsFor(seedRange(1, 20)))(
    'Seed %i: Brücke B zuerst; Trampolin, Pusteblumen und Rutsche locken, Brunnen und Teich erst auf der Sternwolke; nach dem ersten Mal gefunden',
    (seed) => {
      const w = worldFor(seed);
      const s = awake(w);
      const bad: string[] = [];
      const hop = onIsle(w, 'huepf', [0, 3]);
      const here = { ...s, player: { ...s.player, x: hop[0], y: hop[1] } };
      const goals = goalsOf(here, w, sights).map((g) => g.sight.id);
      if (goals[0] !== 'wolken:bruecke-b') bad.push(`zuerst ${goals[0]}`);
      for (const id of ['wolken:trampolin', 'wolken:pusteblumen', `halt:${SLIDE}`])
        if (!goals.includes(id)) bad.push(`${id} lockt nicht`);
      if (goals.includes('wolken:brunnen') || goals.includes('wolken:teich')) bad.push('Sternwolke lockt von fern');
      const halt = wolkenField(w)!(...WOLKEN.ferries[0]!.out);
      const star = { ...s, player: { ...s.player, x: halt[0], y: halt[1] } };
      const sg = goalsOf(star, w, sights).map((g) => g.sight.id);
      if (!sg.includes('wolken:brunnen') || !sg.includes('wolken:teich')) bad.push('Sternwolke lockt nicht');
      const t = trampolineSpots().map((p) => wolkenField(w)!(...p));
      const b = beside(s, w, t[4]!, (q) => w.cell(...q).deco === 'trampoline');
      const bounced = run(b.s, w, [{ type: 'move', dir: b.dir }]).s;
      if (!bounced.found.includes('wolken:trampolin')) bad.push('Trampolin nicht gefunden');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Festfahrt', () => {
  const W = REGIONS.find((r) => r.id === 'wolken')!;
  const GARDEN = regionAnimalList(W).map((a) => ({ id: a.id, species: a.species }));
  const ALL_MET = REGIONS.filter((r) => ['lichtung', 'eis', 'hoehle'].includes(r.id)).flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  const offen = (bett: 'wolken' | 'lichtung') => withBett({ fahrt: { wolken: { stage: 'offen' } } }, bett);

  it('fällig nur vom Wolkenbett, bei Stufe `offen` und voller Wolken-Leiste', () => {
    expect(feastDue({ packs: offen('wolken'), garden: GARDEN })).toBe(true);
    expect(feastDue({ packs: offen('lichtung'), garden: GARDEN })).toBe(false);
    expect(feastDue({ packs: offen('wolken'), garden: GARDEN.filter((a) => a.species !== GARDEN[0]!.species) })).toBe(
      false,
    );
    const fest = withBett({ fahrt: { wolken: { stage: 'fest' } } }, 'wolken');
    expect(feastDue({ packs: fest, garden: GARDEN })).toBe(false);
  });

  it.each(seedsFor(seedRange(1, 20)))(
    'Seed %i: die Strecke mit Schleife endet wie der Heimflug am Kissen am Lichtungsbett (#47), fliegt, nur hin; länger als der Heimflug',
    (seed) => {
      const w = worldFor(seed);
      const f = feastRoute(w);
      const home = buddyRoute(w, 'wolken')!;
      expect(f, `Seed ${seed}`).toBeDefined();
      expect([f!.stops.home, f!.stops.out, f!.air, f!.oneway]).toEqual([home.stops.home, home.stops.out, true, true]);
      expect(f!.path.length).toBeGreaterThan(home.path.length);
    },
  );

  it('am Wolkenbett aufgesessen: die Festfahrt, danach Stufe `fest` (Glitzi bleibt Begleiter); Fahrzeuge tuten, Regenbogen und Stern', () => {
    forgetFeast();
    const w = worldFor(1);
    const s0 = initialState(w, {
      openGates: [...OPEN],
      met: [...ALL_MET],
      garden: GARDEN,
      packs: {
        ...offen('wolken'),
        fahrt: { wolken: { stage: 'offen' }, schlitten: { stage: 'fest' }, rodel: { stage: 'offen' } },
      },
      position: [...w.homes.wolken.bed],
    });
    let s = run(s0, w, [...ticks(2), { type: 'move', dir: 's' }, ...ticks(3)]).s;
    // Glitzi schläft noch am Bett (als Begleiter wacht er seit #73 mit ihr auf): wecken
    const d = s.animals.find((a) => a.id === DRACHE);
    if (d) {
      const b = beside(s, w, [d.x, d.y]);
      s = run(b.s, w, [{ type: 'move', dir: b.dir }, ...ticks(3)]).s;
    }
    const r = drache.route(w, s)!;
    expect(r).toBeDefined();
    expect(r).toBe(feastRoute(w));
    expect(drache.feast?.(s, w)).toBe(true);
    const b = beside(s, w, r.stops.home);
    s = run(b.s, w, [{ type: 'move', dir: b.dir, fresh: true }]).s;
    expect(s.ride?.feast).toBe(true);
    const events: GameEvent[] = [];
    for (let t = 0; t < 600 && s.ride; t++) {
      const x = run(s, w, [TICK]);
      s = x.s;
      events.push(...x.events);
    }
    const feast = events.find((e) => e.type === 'ride' && e.what === 'feast');
    expect(feast).toBeDefined();
    expect(stageOf(s.packs, 'wolken')).toBe('fest');
    expect(drache.feast?.(s, w)).toBe(false);
    // sie endet am Lichtungsbett (#47): Glitzi liegt sofort wieder mit Sattel auf seinem Kissen dort (#73), das ist
    // jetzt sein Bett
    const c = cushionOf(w, 'lichtung')!;
    expect(bettOf(s.packs)).toBe('lichtung');
    expect(s.animals.find((a) => a.id === DRACHE)).toBeUndefined();
    expect(drache.route(w, s)?.stops.home).toEqual(c);
    expect(Math.max(Math.abs(s.player.x - c[0]), Math.abs(s.player.y - c[1]))).toBeLessThanOrEqual(2);
    // Bild: Fahrzeuge tuten (nur bekannte, höchstens 6 s), Regenbogen wächst, dann der Stern
    const fx = feastFx(feast as Extract<GameEvent, { type: 'ride' }>, s)!;
    expect(fx.score.length).toBeGreaterThan(3);
    expect(Math.max(...toots(s.packs).map((t) => t[5]))).toBeLessThanOrEqual(TOOT_MAX);
    expect(toots(s.packs).map((t) => t[0])).toEqual(
      expect.arrayContaining([1174.66, 1318.51]), // Schlitten und Rodelreifen
    );
    expect(feastBodies(s, w, AT).map((x) => x.id)).toEqual(['wolken:fest']);
    const later = { ...s, tick: s.tick + 30 };
    expect(feastBodies(later, w, AT).map((x) => x.id)).toEqual(['wolken:fest', 'wolken:stern']);
    expect(feastBodies(s, w, { ...AT, reduced: true }).map((x) => x.key)).toContain('wolken:fest:6');
    expect(feastBodies({ ...s, tick: s.tick + 200 }, w, AT)).toEqual([]);
  });
});

describe('Festfahrt: wer tutet', () => {
  it('Schneeraupe und Glitzerblase tuten, sobald ihre Welt offen ist, auch ungefahren (ohne Eintrag im Spielstand, #96)', () => {
    const raupe = [523.25, 659.25];
    const blase = [783.99, 1046.5, 1318.51];
    const packs = { fahrt: { schlitten: { stage: 'fest', gefahren: true } } };
    const heard = (open: Parameters<typeof toots>[1]) => toots(packs, open).map((t) => t[0]);
    expect(heard(['eis', 'wolken'])).toEqual(expect.arrayContaining([...raupe, ...blase]));
    // Welt zu: nicht da, also nicht bekannt
    expect(heard(['wolken'])).not.toContain(raupe[0]);
    expect(heard([])).not.toContain(blase[0]);
    // gefahren zählt wie bisher, auch ohne offenes Tor
    expect(toots({ fahrt: { raupe: { stage: 'bereit', gefahren: true } } }).map((t) => t[0])).toContain(raupe[0]);
  });
});

describe('Bild und Ton', () => {
  const gold = (b: readonly unknown[]) => b[6] === SADDLE_GOLD || b[7] === SADDLE_GOLD || b[6] === '#ffd45a';
  const inField = (boxes: readonly (readonly number[] | readonly unknown[])[], x: number, y: number) =>
    boxes.every((b) => {
      const [bx, by, , bw, bd] = b as number[];
      return bx! >= x - 1e-9 && bx! + bw! <= x + 1 + 1e-9 && by! >= y - 1e-9 && by! + bd! <= y + 1 + 1e-9;
    });
  it('alle Dinge fein, im Feld, kein Gold, Leuchten nur kompakt in Vanille-Tönen; in 2D und 3D eingetragen', () => {
    const w = worldFor(1);
    const at = wolkenField(w)!;
    const t = at(...trampolineSpots()[0]!);
    const pond = onIsle(w, 'stern', WOLKEN.pond[0]);
    const sets = [
      trampolineBoxes(w, w.cell(...t), ...t),
      fountainBoxes(w.cell(...onIsle(w, 'stern', WOLKEN.fountain)), 2, 3),
      pondBoxes(w, w.cell(...pond), ...pond),
      dandelionBoxes(w.cell(...onIsle(w, 'blueten', WOLKEN.dandelions[0])), 2, 3),
    ];
    const xy: Point[] = [t, [2, 3], pond, [2, 3]];
    sets.forEach((boxes, i) => {
      expect(
        boxes.some((b) => b[9]?.skin),
        `${i}`,
      ).toBe(true);
      expect(inField(boxes, ...xy[i]!), `${i}`).toBe(true);
      for (const b of boxes) {
        expect(gold(b)).toBe(false);
        if (b[9]?.halo)
          expect(haloCompact(b[3], b[4], b[5]) && (WOLKEN_COLORS.star as readonly string[]).includes(b[6])).toBe(true);
      }
    });
    for (const d of ['trampoline', 'fountain', 'starpond', 'dandelion'] as const) {
      expect(WOLKEN_PACK.view?.decos[d]).toBe(playDeco);
    }
    // die Bahn der Rutsche trägt die Farben des Regenbogens
    const r = slideRoute(w)!;
    expect(new Set(r.path.map((p) => w.cell(...p).color))).toEqual(new Set(RAINBOW_SOFT));
  });

  it('Töne: Trampolin in der Pentatonik der Folge nach; Brunnen fünf Töne; Teich je Feld; Pusteblume; Rutsche; leise', () => {
    expect([0, 1, 2, 3, 4].map((n) => bounceScore(n)[1]![0])).toEqual([523.25, 587.33, 659.25, 783.99, 880]);
    expect(BOUNCES).toBe(5);
    expect(FOUNTAIN.filter((t) => t[2] === 'triangle')).toHaveLength(5);
    expect(new Set([0, 1, 2, 3].map((n) => pondScore(n)[0]![0])).size).toBe(4);
    const view = WOLKEN_PACK.view!;
    expect(view.score?.({ type: 'bounce', x: 0, y: 0, n: 2 })).toEqual(bounceScore(2));
    expect(view.score?.({ type: 'fountain', x: 0, y: 0 })).toEqual([...FOUNTAIN]);
    expect(view.score?.({ type: 'pond', x: 0, y: 0, n: 1 })).toEqual(pondScore(1));
    expect(view.score?.({ type: 'dandelion', x: 0, y: 0 })).toEqual([...DANDELION]);
    const e = { type: 'ride', id: SLIDE, x: 0, y: 0 } as const;
    for (const what of ['board', 'go', 'arrive', 'alight', 'nudge'] as const) {
      const fx = slideFx({ ...e, what });
      expect(fx?.score.length, what).toBeGreaterThan(0);
    }
    expect(slideFx({ ...e, id: 'rodel', what: 'go' })).toBeUndefined();
    for (const t of [...bounceScore(4), ...FOUNTAIN, ...pondScore(3), ...DANDELION])
      expect(t[3]).toBeLessThanOrEqual(0.06);
  });
});
