// Eisgrotte, Schritt d „Zone 4 mit der Geschichte“ (#255 X3d, Plan docs/games/eisgrotte.md): der Flockensaal gebaut und
// über die Eistreppe `W` erreichbar, die Geschichte (acht Fenster freipusten, die große Flocke leuchtet, das Polarlicht
// zieht), der Geheimweg (die Schmelzwand zurück in die Iglu-Bettkammer, mit dem Wegweiser) und das Andenken (gemerkt im
// Spielstand; sein Bild im Eisfall prüft worlds/eis/mitwachsen-eisgrotte-tuer.test.ts). Nur mit
// `tryInside('eisgrotte')`; ohne Schalter prüft mitwachsen-eisgrotte-live.test.ts den Abdruck der Welt des Kindes.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside, tryWegweiser } from '../../../../data/games/mitwachsen-live';
import { SLIDE } from '../../mitwachsen-inside-geheim';
import { dirOf, insideGrid } from '../../mitwachsen-inside-look';
import { placeMap, planCells, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { keepsakes } from '../../mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { EISGROTTE_PACK, EIS_PACK } from '../../test-worlds';
import { EISGROTTE_PLACE, EISGROTTE_PLANS, FENSTER, FLOCKENSAAL, SCHMELZWAND } from './mitwachsen-eisgrotte';
import { EISGROTTE_BUILT } from './mitwachsen-eisgrotte-bau';
import {
  DONE,
  FENSTER_PLAN,
  LEUCHT,
  PUST,
  allFree,
  eisgrotteStory,
  geschichteOf,
  inSaal,
  progressOf,
  schmelzOf,
  type EisgrotteGeschichte,
} from './mitwachsen-eisgrotte-geschichte';
import {
  FLOCKE_FORM,
  GEMS,
  GESCHICHTE_COLORS,
  GESCHICHTE_TOENE,
  POLARLICHT,
  flockeInWay,
  flockeParts,
  geschichteBodies,
  geschichteScore,
  polarlichtParts,
  schmelzwandParts,
} from './mitwachsen-eisgrotte-geschichte-look';
import { GLAS, glasParts } from './mitwachsen-eisgrotte-fenster-look';
import { EISGROTTE_NOTES, eisgrotteOrtAt } from './mitwachsen-eisgrotte-look';
import { eisgrotteWesenBodies } from './mitwachsen-eisgrotte-wesen-look';

beforeEach(() => tryInside('eisgrotte'));
afterEach(() => {
  tryInside('eisgrotte', false);
  tryWegweiser(false);
});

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

/** Wach an Feld `p` mit Blick `dir`, Stufe 4, der Spalt wach; `packs` dazu */
function at(w: World, p: Point, dir: State['player']['dir'] = 'n', packs: Record<string, unknown> = {}): State {
  const s = initialState(w, { openGates: ['eis'], packs: { innen: { wach: ['eisgrotte'] }, ...packs } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, player: { x: p[0], y: p[1], dir } };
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
/** Von Feld `from` (Plan) in das Feld `to` (Plan) laufen: die Figur steht auf `from` und drückt einmal dorthin */
function into(w: World, floor: string, from: Point, to: Point, packs: Record<string, unknown> = {}) {
  const a = on(w, floor, ...from);
  const d = dirOf(a, on(w, floor, ...to))!;
  return go(w, at(w, a, d, packs), { type: 'move', dir: d });
}
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => ({ type: 'tick' }));
const whos = (events: GameEvent[]) =>
  events.flatMap((e) => (e.type === 'innenwesen' && e.act === 'antwort' ? [e.who] : []));
const story = (st: State) => geschichteOf(st.packs);
const AT: RideAt = { now: 1000, frac: 0, reduced: false } as RideAt;
/** Ein Stand mit diesen freien Fenstern (alle „längst“ frei) */
const freed = (ids: readonly string[], extra: Partial<EisgrotteGeschichte> = {}): Record<string, unknown> => ({
  eisgrotte: { geschichte: { frei: Object.fromEntries(ids.map((id) => [id, DONE])), ...extra } },
});
const ALL = FENSTER_PLAN.map((f) => f.id);
const xyOf = (p: Point) => ({ x: p[0], y: p[1] });
const colorsOf = (parts: readonly (readonly unknown[])[]) =>
  parts.flatMap((p) => [p[6], p[7]]).filter((c): c is string => typeof c === 'string');
const isRed = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return r! - Math.max(g!, b!) >= 60;
};
const isLilac = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return r! > g! + 25 && b! > g! + 25;
};
/** Plan des Saals: vor der Ankunft der Eistreppe, Blick zur Flocke */
const SAAL: Point = [17, 19];

