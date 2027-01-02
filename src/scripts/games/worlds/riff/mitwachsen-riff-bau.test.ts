// Riff, Schritt b „Tür und Zone 1“ (#255 X2b, Plan docs/games/riff.md): das Flachriff gebaut an der Stelle weit weg,
// ohne Bett drinnen, mit Tür (dem Tauchsteg), Raus- und Mond-Knopf ins Pfahlhaus, dem Aussehen und den Lichterfischen.
// Nur mit `tryInside('riff')`; ohne Schalter prüft mitwachsen-riff-live.test.ts den Abdruck und den Tauchsteg draußen.
// Die neutralen Bausteine (Felder und Räume vom Plan, Wesen vom Plan, `BeingKind.still`) teilt das Riff mit den anderen
// Geheimorten (mitwachsen-inside-zonen.ts, mitwachsen-inside-wesen.ts).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { insideGrid } from '../../mitwachsen-inside-look';
import { planArea, stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { RIFF_PACK, WASSER_PACK } from '../../test-worlds';
import { BOGEN, LIFT, PERLE, RIFF_STAIRS, WALK } from './mitwachsen-riff';
import { FLACHRIFF } from './mitwachsen-riff-zonen';
import { FELS, RIFF_BUILT, cellOf } from './mitwachsen-riff-bau';
import {
  BOGEN_Z,
  RIFF_COLORS,
  RIFF_LOOK,
  RIFF_NOTES,
  ortOf,
  riffCells,
  riffOrtAt,
  riffThings,
} from './mitwachsen-riff-look';
import { LICHTER_NAH, LICHTER_STEH, RIFF_ARTEN, RIFF_WESEN_PLAN, riffWesenOf } from './mitwachsen-riff-wesen';
import {
  LICHTER,
  RIFF_WESEN_COLORS,
  RIFF_WESEN_TOENE,
  riffWesenBodies,
  riffWesenScore,
  schwarmParts,
} from './mitwachsen-riff-wesen-look';

beforeEach(() => tryInside('riff'));
afterEach(() => tryInside('riff', false));

const PACKS = [WASSER_PACK, RIFF_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};

/** Wach an Feld `p`, Stufe 4, der Tauchsteg wach; `late`: Abend nach der Medienzeit */
function at(
  w: World,
  p: readonly [number, number],
  late = false,
  wach = true,
  dir: State['player']['dir'] = 'n',
): State {
  const packs = wach ? { innen: { wach: ['riff'] } } : {};
  const s = initialState(w, { openGates: ['wasser'], packs }, 1, 4);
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
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const INTO = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
const AT = { now: 0, frac: 0, reduced: false, lit: true };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => ({ type: 'tick' }) as const);
const answers = (events: readonly GameEvent[]) =>
  events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort' && e.who === 'lichterfische');

describe('Bau: das Flachriff an der Stelle weit weg (#255 X2b)', () => {
  it.each([1, 42, 7])('Seed %i: nur Felder des Platzes, kein Bett drinnen, Zuhause im Pfahlhaus', (seed) => {
    const w = world(seed);
    expect(w.worlds).toContain('riff');
    const area = FAR_SLOTS.riff.area;
    const way = w.insides!.get('riff')!;
    const inSlot = ([x, y]: readonly [number, number]) => x >= area.x0 && x <= area.x1 && y >= area.y0 && y <= area.y1;
    for (const p of [...way.inner, ...way.landing]) {
      expect(inSlot(p), key(p)).toBe(true);
      expect(w.realm(...p)).toBe('riff');
    }
    // kein Bett drinnen: Zuhause des Riffs ist das Pfahlhaus der Wasserwelt (wie der Garten oben mit dem Höhlenbett)
    expect(w.homes.riff.bed).toEqual(w.homes.wasser.bed);
    expect(w.realm(...w.homes.riff.bed)).toBe('wasser');
    // der Weg durch die Tür: hinein nach Norden (im Plan nach oben); die Rampe U ist noch zu (keine Treppe)
    expect(way.inward).toBe('n');
    expect(way.stairs.size).toBe(0);
  });

  it('gebaut ist seit Schritt b nur das Flachriff; die Korallenrampe U hinab ist zu und fest', () => {
    expect(RIFF_BUILT.map((f) => f.id)).toEqual(['flachriff']);
    expect(stairsBuilt(RIFF_STAIRS, RIFF_BUILT)).toEqual([]);
    expect([...stairsClosed(RIFF_STAIRS, RIFF_BUILT)]).toContain('U');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('riff')!);
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid);
    expect(open).toHaveLength(planArea(FLACHRIFF, (ch) => WALK.has(ch) && ch !== 'U'));
    const ramp = riffCells(w, 'U');
    expect(ramp).toHaveLength(2);
    for (const p of ramp) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'riff' });
  });

  it('Felder: Boden aus Sand, Wände 2 darüber, das Ende des Lifts Wand, die Rampe zu fest', () => {
    expect(cellOf('.', 0)).toMatchObject({ h: 1, solid: false, region: 'riff', ground: 'sand', biome: 'wasser' });
    expect(cellOf('3', 1)).toMatchObject({ h: 2, solid: false });
    expect(cellOf('#', 1)).toMatchObject({ h: 4, solid: true, region: 'border' });
    expect(cellOf(LIFT.back, 0)).toMatchObject({ solid: true, region: 'border' });
    for (const ch of [BOGEN, PERLE, 'A', 'S', 'T']) expect(cellOf(ch, 0), ch).toMatchObject({ solid: false });
    expect(cellOf('U', 0, new Set(['U']))).toMatchObject({ h: 1, solid: true, region: 'riff' });
    expect(FELS.deco).toBeNull();
  });
});

