// Glutküche, Schritt b „Tür und Zone 1“ (#255 X4b, Plan docs/games/glutkueche.md): der warme Gang gebaut an der Stelle
// weit weg, mit Oma Glimms Ofenbett drinnen, Tür, Raus- und Mond-Knopf, dem Aussehen, den Fünkchen in der Gästestube und
// den Töpfen der Topf-Orgel. Nur mit `tryInside('glutkueche')`; ohne Schalter prüft mitwachsen-glutkueche-live.test.ts den
// Abdruck, die Ofenklappe draußen ebenso. Die neutralen Bausteine (Treppen in Schritten, Felder und Räume vom Plan,
// Wesen vom Plan) teilt die Glutküche mit dem Garten oben und der Eisgrotte (mitwachsen-inside-zonen.ts).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { insideGrid } from '../../mitwachsen-inside-look';
import { planArea, stairsBuilt, stairsClosed, zoneOf } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { BED } from '../../mitwachsen-inside';
import type { Cell } from '../../mitwachsen-cell';
import { DURCH, GLUTKUECHE_PLACE, GLUTKUECHE_PLANS, GLUTKUECHE_STAIRS, TOPF, WALK } from './mitwachsen-glutkueche';
import { GLUTKUECHE_BUILT, MAUER, buildGlutkueche, cellOf } from './mitwachsen-glutkueche-bau';
import {
  GLUTKUECHE_COLORS,
  GLUTKUECHE_LOOK,
  GLUTKUECHE_NOTES,
  OFENBETT,
  STANGE_Z,
  glutkuecheCells,
  glutkuecheOrtAt,
  glutkuecheThings,
  ofenbettParts,
  ortOf,
} from './mitwachsen-glutkueche-look';
import {
  GLUTKUECHE_ALLE_WESEN,
  GLUTKUECHE_ARTEN,
  GLUTKUECHE_TOEPFE,
  GLUTKUECHE_WESEN_PLAN,
  TOPF_ARTEN,
  glutkuecheWesenOf,
} from './mitwachsen-glutkueche-wesen';
import {
  FUENKCHEN_EYE,
  GLUTKUECHE_WESEN_TOENE,
  TOPF_FORM,
  TOPF_SWING,
  WESEN_COLORS,
  eyesOf,
  fuenkchenParts,
  glowOf,
  glutkuecheWesenBodies,
  glutkuecheWesenScore,
  swingOf,
  topfParts,
} from './mitwachsen-glutkueche-wesen-look';

beforeEach(() => tryInside('glutkueche'));
afterEach(() => tryInside('glutkueche', false));

const PACKS = [LAVA_PACK, GLUTKUECHE_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};

