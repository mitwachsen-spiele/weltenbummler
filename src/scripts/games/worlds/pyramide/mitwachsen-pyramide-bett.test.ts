// Bettkammer, Mond-Knopf, Aufwachen und Glitzi drinnen (#234 P10) an der gebauten Pyramide in der Wüste (beide
// Schalter nur hier an): der Mond-Knopf nur drinnen am Abend, Schlaf im Himmelbett, Aufwachen mit Blick zur Tür und dem
// Sonnenstrahl, Glitzi als Licht (fliegt vor der Figur) und Wegweiser (Sehenswürdigkeiten je Art auf der Etage, wartet
// an der nächsten Biegung), die Spieluhr und das Himmelbett.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SPECIES } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { bedtime } from '../../mitwachsen-bedtime';
import {
  BEAM_REACH,
  COMPANION,
  MORNING,
  beamCells,
  companionIn,
  companionSpot,
  morningOf,
  palTarget,
} from '../../mitwachsen-inside-begleiter';
import { TALL, tallCells, thingsCut } from '../../mitwachsen-inside-camera';
import { lightsOf } from '../../mitwachsen-inside-2d';
import { INSIDE_FADE, INSIDE_RULES, insideMond } from '../../mitwachsen-inside-rules';
import { insideGrid } from '../../mitwachsen-inside-look';
import { withBeings } from '../../mitwachsen-inside-wesen';
import { insideSound, mondShown } from '../../mitwachsen-raus-ui';
import { AHEAD_INSIDE, aheadOf, bendAhead, innenSight } from '../../mitwachsen-sight';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { insideDrawn, type InsideView3D } from '../../mitwachsen-view-3d';
import { createWorld, type World } from '../../mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { pack } from './index';
import { SPIELUHR, pyramideNight } from './mitwachsen-pyramide-bett';
import { GLITZI_ZIELE, PYRAMIDE_SIGHTS, floorOf } from './mitwachsen-pyramide-glitzi';
import { PYRAMIDE_COLORS, bedParts } from './mitwachsen-pyramide-look';
import { PYRAMIDE_WESEN, wesenOf } from './mitwachsen-pyramide-wesen';

const RULES = [SAND_PACK, PYRAMIDE_PACK];
const AWAKE = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, innen: { wach: ['pyramide'] } };

beforeEach(() => {
  tryLive('sand');
  tryInside('pyramide');
});
afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

let built: World | undefined;
const world = () => (built ??= createWorld(1, RULES));
const way = () => world().insides!.get('pyramide')!;

