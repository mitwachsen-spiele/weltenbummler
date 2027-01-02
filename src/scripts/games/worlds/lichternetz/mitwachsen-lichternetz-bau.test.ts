// Lichternetz, Schritt b „Tür und Zone 1“ (#255 X7b, Plan docs/games/lichternetz.md): die Fadengänge gebaut an der
// Stelle weit weg, mit dem Moosnest drinnen, Tür, Raus- und Mond-Knopf, dem Aussehen und Glimmer, der vorausgeht.
// Nur mit `tryInside('lichternetz')`; ohne Schalter prüft mitwachsen-lichternetz-live.test.ts den Abdruck und die
// Hutklappe draußen. Die neutralen Bausteine (Felder und Räume vom Plan, Wesen vom Plan, `BeingKind.lead`) teilt das
// Lichternetz mit den anderen Geheimorten (mitwachsen-inside-zonen.ts, mitwachsen-inside-wesen.ts).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { insideGrid } from '../../mitwachsen-inside-look';
import { planArea, stairsBuilt, stairsClosed, zoneOf } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { LICHTERNETZ_PACK, PILZE_PACK } from '../../test-worlds';
import { BED } from '../../mitwachsen-inside';
import { LICHTERNETZ_PLACE, LICHTERNETZ_STAIRS, VORHANG, WALK } from './mitwachsen-lichternetz';
import { FADENGAENGE } from './mitwachsen-lichternetz-zonen';
import { ERDE, LICHTERNETZ_BUILT, cellOf } from './mitwachsen-lichternetz-bau';
import {
  LICHTERNETZ_COLORS,
  LICHTERNETZ_LOOK,
  LICHTERNETZ_NOTES,
  MOOSNEST,
  lichternetzCells,
  lichternetzOrtAt,
  lichternetzThings,
  moosnestParts,
  ortOf,
} from './mitwachsen-lichternetz-look';
import {
  GLIMMER_NAH,
  LICHTERNETZ_ARTEN,
  LICHTERNETZ_WESEN_PLAN,
  glimmerHalte,
  lichternetzWesenOf,
} from './mitwachsen-lichternetz-wesen';
import {
  GLIMMER_EYE,
  GLIMMER_HUEPFEN,
  LICHTERNETZ_WESEN_TOENE,
  WESEN_COLORS,
  glimmerParts,
  hopAt,
  lichternetzWesenBodies,
  lichternetzWesenScore,
} from './mitwachsen-lichternetz-wesen-look';

beforeEach(() => tryInside('lichternetz'));
afterEach(() => tryInside('lichternetz', false));

const PACKS = [PILZE_PACK, LICHTERNETZ_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};

/** Wach an Feld `p`, Stufe 4, die Klappe wach; `late`: Abend nach der Medienzeit */
function at(
  w: World,
  p: readonly [number, number],
  late = false,
  wach = true,
  dir: State['player']['dir'] = 'n',
): State {
  const packs = wach ? { innen: { wach: ['lichternetz'] } } : {};
  const s = initialState(w, { openGates: ['pilze'], packs }, 1, 4);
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
/** Schritt für Schritt von `s` zu Fuß nach Norden (im Plan nach oben), bis `stop` gilt oder `n` Schritte */
function walkNorth(w: World, s: State, n: number): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (let i = 0; i < n; i++) {
    const r = go(w, s, { type: 'move', dir: 'n' }, { type: 'tick' }, { type: 'tick' }, { type: 'tick' });
    s = r.s;
    events.push(...r.events);
  }
  return { s, events };
}
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const INTO = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
const AT = { now: 0, frac: 0, reduced: false, lit: true };