/** Wach an Feld `p`, Stufe 4, die Ofenklappe wach; `late`: Abend nach der Medienzeit */
function at(
  w: World,
  p: readonly [number, number],
  late = false,
  wach = true,
  dir: State['player']['dir'] = 'n',
): State {
  const packs = wach ? { innen: { wach: ['glutkueche'] } } : {};
  const s = initialState(w, { openGates: ['eis', 'wolken', 'lava'], packs }, 1, 4);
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

describe('Bau: die Glutküche an der Stelle weit weg (#255 X4b, seit X4c drei Zonen)', () => {
  it.each([1, 42, 96, 7])('Seed %i: nur Felder des Platzes, das Bett drinnen in der Gästestube', (seed) => {
    const w = world(seed);
    expect(w.worlds).toContain('glutkueche');
    const area = FAR_SLOTS.glutkueche.area;
    const way = w.insides!.get('glutkueche')!;
    const inSlot = ([x, y]: readonly [number, number]) => x >= area.x0 && x <= area.x1 && y >= area.y0 && y <= area.y1;
    for (const p of [...way.inner, ...way.landing, w.homes.glutkueche.bed]) {
      expect(inSlot(p), key(p)).toBe(true);
      expect(w.realm(...p)).toBe('glutkueche');
    }
    expect(w.cell(...w.homes.glutkueche.bed).deco).toBe('bed');
    expect(w.homes.glutkueche.realm).toBe('glutkueche');
    // der Weg durch die Tür: hinein nach Norden (im Plan nach oben, an der Stelle weit weg in jedem Seed gleich); seit
    // Schritt c sind die Treppen U und V offen (je 2 Felder in beiden Zonen)
    expect(way.inward).toBe('n');
    expect(way.stairs.size).toBe(8);
  });

  it('gebaut sind warmer Gang, Backstube und Speisesaal; die Treppe hinauf in die Küchenhalle ist zu (Schritt d)', () => {
    expect(GLUTKUECHE_BUILT.map((f) => f.id)).toEqual(['warmgang', 'backstube', 'speisesaal']);
    expect(stairsBuilt(GLUTKUECHE_STAIRS, GLUTKUECHE_BUILT).map((s) => s.ch)).toEqual(['U', 'V']);
    expect([...stairsClosed(GLUTKUECHE_STAIRS, GLUTKUECHE_BUILT)]).toEqual(['W']);
    expect(stairsBuilt(GLUTKUECHE_STAIRS, GLUTKUECHE_PLANS).map((s) => s.ch)).toEqual(['U', 'V', 'W']);
    const w = world();
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid);
    // begehbar wie im Plan, ohne das Bett und ohne die zwei Felder der Treppe, die zu ist
    const walk = (ch: string) => WALK.has(ch) && ch !== BED && ch !== 'W';
    expect(open).toHaveLength(GLUTKUECHE_BUILT.reduce((n, f) => n + planArea(f, walk), 0));
    expect(glutkuecheCells(w, 'W')).toHaveLength(2);
    for (const p of glutkuecheCells(w, 'W')) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'glutkueche' });
    for (const p of glutkuecheCells(w, 'U')) expect(w.cell(...p).solid).toBe(false);
  });

  it('gebaut mit allen vier Zonen ginge es auch (für Schritt c bis e): ein Bett, alle Treppen offen', () => {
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
    const built = buildGlutkueche(1, slot, map, GLUTKUECHE_PLANS);
    expect(built.bed).toBeDefined();
    expect(built.way?.stairs.size).toBe(12);
  });

  it('Felder: Boden aus Terrakotta mit den Höhen des Plans, Wände 2 darüber aus Basalt, das Bett und eine geschlossene Treppe fest', () => {
    expect(cellOf('.', 0)).toMatchObject({ h: 1, solid: false, region: 'glutkueche', ground: 'basalt', biome: 'lava' });
    expect(cellOf('o', 0)).toMatchObject({ h: 1, solid: false }); // unter einem Topf geht man hindurch
    expect(cellOf('1', 1)).toMatchObject({ h: 2, solid: false });
    expect(cellOf('#', 1)).toMatchObject({ h: 4, solid: true, region: 'border' });
    expect(cellOf(DURCH.back, 0)).toMatchObject({ solid: true, region: 'border' }); // das Bild der Durchreiche: Wand
    expect(cellOf('B', 0)).toMatchObject({ h: 1, solid: true, deco: 'bed', region: 'glutkueche' });
    expect(cellOf('U', 0, new Set(['U']))).toMatchObject({ h: 1, solid: true, region: 'glutkueche' });
    // seit Schritt c: Tafel und Bänke fest auf der Höhe des Saals, der Plätzchen-Ofen in der Wand
    expect(cellOf('L', 1)).toMatchObject({ h: 2, solid: true, region: 'glutkueche' });
    expect(cellOf('n', 1)).toMatchObject({ h: 2, solid: true, region: 'glutkueche' });
    expect(cellOf('O', 1)).toMatchObject({ solid: true, region: 'border' });
    expect(cellOf('p', 0)).toMatchObject({ h: 1, solid: false });
    expect(MAUER.deco).toBeNull();
  });
});

