// Wolkenschloss, Schritt b „Tür und Zone 1“ (#255 X5b, Plan docs/games/wolkenschloss.md): die Wolkenwege gebaut an der
// Stelle weit weg, Tür hinein und hinaus, Raus- und Mond-Knopf (seit Schritt c ins Himmelbett im Hof), der Sprung
// geradeaus über die zwei Lücken, die Pendel-Wölkchen, das Aufzug-Wölkchen an der Tür und das Aussehen. Nur mit
// `tryInside('wolkenschloss')`; ohne Schalter prüft mitwachsen-wolkenschloss-live.test.ts den Abdruck, die Tür draußen
// ebenso. Hof und Türme (Schritt c) prüft mitwachsen-wolkenschloss-schloss.test.ts.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { bandParts, floorParts, insideGrid, lanternSpots } from '../../mitwachsen-inside-look';
import { INSIDE_FADE } from '../../mitwachsen-inside-rules';
import { planArea, stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import { ownSeat, seatOf } from '../../mitwachsen-ride-view';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { WOLKENSCHLOSS_PACK, WOLKEN_PACK } from '../../test-worlds';
import { HIMMEL, WALK, WOLKENSCHLOSS_STAIRS } from './mitwachsen-wolkenschloss';
import { BASE_H, SKY, SKY_H, WOLKENSCHLOSS_BUILT, WULST, WULST_UP, cellOf } from './mitwachsen-wolkenschloss-bau';
import {
  WOLKENSCHLOSS_COLORS,
  WOLKENSCHLOSS_LOOK,
  ortOf,
  wolkenschlossCells,
  wolkenschlossNotes,
  wolkenschlossOrtAt,
  wolkenschlossThings,
} from './mitwachsen-wolkenschloss-look';
import { PENDEL_TAKTE, SPRUNG_TAKTE, holding, hopOf, lueckenOf, spanOf } from './mitwachsen-wolkenschloss-sprung';
import {
  LANDUNG_HZ,
  SPRUNG_BOGEN,
  SPRUNG_KAMERA,
  pendelAt,
  sprungAt,
  sprungBodies,
  sprungCam,
  sprungScore,
} from './mitwachsen-wolkenschloss-sprung-look';
import { WOLKENSCHLOSS_ARTEN, wolkenschlossWesenOf } from './mitwachsen-wolkenschloss-wesen';
import { lachtNow, wolkenschlossWesenBodies, wolkenschlossWesenScore } from './mitwachsen-wolkenschloss-wesen-look';

beforeEach(() => tryInside('wolkenschloss'));
afterEach(() => tryInside('wolkenschloss', false));

const PACKS = [WOLKEN_PACK, WOLKENSCHLOSS_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};

/** Wach an Feld `p`, Stufe 4, das Aufzug-Wölkchen wach; `late`: Abend nach der Medienzeit */
function at(
  w: World,
  p: readonly [number, number],
  late = false,
  wach = true,
  dir: State['player']['dir'] = 'n',
): State {
  const packs = wach ? { innen: { wach: ['wolkenschloss'] } } : {};
  const s = initialState(w, { openGates: ['eis', 'wolken'], packs }, 1, 4);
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
/** `n` Takte warten (wie die Spielseite alle 100 ms) */
const wait = (w: World, s: State, n: number) => go(w, s, ...Array.from({ length: n }, (): Cmd => ({ type: 'tick' })));
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const AT = { now: 0, frac: 0, reduced: false, lit: true };

describe('Bau: die Wolkenwege an der Stelle weit weg (#255 X5b)', () => {
  it.each([1, 42, 96, 7])(
    'Seed %i: nur Felder des Platzes; seit Schritt c das Himmelbett drinnen, darin das Zuhause',
    (seed) => {
      const w = world(seed);
      expect(w.worlds).toContain('wolkenschloss');
      const area = FAR_SLOTS.wolkenschloss.area;
      const way = w.insides!.get('wolkenschloss')!;
      const inSlot = ([x, y]: readonly [number, number]) =>
        x >= area.x0 && x <= area.x1 && y >= area.y0 && y <= area.y1;
      for (const p of [...way.inner, ...way.landing, w.homes.wolkenschloss.bed]) {
        expect(inSlot(p), key(p)).toBe(true);
        expect(w.realm(...p)).toBe('wolkenschloss');
      }
      expect(w.cell(...w.homes.wolkenschloss.bed)).toMatchObject({ deco: 'bed', solid: true });
      expect(w.homes.wolkenschloss.bed).not.toEqual(w.homes.wolken.bed);
      expect(way.inward).toBe('n');
      expect(way.stairs.size).toBe(12); // Tor `U`, Wendeltreppe `V` und seit Schritt d die Treppe `W`, je zwei Felder auf beiden Seiten
    },
  );

  it('gebaut sind alle vier Zonen (seit Schritt d der Glockensaal); Tor, Wendeltreppe und Treppe in den Saal offen', () => {
    expect(WOLKENSCHLOSS_BUILT.map((f) => f.id)).toEqual(['wolkenwege', 'schlosshof', 'tuerme', 'glockensaal']);
    expect(stairsBuilt(WOLKENSCHLOSS_STAIRS, WOLKENSCHLOSS_BUILT).map((s) => s.ch)).toEqual(['U', 'V', 'W']);
    expect([...stairsClosed(WOLKENSCHLOSS_STAIRS, WOLKENSCHLOSS_BUILT)]).toEqual([]);
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid);
    const walk = (ch: string) => WALK.has(ch) && ch !== 'B';
    expect(open).toHaveLength(WOLKENSCHLOSS_BUILT.reduce((n, f) => n + planArea(f, walk), 0));
    for (const p of wolkenschlossCells(w, 'W'))
      expect(w.cell(...p)).toMatchObject({ solid: false, region: 'wolkenschloss' });
    for (const p of wolkenschlossCells(w, 'U')) expect(w.cell(...p).solid).toBe(false);
  });

  it('Felder: Wolke auf ihrer Höhe, der Wulst eine halbe Stufe höher, der Himmel fest und tief unten (der Dunst)', () => {
    expect(cellOf('.', 0)).toMatchObject({ h: BASE_H, ground: 'cloud', solid: false, region: 'wolkenschloss' });
    expect(cellOf('4', 1).h).toBe(BASE_H + 1);
    expect(cellOf('#', 1)).toMatchObject({ h: BASE_H + 1 + WULST_UP, solid: true, region: 'border' });
    expect(WULST_UP).toBeLessThan(1); // niedrig: man sieht über ihn hinweg
    expect(cellOf('#', 0)).toEqual(WULST);
    expect(cellOf(HIMMEL, 0)).toEqual(SKY);
    expect(SKY).toMatchObject({ solid: true, region: 'wolkenschloss' });
    expect(SKY_H).toBeLessThan(BASE_H);
  });

  it('der Himmel gehört zum Boden des Bilds (die Kamera sieht über ihn hinweg), der Wulst ist Wand', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const sky = grid.floors.filter(([x, y]) => w.cell(x, y).h === SKY_H);
    expect(sky.length).toBeGreaterThan(100);
    for (const p of sky.slice(0, 20)) expect(wolkenschlossOrtAt(w, grid, p)).toMatch(/dunst|fern/);
  });
});

