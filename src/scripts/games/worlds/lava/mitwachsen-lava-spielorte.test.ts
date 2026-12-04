// Spielorte der Lava-Welt (#96, Aufgabe 10, Plan docs/games/lavawelt.md): Zahlenpfad 1–9, Säulenorgel, Obsidianrutsche,
// Kullerglut und Steinmännchen liegen in jeder Welt (Seeds 1–20 im tiefen Lauf), erreichbar, nie an der Lava, nie im
// Zuhause oder im Ring des Stapftopfs; die Treppe der Orgel hat je eine Stufe und keine Naht über eins, die Rutsche geht
// nie bergauf; Hineinlaufen klingt (über `step`), die Kullerglut kullert zur Seite und rollt zurück, das Steinmännchen
// wächst bis drei und merkt es sich; Glitzi führt zu jedem Ort; Bild und Ton ohne Rot, ohne Gold, nichts Begehbares
// glüht. Nur mit dem Schalter (`tryLive('lava')`); ohne ihn bleibt die Welt des Kindes (mitwachsen-lava-live.test.ts).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import type { Cell } from '../../mitwachsen-cell';
import { cheers, type PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt } from '../../mitwachsen-ride-view';
import { SIGHT_OF } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { CAIRN_TOP, turmOf, withTurm } from './mitwachsen-lava-save';
import {
  CAIRN_SHOW,
  KULLER_BACK,
  KULLER_ROLL,
  OBSIDIAN,
  PLAY_SIGHTS,
  forgetKuller,
  grownNow,
  obsidian,
  obsidianRoute,
  rollSide,
  rolled,
} from './mitwachsen-lava-spielorte';
import { organSpots, slidePath } from './mitwachsen-lava-spielorte-place';
import {
  KULLER_SCORE,
  MAT_SPARE,
  cairnBoxes,
  cairnScore,
  cairnStamp,
  numBoxes,
  numScore,
  obsidianBoxes,
  obsidianFx,
  organScore,
  pipeBoxes,
  playBodies,
  playDeco,
  rollOffset,
} from './mitwachsen-lava-spielorte-look';
import { fieldsOf } from './mitwachsen-lava-wetter';
import { pack } from '.';
import { view } from './view-2d';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));
beforeEach(() => forgetKuller());

const SEEDS = seedsFor(seedRange(1, 20));
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = (x: number, y: number) => `${x},${y}`;
const EIGHT = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** Ein Zustand in der Lava-Welt mit der Figur auf (x, y), Lavator offen */
function standing(w: World, [x, y]: Point, extra: Partial<State> = {}): State {
  const s = initialState(w);
  return {
    ...s,
    sleeping: false,
    wokeAt: -1000,
    openGates: [...s.openGates, 'lava'],
    player: { ...s.player, x, y },
    tick: 5000,
    ...extra,
  };
}

/** Ein Spiel: der Zustand, den jeder Schritt ersetzt */
type G = { s: State };
/** Ein Befehl über die Regeln, mit dem Paket der Lava-Welt (und `more`); der Zustand im Spiel `g` wird ersetzt */
function play(g: G, w: World, cmd: Cmd, more: readonly (typeof pack)[] = []): GameEvent[] {
  const r = step(g.s, w, cmd, undefined, undefined, [pack, ...more]);
  g.s = r.state;
  return r.events;
}
const walk = (g: G, w: World, dir: 'n' | 's' | 'e' | 'w') => play(g, w, { type: 'move', dir });
const dirOf = (dx: number, dy: number) => (dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n');

const reddish = (hex: string) => {
  const [r, g] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16)];
  return r > 150 && g < 0.45 * r;
};
const boxColors = (bs: readonly Box[]) => bs.flatMap((b) => [b[6], b[7]]);
const partColors = (ps: readonly Part[]) => ps.flatMap((p) => [p[6], p[7] ?? p[6]]);

