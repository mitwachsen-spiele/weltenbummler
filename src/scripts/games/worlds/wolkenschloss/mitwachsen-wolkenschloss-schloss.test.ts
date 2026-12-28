// Wolkenschloss, Schritt c „Zonen 2 und 3“ (#255 X5c, Plan docs/games/wolkenschloss.md): der Schlosshof und die zwei
// Türme gebaut, über das Tor `U` und die Wendeltreppe `V` zu Fuß erreichbar (die Treppe `W` in den Glockensaal bleibt
// bis Schritt d zu), das Himmelbett im Gästezimmer (Mond-Knopf, Schlaf, Aufwachen), das Aussehen je Raum (Mauern aus
// Wolkenstein je Raum getönt, Zinnen, keine Decke), die Dinge (Bogen über den offenen Übergängen, Simse, Stern im
// Boden des Sternenzimmers, Sternbild an der Wand der Kammer) und die Wesen mit ihren Antworten: die Pusteln (pusten
// sich in eine Form, wenn Jonas stehen bleibt), das kleine Aufzug-Wölkchen in der Torhalle, die Windharfe (klingt
// einmal, wenn er vorbeigeht) und das Sternbild (leuchtet, wenn er in der Mitte steht). Nur mit
// `tryInside('wolkenschloss')`; ohne Schalter prüft mitwachsen-wolkenschloss-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { Dir } from '../../../../lib/games/front';
import { blockers, crownedGrid, crownsOf } from '../../mitwachsen-inside-camera';
import { InsideEye } from '../../mitwachsen-inside-eye';
import { insideGrid } from '../../mitwachsen-inside-look';
import { stepsOnFoot } from '../../mitwachsen-inside-wesen';
import { placeMap, zoneOf } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { WOLKENSCHLOSS_PACK, WOLKEN_PACK } from '../../test-worlds';
import { WOLKENSCHLOSS_PLACE } from './mitwachsen-wolkenschloss';
import { BASE_H, MAUER_UP, WULST_UP, cellOf } from './mitwachsen-wolkenschloss-bau';
import {
  WOLKENSCHLOSS_LOOK,
  WOLKENSCHLOSS_NOTES,
  ortOf,
  wolkenschlossCells,
  wolkenschlossOrtAt,
  wolkenschlossThings,
  wolkenschlossWalls,
} from './mitwachsen-wolkenschloss-look';
import { HIMMELBETT_Z, himmelbettParts, tuermeKulisse } from './mitwachsen-wolkenschloss-schloss';
import { WOLKENSCHLOSS_COLORS as C } from './mitwachsen-wolkenschloss-teile';
import {
  HARFE_NAH,
  PUSTE_NAH,
  PUSTE_STEH,
  WOLKENSCHLOSS_ALLE_WESEN,
  WOLKENSCHLOSS_ARTEN,
  wolkenschlossWesenOf,
} from './mitwachsen-wolkenschloss-wesen';
import {
  PUSTEL_FORMEN,
  PUSTEL_RAND,
  formOf,
  growOf,
  harfeParts,
  pustelParts,
  sternGlow,
  sternbildParts,
  wolkenschlossWesenBodies,
  wolkenschlossWesenScore,
} from './mitwachsen-wolkenschloss-wesen-look';

beforeEach(() => tryInside('wolkenschloss'));
afterEach(() => tryInside('wolkenschloss', false));