describe('Hinein und hinaus (#255 X5b)', () => {
  it('vom Boden der Kuschelwolke gegen das wache Wölkchen: hinein, abgesetzt vor `T`, Blick zu den Wegen', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    const into = { n: 's', s: 'n', e: 'w', w: 'e' }[way.outward] as State['player']['dir'];
    const { s, events } = go(w, at(w, way.porch[0]!), { type: 'move', dir: into });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'in', region: 'wolkenschloss' });
    expect([s.player.x, s.player.y]).toEqual([...way.landing[0]!]);
    expect(s.player.dir).toBe('n');
  });

  it('schlafendes Wölkchen: sanft anstoßen, draußen bleiben', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    const into = { n: 's', s: 'n', e: 'w', w: 'e' }[way.outward] as State['player']['dir'];
    const { s, events } = go(w, at(w, way.porch[0]!, false, false), { type: 'move', dir: into });
    expect(events.some((e) => e.type === 'inside')).toBe(false);
    expect([s.player.x, s.player.y]).toEqual([...way.porch[0]!]);
  });

  it('Raus aus jedem Feld: sofort draußen vor dem Wölkchen, auf der Kuschelwolke', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    const grid = insideGrid(w, way);
    for (const p of grid.floors.filter(([x, y]) => !w.cell(x, y).solid).filter((_, i) => i % 19 === 0)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('wolken');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });

  it('Raus geht auch mitten im Sprung', () => {
    const w = world();
    const l = lueckenOf(w).find((x) => x.kind === 'sprung')!;
    const jumped = go(w, at(w, l.sides[0].cells[0]!), { type: 'move', dir: l.sides[0].dir }).s;
    expect(holding(jumped)).toBe(true);
    const { s } = go(w, jumped, { type: 'raus' });
    expect(w.realm(s.player.x, s.player.y)).toBe('wolken');
  });

  it('zu Fuß hinaus: auf `T` treten, das Wölkchen fährt hinab', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    const { s, events } = go(w, at(w, way.landing[0]!, false, true, 's'), { type: 'move', dir: 's' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'out' });
    expect(w.realm(s.player.x, s.player.y)).toBe('wolken');
  });

  it('Mond-Knopf am Abend: seit Schritt c ins Himmelbett im Hof, auch aus den Wolkenwegen; nicht tagsüber', () => {
    const w = world();
    const deep = wolkenschlossCells(w, '3')[0]!;
    expect(go(w, at(w, deep), { type: 'mond' }).s.sleeping).toBe(false);
    const { s } = go(w, at(w, deep, true), { type: 'mond' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.wolkenschloss.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
  });
});

