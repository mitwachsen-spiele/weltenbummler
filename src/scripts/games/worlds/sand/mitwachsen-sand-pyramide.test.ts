// Pyramide außen, Stufe 1 (#217 Aufgabe 11): die große Stufenpyramide als Wahrzeichen (Lage in jeder Richtung des
// Sandtors, Stufen, Höhe, Tür, 2D je Reihe gleich 3D je Feld, durchscheinend vor Körpern, als Ganzes aus dem Nebel,
// glatt, kein Rot, Gold nur für Aktion), die sechs Feuerschalen (Glitzi pustet, je Schale ein Ton höher, brennen für
// immer, warme Hände, Feuer aus den Bausteinen des Kerns, still bei reduzierter Bewegung), die Sturmglocke (ein Objekt,
// langsamer mit jeder Flamme, schiebt aus der Türnische zurück, zieht mit der sechsten Flamme einmal für immer ab), die
// schlafende Tür (atmet, wach in Gold) und der Spielstand (`packs.sand.fackeln`: speichern, laden, kaputt, alte Stände,
// Sturm fort nur abgeleitet; die Tür der Pyramide von innen wacht erst danach auf). Nur mit Schalter (`tryLive('sand')`);
// die Welt des Kindes prüft mitwachsen-sand-live.test.ts.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive, withoutInside } from '../../../../data/games/mitwachsen-live';
import {
  FEUERSCHALEN,
  PYRAMIDE,
  PYRAMIDE_COLORS,
  SAND_FIRE,
  STURM,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import { CHUNK } from '../../../../lib/games/chunks';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import { fireKit } from '../../mitwachsen-fire';
import { entranceOf } from './mitwachsen-sand-eingang-look';
import type { PackEvent } from '../../mitwachsen-pack-types';
import { opacityOf, type RideAt, type RideBody } from '../../mitwachsen-ride-view';
import { loadWorld, newWorld, progressFrom, saveWorld, withProgress, type Store } from '../../mitwachsen-save';
import { DOORS_KEY, placeReady, wakeDoors } from '../../mitwachsen-stage-door';
import { STAGE_PLACES } from '../../../../data/games/mitwachsen-stage';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { standHeight, type World } from '../../mitwachsen-world';
import { SAND_PACK, worldOf } from '../../test-worlds';
import { DOOR_NOTE } from './mitwachsen-sand';
import {
  FACKELN_KEY,
  FACKEL_SIGHT,
  doorStage,
  forgetFackeln,
  inNiche,
  leaving,
  litOf,
  puffAt,
  pyramidOf,
  stormGone,
  withLit,
} from './mitwachsen-sand-fackeln';
import {
  PEAK,
  PYRAMID_WIDE,
  doorBodies,
  doorParts,
  pyramidBoxes,
  pyramidLandmarks,
  stepTop,
} from './mitwachsen-sand-pyramide-look';
import {
  CHORD_AT,
  FACKEL_NOTES,
  HALOS,
  STURM_CHORD,
  bowlBoxes,
  fackelBodies,
  fackelScore,
} from './mitwachsen-sand-feuer-look';
import { CURL, bellParts, sturmBodies } from './mitwachsen-sand-sturm-look';
import { forgetOrte } from './mitwachsen-sand-orte';
import { view } from './view-2d';
import { pack } from '.';

const ALL = [0, 1, 2, 3, 4, 5];
const FIRES = { sand: { [FACKELN_KEY]: ALL } };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);