describe('Bau: Zone 4, der Flockensaal (#255 X3d)', () => {
  it('alle vier Zonen gebaut; über die Eistreppe W hinab in den Saal, an der Ankunft der Blick zur großen Flocke', () => {
    expect(EISGROTTE_BUILT.map((f) => f.id)).toEqual(['eisgang', 'klanghalle', 'eissee', 'flockensaal']);
    const w = world();
    const way = w.insides!.get('eisgrotte')!;
    const front = on(w, 'eissee', 19, 2);
    const stair = on(w, 'eissee', 19, 1);
    const d = dirOf(front, stair)!;
    const { s, events } = go(w, at(w, front, d), { type: 'move', dir: d });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'stair', region: 'eisgrotte' });
    expect(zone(w, [s.player.x, s.player.y])).toBe('flockensaal');
    expect(way.stairs.has(key(stair))).toBe(true);
    // geradeaus von der Ankunft liegt die Flocke (im Plan nach oben)
    expect(s.player.dir).toBe(dirOf(on(w, 'flockensaal', 17, 20), on(w, 'flockensaal', 17, 19)));
    expect(inSaal(w, [s.player.x, s.player.y])).toBe(true);
  });

  it('der Saal hat sein eigenes Blau, das hellste und klarste; die Flocke steht fest', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('eisgrotte')!);
    expect(eisgrotteOrtAt(w, grid, on(w, 'flockensaal', ...SAAL))).toBe('saal');
    const lum = (c: string) => [1, 3, 5].reduce((a, i) => a + parseInt(c.slice(i, i + 2), 16), 0);
    for (const o of ['gang', 'roehre', 'seegang', 'hinab'] as const)
      expect(lum(EISGROTTE_NOTES.saal.floor[0])).toBeGreaterThan(lum(EISGROTTE_NOTES[o].floor[0]));
    for (const p of eisgrotteStory(w).flocke) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'eisgrotte' });
  });
});

