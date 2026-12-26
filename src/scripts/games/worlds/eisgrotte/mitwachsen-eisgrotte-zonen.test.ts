// Eisgrotte, Schritt c „Zonen 2 und 3“ (#255 X3c, Plan docs/games/eisgrotte.md): die Klingende Halle und der Stille
// Eissee gebaut, über die Eistreppen `U` und `V` zu Fuß erreichbar (seit Schritt d auch der Flockensaal über `W`), das
// Aussehen je Zone (jede in ihrem eigenen Blau), die Dinge (offene Eistreppen, Eiszapfen, das Eis des Sees, Becken und
// Nest) und die Wesen mit ihren Antworten: der Silberfisch hinter seinem Fenster, die Fische unter dem Eis (Jonas geht über
// sie, neutral `steppedOn`), die kleinsten Krümel im Kinderzimmer und die klingenden Eiszapfen. Nur mit
// `tryInside('eisgrotte')`; ohne Schalter prüft mitwachsen-eisgrotte-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { CALM, beingsOf, cellsNow, type BeingPlan } from '../../mitwachsen-inside-wesen';
import { dirOf, insideGrid } from '../../mitwachsen-inside-look';
import { placeMap, planCells, zoneOf } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { EISGROTTE_PACK, EIS_PACK } from '../../test-worlds';
import type { RideAt } from '../../mitwachsen-ride-view';
import { EISGROTTE_PLACE, FENSTER, ZAPFEN } from './mitwachsen-eisgrotte';
import { ON_ICE, cellOf } from './mitwachsen-eisgrotte-bau';
import {
  EISGROTTE_COLORS,
  EISGROTTE_NOTES,
  NEST,
  SEE_LOOK,
  ZAPFEN_FORM,
  beckenParts,
  eisgrotteCells,
  eisgrotteClutterSpots,
  eisgrotteOrtAt,
  eisgrotteThings,
  ortOf,
  zapfenParts,
} from './mitwachsen-eisgrotte-look';
import { EISGROTTE_ARTEN, EISGROTTE_ALLE_WESEN, ZAPFEN_ARTEN, eisgrotteWesenOf } from './mitwachsen-eisgrotte-wesen';
import {
  EISGROTTE_WESEN_TOENE,
  FISCH_COLORS,
  ZAPFEN_TIP,
  ZAPFEN_TOENE,
  eisgrotteWesenBodies,
  eisgrotteWesenScore,
  fischParts,
  silberfischParts,
  silberfischPose,
  zapfenGlanzParts,
} from './mitwachsen-eisgrotte-wesen-look';

beforeEach(() => tryInside('eisgrotte'));
afterEach(() => tryInside('eisgrotte', false));