describe('Regeln: Tür, Raus, Mond-Knopf (#255 X4b, alles neutral)', () => {
  it('wache Ofenklappe: von den Platten davor hinein, an der Ankunft hinter der Klappe, Blick hinein; betreten', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, true, way.outward), {
      type: 'move',
      dir: { n: 's', s: 'n', e: 'w', w: 'e' }[way.outward] as State['player']['dir'],
    });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'in', region: 'glutkueche' });
    expect(w.realm(s.player.x, s.player.y)).toBe('glutkueche');
    expect([s.player.x, s.player.y]).toEqual([...way.landing[0]!]);
    expect(s.player.dir).toBe('n');
    expect((s.packs.innen as { betreten?: string[] }).betreten).toContain('glutkueche');
  });

  it('schlafende Ofenklappe: sanft anstoßen, draußen auf den Platten bleiben', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const into = { n: 's', s: 'n', e: 'w', w: 'e' }[way.outward] as State['player']['dir'];
    const { s, events } = go(w, at(w, way.porch[0]!, false, false), { type: 'move', dir: into });
    expect(events.some((e) => e.type === 'inside')).toBe(false);
    expect(events.some((e) => e.type === 'bump')).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...way.porch[0]!]);
  });

  it('Raus aus jedem Feld der Zone: sofort draußen vor der Klappe, auf den Platten in der Lava-Welt', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const grid = insideGrid(w, way);
    for (const p of grid.floors.filter(([x, y]) => !w.cell(x, y).solid).filter((_, i) => i % 23 === 0)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('lava');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });

  it('zu Fuß hinaus: in die Klappe zurück treten', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const { s, events } = go(w, at(w, way.landing[0]!, false, true, 's'), { type: 'move', dir: 's' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'out' });
    expect(w.realm(s.player.x, s.player.y)).toBe('lava');
  });

  it('Mond-Knopf am Abend: ins Ofenbett der Gästestube, dort schlafen und aufwachen; nicht tagsüber', () => {
    const w = world();
    const deep = glutkuecheCells(w, '3')[0]!; // der Gang mit der Topf-Orgel, tief drinnen
    expect(go(w, at(w, deep), { type: 'mond' }).s.sleeping).toBe(false);
    const { s, events } = go(w, at(w, deep, true), { type: 'mond' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'mond', region: 'glutkueche' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.glutkueche.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('glutkueche');
  });
});