describe('Die acht Fenster (#255 X3d)', () => {
  it('zwei je Zone, genau die Fenster der Pläne; jedes mit Boden davor, von einer Seite', () => {
    const fromPlans = EISGROTTE_PLANS.flatMap((f) =>
      planCells(EISGROTTE_PLACE, f.id, FENSTER).map((p) => `${f.id}:${key(p)}`),
    );
    const listed = FENSTER_PLAN.flatMap((f) => f.cells.map((p) => `${f.floor}:${key(p)}`));
    expect([...listed].sort()).toEqual([...fromPlans].sort());
    for (const f of EISGROTTE_PLANS) expect(FENSTER_PLAN.filter((x) => x.floor === f.id)).toHaveLength(2);
    expect(FENSTER_PLAN.map((f) => f.bild).sort()).toEqual(
      ['eisblumen', 'eisblumen', 'eisblumen', 'eisblumen', 'eisblumen', 'schal', 'schlitten', 'silberfisch'].sort(),
    );
    const w = world();
    for (const f of eisgrotteStory(w).fenster) {
      expect(f.front, f.id).toHaveLength(2);
      expect(new Set(f.front.map((v) => v.to)).size, f.id).toBe(1);
      for (const v of f.front) expect(w.cell(...v.at).solid, f.id).toBe(false);
      for (const p of f.cells) expect(w.cell(...p).solid, f.id).toBe(true);
    }
  });

  it('hineinlaufen: Jonas pustet das Fenster frei (einmal, für immer); gehaltener Pfeil still; danach glänzt es nur', () => {
    const w = world();
    const first = into(w, 'eisgang', [14, 16], [13, 16]);
    expect(whos(first.events)).toEqual(['pusten']);
    expect(story(first.s).frei['eisgang-gang']).toBeDefined();
    // die Figur bleibt stehen, schaut ins Fenster
    expect([first.s.player.x, first.s.player.y]).toEqual(on(w, 'eisgang', 14, 16));
    const hold = go(w, first.s, { type: 'move', dir: first.s.player.dir });
    expect(whos(hold.events)).toEqual([]);
    // weg und wieder hin: es glänzt einmal, frei bleibt es
    const away = go(w, hold.s, { type: 'move', dir: 'n' });
    const back = go(w, { ...away.s, player: { ...first.s.player } }, { type: 'move', dir: first.s.player.dir });
    expect(whos(back.events)).toEqual(['fensterglanz']);
    expect(story(back.s).frei['eisgang-gang']).toBe(story(first.s).frei['eisgang-gang']);
  });

  it('jedes Fenster lässt sich von beiden Feldern davor freipusten', () => {
    const w = world();
    for (const f of eisgrotteStory(w).fenster)
      for (const v of f.front) {
        const { s, events } = go(w, at(w, v.at, v.to), { type: 'move', dir: v.to });
        expect(whos(events), f.id).toEqual(['pusten']);
        expect(Object.keys(story(s).frei), f.id).toEqual([f.id]);
      }
  });

  it('Bild: das klare Glas legt sich in 1,5 s von der Mitte aus darüber, dahinter das Stück Geschichte', () => {
    const w = world();
    const s0 = into(w, 'klanghalle', [13, 25], [12, 25]).s;
    const body = (s: State) => geschichteBodies(s, w, AT).find((b) => b.id === 'innen:fenster:schal')!;
    const width = (s: State) =>
      body(s)
        .parts.filter((p) => p[6] === GESCHICHTE_COLORS.clear)
        .reduce((a, p) => a + p[4], 0);
    const half = go(w, s0, ...ticks(PUST / 2)).s;
    const done = go(w, s0, ...ticks(PUST + 1)).s;
    expect(width(half)).toBeGreaterThan(0);
    expect(width(half)).toBeLessThan(width(done));
    expect(width(done)).toBeCloseTo(1.6, 5);
    // das Stück Geschichte erst, wenn der Beschlag mehr als halb gewichen ist
    const early = go(w, s0, ...ticks(2)).s;
    expect(colorsOf(body(early).parts)).not.toContain(GESCHICHTE_COLORS.scarf);
    // der Schal: türkis und weiß gestreift, hinter dem Glas (zur Wand hin näher als die Figur, vor dem Beschlag)
    const parts = body(done).parts;
    expect(colorsOf(parts)).toEqual(expect.arrayContaining([GESCHICHTE_COLORS.scarf, GESCHICHTE_COLORS.scarfLight]));
    for (const p of parts) expect(p[0] + p[3]).toBeLessThanOrEqual(0.42 + 1e-9);
    expect(Math.max(...parts.map((p) => p[0]))).toBeLessThanOrEqual(GLAS.f + 1e-9);
    // nur in der Zone der Figur: aus dem Eisgang ist das Fenster der Halle nicht im Bild
    const [ex, ey] = on(w, 'eisgang', 15, 20);
    const elsewhere = { ...done, player: { ...done.player, x: ex, y: ey } };
    expect(geschichteBodies(elsewhere, w, AT).some((b) => b.id === 'innen:fenster:schal')).toBe(false);
    expect(glasParts(0)).toEqual([]);
  });

  it('der Silberfisch: hinter dem beschlagenen Glas ein blasser Schatten, hinter dem freien deutlich', () => {
    const w = world();
    const fish = (s: State) => eisgrotteWesenBodies(s, w, AT).find((b) => b.id === 'innen:silberfisch')!;
    const s = at(w, on(w, 'klanghalle', 27, 26), 'e');
    expect(fish(s).sheer).toBe(true);
    const free = at(w, on(w, 'klanghalle', 27, 26), 'e', freed(['silberfisch']));
    expect(fish(free).sheer).toBeUndefined();
    // freipusten vom Feld vor dem Fenster
    expect(whos(into(w, 'klanghalle', [28, 26], [29, 26]).events)).toEqual(['pusten']);
  });
});