describe('Bau: die Fadengänge an der Stelle weit weg (#255 X7b)', () => {
  it.each([1, 42, 7])('Seed %i: nur Felder des Platzes, das Moosnest drinnen in der Nische', (seed) => {
    const w = world(seed);
    expect(w.worlds).toContain('lichternetz');
    const area = FAR_SLOTS.lichternetz.area;
    const way = w.insides!.get('lichternetz')!;
    const inSlot = ([x, y]: readonly [number, number]) => x >= area.x0 && x <= area.x1 && y >= area.y0 && y <= area.y1;
    for (const p of [...way.inner, ...way.landing, w.homes.lichternetz.bed]) {
      expect(inSlot(p), key(p)).toBe(true);
      expect(w.realm(...p)).toBe('lichternetz');
    }
    expect(w.cell(...w.homes.lichternetz.bed).deco).toBe('bed');
    expect(w.homes.lichternetz.realm).toBe('lichternetz');
    // der Weg durch die Tür: hinein nach Norden (im Plan nach oben); seit Schritt c (#255 X7c) die Löcher U und V offen
    // (je 2 Felder in beiden Zonen), seit Schritt d auch W (mitwachsen-lichternetz-zonen-c.test.ts)
    expect(way.inward).toBe('n');
    expect(way.stairs.size).toBe(12); // #255 X7d: U, V und W (vorher 8, W zu)
  });

  it('die Fadengänge sind gebaut, seit Schritt c mit Knollenkeller und Lamellensaal, seit Schritt d mit dem Herz', () => {
    // #255 X7d: vier Zonen, alle Löcher offen (vorher drei Zonen, W zu; bis Schritt c nur die Fadengänge, U zu)
    expect(LICHTERNETZ_BUILT.map((f) => f.id)).toEqual(['fadengaenge', 'knollenkeller', 'lamellensaal', 'herz']);
    expect(stairsBuilt(LICHTERNETZ_STAIRS, LICHTERNETZ_BUILT).map((st) => st.ch)).toEqual(['U', 'V', 'W']);
    expect([...stairsClosed(LICHTERNETZ_STAIRS, LICHTERNETZ_BUILT)]).toEqual([]); // #255 X7d (vorher ['W'])
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const inZone1 = ([x, y]: readonly [number, number]) =>
      zoneOf(w, 'lichternetz', LICHTERNETZ_PLACE, [x, y]) === 'fadengaenge';
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid && inZone1([x, y]));
    // begehbar wie im Plan, ohne das Moosnest: die Fadengänge (das Loch U ist jetzt eine Treppe, also begehbar)
    const walk = (ch: string) => WALK.has(ch) && ch !== BED;
    expect(open).toHaveLength(planArea(FADENGAENGE, walk));
    // #255 X7d: das Loch W ins Herz ist offen, in beiden Zonen (vorher 2 Felder, fest)
    const holes = lichternetzCells(w, 'W');
    expect(holes).toHaveLength(4);
    for (const p of holes) expect(w.cell(...p)).toMatchObject({ solid: false, region: 'lichternetz' });
    // ein Loch zu einer Zone, die nicht gebaut ist, wäre zu und fest (wie W bis Schritt d)
    const drei = LICHTERNETZ_BUILT.slice(0, 3);
    expect([...stairsClosed(LICHTERNETZ_STAIRS, drei)]).toEqual(['W']);
  });

  it('Felder: Boden aus Erde, Wände 2 darüber, das Moosnest und ein geschlossenes Loch fest', () => {
    expect(cellOf('.', 0)).toMatchObject({
      h: 1,
      solid: false,
      region: 'lichternetz',
      ground: 'ochre',
      biome: 'pilze',
    });
    expect(cellOf('1', 1)).toMatchObject({ h: 2, solid: false });
    expect(cellOf('#', 1)).toMatchObject({ h: 4, solid: true, region: 'border' });
    expect(cellOf(VORHANG.back, 0)).toMatchObject({ solid: true, region: 'border' }); // das Ende der Fadenröhre: Wand
    expect(cellOf('k', 0)).toMatchObject({ solid: false, region: 'lichternetz' }); // der schlafende Knoten: hinein
    expect(cellOf('B', 0)).toMatchObject({ h: 1, solid: true, deco: 'bed', region: 'lichternetz' });
    expect(cellOf('U', 0, new Set(['U']))).toMatchObject({ h: 1, solid: true, region: 'lichternetz' });
    expect(ERDE.deco).toBeNull();
  });
});