describe('Wesen: die Fünkchen in der Gästestube und die Töpfe der Topf-Orgel (#255 X4b)', () => {
  it('drei Fünkchen in der Gästestube, auf Boden, nicht im Ring ums Bett, ohne Bahn; der Weg ins Bett bleibt frei', () => {
    const w = world();
    const all = glutkuecheWesenOf(w);
    // seit Schritt c kommen die Wesen der Zonen 2 und 3 dazu (mitwachsen-glutkueche-zonen.test.ts); hier der warme Gang
    expect(all.map((b) => b.id).slice(0, 10)).toEqual(
      [...GLUTKUECHE_WESEN_PLAN, ...GLUTKUECHE_TOEPFE].map((p) => p.id),
    );
    const way = w.insides!.get('glutkueche')!;
    const grid = insideGrid(w, way);
    const [bx, by] = w.homes.glutkueche.bed;
    const fuenkchen = all.filter((b) => GLUTKUECHE_WESEN_PLAN.some((p) => p.id === b.id));
    expect(fuenkchen).toHaveLength(3);
    for (const b of fuenkchen) {
      expect(b.lane).toBeUndefined(); // „sie bleiben an ihrem Platz“
      for (const p of b.cells) {
        expect(w.cell(...p).solid, `${b.id} ${key(p)}`).toBe(false);
        expect(glutkuecheOrtAt(w, grid, p), `${b.id} ${key(p)}`).toBe('stube');
        expect(Math.max(Math.abs(p[0] - bx), Math.abs(p[1] - by)), `${b.id} am Bett`).toBeGreaterThan(1);
      }
    }
    // vom Raum an der Klappe kommt man auch mit den Fünkchen an ihrem Platz zu Fuß ans Bett (Felder ohne Wesen)
    const held = new Set(fuenkchen.flatMap((b) => b.cells.map(key)));
    // nur der warme Gang (seit Schritt c liegen die anderen Zonen hinter Treppen)
    const inZone1 = (p: readonly [number, number]) => zoneOf(w, 'glutkueche', GLUTKUECHE_PLACE, p) === 'warmgang';
    const open = new Set(
      grid.floors.filter(([x, y]) => !w.cell(x, y).solid && !held.has(key([x, y])) && inZone1([x, y])).map(key),
    );
    const seen = new Set([key(way.landing[0]!)]);
    const todo = [way.landing[0]!];
    while (todo.length) {
      const [x, y] = todo.pop()!;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const k = key([x + dx, y + dy]);
        if (open.has(k) && !seen.has(k)) {
          seen.add(k);
          todo.push([x + dx, y + dy]);
        }
      }
    }
    expect(open.size).toBe(seen.size); // nichts abgeschnitten
    expect([bx, by + 1].join(',')).toSatisfy((k: string) => seen.has(k)); // vor dem Bett
  });

  it('sieben Töpfe, je auf einem Feld `o` im Gang (3), jeder mit eigener Art und eigenem Ton, man geht darunter', () => {
    const w = world();
    const toepfe = glutkuecheWesenOf(w).filter((b) => b.kind.startsWith('topf'));
    expect(toepfe.map((b) => b.kind)).toEqual([...TOPF_ARTEN]);
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    const cells = new Set(glutkuecheCells(w, TOPF).map(key));
    for (const b of toepfe) {
      expect(cells.has(key(b.cells[0]!))).toBe(true);
      expect(glutkuecheOrtAt(w, grid, b.cells[0]!)).toBe('orgel');
      expect(GLUTKUECHE_ARTEN[b.kind as 'topf-1'].steppedOn).toBe(true);
    }
    const hz = TOPF_ARTEN.map((a) => GLUTKUECHE_WESEN_TOENE[a][0]![0]);
    expect(new Set(hz).size).toBe(7);
    // tief und warm: alle unter 300 Hz, leise, Sinus; von Süden (topf-7) nach Norden aufsteigend
    expect(hz.every((f) => f < 300)).toBe(true);
    expect([...hz].reverse()).toEqual([...hz].sort((a, b) => a - b));
    for (const a of TOPF_ARTEN)
      expect(
        GLUTKUECHE_WESEN_TOENE[a].every(([, len, wave, gain]) => wave === 'sine' && len <= 1 && gain <= 0.035),
      ).toBe(true);
  });

  it('Hineinlaufen: Das Fünkchen antwortet einmal, gehaltener Pfeil bleibt still', () => {
    const w = world();
    const f = glutkuecheWesenOf(w).find((b) => b.id === 'fuenkchen-1')!;
    const [x, y] = f.cells[0]!;
    const first = go(w, at(w, [x, y + 1]), { type: 'move', dir: 'n' });
    const said = first.events.filter((e) => e.type === 'innenwesen');
    expect(said).toEqual([{ type: 'innenwesen', x, y, who: 'fuenkchen', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual([x, y + 1]);
    expect(go(w, first.s, { type: 'move', dir: 'n' }).events.some((e) => e.type === 'innenwesen')).toBe(false);
    const score = glutkuecheWesenScore(said[0] as never);
    expect(score).toEqual([...GLUTKUECHE_WESEN_TOENE.fuenkchen]);
    expect(score!.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.03)).toBe(true);
  });

  it('Darunter gehen: Jeder Topf klingt, wenn Jonas auf sein Feld tritt, einmal, nacheinander den Gang entlang', () => {
    const w = world();
    const toepfe = glutkuecheWesenOf(w).filter((b) => b.kind.startsWith('topf'));
    const south = toepfe[toepfe.length - 1]!; // topf-7, ganz im Süden
    const [x, y] = south.cells[0]!;
    // von links (Westen) unter den südlichsten Topf, dann nach Norden die Spalte entlang
    let r = go(w, at(w, [x - 1, y], false, true, 'e'), { type: 'move', dir: 'e' });
    expect([r.s.player.x, r.s.player.y]).toEqual([x, y]); // er geht darunter hindurch
    const heard: string[] = r.events.flatMap((e) => (e.type === 'innenwesen' ? [e.who] : []));
    for (let i = 0; i < 12; i++) {
      r = go(w, r.s, { type: 'tick' }, { type: 'tick' }, { type: 'tick' }, { type: 'move', dir: 'n' });
      heard.push(...r.events.flatMap((e) => (e.type === 'innenwesen' ? [e.who] : [])));
    }
    expect(heard).toEqual([...TOPF_ARTEN].reverse());
  });

  it('Bild: ein Fünkchen mit Augen auf seinem Kissen, kein Gold; die Antwort blinzelt und leuchtet, bei stillem Bild hell', () => {
    const parts = fuenkchenParts(1, 'zu');
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    expect(colors.has(WESEN_COLORS.flame)).toBe(true);
    expect(colors.has(WESEN_COLORS.ash)).toBe(true);
    for (const g of GOLDS) expect(colors.has(g)).toBe(false);
    const eyeOf = (e: 'zu' | 'auf') => fuenkchenParts(1, e).find((p) => p[6] === WESEN_COLORS.eye)!;
    expect([eyeOf('auf')[4], eyeOf('auf')[5]]).toEqual([FUENKCHEN_EYE, FUENKCHEN_EYE]);
    expect(eyeOf('zu')[5]).toBeLessThan(FUENKCHEN_EYE / 2);
    // hell: ein heller Kern dazu
    expect(fuenkchenParts(1, 'auf', 1).some((p) => p[6] === WESEN_COLORS.core)).toBe(true);
    expect(fuenkchenParts(1, 'auf', 0).some((p) => p[6] === WESEN_COLORS.core)).toBe(false);
    // Schein (`halo`) nur an der Spitze und am Kern, nie am Leib der Flamme (sonst in 2D ein heller Würfel ohne Farbe)
    const halos = (g: number) => fuenkchenParts(1, 'auf', g).filter((p) => p[9]?.halo);
    expect(halos(0).map((p) => p[6])).toEqual([WESEN_COLORS.tuft]);
    expect(halos(1).map((p) => p[6])).toEqual([WESEN_COLORS.core, WESEN_COLORS.core]); // Spitze eine Stufe heller, dazu der Kern
    expect(parts.filter((p) => p[6] === WESEN_COLORS.flame).every((p) => !p[9]?.halo)).toBe(true);
    // bei der Antwort ist die Flamme heller (auch in 3D zu sehen, wo der Kern in ihr steckt): kein dunkles Orange mehr
    expect(fuenkchenParts(1, 'auf', 1).some((p) => p[6] === WESEN_COLORS.flame)).toBe(false);
    expect(fuenkchenParts(1, 'auf', 0.25).some((p) => p[6] === WESEN_COLORS.flame)).toBe(true);
    expect([glowOf(undefined, false), glowOf(0.5, false), glowOf(0.2, true), glowOf(0.99, false)]).toEqual([
      0, 1, 1, 0,
    ]);
    expect([
      eyesOf(undefined, false),
      eyesOf(0.2, false),
      eyesOf(0.4, false),
      eyesOf(0.6, false),
      eyesOf(0.95, false),
    ]).toEqual(['zu', 'auf', 'zu', 'auf', 'zu']);
    expect(eyesOf(0.4, true)).toBe('auf');
  });

  it('Bild: ein Kupfertopf am Haken unter der Stange; die Antwort schwingt sacht aus, bei stillem Bild in der Mitte', () => {
    const parts = topfParts(1);
    const top = Math.max(...parts.map((p) => p[2] + p[5]));
    expect(top).toBeCloseTo(STANGE_Z, 1); // der Haken reicht bis an die Stange
    expect(Math.min(...parts.map((p) => p[2]))).toBe(TOPF_FORM.z); // Jonas (gut 1 hoch) geht darunter durch
    expect(swingOf(undefined, false)).toBe(0);
    expect(swingOf(0.1, true)).toBe(0);
    const most = Math.max(...Array.from({ length: 50 }, (_, i) => Math.abs(swingOf(i / 50, false))));
    expect(most).toBeGreaterThan(0.03);
    expect(most).toBeLessThanOrEqual(TOPF_SWING);
    expect(swingOf(0.999, false)).toBeCloseTo(0, 2);
  });

  it('im Bild nur in der Glutküche: alle Fünkchen und Töpfe', () => {
    const w = world();
    const AT = { now: 0, frac: 0, reduced: false, lit: true };
    expect(glutkuecheWesenBodies(at(w, w.homes.lava.bed), w, AT)).toEqual([]);
    const bodies = glutkuecheWesenBodies(at(w, glutkuecheCells(w, '1')[0]!), w, AT);
    expect(bodies).toHaveLength(GLUTKUECHE_ALLE_WESEN.length); // seit Schritt c auch die der Zonen 2 und 3
    expect(bodies.every((b) => b.landmark)).toBe(true);
  });
});

describe('Aussehen: Zone 1 (#255 X4b)', () => {
  it('Basalt an den Wänden, Terrakotta am Boden, kein Dunkel von oben; kein Gold drinnen', () => {
    expect(GLUTKUECHE_LOOK.realm).toBe('glutkueche');
    expect(GLUTKUECHE_LOOK.skins).toMatchObject({ wall: 'sandstein', floor: 'platte' });
    expect(GLUTKUECHE_LOOK.top).toBeUndefined(); // warm erleuchtet, kein Dunkel
    const all = [
      ...Object.values(GLUTKUECHE_COLORS).flat(),
      ...Object.values(GLUTKUECHE_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(WESEN_COLORS),
    ];
    for (const g of GOLDS) expect(all).not.toContain(g);
    // heller und wärmer als der Krater: warmes Grundlicht, kräftiger als in der Eisgrotte
    expect(GLUTKUECHE_LOOK.light.hemi).toBeGreaterThanOrEqual(1.15);
  });

  it('Räume: oben der Gang mit der Topf-Orgel, der Gang (2), unten Raum an der Klappe, Gästestube, Vorratskammer; Gewürzstube', () => {
    expect(ortOf(16, 6)).toBe('orgel');
    expect(ortOf(16, 18)).toBe('gang');
    expect(ortOf(11, 24)).toBe('klappe');
    expect(ortOf(22, 24)).toBe('stube');
    expect(ortOf(2, 23)).toBe('vorrat');
    expect(ortOf(20, 13)).toBe('gewuerz');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    expect(glutkuecheOrtAt(w, grid, glutkuecheCells(w, '3')[0]!)).toBe('orgel');
    expect(glutkuecheOrtAt(w, grid, glutkuecheCells(w, '2')[0]!)).toBe('gang');
    expect(glutkuecheOrtAt(w, grid, glutkuecheCells(w, '1')[0]!)).toBe('klappe');
    expect(glutkuecheOrtAt(w, grid, glutkuecheCells(w, 'R')[0]!)).toBe('vorrat');
    expect(glutkuecheOrtAt(w, grid, glutkuecheCells(w, 'C')[0]!)).toBe('gewuerz');
    expect(glutkuecheOrtAt(w, grid, w.homes.glutkueche.bed)).toBe('stube');
  });

  it('Dinge: die Klappe von innen, die Treppe hinab zu, das Ofenbett, die Stange, die Durchreiche, die Regale', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('glutkueche')!);
    const parts = glutkuecheThings(w, grid);
    expect(parts.length).toBeGreaterThan(40);
    const area = FAR_SLOTS.glutkueche.area;
    for (const [x, y] of parts) {
      expect(x).toBeGreaterThanOrEqual(area.x0);
      expect(x).toBeLessThanOrEqual(area.x1 + 1);
      expect(y).toBeGreaterThanOrEqual(area.y0);
      expect(y).toBeLessThanOrEqual(area.y1 + 1);
    }
    // ein Teil liegt nah, wenn sein Quader bis auf `r` an das Feld heranreicht (die Stange ist ein langer Stab)
    const near = (cx: number, cy: number, r: number) =>
      parts.some(([x, y, , w, d]) => x - r <= cx + 1 && x + w + r >= cx && y - r <= cy + 1 && y + d + r >= cy);
    for (const ch of ['T', 'U', 'B', 'R', 'C', TOPF])
      for (const [cx, cy] of glutkuecheCells(w, ch)) expect(near(cx, cy, 1), ch).toBe(true);
    // das Bild der Durchreiche liegt auf der Seite zum Gang (ein Feld daneben)
    for (const [cx, cy] of glutkuecheCells(w, DURCH.back)) expect(near(cx, cy, 1.1), 'h').toBe(true);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    for (const c of [
      GLUTKUECHE_COLORS.quilt,
      GLUTKUECHE_COLORS.tile,
      GLUTKUECHE_COLORS.outside,
      GLUTKUECHE_COLORS.wood,
    ])
      expect(colors.has(c), c).toBe(true);
  });

  it('das Ofenbett: Glut nur hinter Ofenglas (ein flaches Fenster vorn am Ofen), nicht höher als die Wand', () => {
    const parts = ofenbettParts(0, 0, 1);
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(1 + 2);
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeGreaterThanOrEqual(1 + OFENBETT.oven);
    const glut = parts.filter((p) => p[6] === GLUTKUECHE_COLORS.ember || p[6] === GLUTKUECHE_COLORS.emberCore);
    expect(glut.length).toBeGreaterThan(0);
    for (const p of glut) expect(p[4]).toBeLessThanOrEqual(0.02); // dünn wie Glas in der Front des Ofens
  });
});