/** Wach an Feld `p`, Stufe 4, Sandtor offen, Tür wach; `late`: Abend nach der Medienzeit */
function at(p: readonly [number, number], late = false, dir: Dir = 's'): State {
  const s = initialState(world(), { openGates: ['sand'], packs: structuredClone(AWAKE) }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, late, player: { x: p[0], y: p[1], dir } };
}
function go(s: State, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, world(), c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const MOND: Cmd = { type: 'mond' };
/** Tief drinnen: der Absatz im Irrgarten (die erste Treppe der Halle führt dorthin) */
const deep = () => [...way().stairs.values()][0]!.to;

describe('Mond-Knopf (P10): nur drinnen am Abend, dann ins Himmelbett', () => {
  it('drinnen am Abend: kurz abblenden, dann schläft die Figur im Bett der Bettkammer (Gute Nacht wie im Bett)', () => {
    const w = world();
    const { s, events } = go(at(deep(), true), MOND);
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.pyramide.bed]);
    const e = events.filter((x) => x.type === 'inside');
    expect(e).toEqual([{ type: 'inside', what: 'mond', region: 'pyramide', fade: INSIDE_FADE.mond }]);
    expect(events.map((x) => x.type)).toContain('sleep');
    expect(s.day).toBe(at(deep(), true).day + 1); // ein Schlaf wie jeder: Welten und Türen öffnen weiter über Schlaf
  });

  it('kein „Spiel früh beenden“: vor dem Abend, draußen, im Schlaf und im Fahrzeug tut er nichts', () => {
    const w = world();
    const porch = way().porch[0]!;
    for (const s0 of [at(deep(), false), at(porch, true), { ...at(deep(), true), sleeping: true }]) {
      const { s, events } = go(s0, MOND);
      expect(events.filter((e) => e.type === 'inside' || e.type === 'sleep')).toEqual([]);
      expect(s.player).toEqual(s0.player);
    }
    const riding = { ...at(deep(), true), ride: {} } as unknown as State;
    expect(insideMond(riding, w, [])).toBe(false);
  });

  it('der Knopf erscheint in der Bett-Blase nur, wo die Regeln ihn erlauben; er ist still (das Schlaflied folgt)', () => {
    const w = world();
    expect(mondShown(w, at(deep(), true), 'bed')).toBe(true);
    expect(mondShown(w, at(deep(), false), 'bed')).toBe(false);
    expect(mondShown(w, at(way().porch[0]!, true), 'bed')).toBe(false);
    expect(mondShown(w, { ...at(deep(), true), sleeping: true }, 'bed')).toBe(false);
    // nur in der Blase „ins Bett“: eine andere Blase am Abend zeigt ihn nicht (eine Regel für Blase und Befehl)
    for (const kind of ['yawn', undefined]) expect(mondShown(w, at(deep(), true), kind)).toBe(false);
    const heard: string[] = [];
    const sfx = { bell: () => heard.push('bell'), pling: () => heard.push('pling'), wake: () => heard.push('wake') };
    insideSound(sfx, { type: 'inside', what: 'mond', region: 'pyramide', fade: 500 });
    expect(heard).toEqual([]);
  });

  it('die Regeln der Pyramide reichen den Mond-Knopf mit den Wesen durch', () => {
    expect(INSIDE_RULES.mond).toBe(insideMond);
    expect(withBeings(INSIDE_RULES, PYRAMIDE_WESEN).mond).toBe(insideMond);
    expect(pack.rules?.inside?.mond).toBe(insideMond);
  });
});

describe('Aufwachen in der Bettkammer (P10)', () => {
  it('nach dem Schlaf mit Blick hinaus zur Tür, der Sonnenstrahl fällt herein und vergeht in 30 s', () => {
    const asleep = go(at(deep(), true), MOND).s;
    let s = asleep;
    for (let i = 0; i < SLEEP_LOCK; i++) s = go(s, { type: 'tick' }).s;
    expect(morningOf(s)).toBe(0); // im Schlaf kein Strahl
    const awake = go(s, { type: 'move', dir: 's' }).s;
    expect(awake.sleeping).toBe(false);
    expect(world().realm(awake.player.x, awake.player.y)).toBe('pyramide');
    expect(awake.player.dir).toBe(way().outward);
    expect(morningOf(awake)).toBe(1);
    const half = { ...awake, tick: awake.wokeAt + MORNING / 2 };
    expect(morningOf(half)).toBeCloseTo(0.25);
    expect(morningOf({ ...awake, tick: awake.wokeAt + MORNING })).toBe(0);
  });

  it('der Strahl liegt hinter der Tür drinnen, höchstens so weit hinein, nie auf einer Wand', () => {
    const w = world();
    const grid = insideGrid(w, way());
    const cells = beamCells(grid, way());
    expect(cells.length).toBeGreaterThan(way().inner.length);
    expect(cells.length).toBeLessThanOrEqual(way().inner.length * (BEAM_REACH + 1));
    for (const c of cells) {
      expect(grid.cell(c.x, c.y).wall).toBe(false);
      expect(c.k).toBeGreaterThan(0);
    }
    for (const [x, y] of way().inner) expect(cells.find((c) => c.x === x && c.y === y)?.k).toBe(1);
  });

  it('im Schlaf zeichnet die Ansicht drinnen weiter (von oben über dem Bett), die Pfeile bleiben wie im Schlaf', () => {
    const own = { realm: 'pyramide' } as InsideView3D;
    const views = { inside: (r: string) => (r === 'pyramide' ? own : undefined) };
    const asleep = { ...at(world().homes.pyramide.bed), sleeping: true };
    expect(insideDrawn(views, world(), asleep, false)).toBe(own);
    expect(insideDrawn(views, world(), at(deep()), false)).toBeUndefined(); // wach und ohne Schulter: wie bisher
    expect(insideDrawn(views, world(), at(deep()), true)).toBe(own);
  });
});