describe('Regeln: Tür, Raus, Mond-Knopf (#255 X7b, alles neutral)', () => {
  it('wache Klappe: von davor hinein, an der Ankunft hinter der Klappe, Blick hinein; betreten', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, true, way.outward), {
      type: 'move',
      dir: INTO[way.outward],
    });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'in', region: 'lichternetz' });
    expect(w.realm(s.player.x, s.player.y)).toBe('lichternetz');
    expect([s.player.x, s.player.y]).toEqual([...way.landing[0]!]);
    expect(s.player.dir).toBe('n');
    expect((s.packs.innen as { betreten?: string[] }).betreten).toContain('lichternetz');
  });

  it('schlafende Klappe: sanft anstoßen, draußen auf dem Hauptweg bleiben', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, false), { type: 'move', dir: INTO[way.outward] });
    expect(events.some((e) => e.type === 'inside')).toBe(false);
    expect(events.some((e) => e.type === 'bump')).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...way.porch[0]!]);
  });

  it('Raus aus jedem Feld der Zone: sofort draußen vor der Klappe, im Pilzwald', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const grid = insideGrid(w, way);
    for (const p of grid.floors.filter(([x, y]) => !w.cell(x, y).solid).filter((_, i) => i % 23 === 0)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('pilze');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });

  it('zu Fuß hinaus: in die Klappe zurück treten', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const { s, events } = go(w, at(w, way.landing[0]!, false, true, 's'), { type: 'move', dir: 's' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'out' });
    expect(w.realm(s.player.x, s.player.y)).toBe('pilze');
  });

  it('Mond-Knopf am Abend: ins Moosnest der Nische, dort schlafen und aufwachen; nicht tagsüber', () => {
    const w = world();
    const deep = lichternetzCells(w, '3')[0]!; // der Raum mit dem ersten Knoten, tief drinnen
    expect(go(w, at(w, deep), { type: 'mond' }).s.sleeping).toBe(false);
    const { s, events } = go(w, at(w, deep, true), { type: 'mond' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'mond', region: 'lichternetz' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.lichternetz.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('lichternetz');
  });
});