let W: World;
beforeAll(() => {
  tryLive('sand');
  W = sandWorld(1);
});
afterAll(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});
beforeEach(() => {
  forgetFackeln();
  forgetOrte();
});

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [SAND_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const sandort = (events: readonly GameEvent[]) =>
  events.filter((e): e is Extract<PackEvent, { type: 'sandort' }> => e.type === 'sandort');

/** Wach am Tag in der Wüste, ohne Tiere im Weg */
function awake(w: World, more: Partial<State> = {}): State {
  const [x, y] = w.homes.sand.bed;
  return {
    ...initialState(w),
    animals: [],
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    dayStart: 4000,
    player: { x, y: y + 1, dir: 's' },
    ...more,
  };
}

/** Ein Feld ohne Ding; der Absatz der Treppe in der Türnische (Aufgabe 11c) ist eine flache Stufe, kein Ding */
const plain = (c: Cell) => !c.deco || c.deco === 'pyramidentreppe';

/** Ein Feld neben `p`, auf dem man steht (ohne Ding), und die Richtung von dort zu `p` */
function besideOf(w: World, p: Point): [Point, Dir] {
  for (const [d, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const from: Point = [p[0] - dx, p[1] - dy];
    if (standHeight(w, [], ...from) !== null && plain(w.cell(...from))) return [from, d];
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}
/** Hinstellen neben `p` und hineinlaufen */
function into(s: State, w: World, p: Point): Run {
  const [from, dir] = besideOf(w, p);
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
}
/** Die Figur steht auf `from` und läuft nach `dir` */
const walk = (s: State, w: World, from: Point, dir: Dir) =>
  run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);

/** Die Richtung zu (dx, dy) */
const dirOf = (dx: number, dy: number): Dir =>
  (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(([, d]) => d[0] === dx && d[1] === dy)![0];
/** Die Figur steht auf `from` und hält den Pfeil nach `dir` `ticks` Takte lang (ein Schritt etwa alle 0,26 s) */
function hold(s: State, w: World, from: Point, dir: Dir, ticks: number): Run {
  const cmds: Cmd[] = [{ type: 'move', dir, fresh: true }];
  for (let t = 1; t < ticks; t++) cmds.push(t % 3 ? { type: 'tick', held: true } : { type: 'move', dir });
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, cmds);
}
/** Wie viele Antworten der Wüste klingen (Rauschen, Tür) */
const heardOf = (events: readonly GameEvent[]) =>
  sandort(events).filter((e) => (view.score?.(e) ?? []).length > 0).length;

/** Hex-Farbe: rot? (wie in den anderen Tests der Wüste) */
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  return r - Math.max(g, b) >= 90;
};

describe('die Pyramide als Wahrzeichen', () => {
  it.each([1, 2, 3, 7, 140, 320])('Seed %i: 24 × 24 Felder, Tür, Nische und sechs Schalen an ihrem Platz', (seed) => {
    const w = seed === 1 ? W : sandWorld(seed);
    const pyr = pyramidOf(w)!;
    const g = w.gates.get('sand')!;
    expect(pyr.cells.size).toBe(24 * 24 - 4); // ohne die Türnische
    expect(pyr.door).toHaveLength(2);
    for (const p of pyr.door) expect(w.cell(...p)).toMatchObject({ deco: 'pyramide', note: DOOR_NOTE });
    expect(pyr.niche).toHaveLength(4);
    for (const p of pyr.niche) {
      expect(w.cell(...p).solid, key(p)).toBe(false);
      expect(
        inNiche((x, y) => w.cell(x, y), ...p),
        key(p),
      ).toBe(true);
    }
    expect(pyr.face).toEqual([-g.out[0], -g.out[1]]); // die Tür schaut zum Tor
    expect(pyr.bowls.map((b) => b.n)).toEqual(ALL);
    for (const b of pyr.bowls) expect(w.cell(...b.at)).toMatchObject({ deco: 'feuerschale', note: b.n, solid: true });
    // vor der Nische (drei weg von der Tür) ist keine Nische mehr
    const [fx, fy] = pyr.face;
    for (const [x, y] of pyr.door) expect(inNiche((a, b) => w.cell(a, b), x + 3 * fx, y + 3 * fy)).toBe(false);
  });

  it('sechs Stufen zu 1,8 Blöcken, oben der Deckstein: 11 bis 12 Blöcke, das Höchste im Spiel', () => {
    expect(PEAK).toBeGreaterThanOrEqual(11);
    expect(PEAK).toBeLessThanOrEqual(12);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(stepTop)).toEqual(
      [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6].map((k) => +(k * PYRAMIDE.tall).toFixed(10)),
    );
    // Nachbarn liegen höchstens eine Stufe auseinander: eine glatte Stufenpyramide, keine Türme
    const pyr = pyramidOf(W)!;
    for (const [k, d] of pyr.cells)
      for (const [dx, dy] of Object.values(DIRS)) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        const n = pyr.cells.get(`${x + dx},${y + dy}`);
        if (n !== undefined) expect(Math.abs(stepTop(n) - stepTop(d)), k).toBeLessThanOrEqual(PYRAMIDE.tall + 1e-9);
      }
    const tops = [...pyr.cells].flatMap(([k]) => {
      const [x, y] = k.split(',').map(Number) as [number, number];
      return pyramidBoxes(W, W.cell(x, y), x, y).map((b) => b[2] + b[5] - W.cell(x, y).h);
    });
    expect(Math.max(...tops)).toBeCloseTo(PEAK);
  });

  it('2D je Reihe eine Säule je Feld, 3D in wenigen Platten: je Feld dieselbe Höhe; durchscheinend (`see`), glatt, ohne Schatten, kein Rot, kein Gold', async () => {
    const v3 = await pack.view3d!();
    const pyr = pyramidOf(W)!;
    const cells = [...pyr.cells.keys()].map((k) => k.split(',').map(Number) as [number, number]);
    const flat: Box[] = PYRAMID_WIDE.at(W).flatMap(([x, y]) => [...PYRAMID_WIDE.draw(W, x, y)!]);
    const deep: Box[] = cells.flatMap(([x, y]) => [
      ...v3.decos.pyramide!(W, W.cell(x, y), x, y, { picked: {}, packs: {} } as never)!,
    ]);
    const sorted = (bs: readonly Box[]) => bs.map((b) => JSON.stringify(b)).sort();
    // seit Aufgabe 11c zeichnet 2D den Eingang mit der Pyramide je Reihe, 3D je Feld (mitwachsen-sand-eingang.test.ts);
    // hier zählt nur die Pyramide selbst
    const e = entranceOf(W)!;
    const entrance = new Set([...e.pieces, ...e.boxes]); // 2D in Stücken je Reihe, 3D ganze Quader
    const own = (bs: readonly Box[]) => bs.filter((b) => !entrance.has(b));
    expect(sorted(flat)).toEqual(
      sorted([...cells.flatMap(([x, y]) => pyramidBoxes(W, W.cell(x, y), x, y)), ...e.pieces]),
    );
    expect(new Set(PYRAMID_WIDE.at(W).map(([, y]) => y)).size).toBe(PYRAMID_WIDE.at(W).length);
    expect(own(deep).length).toBeLessThan(cells.length / 4); // wenige Platten statt einer Säule je Feld (Bildrate)
    const topAt = (bs: readonly Box[], x: number, y: number) =>
      Math.max(
        0,
        ...bs
          .filter((b) => b[0] <= x + 0.5 && b[0] + b[3] >= x + 0.5 && b[1] <= y + 0.5 && b[1] + b[4] >= y + 0.5)
          .map((b) => b[2] + b[5]),
      );
    for (const [x, y] of cells) expect(topAt(own(deep), x, y), key([x, y])).toBeCloseTo(topAt(own(flat), x, y));
    for (const b of own(deep)) {
      // jede Platte bleibt in einem Stück der 3D-Ansicht
      expect(Math.floor(b[0] / CHUNK)).toBe(Math.floor((b[0] + b[3] - 1e-6) / CHUNK));
      expect(Math.floor(b[1] / CHUNK)).toBe(Math.floor((b[1] + b[4] - 1e-6) / CHUNK));
    }
    const door = pyr.door[0]!;
    expect(view.decos.pyramide!(W, W.cell(...door), ...door, { picked: {}, packs: {} } as never)).toEqual([]);
    for (const b of own([...deep, ...flat])) {
      expect(b[8]).toBe('see');
      expect(b[9]?.skin).toBeUndefined(); // kein Muster: glatter Sandstein
      expect(b[9]?.noShadow).toBe(true); // kein Schattenwurf (Bildrate)
      for (const col of [b[6], b[7]]) {
        expect(red(col), col).toBe(false);
        expect(col.toLowerCase()).not.toBe(ACTION_GOLD.toLowerCase());
      }
    }
    // in 2D bleibt jede Säule in ihrem Feld
    for (const [x, y] of cells)
      for (const b of pyramidBoxes(W, W.cell(x, y), x, y))
        expect(b[0] >= x - 1e-9 && b[0] + b[3] <= x + 1 + 1e-9 && b[1] >= y - 1e-9 && b[1] + b[4] <= y + 1 + 1e-9).toBe(
          true,
        );
  });

  it('kommt als Ganzes aus dem Nebel (`landmarks`, 2D wie 3D)', () => {
    expect(view.landmarks?.(W)).toBe(pyramidLandmarks(W));
    const [cells] = pyramidLandmarks(W);
    // seit Aufgabe 11c samt Eingang und den Feldern der Köpfe der Katzen (mitwachsen-sand-eingang.test.ts)
    const all = new Set(cells?.map((p) => key(p)));
    expect([...pyramidOf(W)!.cells.keys()].every((k) => all.has(k))).toBe(true);
    expect([...entranceOf(W)!.cells.keys()].every((k) => all.has(k))).toBe(true);
    expect(pyramidLandmarks(W)).toBe(pyramidLandmarks(W)); // je Welt einmal
  });
});