describe('Sprung und Pendel-Wölkchen (#255 X5b)', () => {
  it('zwei Lücken mit Hüpfkante, zwei mit Pendel-Wölkchen; jede Seite zwei Felder, Ziel gegenüber in derselben Reihe', () => {
    const w = world();
    const all = lueckenOf(w);
    expect(all.map((l) => l.kind)).toEqual(['sprung', 'sprung', 'pendel', 'pendel']);
    for (const l of all) {
      const [a, b] = l.sides;
      expect(a.cells).toHaveLength(2);
      expect(b.cells).toHaveLength(2);
      a.cells.forEach((p, i) => {
        const q = b.cells[i]!;
        // geradeaus: dieselbe Spalte (oder Zeile), drei Felder weiter, dazwischen nur Himmel
        expect(p[0] === q[0] || p[1] === q[1]).toBe(true);
        expect(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])).toBe(3);
        const mid = [(p[0] * 2 + q[0]) / 3, (p[1] * 2 + q[1]) / 3] as [number, number];
        expect(w.cell(...mid)).toMatchObject(SKY);
        expect(w.cell(...p).solid).toBe(false);
        expect(w.cell(...q).solid).toBe(false);
      });
      expect(a.dir).toBe({ n: 's', s: 'n', e: 'w', w: 'e' }[b.dir]);
    }
  });

  it('auf der Kante geradeaus: drüben; dabei hält der Bogen die Figur 0,7 s fest, die Landung klingt', () => {
    const w = world();
    const l = lueckenOf(w).find((x) => x.kind === 'sprung' && x.n === 0)!;
    const from = l.sides[0].cells[1]!;
    const to = l.sides[1].cells[1]!;
    const { s, events } = go(w, at(w, from), { type: 'move', dir: l.sides[0].dir });
    expect([s.player.x, s.player.y]).toEqual([...to]);
    expect(s.player.dir).toBe(l.sides[0].dir);
    const said = events.filter((e) => e.type === 'innenwesen');
    const up = { type: 'innenwesen', x: to[0], y: to[1], who: 'huepf-0', act: 'antwort', fade: INSIDE_FADE.stair };
    expect(said).toEqual([up]);
    // jeder Druck wartet, bis sie gelandet ist; die Landung meldet sich erst dann, einmal, und der Hüpfer ist weg
    const held = go(w, s, { type: 'move', dir: 'e' }).s;
    expect([held.player.x, held.player.y]).toEqual([...to]);
    const almost = wait(w, s, SPRUNG_TAKTE - 1);
    expect(almost.events.some((e) => e.type === 'innenwesen')).toBe(false);
    const { s: later, events: landed } = wait(w, s, SPRUNG_TAKTE + 3);
    expect(landed.filter((e) => e.type === 'innenwesen')).toEqual([{ ...up, who: 'landung-0', fade: undefined }]);
    expect(holding(later)).toBe(false);
    expect(hopOf(later.packs)).toBeUndefined();
    // zurück: umdrehen (Wendepfeil) und wieder geradeaus
    const back = go(w, later, { type: 'move', dir: l.sides[1].dir }).s;
    expect([back.player.x, back.player.y]).toEqual([...from]);
  });

  it('nicht geradeaus, angetippt oder nur gedreht: kein Sprung; ohne Kante passiert nichts', () => {
    const w = world();
    const l = lueckenOf(w).find((x) => x.kind === 'sprung')!;
    const from = l.sides[0].cells[0]!;
    expect(
      go(w, at(w, from), { type: 'move', dir: l.sides[0].dir, turn: true }).events.some((e) => e.type === 'innenwesen'),
    ).toBe(false);
    expect(go(w, at(w, from), { type: 'move', dir: l.sides[0].dir, tap: true }).s.packs.wolkenschloss).toBeUndefined();
    // vom Feld neben der Kante (Wulst oder Weg) in Richtung Himmel: Der Himmel ist fest, sie bleibt stehen
    const way = w.insides!.get('wolkenschloss')!;
    const { s } = go(w, at(w, way.landing[0]!), { type: 'move', dir: 'w' }, { type: 'move', dir: 'w' });
    expect(w.realm(s.player.x, s.player.y)).toBe('wolkenschloss');
    expect(w.cell(s.player.x, s.player.y).solid).toBe(false);
  });

  it('die zweite Lücke klingt einen Ton höher; das Abheben ist still, die Landung klingt gleich, wenn sie kommt', () => {
    expect(LANDUNG_HZ[1]).toBeGreaterThan(LANDUNG_HZ[0]);
    const ev = (who: string) => ({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' }) as never;
    expect(sprungScore(ev('huepf-0'))).toEqual([]);
    const a = sprungScore(ev('landung-0'))!;
    const b = sprungScore(ev('landung-1'))!;
    expect(b[1]![0]).toBeGreaterThan(a[1]![0]);
    // leise, weich, sofort (nichts ist für später eingeplant: wer hinausgeht, hört nichts mehr)
    for (const t of [...a, ...b, ...sprungScore(ev('pendel'))!, ...sprungScore(ev('pendel-ab'))!]) {
      expect(t[2]).toBe('sine');
      expect(t[3]).toBeLessThanOrEqual(0.03);
      expect(t[5]).toBeLessThan(0.1);
    }
  });

  it('Raus mitten im Pendel-Wölkchen: keine Landung klingt mehr, der Hüpfer ist weg', () => {
    const w = world();
    const l = lueckenOf(w).find((x) => x.kind === 'pendel')!;
    const s = go(w, at(w, l.sides[0].cells[0]!), { type: 'move', dir: l.sides[0].dir }).s;
    const mid = wait(w, s, PENDEL_TAKTE.come + 4).s;
    const { s: out, events } = go(w, mid, { type: 'raus' });
    expect(w.realm(out.player.x, out.player.y)).toBe('wolken');
    expect(hopOf(out.packs)).toBeUndefined();
    const after = wait(w, out, spanOf('pendel') + 5);
    const said = [...events, ...after.events].filter((e) => e.type === 'innenwesen');
    expect(said).toEqual([]);
  });

  it('Pendel-Wölkchen: vom Halt geradeaus hinüber, langsam (viel länger als ein Sprung)', () => {
    const w = world();
    const l = lueckenOf(w).find((x) => x.kind === 'pendel' && x.n === 0)!;
    const from = l.sides[0].cells[0]!;
    const to = l.sides[1].cells[0]!;
    const { s, events } = go(w, at(w, from), { type: 'move', dir: l.sides[0].dir });
    expect([s.player.x, s.player.y]).toEqual([...to]);
    expect(events.filter((e) => e.type === 'innenwesen').map((e) => (e as { who: string }).who)).toEqual(['pendel']);
    expect(holding(wait(w, s, SPRUNG_TAKTE + 1).s)).toBe(true);
    const landed = wait(w, s, PENDEL_TAKTE.come + PENDEL_TAKTE.ride);
    expect(holding(landed.s)).toBe(false);
    expect(landed.events.filter((e) => e.type === 'innenwesen').map((e) => (e as { who: string }).who)).toEqual([
      'pendel-ab',
    ]);
    expect(hopOf(s.packs)).toMatchObject({ kind: 'pendel', from, to });
    // das Wölkchen schwebt noch zurück (nur Bild), dann ist der Hüpfer weg, ohne zweite Landung
    expect(hopOf(landed.s.packs)).toMatchObject({ landed: true });
    const back = wait(w, landed.s, PENDEL_TAKTE.back);
    expect(hopOf(back.s.packs)).toBeUndefined();
    expect(back.events.some((e) => e.type === 'innenwesen' && e.who === 'pendel-ab')).toBe(false);
  });

  it('ein Hüpfer aus einem früheren Laden (Takt nach dem jetzigen) hält nicht fest', () => {
    const w = world();
    const l = lueckenOf(w).find((x) => x.kind === 'sprung')!;
    const s = go(w, { ...at(w, l.sides[0].cells[0]!), tick: 500 }, { type: 'move', dir: l.sides[0].dir }).s;
    expect(holding({ ...s, tick: 3 })).toBe(false);
  });

  it.each(['sprung', 'pendel'] as const)(
    'ein %s aus einem früheren Laden: auch wenn der Takt ihn einholt, hält er nicht fest und trägt nicht',
    (kind) => {
      const w = world();
      const l = lueckenOf(w).find((x) => x.kind === kind)!;
      const saved = go(w, { ...at(w, l.sides[0].cells[0]!), tick: 50 }, { type: 'move', dir: l.sides[0].dir }).s;
      expect(hopOf(saved.packs)).toMatchObject({ at: 50 });
      // neu geladen: der Takt beginnt bei 0, der Hüpfer liegt noch im Spielstand
      let s: State = { ...saved, tick: 0 };
      const said: GameEvent[] = [];
      for (let t = 1; t <= 62; t++) {
        const r = wait(w, s, 1);
        s = r.s;
        said.push(...r.events);
        if (s.tick >= 50) {
          expect(holding(s), `Takt ${s.tick}`).toBe(false);
          expect(sprungBodies(s, w, AT).some((b) => b.id === 'innen:sprung')).toBe(false);
        }
      }
      expect(hopOf(s.packs)).toBeUndefined();
      expect(said.some((e) => e.type === 'innenwesen' && /^(landung|pendel)/.test(e.who))).toBe(false);
    },
  );
});