describe('Die große Flocke und das Ende der Geschichte (#255 X3d)', () => {
  it('am Sockel ein Kristall je Fenster, er leuchtet, sobald sein Fenster frei ist', () => {
    expect(GEMS).toBe(8);
    const lit = FENSTER_PLAN.map((_, i) => i < 3);
    const parts = flockeParts(0, lit);
    expect(parts.filter((p) => p[6] === GESCHICHTE_COLORS.gemLit)).toHaveLength(3);
    expect(parts.filter((p) => p[6] === GESCHICHTE_COLORS.gem)).toHaveLength(5);
    // matt ohne Schein, leuchtend weiß mit Schein; hoch und flach
    expect(colorsOf(flockeParts(0, lit))).toContain(GESCHICHTE_COLORS.flakeDim);
    expect(colorsOf(flockeParts(1, lit))).toContain(GESCHICHTE_COLORS.flakeLit);
    const top = Math.max(...flockeParts(1, lit).map((p) => p[2] + p[5]));
    expect(top).toBeGreaterThan(FLOCKE_FORM.z + FLOCKE_FORM.arm);
    expect(top).toBeLessThan(2.6);
  });

  it('sind alle acht Fenster frei, leuchtet sie, sobald Jonas im Saal ist; draußen bleibt das Andenken', () => {
    const w = world();
    const outside = go(w, at(w, on(w, 'eissee', 20, 19), 'n', freed(ALL)), ...ticks(3));
    expect(whos(outside.events)).toEqual([]);
    expect(story(outside.s).flocke).toBeUndefined();
    const inside = go(w, at(w, on(w, 'flockensaal', ...SAAL), 'n', freed(ALL)), ...ticks(2));
    expect(whos(inside.events)).toEqual(['flocke']);
    expect(story(inside.s).flocke).toBeDefined();
    expect(keepsakes(inside.s.packs)).toEqual(['eisgrotte']);
    // einmal, nicht wieder
    expect(whos(go(w, inside.s, ...ticks(LEUCHT * 3)).events)).toEqual([]);
  });

  it('fehlt ein Fenster, schläft sie weiter; nichts eilt, nichts geht verloren', () => {
    const w = world();
    const seven = ALL.slice(0, 7);
    const r = go(w, at(w, on(w, 'flockensaal', ...SAAL), 'n', freed(seven)), ...ticks(50));
    expect(whos(r.events)).toEqual([]);
    expect(allFree(story(r.s))).toBe(false);
    expect(Object.keys(story(r.s).frei).sort()).toEqual([...seven].sort());
    expect(keepsakes(r.s.packs)).toEqual([]);
  });

  it('Bild: die Flocke leuchtet in 3 s auf, danach zieht das Polarlicht hinter ihr über dem Saal; still bei reduzierter Bewegung', () => {
    const w = world();
    const s = go(w, at(w, on(w, 'flockensaal', ...SAAL), 'n', freed(ALL)), ...ticks(1)).s;
    const ids = (st: State, a: RideAt = AT) => geschichteBodies(st, w, a).map((b) => b.id);
    expect(ids(s)).toContain('innen:flocke');
    expect(ids(s)).not.toContain('innen:polarlicht');
    const later = go(w, s, ...ticks(LEUCHT)).s;
    const aurora = geschichteBodies(later, w, AT).find((b) => b.id === 'innen:polarlicht')!;
    expect(aurora).toMatchObject({ aloft: true, sheer: true, shine: true });
    // über dem Saal, hinter der Flocke (vorn ist zur Ankunft), über den Wänden
    for (const p of aurora.parts) {
      expect(p[0]).toBeLessThan(0);
      expect(p[2]).toBeGreaterThan(2);
    }
    const a = geschichteBodies(later, w, { ...AT, now: 0 }).find((b) => b.id === 'innen:polarlicht')!.key;
    const b = geschichteBodies(later, w, { ...AT, now: POLARLICHT.period / 2 }).find(
      (x) => x.id === 'innen:polarlicht',
    )!.key;
    expect(a).not.toBe(b);
    const quiet = (now: number) =>
      geschichteBodies(later, w, { ...AT, now, reduced: true }).find((x) => x.id === 'innen:polarlicht')!.key;
    expect(quiet(0)).toBe(quiet(POLARLICHT.period / 2));
    expect(polarlichtParts(0).length).toBe(POLARLICHT.back.length * POLARLICHT.bands);
  });

  it('steht sie zwischen Auge und Figur (Jonas hinter ihr bei den Fenstern), wird sie durchscheinend', () => {
    const w = world();
    const flake = (p: Point, dir: State['player']['dir']) =>
      geschichteBodies(at(w, p, dir), w, AT).find((b) => b.id === 'innen:flocke')!;
    const north = dirOf(on(w, 'flockensaal', 17, 9), on(w, 'flockensaal', 17, 8))!;
    // vor der Flocke, Blick zu ihr: deckend
    expect(flake(on(w, 'flockensaal', 17, 12), north).sheer).toBeUndefined();
    // hinter ihr, Blick zu den Fenstern: Das Auge stünde in ihr
    expect(flake(on(w, 'flockensaal', 17, 4), north).sheer).toBe(true);
    expect(flockeInWay(eisgrotteStory(w).flocke, { ...xyOf(on(w, 'flockensaal', 5, 12)), dir: north })).toBe(false);
  });

  it('in die Flocke laufen: sie glitzert leise, einmal je Annäherung; sie steht fest', () => {
    const w = world();
    const r = into(w, 'flockensaal', [17, 8], [17, 7]);
    expect(whos(r.events)).toEqual(['flockenglanz']);
    expect([r.s.player.x, r.s.player.y]).toEqual(on(w, 'flockensaal', 17, 8));
    expect(whos(go(w, r.s, { type: 'move', dir: r.s.player.dir }).events)).toEqual([]);
  });
});