describe('Feuerschalen: Glitzi pustet, sie brennen für immer', () => {
  it('Hineinlaufen zündet eine kalte Schale an, gespeichert sofort; je Schale ein Ton höher; die sechste weckt den Abzug', () => {
    const pyr = pyramidOf(W)!;
    let s = awake(W);
    const notes: number[] = [];
    for (const b of pyr.bowls) {
      const r = into(s, W, b.at);
      const e = sandort(r.events);
      expect(e[0]).toMatchObject({ ort: 'fackel', x: b.at[0], y: b.at[1] });
      notes.push(e[0]!.n!);
      expect(litOf(r.s.packs).has(b.n)).toBe(true);
      expect([r.s.player.x, r.s.player.y]).not.toEqual(b.at); // die Figur bleibt stehen, die Schale ist fest
      expect(r.events.some((x) => x.type === 'bump')).toBe(false);
      expect(e.some((x) => x.ort === 'sturm')).toBe(b.n === 5);
      s = r.s;
    }
    expect(notes).toEqual([1, 2, 3, 4, 5, 6]);
    expect(stormGone(s.packs)).toBe(true);
    expect(s.packs.sand).toEqual({ [FACKELN_KEY]: ALL });
  });

  it('vor einer brennenden Schale hält Glitzi die Hände warm (still, kein Anstoßen), einmal und nicht im Dauerfeuer', () => {
    const b = pyramidOf(W)!.bowls[3]!;
    const s = awake(W, { packs: { sand: { [FACKELN_KEY]: [3] } } });
    const r = into(s, W, b.at);
    expect(sandort(r.events).map((e) => e.ort)).toEqual(['warm']);
    expect(r.s.packs).toBe(s.packs); // nichts Neues gespeichert
    expect(fackelScore(sandort(r.events)[0]!)).toEqual([]);
    expect(sandort(into(r.s, W, b.at).events)).toEqual([]); // noch warm: nichts Neues
  });

  it('Töne: „wuff“, dann C4 D4 E4 G4 A4 C5; der Ruf beim Hinführen nur leise „wuff“; der Abzug endet im Akkord', () => {
    const e = (ort: 'fackel' | 'sturm' | 'wind', n?: number): PackEvent => ({ type: 'sandort', x: 0, y: 0, ort, n });
    expect(FACKEL_NOTES).toEqual([261.63, 293.66, 329.63, 392, 440, 523.25]);
    for (let n = 1; n <= 6; n++) {
      const t = fackelScore(e('fackel', n))!;
      expect(t).toHaveLength(2);
      expect(t[1]![0]).toBe(FACKEL_NOTES[n - 1]);
      for (const [, , , gain] of t) expect(gain).toBeLessThanOrEqual(0.06);
    }
    expect(fackelScore(e('fackel', 0))).toHaveLength(1);
    const end = fackelScore(e('sturm'))!;
    expect(end.slice(1).map((t) => t[0])).toEqual([...STURM_CHORD]);
    expect(end[1]![5]).toBe(CHORD_AT);
    expect(fackelScore(e('wind'))![0]![3]).toBeLessThanOrEqual(0.03);
    expect(fackelScore({ type: 'sandort', x: 0, y: 0, ort: 'krug' })).toBeUndefined();
  });

  it('kalt mit goldenem Rand (Aktion), brennend mit Flamme und ohne Rand; still bei reduzierter Bewegung', () => {
    const s = awake(W, { packs: { sand: { [FACKELN_KEY]: [0, 4] } } });
    const bodies = fackelBodies(s, W, AT);
    const rings = bodies.filter((b) => b.id.startsWith('sand:schale:rand'));
    const flames = bodies.filter((b) => b.id.startsWith('sand:flamme'));
    expect(rings.map((b) => b.id).sort()).toEqual([1, 2, 3, 5].map((n) => `sand:schale:rand:${n}`));
    expect(flames.map((b) => b.id).sort()).toEqual(['sand:flamme:0', 'sand:flamme:4']);
    for (const r of rings) {
      expect(r.parts.filter((p) => p[6] === ACTION_GOLD)).toHaveLength(4); // der goldene Rand am Boden
      for (const p of r.parts) expect([ACTION_GOLD, PYRAMIDE_COLORS.cap[1]]).toContain(p[6]); // dazu die Sonne in Vanille
    }
    for (const f of flames) for (const p of f.parts) expect(p[6]).not.toBe(ACTION_GOLD);
    // still: keine Funken, die Flammen wiegen sich nicht (zu jeder Zeit dieselben)
    const still = (now: number) => fackelBodies(s, W, { ...AT, now, reduced: true });
    for (const now of [0, 777, 5000, 12_345]) {
      expect(still(now).some((b) => b.id.startsWith('sand:funke'))).toBe(false);
      expect(still(now).map((b) => b.key)).toEqual(still(0).map((b) => b.key));
    }
    // bewegt: Funken kommen, aber nie alle zugleich, und die Flammen wiegen sich
    const keys = new Set<string>();
    let sparks = 0;
    for (let now = 0; now < 20_000; now += 50) {
      const b = fackelBodies(s, W, { ...AT, now });
      sparks = Math.max(sparks, b.filter((x) => x.id.startsWith('sand:funke')).length);
      keys.add(b.find((x) => x.id === 'sand:flamme:0')!.key);
    }
    expect(sparks).toBeGreaterThan(0);
    expect(sparks).toBeLessThanOrEqual(2);
    expect(keys.size).toBeGreaterThan(1);
  });

  it('beim Anpusten fliegt erst Glitzis Funke in die Schale, dann springt die Flamme auf', () => {
    const b = pyramidOf(W)!.bowls[2]!;
    const r = into(awake(W), W, b.at);
    const t0 = r.s.tick;
    const at = (dt: number) => fackelBodies({ ...r.s, tick: t0 + dt }, W, AT);
    expect(puffAt(b.n, t0)).toBe(0);
    expect(at(2).some((x) => x.id.startsWith('sand:puste'))).toBe(true);
    expect(at(2).some((x) => x.id === `sand:flamme:${b.n}`)).toBe(false);
    const grow = at(FEUERSCHALEN.puff + 1).find((x) => x.id === `sand:flamme:${b.n}`)!;
    const full = at(FEUERSCHALEN.puff + FEUERSCHALEN.grow + 1).find((x) => x.id === `sand:flamme:${b.n}`)!;
    const height = (x: RideBody) => Math.max(...x.parts.map((p) => p[2] + p[5]));
    expect(height(grow)).toBeLessThan(height(full));
    expect(at(30).some((x) => x.id.startsWith('sand:puste'))).toBe(false);
  });

  it('Glitzi führt zur nächsten kalten Schale, bis alle sechs brennen; Feuer bleibt in der Wüste kein Gold beim Hinführen', () => {
    expect(pack.sights).toContain(FACKEL_SIGHT);
    const bowls = pyramidOf(W)!.bowls;
    expect(FACKEL_SIGHT.cells(W, awake(W)).map(key).sort()).toEqual(bowls.map((b) => key(b.at)).sort());
    const some = awake(W, { packs: { sand: { [FACKELN_KEY]: [0, 2, 3] } } });
    expect(FACKEL_SIGHT.cells(W, some).map(key).sort()).toEqual([1, 4, 5].map((n) => key(bowls[n]!.at)).sort());
    expect(FACKEL_SIGHT.done!(awake(W, { packs: { sand: { [FACKELN_KEY]: [0, 1, 2, 3, 4] } } }))).toBe(false);
    expect(FACKEL_SIGHT.done!(awake(W, { packs: FIRES }))).toBe(true);
    expect(FACKEL_SIGHT.color.toLowerCase()).not.toBe(ACTION_GOLD.toLowerCase());
  });

  it('jede Schale: Säule, Bronzeschale und Glut im eigenen Feld, an der Tür groß, am Weg klein, kein Rot', () => {
    for (const n of ALL) {
      const c = { h: 1, note: n } as Cell;
      const boxes = bowlBoxes(c, 4, 7);
      const top = Math.max(...boxes.map((b) => b[2] + b[5])) - 1;
      expect(top).toBeCloseTo((n < 2 ? FEUERSCHALEN.door : FEUERSCHALEN.way).pillar + 0.25, 1);
      for (const b of boxes) {
        expect(b[0] >= 4 && b[0] + b[3] <= 5 && b[1] >= 7 && b[1] + b[4] <= 8).toBe(true);
        for (const col of [b[6], b[7]]) expect(red(col), col).toBe(false);
      }
    }
  });
  it('wie eine Schale mit echtem Feuer (#217 Aufgabe 11d): die Schale weitet sich nach oben, die Flamme aus freien Fingern', () => {
    // die Bronzeschale: schmaler Fuß, oben der breiteste Rand mit heller Lippe
    for (const n of [0, 3]) {
      const boxes = bowlBoxes({ h: 1, note: n } as Cell, 4, 7);
      const bronze = boxes.filter((b) => b[6] === PYRAMIDE_COLORS.bronze[0] || b[7] === PYRAMIDE_COLORS.lip);
      const byZ = [...new Set(bronze.map((b) => b[2]))].sort((a, b) => a - b);
      const wide = (z: number) => Math.max(...bronze.filter((b) => b[2] === z).map((b) => b[3]));
      expect(byZ.length).toBeGreaterThanOrEqual(4);
      for (let i = 1; i < byZ.length; i++) expect(wide(byZ[i]!)).toBeGreaterThan(wide(byZ[i - 1]!));
      expect(wide(byZ.at(-1)!)).toBeGreaterThan(2.5 * wide(byZ[0]!));
      expect(bronze.some((b) => b[7] === PYRAMIDE_COLORS.lip)).toBe(true);
    }
    // die Flamme (Wunsch des Vaters vom 24.12.2026: echte Flammenzungen statt Stäben): eine große Zunge in der Mitte
    // mit Züngeln und vier kleinere ohne aus dem Kern (`FIRE.flame`), jede wie ein Tropfen: knapp über dem Fuß am
    // breitesten, dann Lage für Lage schmaler bis zur Spitze, unten Orange, oben Gelb; verschieden hoch, die große
    // deutlich höher (Review vom 24.12.2026: sonst Türmchen von der Platte); nur Spitze und Züngeln der großen leuchten
    const s = awake(W, { packs: { sand: { [FACKELN_KEY]: [0] } } });
    const flame = fackelBodies(s, W, AT).find((b) => b.id === 'sand:flamme:0')!;
    const top = (p: Part) => p[2] + p[5];
    const kit = fireKit(SAND_FIRE);
    const [big, small] = [kit.flame(1, 1, 0.4).length, kit.flame(1, 1, 0.4, 0, false).length];
    expect(big).toBe(small + 1); // das Züngeln
    expect(flame.parts).toHaveLength(1 + big + 4 * small);
    const tongues = [
      flame.parts.slice(1, 1 + big),
      ...Array.from({ length: 4 }, (_, i) => flame.parts.slice(1 + big + i * small, 1 + big + (i + 1) * small)),
    ];
    const heights = tongues.map((t) => Math.max(...t.map(top)));
    expect(new Set(heights.map((h) => h.toFixed(2))).size).toBe(5);
    for (const h of heights.slice(1))
      expect(h, 'die große überragt die kleinen deutlich').toBeLessThan(0.7 * heights[0]!);
    for (const [i, t] of tongues.entries()) {
      const h = heights[i]!;
      const body = i === 0 ? t.slice(0, -1) : t; // ohne Züngeln
      const bottoms = [...new Set(body.map((p) => p[2]))].sort((a, b) => a - b);
      const wide = bottoms.map((z) => Math.max(...body.filter((p) => p[2] === z).map((p) => Math.max(p[3], p[4]))));
      const belly = Math.max(...wide);
      expect(wide.indexOf(belly), 'am breitesten knapp über dem Fuß').toBe(1);
      expect(wide[0]).toBeLessThan(belly);
      for (let k = 2; k < wide.length; k++)
        expect(wide[k], 'nach oben Lage für Lage schmaler').toBeLessThan(wide[k - 1]!);
      expect(wide.at(-1)!).toBeLessThan(belly / 3); // spitz
      expect(t.filter((p) => p[2] < 0.28 * h).every((p) => p[6] === SAND_FIRE.foot)).toBe(true);
      expect(t.filter((p) => p[2] > 0.6 * h).every((p) => p[6] === SAND_FIRE.honey || p[6] === SAND_FIRE.tip)).toBe(
        true,
      );
    }
    // wie Feuer, nicht wie ein Stab: die große Zunge halb so breit wie die Schale, keine Zunge breiter
    const bellyOf = (t: readonly Part[]) => Math.max(...t.map((p) => Math.max(p[3], p[4])));
    expect(bellyOf(tongues[0]!)).toBeGreaterThan(FEUERSCHALEN.door.bowl * 0.35);
    for (const t of tongues) expect(bellyOf(t)).toBeLessThanOrEqual(FEUERSCHALEN.door.bowl / 2);
    const halos = flame.parts.filter((p) => p[9]?.halo);
    expect(halos.length).toBe(HALOS);
    for (const h of halos) expect(h[7]).toBe(SAND_FIRE.tip);
    expect(tongues[0]!.filter((p) => p[9]?.halo)).toHaveLength(HALOS);
  });
  it('die Flammenzunge aus dem Kern flackert nur oben: Fuß fest, Spitze wiegt sich, nach außen geneigt (24.12.2026)', () => {
    const kit = fireKit(SAND_FIRE);
    const mid = (p: Part) => p[0] + p[3] / 2;
    const [a, b, c] = [0, 1, 2].map((f) => kit.flame(1, f, 0.4));
    // der Fuß steht still, die Spitze (Züngeln) wandert mit dem Wiegen hin und her, auch in der Höhe
    expect(mid(a![0]!)).toBeCloseTo(mid(c![0]!), 2);
    const lick = (ps: readonly Part[]) => ps.at(-1)!;
    expect(mid(lick(a!))).toBeLessThan(mid(lick(b!)));
    expect(mid(lick(c!))).toBeGreaterThan(mid(lick(b!)));
    expect(new Set([a, b, c].map((ps) => lick(ps!)[2].toFixed(3))).size).toBe(3);
    // nach außen geneigt: die Spitze liegt auf der Seite von `out`
    expect(mid(lick(kit.flame(1, 1, 0.4, 1)))).toBeGreaterThan(0.05);
    expect(mid(lick(kit.flame(1, 1, 0.4, -1)))).toBeLessThan(-0.05);
    // je Art einmal gebaut; die Zunge der Lava-Welt (`tongue`) bleibt, wie sie war (Abdruck im Lava-Paket)
    expect(kit.flame(1, 1, 0.4)).toBe(b);
    expect(b!.filter((p) => p[9]?.halo).every((p) => p[7] === SAND_FIRE.tip)).toBe(true);
    // ohne Züngeln: kein Teil über der Spitze
    expect(kit.flame(1, 1, 0.4, 0, false)).toHaveLength(b!.length - 1);
  });
  it('das Züngeln hängt an der Spitze: kein Spalt, kein Stäbchen daneben (Review vom 24.12.2026)', () => {
    const kit = fireKit(SAND_FIRE);
    const top = (p: Part) => p[2] + p[5];
    // die Breiten der großen Zungen an der Tür und am Weg, in allen Stufen des Wiegens und jeder Neigung
    for (const w of [FEUERSCHALEN.door.wide * 0.68, FEUERSCHALEN.way.wide * 0.68, 0.4])
      for (const f of [0, 1, 2])
        for (const out of [-1, 0, 1]) {
          const ps = kit.flame(1, f, w, out);
          const [tip, lick] = [ps.at(-2)!, ps.at(-1)!];
          expect(tip[6]).toBe(SAND_FIRE.tip);
          expect(lick[6], 'Seiten in Honig').toBe(SAND_FIRE.honey);
          expect(lick[7], 'oben die helle Spitze').toBe(SAND_FIRE.tip);
          expect(lick[2], `f ${f}: unten nicht über der Spitze`).toBeLessThanOrEqual(top(tip));
          expect(top(lick)).toBeGreaterThan(top(tip));
          expect(lick[0], `w ${w}, f ${f}, out ${out}`).toBeGreaterThanOrEqual(tip[0] - 1e-9);
          expect(lick[0] + lick[3]).toBeLessThanOrEqual(tip[0] + tip[3] + 1e-9);
        }
  });
});

