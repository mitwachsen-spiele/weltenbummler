// Eisgrotte, Schritt b „Tür und Zone 1“ (#255 X3b, Plan docs/games/eisgrotte.md): der Eisgang gebaut an der Stelle weit
// weg, mit der Iglu-Bettkammer drinnen, Tür, Raus- und Mond-Knopf, dem Aussehen und der Eiskrümel-Familie in der
// Krümel-Kammer. Nur mit `tryInside('eisgrotte')`; ohne Schalter prüft mitwachsen-eisgrotte-live.test.ts den Abdruck,
// den Spalt draußen ebenso. Die neutralen Bausteine (Treppen in Schritten, Felder und Räume vom Plan, Wesen vom Plan)
// teilt die Eisgrotte mit dem Garten oben (mitwachsen-inside-zonen.ts).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { insideGrid } from '../../mitwachsen-inside-look';
import { planArea, stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { EISGROTTE_PACK, EIS_PACK } from '../../test-worlds';
import { BED } from '../../mitwachsen-inside';
import type { Cell } from '../../mitwachsen-cell';
import {
  EISGANG,
  EISGROTTE_PLANS,
  EISGROTTE_STAIRS,
  EISSEE,
  FENSTER,
  KLANGHALLE,
  SPIEGEL,
  WALK,
} from './mitwachsen-eisgrotte';
import { EISGROTTE_BUILT, ICE, buildEisgrotte, cellOf } from './mitwachsen-eisgrotte-bau';
import {
  EISGROTTE_COLORS,
  EISGROTTE_LOOK,
  EISGROTTE_NOTES,
  eisgrotteCells,
  eisgrotteOrtAt,
  eisgrotteThings,
  iglubettParts,
  ortOf,
} from './mitwachsen-eisgrotte-look';
import {
  EISGROTTE_ALLE_WESEN,
  EISGROTTE_WESEN,
  EISGROTTE_WESEN_PLAN,
  eisgrotteWesenOf,
} from './mitwachsen-eisgrotte-wesen';
import {
  EISGROTTE_WESEN_TOENE,
  KRUEMEL_COLORS,
  KRUEMEL_CIRCLE,
  KRUEMEL_EYE,
  circleOf,
  eisgrotteWesenBodies,
  eisgrotteWesenScore,
  kruemelParts,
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

/** Wach an Feld `p`, Stufe 4, der Spalt wach; `late`: Abend nach der Medienzeit */
function at(
  w: World,
  p: readonly [number, number],
  late = false,
  wach = true,
  dir: State['player']['dir'] = 'n',
): State {
  const packs = wach ? { innen: { wach: ['eisgrotte'] } } : {};
  const s = initialState(w, { openGates: ['eis'], packs }, 1, 4);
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
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const isRed = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return r! - Math.max(g!, b!) >= 60;
};
/** Lila wie die Höhle: Rot und Blau beide deutlich über Grün (Hub-Seite: „nie die Lila- und Rosatöne der Höhle“) */
const isLilac = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return r! > g! + 25 && b! > g! + 25;
};

describe('Bau: der Eisgang an der Stelle weit weg (#255 X3b)', () => {
  it.each([1, 42, 96, 7])('Seed %i: nur Felder des Platzes, das Bett drinnen in der Iglu-Bettkammer', (seed) => {
    const w = world(seed);
    expect(w.worlds).toContain('eisgrotte');
    const area = FAR_SLOTS.eisgrotte.area;
    const way = w.insides!.get('eisgrotte')!;
    const inSlot = ([x, y]: readonly [number, number]) => x >= area.x0 && x <= area.x1 && y >= area.y0 && y <= area.y1;
    for (const p of [...way.inner, ...way.landing, w.homes.eisgrotte.bed]) {
      expect(inSlot(p), key(p)).toBe(true);
      expect(w.realm(...p)).toBe('eisgrotte');
    }
    expect(w.cell(...w.homes.eisgrotte.bed).deco).toBe('bed');
    expect(w.homes.eisgrotte.realm).toBe('eisgrotte');
    // der Weg durch die Tür: hinein nach Norden (im Plan nach oben, an der Stelle weit weg in jedem Seed gleich); seit
    // Schritt c sind die Eistreppen `U` und `V` offen (je 2 Felder in beiden Zonen)
    expect(way.inward).toBe('n');
    expect(way.stairs.size).toBe(8);
  });

  it('gebaut sind Eisgang, Klingende Halle und Eissee (seit Schritt c); die Eistreppe in den Flockensaal ist zu', () => {
    expect(EISGROTTE_BUILT.map((f) => f.id)).toEqual(['eisgang', 'klanghalle', 'eissee']);
    expect(stairsBuilt(EISGROTTE_STAIRS, EISGROTTE_BUILT).map((s) => s.ch)).toEqual(['U', 'V']);
    expect([...stairsClosed(EISGROTTE_STAIRS, EISGROTTE_BUILT)]).toEqual(['W']);
    expect(stairsBuilt(EISGROTTE_STAIRS, EISGROTTE_PLANS).map((s) => s.ch)).toEqual(['U', 'V', 'W']);
    const w = world();
    const grid = insideGrid(w, w.insides!.get('eisgrotte')!);
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid);
    // begehbar wie im Plan, ohne das Bett und ohne die zwei Felder der Eistreppe, die zu ist
    const walk = (ch: string) => WALK.has(ch) && ch !== BED && ch !== 'W';
    expect(open).toHaveLength(planArea(EISGANG, walk) + planArea(KLANGHALLE, walk) + planArea(EISSEE, walk));
    for (const p of eisgrotteCells(w, 'W')) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'eisgrotte' });
  });

  it('gebaut mit allen vier Zonen ginge es auch (für Schritt c bis e): ein Bett, alle Eistreppen offen', () => {
    const map = new Map<string, Cell>();
    const slot = {
      at: (u: number, v: number): [number, number] => [u, -v],
      area: { x0: 0, y0: 0, x1: 119, y1: 99 },
      door: [0, 0] as [number, number],
      gate: [
        [17, 1],
        [18, 1],
      ] as [number, number][],
      porch: [
        [17, 2],
        [18, 2],
      ] as [number, number][],
      open: () => true,
    };
    const built = buildEisgrotte(1, slot, map, EISGROTTE_PLANS);
    expect(built.bed).toBeDefined();
    expect(built.way?.stairs.size).toBe(12);
  });

  it('Felder: Boden aus Schnee mit den Höhen des Plans, Wände 2 darüber aus Eis, das Bett und eine geschlossene Treppe fest', () => {
    expect(cellOf('.', 0)).toMatchObject({ h: 1, solid: false, region: 'eisgrotte', ground: 'snow' });
    expect(cellOf('1', 1)).toMatchObject({ h: 2, solid: false });
    expect(cellOf('e', 1)).toMatchObject({ h: 2, solid: false, ground: 'ice' });
    expect(cellOf('#', 1)).toMatchObject({ h: 4, solid: true, region: 'border', ground: 'ice' });
    expect(cellOf(FENSTER, 0)).toMatchObject({ solid: true, region: 'border' }); // in der Wand
    expect(cellOf(SPIEGEL, 0)).toMatchObject({ solid: true, region: 'border' });
    expect(cellOf('B', 1)).toMatchObject({ h: 2, solid: true, deco: 'bed', region: 'eisgrotte' });
    expect(cellOf('U', 0, new Set(['U']))).toMatchObject({ h: 1, solid: true, region: 'eisgrotte' });
    expect(cellOf('X', 0)).toMatchObject({ h: 1, solid: true, region: 'eisgrotte' }); // die große Flocke
    expect(ICE.deco).toBeNull();
  });
});