const PACKS = [WOLKEN_PACK, WOLKENSCHLOSS_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
/** Ein Feld des Plans einer Zone auf der Karte */
const on = (w: World, floor: string, c: number, r: number): Point =>
  placeMap(w, 'wolkenschloss', WOLKENSCHLOSS_PLACE)!(floor, c, r);
const zone = (w: World, p: Point) => zoneOf(w, 'wolkenschloss', WOLKENSCHLOSS_PLACE, p);
const AT = { now: 0, frac: 0, reduced: false, lit: true };

/** Wach an Feld `p`, Stufe 4, das Aufzug-Wölkchen wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', late = false): State {
  const s = initialState(w, { openGates: ['eis', 'wolken'], packs: { innen: { wach: ['wolkenschloss'] } } }, 1, 4);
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
const wait = (w: World, s: State, n: number) => go(w, s, ...Array.from({ length: n }, (): Cmd => ({ type: 'tick' })));
const said = (events: readonly GameEvent[], who?: string) =>
  events.filter((e) => e.type === 'innenwesen' && (!who || e.who === who)) as Extract<
    GameEvent,
    { type: 'innenwesen' }
  >[];

describe('Bau: Schlosshof und Türme (#255 X5c)', () => {
  it('Mauern aus Wolkenstein im Schloss, der Wulst nur in den Wolkenwegen; ohne Decke', () => {
    expect(cellOf('#', 1, new Set(), 'schlosshof')).toMatchObject({ h: BASE_H + 1 + MAUER_UP, solid: true });
    expect(cellOf('#', 1, new Set(), 'wolkenwege').h).toBe(BASE_H + 1 + WULST_UP);
    expect(MAUER_UP).toBeGreaterThanOrEqual(2);
    expect(cellOf('B', 0, new Set(), 'schlosshof')).toMatchObject({ deco: 'bed', solid: true, h: BASE_H });
    const w = world();
    // die Mauer gleich neben dem Hof steht MAUER_UP über seinem Boden
    const hof = wolkenschlossCells(w, '5')[0]!;
    expect(zone(w, hof)).toBe('schlosshof');
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    for (const p of [wolkenschlossCells(w, 'p')[0]!, wolkenschlossCells(w, 'H')[0]!]) {
      expect(grid.cell(...p).wall).toBe(true);
      expect(w.cell(...p).h).toBeGreaterThanOrEqual(BASE_H + MAUER_UP);
    }
  });

  it('zu Fuß: Brücke → Tor → Hof → Wendeltreppe → Türme → (seit Schritt d) Treppe hinauf in den Glockensaal', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    // vom Tor der Wolkenwege in den Hof
    const u = wolkenschlossCells(w, 'U', 'wolkenwege')[0]!;
    const before = [u[0], u[1] + 1] as const;
    const up = go(w, at(w, before), { type: 'move', dir: 'n' });
    expect(zone(w, [up.s.player.x, up.s.player.y])).toBe('schlosshof');
    expect(up.events.some((e) => e.type === 'inside' && e.what === 'stair')).toBe(true);
    // vom Hof über die Wendeltreppe in die Türme
    const v = wolkenschlossCells(w, 'V', 'schlosshof')[0]!;
    const tower = go(w, at(w, [v[0] - 1, v[1]], 'e'), { type: 'move', dir: 'e' });
    expect(zone(w, [tower.s.player.x, tower.s.player.y])).toBe('tuerme');
    // jede offene Treppe führt auf einen Absatz in der anderen Zone, der begehbar ist
    for (const [k, s] of way.stairs) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      expect(zone(w, s.to)).not.toBe(zone(w, [x, y]));
      expect(w.cell(...s.to).solid).toBe(false);
    }
    // die Treppe `W` hinauf in den Glockensaal (seit Schritt d offen)
    const wc = wolkenschlossCells(w, 'W', 'tuerme')[0]!;
    const saal = go(w, at(w, [wc[0] - 1, wc[1]], 'e'), { type: 'move', dir: 'e' });
    expect(zone(w, [saal.s.player.x, saal.s.player.y])).toBe('glockensaal');
  });

  it('das Himmelbett: im Gästezimmer, höchstens 5 Schritte vom Absatz des Tors; Mond-Knopf aus den Türmen dorthin', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    const bed = w.homes.wolkenschloss.bed;
    expect(wolkenschlossOrtAt(w, insideGrid(w, way), [bed[0], bed[1] + 1])).toBe('gaeste');
    const tor = way.stairs.get(key(wolkenschlossCells(w, 'U', 'wolkenwege')[0]!))!.to;
    expect(Math.abs(tor[0] - bed[0]) + Math.abs(tor[1] - bed[1])).toBeLessThanOrEqual(6);
    const deep = wolkenschlossCells(w, '7')[0]!;
    const { s } = go(w, at(w, deep, 'n', true), { type: 'mond' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('wolkenschloss');
  });

  it('Raus aus Hof und Türmen: sofort draußen vor dem Aufzug-Wölkchen', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    for (const ch of ['5', '6', '7', 'C', 'D']) {
      const { s } = go(w, at(w, wolkenschlossCells(w, ch)[0]!), { type: 'raus' });
      expect(w.realm(s.player.x, s.player.y), ch).toBe('wolken');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });
});

describe('Die Pusteln (#255 X5c)', () => {
  const pusteln = (w: World) => wolkenschlossWesenOf(w).filter((b) => b.kind === 'pustel');
  /** Das Feld vor einer Pustel (in ihrer Blickrichtung) */
  const front = (w: World, i: number): Point => {
    const b = pusteln(w)[i]!;
    const d = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[b.dir] as [number, number];
    return [b.cells[0]![0] + d[0], b.cells[0]![1] + d[1]];
  };

  it('fünf auf den Simsen in der Mauer des Hofs, jede mit dem Blick auf Boden; keine rollt', () => {
    const w = world();
    const all = pusteln(w);
    expect(all).toHaveLength(5);
    const simse = new Set(wolkenschlossCells(w, 'p').map(key));
    all.forEach((b, i) => {
      expect(simse.has(key(b.cells[0]!))).toBe(true);
      expect(w.cell(...b.cells[0]!).solid).toBe(true);
      expect(w.cell(...front(w, i)).solid).toBe(false);
      expect(zone(w, b.cells[0]!)).toBe('schlosshof');
    });
    for (const b of wolkenschlossWesenOf(w)) expect(b.lane).toBeUndefined();
    expect(WOLKENSCHLOSS_ALLE_WESEN.filter((b) => b.kind === 'pustel')).toHaveLength(5);
  });

  it('bleibt Jonas vor einer stehen, pustet sie sich einmal in eine Form; lange Stehen bringt nichts mehr', () => {
    const w = world();
    const s0 = at(w, front(w, 0), 'w');
    const early = wait(w, s0, PUSTE_STEH - 1);
    expect(said(early.events, 'pustel')).toEqual([]);
    const { s, events } = wait(w, s0, 600); // eine Minute stillstehen
    const p = said(events, 'pustel');
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ act: 'antwort', x: pusteln(w)[0]!.cells[0]![0], y: pusteln(w)[0]!.cells[0]![1] });
    // ein Schritt und wieder stehen: noch einmal
    const moved = go(w, s, { type: 'move', dir: 'n' }, { type: 'move', dir: 's' }).s;
    expect(said(wait(w, moved, PUSTE_STEH + 2).events, 'pustel')).toHaveLength(1);
  });

  it('weiter weg als PUSTE_NAH: nichts; in den Sims gelaufen: sie antwortet', () => {
    const w = world();
    const far = wolkenschlossCells(w, '5')[0]!;
    expect(Math.min(...pusteln(w).map((b) => Math.abs(b.cells[0]![0] - far[0])))).toBeGreaterThan(PUSTE_NAH);
    expect(said(wait(w, at(w, far), 40).events)).toEqual([]);
    const bump = go(w, at(w, front(w, 0), 'w'), { type: 'move', dir: 'w' });
    expect(said(bump.events, 'pustel')).toHaveLength(1);
  });

  it('hinter einer Mauer nah über die Karte, aber weit zu Fuß: keine pustet (Review X5c: nie durch Wände)', () => {
    const w = world();
    const all = pusteln(w);
    const fronts = all.map((_, i) => front(w, i));
    const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    // Felder des Schlosses, die über die Karte höchstens PUSTE_NAH von einer Pustel liegen, zu Fuß aber weiter vom Feld
    // vor jeder Pustel (etwa im Gang zur Torhalle hinter der Westwand)
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const behind = grid.floors.filter(
      (p) =>
        w.realm(p[0], p[1]) === 'wolkenschloss' &&
        !w.cell(p[0], p[1]).solid &&
        all.some((b) => cheb(b.cells[0]!, p) <= PUSTE_NAH) &&
        fronts.every((f) => stepsOnFoot(w, 'wolkenschloss', p, f, PUSTE_NAH) === undefined),
    );
    expect(behind.length).toBeGreaterThan(0);
    for (const p of behind) expect(said(wait(w, at(w, p), PUSTE_STEH + 2).events, 'pustel'), key(p)).toEqual([]);
    // vor ihr dagegen, auch drei Schritte weg, pustet sie
    const [fx, fy] = fronts[0]!;
    const steps = (p: Point) => stepsOnFoot(w, 'wolkenschloss', p, [fx, fy], PUSTE_NAH);
    const three = grid.floors.find((p) => steps(p) === PUSTE_NAH)!;
    expect(said(wait(w, at(w, three), PUSTE_STEH + 2).events, 'pustel')).toHaveLength(1);
  });

  it('im Bild: schläft, bei der Antwort eine Form über ihr (wächst, hält, sinkt); still gleich ganz', () => {
    const w = world();
    const s = wait(w, at(w, front(w, 0), 'w'), PUSTE_STEH + 3).s;
    const body = wolkenschlossWesenBodies(s, w, AT).find((b) => b.id === 'innen:pustel-1')!;
    expect(body.key).toMatch(/^innen:pustel:(herz|stern|alpaka):/);
    const calm = wolkenschlossWesenBodies(s, w, { ...AT, reduced: true }).find((b) => b.id === 'innen:pustel-1')!;
    expect(calm.key).toMatch(/:1$/);
    const later = wait(w, s, WOLKENSCHLOSS_ARTEN.pustel.answer).s;
    expect(wolkenschlossWesenBodies(later, w, AT).find((b) => b.id === 'innen:pustel-1')!.key).toBe(
      'innen:pustel:schlaf:0',
    );
    expect(growOf(0, false)).toBe(0.25);
    expect(growOf(0.5, false)).toBe(1);
    expect(growOf(0.99, false)).toBe(0.25);
    expect(new Set([0, 7, 14].map((t) => formOf('pustel-1', t))).size).toBe(3);
    // die Form aus Würfeln über der Wolke, in ihrer Farbe, jeder Würfel mit lila Rand dahinter (Review X5c: nie weiß
    // auf der weißen Mauer); die Pustel selbst blaugrau, nicht weiß
    const hell = ['#ffffff', C.wall, C.wallTop, C.mauer, C.mauerTop, C.sims];
    for (const f of Object.keys(PUSTEL_FORMEN) as (keyof typeof PUSTEL_FORMEN)[]) {
      const parts = pustelParts('auf', f);
      const cubes = parts.filter((p) => p[6] === PUSTEL_FORMEN[f].color).length;
      expect(cubes).toBeGreaterThan(8);
      expect(parts.filter((p) => p[6] === PUSTEL_RAND)).toHaveLength(cubes);
      expect(hell).not.toContain(PUSTEL_FORMEN[f].color);
    }
    for (const p of pustelParts('zu')) expect(hell).not.toContain(p[6]);
  });

  it('von oben (2D) steht die Form groß über dem Sims, neben Jonas, und schaut zum Bild (Review X5c)', () => {
    const w = world();
    const s = wait(w, at(w, front(w, 0), 'w'), PUSTE_STEH + 3).s;
    const oben = wolkenschlossWesenBodies(s, w, { ...AT, plan: true });
    const body = oben.find((b) => b.id === 'innen:pustel-1')!;
    const form = oben.find((b) => b.id === 'innen:pustel-1:form')!;
    // die Pustel ohne Form, die Form als eigener Körper über ihrem Sims (nicht über dem Feld davor, dort steht Jonas),
    // nach Süden gedreht
    expect(body.parts.length).toBeLessThan(form.parts.length);
    expect(form.dir).toBe('s');
    const sims = pusteln(w)[0]!.cells[0]!;
    expect([Math.round(form.x), Math.round(form.y)]).toEqual([...sims]);
    expect(form.z).toBeGreaterThan(body.z);
    // größer als in 3D
    const wide = (parts: readonly (readonly number[])[]) =>
      Math.max(...parts.map((p) => p[1]! + p[4]!)) - Math.min(...parts.map((p) => p[1]!));
    const drei = wolkenschlossWesenBodies(s, w, AT).find((b) => b.id === 'innen:pustel-1')!;
    const formIn3d = drei.parts.filter((p) => p[2] >= 0.3);
    expect(wide(form.parts as unknown as number[][])).toBeGreaterThan(1.5 * wide(formIn3d as unknown as number[][]));
    expect(wolkenschlossWesenBodies(s, w, AT).some((b) => b.id.endsWith(':form'))).toBe(false);
  });
});