describe('Regeln: Tür, Raus, Mond-Knopf (#255 X2b, alles neutral)', () => {
  it('wacher Tauchsteg: vom Sand davor hinein, an der Ankunft hinter dem Steg, Blick hinein; betreten', () => {
    const w = world();
    const way = w.insides!.get('riff')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, true, way.outward), {
      type: 'move',
      dir: INTO[way.outward],
    });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'in', region: 'riff' });
    expect(w.realm(s.player.x, s.player.y)).toBe('riff');
    expect([s.player.x, s.player.y]).toEqual([...way.landing[0]!]);
    expect(s.player.dir).toBe('n');
    expect((s.packs.innen as { betreten?: string[] }).betreten).toContain('riff');
  });

  it('schlafender Tauchsteg: sanft anstoßen, draußen am Ufer bleiben', () => {
    const w = world();
    const way = w.insides!.get('riff')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, false), { type: 'move', dir: INTO[way.outward] });
    expect(events.some((e) => e.type === 'inside')).toBe(false);
    expect(events.some((e) => e.type === 'bump')).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...way.porch[0]!]);
  });

  it('Raus aus jedem Feld der Zone: sofort draußen vor dem Tauchsteg, in der Wasserwelt', () => {
    const w = world();
    const way = w.insides!.get('riff')!;
    const grid = insideGrid(w, way);
    for (const p of grid.floors.filter(([x, y]) => !w.cell(x, y).solid).filter((_, i) => i % 23 === 0)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('wasser');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });

  it('zu Fuß hinaus: in den Tauchsteg zurück treten', () => {
    const w = world();
    const way = w.insides!.get('riff')!;
    const { s, events } = go(w, at(w, way.landing[0]!, false, true, 's'), { type: 'move', dir: 's' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'out' });
    expect(w.realm(s.player.x, s.player.y)).toBe('wasser');
  });

  it('Mond-Knopf am Abend: Glitzi fliegt Jonas ins Pfahlhaus, dort schlafen und aufwachen; nicht tagsüber', () => {
    const w = world();
    const deep = riffCells(w, '3')[0]!; // der Lichterfisch-Platz, tief drinnen
    expect(go(w, at(w, deep), { type: 'mond' }).s.sleeping).toBe(false);
    const { s, events } = go(w, at(w, deep, true), { type: 'mond' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'mond', region: 'riff' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.wasser.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('wasser');
  });
});

describe('Wesen: die Lichterfische (#255 X2b)', () => {
  it('ein Schwarm über dem Lichterfisch-Platz; Jonas schwebt unter ihm durch, er kommt nie zu ihm', () => {
    const w = world();
    expect(RIFF_WESEN_PLAN.map((p) => p.id)).toEqual(['lichterfische']);
    const [f] = riffWesenOf(w);
    expect(f!.cells).toEqual([riffCells(w, '3')[0]]);
    expect(f!.lane).toBeUndefined(); // keine Bahn: er bleibt über dem Platz
    expect(RIFF_ARTEN.lichterfische).toMatchObject({
      steppedOn: true,
      still: { near: LICHTER_NAH, ticks: LICHTER_STEH },
    });
    expect(RIFF_ARTEN.lichterfische.lead).toBeUndefined();
  });

  it('Jonas steht nah still: nach 1 s leuchten sie heller (einmal); erst nach einem Schritt und neuem Stehen wieder', () => {
    const w = world();
    const [x, y] = riffWesenOf(w)[0]!.cells[0]!;
    const near: [number, number] = [x, y + 3]; // drei Felder südlich, Sand
    expect(w.cell(...near).solid).toBe(false);
    let r = go(w, at(w, near), ...ticks(LICHTER_STEH - 1));
    expect(answers(r.events)).toEqual([]);
    r = go(w, r.s, ...ticks(1));
    expect(answers(r.events)).toHaveLength(1);
    r = go(w, r.s, ...ticks(60)); // weiter stehen: nicht noch einmal
    expect(answers(r.events)).toEqual([]);
    r = go(w, r.s, { type: 'move', dir: 'e' }, ...ticks(LICHTER_STEH + 1));
    expect(answers(r.events)).toHaveLength(1);
    // die Fische bleiben, wo sie sind
    expect(riffWesenOf(w)[0]!.cells[0]).toEqual([x, y]);
  });

  it('weit weg still stehen: nichts', () => {
    const w = world();
    const way = w.insides!.get('riff')!;
    const r = go(w, at(w, way.landing[0]!), ...ticks(40));
    expect(answers(r.events)).toEqual([]);
  });

  it('unter dem Schwarm durch: sie antworten mit einem leisen, hellen Ton', () => {
    const w = world();
    const [x, y] = riffWesenOf(w)[0]!.cells[0]!;
    expect(w.cell(x - 1, y).solid).toBe(false);
    const r = go(w, at(w, [x - 1, y], false, true, 'e'), { type: 'move', dir: 'e' }, { type: 'tick' });
    expect([r.s.player.x, r.s.player.y]).toEqual([x, y]);
    const said = answers(r.events);
    expect(said).toHaveLength(1);
    const score = riffWesenScore(said[0] as never);
    expect(score).toEqual([...RIFF_WESEN_TOENE.lichterfische]);
    expect(score!.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.01)).toBe(true);
    expect(riffWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'lichterfische', act: 'nah' })).toEqual([]);
  });

  it('Bild: kleine türkise Fische mit Schein hoch über dem Boden, heller beim Antworten; kein Gold; still bei reduzierter Bewegung', () => {
    const parts = schwarmParts(0, 0);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    expect(colors.has(RIFF_WESEN_COLORS.fisch)).toBe(true);
    for (const g of GOLDS) expect(colors.has(g)).toBe(false);
    expect(Math.min(...parts.map((p) => p[2]))).toBeGreaterThan(1.2); // über Jonas' Kopf
    expect(new Set(schwarmParts(0, 1).map((p) => p[6])).has(RIFF_WESEN_COLORS.hell)).toBe(true);
    expect(LICHTER.runde).toBeGreaterThanOrEqual(20000); // langsam
    const w = world();
    expect(riffWesenBodies(at(w, w.homes.wasser.bed), w, AT)).toEqual([]);
    const inside = at(w, riffCells(w, '1')[0]!);
    const bodies = riffWesenBodies(inside, w, AT);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ landmark: true, beacon: true });
    const a = riffWesenBodies(inside, w, { ...AT, reduced: true, now: 0 })[0]!;
    const b = riffWesenBodies(inside, w, { ...AT, reduced: true, now: 9000 })[0]!;
    expect(a.key).toBe(b.key);
    expect(riffWesenBodies(inside, w, { ...AT, now: 9000 })[0]!.key).not.toBe(a.key);
  });
});