describe('Wesen: Glimmer geht voraus (#255 X7b)', () => {
  it('ein Glimmer in den Fadengängen; seine Bahn sind die drei Halte am Hauptweg, auf Boden, gerade hintereinander', () => {
    const w = world();
    // seit Schritt c (#255 X7c) dazu je ein Glimmer in Knollenkeller und Lamellensaal und die Knollos (vorher nur dieser)
    expect(LICHTERNETZ_WESEN_PLAN[0]!.id).toBe('glimmer-fadengaenge');
    expect(glimmerHalte('fadengaenge')).toEqual([
      [11, 25],
      [11, 16],
      [11, 6],
    ]);
    const [g] = lichternetzWesenOf(w);
    expect(g!.lane).toHaveLength(3);
    expect(g!.cells).toEqual([g!.lane![0]]);
    for (const p of g!.lane!) expect(w.cell(...p)).toMatchObject({ solid: false, region: 'lichternetz' });
    expect(g!.lane!.map(key)).toEqual(['1', '2', '3'].map((ch) => key(lichternetzCells(w, ch)[0]!)));
    expect(LICHTERNETZ_ARTEN.glimmer).toMatchObject({ steppedOn: true, lead: { near: GLIMMER_NAH } });
  });

  it('wartet am ersten Halt, bis Jonas nah ist; dann hüpft er Halt für Halt voraus, nie zurück, wartet am letzten', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const lane = lichternetzWesenOf(w)[0]!.lane!;
    const where = (s: State) => {
      const st = (s.packs.lichternetz as { wesen?: { roll?: Record<string, { i: number }> } } | undefined)?.wesen;
      return st?.roll?.['glimmer-fadengaenge']?.i ?? 0;
    };
    // gleich hinter der Klappe: Glimmer wartet sichtbar am ersten Halt
    let r = go(w, at(w, way.landing[0]!), { type: 'tick' }, { type: 'tick' });
    expect(where(r.s)).toBe(0);
    // Jonas geht nach Norden, den Hauptweg hinauf: Glimmer hüpft zum zweiten Halt, dann zum dritten
    const seen: number[] = [];
    for (let i = 0; i < 26; i++) {
      r = walkNorth(w, r.s, 1);
      seen.push(where(r.s));
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b)); // nie zurück
    expect(seen.at(-1)).toBe(2); // am letzten Halt wartet er
    expect(seen).toContain(1);
    // nie näher an Jonas, als er vorher war: Er hüpft erst, wenn Jonas auf GLIMMER_NAH Schritte da ist
    expect(Math.abs(lane[1]![1] - lane[0]![1])).toBeGreaterThan(GLIMMER_NAH);
  });

  it('Hineinlaufen: Glimmer antwortet mit einem leisen „pling“, Jonas geht hindurch (er schwebt)', () => {
    const w = world();
    const [x, y] = lichternetzWesenOf(w)[0]!.cells[0]!;
    // aus Westen hinein: das Feld links des ersten Halts ist Boden
    expect(w.cell(x - 1, y).solid).toBe(false);
    const r = go(w, at(w, [x - 1, y], false, true, 'e'), { type: 'move', dir: 'e' }, { type: 'tick' });
    expect([r.s.player.x, r.s.player.y]).toEqual([x, y]);
    const said = r.events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort');
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ who: 'glimmer' });
    const score = lichternetzWesenScore(said[0] as never);
    expect(score).toEqual([...LICHTERNETZ_WESEN_TOENE.glimmer]);
    expect(score!.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.02)).toBe(true);
    expect(lichternetzWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'glimmer', act: 'nah' })).toEqual([]);
  });

  it('nach dem Besuch wartet Glimmer wieder am ersten Halt', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    let r = go(w, at(w, way.landing[0]!), { type: 'tick' });
    r = walkNorth(w, r.s, 8);
    const roll = (s: State) =>
      (s.packs.lichternetz as { wesen?: { roll?: Record<string, unknown> } } | undefined)?.wesen?.roll ?? {};
    expect(roll(r.s)['glimmer-fadengaenge']).toBeDefined();
    r = go(w, r.s, { type: 'raus' }, { type: 'tick' });
    expect(w.realm(r.s.player.x, r.s.player.y)).toBe('pilze');
    expect(roll(r.s)['glimmer-fadengaenge']).toBeUndefined();
  });

  it('Bild: eine warme Lichtperle mit Augen, die schwebt und glimmt; kein Gold; hüpft in Bögen', () => {
    const parts = glimmerParts('auf', 0.4);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    expect(colors.has(WESEN_COLORS.pearl)).toBe(true);
    for (const g of GOLDS) expect(colors.has(g)).toBe(false);
    const eye = parts.find((p) => p[6] === WESEN_COLORS.eye)!;
    expect([eye[4], eye[5]]).toEqual([GLIMMER_EYE, GLIMMER_EYE]);
    expect(Math.min(...parts.map((p) => p[2]))).toBeGreaterThan(0.3); // schwebt über dem Boden
    expect(hopAt([0, 0], [0, -10], 0)).toEqual({ x: 0, y: 0, up: 0 });
    expect(hopAt([0, 0], [0, -10], 1)).toMatchObject({ x: 0, y: -10 });
    expect(hopAt([0, 0], [0, -10], 0.5).y).toBeCloseTo(-5);
    expect(GLIMMER_HUEPFEN).toBeGreaterThanOrEqual(20); // ruhig, nie hastig
    const w = world();
    expect(lichternetzWesenBodies(at(w, w.homes.pilze.bed), w, AT)).toEqual([]);
    // seit Schritt c (#255 X7c) neun Wesen im Bild (vorher 1), Glimmer der Fadengänge zuerst
    const bodies = lichternetzWesenBodies(at(w, w.homes.lichternetz.bed), w, AT);
    expect(bodies).toHaveLength(11); // #255 X7d: mit Glimmer im Herz und der Schleierdame (vorher 9)
    expect(bodies[0]).toMatchObject({ landmark: true, beacon: true });
    // bei stillem Bild ist er schon am Halt
    const lane = lichternetzWesenOf(w)[0]!.lane!;
    const s = at(w, w.homes.lichternetz.bed);
    const moved: State = {
      ...s,
      tick: 5,
      packs: {
        ...s.packs,
        lichternetz: {
          wesen: { roll: { 'glimmer-fadengaenge': { i: 1, p: 0, d: 1, at: 4 } }, said: {}, quiet: [], near: {} },
        },
      },
    };
    const still = lichternetzWesenBodies(moved, w, { ...AT, reduced: true })[0]!;
    expect([still.x, still.y]).toEqual([...lane[1]!]);
    const mid = lichternetzWesenBodies(moved, w, AT)[0]!;
    expect([mid.x, mid.y]).not.toEqual([...lane[1]!]);
  });
});