describe('Geheimweg: die Schmelzwand (#255 X3d)', () => {
  it('genau einer; hineinlaufen: sie schmilzt; danach hindurch, Jonas steht in der Iglu-Bettkammer vor ihrem Bild', () => {
    const w = world();
    expect(schmelzOf(w)).toHaveLength(1);
    const first = into(w, 'flockensaal', [...SCHMELZWAND.from[0]!], [...SCHMELZWAND.wall[0]!]);
    expect(whos(first.events)).toEqual(['schmelzwand']);
    // noch beim Schmelzen: stehen bleiben
    const early = go(w, first.s, { type: 'move', dir: first.s.player.dir });
    expect(zone(w, [early.s.player.x, early.s.player.y])).toBe('flockensaal');
    const melted = go(w, first.s, ...ticks(SLIDE + 1)).s;
    const through = go(w, melted, { type: 'move', dir: melted.player.dir });
    expect(through.events.find((e) => e.type === 'inside')).toBeDefined();
    expect([through.s.player.x, through.s.player.y]).toEqual(on(w, 'eisgang', ...SCHMELZWAND.to[0]!));
    expect(zone(w, [through.s.player.x, through.s.player.y])).toBe('eisgang');
    const bed = w.homes.eisgrotte.bed;
    expect(Math.abs(through.s.player.x - bed[0]) + Math.abs(through.s.player.y - bed[1])).toBeLessThanOrEqual(8);
  });

  it('Bild: Milchglas, das von oben schmilzt; offen ein türkiser Gang und eine Pfütze', () => {
    const tall = (p: number) =>
      Math.max(
        0,
        ...schmelzwandParts(p)
          .filter((x) => x[6] === GESCHICHTE_COLORS.pane)
          .map((x) => x[5]),
      );
    expect(tall(0)).toBeCloseTo(1.85, 5);
    expect(tall(0.5)).toBeLessThan(tall(0));
    expect(tall(1)).toBe(0);
    expect(colorsOf(schmelzwandParts(1))).toEqual(
      expect.arrayContaining([GESCHICHTE_COLORS.passage, GESCHICHTE_COLORS.puddle]),
    );
  });

  it('daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett (nur mit `WEGWEISER_LIVE`)', () => {
    const w = world();
    const s = at(w, on(w, 'flockensaal', 33, 16), 'e');
    const sign = () => geschichteBodies(s, w, AT).filter((b) => b.id === 'innen:wegweiser:schmelzwand');
    expect(sign()).toEqual([]);
    tryWegweiser();
    const [b] = sign();
    expect(b).toBeDefined();
    const cell: Point = [Math.floor(b!.x + 0.5), Math.floor(b!.y + 0.5)];
    expect(w.cell(...cell).solid).toBe(false);
    expect(zone(w, cell)).toBe('flockensaal');
  });
});