describe('die Sturmglocke', () => {
  it('ein Objekt aus 40 bis 60 Bändern und Teilchen, größer als die Pyramide, ohne echten Schatten, auch über dem Nebel', () => {
    const parts = (['back', 'front', 'hood'] as const).flatMap((half) => bellParts(0, 0, [0, -STURM.back], half));
    // Bänder (je aus kurzen Stücken) und Körnchen, dazu die Wolken der Haube (je zwei gekreuzte Quader)
    const many = STURM.layers * STURM.bands + STURM.grains + STURM.near + STURM.curls;
    expect(many).toBeGreaterThanOrEqual(40);
    expect(many).toBeLessThanOrEqual(60);
    expect(parts).toHaveLength(
      STURM.layers * STURM.bands * STURM.pieces +
        STURM.grains +
        STURM.near * 3 +
        STURM.curls * CURL +
        (STURM.caps + STURM.skirt) * 2,
    );
    for (const p of parts) expect(p[9]?.noShadow).toBe(true);
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeGreaterThan(PEAK);
    const bells = sturmBodies(awake(W), W, AT).filter((b) => b.id.startsWith('sand:sturm'));
    expect(bells.map((b) => b.id)).toEqual(['sand:sturm:hinten', 'sand:sturm', 'sand:sturm:haube']);
    // ein Schleier aus Sand, keine deckenden Bretter: Bänder und Haube durchscheinend, solange die Figur davor steht
    for (const bell of bells) expect(opacityOf(bell)).toBeLessThan(1);
    expect(bells[2]!.veil).toBe(true); // die Haube: ein Schleier aus Staub
    // dünne Striche (keine Platten), Körnchen dicht und tief vor dem Vorplatz, der Saum der Haube tiefer als ihr Ring
    const band = bellParts(0, 0, [0, -STURM.back], 'front');
    expect(Math.max(...band.map((p) => p[5]))).toBeLessThanOrEqual(0.15);
    const pyr0 = pyramidOf(W)!;
    const plaza: Point = [
      pyr0.niche[0]![0] + pyr0.face[0] * 5 - pyr0.bell[0],
      pyr0.niche[0]![1] + pyr0.face[1] * 5 - pyr0.bell[1],
    ];
    const hole: [number, number] = [pyr0.centre[0] - pyr0.bell[0], pyr0.centre[1] - pyr0.bell[1]];
    const grains = (['back', 'front'] as const)
      .flatMap((half) => bellParts(0, 0, hole, half))
      .filter((p) => p[5] <= 0.16 && p[2] < 2.5)
      .map((p) => [p[1] + p[4] / 2, -p[0] - p[3] / 2]) // Mitte im Feld (x, y) aus der Form von `mp`
      .filter(([x, y]) => Math.hypot(x! - plaza[0], y! - plaza[1]) < 9);
    expect(grains.length).toBeGreaterThanOrEqual(STURM.near / 2);
    const hood = bellParts(0, 0, hole, 'hood');
    expect(Math.min(...hood.map((p) => p[2]))).toBeLessThan(STURM.tall - 3.5);
    for (const bell of bells) {
      expect(bell.landmark).toBe(true);
      for (const p of bell.parts) for (const col of [p[6], p[7]!]) expect(red(col), col).toBe(false);
    }
    // 2D: die hintere Hälfte in der Reihe ihres hinteren Rands, die vordere in der ihres vorderen (Pyramide dazwischen)
    const [back, front] = bells as [RideBody, RideBody, RideBody];
    const pyr = pyramidOf(W)!;
    const rowsY = [...pyr.cells.keys()].map((k) => Number(k.split(',')[1]));
    expect(back.y).toBeLessThan(Math.min(...rowsY));
    expect(front.y).toBeGreaterThanOrEqual(Math.max(...rowsY) - 1);
  });

  it('dreht sich, mit jeder Flamme langsamer, die Haube heller; still bei reduzierter Bewegung', () => {
    const turns = (lit: number) => {
      const s = awake(W, { packs: { sand: { [FACKELN_KEY]: ALL.slice(0, lit) } } });
      const seen = new Set<string>();
      for (let now = 0; now <= 1500; now += 40)
        seen.add(sturmBodies(s, W, { ...AT, now }).find((b) => b.id === 'sand:sturm')!.key);
      return seen.size;
    };
    const speeds = [0, 2, 5].map(turns);
    expect(speeds[0]).toBeGreaterThan(speeds[1]!);
    expect(speeds[1]).toBeGreaterThan(speeds[2]!);
    const hood = (lit: number) => bellParts(0, lit, [0, -STURM.back], 'hood').at(-1)![6];
    const light = (c: string) => [1, 3, 5].reduce((a, i) => a + parseInt(c.slice(i, i + 2), 16), 0);
    expect(light(hood(5))).toBeGreaterThan(light(hood(0)));
    const still = new Set<string>();
    for (let now = 0; now <= 6000; now += 40)
      still.add(sturmBodies(awake(W), W, { ...AT, now, reduced: true }).find((b) => b.id === 'sand:sturm')!.key);
    expect(still.size).toBe(1);
  });

  it('schiebt sanft aus der Türnische zurück, solange er da ist; danach liegt die Tür frei und antwortet', () => {
    const pyr = pyramidOf(W)!;
    const [fx, fy] = pyr.face;
    const front = pyr.niche.find((p) => !pyr.niche.some((q) => q[0] === p[0] + fx && q[1] === p[1] + fy))!;
    const before: Point = [front[0] + fx, front[1] + fy];
    const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, d]) => d[0] === -fx && d[1] === -fy,
    )![0];
    const storm = walk(awake(W), W, before, dir);
    expect([storm.s.player.x, storm.s.player.y]).toEqual(before);
    expect(sandort(storm.events).map((e) => e.ort)).toEqual(['wind']);
    expect(sandort(walk(storm.s, W, before, dir).events)).toEqual([]); // höchstens alle 1,5 s ein Rauschen
    const free = walk(awake(W, { packs: FIRES }), W, before, dir);
    expect([free.s.player.x, free.s.player.y]).toEqual(front);
    const door = walk(free.s, W, [front[0] - fx, front[1] - fy], dir); // aus der Nische an die Tür
    expect(sandort(door.events).map((e) => e.ort)).toEqual(['tuer']);
  });

  it('rauscht einmal je Annäherung: 10 s gegen die Nische gedrückt, höchstens ein Ton; nach einer Pause wieder einer', () => {
    const pyr = pyramidOf(W)!;
    const [fx, fy] = pyr.face;
    const front = pyr.niche.find((p) => !pyr.niche.some((q) => q[0] === p[0] + fx && q[1] === p[1] + fy))!;
    const before: Point = [front[0] + fx, front[1] + fy];
    const dir = dirOf(-fx, -fy);
    const first = hold(awake(W), W, before, dir, 100);
    expect([first.s.player.x, first.s.player.y]).toEqual(before);
    expect(heardOf(first.events)).toBe(1);
    // weg und wieder hin (länger als `FEUERSCHALEN.wind` ohne Drücken): wieder genau ein Ton
    const rest = run(
      first.s,
      W,
      Array.from({ length: FEUERSCHALEN.wind }, () => ({ type: 'tick' }) as const),
    );
    expect(heardOf(hold(rest.s, W, before, dir, 100).events)).toBe(1);
  });

  it('die wache Tür klingt einmal je Annäherung: 10 s gegen sie gedrückt, höchstens ein Ton', () => {
    tryInside('pyramide');
    const woke = wakeDoors(FIRES, 4, ['sand']);
    const door = pyramidOf(W)!.door[0]!;
    const [from, dir] = besideOf(W, door);
    const r = hold(awake(W, { packs: woke, age: 4 }), W, from, dir, 100);
    tryInside('pyramide', false);
    expect(sandort(r.events).filter((e) => e.ort === 'tuer').length).toBeGreaterThan(1); // sie antwortet weiter, still
    expect(heardOf(r.events)).toBe(1);
  });

  it('zieht mit der sechsten Flamme einmal ab (etwa 10 s): Bänder sinken, Haube löst sich, danach nur die Haufen', () => {
    const pyr = pyramidOf(W)!;
    const r = into(awake(W, { packs: { sand: { [FACKELN_KEY]: [0, 1, 2, 3, 4] } } }), W, pyr.bowls[5]!.at);
    const t0 = r.s.tick;
    expect(leaving(t0)).toBe(0);
    const bodies = (dt: number) => sturmBodies({ ...r.s, tick: t0 + dt }, W, { ...AT, now: dt * 100 });
    const bell = (dt: number) => bodies(dt).find((b) => b.id === 'sand:sturm');
    const top = (b: RideBody | undefined) => (b ? Math.max(...b.parts.map((p: Part) => p[2] + p[5])) : 0);
    expect(bell(1)).toBeDefined();
    expect(top(bell(60))).toBeLessThan(top(bell(1)) + 3); // die Haube steigt nur ein wenig, während sie vergeht
    expect(bodies(85).some((b) => b.id.startsWith('sand:kreis'))).toBe(true); // ein Glitzern um den Deckstein
    expect(bell(STURM.leave)).toBeUndefined();
    const heaps = bodies(STURM.leave).filter((b) => b.id.startsWith('sand:haufen'));
    expect(heaps).toHaveLength(STURM.heaps);
    for (const h of heaps) expect(pyr.cells.has(key([h.x, h.y]))).toBe(true); // am Fuß, nicht im Weg
    // nach einem Neustart ist der Sturm sofort fort, nur die Haufen liegen da
    forgetFackeln();
    const later = sturmBodies(awake(W, { packs: FIRES }), W, AT);
    expect(later.some((b) => b.id === 'sand:sturm')).toBe(false);
    expect(later.filter((b) => b.id.startsWith('sand:haufen'))).toHaveLength(STURM.heaps);
  });
});