describe('Glitzi als Licht (P10)', () => {
  const glitzi = (p: readonly [number, number], extra: object = {}) => ({
    id: 'wolken:drache',
    species: 'drache' as const,
    x: p[0],
    y: p[1],
    dir: 's' as Dir,
    buddy: true as const,
    ...extra,
  });

  it('der Begleiter ist der in der Gegend, nicht wer am Halt wartet oder draußen ist', () => {
    const w = world();
    const inside = deep();
    expect(companionIn({ animals: [glitzi(inside)] }, w, 'pyramide')).toMatchObject({ lead: false, nap: false });
    expect(companionIn({ animals: [glitzi(inside, { aloft: true })] }, w, 'pyramide')?.lead).toBe(true);
    expect(companionIn({ animals: [glitzi(inside, { nap: true })] }, w, 'pyramide')?.nap).toBe(true);
    expect(companionIn({ animals: [glitzi(inside, { bench: true })] }, w, 'pyramide')).toBeNull();
    expect(companionIn({ animals: [glitzi(way().porch[0]!)] }, w, 'pyramide')).toBeNull();
    expect(companionIn({ animals: [{ ...glitzi(inside), buddy: undefined }] }, w, 'pyramide')).toBeNull();
  });

  it('er fliegt vor der Figur in ihrer Blickrichtung, über Kopfhöhe; vor einer Wand dicht vor ihr, nie in der Wand', () => {
    const w = world();
    const grid = insideGrid(w, way());
    let open = 0;
    let wall = 0;
    for (const [x, y] of grid.floors)
      for (let q = 0; q < 4; q++) {
        const pose = { x, y, z: grid.cell(x, y).h, quarter: q };
        const [sx, sz, sy] = companionSpot(grid.cell, pose, 0, true);
        const d = Math.hypot(sx - x - 0.5, sy - y - 0.5);
        expect(sz).toBeGreaterThanOrEqual(pose.z + COMPANION.up - 1e-9); // auf einer Rampe über ihrem Boden dort
        expect(sz).toBeLessThanOrEqual(pose.z + COMPANION.up + 2);
        if (d > 1) open++;
        else wall++;
        expect(grid.cell(Math.floor(sx), Math.floor(sy)).wall && d > 1).toBe(false);
        const [fx, fy] = DIRS[(['n', 'e', 's', 'w'] as const)[q]!];
        expect((sx - x - 0.5) * fx + (sy - y - 0.5) * fy).toBeGreaterThan(0); // immer vor ihr
      }
    expect(open).toBeGreaterThan(wall);
  });

  it('führt er, fliegt er in jeder Ansicht über seinem Wartefeld, so hoch wie sonst; von oben an seinem Feld wie in 2D', () => {
    const w = world();
    const grid = insideGrid(w, way());
    const [x, y] = deep();
    const pose = { x, y, z: grid.cell(x, y).h, quarter: 0 };
    const [gx, gy] = [x + 1, y];
    const floor = grid.cell(gx, gy).h;
    const lead = { x: gx, y: gy, lead: true, nap: false };
    for (const kind of ['schulter', 'oben'] as const)
      expect(palTarget(grid.cell, lead, false, pose, kind, 0, true)).toEqual([
        gx + 0.5,
        floor + COMPANION.up,
        gy + 0.5,
      ]);
    // nicht führend: über der Schulter vor der Figur, von oben an seinem Feld der Regeln
    const walk = { ...lead, lead: false };
    expect(palTarget(grid.cell, walk, false, pose, 'schulter', 0, true)).toEqual(
      companionSpot(grid.cell, pose, 0, true),
    );
    const top = palTarget(grid.cell, walk, false, pose, 'oben', 0, true);
    expect(top).toEqual([gx + 0.5, floor + COMPANION.up, gy + 0.5]);
    // 2D von oben: sein Licht liegt am selben Feld wie in 3D von oben (eine Regel für beide)
    const s = { ...at(deep()), animals: [glitzi([gx, gy])] as unknown as State['animals'] };
    const dark = { hole: 2, door: 2, most: 8, companion: 2.5 } as unknown as Parameters<typeof lightsOf>[2];
    const hole = lightsOf(grid, way(), dark, s, w, 'pyramide')[0]!;
    expect([hole.x, hole.y]).toEqual([top[0], top[2]]);
    // schlafend: am Boden auf seinem Feld
    expect(palTarget(grid.cell, { ...walk, nap: true }, false, pose, 'schulter', 0, true)).toEqual([
      gx + 0.5,
      floor,
      gy + 0.5,
    ]);
  });

  it('er fliegt mit dem Flügelschlag seines Pakets, sobald es da ist (sonst still)', () => {
    expect(SPECIES.drache.flaps === undefined || SPECIES.drache.flaps.length > 1).toBe(true);
  });
});