describe('Regeln: Tür, Raus, Mond-Knopf (#255 X3b, alles neutral)', () => {
  it('wacher Spalt: vom Becken davor hinein, an der Ankunft hinter dem Spalt, Blick hinein; betreten', () => {
    const w = world();
    const way = w.insides!.get('eisgrotte')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, true, way.outward), {
      type: 'move',
      dir: { n: 's', s: 'n', e: 'w', w: 'e' }[way.outward] as State['player']['dir'],
    });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'in', region: 'eisgrotte' });
    expect(w.realm(s.player.x, s.player.y)).toBe('eisgrotte');
    expect([s.player.x, s.player.y]).toEqual([...way.landing[0]!]);
    expect(s.player.dir).toBe('n');
    expect((s.packs.innen as { betreten?: string[] }).betreten).toContain('eisgrotte');
  });

  it('schlafender Spalt: sanft anstoßen, draußen bleiben', () => {
    const w = world();
    const way = w.insides!.get('eisgrotte')!;
    const into = { n: 's', s: 'n', e: 'w', w: 'e' }[way.outward] as State['player']['dir'];
    const { s, events } = go(w, at(w, way.porch[0]!, false, false), { type: 'move', dir: into });
    expect(events.some((e) => e.type === 'inside')).toBe(false);
    expect(events.some((e) => e.type === 'bump')).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...way.porch[0]!]);
  });

  it('Raus aus jedem Feld der Zone: sofort draußen vor dem Spalt, im Tal der Eis-Welt', () => {
    const w = world();
    const way = w.insides!.get('eisgrotte')!;
    const grid = insideGrid(w, way);
    for (const p of grid.floors.filter(([x, y]) => !w.cell(x, y).solid).filter((_, i) => i % 29 === 0)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('eis');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });

  it('zu Fuß hinaus: in den Spalt zurück treten', () => {
    const w = world();
    const way = w.insides!.get('eisgrotte')!;
    const { s, events } = go(w, at(w, way.landing[0]!, false, true, 's'), { type: 'move', dir: 's' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'out' });
    expect(w.realm(s.player.x, s.player.y)).toBe('eis');
  });

  it('Mond-Knopf am Abend: ins Schneebett der Iglu-Bettkammer, dort schlafen und aufwachen; nicht tagsüber', () => {
    const w = world();
    const deep = eisgrotteCells(w, '3')[0]!; // die Krümel-Kammer, tief drinnen
    expect(go(w, at(w, deep), { type: 'mond' }).s.sleeping).toBe(false);
    const { s, events } = go(w, at(w, deep, true), { type: 'mond' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'mond', region: 'eisgrotte' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.eisgrotte.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('eisgrotte');
  });
});

describe('Wesen: die Eiskrümel-Familie in der Krümel-Kammer (#255 X3b)', () => {
  it('vier Krümel in der Kammer, auf Boden, nie im Weg zur Treppe, vor Spiegelwand oder Fenster; die Bahn ist begehbar', () => {
    const w = world();
    expect(eisgrotteWesenOf(w).map((b) => b.id)).toEqual(EISGROTTE_ALLE_WESEN.map((p) => p.id));
    const all = eisgrotteWesenOf(w).filter((b) => EISGROTTE_WESEN_PLAN.some((p) => p.id === b.id));
    expect(all).toHaveLength(4);
    const way = w.insides!.get('eisgrotte')!;
    const grid = insideGrid(w, way);
    // vor Spiegelwand und Fenster, am Absatz der Treppe und die Mitte der Kammer (der Weg von unten zur Treppe)
    const keep = new Set(
      [...way.inner, ...way.landing, ...[SPIEGEL, FENSTER].flatMap((ch) => eisgrotteCells(w, ch))]
        .flatMap(([x, y]) => [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
          [x, y],
        ])
        .map((p) => key(p as [number, number])),
    );
    const [u0] = eisgrotteCells(w, 'U');
    for (let dy = 0; dy <= 10; dy++) for (let dx = -1; dx <= 2; dx++) keep.add(key([u0![0] + dx, u0![1] + 1 + dy]));
    for (const b of all)
      for (const p of [...b.cells, ...(b.lane ?? [])]) {
        expect(w.cell(...p).solid, `${b.id} ${key(p)}`).toBe(false);
        expect(eisgrotteOrtAt(w, grid, p), `${b.id} ${key(p)}`).toBe('kammer');
        expect(keep.has(key(p)), `${b.id} ${key(p)}`).toBe(false);
      }
  });

  it('Hineinlaufen: Der Krümel antwortet einmal mit „flöck“, gehaltener Pfeil bleibt still', () => {
    const w = world();
    const k = eisgrotteWesenOf(w).find((b) => b.id === 'kruemel-gross')!;
    const [x, y] = k.cells[0]!;
    const s0 = at(w, [x, y + 1]);
    const first = go(w, s0, { type: 'move', dir: 'n' });
    const said = first.events.filter((e) => e.type === 'innenwesen');
    expect(said).toEqual([{ type: 'innenwesen', x, y, who: 'kruemel', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual([x, y + 1]);
    expect(go(w, first.s, { type: 'move', dir: 'n' }).events.some((e) => e.type === 'innenwesen')).toBe(false);
    const score = eisgrotteWesenScore(said[0] as never);
    expect(score).toEqual([...EISGROTTE_WESEN_TOENE.kruemel]);
    expect(score!.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.03)).toBe(true);
  });

  it('das Krümelkind rollt auf seiner Bahn weiter, wenn Jonas weit weg ist (die neutralen Regeln)', () => {
    const w = world();
    const kind = eisgrotteWesenOf(w).find((b) => b.id === 'kruemel-kind')!;
    expect(kind.lane).toHaveLength(4);
    let s = at(w, w.insides!.get('eisgrotte')!.landing[0]!);
    for (let i = 0; i < 90; i++) s = go(w, s, { type: 'tick' }).s;
    const roll = (s.packs.eisgrotte as { wesen: { roll: Record<string, { i: number }> } }).wesen.roll['kruemel-kind'];
    expect(roll?.i).toBeGreaterThan(0);
    expect(EISGROTTE_WESEN.kinds.kruemel?.roll).toBeDefined();
  });

  it('Bild: ein Schneeball mit Augen, kein Gold; die Antwort ein kleiner Kreis um sein Feld, bei stillem Bild am Platz', () => {
    const parts = kruemelParts(1, 'zu');
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    expect(colors.has(KRUEMEL_COLORS.snow)).toBe(true);
    expect(colors.has(KRUEMEL_COLORS.eye)).toBe(true);
    expect(colors.has(ACTION_GOLD)).toBe(false);
    // die Antwort: offene Augen als große Punkte (in 2D von oben zu sehen), geschlossen schmale Striche
    const eyeOf = (e: 'zu' | 'auf') => kruemelParts(1, e).find((p) => p[6] === KRUEMEL_COLORS.eye)!;
    expect([eyeOf('auf')[4], eyeOf('auf')[5]]).toEqual([KRUEMEL_EYE, KRUEMEL_EYE]);
    expect(eyeOf('zu')[5]).toBeLessThan(KRUEMEL_EYE / 2);
    expect(circleOf(undefined, false, 's')).toEqual({ dx: 0, dy: 0, dir: 's' });
    const mid = circleOf(0.35, false, 's');
    expect(Math.hypot(mid.dx, mid.dy)).toBeGreaterThan(0.05);
    expect(Math.hypot(mid.dx, mid.dy)).toBeLessThanOrEqual(KRUEMEL_CIRCLE + 1e-9);
    expect(circleOf(0.35, true, 's')).toEqual({ dx: 0, dy: 0, dir: 's' });
    expect(circleOf(0.9, false, 's')).toEqual({ dx: 0, dy: 0, dir: 's' });
    // im Bild nur in der Eisgrotte
    const w = world();
    const AT = { now: 0, frac: 0, reduced: false, lit: true };
    expect(eisgrotteWesenBodies(at(w, w.homes.eis.bed), w, AT)).toEqual([]);
    // seit Schritt c alle Wesen der gebauten Zonen: vier Krümel, drei winzige, der Silberfisch, drei Fische (die
    // Eiszapfen zeigen sich nur, wenn sie klingen)
    expect(eisgrotteWesenBodies(at(w, eisgrotteCells(w, '3')[0]!), w, AT)).toHaveLength(11);
  });
});

describe('Aussehen: Zone 1 (#255 X3b)', () => {
  it('Eis an den Wänden, Schnee am Boden, kein Dunkel von oben; kein Gold, kein Rot, kein Lila der Höhle', () => {
    expect(EISGROTTE_LOOK.realm).toBe('eisgrotte');
    expect(EISGROTTE_LOOK.skins).toMatchObject({ wall: 'eisblock', floor: 'schnee' });
    expect(EISGROTTE_LOOK.top).toBeUndefined(); // „Keine Dunkelheit“
    const all = [
      ...Object.values(EISGROTTE_COLORS),
      ...Object.values(EISGROTTE_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(KRUEMEL_COLORS),
    ];
    expect(all).not.toContain(ACTION_GOLD);
    for (const c of all) {
      expect(isRed(c), c).toBe(false);
      expect(isLilac(c), c).toBe(false);
    }
  });

  it('Räume: oben die Krümel-Kammer, der Eisgang, unten Raum am Spalt, Bettkammer und Nische; je Feld der Zone', () => {
    expect(ortOf(15, 6)).toBe('kammer');
    expect(ortOf(16, 14)).toBe('gang');
    expect(ortOf(15, 23)).toBe('spalt');
    expect(ortOf(20, 24)).toBe('iglu');
    expect(ortOf(2, 20)).toBe('nische');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('eisgrotte')!);
    expect(eisgrotteOrtAt(w, grid, eisgrotteCells(w, '3')[0]!)).toBe('kammer');
    expect(eisgrotteOrtAt(w, grid, eisgrotteCells(w, '2')[0]!)).toBe('gang');
    expect(eisgrotteOrtAt(w, grid, eisgrotteCells(w, '1')[0]!)).toBe('spalt');
    expect(eisgrotteOrtAt(w, grid, eisgrotteCells(w, 'S')[0]!)).toBe('nische');
    expect(eisgrotteOrtAt(w, grid, w.homes.eisgrotte.bed)).toBe('iglu');
  });

  it('Dinge: der Spalt von innen, die Treppe hinab zu, das Iglubett, Fenster, Spiegelwand, das Bild der Schmelzwand', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('eisgrotte')!);
    const parts = eisgrotteThings(w, grid);
    expect(parts.length).toBeGreaterThan(40);
    const area = FAR_SLOTS.eisgrotte.area;
    for (const [x, y] of parts) {
      expect(x).toBeGreaterThanOrEqual(area.x0);
      expect(x).toBeLessThanOrEqual(area.x1 + 1);
      expect(y).toBeGreaterThanOrEqual(area.y0);
      expect(y).toBeLessThanOrEqual(area.y1 + 1);
    }
    const near = (cx: number, cy: number, r: number) =>
      parts.some(([x, y]) => Math.abs(x - cx) <= r && Math.abs(y - cy) <= r);
    for (const ch of ['T', 'U', 'B'])
      for (const [cx, cy] of eisgrotteCells(w, ch)) expect(near(cx, cy, 1), ch).toBe(true);
    // was in der Wand steckt, liegt auf der Seite zum Gang (ein Feld daneben)
    for (const ch of [FENSTER, SPIEGEL, 'g'])
      for (const [cx, cy] of eisgrotteCells(w, ch)) expect(near(cx, cy, 1.1), ch).toBe(true);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    for (const c of [EISGROTTE_COLORS.pane, EISGROTTE_COLORS.mirror, EISGROTTE_COLORS.day, EISGROTTE_COLORS.blanket])
      expect(colors.has(c), c).toBe(true);
  });

  it('das Iglubett: oben offen (über dem Bett nichts über der halben Kuppel hinter dem Kopfende), nicht höher als die Wand', () => {
    const parts = iglubettParts(0, 0, 1);
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(1 + 2);
    // über der Liegefläche (vorn ab 0,3) liegt nichts höher als die Decke
    const over = parts.filter((p) => p[1] >= 0.3);
    expect(Math.max(...over.map((p) => p[2] + p[5]))).toBeLessThan(1.5);
  });
});