describe('die schlafende Tür', () => {
  it('Sonne mit geschlossenen Augen und ein atmender Skarabäus, kein Gold; still leuchtet er gleichmäßig', () => {
    const s = awake(W, { packs: FIRES });
    const keys = new Set<string>();
    for (let now = 0; now < PYRAMIDE.door.breath * 2; now += 100) keys.add(doorBodies(s, W, { ...AT, now })[0]!.key);
    expect(keys.size).toBe(3); // dunkel, mittel, hell
    const still = new Set<string>();
    for (let now = 0; now < PYRAMIDE.door.breath * 2; now += 100)
      still.add(doorBodies(s, W, { ...AT, now, reduced: true })[0]!.key);
    expect(still.size).toBe(1);
    for (const face of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ] as const)
      for (const p of doorParts(face, false, 2)) expect(p[6]).not.toBe(ACTION_GOLD);
  });

  it('wach (#234 P2: Stufe 4, Schalter, über Schlaf, erst nach allen sechs Schalen): Skarabäus in Aktionsgold, Augen offen, hell', () => {
    expect(doorStage({})).toBe('sturm');
    expect(doorStage(FIRES)).toBe('schlaeft');
    tryInside('pyramide');
    const asleep = wakeDoors({ sand: { [FACKELN_KEY]: [0, 1, 2, 3, 4] } }, 4, ['sand']);
    expect(doorStage(asleep, 4)).toBe('sturm'); // fünf Schalen: die Tür wacht nicht auf
    const woke = wakeDoors(FIRES, 4, ['sand']);
    expect(woke[DOORS_KEY]).toEqual({ wach: ['pyramide'], morgen: 'pyramide' }); // dazu der Morgen-Ruf (#255 K2)
    expect(doorStage(woke, 4)).toBe('wach');
    expect(doorStage(woke, 3)).toBe('schlaeft');
    expect(doorParts([0, 1], true, 1).some((p) => p[6] === ACTION_GOLD)).toBe(true);
    const door = pyramidOf(W)!.door[0]!;
    const [from, dir] = besideOf(W, door);
    const r = walk(awake(W, { packs: woke, age: 4 }), W, from, dir);
    expect(sandort(r.events)).toMatchObject([{ ort: 'tuer', n: 2 }]); // hell: Hier hängt P5 das Hineingehen an
    expect(doorBodies({ ...r.s, age: 4 }, W, AT)[0]!.key).toContain('true');
    tryInside('pyramide', false);
    expect(doorStage(woke, 4)).toBe('wach'); // seit #234 P11 ist `PYRAMIDE_LIVE` an, auch ohne Blick hinein
    expect(doorStage(woke, 3)).toBe('schlaeft'); // mit Stufe 3 schläft sie trotzdem
    expect(withoutInside('pyramide', () => doorStage(woke, 4))).toBe('schlaeft'); // ohne Schalter schläft sie
  });

  it('die neutrale Bedingung der Tür (`placeReady`) sagt dasselbe wie der Sturm (`stormGone`), auch bei falschen Einträgen', () => {
    const place = STAGE_PLACES.find((p) => p.id === 'pyramide')!;
    for (const fackeln of [
      ALL,
      [5, 4, 3, 2, 1, 0, 0],
      [0, 1, 2, 3, 4],
      [0, 1, 2, 3, 4, 99],
      [0, 1, 2, 3, 4, -1, 6],
      [0, 1, 2, 3, 4, '5'],
      ['a', 'b', 'c', 'd', 'e', 'f'],
      [0.5, 1, 2, 3, 4, 5],
      'alle',
    ]) {
      const packs = { sand: { [FACKELN_KEY]: fackeln } };
      expect(placeReady(packs, place), JSON.stringify(fackeln)).toBe(stormGone(packs));
    }
  });
});