describe('Glitzi zeigt den Weg (P10)', () => {
  it('je Art eine Sehenswürdigkeit, gefunden, sobald ein Wesen der Art antwortet (nicht beim Melden)', () => {
    // seit P11 dazu der Spiegel (Glitzi führt mit der Sonnenkugel dorthin)
    expect(PYRAMIDE_SIGHTS.map((x) => x.id).sort()).toEqual(
      [...Object.keys(GLITZI_ZIELE), 'spiegel'].map(innenSight).sort(),
    );
    expect(pack.sights).toBe(PYRAMIDE_SIGHTS);
    for (const c of Object.values(GLITZI_ZIELE)) expect(c).not.toBe('#f0a531');
  });

  it('es lockt nur zu Wesen auf der Etage der Figur; in der Halle der Skarabäus', () => {
    const w = world();
    const landing = way().landing[0]!;
    const hall = (sight: string) => PYRAMIDE_SIGHTS.find((x) => x.id === innenSight(sight))!.cells(w, at(landing));
    expect(hall('skarabaeus').length).toBeGreaterThan(0);
    expect(hall('mumie')).toEqual([]);
    expect(hall('pharao')).toEqual([]);
    const maze = PYRAMIDE_SIGHTS.find((x) => x.id === innenSight('mumie'))!.cells(w, at(deep()));
    expect(maze.length).toBeGreaterThan(0);
    for (const p of maze) expect(floorOf(w, p)).toBe(floorOf(w, deep()));
  });

  it('in ein Wesen gelaufen: seine Art ist gefunden', () => {
    const w = world();
    const krug = wesenOf(w).find((b) => b.kind === 'krug')!;
    const [cx, cy] = krug.cells[0]!;
    const [dx, dy] = DIRS[krug.dir];
    const toward = (Object.entries(DIRS).find(([, d]) => d[0] === -dx && d[1] === -dy)![0] ?? 'n') as Dir;
    const { s } = go(at([cx + dx, cy + dy], false, toward), { type: 'move', dir: toward });
    expect(s.found).toContain(innenSight('krug'));
  });

  it('läuft Jonas im Irrgarten, fliegt der Freund (oder Glitzi als Begleiter) voraus zu einem Wesen dieser Etage', () => {
    const w = world();
    const way0 = [...way().stairs.values()][0]!;
    let s: State = { ...at(way0.to, false, way0.dir), tick: 1000, wokeAt: 0 };
    let friend: { id: string; x: number; y: number } | undefined;
    for (let t = 0; t < 60 && !friend; t++) {
      s = go(s, t % 5 === 0 ? { type: 'move', dir: s.player.dir } : { type: 'tick' }).s;
      friend = s.lure?.friend;
    }
    expect(s.lure?.goal?.id.startsWith('innen:')).toBe(true);
    expect(friend?.id.startsWith('innen:')).toBe(true);
    expect(floorOf(w, [friend!.x, friend!.y])).toBe(floorOf(w, way0.to));
  });

  it('drinnen wartet er an der nächsten Biegung, höchstens AHEAD_INSIDE Schritte voraus, die Figur sieht ihn', () => {
    const w = world();
    const s = at(deep());
    const path: [number, number][] = [];
    const [x0, y0] = deep();
    const dir = DIRS[[...way().stairs.values()][0]!.dir];
    for (let i = 0; i < 10; i++) path.push([x0 + dir[0] * i, y0 + dir[1] * i]);
    const i = bendAhead(s, w, path);
    expect(i).toBeGreaterThanOrEqual(1);
    expect(i).toBeLessThanOrEqual(AHEAD_INSIDE);
    // gegen eine Wand gesehen nur ein Schritt
    expect(bendAhead(s, w, [deep(), [x0 + dir[0], y0 + dir[1]], [x0 - 40, y0 - 40]])).toBe(1);
    // der Freund steht drinnen auf begehbarem Boden der Etage
    const goal = PYRAMIDE_SIGHTS.find((x) => x.id === innenSight('mumie'))!.cells(w, s)[0]!;
    const f = aheadOf(s, w, goal);
    expect(floorOf(w, f)).toBe(floorOf(w, deep()));
  });
});