describe('Aussehen: Zone 1 (#255 X7b)', () => {
  it('Erde an den Wänden und am Boden, ein sanftes Dunkel von oben; kein Gold drinnen', () => {
    expect(LICHTERNETZ_LOOK.realm).toBe('lichternetz');
    expect(LICHTERNETZ_LOOK.skins).toMatchObject({ wall: 'rinde', floor: 'fell' });
    // dämmrig, nie dunkel um Jonas
    expect(LICHTERNETZ_LOOK.top!.mask).toBeLessThan(0.6);
    expect(LICHTERNETZ_LOOK.top!.mask).toBeGreaterThan(0.3);
    expect(LICHTERNETZ_LOOK.top!.hole).toBeGreaterThanOrEqual(3);
    const all = [
      ...Object.values(LICHTERNETZ_COLORS),
      ...Object.values(LICHTERNETZ_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(WESEN_COLORS),
    ];
    for (const g of GOLDS) expect(all).not.toContain(g);
  });

  it('Räume: der Raum an der Klappe mit der Nische, der lange Gang, die Wurzelkammer, der Raum mit dem Knoten', () => {
    expect(ortOf(11, 25)).toBe('eingang');
    expect(ortOf(16, 28)).toBe('nische');
    expect(ortOf(11, 16)).toBe('gang');
    expect(ortOf(6, 15)).toBe('wurzelkammer');
    expect(ortOf(11, 6)).toBe('knotenraum');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    expect(lichternetzOrtAt(w, grid, lichternetzCells(w, '1')[0]!)).toBe('eingang');
    expect(lichternetzOrtAt(w, grid, lichternetzCells(w, '2')[0]!)).toBe('gang');
    expect(lichternetzOrtAt(w, grid, lichternetzCells(w, '3')[0]!)).toBe('knotenraum');
    expect(lichternetzOrtAt(w, grid, lichternetzCells(w, 'S')[0]!)).toBe('wurzelkammer');
    expect(lichternetzOrtAt(w, grid, w.homes.lichternetz.bed)).toBe('nische');
  });

  it('Dinge: die Klappe von innen, das Loch zu, das Moosnest, die Röhre, das Schneckenhaus, der Knoten', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const parts = lichternetzThings(w, grid);
    expect(parts.length).toBeGreaterThan(40);
    const area = FAR_SLOTS.lichternetz.area;
    for (const [x, y] of parts) {
      expect(x).toBeGreaterThanOrEqual(area.x0);
      expect(x).toBeLessThanOrEqual(area.x1 + 1);
      expect(y).toBeGreaterThanOrEqual(area.y0);
      expect(y).toBeLessThanOrEqual(area.y1 + 1);
    }
    const near = (cx: number, cy: number, r: number) =>
      parts.some(([x, y, , pw, pd]) => x - r <= cx + 1 && x + pw + r >= cx && y - r <= cy + 1 && y + pd + r >= cy);
    for (const ch of ['T', 'U', 'B', 'S', 'k'])
      for (const [cx, cy] of lichternetzCells(w, ch)) expect(near(cx, cy, 1), ch).toBe(true);
    for (const [cx, cy] of lichternetzCells(w, VORHANG.back)) expect(near(cx, cy, 1.1), 'f').toBe(true);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    for (const c of [
      LICHTERNETZ_COLORS.moss,
      LICHTERNETZ_COLORS.daylight,
      LICHTERNETZ_COLORS.thread,
      LICHTERNETZ_COLORS.knot,
      LICHTERNETZ_COLORS.shell,
    ])
      expect(colors.has(c), c).toBe(true);
  });

  it('das Moosnest: ein flacher Wulst aus Moos, nicht höher als die Wand, mit Kissen am Kopfende', () => {
    const parts = moosnestParts(0, 0, 1);
    const top = Math.max(...parts.map((p) => p[2] + p[5]));
    expect(top).toBeLessThanOrEqual(1 + 1);
    expect(top).toBeGreaterThanOrEqual(1 + MOOSNEST.moss);
    expect(parts.some((p) => p[6] === LICHTERNETZ_COLORS.moss)).toBe(true);
  });
});
