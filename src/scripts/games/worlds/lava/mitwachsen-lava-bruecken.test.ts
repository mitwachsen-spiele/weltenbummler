// Lavarand und Brücken (#96, Aufgabe 4 des Plans docs/games/lavawelt.md), wie die Brückenschalter der Wolkenwelt: je
// Brücke ein Glutstein am Brückenkopf (Grundriss und gebaute Welt), fest, zu Fuß erreichbar, nie am Saum oder im Ring;
// alte Spielstände ohne Eintrag: alle Laternen blass, jede Brücke begehbar; Hineinlaufen schaltet an (gespeichert,
// Tonleiter, die Laternen gehen nacheinander an), danach klingt jede Platte wie ein Steinxylophon; die Glutsteine als
// Sehenswürdigkeiten (Glitzi führt hin, kein Vorrang); Bild (goldener Rand nur, solange aus; Platten leuchten nie; kein
// Rot) und Töne (Pentatonik). Dazu die freundliche Antwort am Rand der Lava: Hände wärmen (Haltung der Figur).
// Reine Regeln über `step` mit der Lava-Welt, mit eingeschaltetem Schalter `LAVA_LIVE`; ganze Welten im tiefen Lauf
// Seeds 1–20 (Regel „Welten bauen ~20 Seeds tief“).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { LOOK, WARM_PARTS, figureParts, hangingArm, warmFigure } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { told as toldId } from '../../../../data/games/mitwachsen-stories';
import { LAVA, LAVA_BRIDGE_IDS, LAVA_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { GLUT_DAY } from '../../mitwachsen-glut-block';
import { edgeOf } from '../../mitwachsen-edge';
import { SIGHT_OF, aheadOf, goalsOf, sightStep, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { XYLO_NOTES, lavaPlan, plateTone } from './mitwachsen-lava';
import {
  LAVA_BRIDGE_SIGHTS,
  RUN,
  isDeck,
  lavaLitOf,
  lavaNoteOf,
  lavaSpansOf,
  lavaSweepsOf,
  lightsAt,
  plateNote,
  withLavaLit,
} from './mitwachsen-lava-bruecken';
import {
  XYLO,
  bridgeDeco,
  glowScore,
  lanternBodies,
  lavaBridgeStamp,
  switchBoxes,
  xyloScore,
} from './mitwachsen-lava-bruecken-look';
import { knobBoxes } from './mitwachsen-lava-look';
import { pack } from '.';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
const RULES = [LAVA_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava'];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT = { now: 0, frac: 0, reduced: false, lit: false };
/** Die Welt eines Seeds mit Eis-Welt und Lava-Welt (nur mit Schalter gebaut: `beforeAll`) */
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);

function run(s: State, w: World, cmds: readonly Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach in der Lava-Welt (Tor offen), mit Spielstand `packs` */
function awake(w: World, packs: Record<string, unknown> = {}): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs, position: [...w.homes.lava.bed] });
  return run(s0, w, [{ type: 'move', dir: 's' }, TICK, TICK, TICK]).s;
}

/** Die Figur auf einem begehbaren Nachbarfeld von `p`, zu ihm schauend */
function beside(s: State, w: World, p: Point, ok: (q: Point) => boolean = () => true): { s: State; dir: Dir } {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const q: Point = [p[0] - dx, p[1] - dy];
    if (standHeight(w, s.openGates, ...q) === null || !ok(q)) continue;
    if (!canStep(w, s.openGates, ...q, ...p) && w.cell(...p).deco === null) continue;
    const animals = s.animals.filter((a) => a.aloft || a.x !== q[0] || a.y !== q[1]);
    return { s: { ...s, animals, player: { x: q[0], y: q[1], dir } }, dir };
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

const AROUND = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const));
/** Rot wie bei der Block-Lava (mitwachsen-glut-block.test.ts): viel Rot und Grün unter der Hälfte davon */
const red = (c: string) => {
  const [r, g] = [1, 3].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number];
  return r > 150 && g < 0.5 * r;
};