describe('Spielorte der Lava-Welt: Lage', () => {
  it.each(SEEDS)(
    'Seed %i: alle Spielorte liegen, erreichbar, nie an der Lava, nicht im Zuhause oder Ring; Orgel ohne Naht über eins',
    (seed) => {
      const w = lavaWorld(seed);
      const deco = (list: readonly (readonly [number, number])[]) => fieldsOf(w, list).map((p) => w.cell(...p).deco);
      expect(deco(LAVA.play.numpath)).toEqual(Array(9).fill('lavanum'));
      expect(fieldsOf(w, LAVA.play.numpath).map((p) => w.cell(...p).note)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const organ = organSpots();
      expect(deco(organ.steps.map((s) => s.at))).toEqual(Array(5).fill('lavaorgan'));
      expect(deco(organ.pipes.map((s) => s.at))).toEqual(Array(10).fill('lavapipe'));
      expect(deco(slidePath())).toEqual(Array(slidePath().length).fill('obsidian'));
      expect(deco(LAVA.play.kuller)).toEqual(Array(LAVA.play.kuller.length).fill('kullerglut'));
      expect(deco(LAVA.play.cairns)).toEqual(Array(3).fill('cairn'));
      const bed = w.homes.lava.bed;
      const seen = new Set(reachable(w, ['lava'], [bed[0] + 1, bed[1]]).map((p) => key(...p)));
      const walkable = [...LAVA.play.numpath, ...organ.steps.map((s) => s.at), ...slidePath(), ...LAVA.play.kuller];
      for (const p of fieldsOf(w, walkable)) {
        expect(seen.has(key(...p)), key(...p)).toBe(true);
        expect(w.cell(...p).solid).toBe(false);
      }
      for (const p of fieldsOf(w, [...walkable, ...LAVA.play.cairns, ...organ.pipes.map((s) => s.at)])) {
        const c = w.cell(...p);
        expect(c.lane).toBeUndefined();
        expect(c.garden).toBeFalsy();
        expect(w.realm(...p)).toBe('lava');
        for (const [dx, dy] of EIGHT) expect(w.cell(p[0] + dx, p[1] + dy).ground).not.toBe('lava');
      }
      // jedes Steinmännchen hat ein erreichbares Feld daneben
      for (const p of fieldsOf(w, LAVA.play.cairns))
        expect(EIGHT.slice(0, 4).some(([dx, dy]) => seen.has(key(p[0] + dx, p[1] + dy)))).toBe(true);
      // Säulenorgel: keine Naht über eins zwischen zwei begehbaren Feldern rund um die Treppe (auch an ihren Enden)
      const steps = fieldsOf(
        w,
        organ.steps.map((st) => st.at),
      );
      for (const [x, y] of steps)
        for (const [dx, dy] of EIGHT.slice(0, 4)) {
          const h = standHeight(w, ['lava'], x + dx, y + dy);
          if (h !== null) expect(Math.abs(h - w.cell(x, y).h), `${x + dx},${y + dy}`).toBeLessThanOrEqual(1);
        }
      const { at: o } = LAVA.play.organ;
      const [first, last] = fieldsOf(w, [
        [o[0] - 1, o[1]],
        [o[0] + 5, o[1]],
      ]);
      expect(standHeight(w, ['lava'], ...first!)).toBe(w.cell(...steps[0]!).h - 1);
      expect(standHeight(w, ['lava'], ...last!)).toBe(w.cell(...steps[4]!).h - 1);
      // niemand wohnt auf einem Spielort
      const places = new Set(fieldsOf(w, [...walkable, ...LAVA.play.cairns]).map((p) => key(...p)));
      for (const a of initialState(w).animals) expect(places.has(key(a.x, a.y)), a.id).toBe(false);
    },
  );

  it('Säulenorgel: Treppe 1, 2, 3, 2, 1 über dem Sand; Pfeifen fest davor und dahinter', () => {
    const w = lavaWorld(1);
    const organ = organSpots();
    const at = fieldsOf(
      w,
      organ.steps.map((s) => s.at),
    );
    const base = w.cell(...fieldsOf(w, [[LAVA.play.organ.at[0] - 1, LAVA.play.organ.at[1]]])[0]!).h;
    expect(at.map((p) => w.cell(...p).h - base)).toEqual([1, 2, 3, 2, 1]);
    expect(at.map((p) => w.cell(...p).note)).toEqual([0, 1, 2, 3, 4]);
    for (const p of fieldsOf(
      w,
      organ.pipes.map((s) => s.at),
    ))
      expect(w.cell(...p).solid).toBe(true);
    // die Naht prüft die Lage je Seed (oben)
  });

  it('Obsidianrutsche: vom obersten Terrassenrand bis an den Rand des Dampftals, nie bergauf, ohne Lava', () => {
    const w = lavaWorld(2);
    const r = obsidianRoute(w)!;
    expect(r).toBeDefined();
    const hs = r.path.map((p) => w.cell(...p).h);
    for (let i = 1; i < hs.length; i++) expect(hs[i]!).toBeLessThanOrEqual(hs[i - 1]!);
    expect(hs[0]).toBe(LAVA.zones.terrassen.peak.h);
    expect(hs.at(-1)).toBe(LAVA.floor);
    expect(r.path.length).toBeGreaterThan(25);
    expect(r.seats.out.length).toBeGreaterThan(3);
    const [cx, cy] = fieldsOf(w, [LAVA.zones.dampftal.at])[0]!;
    const [ex, ey] = r.stops.out;
    expect(Math.hypot(ex - cx, ey - cy)).toBeLessThan(LAVA.zones.dampftal.r + 3); // am Rand des Dampftals
    const spec = RIDES.find((x) => x.id === OBSIDIAN)!;
    expect(spec.slide).toBe(true);
    expect(spec.gate).toBe('lava');
    // die Dauer: 60 bis 90 Takte (die Fahr-Engine rechnet das Tempo aus der Länge)
    expect(r.path.length / spec.pace!).toBeLessThan(spec.ticks[1]);
    // nur mit offenem Lavator
    expect(obsidian.route(w, { packs: {}, openGates: [] })).toBeUndefined();
    expect(obsidian.route(w, { packs: {}, openGates: ['lava'] })).toBe(r);
  });
});

describe('Spielorte der Lava-Welt: Regeln', () => {
  it('Zahlenpfad: jeder Stein klingt beim Betreten mit seiner Zahl, nichts wird gespeichert', () => {
    const w = lavaWorld(1);
    const path = fieldsOf(w, LAVA.play.numpath);
    const [x, y] = path[3]!;
    // von einem begehbaren Nachbarn auf den Stein 4
    const from = EIGHT.slice(0, 4).find(
      ([dx, dy]) => standHeight(w, ['lava'], x - dx, y - dy) !== null && !w.cell(x - dx, y - dy).deco,
    )!;
    const g = { s: standing(w, [x - from[0], y - from[1]]) };
    const packs = g.s.packs;
    const ev = walk(g, w, dirOf(from[0], from[1]));
    expect(ev).toContainEqual({ type: 'lavanum', x, y, n: 4 });
    expect([g.s.player.x, g.s.player.y]).toEqual([x, y]);
    expect(g.s.packs).toEqual(packs);
    expect(SIGHT_OF.lavanum).toBe('lava:zahlenpfad');
  });

  it('Säulenorgel: hinauf je eine Stufe, jede Säule klingt mit ihrem Ton', () => {
    const w = lavaWorld(1);
    const at = fieldsOf(
      w,
      organSpots().steps.map((s) => s.at),
    );
    const [x0, y0] = at[0]!;
    const [dx, dy] = [at[1]![0] - x0, at[1]![1] - y0];
    const g = { s: standing(w, [x0 - dx, y0 - dy]) };
    const heard: number[] = [];
    for (let i = 0; i < 5; i++) {
      for (const e of walk(g, w, dirOf(dx, dy))) if (e.type === 'organ') heard.push(e.n);
      g.s.tick += 3;
    }
    expect(heard).toEqual([0, 1, 2, 3, 4]);
    expect([g.s.player.x, g.s.player.y]).toEqual(at[4]);
    expect(SIGHT_OF.organ).toBe('lava:orgel');
  });

  it('Kullerglut: kullert quer zur Seite, wo Platz ist, rollt nach `KULLER_BACK` Takten zurück; die Figur läuft weiter', () => {
    const w = lavaWorld(1);
    const [x, y] = fieldsOf(w, LAVA.play.kuller)[1]!;
    const g = { s: standing(w, [x, y + 1]) };
    const tick = g.s.tick;
    const ev = walk(g, w, 'n');
    const k = ev.find((e): e is Extract<PackEvent, { type: 'kuller' }> => e.type === 'kuller')!;
    expect(k).toBeDefined();
    expect([g.s.player.x, g.s.player.y]).toEqual([x, y]);
    expect(Math.abs(k.dx) + Math.abs(k.dy)).toBe(1);
    expect(k.dy).toBe(0); // quer zur Laufrichtung
    expect(rolled(x, y, tick)).toMatchObject({ dx: k.dx, dy: k.dy, since: 0 });
    expect(rolled(x, y, tick + KULLER_BACK)).toBeUndefined();
    expect(SIGHT_OF.kuller).toBe('lava:kullerglut');
    // kein Platz quer: geradeaus; nirgends: bleibt
    const solid = (): Cell => ({ h: 1, ground: 'basalt', deco: 'rock', region: 'lava', solid: true });
    const open = (): Cell => ({ h: 1, ground: 'basalt', deco: null, region: 'lava', solid: false });
    expect(rollSide({ x: 0, y: 1 }, 0, 0, (cx) => (cx === 0 ? open() : solid()))).toEqual([0, -1]);
    expect(rollSide({ x: 0, y: 1 }, 0, 0, () => solid())).toEqual([0, 0]);
    expect(KULLER_ROLL).toBe(2);
  });

  it('Steinmännchen: jedes Hineinlaufen setzt einen Stein obendrauf (bis drei, gespeichert), danach klackt es nur', () => {
    const w = lavaWorld(1);
    const [x, y] = fieldsOf(w, LAVA.play.cairns)[0]!;
    const side = EIGHT.slice(0, 4).find(([dx, dy]) => standHeight(w, ['lava'], x + dx, y + dy) !== null)!;
    const g = { s: standing(w, [x + side[0], y + side[1]]) };
    const stages: (number | undefined)[] = [];
    const bumps: PackEvent[] = [];
    for (let i = 0; i < 4; i++) {
      const e = walk(g, w, dirOf(-side[0], -side[1])).find((v) => v.type === 'cairn');
      if (e?.type === 'cairn') bumps.push(e);
      stages.push(e?.type === 'cairn' ? (e.full ? -e.stage : e.stage) : undefined);
      if (i === 2) expect(grownNow(g.s.tick)?.stage).toBe(3);
      g.s.tick += 5;
    }
    expect(stages).toEqual([1, 2, 3, -3]);
    expect(bumps.map(cheers)).toEqual([true, true, true, false]); // voll: nur der Klack, kein Hüpfer, kein Sichern
    expect(turmOf(g.s.packs, 0)).toBe(CAIRN_TOP);
    expect([g.s.player.x, g.s.player.y]).toEqual([x + side[0], y + side[1]]); // sie bleibt stehen
    expect(grownNow(g.s.tick + CAIRN_SHOW)).toBeUndefined();
    expect(SIGHT_OF.cairn).toBe('lava:steinmaennchen');
  });

  it('Spielstand der Steinmännchen: fehlt oder kaputt zählt 0, andere Felder bleiben', () => {
    expect(turmOf({}, 0)).toBe(0);
    expect(turmOf({ lava: { turm: 'x' } }, 0)).toBe(0);
    expect(turmOf({ lava: { turm: [2, 9, 1.5] } }, 1)).toBe(CAIRN_TOP);
    expect(turmOf({ lava: { turm: [2, 9, 1.5] } }, 2)).toBe(0);
    const p = withTurm({ lava: { platten: 7, turm: [1] } }, 2, 2);
    expect(p).toEqual({ lava: { platten: 7, turm: [1, 0, 2] } });
    expect(cairnStamp(p)).toBe('turm:102');
  });

  it('Glitzi führt zu jedem Spielort (Sehenswürdigkeiten vom ersten Besuch an), die Rutsche über ihren Halt', () => {
    const w = lavaWorld(1);
    const s = standing(w, w.homes.lava.bed);
    const ids = pack.sights!.map((x) => x.id);
    for (const id of ['lava:zahlenpfad', 'lava:orgel', 'lava:kullerglut', 'lava:steinmaennchen', 'halt:obsidian'])
      expect(ids).toContain(id);
    for (const sight of PLAY_SIGHTS) {
      const cells = sight.cells(w, s);
      expect(cells.length, sight.id).toBe(1);
      expect('ready' in sight).toBe(false); // vom ersten Besuch an, überall
      const call = sight.call(w, cells[0]!);
      expect(SIGHT_OF[(call as PackEvent).type], sight.id).toBe(sight.id);
    }
    // das Steinmännchen: das erste, das noch nicht voll ist; alle voll: keins
    const cairn = PLAY_SIGHTS.find((x) => x.id === 'lava:steinmaennchen')!;
    const cairns = fieldsOf(w, LAVA.play.cairns);
    expect(cairn.cells(w, s)).toEqual([cairns[0]]);
    expect(cairn.cells(w, { ...s, packs: { lava: { turm: [CAIRN_TOP] } } })).toEqual([cairns[1]]);
    expect(cairn.cells(w, { ...s, packs: { lava: { turm: [CAIRN_TOP, CAIRN_TOP, CAIRN_TOP] } } })).toEqual([]);
    const halt = pack.sights!.find((x) => x.id === 'halt:obsidian')!;
    expect(halt.cells(w, s)).toEqual([obsidianRoute(w)!.stops.home]);
  });
});

describe('Spielorte der Lava-Welt: Bild und Ton', () => {
  it('Dinge ohne Rot und ohne Aktionsgold; die Ziffer gedämpft, erst über der Figur hell', () => {
    const w = lavaWorld(1);
    const cell = (deco: Cell['deco'], note?: number): Cell => ({
      h: 1,
      ground: 'basalt',
      deco,
      region: 'lava',
      solid: false,
      note,
    });
    const all = [
      ...numBoxes(cell('lavanum', 7), 0, 0),
      ...pipeBoxes(cell('lavapipe', 2), 0, 0),
      ...obsidianBoxes(cell('obsidian'), 0, 0),
      ...cairnBoxes(cell('cairn', 0), 0, 0, 3),
    ];
    for (const c of boxColors(all)) {
      expect(reddish(c), c).toBe(false);
      expect(c).not.toBe(ACTION_GOLD);
    }
    expect(boxColors(numBoxes(cell('lavanum', 7), 0, 0))).not.toContain(C.numlit);
    expect(all.some((b) => b[9]?.halo)).toBe(false); // nichts Begehbares glüht
    expect(cairnBoxes(cell('cairn', 0), 0, 0, 0)).toHaveLength(1);
    expect(cairnBoxes(cell('cairn', 0), 0, 0, 3)).toHaveLength(7);
    expect(playDeco(w, cell('kullerglut'), 0, 0, { now: 0, reduced: false, picked: {}, packs: {} })).toEqual([]);
    expect(
      playDeco(w, cell('cairn', 1), 0, 0, { now: 0, reduced: false, picked: {}, packs: { lava: { turm: [0, 2] } } }),
    ).toHaveLength(5);
    expect(view.decos.lavanum).toBe(playDeco);
  });

  it('Körper: Ziffer über der Figur auf dem Zahlenstein, Kullerglut an ihrem Platz und gerollt, die Rutsche mit Matte und Kissen', () => {
    const w = lavaWorld(1);
    const p = fieldsOf(w, LAVA.play.numpath)[5]!;
    const on = playBodies(standing(w, p), w, AT);
    const digit = on.find((b) => b.id === 'lava:ziffer')!;
    expect(digit.key).toBe('lava:ziffer:6');
    expect(partColors(digit.parts)).toContain(C.numlit);
    const kuller = on.filter((b) => b.key === 'lava:kuller');
    expect(kuller).toHaveLength(LAVA.play.kuller.length);
    for (const b of kuller) expect(b.parts.some((part) => !!part[9]?.halo)).toBe(false);
    // Rutsche: Matte oben, Kissen unten (nur in der Lava-Welt)
    const top = obsidianRoute(w)!.stops.home;
    const near = playBodies(standing(w, [top[0], top[1]]), w, AT);
    expect(near.map((b) => b.id)).toEqual(expect.arrayContaining(['obsidian:kissen', 'ride:obsidian']));
    // unterwegs: Glitzi sitzt sichtbar neben der Figur auf der Matte (`perch`, `spare`), sonst kein Platz
    expect(RIDES.find((r) => r.id === OBSIDIAN)?.perch).toBe(true);
    const go = {
      id: OBSIDIAN,
      phase: 'go',
      at: 0,
      pos: 3,
      speed: 1,
      to: 'out',
      feast: false,
      jingleAt: 0,
      greeted: [],
    };
    const glitzi = {
      ...standing(w, top).animals[0]!,
      id: 'wolken:drache:0',
      aboard: true as const,
      aloft: true as const,
    };
    const rideOf = (s: State) => playBodies(s, w, AT).find((b) => b.id === 'ride:obsidian')!;
    const riding = standing(w, top, { ride: go as State['ride'] });
    expect(rideOf({ ...riding, animals: [...riding.animals, glitzi] }).spare).toEqual(MAT_SPARE);
    expect(rideOf(riding).spare).toBeUndefined();
    expect(rideOf(standing(w, top)).spare).toBeUndefined();
    // gerollt: zwei Felder zur Seite, bei reduzierter Bewegung gleich dort
    expect(rollOffset(0, false)).toBe(0);
    expect(rollOffset(10, false)).toBe(KULLER_ROLL);
    expect(rollOffset(KULLER_BACK, false)).toBe(0);
    expect(rollOffset(0, true)).toBe(KULLER_ROLL);
  });

  it('Töne tief und warm: Zahlenpfad aufwärts, Orgel tief, Kullerglut summt, Steinmännchen klackt; Rutsche hat ihr Signal', () => {
    const roots = Array.from({ length: 9 }, (_, i) => numScore(i + 1)[0]![0]);
    for (let i = 1; i < 9; i++) expect(roots[i]!).toBeGreaterThan(roots[i - 1]!);
    for (let n = 0; n < 5; n++) expect(organScore(n)[0]![0]).toBeLessThan(250);
    expect(KULLER_SCORE.length).toBeGreaterThan(1);
    expect(cairnScore(3, true)).toHaveLength(1);
    expect(cairnScore(2)).toHaveLength(2);
    for (const what of ['board', 'go', 'arrive', 'alight', 'nudge'] as const)
      expect(obsidianFx({ type: 'ride', what, id: OBSIDIAN, x: 0, y: 0 })!.score.length, what).toBeGreaterThan(0);
    expect(obsidianFx({ type: 'ride', what: 'go', id: 'topf', x: 0, y: 0 })).toBeUndefined();
    for (const e of [
      { type: 'lavanum', x: 0, y: 0, n: 3 },
      { type: 'organ', x: 0, y: 0, n: 1 },
      { type: 'kuller', x: 0, y: 0, dx: 1, dy: 0 },
      { type: 'cairn', x: 0, y: 0, n: 0, stage: 1 },
    ] as PackEvent[])
      expect(view.score!(e)?.length, e.type).toBeGreaterThan(0);
  });
});

describe('Spielorte der Lava-Welt: Obsidianrutsche fährt', () => {
  it('Hineinlaufen in die Matte: gleitet bis an den Fuß, steigt aus, die erste Fahrt ist gemerkt', () => {
    const w = worldOf(1, [EIS_PACK, LAVA_PACK, FAHRT_PACK]);
    const r = obsidianRoute(w)!;
    const [hx, hy] = r.stops.home;
    const from = EIGHT.slice(0, 4)
      .map(([dx, dy]) => [hx + dx, hy + dy] as Point)
      .find((p) => standHeight(w, ['lava'], ...p) !== null && !r.on.has(key(...p)))!;
    const g = { s: standing(w, from) };
    play(g, w, { type: 'move', dir: dirOf(hx - from[0], hy - from[1]), fresh: true }, [FAHRT_PACK]);
    expect(g.s.ride?.id).toBe(OBSIDIAN);
    const at: Record<string, number> = {};
    for (let i = 0; i < 200 && g.s.ride; i++)
      for (const e of play(g, w, { type: 'tick' }, [FAHRT_PACK]))
        if (e.type === 'ride' && e.id === OBSIDIAN) at[e.what] ??= i;
    expect(g.s.ride).toBeUndefined();
    expect(at.arrive! - at.go!).toBeGreaterThanOrEqual(60); // 6 bis 9 s hinab
    expect(at.arrive! - at.go!).toBeLessThanOrEqual(92);
    const [ex, ey] = r.stops.out;
    expect(Math.max(Math.abs(g.s.player.x - ex), Math.abs(g.s.player.y - ey))).toBeLessThanOrEqual(2);
    expect((g.s.packs.fahrt as Record<string, { stage: string }>)[OBSIDIAN]?.stage).toBe('offen');
  });
});