describe('Sprung im Bild (#255 X5b)', () => {
  it('der Bogen: geradeaus, in der Mitte am höchsten, Anfang und Ende auf dem Boden', () => {
    expect(sprungAt([0, 0], [0, -3], 2, 2, 0)).toEqual({ x: 0, y: 0, z: 2 });
    expect(sprungAt([0, 0], [0, -3], 2, 2, 1)).toEqual({ x: 0, y: -3, z: 2 });
    expect(sprungAt([0, 0], [0, -3], 2, 2, 0.5).z).toBeCloseTo(2 + SPRUNG_BOGEN);
  });

  it('die Sprung-Kamera: vom geraden Weg aus, steigt sanft und stetig auf ein Feld hoch und ein Feld zurück', () => {
    let last = { lift: -1, back: -1 };
    for (let i = 0; i <= 20; i++) {
      const c = sprungCam(2, 3, i / 20);
      expect(c.floor).toBeCloseTo(2 + i / 20); // der gerade Weg, nie der Bogen
      expect(c.lift).toBeGreaterThanOrEqual(last.lift);
      expect(c.back).toBeGreaterThanOrEqual(last.back);
      expect(c.lift - Math.max(0, last.lift)).toBeLessThanOrEqual(0.16); // sanft: kein Satz von Bild zu Bild
      last = c;
    }
    expect(sprungCam(2, 2, 0)).toEqual({ floor: 2, lift: 0, back: 0 });
    expect(sprungCam(2, 2, 1)).toMatchObject({ lift: SPRUNG_KAMERA.lift, back: SPRUNG_KAMERA.back });
    expect(SPRUNG_KAMERA.lift).toBeCloseTo(1);
    expect(SPRUNG_KAMERA.back).toBeCloseTo(1);
  });

  it('während des Bogens trägt ein unsichtbarer Körper die Figur (ohne Fahrt), danach nicht; reduziert: kein Bogen', () => {
    const w = world();
    const l = lueckenOf(w).find((x) => x.kind === 'sprung')!;
    const s = go(w, at(w, l.sides[0].cells[0]!), { type: 'move', dir: l.sides[0].dir }).s;
    const mid = sprungBodies({ ...s, tick: s.tick + 3 }, w, { ...AT, frac: 0.5 });
    const seat = seatOf(ownSeat(mid, undefined))!;
    expect(seat).toMatchObject({ id: 'innen:sprung', carry: true, parts: [] });
    expect(seat.cam).toEqual(sprungCam(w.cell(...l.sides[0].cells[0]!).h, w.cell(s.player.x, s.player.y).h, 3.5 / 7));
    expect(seat.z).toBeGreaterThan(w.cell(s.player.x, s.player.y).h);
    expect(seatOf(sprungBodies({ ...s, tick: s.tick + SPRUNG_TAKTE }, w, AT))).toBeUndefined();
    expect(seatOf(sprungBodies({ ...s, tick: s.tick + 3 }, w, { ...AT, reduced: true }))).toBeUndefined();
  });

  it('Pendel-Wölkchen: warten in der Mitte ihrer Lücke, mit goldenem Rand (dort steigt man auf)', () => {
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    const bodies = sprungBodies(at(w, way.landing[0]!), w, AT);
    const pendel = bodies.filter((b) => b.id.startsWith('innen:pendel:'));
    expect(pendel).toHaveLength(2);
    for (const b of pendel) expect(b.parts.some((p) => p[7] === GOLD.top)).toBe(true);
    // draußen gibt es sie nicht
    expect(sprungBodies(at(w, w.homes.wolken.bed), w, AT)).toEqual([]);
  });

  it('pendelAt: erst kommt das Wölkchen, dann trägt es, am Ende ohne Sitz', () => {
    const hop = { from: [0, 0] as [number, number], to: [0, -3] as [number, number] };
    const start = pendelAt(hop, [0, -1.5], 2, 2, 0);
    expect(start.seat).toMatchObject({ x: 0, y: 0 });
    const ride = pendelAt(hop, [0, -1.5], 2, 2, PENDEL_TAKTE.come + PENDEL_TAKTE.ride / 2);
    expect(ride.seat!.y).toBeCloseTo(-1.5);
    expect(ride.cloud.z).toBeLessThan(ride.seat!.z);
    expect(pendelAt(hop, [0, -1.5], 2, 2, PENDEL_TAKTE.come + PENDEL_TAKTE.ride + 1).seat).toBeUndefined();
  });
});