describe('Aufzug-Wölkchen in der Torhalle, Windharfe, Sternbild (#255 X5c)', () => {
  it('das kleine Aufzug-Wölkchen sitzt im Halt `q` in der Wand, lächelt still, wenn Jonas nah kommt; ohne Gold', () => {
    const w = world();
    const b = wolkenschlossWesenOf(w).find((x) => x.id === 'aufzug-hof')!;
    expect(b.cells.map(key).sort()).toEqual(wolkenschlossCells(w, 'q').map(key).sort());
    const way = w.insides!.get('wolkenschloss')!;
    const tor = way.stairs.get(key(wolkenschlossCells(w, 'U', 'wolkenwege')[0]!))!.to;
    const near = wait(w, at(w, [b.cells[0]![0], b.cells[0]![1] - 1]), 2);
    const nah = said(near.events, 'aufzug-klein');
    expect(nah).toHaveLength(1);
    expect(wolkenschlossWesenScore(nah[0]!)).toEqual([]);
    const body = wolkenschlossWesenBodies(near.s, w, AT).find((x) => x.id === 'innen:aufzug-hof')!;
    expect(body.key).toBe('innen:aufzug-klein:lacht');
    expect(body.parts.some((p) => p[6] === GOLD.top || p[7] === GOLD.top)).toBe(false);
    expect(zone(w, tor)).toBe('schlosshof');
  });

  it('die Windharfe klingt einmal, wenn Jonas an ihr vorbeigeht; dann still, bis er hineinläuft', () => {
    const w = world();
    const s0 = at(w, wolkenschlossCells(w, '7')[0]!);
    expect(said(wait(w, s0, 5).events, 'harfe')).toEqual([]);
    const { s, events } = go(w, s0, ...Array.from({ length: 3 }, (): Cmd => ({ type: 'move', dir: 'n' })));
    const after = wait(w, s, 2);
    expect(said([...events, ...after.events], 'harfe')).toEqual([expect.objectContaining({ act: 'nah' })]);
    expect(said(wait(w, after.s, 300).events, 'harfe')).toEqual([]);
    expect(HARFE_NAH).toBeGreaterThanOrEqual(3);
    // im Bild leuchten die Saiten, nacheinander; still alle zugleich
    const lit = wait(w, after.s, 1).s;
    const body = wolkenschlossWesenBodies(lit, w, AT).find((x) => x.id === 'innen:harfe')!;
    expect(body.key).not.toBe('innen:harfe:0');
    expect(wolkenschlossWesenBodies(lit, w, { ...AT, reduced: true }).find((x) => x.id === 'innen:harfe')!.key).toBe(
      'innen:harfe:7',
    );
    expect(harfeParts(7).filter((p) => p[6] === C.star)).toHaveLength(7);
    expect(harfeParts(0).filter((p) => p[6] === C.star)).toHaveLength(0);
  });

  it('das Sternbild leuchtet, wenn Jonas in die Mitte tritt, einmal je Hineintreten, und verblasst nach 6 s', () => {
    const w = world();
    const m = wolkenschlossCells(w, 'm');
    expect(m).toHaveLength(4);
    const south = Math.max(...m.map((p) => p[1]));
    const start: Point = [m[0]![0], south + 1];
    const into = go(w, at(w, start), { type: 'move', dir: 'n' }, { type: 'tick' }); // der Takt merkt das Hineintreten
    expect(said(into.events, 'sternbild')).toEqual([expect.objectContaining({ act: 'antwort' })]);
    // weiter in der Mitte: still
    const stay = go(w, into.s, { type: 'move', dir: 'n' }, { type: 'tick' }, { type: 'tick' });
    expect(said(stay.events, 'sternbild')).toEqual([]);
    const glow = wolkenschlossWesenBodies(into.s, w, AT).find((x) => x.id === 'innen:sternbild')!;
    expect(glow.key).toBe('innen:sternbild:4');
    const dim = wait(w, into.s, WOLKENSCHLOSS_ARTEN.sternbild.answer + 1).s;
    expect(wolkenschlossWesenBodies(dim, w, AT).find((x) => x.id === 'innen:sternbild')!.key).toBe('innen:sternbild:0');
    // hinaus und wieder hinein: noch einmal
    const again = go(
      w,
      dim,
      ...(['s', 'n'] as const).flatMap((dir): Cmd[] => [{ type: 'move', dir }, { type: 'tick' }]),
    );
    expect(said(again.events, 'sternbild')).toHaveLength(1);
    expect(sternGlow(0.9, false)).toBeLessThan(4);
    expect(sternGlow(0.9, true)).toBe(4);
    expect(sternbildParts(4).length).toBeGreaterThan(sternbildParts(0).length);
  });

  it('von oben (2D) liegt das Sternbild leuchtend auf dem Boden um die Mitte, im Bild um Jonas (Review X5c)', () => {
    const w = world();
    const m = wolkenschlossCells(w, 'm');
    const south = Math.max(...m.map((p) => p[1]));
    const into = go(w, at(w, [m[0]![0], south + 1]), { type: 'move', dir: 'n' }, { type: 'tick' });
    const oben = { ...AT, plan: true };
    const lit = wolkenschlossWesenBodies(into.s, w, oben).find((x) => x.id === 'innen:sternbild')!;
    const [mx, my] = [0, 1].map((i) => m.reduce((a, c) => a + c[i]!, 0) / m.length) as [number, number];
    expect([lit.x, lit.y]).toEqual([mx, my]); // über der Mitte der vier Felder, nicht 3,5 Felder davor
    expect(lit.aloft).toBeUndefined();
    expect(lit.parts.length).toBeGreaterThan(7);
    for (const p of lit.parts) {
      // je Teil höchstens 2 Felder von der Mitte und flach am Boden: von oben im Bild um Jonas
      expect(Math.max(Math.abs(p[0] + p[3] / 2), Math.abs(p[1] + p[4] / 2))).toBeLessThanOrEqual(2);
      expect(p[2] + p[5]).toBeLessThan(0.1);
    }
    // in 3D davor und hoch, wie bisher
    const hoch = wolkenschlossWesenBodies(into.s, w, AT).find((x) => x.id === 'innen:sternbild')!;
    expect(hoch.aloft).toBe(true);
    expect(Math.min(...hoch.parts.map((p) => p[2]))).toBeGreaterThan(2);
    // dunkel liegt von oben nichts auf dem Boden (die Platten des Sterns zeigen die Mitte)
    const dim = wait(w, into.s, WOLKENSCHLOSS_ARTEN.sternbild.answer + 1).s;
    expect(wolkenschlossWesenBodies(dim, w, oben).find((x) => x.id === 'innen:sternbild')!.parts).toEqual([]);
  });
});