describe('Glutsteine: Lage im Grundriss', () => {
  it('je Brücke genau ein Glutstein am Brückenkopf: auf dem Boden in der Linie des Geländers, nie am Saum, im Ring oder auf einem freien Platz', () => {
    const plan = lavaPlan();
    const all = [...plan.values()].filter((c) => c.kind === 'switch');
    expect(all.map((c) => c.note).sort()).toEqual([0, 1, 2]);
    for (const b of LAVA.bridges) {
      const n = lavaNoteOf(b.id);
      const sw = all.find((c) => c.note === n)!;
      expect(sw.keep, b.id).toBeUndefined();
      expect(sw.lane, b.id).toBeUndefined();
      // nie neben Lava (der Saum bleibt frei), aber nah an einer Platte seiner Brücke
      for (const [du, dv] of AROUND) expect(plan.get(`${sw.u + du},${sw.o + dv}`)?.kind, b.id).not.toBe('lava');
      const deck = [...plan.values()].filter((c) => c.kind === 'deck' && c.note === n);
      const near = Math.min(...deck.map((c) => Math.hypot(c.u - sw.u, c.o - sw.o)));
      expect(near, b.id).toBeLessThan(4.5);
    }
  });
});

describe('Glutsteine: in der Welt', () => {
  it.each(SEEDS)(
    'Seed %i: drei Glutsteine, fest, je an seiner Brücke, zu Fuß erreichbar; jede Brücke hat Platten und Laternen',
    (seed) => {
      const w = lavaWorld(seed);
      const foot = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(key));
      const bad: string[] = [];
      lavaSpansOf(w).forEach((sp, n) => {
        const id = LAVA_BRIDGE_IDS[n];
        if (!sp.switch) return void bad.push(`${id}: kein Glutstein`);
        const c = w.cell(...sp.switch);
        if (c.deco !== 'lavaswitch' || !c.solid || c.region !== 'lava' || c.note !== n) bad.push(`${id}: ${c.deco}`);
        if (edgeOf(c) !== null) bad.push(`${id}: Glutstein antwortet als Rand`);
        if (!Object.values(DIRS).some(([dx, dy]) => foot.has(key([sp.switch![0] + dx, sp.switch![1] + dy]))))
          bad.push(`${id}: ohne Zugang`);
        if (sp.deck.length < 9) bad.push(`${id}: nur ${sp.deck.length} Platten`);
        if (sp.knobs.length < 6) bad.push(`${id}: nur ${sp.knobs.length} Laternen`);
        for (const d of sp.deck)
          if (!foot.has(key([d.x, d.y]))) bad.push(`${id}: Platte ${d.x},${d.y} nicht erreichbar`);
        const ts = sp.deck.map((d) => d.t);
        if (Math.min(...ts) !== 0 || Math.max(...ts) !== 1) bad.push(`${id}: t ${Math.min(...ts)}…${Math.max(...ts)}`);
      });
      for (const [id, p] of w.spawns) if (w.cell(...p).deco === 'lavaswitch') bad.push(`${id} wohnt im Glutstein`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Spielstand der Brücken (`packs.lava.bruecken`)', () => {
  it('ohne Eintrag, kaputt oder unbekannt: keine an; Anschalten behält andere Felder und Pakete', () => {
    expect([...lavaLitOf({})]).toEqual([]);
    expect([...lavaLitOf({ lava: 'kaputt' })]).toEqual([]);
    expect([...lavaLitOf({ lava: { bruecken: 'a' } })]).toEqual([]);
    expect([...lavaLitOf({ lava: { bruecken: ['x', 'c', 'a', 'a'] } })].sort()).toEqual([0, 2]);
    const old = { eis: { v: 1 }, lava: { bett: 'eis', bruecken: ['c'] } };
    expect(withLavaLit(old, 0)).toEqual({ eis: { v: 1 }, lava: { bett: 'eis', bruecken: ['a', 'c'] } });
    expect(withLavaLit({ lava: [1] }, 1)).toEqual({ lava: { bruecken: ['b'] } });
    expect(LAVA_BRIDGE_IDS.map(lavaNoteOf)).toEqual([0, 1, 2]);
  });
});

/** Kürzester Weg (Richtungen) über die Felder `on` von `from` nach `to` */
function pathOver(on: ReadonlySet<string>, from: Point, to: Point): Dir[] {
  const prev = new Map<string, [Point, Dir] | null>([[key(from), null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++)
    for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
      const q: Point = [queue[i]![0] + dx, queue[i]![1] + dy];
      if (!on.has(key(q)) || prev.has(key(q))) continue;
      prev.set(key(q), [queue[i]!, dir]);
      queue.push(q);
    }
  const dirs: Dir[] = [];
  for (let at = prev.get(key(to)); at; at = prev.get(key(at[0]))) dirs.unshift(at[1]);
  return dirs;
}

/**
 * Was an der Folge der Töne über eine Brücke (`steps` Schritte) nicht stimmt: Ein Schritt quer über eine gerade Brücke
 * wiederholt den Ton; sonst ist jeder Schritt der Nachbarton, umgekehrt wird nur oben (4) oder unten (0): eine
 * Tonleiter, kein Hin und Her zwischen zwei Tönen
 */
function tuneFaults(notes: readonly number[], steps: number): string[] {
  const all = notes.join(' ');
  const bad: string[] = [];
  const tune = notes.filter((n, i) => i === 0 || n !== notes[i - 1]);
  for (let i = 1; i < tune.length; i++) {
    if (Math.abs(tune[i]! - tune[i - 1]!) !== 1) bad.push(`Sprung ${all}`);
    const turn = i > 1 && tune[i] === tune[i - 2];
    if (turn && tune[i - 1] !== 0 && tune[i - 1] !== XYLO_NOTES - 1) bad.push(`hin und her ${all}`);
  }
  if (new Set(notes).size <= 2) bad.push(`nur ${[...new Set(notes)].join(',')}`);
  if (tune.length < steps / 2) bad.push(`zu viele gleiche Töne ${all}`);
  return bad;
}

describe('Anschalten und Steinxylophon', () => {
  it.each(seedsFor(seedRange(1, 8)))(
    'Seed %i: blass begehbar ohne Ton; Hineinlaufen schaltet an (gespeichert, Ereignis, die Figur bleibt stehen), nochmal: nur Anstoßen; danach klingt jede Platte',
    (seed) => {
      const w = lavaWorld(seed);
      const s0 = awake(w);
      const bad: string[] = [];
      const A = lavaNoteOf('a');
      const sp = lavaSpansOf(w)[A]!;
      // blass: Die Brücke ist begehbar wie immer, aber still
      const plate = sp.deck.find((d) => d.t === 0)!;
      const onto = beside(s0, w, [plate.x, plate.y], (q) => !isDeck(w.cell(...q)));
      const r = run(onto.s, w, [{ type: 'move', dir: onto.dir }]);
      if (r.s.player.x !== plate.x || r.s.player.y !== plate.y) bad.push('blasse Brücke nicht begehbar');
      if (r.events.some((e) => e.type === 'xylo')) bad.push('blasse Brücke klingt');
      // anschalten
      const sw = sp.switch!;
      const by = beside(s0, w, sw);
      const on = run(by.s, w, [{ type: 'move', dir: by.dir }]);
      if (!on.events.some((e) => e.type === 'glutbridge' && e.n === A && e.x === sw[0] && e.y === sw[1]))
        bad.push('kein Ereignis');
      if (on.events.some((e) => e.type === 'edge' || e.type === 'bump')) bad.push('stößt an statt anzuschalten');
      if (key([on.s.player.x, on.s.player.y]) !== key([by.s.player.x, by.s.player.y])) bad.push('Figur ging weiter');
      if (JSON.stringify((on.s.packs.lava as { bruecken?: unknown }).bruecken) !== '["a"]')
        bad.push('nicht gespeichert');
      const again = run(on.s, w, [{ type: 'move', dir: by.dir }]);
      if (again.events.some((e) => e.type === 'glutbridge')) bad.push('zweimal angeschaltet');
      if (!again.events.some((e) => e.type === 'bump')) bad.push('kein Anstoßen');
      // angeschaltet: Jede Platte klingt beim Betreten mit ihrem Ton
      const lit = { ...onto.s, packs: on.s.packs };
      const step1 = run(lit, w, [{ type: 'move', dir: onto.dir }]);
      const tone = step1.events.find((e) => e.type === 'xylo');
      if (!tone || tone.type !== 'xylo' || tone.n !== plateNote(w.cell(plate.x, plate.y)))
        bad.push('Platte klingt nicht');
      // Laternen der anderen Brücken bleiben blass
      if (lavaLitOf(on.s.packs).has(lavaNoteOf('b'))) bad.push('B mit an');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('Steinxylophon: Ton der k-ten Platte hinauf und hinab (0 1 2 3 4 3 2 1 0 …), nie ein Sprung, alle fünf Töne', () => {
    expect(Array.from({ length: 10 }, (_, k) => plateTone(k))).toEqual([0, 1, 2, 3, 4, 3, 2, 1, 0, 1]);
    for (let k = -20; k <= 20; k++) expect(Math.abs(plateTone(k + 1) - plateTone(k))).toBe(1);
    expect(new Set(Array.from({ length: 8 }, (_, k) => plateTone(k))).size).toBe(XYLO_NOTES);
  });

  it.each(SEEDS)(
    'Seed %i: über jede Brücke vom Kopf zum Ende gelaufen (echte Schritte, auch die Treppe über B) klingt eine Tonleiter',
    (seed) => {
      const w = lavaWorld(seed);
      const all = LAVA_BRIDGE_IDS.reduce<Record<string, unknown>>((p, _, n) => withLavaLit(p, n), {});
      const s0 = { ...awake(w, all), animals: [] };
      const bad: string[] = [];
      lavaSpansOf(w).forEach((sp, n) => {
        const id = LAVA_BRIDGE_IDS[n];
        const on = new Set(sp.deck.map((d) => key([d.x, d.y])));
        // nie ein Sprung zwischen zwei Platten nebeneinander
        for (const d of sp.deck)
          for (const [dx, dy] of Object.values(DIRS))
            if (on.has(key([d.x + dx, d.y + dy])))
              if (Math.abs(plateNote(w.cell(d.x + dx, d.y + dy)) - plateNote(w.cell(d.x, d.y))) > 1)
                bad.push(`${id}: Sprung bei ${d.x},${d.y}`);
        // kürzester Weg über die Platten vom Kopf (t 0) zum Ende (t 1)
        const head = sp.deck.find((d) => d.t === 0)!;
        const end = sp.deck.find((d) => d.t === 1)!;
        const dirs = pathOver(on, [head.x, head.y], [end.x, end.y]);
        // auf den Kopf und dann Schritt für Schritt hinüber
        const onto = beside(s0, w, [head.x, head.y], (q) => !isDeck(w.cell(...q)));
        let cur = run(onto.s, w, [{ type: 'move', dir: onto.dir }]);
        const notes: number[] = [];
        const take = (r: { events: GameEvent[] }) => r.events.forEach((e) => e.type === 'xylo' && notes.push(e.n));
        take(cur);
        for (const dir of dirs) {
          cur = run(cur.s, w, [TICK, TICK, { type: 'move', dir }]);
          take(cur);
        }
        if (key([cur.s.player.x, cur.s.player.y]) !== key([end.x, end.y])) bad.push(`${id}: nicht am Ende`);
        if (notes.length !== dirs.length + 1) bad.push(`${id}: ${notes.length} Töne für ${dirs.length + 1} Platten`);
        bad.push(...tuneFaults(notes, dirs.length).map((f) => `${id}: ${f}`));
      });
      expect([...new Set(bad)], `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Glitzi führt zu den Glutsteinen', () => {
  it('drei Sehenswürdigkeiten im Paket, ohne Vorrang, gefunden heißt angeschaltet, Ruf ist die Tonleiter', () => {
    expect(pack.sights?.map((x) => x.id)).toEqual(expect.arrayContaining(LAVA_BRIDGE_SIGHTS.map((x) => x.id)));
    expect(LAVA_BRIDGE_SIGHTS.map((x) => x.id)).toEqual(['lava:bruecke-a', 'lava:bruecke-b', 'lava:bruecke-c']);
    expect(LAVA_BRIDGE_SIGHTS.some((x) => x.first)).toBe(false);
    expect(SIGHT_OF.glutbridge).toBeNull();
    expect(SIGHT_OF.xylo).toBeNull();
    const w = lavaWorld(1);
    const s = awake(w);
    LAVA_BRIDGE_SIGHTS.forEach((x, n) => {
      expect(x.cells(w, s)).toEqual([lavaSpansOf(w)[n]!.switch]);
      expect(x.done!(s)).toBe(false);
      expect(x.done!({ ...s, packs: withLavaLit({}, n) })).toBe(true);
      const at = lavaSpansOf(w)[n]!.switch!;
      expect(x.call(w, at)).toEqual({ type: 'glutbridge', x: at[0], y: at[1], n });
      expect(red(x.color)).toBe(false);
    });
    expect(sightsOf([LAVA_PACK]).map((x) => x.id)).toEqual(expect.arrayContaining(['lava:bruecke-a']));
  });
});

describe('Glitzi führt hin', () => {
  // nur die Glutsteine: die Geysirsteine (Aufgabe 9, ihre Führung prüft mitwachsen-lava-wetter.test.ts), Halt und
  // Zahlensteine des Stapftopfs liegen nah am Bett und locken nach der Entfernung mit (kein Vorrang, mitwachsen-topf.test.ts)
  const sights = sightsOf([{ sights: LAVA_BRIDGE_SIGHTS }]);
  const ids = (s: State, w: World) => goalsOf(s, w, sights).map((g) => g.sight.id);
  const bridgeGoals = (s: State, w: World) => ids(s, w).filter((id) => id.startsWith('lava:bruecke-'));
  /** Die Geschichten der Klangsteine schon gehört: Der Stein am Bett lockt sonst zuerst (wie an jedem Bett) */
  const told = (s: State, w: World): State => ({
    ...s,
    heard: [...w.stones.keys()].map((id) => toldId(id, s.openGates)),
  });

  it.each(SEEDS)(
    'Seed %i: vom Bett aus lockt zuerst der Klangstein, danach der nächste Glutstein, ein Weg führt zu ihm; angeschaltet lockt der nächste',
    (seed) => {
      const w = lavaWorld(seed);
      const s0 = { ...awake(w), player: { x: w.homes.lava.bed[0], y: w.homes.lava.bed[1], dir: 's' as Dir } };
      const bad: string[] = [];
      if (ids(s0, w)[0] !== 'klangstein') bad.push(`ungehört zuerst ${ids(s0, w)[0]}`);
      const s = told(s0, w);
      const bed = w.homes.lava.bed;
      const far = (n: number) => {
        const p = lavaSpansOf(w)[n]!.switch!;
        return Math.hypot(p[0] - bed[0], p[1] - bed[1]);
      };
      const order = LAVA_BRIDGE_IDS.map((_, n) => n).sort((a, b) => far(a) - far(b));
      const goals = bridgeGoals(s, w);
      if (goals.join() !== order.map((n) => `lava:bruecke-${LAVA_BRIDGE_IDS[n]}`).join())
        bad.push(`Reihenfolge ${goals.join()}`);
      if (!ids(s, w)[0]?.startsWith('lava:bruecke-')) bad.push(`zuerst ${ids(s, w)[0]}`);
      // ein Weg führt hin: Glitzi fliegt vor der Figur auf ein begehbares Feld, am Ende neben den Glutstein
      for (const n of order) {
        const sw = lavaSpansOf(w)[n]!.switch!;
        const foot = reachable(w, [], w.homes.lava.wake[0]!).map(key);
        const near = foot.find((f) => Object.values(DIRS).some(([dx, dy]) => f === key([sw[0] + dx, sw[1] + dy])));
        if (!near) bad.push(`${n}: kein Feld neben dem Glutstein`);
        const ahead = aheadOf(s, w, sw);
        if (key(ahead) !== key(sw) && standHeight(w, s.openGates, ...ahead) === null)
          bad.push(`${n}: voraus ${ahead.join()}`);
      }
      // angeschaltet: der nächste lockt
      const first = order[0]!;
      const after = bridgeGoals({ ...s, packs: withLavaLit(s.packs, first) }, w);
      if (after[0] !== `lava:bruecke-${LAVA_BRIDGE_IDS[order[1]!]}`) bad.push(`danach ${after[0]}`);
      if (after.includes(`lava:bruecke-${LAVA_BRIDGE_IDS[first]}`)) bad.push('angeschaltet lockt noch');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('folgt Glitzi der Figur (`buddy`), führt er selbst statt des Funkelfreunds', () => {
    const w = lavaWorld(1);
    const s0 = told(awake(w), w);
    const n = lavaNoteOf('a');
    const sw = lavaSpansOf(w)[n]!.switch!;
    // ein paar Felder vor dem Glutstein von Brücke A, zu Fuß erreichbar
    const foot = reachable(w, [], w.homes.lava.wake[0]!);
    const spot = foot.find(([x, y]) => {
      const d = Math.hypot(x - sw[0], y - sw[1]);
      return d > 6 && d < 9;
    })!;
    const glitzi = { ...(s0.animals[0] ?? {}), id: 'wolken:drache', buddy: true } as State['animals'][number];
    const s = {
      ...s0,
      wokeAt: -1000,
      tick: 1000,
      animals: [glitzi],
      player: { x: spot[0], y: spot[1], dir: 's' },
    } as State;
    for (let i = 0; i < 30 && !s.lure?.friend; i++) {
      s.tick++;
      sightStep(s, w, 'tick', [], sights);
    }
    expect(s.lure?.friend?.id).toBe(`lava:bruecke-${LAVA_BRIDGE_IDS[n]}`);
    expect(s.lure?.friend?.by).toBe('wolken:drache');
  });
});

describe('Bild und Ton der Brücken', () => {
  const c = { h: 1, ground: 'basalt', region: 'lava', solid: true, biome: 'lava', note: 1 } as const;
  const sw = { ...c, deco: 'lavaswitch' } as const;
  const knob = { ...c, deco: 'lavaknob' } as const;
  const at = (packs: Record<string, unknown>) => ({ now: 0, reduced: false, picked: {}, packs });
  const w = {} as World;

  it('Glutstein: goldener Rand nur, solange aus; an glüht er hell mit Schein; alles in der Hülle des Felds, kein Rot', () => {
    const off = switchBoxes(sw, 3, 4, false);
    const on = switchBoxes(sw, 3, 4, true);
    const gold = (bs: readonly (readonly unknown[])[]) => bs.filter((b) => b[6] === LAVA_COLORS.gold).length;
    expect(gold(off)).toBe(4);
    expect(gold(on)).toBe(0);
    expect(on[2]!.slice(6, 8)).toEqual([...LAVA_COLORS.ember.awake]);
    expect(on[2]![9]).toEqual({ halo: true });
    expect(haloCompact(on[2]![3], on[2]![4], on[2]![5])).toBe(true);
    expect(off[2]!.slice(6, 8)).toEqual([...LAVA_COLORS.ember.sleep]);
    for (const b of [...off, ...on]) {
      expect(b[0] >= 3 && b[1] >= 4 && b[0] + b[3] <= 4 && b[1] + b[4] <= 5).toBe(true);
      for (const col of [b[6], b[7]]) if (col) expect(red(col), col).toBe(false);
    }
    expect(bridgeDeco(w, sw, 3, 4, at({}))).toEqual(off);
    expect(bridgeDeco(w, sw, 3, 4, at({ lava: { bruecken: ['b'] } }))).toEqual(on);
    expect(bridgeDeco(w, sw, 3, 4, at({ lava: { bruecken: ['a', 'c'] } }))).toEqual(off);
  });

  it('Laternen: blass, bis ihr Glutstein an ist, dann Vanille und Honig mit Schein; Platten und Saum leuchten nie', async () => {
    expect(bridgeDeco(w, knob, 3, 4, at({}))).toEqual(knobBoxes(knob, 3, 4, false));
    const lit = bridgeDeco(w, knob, 3, 4, at({ lava: { bruecken: ['b'] } }))!;
    expect(lit).toEqual(knobBoxes(knob, 3, 4, true));
    expect(lit[2]!.slice(6, 8)).toEqual([...LAVA_COLORS.lantern.on]);
    expect(lit[2]![9]).toEqual({ halo: true });
    expect(knobBoxes(knob, 3, 4, false)[2]![9]).not.toEqual({ halo: true });
    expect(red('#ff7a1a')).toBe(true); // das alte Rot-Orange der Glut erkennt die Prüfung
    for (const col of [
      ...LAVA_COLORS.lantern.on,
      ...LAVA_COLORS.lantern.off,
      ...LAVA_COLORS.ember.awake,
      ...LAVA_COLORS.ember.sleep,
    ])
      expect(red(col), col).toBe(false);
    // wach in den Farben der Block-Lava (#125): jede Glut sieht gleich aus
    expect(LAVA_COLORS.ember.awake).toEqual([GLUT_DAY[0]!.base, GLUT_DAY[1]!.light]);
    // Platte einer angeschalteten Brücke: kein Ding, kein eigener Boden, nichts leuchtet
    const deck = { h: 1, ground: 'basalt', deco: null, region: 'lava', solid: false, biome: 'lava', note: 1 } as const;
    expect(pack.view?.ground(deck, 3, 4, true)).toBeNull();
    const v3 = await pack.view3d!();
    expect(v3.ground(deck, ['lava'], 3, 4)).toBeNull();
    expect(v3.decos.lavaswitch).toBe(bridgeDeco);
    expect(pack.view?.decos.lavaswitch).toBe(bridgeDeco);
    expect(v3.stamp!({})).not.toBe(v3.stamp!({ lava: { bruecken: ['a'] } }));
    expect(lavaBridgeStamp({ lava: { bruecken: ['a'] } })).toBe(lavaBridgeStamp({ lava: { bruecken: ['a', 'x'] } }));
  });

  it('Töne: Tonleiter der Laternen in der Pentatonik, so lang wie der Lauf; Steinxylophon tief und warm, je Platte ein Ton', () => {
    expect(XYLO).toEqual([261.63, 293.66, 329.63, 392, 440]);
    const scale = glowScore();
    expect(scale.slice(0, 5).map((n) => n[0])).toEqual(XYLO);
    expect(scale[4]![5]).toBeCloseTo(RUN / 10);
    for (const n of scale) expect(n[3]).toBeLessThanOrEqual(0.06);
    expect(xyloScore(2)[0]![0]).toBe(XYLO[2]);
    expect(xyloScore(99)[0]![0]).toBe(XYLO[4]);
    expect(xyloScore(-1)[0]![0]).toBe(XYLO[0]);
    expect(pack.view?.score?.({ type: 'glutbridge', x: 0, y: 0, n: 0 })).toEqual(scale);
    expect(pack.view?.score?.({ type: 'xylo', x: 0, y: 0, n: 3 })).toEqual(xyloScore(3));
    expect(pack.view?.score?.({ type: 'bridge', x: 0, y: 0, n: 0 })).toBeUndefined(); // die Wolkenwelt spielt ihre selbst
  });

  it('die Laternen gehen nacheinander an, vom Kopf zum anderen Ende; beim ersten Blick schon an: kein Lauf; reduzierte Bewegung: gleich an', () => {
    const wo = lavaWorld(2);
    const s = awake(wo);
    const A = lavaNoteOf('a');
    const knobs = lavaSpansOf(wo)[A]!.knobs;
    expect(lanternBodies(s, wo, AT)).toEqual([]); // erster Blick: nichts läuft
    const lit = { ...s, packs: withLavaLit({}, A), tick: s.tick + 1 };
    expect(lavaSweepsOf(wo, lit.packs, lit.tick).get(A)).toBe(lit.tick);
    const start = lanternBodies(lit, wo, AT);
    const caps = start.filter((b) => b.key === 'lava:kappe');
    expect(caps.length).toBeGreaterThan(0);
    expect(caps.length).toBeLessThanOrEqual(knobs.length);
    // in der Mitte des Laufs: vorn an, hinten noch Kappen
    const mid = { ...lit, tick: lit.tick + RUN / 2 };
    const half = lanternBodies(mid, wo, AT);
    for (const k of knobs) {
      const capped = half.some((b) => b.key === 'lava:kappe' && b.x === k.x && b.y === k.y);
      expect(capped).toBe(lightsAt(k) > RUN / 2);
    }
    expect(half.some((b) => b.key === 'lava:schein')).toBe(true);
    expect(lanternBodies(mid, wo, { ...AT, reduced: true })).toEqual([]);
    const done = { ...lit, tick: lit.tick + RUN + 5 };
    expect(lanternBodies(done, wo, AT)).toEqual([]);
    // das Paket zeichnet hier auch Wetter und Licht (Aufgabe 9: Berg, Blasen, Schlamm), aber keine Laterne mehr
    expect(pack.view?.bodies?.(done, wo, AT).filter((b) => b.id.startsWith('lava:laterne:'))).toEqual([]);
  });
});

describe('Rand der Lava: Hände wärmen', () => {
  it('die Figur hält die offenen Hände nach vorn (vor dem Körper, in Haut und Ärmel), sonst steht sie wie immer', () => {
    const parts = WARM_PARTS(LOOK);
    const front = Math.max(...figureParts(LOOK).map((p) => p[0] + p[3]));
    expect(parts.filter((p) => p[6] === LOOK.skin).every((p) => p[0] + p[3] > 0.25)).toBe(true);
    expect(parts.every((p) => [LOOK.skin, LOOK.sleeve].includes(p[6]))).toBe(true);
    expect(Math.max(...parts.map((p) => p[0] + p[3]))).toBeGreaterThanOrEqual(front);
  });

  it('beim Wärmen hängt keine Hand mehr an der Seite: zwei Hände vorn, nicht vier', () => {
    const still = figureParts(LOOK).filter(hangingArm);
    expect(still.filter((p) => p[6] === LOOK.skin)).toHaveLength(2); // stehend: die zwei hängenden Hände
    const warm = warmFigure(LOOK);
    expect(warm.filter((p) => p[6] === LOOK.skin && hangingArm(p))).toEqual([]);
    expect(warm.filter((p) => p[6] === LOOK.skin && p[2] < 0.5 && p[0] < 0.2)).toEqual([]);
    const hands = warm.filter((p) => p[6] === LOOK.skin && p[0] > 0.25 && p[2] > 0.4 && p[2] < 0.65);
    expect(hands).toHaveLength(2);
    expect(warm.slice(-WARM_PARTS(LOOK).length)).toEqual(WARM_PARTS(LOOK));
  });
});