describe('Nach dem Laden: der Takt beginnt bei 0, nichts läuft noch einmal ab (#255 X3d)', () => {
  it('frei und leuchtend bei Takt 500: von 0 bis 600 kein Ton, alles bleibt fertig', () => {
    const w = world();
    const geschichte: EisgrotteGeschichte = { frei: Object.fromEntries(ALL.map((id) => [id, 500])), flocke: 500 };
    let s: State = { ...at(w, on(w, 'flockensaal', ...SAAL), 'n', { eisgrotte: { geschichte } }), tick: 0 };
    const heard: string[] = [];
    while (s.tick < 600) {
      const r = go(w, s, { type: 'tick' });
      s = r.s;
      heard.push(...whos(r.events));
      const st = story(s);
      for (const t of Object.values(st.frei)) expect(progressOf(t, s.tick, PUST)).toBe(1);
      expect(progressOf(st.flocke, s.tick, LEUCHT)).toBe(1);
    }
    expect(heard).toEqual([]);
    expect(new Set(Object.values(story(s).frei))).toEqual(new Set([DONE]));
    expect(story(s).flocke).toBe(DONE);
  });

  it('frisch gepustet: aufgeräumt erst nach dem Freiwerden', () => {
    const w = world();
    const s = into(w, 'eisgang', [14, 16], [13, 16]).s;
    expect(story(go(w, s, ...ticks(PUST - 2)).s).frei['eisgang-gang']).not.toBe(DONE);
    expect(story(go(w, s, ...ticks(PUST + 1)).s).frei['eisgang-gang']).toBe(DONE);
  });
});

describe('Farben und Töne der Geschichte (#255 X3d)', () => {
  it('kein Gold (nur Aktionen), kein Rot, kein Lila', () => {
    for (const c of Object.values(GESCHICHTE_COLORS)) {
      expect(c.toLowerCase(), c).not.toBe(ACTION_GOLD.toLowerCase());
      expect(isRed(c), c).toBe(false);
      expect(isLilac(c), c).toBe(false);
    }
  });

  it('nur als Antwort, leise und kurz', () => {
    for (const [hz, len, , gain, , delay] of Object.values(GESCHICHTE_TOENE).flat()) {
      expect(gain).toBeLessThanOrEqual(0.026);
      expect(len + delay).toBeLessThan(1.3);
      expect(hz).toBeGreaterThan(100);
    }
    for (const who of Object.keys(GESCHICHTE_TOENE))
      expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' })!.length).toBeGreaterThan(0);
    expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who: 'kruemel', act: 'antwort' })).toBeUndefined();
  });

  it('zehn Minuten im Saal ohne Zutun: kein Ton von selbst', () => {
    const w = world();
    const quiet = go(w, at(w, on(w, 'flockensaal', ...SAAL), 'n', freed(ALL, { flocke: 0 })), ...ticks(6000));
    expect(quiet.events.filter((e) => e.type === 'innenwesen')).toEqual([]);
  });

  it('die Geschichte gehört nur der Eisgrotte: der Flockensaal liegt im Platz weit weg', () => {
    const w = world();
    expect(w.realm(...on(w, FLOCKENSAAL.id, ...SAAL))).toBe('eisgrotte');
  });
});