describe('Töne von Hof und Türmen (#255 X5c)', () => {
  const ev = (who: string) => ({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' }) as never;
  const PENTA_C = [0, 2, 4, 7, 9];
  const inPenta = (hz: number) => {
    const semi = Math.round(12 * Math.log2(hz / 261.6256));
    return PENTA_C.includes(((semi % 12) + 12) % 12);
  };

  it('nur als Antwort, Sinus, leise, C-Pentatonik, höher als die Landungen in den Wolkenwegen (über A5)', () => {
    for (const who of ['pustel', 'harfe', 'sternbild']) {
      const t = wolkenschlossWesenScore(ev(who))!;
      expect(t.length).toBeGreaterThan(0);
      for (const [hz, , wave, gain, , delay] of t) {
        expect(wave).toBe('sine');
        expect(gain).toBeLessThanOrEqual(0.02);
        expect(inPenta(hz), `${who} ${hz}`).toBe(true);
        expect(delay).toBeLessThan(0.5);
      }
      expect(Math.max(...t.map((x) => x[0]))).toBeGreaterThan(880);
    }
    expect(wolkenschlossWesenScore(ev('aufzug-klein'))).toEqual([]);
  });
});

describe('Aussehen von Hof und Türmen (#255 X5c)', () => {
  it('Räume: Hof, Torhalle, Gästezimmer, Kissenkammer; rosa Turm, Wandelgang, lila Turm, Sternbild-Kammer', () => {
    expect(ortOf(20, 15, 'schlosshof')).toBe('hof');
    expect(ortOf(24, 31, 'schlosshof')).toBe('torhalle');
    expect(ortOf(14, 31, 'schlosshof')).toBe('gaeste');
    expect(ortOf(2, 24, 'schlosshof')).toBe('kissenkammer');
    expect(ortOf(8, 12, 'tuerme')).toBe('rosa');
    expect(ortOf(18, 9, 'tuerme')).toBe('wandelgang');
    expect(ortOf(26, 9, 'tuerme')).toBe('lila');
    expect(ortOf(8, 20, 'tuerme')).toBe('sternkammer');
    for (const o of ['hof', 'rosa', 'lila'] as const) expect(WOLKENSCHLOSS_NOTES[o].skin).toBe('platte3');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    expect(wolkenschlossOrtAt(w, grid, wolkenschlossCells(w, '5')[0]!)).toBe('hof');
    expect(wolkenschlossOrtAt(w, grid, wolkenschlossCells(w, '6')[0]!)).toBe('rosa');
    expect(wolkenschlossOrtAt(w, grid, wolkenschlossCells(w, '7')[0]!)).toBe('lila');
  });

  it('Mauern aus Wolkenstein je Raum getönt; der Wulst der Wolkenwege bleibt, wie er war', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const walls = wolkenschlossWalls(w, grid);
    expect(WOLKENSCHLOSS_LOOK.walls === wolkenschlossWalls).toBe(true);
    const nextTo = (p: Point) => [1, -1].map((d) => [p[0] + d, p[1]] as Point).find((q) => grid.cell(...q).wall);
    const sims = wolkenschlossCells(w, 'p')[0]!;
    expect(walls(...sims)).toMatchObject({ skin: 'sandstein', color: C.mauer });
    const harfe = wolkenschlossCells(w, 'H')[0]!;
    expect(walls(...harfe)).toMatchObject({ color: C.lila });
    const rosa = wolkenschlossCells(w, 'V', 'tuerme')[0]!;
    expect(walls(...nextTo(rosa)!)?.color).toBe(C.rosa);
    const wulst = wolkenschlossCells(w, 'T')[0]!;
    expect(walls(wulst[0], wulst[1] + 1)).toBeUndefined();
  });

  it('Gold im Schloss nirgends; das Himmelbett mit Pfosten und rosa Himmel auf dem Bett, offen nach oben', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const things = wolkenschlossThings(w, grid);
    const golds = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
    const castle = things.filter((p) => {
      const z = zone(w, [Math.floor(p[0] + p[3] / 2), Math.floor(p[1] + p[4] / 2)]);
      return z === 'schlosshof' || z === 'tuerme';
    });
    expect(castle.length).toBeGreaterThan(100);
    for (const p of castle) expect(golds.includes(p[6]) || golds.includes(p[7] ?? '')).toBe(false);
    const bed = w.homes.wolkenschloss.bed;
    const parts = himmelbettParts(bed[0], bed[1], w.cell(...bed).h);
    expect(parts.filter((p) => p[6] === C.canopy)).toHaveLength(4);
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeCloseTo(w.cell(...bed).h + HIMMELBETT_Z);
    for (const p of parts) expect(things).toContainEqual(p);
  });

  it('Kulissen nur in 3D: die Türme aus Hof und Wolkenwegen, das Schloss nur von den Wegen, nie in den Türmen', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const [schloss, tuerme] = WOLKENSCHLOSS_LOOK.backdrop!(w, grid);
    expect(tuerme!.parts).toEqual(tuermeKulisse(w, grid));
    for (const k of [schloss!, tuerme!]) expect(k.parts.length).toBeGreaterThan(0);
    // nicht unter den Dingen (die zeichnen 2D und 3D): von oben keine Kulisse (Review X5c)
    const things = new Set(wolkenschlossThings(w, grid).map((p) => JSON.stringify(p)));
    for (const k of [schloss!, tuerme!]) for (const p of k.parts) expect(things.has(JSON.stringify(p))).toBe(false);
    const byZone = (z: string) => grid.floors.filter((p) => zone(w, p) === z);
    for (const z of ['tuerme', 'schlosshof', 'wolkenwege']) expect(byZone(z).length, z).toBeGreaterThan(0);
    for (const p of byZone('tuerme')) expect([schloss!.seen(...p), tuerme!.seen(...p)], key(p)).toEqual([false, false]);
    for (const p of byZone('schlosshof'))
      expect([schloss!.seen(...p), tuerme!.seen(...p)], key(p)).toEqual([false, true]);
    for (const p of byZone('wolkenwege'))
      expect([schloss!.seen(...p), tuerme!.seen(...p)], key(p)).toEqual([true, true]);
  });

  it('über der Schulter steckt das Auge nie in einer Mauer, Zinne oder einem Ding: Gästezimmer, Absatz am Tor, überall', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const things = wolkenschlossThings(w, grid);
    expect(WOLKENSCHLOSS_LOOK.crowned).toBe(true);
    const cam = crownedGrid(grid.cell, crownsOf(grid.cell, things));
    const eyeOf = (p: Point, dir: Dir) =>
      new InsideEye().frame(cam, { x: p[0], y: p[1], z: w.cell(...p).h }, dir, 0, true, 'schulter').view.eye;
    const clear = (p: Point, dir: Dir) => {
      const [ex, ez, ey] = eyeOf(p, dir);
      const m = 0.05; // die Kamera sieht ein Stück vor sich (near), so weit bleibt sie von jeder Fläche
      const inPart = things.find(
        (q) =>
          ex > q[0] - m &&
          ex < q[0] + q[3] + m &&
          ey > q[1] - m &&
          ey < q[1] + q[4] + m &&
          ez > q[2] - m &&
          ez < q[2] + q[5] + m,
      );
      const c = grid.cell(Math.floor(ex), Math.floor(ey));
      return inPart
        ? `${key(p)} ${dir}: in ${inPart
            .slice(0, 6)
            .map((v) => (typeof v === 'number' ? v.toFixed(2) : ''))
            .join('/')}`
        : c.wall && ez <= c.h
          ? `${key(p)} ${dir}: in der Mauer`
          : '';
    };
    // im Gästezimmer mit dem Rücken zur Südwand (zwei Felder vor dem Bett, Blick zum Bett) und am Absatz des Tors
    const bed = w.homes.wolkenschloss.bed;
    const gaeste = grid.floors.filter(
      (p) => wolkenschlossOrtAt(w, grid, p) === 'gaeste' && grid.cell(p[0], p[1] + 1).wall,
    );
    expect(gaeste.length).toBeGreaterThan(0);
    const u = wolkenschlossCells(w, 'U', 'schlosshof');
    const landing = u.map(([x, y]) => [x, y - 1] as Point).filter((p) => !grid.cell(...p).wall);
    expect(landing.length).toBeGreaterThan(0);
    for (const p of [...gaeste, [bed[0], bed[1] + 2] as Point, ...landing]) {
      expect(clear(p, 'n')).toBe('');
      // was zwischen Auge und Figur (Füße bis Kopf) steht, ist Mauer: Sie fällt weg, auch die zweite Reihe
      // (`cutBehind`), so ist Jonas ganz zu sehen
      const eye = eyeOf(p, 'n');
      const z = w.cell(...p).h;
      for (const up of [0.05, 0.9]) {
        const on = blockers(cam, eye, [p[0] + 0.5, z + up, p[1] + 0.5]);
        expect(
          on.every(([x, y]) => grid.cell(x, y).wall),
          `${key(p)} ${up}`,
        ).toBe(true);
      }
    }
    expect(WOLKENSCHLOSS_LOOK.cutBehind).toBe(true);
    // überall in Hof und Türmen, in alle vier Richtungen
    const bad = grid.floors
      .filter((p) => zone(w, p) === 'schlosshof' || zone(w, p) === 'tuerme')
      .flatMap((p) => (['n', 'e', 's', 'w'] as const).map((d) => clear(p, d)))
      .filter(Boolean);
    expect(bad).toEqual([]);
  });

  it('über den offenen Übergängen ein Bogen, seit Schritt d auch über der Treppe in den Glockensaal; keine geschlossenen Flügel mehr', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const things = wolkenschlossThings(w, grid);
    const near = (cells: Point[]) => (p: (typeof things)[number]) =>
      cells.some(([x, y]) => p[0] >= x - 0.5 && p[0] <= x + 1.5 && p[1] >= y - 0.5 && p[1] <= y + 1.5);
    for (const ch of ['U', 'V', 'W']) {
      const cells = wolkenschlossCells(w, ch);
      expect(things.filter(near(cells)).filter((p) => p[2] + p[5] > w.cell(...cells[0]!).h + 2).length).toBeGreaterThan(
        0,
      );
    }
    const shut = things.filter(near(wolkenschlossCells(w, 'W'))).filter((p) => p[6] === C.gate);
    expect(shut).toHaveLength(0);
    // in jeder gebauten Zone ein Merkfeld des Plans auf der Karte
    expect(zone(w, on(w, 'tuerme', 8, 12))).toBe('tuerme');
  });
});