describe('Spieluhr und Himmelbett (P10)', () => {
  it('die Spieluhr: einmal nach dem Schlaflied, nur im Himmelbett, leise, aus der Pentatonik, ohne Licht zu löschen', () => {
    const w = world();
    const bed = w.homes.pyramide.bed;
    const asleep = { ...at(bed), sleeping: true, player: { x: bed[0], y: bed[1], dir: 's' as Dir } };
    expect(pyramideNight(asleep, w)?.score).toBe(SPIELUHR);
    expect(pyramideNight({ ...asleep, sleeping: false }, w)).toBeUndefined();
    const sand = w.homes.sand.bed;
    expect(pyramideNight({ ...asleep, player: { x: sand[0], y: sand[1], dir: 's' } }, w)).toBeUndefined();
    const PENTA = [0, 2, 4, 7, 9];
    for (const [hz, len, , gain] of SPIELUHR) {
      const midi = Math.round(69 + 12 * Math.log2(hz / 440));
      expect(PENTA).toContain(midi % 12);
      expect(gain).toBeLessThanOrEqual(0.05);
      expect(len).toBeLessThan(1);
    }
    const plan = bedtime([{ score: SPIELUHR }]);
    expect(plan.tones).toHaveLength(SPIELUHR.length);
    expect(plan.off).toEqual({});
  });

  it('das Himmelbett zählt als hohes Ding: steht es zwischen Auge und Figur, fällt es weg (nicht ihr eigenes Feld)', () => {
    const tall = tallCells(bedParts(10, 20, 1));
    expect([...tall.keys()]).toEqual(['10,20']);
    expect(tall.get('10,20')! - 1).toBeGreaterThan(TALL);
    // ein Krug (niedrig) zählt nicht
    expect(tallCells([[3, 3, 1, 0.4, 0.4, 0.6]]).size).toBe(0);
    // Auge hinter dem Bett, Figur davor: das Bett dazwischen fällt weg
    const pose = { x: 10, y: 22, z: 1, quarter: 0 };
    expect(thingsCut(tall, pose, [10.5, 2.6, 18.5])).toEqual([[10, 20]]);
    // hoch darüber (von oben) oder die Figur liegt selbst im Bett: nichts
    expect(thingsCut(tall, pose, [10.5, 30, 18.5])).toEqual([]);
    expect(thingsCut(tall, { ...pose, y: 20 }, [10.5, 2.6, 17.5])).toEqual([]);
  });

  it('das Himmelbett bleibt in seinem Feld, das Kopfende im Norden, offen nach oben, kein Gold', () => {
    const parts = bedParts(10, 20, 1);
    for (const p of parts) {
      expect(p[0]).toBeGreaterThanOrEqual(10);
      expect(p[0] + p[3]).toBeLessThanOrEqual(11.001);
      expect(p[1]).toBeGreaterThanOrEqual(20);
      expect(p[1] + p[4]).toBeLessThanOrEqual(21.001);
      expect(p[6]).not.toBe('#f0a531');
    }
    const head = parts.find((p) => p[6] === PYRAMIDE_COLORS.headboard)!;
    expect(head[1]).toBeLessThan(20.1);
    // nichts liegt oben über dem Kissen, wo der Kopf des Schläfers liegt (y 0,13 bis 0,35, x 0,32 bis 0,68)
    const over = parts.filter(
      (p) => p[2] > 1.8 && p[0] < 10.68 && p[0] + p[3] > 10.32 && p[1] < 20.35 && p[1] + p[4] > 20.15,
    );
    expect(over).toEqual([]);
  });
});