describe('Das Aufzug-Wölkchen an der Tür, das erste Wesen (#255 X5b)', () => {
  it('sitzt im Wulst gleich hinter `T` (zwei Felder), steht nie im Weg, lächelt einmal, wenn Jonas nah kommt', () => {
    const w = world();
    const [b] = wolkenschlossWesenOf(w);
    expect(b).toMatchObject({ id: 'aufzug-tuer', kind: 'aufzug', dir: 'n' });
    expect(b!.cells).toHaveLength(2);
    for (const p of b!.cells) expect(w.cell(...p).solid).toBe(true);
    const doors = new Set(wolkenschlossCells(w, 'T').map(key));
    for (const p of b!.cells) expect(doors.has(key([p[0], p[1] - 1]))).toBe(true);
    expect(WOLKENSCHLOSS_ARTEN.aufzug.near).toBeGreaterThan(0);
    // nah: Hineingekommen meldet es sich einmal (still), das Bild lächelt
    const way = w.insides!.get('wolkenschloss')!;
    const { s, events } = wait(w, at(w, way.landing[0]!), 2);
    const nah = events.filter((e) => e.type === 'innenwesen');
    expect(nah).toHaveLength(1);
    expect(wolkenschlossWesenScore(nah[0] as never)).toEqual([]);
    const tuer = (at: typeof AT) => wolkenschlossWesenBodies(s, w, at).find((x) => x.id === 'innen:aufzug-tuer');
    expect(tuer(AT)!.key).toBe('innen:aufzug:lacht');
    expect(lachtNow({ near: s.tick }, s.tick + WOLKENSCHLOSS_ARTEN.aufzug.answer)).toBe(false);
    expect(tuer({ ...AT, reduced: true })!.key).toBe('innen:aufzug:wach');
  });
});