describe('Aussehen: Zone 1 (#255 X2b)', () => {
  it('hell und kühl, das Dunkel nur schwach und blau; keine Laternen; kein Gold drinnen', () => {
    expect(RIFF_LOOK.realm).toBe('riff');
    expect(RIFF_LOOK.top!.mask).toBeLessThan(0.3);
    expect(RIFF_LOOK.top!.hole).toBeGreaterThanOrEqual(3);
    expect(RIFF_LOOK.lanternGap).toBe(0);
    const all = [
      ...Object.values(RIFF_COLORS),
      ...Object.values(RIFF_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(RIFF_WESEN_COLORS),
    ];
    for (const g of GOLDS) expect(all).not.toContain(g);
  });

  it('Räume: der Steg, die Korallen-Allee mit der Nische, der Lichterfisch-Platz mit dem Schneckengarten', () => {
    expect(ortOf(20, 29)).toBe('steg');
    expect(ortOf(19, 22)).toBe('allee');
    expect(ortOf(14, 22)).toBe('nische');
    expect(ortOf(19, 12)).toBe('platz');
    expect(ortOf(33, 16)).toBe('garten');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('riff')!);
    expect(riffOrtAt(w, grid, riffCells(w, '1')[0]!)).toBe('steg');
    expect(riffOrtAt(w, grid, riffCells(w, '2')[0]!)).toBe('allee');
    expect(riffOrtAt(w, grid, riffCells(w, '3')[0]!)).toBe('platz');
    expect(riffOrtAt(w, grid, riffCells(w, 'A')[0]!)).toBe('nische');
    expect(riffOrtAt(w, grid, riffCells(w, 'S')[0]!)).toBe('garten');
  });

  it('Dinge: der Steg von innen, die Rampe zu, die Bögen, die Perle, Glockenblüte, Schnecken, das Ende des Lifts', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('riff')!);
    const parts = riffThings(w, grid);
    expect(parts.length).toBeGreaterThan(40);
    const area = FAR_SLOTS.riff.area;
    for (const [x, y] of parts) {
      expect(x).toBeGreaterThanOrEqual(area.x0 - 1);
      expect(x).toBeLessThanOrEqual(area.x1 + 1);
      expect(y).toBeGreaterThanOrEqual(area.y0 - 1);
      expect(y).toBeLessThanOrEqual(area.y1 + 1);
    }
    const near = (cx: number, cy: number, r: number) =>
      parts.some(([x, y, , pw, pd]) => x - r <= cx + 1 && x + pw + r >= cx && y - r <= cy + 1 && y + pd + r >= cy);
    for (const ch of ['T', 'U', BOGEN, PERLE, 'A', 'S', LIFT.back])
      for (const [cx, cy] of riffCells(w, ch)) expect(near(cx, cy, 1), ch).toBe(true);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    for (const c of [RIFF_COLORS.licht, RIFF_COLORS.tang, RIFF_COLORS.perle, RIFF_COLORS.bluete, RIFF_COLORS.loch])
      expect(colors.has(c), c).toBe(true);
    // die Bögen hoch genug, dass Jonas darunter durchschwebt
    const bogen = parts.filter((p) => p[6] === RIFF_COLORS.rosa || p[6] === RIFF_COLORS.mint);
    expect(bogen.some((p) => p[2] >= grid.cell(...riffCells(w, BOGEN)[0]!).h + BOGEN_Z)).toBe(true);
  });
});
