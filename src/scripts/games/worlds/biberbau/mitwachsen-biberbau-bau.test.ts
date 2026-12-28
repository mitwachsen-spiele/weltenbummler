// Biberbau, Schritt b „Tür und Zone 1“ (#255 X6b, Plan docs/games/biberbau.md): der Dammtunnel gebaut an der Stelle weit
// weg (seit Schritt c mit Vorrat und Werkstatt und dem Teichfenster-Gang, mitwachsen-biberbau-zonen-c.test.ts), mit
// dem Blätterbett drinnen, Tür, Raus- und Mond-Knopf, dem Aussehen und den Moospuscheln in der warmen Nische.
// Nur mit `tryInside('biberbau')`; ohne Schalter prüft mitwachsen-biberbau-live.test.ts den Abdruck, den Eingang draußen
// ebenso. Die neutralen Bausteine (Rampen in Schritten, Felder und Räume vom Plan, Wesen vom Plan) teilt der Biberbau mit
// Glutküche und Wolkenschloss (mitwachsen-inside-zonen.ts).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { insideGrid } from '../../mitwachsen-inside-look';
import { planArea, stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { BIBERBAU_PACK, WALD_PACK } from '../../test-worlds';
import { BED } from '../../mitwachsen-inside';
import type { Cell } from '../../mitwachsen-cell';
import { BIBERBAU_PLANS, BIBERBAU_STAIRS, HINTER, WALK } from './mitwachsen-biberbau';
import { DAMMTUNNEL } from './mitwachsen-biberbau-zonen';
import { BIBERBAU_BUILT, ERDE, buildBiberbau, cellOf } from './mitwachsen-biberbau-bau';
import {
  BIBERBAU_COLORS,
  BIBERBAU_LOOK,
  BIBERBAU_NOTES,
  BLAETTERBETT,
  biberbauCells,
  biberbauOrtAt,
  biberbauThings,
  blaetterbettParts,
  ortOf,
} from './mitwachsen-biberbau-look';
import { BIBERBAU_ARTEN, BIBERBAU_WESEN_PLAN, MOOSPUSCHEL_NAH, biberbauWesenOf } from './mitwachsen-biberbau-wesen';
import {
  BIBERBAU_WESEN_TOENE,
  PUSCHEL_EYE,
  PUSCHEL_SCHAU,
  WESEN_COLORS,
  biberbauWesenBodies,
  biberbauWesenScore,
  puschelEyes,
  puschelParts,
} from './mitwachsen-biberbau-wesen-look';
import { dirTo } from '../../mitwachsen-free';
import { answerPulse } from '../../mitwachsen-inside-wesen-look';

beforeEach(() => tryInside('biberbau'));
afterEach(() => tryInside('biberbau', false));

const PACKS = [WALD_PACK, BIBERBAU_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};

/** Wach an Feld `p`, Stufe 4, der Eingang wach; `late`: Abend nach der Medienzeit */
function at(
  w: World,
  p: readonly [number, number],
  late = false,
  wach = true,
  dir: State['player']['dir'] = 'n',
): State {
  const packs = wach ? { innen: { wach: ['biberbau'] } } : {};
  const s = initialState(w, { openGates: ['wald'], packs }, 1, 4);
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

describe('Bau: der Dammtunnel an der Stelle weit weg (#255 X6b)', () => {
  it.each([1, 42, 96, 7])('Seed %i: nur Felder des Platzes, das Bett drinnen in der warmen Nische', (seed) => {
    const w = world(seed);
    expect(w.worlds).toContain('biberbau');
    const area = FAR_SLOTS.biberbau.area;
    const way = w.insides!.get('biberbau')!;
    const inSlot = ([x, y]: readonly [number, number]) => x >= area.x0 && x <= area.x1 && y >= area.y0 && y <= area.y1;
    for (const p of [...way.inner, ...way.landing, w.homes.biberbau.bed]) {
      expect(inSlot(p), key(p)).toBe(true);
      expect(w.realm(...p)).toBe('biberbau');
    }
    expect(w.cell(...w.homes.biberbau.bed).deco).toBe('bed');
    expect(w.homes.biberbau.realm).toBe('biberbau');
    // der Weg durch die Tür: hinein nach Norden (im Plan nach oben, an der Stelle weit weg in jedem Seed gleich); seit
    // Schritt c (#255 X6c) die Rampen U und V offen (je 2 Felder in beiden Zonen), W zu
    expect(way.inward).toBe('n');
    expect(way.stairs.size).toBe(8);
  });

  it('gebaut sind seit Schritt c drei Zonen; die Rampe hinauf zum Wohnkessel ist zu, bis er kommt (Schritt d)', () => {
    expect(BIBERBAU_BUILT.map((f) => f.id)).toEqual(['dammtunnel', 'vorrat', 'teichgang']);
    expect(stairsBuilt(BIBERBAU_STAIRS, BIBERBAU_BUILT).map((s) => s.ch)).toEqual(['U', 'V']);
    expect([...stairsClosed(BIBERBAU_STAIRS, BIBERBAU_BUILT)]).toEqual(['W']);
    expect(stairsBuilt(BIBERBAU_STAIRS, BIBERBAU_PLANS).map((s) => s.ch)).toEqual(['U', 'V', 'W']);
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid);
    // begehbar wie im Plan, ohne das Bett und ohne die zwei Felder der Rampe, die zu ist
    const walk = (ch: string) => WALK.has(ch) && ch !== BED && ch !== 'W';
    expect(open).toHaveLength(BIBERBAU_BUILT.reduce((n, f) => n + planArea(f, walk), 0));
    expect(planArea(DAMMTUNNEL, walk)).toBeGreaterThan(0);
    for (const p of biberbauCells(w, 'W')) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'biberbau' });
  });

  it('gebaut mit allen vier Zonen ginge es auch (für Schritt c bis e): ein Bett, alle Rampen offen', () => {
    const map = new Map<string, Cell>();
    const slot = {
      at: (u: number, v: number): [number, number] => [u, -v],
      area: { x0: 0, y0: 0, x1: 119, y1: 99 },
      door: [0, 0] as [number, number],
      gate: [
        [14, 1],
        [15, 1],
      ] as [number, number][],
      porch: [
        [14, 2],
        [15, 2],
      ] as [number, number][],
      open: () => true,
    };
    const built = buildBiberbau(1, slot, map, BIBERBAU_PLANS);
    expect(built.bed).toBeDefined();
    expect(built.way?.stairs.size).toBe(12);
  });

  it('Felder: Boden aus Erde mit den Höhen des Plans, Wände 2 darüber, das Bett und eine geschlossene Rampe fest', () => {
    expect(cellOf('.', 0)).toMatchObject({ h: 1, solid: false, region: 'biberbau', ground: 'ochre', biome: 'wald' });
    expect(cellOf('1', 1)).toMatchObject({ h: 2, solid: false });
    expect(cellOf('#', 1)).toMatchObject({ h: 4, solid: true, region: 'border' });
    expect(cellOf(HINTER.back, 1)).toMatchObject({ solid: true, region: 'border' }); // das Ende der Röhre: Wand
    expect(cellOf('B', 1)).toMatchObject({ h: 2, solid: true, deco: 'bed', region: 'biberbau' });
    expect(cellOf('U', 0, new Set(['U']))).toMatchObject({ h: 1, solid: true, region: 'biberbau' });
    expect(ERDE.deco).toBeNull();
  });
});