describe('Aussehen der Wolkenwege (#255 X5b)', () => {
  it('hell: kein Dunkel, keine Laternen, kein Band, offener Himmel', () => {
    expect(WOLKENSCHLOSS_LOOK.top).toBeUndefined();
    expect(WOLKENSCHLOSS_LOOK.lanternGap).toBe(0);
    expect(WOLKENSCHLOSS_LOOK.open).toBe(WOLKENSCHLOSS_COLORS.sky);
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    expect(lanternSpots(grid, WOLKENSCHLOSS_LOOK.lanternGap, [grid.floors[0]!])).toEqual([]);
    expect(bandParts(grid, WOLKENSCHLOSS_LOOK)).toEqual([]);
    expect(WOLKENSCHLOSS_LOOK.lift!(w, 0, 0)).toBe(1);
  });

  it('Stücke: Brücke in Regenbogenstreifen, Kissengarten, die breite Wolke an der Tür, Dunst', () => {
    expect(ortOf(13, 3)).toMatch(/^bruecke-/);
    expect(new Set([12, 13, 14, 15].map((c) => ortOf(c, 3))).size).toBe(4);
    expect(ortOf(23, 13)).toBe('garten');
    expect(ortOf(13, 25)).toBe('wolke');
    expect(ortOf(13, 14)).toBe('weg');
    expect(ortOf(13, 9)).toBe('dunst');
    expect(ortOf(1, 9)).toBe('fern');
  });

  it('der Dunst ohne feines Muster (er kostete in 3D die meiste Zeit), die Wege mit', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const parts = floorParts(grid, WOLKENSCHLOSS_LOOK, true, wolkenschlossNotes(w, grid));
    const at = (p: (typeof parts)[number]) => wolkenschlossOrtAt(w, grid, [p[0], p[1]]);
    const haze = parts.filter((p) => /dunst|fern/.test(at(p) ?? ''));
    const ways = parts.filter((p) => /wolke|weg|garten|bruecke/.test(at(p) ?? ''));
    expect(haze.length).toBeGreaterThan(ways.length);
    for (const p of haze) expect(p[9]).toBeUndefined();
    for (const p of ways) expect(p[9]).toMatchObject({ skin: 'schnee' });
  });

  it('Gold nur an den Hüpfkanten und (seit Schritt d) am Saum der Kissen unter den Glocken (Aktion); die Halte der Pendel-Wölkchen ohne Gold', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const things = wolkenschlossThings(w, grid);
    const gold = things.filter((p) => GOLDS.includes(p[6]) || GOLDS.includes(p[7] ?? ''));
    const kanten = new Set([...wolkenschlossCells(w, 'k'), ...wolkenschlossCells(w, 'g')].map(key));
    expect(gold.length).toBeGreaterThan(0);
    for (const p of gold) expect(kanten.has(key([Math.floor(p[0] + 0.01), Math.floor(p[1] + 0.01)]))).toBe(true);
  });
});