const PACKS = [EIS_PACK, EISGROTTE_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
/** Ein Feld des Plans einer Zone auf der Karte */
const on = (w: World, floor: string, c: number, r: number): Point =>
  placeMap(w, 'eisgrotte', EISGROTTE_PLACE)!(floor, c, r);
const zone = (w: World, p: Point) => zoneOf(w, 'eisgrotte', EISGROTTE_PLACE, p);

/** Wach an Feld `p`, Stufe 4, der Spalt wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', late = false): State {
  const s = initialState(w, { openGates: ['eis'], packs: { innen: { wach: ['eisgrotte'] } } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, late, player: { x: p[0], y: p[1], dir } };
}
function go(w: World, s: State, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, PACKS);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const said = (events: GameEvent[]) => events.filter((e) => e.type === 'innenwesen');
const being = (w: World, id: string): BeingPlan => eisgrotteWesenOf(w).find((b) => b.id === id)!;
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const isRed = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return r! - Math.max(g!, b!) >= 60;
};
const isLilac = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return r! > g! + 25 && b! > g! + 25;
};

describe('Bau: Klingende Halle und Stiller Eissee (#255 X3c)', () => {
  it('über die Eistreppen zu Fuß hinab und wieder hinauf, mit kurzem Abblenden; seit Schritt d auch in den Flockensaal', () => {
    const w = world();
    const way = w.insides!.get('eisgrotte')!;
    const zones = new Set<string>();
    for (const [cell, arrival] of way.stairs) {
      const [sx, sy] = cell.split(',').map(Number) as [number, number];
      const fronts = [...way.stairs.values()].filter((v) => Math.abs(v.to[0] - sx) + Math.abs(v.to[1] - sy) === 1);
      expect(fronts.length, cell).toBeGreaterThan(0);
      const front = fronts[0]!;
      const d = dirOf(front.to, [sx, sy])!;
      const { s, events } = go(w, at(w, front.to, d), { type: 'move', dir: d });
      expect(
        events.find((e) => e.type === 'inside'),
        cell,
      ).toMatchObject({ what: 'stair', region: 'eisgrotte' });
      expect([s.player.x, s.player.y]).toEqual([...arrival.to]);
      expect(zone(w, arrival.to)).not.toBe(zone(w, front.to));
      zones.add(zone(w, arrival.to)!);
    }
    expect([...zones].sort()).toEqual(['eisgang', 'eissee', 'flockensaal', 'klanghalle']);
    for (const p of eisgrotteCells(w, 'W')) {
      expect(way.stairs.has(key(p))).toBe(true);
      expect(w.cell(...p).solid).toBe(false);
    }
  });

  it('der See ist Boden aus Eis, auch seine Mitte, eben auf der Höhe des Ufers; nichts darauf ist fest', () => {
    expect(cellOf('7', 1)).toMatchObject({ h: 2, solid: false, ground: 'ice', region: 'eisgrotte' });
    const w = world();
    const ice = [...ON_ICE].flatMap((ch) => eisgrotteCells(w, ch, 'eissee'));
    expect(ice.length).toBeGreaterThanOrEqual(150);
    const shore = eisgrotteCells(w, '.', 'eissee').map((p) => w.cell(...p).h);
    for (const p of ice) expect(w.cell(...p), key(p)).toMatchObject({ ground: 'ice', solid: false, h: 2 });
    expect(shore).toContain(2);
  });

  it('Raus aus Halle und See: sofort vor den Spalt im Tal; Mond-Knopf am Abend ins Iglubett, dort aufwachen', () => {
    const w = world();
    const way = w.insides!.get('eisgrotte')!;
    for (const p of [eisgrotteCells(w, '5')[0]!, eisgrotteCells(w, '7')[0]!, eisgrotteCells(w, 'K')[0]!]) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('eis');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
    const { s } = go(w, at(w, eisgrotteCells(w, '8')[0]!, 'n', true), { type: 'mond' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.eisgrotte.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(w.realm(morning.player.x, morning.player.y)).toBe('eisgrotte');
  });
});

describe('Aussehen: Halle und See, jede Zone in ihrem Blau (#255 X3c)', () => {
  it('Räume je Zone: Eisröhre, Halle, Schal-Nische, Becken; Eisgang am See, Ufer, See, Gang hinab, Schlitten, Kinderzimmer', () => {
    expect(ortOf(20, 22, 'klanghalle')).toBe('roehre');
    expect(ortOf(21, 8, 'klanghalle')).toBe('halle');
    expect(ortOf(14, 25, 'klanghalle')).toBe('schal');
    expect(ortOf(27, 27, 'klanghalle')).toBe('becken');
    expect(ortOf(19, 23, 'eissee')).toBe('seegang');
    expect(ortOf(20, 13, 'eissee')).toBe('see');
    expect(ortOf(7, 14, 'eissee')).toBe('ufer');
    expect(ortOf(20, 3, 'eissee')).toBe('hinab');
    expect(ortOf(13, 25, 'eissee')).toBe('schlitten');
    expect(ortOf(24, 24, 'eissee')).toBe('kinder');
    expect(ortOf(15, 6)).toBe('kammer'); // der Eisgang wie in Schritt b
    const w = world();
    const grid = insideGrid(w, w.insides!.get('eisgrotte')!);
    for (const [ch, ort] of [
      ['4', 'roehre'],
      ['5', 'halle'],
      ['C', 'schal'],
      ['D', 'becken'],
      ['6', 'seegang'],
      ['7', 'see'],
      ['8', 'hinab'],
      ['E', 'schlitten'],
      ['K', 'kinder'],
    ] as const)
      expect(eisgrotteOrtAt(w, grid, eisgrotteCells(w, ch)[0]!), ch).toBe(ort);
  });

  it('jede Zone hat ihr eigenes Blau (andere Bänder), kein Gold, kein Rot, kein Lila der Höhle', () => {
    const bands = (orte: (keyof typeof EISGROTTE_NOTES)[]) => new Set(orte.map((o) => EISGROTTE_NOTES[o].band));
    const z1 = bands(['spalt', 'gang', 'kammer', 'iglu', 'nische']);
    const z2 = bands(['roehre', 'halle', 'schal', 'becken']);
    const z3 = bands(['seegang', 'ufer', 'see', 'hinab', 'schlitten', 'kinder']);
    for (const b of z2) expect(z1.has(b), b).toBe(false);
    for (const b of z3) expect(z1.has(b) || z2.has(b), b).toBe(false);
    const all = [
      ...Object.values(EISGROTTE_COLORS),
      ...Object.values(EISGROTTE_NOTES).flatMap((n) => [
        n.band,
        ...n.floor,
        ...('mosaic' in n ? [n.mosaic] : []),
        ...('side' in n ? [n.side] : []),
      ]),
      ...Object.values(FISCH_COLORS),
    ];
    expect(all).not.toContain(ACTION_GOLD);
    for (const c of all) {
      expect(isRed(c), c).toBe(false);
      expect(isLilac(c), c).toBe(false);
    }
    // das Eis des Sees ist blauer und dunkler als der Schnee am Ufer
    const lum = (c: string) => [1, 3, 5].reduce((a, i) => a + parseInt(c.slice(i, i + 2), 16), 0);
    expect(lum(EISGROTTE_NOTES.see.floor[0])).toBeLessThan(lum(EISGROTTE_NOTES.ufer.floor[0]));
  });

  it('Dinge: offene Eistreppen (seit Schritt d auch W), sieben Eiszapfen über ihren Feldern, Risse nur im Eis, Becken und Nest', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('eisgrotte')!);
    const parts = eisgrotteThings(w, grid);
    const near = (cx: number, cy: number, r: number) =>
      parts.some(([x, y]) => Math.abs(x - cx) <= r && Math.abs(y - cy) <= r);
    for (const ch of ['V', 'W', 'D', 'K'])
      for (const [cx, cy] of eisgrotteCells(w, ch)) expect(near(cx, cy, 1), ch).toBe(true);
    const zs = eisgrotteCells(w, ZAPFEN, 'klanghalle');
    expect(zs).toHaveLength(7);
    for (const [x, y] of zs) {
      const h = grid.cell(x, y).h;
      const hang = parts.filter(([px, py, pz]) => px >= x && px < x + 1 && py >= y && py < y + 1 && pz > h + 1);
      expect(hang.length, key([x, y])).toBeGreaterThan(4);
      // die Spitze hängt über Jonas' Kopf (er geht darunter durch), der Brocken oben nicht über dem Dunkel
      expect(Math.min(...hang.map((p) => p[2])) - h).toBeCloseTo(ZAPFEN_TIP, 5);
      expect(Math.max(...hang.map((p) => p[2] + p[5])) - h).toBeLessThanOrEqual(ZAPFEN_FORM.top + 1e-9);
    }
    expect(ZAPFEN_TIP).toBeGreaterThanOrEqual(1.7);
    // die Risse und Glanzpunkte liegen flach auf dem Eis des Sees
    const ice = new Set([...ON_ICE].flatMap((ch) => eisgrotteCells(w, ch, 'eissee')).map(key));
    const cracks = parts.filter((p) => p[6] === EISGROTTE_COLORS.crack);
    expect(cracks.length).toBeGreaterThan(20);
    for (const p of cracks) {
      expect(ice.has(key([Math.floor(p[0]), Math.floor(p[1])])), key([p[0], p[1]])).toBe(true);
      expect(p[5]).toBeLessThan(0.01);
    }
    expect(SEE_LOOK.crack + SEE_LOOK.glint).toBeLessThan(0.5);
    // Becken: Wasser im Rand aus Eis, niedrig; das Nest auf den drei Feldern der kleinsten Krümel
    const becken = beckenParts(0, 0, 1);
    expect(becken.some((p) => p[6] === EISGROTTE_COLORS.water)).toBe(true);
    expect(Math.max(...becken.map((p) => p[2] + p[5]))).toBeLessThan(1.3);
    const krumen = ['kruemel-winzig-1', 'kruemel-winzig-2', 'kruemel-winzig-3'].map((id) =>
      key(being(w, id).cells[0]!),
    );
    expect(NEST.map(([c, r]) => key(on(w, 'eissee', c, r))).sort()).toEqual([...krumen].sort());
    // an Treppen, Funden und unter den Eiszapfen steht nichts an der Wand
    const kept = new Set(['V', 'C', 'D', 'E', 'K', ZAPFEN].flatMap((ch) => eisgrotteCells(w, ch)).map(key));
    for (const spot of eisgrotteClutterSpots(w, grid)) expect(kept.has(key([spot.x, spot.y]))).toBe(false);
  });

  it('ein Eiszapfen: Absätze nach unten schmaler, unten die Spitze, am Boden ein flacher Kranz aus Reif', () => {
    const parts = zapfenParts(0, 0, 1);
    const ice = parts.filter((p) => p[6] === EISGROTTE_COLORS.zapfen && p[2] > 2); // seit #255 X3e heller als die Wände
    const lowest = ice.reduce((a, b) => (b[2] < a[2] ? b : a));
    expect(lowest[2]).toBeCloseTo(1 + ZAPFEN_TIP, 5);
    expect(lowest[3]).toBeLessThan(0.1);
    const frost = parts.filter((p) => p[6] === EISGROTTE_COLORS.frost);
    expect(frost).toHaveLength(8);
    for (const p of frost) expect(p[2] + p[5]).toBeLessThan(1.02);
  });
});

describe('Wesen der Halle und des Sees (#255 X3c)', () => {
  it('alle stehen in gebauten Zonen auf Boden; der Silberfisch auf dem Fund vor seinem Fenster, die Fische nur auf dem Eis', () => {
    const w = world();
    const all = eisgrotteWesenOf(w);
    expect(all.map((b) => b.id)).toEqual(EISGROTTE_ALLE_WESEN.map((p) => p.id));
    const grid = insideGrid(w, w.insides!.get('eisgrotte')!);
    for (const b of all)
      for (const p of [...b.cells, ...(b.lane ?? [])]) expect(w.cell(...p).solid, `${b.id} ${key(p)}`).toBe(false);
    expect(being(w, 'silberfisch').cells).toEqual([eisgrotteCells(w, 'D')[0]]);
    const ice = new Set([...ON_ICE].flatMap((ch) => eisgrotteCells(w, ch, 'eissee')).map(key));
    const fische = all.filter((b) => b.kind === 'fisch');
    expect(fische).toHaveLength(3);
    for (const f of fische) {
      expect(f.lane!.length).toBeGreaterThanOrEqual(8);
      for (const p of f.lane!) expect(ice.has(key(p)), `${f.id} ${key(p)}`).toBe(true);
    }
    // die kleinsten Krümel im Kinderzimmer, und davor ein freies Feld, wo Jonas bei ihnen steht
    for (const id of ['kruemel-winzig-1', 'kruemel-winzig-2', 'kruemel-winzig-3'])
      expect(eisgrotteOrtAt(w, grid, being(w, id).cells[0]!)).toBe('kinder');
    const front = on(w, 'eissee', 25, 25);
    expect(all.some((b) => b.cells.some((c) => key(c) === key(front)))).toBe(false);
    // die Eiszapfen: je einer auf seinem Feld `z`, jeder seine eigene Art (sein eigener Ton)
    const zapfen = all.filter((b) => b.kind.startsWith('zapfen'));
    expect(zapfen.map((b) => b.kind)).toEqual([...ZAPFEN_ARTEN]);
    expect(zapfen.map((b) => key(b.cells[0]!)).sort()).toEqual(eisgrotteCells(w, ZAPFEN).map(key).sort());
  });

  it('Silberfisch: Hineinlaufen, er antwortet einmal mit „blubb“ und bleibt hinter seinem Fenster; gehaltener Pfeil still', () => {
    const w = world();
    const f = being(w, 'silberfisch');
    const [x, y] = f.cells[0]!;
    const from = on(w, 'klanghalle', 27, 27);
    const d = dirOf(from, [x, y])!;
    const first = go(w, at(w, from, d), { type: 'move', dir: d });
    expect(said(first.events)).toEqual([{ type: 'innenwesen', x, y, who: 'silberfisch', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual([...from]);
    expect(said(go(w, first.s, { type: 'move', dir: d }).events)).toEqual([]);
    const score = eisgrotteWesenScore(said(first.events)[0] as never)!;
    expect(score).toEqual([...EISGROTTE_WESEN_TOENE.silberfisch]);
    expect(score.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.03)).toBe(true);
    expect(EISGROTTE_ARTEN.silberfisch.roll).toBeUndefined();
  });

  it('Fische unter dem Eis: Jonas geht über sie hinweg; tritt er über einen, antwortet er einmal („plopp“)', () => {
    const w = world();
    const f = being(w, 'fisch-nord');
    const [x, y] = f.lane![0]!;
    expect([x, y]).toEqual(on(w, 'eissee', 12, 10));
    const from = on(w, 'eissee', 11, 10);
    const d = dirOf(from, [x, y])!;
    const back = dirOf([x, y], from)!;
    // hinüber treten: kein Anstoßen, die Figur steht auf dem Feld über dem Fisch
    let r = go(w, at(w, from, d), { type: 'move', dir: d });
    expect([r.s.player.x, r.s.player.y]).toEqual([x, y]);
    expect(said(r.events).filter((e) => e.who !== 'fisch')).toEqual([]);
    r = go(w, r.s, { type: 'tick' });
    const plopp = [...said(r.events)].filter((e) => e.who === 'fisch');
    expect(plopp).toEqual([{ type: 'innenwesen', x, y, who: 'fisch', act: 'antwort' }]);
    // stehen bleiben: still; wieder herunter und hinauf: er antwortet neu
    for (let i = 0; i < 5; i++) {
      r = go(w, r.s, { type: 'tick' });
      expect(said(r.events)).toEqual([]);
    }
    r = go(w, r.s, { type: 'move', dir: back }, { type: 'tick' }, { type: 'move', dir: d }, { type: 'tick' });
    expect(said(r.events).filter((e) => e.who === 'fisch')).toHaveLength(1);
    const score = eisgrotteWesenScore(plopp[0] as never)!;
    expect(score.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.03)).toBe(true);
  });

  it('Fische ziehen langsam weiter, wenn Jonas weit weg ist, und nie unter ihn oder auf ihn zu (neutrale Regeln)', () => {
    const w = world();
    // weit weg am Ufer: sie ziehen
    let s = at(w, on(w, 'eissee', 7, 14));
    for (let i = 0; i < 200; i++) s = go(w, s, { type: 'tick' }).s;
    const moved = ['fisch-nord', 'fisch-sued', 'fisch-ost'].filter(
      (id) => (beingsOf(s.packs, 'eisgrotte').roll[id]?.i ?? 0) > 0,
    );
    expect(moved.length).toBeGreaterThanOrEqual(2);
    // Jonas steht mitten auf dem See: kein Fisch kommt ihm je näher als `CALM.still` (er wartet oder zieht weg)
    const me = eisgrotteCells(w, '7')[0]!;
    s = at(w, me);
    const fische = eisgrotteWesenOf(w).filter((b) => b.kind === 'fisch');
    for (let i = 0; i < 400; i++) {
      const before = fische.map((b) => cellsNow(b, beingsOf(s.packs, 'eisgrotte'))[0]!);
      s = go(w, s, { type: 'tick' }).s;
      fische.forEach((b, k) => {
        const now = cellsNow(b, beingsOf(s.packs, 'eisgrotte'))[0]!;
        const d0 = Math.hypot(before[k]![0] - me[0], before[k]![1] - me[1]);
        const d1 = Math.hypot(now[0] - me[0], now[1] - me[1]);
        if (d1 < d0) expect(d1, b.id).toBeGreaterThanOrEqual(CALM.far);
        expect(key(now)).not.toBe(key(me));
      });
    }
  });

  it('die kleinsten Krümel antworten wie die großen; im Bild kleiner', () => {
    const w = world();
    const k = being(w, 'kruemel-winzig-3');
    const [x, y] = k.cells[0]!;
    const from = on(w, 'eissee', 25, 25);
    const d = dirOf(from, [x, y])!;
    const r = go(w, at(w, from, d), { type: 'move', dir: d });
    expect(said(r.events)).toEqual([{ type: 'innenwesen', x, y, who: 'kruemel', act: 'antwort' }]);
    const bodies = eisgrotteWesenBodies(at(w, from), w, AT);
    const small = bodies.find((b) => b.id === 'innen:kruemel-winzig-3')!;
    const big = bodies.find((b) => b.id === 'innen:kruemel-gross')!;
    const top = (b: typeof small) => Math.max(...b.parts.map((p) => p[2] + p[5]));
    expect(top(small)).toBeLessThan(top(big) * 0.6);
  });

  it('Eiszapfen: unter einem hindurch klingt er einmal mit seinem Ton; je Zapfen ein anderer, leise, nie im Takt', () => {
    const w = world();
    const z = being(w, 'zapfen-4');
    const [x, y] = z.cells[0]!;
    const [c, row] = planCells(EISGROTTE_PLACE, 'klanghalle', ZAPFEN)[3]!;
    expect([x, y]).toEqual(on(w, 'klanghalle', c, row));
    const from = on(w, 'klanghalle', c, row + 1);
    const up = dirOf(from, [x, y])!;
    const down = dirOf([x, y], from)!;
    let r = go(w, at(w, from, up), { type: 'move', dir: up }, { type: 'tick' });
    expect([r.s.player.x, r.s.player.y]).toEqual([x, y]);
    expect(said(r.events)).toEqual([{ type: 'innenwesen', x, y, who: 'zapfen-4', act: 'antwort' }]);
    r = go(w, r.s, { type: 'tick' }, { type: 'tick' });
    expect(said(r.events)).toEqual([]);
    // weiter: kein Ton, bis Jonas wieder darunter tritt
    r = go(w, r.s, { type: 'move', dir: up }, { type: 'tick' }, { type: 'move', dir: down }, { type: 'tick' });
    expect(said(r.events).map((e) => e.who)).toEqual(['zapfen-4']);
    const freqs = ZAPFEN_ARTEN.map((a) => ZAPFEN_TOENE[a]);
    expect(new Set(freqs).size).toBe(7);
    for (const a of ZAPFEN_ARTEN) {
      const score = eisgrotteWesenScore({ type: 'innenwesen', x, y, who: a, act: 'antwort' })!;
      expect(score.length).toBeGreaterThan(0);
      expect(score.every(([, len, wave, gain]) => wave === 'sine' && len <= 0.7 && gain <= 0.03)).toBe(true);
    }
    // in der Reihe des Plans keine Tonleiter: nicht nur steigend, nicht nur fallend
    const rising = freqs.every((f, i) => i === 0 || f > freqs[i - 1]!);
    const falling = freqs.every((f, i) => i === 0 || f < freqs[i - 1]!);
    expect(rising || falling).toBe(false);
  });

  it('Bild: Fisch flach und durchscheinend ohne Fleck, Silberfisch wedelt und blubbert, Zapfen schimmert nur beim Klingen', () => {
    const w = world();
    const AT_SEE = at(w, eisgrotteCells(w, '7')[0]!);
    const bodies = eisgrotteWesenBodies(AT_SEE, w, AT);
    const fisch = bodies.find((b) => b.id === 'innen:fisch-nord')!;
    expect(fisch).toMatchObject({ sheer: true, flat: true, foot: 0 });
    expect(Math.max(...fisch.parts.map((p) => p[2] + p[5]))).toBeLessThan(0.05);
    expect(fischParts(0, 0.5).length).toBeGreaterThan(fischParts(0).length); // der Blasenring
    expect(bodies.some((b) => b.id.startsWith('innen:zapfen'))).toBe(false);
    // der Silberfisch: Augen zu, bei der Antwort auf, die Flosse wedelt, die Blase steigt; bei stillem Bild ohne Blase
    expect(silberfischPose(undefined, false)).toEqual({ eye: 'zu', tail: 0 });
    const mid = silberfischPose(0.5, false);
    expect(mid.eye).toBe('auf');
    expect(mid.bubble).toBeDefined();
    expect(silberfischPose(0.5, true)).toEqual({ eye: 'auf', tail: 0 });
    expect(silberfischParts('zu').length).toBeLessThan(silberfischParts('auf', 0, 0.5).length);
    const colors = new Set(silberfischParts('auf', 0.05, 0.3).flatMap((p) => [p[6], p[7]]));
    expect(colors.has(FISCH_COLORS.shadow)).toBe(true);
    expect(colors.has(ACTION_GOLD)).toBe(false);
    // hinter seinem Fenster (Hub-Seite): auf dem Feld `D` gezeichnet, aber am Glas der Wand gegenüber dem Gang, längs
    // des Fensters, in Höhe der Scheibe; bis Schritt d nur blass hinter dem Glas, antwortet er, deutlich
    const fx = being(w, 'silberfisch');
    const [dx, dy] = fx.cells[0]!;
    const AT_D = at(w, on(w, 'klanghalle', 27, 27), 'e');
    const asleep = eisgrotteWesenBodies(AT_D, w, AT).find((b) => b.id === 'innen:silberfisch')!;
    // in der anderen Hälfte des Fensters (ein Feld nach Norden), so verdeckt ihn Jonas vor `D` nicht
    expect(asleep).toMatchObject({ x: dx, y: dy - 1, dir: 'n', sheer: true });
    // rechts vom Fisch (Blick nach Norden) das Fenster, 2 Felder
    expect(eisgrotteCells(w, FENSTER).map(key)).toEqual(
      expect.arrayContaining([key([dx + 1, dy]), key([dx + 1, dy - 1])]),
    );
    const body = silberfischParts('zu');
    expect(Math.min(...body.map((p) => p[1]))).toBeGreaterThan(0.2); // dicht am Glas (es beginnt bei 0,42)
    expect(Math.max(...body.map((p) => p[1] + p[4]))).toBeLessThanOrEqual(0.42);
    expect(Math.min(...body.map((p) => p[2]))).toBeGreaterThan(0.4); // in Höhe der Scheibe (0,4 bis 1,6)
    expect(Math.max(...silberfischParts('auf', 0, 0.99).map((p) => p[2] + p[5]))).toBeLessThan(1.6);
    const answering = go(w, AT_D, { type: 'move', dir: 'e' }).s;
    const near = eisgrotteWesenBodies(answering, w, AT).find((b) => b.id === 'innen:silberfisch')!;
    expect(near.sheer).toBeUndefined(); // antwortet er, kommt er ans Glas: deutlich zu sehen
    // ein Zapfen klingt: dann sein Schimmer im Bild; bei stillem Bild nur der Kern
    const z = being(w, 'zapfen-1');
    const [x, y] = z.cells[0]!;
    const [c, row] = planCells(EISGROTTE_PLACE, 'klanghalle', ZAPFEN)[0]!;
    const from = on(w, 'klanghalle', c, row + 1);
    const up = dirOf(from, [x, y])!;
    const rung = go(w, at(w, from, up), { type: 'move', dir: up }, { type: 'tick' }).s;
    const glanz = eisgrotteWesenBodies(rung, w, AT).find((b) => b.id === 'innen:zapfen-1')!;
    expect(glanz).toMatchObject({ shine: true, x, y });
    expect(zapfenGlanzParts(0.5, true)).toHaveLength(1);
    expect(zapfenGlanzParts(0.5, false).length).toBeGreaterThan(5);
    const later = { ...rung, tick: rung.tick + EISGROTTE_ARTEN['zapfen-1'].answer + 1 };
    expect(eisgrotteWesenBodies(later, w, AT).some((b) => b.id === 'innen:zapfen-1')).toBe(false);
  });

  it('Töne: jede Art hat ihre Antwort, nichts meldet sich von selbst', () => {
    for (const a of Object.keys(EISGROTTE_ARTEN)) {
      expect(EISGROTTE_ARTEN[a as keyof typeof EISGROTTE_ARTEN].near, a).toBeUndefined();
      expect(eisgrotteWesenScore({ type: 'innenwesen', x: 0, y: 0, who: a, act: 'nah' })).toEqual([]);
    }
    expect(eisgrotteWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'mumie', act: 'antwort' })).toBeUndefined();
  });
});