describe('Regeln: Tür, Raus, Mond-Knopf (#255 X6b, alles neutral)', () => {
  it('wacher Eingang: von davor hinein, an der Ankunft hinter dem Eingang, Blick hinein; betreten', () => {
    const w = world();
    const way = w.insides!.get('biberbau')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, true, way.outward), {
      type: 'move',
      dir: INTO[way.outward],
    });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'in', region: 'biberbau' });
    expect(w.realm(s.player.x, s.player.y)).toBe('biberbau');
    expect([s.player.x, s.player.y]).toEqual([...way.landing[0]!]);
    expect(s.player.dir).toBe('n');
    expect((s.packs.innen as { betreten?: string[] }).betreten).toContain('biberbau');
  });

  it('schlafender Eingang: sanft anstoßen, draußen am Ufer bleiben', () => {
    const w = world();
    const way = w.insides!.get('biberbau')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, false), { type: 'move', dir: INTO[way.outward] });
    expect(events.some((e) => e.type === 'inside')).toBe(false);
    expect(events.some((e) => e.type === 'bump')).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...way.porch[0]!]);
  });

  it('Raus aus jedem Feld der Zone: sofort draußen vor dem Eingang, am Ufer in der Wald-Welt', () => {
    const w = world();
    const way = w.insides!.get('biberbau')!;
    const grid = insideGrid(w, way);
    for (const p of grid.floors.filter(([x, y]) => !w.cell(x, y).solid).filter((_, i) => i % 23 === 0)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('wald');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });

  it('zu Fuß hinaus: in den Eingang zurück treten', () => {
    const w = world();
    const way = w.insides!.get('biberbau')!;
    const { s, events } = go(w, at(w, way.landing[0]!, false, true, 's'), { type: 'move', dir: 's' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'out' });
    expect(w.realm(s.player.x, s.player.y)).toBe('wald');
  });

  it('Mond-Knopf am Abend: ins Blätterbett der Nische, dort schlafen und aufwachen; nicht tagsüber', () => {
    const w = world();
    const deep = biberbauCells(w, '3')[0]!; // der lange Gang am Damm, tief drinnen
    expect(go(w, at(w, deep), { type: 'mond' }).s.sleeping).toBe(false);
    const { s, events } = go(w, at(w, deep, true), { type: 'mond' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'mond', region: 'biberbau' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.biberbau.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('biberbau');
  });
});

describe('Wesen: die Moospuschel in der warmen Nische (#255 X6b)', () => {
  it('drei Moospuschel in der Nische, auf Boden, nicht im Ring ums Bett, ohne Bahn; der Weg ins Bett bleibt frei', () => {
    const w = world();
    expect(biberbauWesenOf(w).map((b) => b.id)).toEqual(BIBERBAU_WESEN_PLAN.map((p) => p.id));
    const inZone1 = new Set(BIBERBAU_WESEN_PLAN.filter((p) => p.floor === 'dammtunnel').map((p) => p.id));
    expect(inZone1.size).toBe(3);
    const all = biberbauWesenOf(w).filter((b) => inZone1.has(b.id));
    const way = w.insides!.get('biberbau')!;
    const grid = insideGrid(w, way);
    const home = w.homes.biberbau;
    const [bx, by] = home.bed;
    const kept = new Set([home.food, home.water, ...home.wake].map(key));
    for (const b of all) {
      expect(b.lane).toBeUndefined(); // „sie bleiben an ihrem Platz“
      for (const p of b.cells) {
        expect(w.cell(...p).solid, `${b.id} ${key(p)}`).toBe(false);
        expect(biberbauOrtAt(w, grid, p), `${b.id} ${key(p)}`).toBe('nische');
        expect(Math.max(Math.abs(p[0] - bx), Math.abs(p[1] - by)), `${b.id} am Bett`).toBeGreaterThan(1);
        expect(kept.has(key(p)), `${b.id} auf Futter, Wasser oder Aufwachen`).toBe(false);
        // in 2D deckt die Vorderwand die zwei Reihen davor zu (#255 X6b Review): kein Wesen schwebt auf ihr
        expect(grid.cell(p[0], p[1] + 1).wall || grid.cell(p[0], p[1] + 2).wall, `${b.id} hinter der Vorderwand`).toBe(
          false,
        );
      }
    }
    // vom Eingang kommt man auch mit allen Wesen an ihrem Platz zu Fuß überall hin (Felder ohne Wesen; über die
    // Teichfische geht man hinweg, seit Schritt c)
    const held = new Set(
      biberbauWesenOf(w)
        .filter((b) => !BIBERBAU_ARTEN[b.kind as keyof typeof BIBERBAU_ARTEN].steppedOn)
        .flatMap((b) => b.cells.map(key)),
    );
    const open = new Set(grid.floors.filter(([x, y]) => !w.cell(x, y).solid && !held.has(key([x, y]))).map(key));
    const seen = new Set([key(way.landing[0]!)]);
    const todo: (readonly [number, number])[] = [way.landing[0]!];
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
        // seit Schritt c über die Rampen in die anderen Zonen
        const st = way.stairs.get(k);
        if (st && !seen.has(key(st.to))) {
          seen.add(key(st.to));
          todo.push(st.to);
        }
      }
    }
    expect(open.size).toBe(seen.size); // nichts abgeschnitten
    expect(seen.has(key([bx, by + 1]))).toBe(true); // vor dem Bett
  });

  it('Hineinlaufen: Das Moospuschel antwortet einmal mit einem leisen „mpf“, gehaltener Pfeil bleibt still', () => {
    const w = world();
    const b = biberbauWesenOf(w).find((m) => m.id === 'moospuschel-1')!;
    const [x, y] = b.cells[0]!;
    // von unten (Süden) hinein: das Feld darunter ist Boden der Nische
    expect(w.cell(x, y + 1).solid).toBe(false);
    const first = go(w, at(w, [x, y + 1]), { type: 'move', dir: 'n' });
    const said = first.events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort');
    expect(said).toEqual([{ type: 'innenwesen', x, y, who: 'moospuschel', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual([x, y + 1]);
    expect(
      go(w, first.s, { type: 'move', dir: 'n' }).events.some((e) => e.type === 'innenwesen' && e.act === 'antwort'),
    ).toBe(false);
    const score = biberbauWesenScore(said[0] as never);
    expect(score).toEqual([...BIBERBAU_WESEN_TOENE.moospuschel]);
    expect(score!.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.02)).toBe(true);
  });

  it('Vorbeigehen: Jedes Moospuschel in der Nähe dreht sich einmal je Besuch um (stumm), nicht im Takt', () => {
    expect(BIBERBAU_ARTEN.moospuschel.near).toBe(MOOSPUSCHEL_NAH);
    const w = world();
    const home = w.homes.biberbau;
    // ans Fußende des Betts, mitten in die Nische: alle drei sind höchstens drei Schritte weit
    let r = go(w, at(w, [home.bed[0], home.bed[1] + 1]), { type: 'tick' });
    const near = (events: GameEvent[]) =>
      events.flatMap((e) => (e.type === 'innenwesen' && e.act === 'nah' ? [e.who] : []));
    const heard = near(r.events);
    for (let i = 0; i < 30; i++) {
      r = go(w, r.s, { type: 'tick' });
      heard.push(...near(r.events));
    }
    expect(heard.length).toBeGreaterThan(0);
    expect(heard.length).toBeLessThanOrEqual(3); // je Wesen höchstens einmal
    expect(biberbauWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'moospuschel', act: 'nah' })).toEqual([]);
  });

  it('Bild: ein Moosbällchen mit Augen, kein Gold; die Antwort blinzelt und plustert, bei stillem Bild aufgeplustert', () => {
    const parts = puschelParts(1, 'zu');
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    expect(colors.has(WESEN_COLORS.moss)).toBe(true);
    for (const g of GOLDS) expect(colors.has(g)).toBe(false);
    const eyeOf = (e: 'zu' | 'auf') => puschelParts(1, e).find((p) => p[6] === WESEN_COLORS.eye)!;
    expect([eyeOf('auf')[4], eyeOf('auf')[5]]).toEqual([PUSCHEL_EYE, PUSCHEL_EYE]);
    expect(eyeOf('zu')[5]).toBeLessThan(PUSCHEL_EYE / 2);
    // aufgeplustert: breiter und niedriger
    const wide = (ps: readonly (readonly number[])[]) => Math.max(...ps.map((p) => p[4]!));
    const high = (ps: readonly (readonly number[])[]) => Math.max(...ps.map((p) => p[2]! + p[5]!));
    expect(wide(puschelParts(1, 'auf', 1) as never)).toBeGreaterThan(wide(puschelParts(1, 'auf', 0) as never));
    expect(high(puschelParts(1, 'auf', 1) as never)).toBeLessThan(high(puschelParts(1, 'auf', 0) as never));
    expect([
      answerPulse(undefined, false),
      answerPulse(0.5, false),
      answerPulse(0.2, true),
      answerPulse(0.99, false),
    ]).toEqual([0, 1, 1, 0]);
    expect([
      puschelEyes(undefined, false, false),
      puschelEyes(undefined, true, false),
      puschelEyes(0.2, false, false),
      puschelEyes(0.4, false, false),
      puschelEyes(0.95, false, false),
    ]).toEqual(['zu', 'auf', 'auf', 'zu', 'zu']);
    expect(puschelEyes(0.4, false, true)).toBe('auf');
    expect([dirTo(3, 1), dirTo(-3, 1), dirTo(1, 3), dirTo(1, -3)]).toEqual(['e', 'w', 's', 'n']);
  });

  it('im Bild nur im Biberbau; nach dem Vorbeigehen schaut es zu Jonas, danach schläft es in seiner Lage weiter', () => {
    const w = world();
    const AT = { now: 0, frac: 0, reduced: false, lit: true };
    expect(biberbauWesenBodies(at(w, w.homes.wald.bed), w, AT)).toEqual([]);
    const home = w.homes.biberbau;
    const s = at(w, [home.bed[0], home.bed[1] + 1]);
    const bodies = biberbauWesenBodies(s, w, AT);
    expect(bodies).toHaveLength(BIBERBAU_WESEN_PLAN.length); // seit Schritt c auch die Wesen der Zonen 2 und 3
    expect(bodies.every((b) => b.landmark)).toBe(true);
    const plan = biberbauWesenOf(w).find((b) => b.id === 'moospuschel-1')!;
    const st = (tick: number, near: number): State => ({
      ...s,
      tick,
      packs: { ...s.packs, biberbau: { wesen: { roll: {}, said: {}, quiet: [], near: { 'moospuschel-1': near } } } },
    });
    const one = (state: State) => biberbauWesenBodies(state, w, AT).find((b) => b.id === 'innen:moospuschel-1')!;
    expect(one(st(5, 2)).dir).toBe(dirTo(s.player.x - plan.cells[0]![0], s.player.y - plan.cells[0]![1])); // zu Jonas gedreht
    expect(one(st(5, 2)).key).toContain(':auf:');
    expect(one(st(2 + PUSCHEL_SCHAU + 1, 2)).dir).toBe(plan.dir); // wieder in seiner Lage
    expect(one(st(2 + PUSCHEL_SCHAU + 1, 2)).key).toContain(':zu:');
  });
});