describe('Spielstand `packs.sand.fackeln`', () => {
  const memoryStore = (): Store => {
    const data = new Map<string, string>();
    return {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    };
  };

  it('angezündete Schalen überstehen Speichern und Laden; „Sturm fort“ wird nicht eigens gespeichert', () => {
    const store = memoryStore();
    let s = awake(W);
    for (const b of pyramidOf(W)!.bowls.slice(0, 3)) s = into(s, W, b.at).s;
    const saved = withProgress(newWorld('w', 1, 'Welt', 'Jonas'), progressOf(s));
    expect(saveWorld(store, saved)).toBe(true);
    const loaded = loadWorld(store, 'w')!;
    expect(loaded.packs.sand).toEqual({ [FACKELN_KEY]: [0, 1, 2] });
    const again = initialState(W, progressFrom(loaded));
    expect([...litOf(again.packs)]).toEqual([0, 1, 2]);
    expect(stormGone(again.packs)).toBe(false);
    for (const b of pyramidOf(W)!.bowls.slice(3)) s = into(s, W, b.at).s;
    const all = loadWorld(store, (saveWorld(store, withProgress(saved, progressOf(s))), 'w'))!;
    expect(all.packs.sand).toEqual({ [FACKELN_KEY]: ALL });
    expect(JSON.stringify(all.packs)).not.toMatch(/sturm/i);
    expect(stormGone(initialState(W, progressFrom(all)).packs)).toBe(true);
  });

  it('alte Stände ohne Eintrag: alle kalt, der Sturm da; kaputte Einträge fallen weg, andere bleiben', () => {
    expect([...litOf({})]).toEqual([]);
    expect(stormGone({})).toBe(false);
    expect([...litOf({ sand: { [FACKELN_KEY]: 'alle' } })]).toEqual([]);
    expect([...litOf({ sand: { [FACKELN_KEY]: [0, 0, 9, -1, 1.5, '2', 3] } })]).toEqual([0, 3]);
    const more = withLit({ sand: { burg: 2, [FACKELN_KEY]: [4, 'x'] }, wald: { a: 1 } }, 1);
    expect(more).toEqual({ sand: { burg: 2, [FACKELN_KEY]: [1, 4] }, wald: { a: 1 } });
    expect(withLit(more, 1)).toEqual(more); // doppelt zählt nicht
  });

  it('Brennen ist für immer: kein Schritt, kein Schlaf löscht eine Flamme', () => {
    let s = awake(W, { packs: { sand: { [FACKELN_KEY]: [2] } } });
    const r = run(s, W, [{ type: 'tick' }, { type: 'tick' }, { type: 'move', dir: 'n', fresh: true }]);
    s = r.s;
    expect([...litOf(s.packs)]).toEqual([2]);
  });
});