describe('Aussehen: Zone 1 (#255 X6b)', () => {
  it('Holz an den Wänden, Erde mit Laub am Boden, ein sanftes Dunkel von oben; kein Gold drinnen', () => {
    expect(BIBERBAU_LOOK.realm).toBe('biberbau');
    expect(BIBERBAU_LOOK.skins).toMatchObject({ wall: 'holz', floor: 'blatt' });
    // dämmrig, nicht dunkel: schwächer als im Garten oben (0,74) und in der Pyramide
    expect(BIBERBAU_LOOK.top!.mask).toBeLessThan(0.6);
    expect(BIBERBAU_LOOK.top!.mask).toBeGreaterThan(0.3);
    const all = [
      ...Object.values(BIBERBAU_COLORS).flat(),
      ...Object.values(BIBERBAU_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(WESEN_COLORS),
    ];
    for (const g of GOLDS) expect(all).not.toContain(g);
  });

  it('Räume: unten der Raum am Eingang mit der Nische, der Tunnel, der lange Gang am Damm, die Stockkammer', () => {
    expect(ortOf(12, 25)).toBe('eingang');
    expect(ortOf(17, 29)).toBe('nische');
    expect(ortOf(12, 19)).toBe('tunnel');
    expect(ortOf(12, 7)).toBe('damm');
    expect(ortOf(7, 13)).toBe('stockkammer');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    expect(biberbauOrtAt(w, grid, biberbauCells(w, '1')[0]!)).toBe('eingang');
    expect(biberbauOrtAt(w, grid, biberbauCells(w, '2')[0]!)).toBe('tunnel');
    expect(biberbauOrtAt(w, grid, biberbauCells(w, '3')[0]!)).toBe('damm');
    expect(biberbauOrtAt(w, grid, biberbauCells(w, 'S')[0]!)).toBe('stockkammer');
    expect(biberbauOrtAt(w, grid, w.homes.biberbau.bed)).toBe('nische');
  });

  it('Dinge: der Eingang von innen, die Rampe hinab zu, das Blätterbett, die Röhre, die Stockkammer', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const parts = biberbauThings(w, grid);
    expect(parts.length).toBeGreaterThan(40);
    const area = FAR_SLOTS.biberbau.area;
    for (const [x, y] of parts) {
      expect(x).toBeGreaterThanOrEqual(area.x0);
      expect(x).toBeLessThanOrEqual(area.x1 + 1);
      expect(y).toBeGreaterThanOrEqual(area.y0);
      expect(y).toBeLessThanOrEqual(area.y1 + 1);
    }
    const near = (cx: number, cy: number, r: number) =>
      parts.some(([x, y, , pw, pd]) => x - r <= cx + 1 && x + pw + r >= cx && y - r <= cy + 1 && y + pd + r >= cy);
    for (const ch of ['T', 'U', 'B', 'S'])
      for (const [cx, cy] of biberbauCells(w, ch)) expect(near(cx, cy, 1), ch).toBe(true);
    for (const [cx, cy] of biberbauCells(w, HINTER.back)) expect(near(cx, cy, 1.1), 'h').toBe(true);
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    for (const c of [BIBERBAU_COLORS.leaf1, BIBERBAU_COLORS.daylight, BIBERBAU_COLORS.stick, BIBERBAU_COLORS.bark])
      expect(colors.has(c), c).toBe(true);
  });

  it('das Blätterbett: ein flaches Nest, nicht höher als die Wand, mit Moos am Kopfende', () => {
    const parts = blaetterbettParts(0, 0, 1);
    const top = Math.max(...parts.map((p) => p[2] + p[5]));
    expect(top).toBeLessThanOrEqual(1 + 1);
    expect(top).toBeGreaterThanOrEqual(1 + BLAETTERBETT.leaves);
    const moss = parts.filter((p) => p[6] === BIBERBAU_COLORS.moss);
    expect(moss.length).toBe(1);
    expect(moss[0]![1]).toBeLessThan(0.3); // am Kopfende im Norden
  });
});
