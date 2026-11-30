// Wolkenschafe bauen und Sternchen 1–9 (#35, Nachtrag in docs/games/wolkenwelt.md): je Seed drei Wolkenhaufen auf der
// Hüpfwolke (fest, erreichbar, niemand wohnt darin) und neun Sternchen auf der Sternwolke (begehbar, fern der Halte der
// Trage-Wölkchen, von dort zu Fuß erreichbar); alte Spielstände ohne Eintrag: lauter Haufen; dreimal hineinlaufen baut
// ein Wolkenschaf (gespeichert in `packs.wolken.schafe`), danach blökt es; ein Sternchen klingt beim Betreten mit seiner
// Zahl, nichts wird gespeichert; beide als Sehenswürdigkeiten (die erste Brücke bleibt erstes Ziel, seit U5 B, die Sternchen locken erst
// auf der Sternwolke); Bild (fein, im Feld, kein Gold, Ziffern als einzige Schrift; in 3D neu gebaut) und Töne.
// Reine Regeln über `step` mit der Wolkenwelt, mit eingeschaltetem Schalter.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { DIGITS } from '../../../../data/games/mitwachsen-digits';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { SADDLE_GOLD } from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import { WOLKEN, WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { goalsOf, SIGHT_OF, sightsOf, type Sight } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor } from '../../test-worlds';
import { ferryRoute, wolkenField } from './mitwachsen-ferry';
import { FLOCK_SIGHTS, heapsIn, onStarCloud, starsIn } from './mitwachsen-schafe';
import {
  BLEAT,
  BLEAT_EVERY,
  bleatAmbient,
  heapDeco,
  heapStamp,
  sheepBoxes,
  sheepScore,
  starBodies,
  starBoxes,
  starScore,
} from './mitwachsen-schafe-look';
import { SHEEP, heapAt, heapsOf, withBett, withHeap, withLit } from './mitwachsen-wolken-save';

const RULES = [WOLKEN_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, WOLKEN_PACK]);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

function run(s: State, w: World, cmds: readonly Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach in der Wolkenwelt (Tor offen), mit Spielstand `packs` */
function awake(w: World, packs: Record<string, unknown> = {}): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs, position: [...w.homes.wolken.bed] });
  return run(s0, w, [{ type: 'move', dir: 's' }, TICK, TICK, TICK]).s;
}

/** Die Figur auf einem begehbaren Nachbarfeld von `p`, zu ihm schauend (Tiere dort gehen aus dem Weg) */
function beside(s: State, w: World, p: Point, ok: (q: Point) => boolean = () => true): { s: State; dir: Dir } {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const q: Point = [p[0] - dx, p[1] - dy];
    if (standHeight(w, s.openGates, ...q) === null || !ok(q)) continue;
    const animals = s.animals.filter((a) => a.aloft || a.x !== q[0] || a.y !== q[1]);
    return { s: { ...s, animals, player: { x: q[0], y: q[1], dir } }, dir };
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

describe('Wolkenhaufen und Sternchen: Lage', () => {
  /** Fehler der Wolkenhaufen einer Welt */
  function heapFaults(w: World): string[] {
    const at = wolkenField(w)!;
    const bad: string[] = [];
    const foot = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
    const heaps = heapsIn(w);
    const ns = heaps.map((h) => h.n).sort();
    if (ns.join() !== '0,1,2') bad.push(`Haufen ${ns.join()}`);
    const { huepf } = WOLKEN.isles;
    const hmid = at(...huepf.at);
    for (const h of heaps) {
      const c = w.cell(...h.at);
      if (!c.solid || c.ground !== 'cloud' || c.h !== huepf.h || c.region !== 'wolken')
        bad.push(`Haufen ${h.n}: ${c.ground}`);
      if (Math.hypot(h.at[0] - hmid[0], h.at[1] - hmid[1]) >= huepf.r - 1)
        bad.push(`Haufen ${h.n}: nicht auf der Insel`);
      if (!Object.values(DIRS).some(([dx, dy]) => foot.has(key([h.at[0] + dx, h.at[1] + dy]))))
        bad.push(`Haufen ${h.n}: ohne Zugang`);
    }
    for (const [id, p] of w.spawns)
      if (w.cell(...p).deco === 'cloudheap' || w.cell(...p).deco === 'numstar') bad.push(`${id} wohnt auf ${key(p)}`);
    return bad;
  }

  /** Fehler der Sternchen einer Welt */
  function starFaults(w: World): string[] {
    const at = wolkenField(w)!;
    const bad: string[] = [];
    const stars = starsIn(w);
    const nums = stars.map((p) => w.cell(...p).note);
    if (nums.join() !== '1,2,3,4,5,6,7,8,9') bad.push(`Sternchen ${nums.join()}`);
    const { stern } = WOLKEN.isles;
    const smid = at(...stern.at);
    const halts = WOLKEN.ferries.map((f) => at(...f.out));
    const routes = new Set(WOLKEN.ferries.flatMap((f) => [...(ferryRoute(w, f)?.on ?? [])]));
    const from = new Set(reachable(w, [], halts[0]!).map(key));
    for (const p of stars) {
      const c = w.cell(...p);
      const faults = [
        c.solid || c.h !== stern.h || standHeight(w, [], ...p) === null ? 'nicht begehbar' : '',
        Math.hypot(p[0] - smid[0], p[1] - smid[1]) >= stern.r - 1 || !onStarCloud(w, ...p) ? 'nicht auf der Wolke' : '',
        halts.some((hp) => cheb(hp, p) < 2) ? 'am Halt' : '',
        routes.has(key(p)) ? 'auf der Strecke' : '',
        from.has(key(p)) ? '' : 'vom Halt nicht erreichbar',
      ];
      for (const f of faults) if (f) bad.push(`Sternchen ${c.note}: ${f}`);
    }
    // ein Pfad: jedes Sternchen liegt neben dem nächsten (auch schräg)
    for (let i = 1; i < stars.length; i++) if (cheb(stars[i - 1]!, stars[i]!) !== 1) bad.push(`Lücke vor ${i + 1}`);
    // beide Halte bleiben vom anderen aus zu Fuß erreichbar
    if (!from.has(key(halts[1]!))) bad.push('Halte getrennt');
    return bad;
  }

  it.each(seedsFor(seedRange(1, 40)))(
    'Seed %i: drei Wolkenhaufen auf der Hüpfwolke (fest, zu Fuß erreichbar, niemand wohnt darin); neun Sternchen 1–9 auf der Sternwolke (begehbar, fern der Halte und Strecken der Trage-Wölkchen, vom Halt aus erreichbar)',
    (seed) => {
      const w = worldFor(seed);
      expect([...heapFaults(w), ...starFaults(w)], `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Spielstand der Wolkenschafe (`packs.wolken.schafe`)', () => {
  it('alte Stände ohne Eintrag und kaputte Einträge: lauter Haufen; wachsen behält Glitzis Bett, die Brücken und alles andere', () => {
    expect(heapsOf({})).toEqual([]);
    expect(heapsOf({ wolken: 'kaputt' })).toEqual([]);
    expect(heapsOf({ wolken: { bett: 'eis' } })).toEqual([]);
    expect(heapsOf({ wolken: { schafe: 'drei' } })).toEqual([]);
    expect(heapsOf({ wolken: { schafe: [2, 9, 'x', 1.5, -1, 3, null] } })).toEqual([2, 0, 0, 0, 0, 3, 0]);
    expect(heapAt({}, 1)).toBe(0);
    const packs = withLit(withBett({ eis: { v: 1 }, wolken: { gast: 2 } }, 'hoehle'), 1);
    const grown = withHeap(withHeap(packs, 2, 1), 0, 3);
    expect(grown).toEqual({
      eis: { v: 1 },
      wolken: { gast: 2, bett: 'hoehle', bruecken: ['b'], schafe: [3, 0, 1] },
    });
    expect(heapAt(grown, 0)).toBe(SHEEP);
    expect(withHeap({ wolken: [1] }, 1, 2)).toEqual({ wolken: { schafe: [0, 2] } });
    expect(WOLKEN.heaps).toHaveLength(3);
  });
});

describe('Wolkenschafe bauen', () => {
  it.each(seedsFor(seedRange(1, 12)))(
    'Seed %i: dreimal hinein, Stufe um Stufe (gespeichert, die Figur bleibt stehen, die Tiere schauen), dann steht das Wolkenschaf und blökt bei jedem weiteren Mal',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      const heap = heapsIn(w).find((h) => h.n === 1)!;
      const by = beside(awake(w), w, heap.at);
      let s = by.s;
      for (let stage = 1; stage <= SHEEP; stage++) {
        const r = run(s, w, [{ type: 'move', dir: by.dir }]);
        const e = r.events.find((x) => x.type === 'sheep');
        if (!e || e.type !== 'sheep' || e.stage !== stage || key([e.x, e.y]) !== key(heap.at))
          bad.push(`Stufe ${stage}`);
        if (heapAt(r.s.packs, 1) !== stage) bad.push(`Stufe ${stage} nicht gespeichert`);
        if (heapAt(r.s.packs, 0) !== 0 || heapAt(r.s.packs, 2) !== 0) bad.push('anderer Haufen wuchs');
        if (key([r.s.player.x, r.s.player.y]) !== key([by.s.player.x, by.s.player.y])) bad.push('Figur ging weiter');
        if (r.events.some((x) => x.type === 'bump')) bad.push('Anstoßen');
        s = r.s;
      }
      const again = run(s, w, [{ type: 'move', dir: by.dir }]);
      if (!again.events.some((e) => e.type === 'bleat')) bad.push('blökt nicht');
      if (again.events.some((e) => e.type === 'sheep' || e.type === 'bump')) bad.push('wuchs weiter');
      if (heapAt(again.s.packs, 1) !== SHEEP) bad.push('Schaf fort');
      if (!w.cell(...heap.at).solid) bad.push('Schaf nicht fest');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Sternchen 1–9', () => {
  it.each(seedsFor(seedRange(1, 12)))(
    'Seed %i: Betreten klingt mit der Zahl des Sternchens, die Figur läuft weiter; daneben still; nichts gespeichert',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      const s0 = awake(w, { wolken: { gast: 1 } }); // schon zu Gast: Besuche zählt die Glitzerblase (#27), nicht das Sternchen
      for (const p of starsIn(w)) {
        const n = w.cell(...p).note!;
        const by = beside(s0, w, p, (q) => w.cell(...q).deco !== 'numstar');
        const r = run(by.s, w, [{ type: 'move', dir: by.dir }]);
        const e = r.events.find((x) => x.type === 'numstar');
        if (!e || e.type !== 'numstar' || e.n !== n || key([e.x, e.y]) !== key(p)) bad.push(`${n} still`);
        if (key([r.s.player.x, r.s.player.y]) !== key(p)) bad.push(`${n}: Figur blieb stehen`);
        if (JSON.stringify(r.s.packs) !== JSON.stringify(by.s.packs)) bad.push(`${n}: gespeichert`);
        const body = starBodies(r.s, w);
        if (body.length !== 1 || body[0]!.key !== `wolken:ziffer:${n}`) bad.push(`${n}: keine Ziffer über der Figur`);
      }
      if (starBodies(s0, w).length) bad.push('Ziffer ohne Sternchen');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Hinführen zu Wolkenhaufen und Sternchen', () => {
  const sights: Sight[] = sightsOf([WOLKEN_PACK]);

  it('beide sind Sehenswürdigkeiten des Pakets, ihre Ereignisse stehen in `SIGHT_OF`; kein Vorrang, kein Gold', () => {
    expect(FLOCK_SIGHTS.map((x) => x.id)).toEqual(['wolken:wolkenhaufen', 'wolken:sternchen']);
    expect((WOLKEN_PACK.sights ?? []).map((x) => x.id)).toEqual(expect.arrayContaining(FLOCK_SIGHTS.map((x) => x.id)));
    expect(SIGHT_OF.sheep).toBe('wolken:wolkenhaufen');
    expect(SIGHT_OF.numstar).toBe('wolken:sternchen');
    expect(SIGHT_OF.bleat).toBeNull();
    for (const x of FLOCK_SIGHTS) {
      expect(x.first).toBeUndefined();
      expect(x.color).not.toBe(SADDLE_GOLD);
    }
  });

  it.each(seedsFor(seedRange(1, 40)))(
    'Seed %i: die Wolkenhaufen locken (nach Brücke B), bis einer wächst, dann für immer Ruhe; die Sternchen erst auf der Sternwolke, bis eines klingt',
    (seed) => {
      const w = worldFor(seed);
      const s = awake(w);
      const bad: string[] = [];
      const at = wolkenField(w)!;
      const hop = at(...WOLKEN.isles.huepf.at);
      const here = { ...s, player: { ...s.player, x: hop[0], y: hop[1] } };
      const goals = goalsOf(here, w, sights).map((g) => g.sight.id);
      if (goals[0] !== 'wolken:bruecke-b') bad.push(`zuerst ${goals[0]}`);
      if (!goals.includes('wolken:wolkenhaufen')) bad.push('Haufen locken nicht');
      if (goals.includes('wolken:sternchen')) bad.push('Sternchen locken von der Hüpfwolke');
      const goal = goalsOf(here, w, sights).find((g) => g.sight.id === 'wolken:wolkenhaufen')!;
      const call = goal.sight.call(w, goal.at);
      if (call.type !== 'sheep' || w.cell(...goal.at).deco !== 'cloudheap') bad.push('Ruf der Haufen');
      // ein Haufen gewachsen: gefunden (über `SIGHT_OF`)
      const heap = heapsIn(w)[0]!;
      const by = beside(s, w, heap.at);
      const grown = run(by.s, w, [{ type: 'move', dir: by.dir }]).s;
      if (!grown.found.includes('wolken:wolkenhaufen')) bad.push('nicht gefunden');
      // alle drei fertig: keiner lockt mehr
      const done = { ...here, packs: withHeap(withHeap(withHeap({}, 0, 3), 1, 3), 2, 3) };
      if (goalsOf(done, w, sights).some((g) => g.sight.id === 'wolken:wolkenhaufen')) bad.push('fertige locken');
      // auf der Sternwolke
      const halt = at(...WOLKEN.ferries[0]!.out);
      const star = { ...s, player: { ...s.player, x: halt[0], y: halt[1] } };
      const sg = goalsOf(star, w, sights).find((g) => g.sight.id === 'wolken:sternchen');
      if (!sg) bad.push('Sternchen locken nicht auf der Sternwolke');
      else {
        const c = sg.sight.call(w, sg.at);
        if (c.type !== 'numstar' || c.n !== w.cell(...sg.at).note) bad.push('Ruf der Sternchen');
      }
      const p = starsIn(w)[0]!;
      const on = beside(star, w, p, (q) => w.cell(...q).deco !== 'numstar');
      const rang = run(on.s, w, [{ type: 'move', dir: on.dir }]).s;
      if (!rang.found.includes('wolken:sternchen')) bad.push('Sternchen nicht gefunden');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Bild und Ton', () => {
  const cell = { h: 1, ground: 'cloud', deco: 'cloudheap', region: 'wolken', solid: true, note: 0 } as const;
  const gold = (b: readonly unknown[]) => b[6] === SADDLE_GOLD || b[7] === SADDLE_GOLD;

  it('Wolkenhaufen wächst Stufe um Stufe zum Wolkenschaf (Augen, Bäckchen); fein, im Feld, kein Gold, kein Rot; Stufe aus dem Spielstand', () => {
    const stages = [0, 1, 2, 3].map((st) => sheepBoxes(cell, 4, 7, st));
    for (const boxes of stages) {
      expect(boxes.some((b) => b[9]?.skin)).toBe(true);
      for (const b of boxes) {
        expect(b[0] >= 4 && b[0] + b[3] <= 5 && b[1] >= 7 && b[1] + b[4] <= 8).toBe(true);
        expect(gold(b)).toBe(false);
        expect(b[9]?.halo).toBeUndefined();
      }
    }
    expect(stages[3]!.filter((b) => b[6] === WOLKEN_COLORS.eye).length).toBeGreaterThanOrEqual(2);
    expect(stages[3]!.some((b) => b[6] === WOLKEN_COLORS.cheek)).toBe(true);
    expect(stages[0]!.some((b) => b[6] === WOLKEN_COLORS.eye)).toBe(false);
    expect(stages[2]!.length).toBeGreaterThan(stages[1]!.length);
    expect(stages[3]!.length).toBeGreaterThan(stages[2]!.length);
    const at = { now: 0, reduced: false, picked: {}, packs: withHeap({}, 0, 3) };
    expect(heapDeco(worldFor(1), cell, 4, 7, at)).toEqual(stages[3]);
    expect(heapDeco(worldFor(1), { ...cell, note: 1 }, 4, 7, at)).toEqual(stages[0]);
    expect(WOLKEN_PACK.view?.decos.cloudheap).toBe(heapDeco);
    expect(heapStamp({})).not.toBe(heapStamp(withHeap({}, 2, 1)));
  });

  it('Sternchen: flach, im Feld, mit seiner Ziffer obenauf (Pixel aus `DIGITS`); Leuchten nur kompakt in Vanille; kein Gold', () => {
    for (let n = 1; n <= 9; n++) {
      const boxes = starBoxes(
        { h: 6, ground: 'cloud', deco: 'numstar', region: 'wolken', solid: false, note: n },
        2,
        3,
      );
      const ink = boxes.filter((b) => b[6] === WOLKEN_COLORS.ink).length;
      expect(ink).toBe(DIGITS[n]!.join('').split('#').length - 1);
      for (const b of boxes) {
        expect(b[0] >= 2 && b[0] + b[3] <= 3 && b[1] >= 3 && b[1] + b[4] <= 4 && b[2] + b[5] <= 6.2).toBe(true);
        expect(gold(b)).toBe(false);
        if (b[9]?.halo) expect(haloCompact(b[3], b[4], b[5]) && b[6] === WOLKEN_COLORS.star[1]).toBe(true);
      }
    }
    expect(WOLKEN_PACK.view?.decos.numstar).toBeDefined();
  });

  it('Töne: Sternchen in der Pentatonik, höher mit der Zahl; der Haufen ploppt, das fertige Schaf blökt; leise', () => {
    const roots = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => starScore(n)[0]![0]);
    expect(roots).toEqual([523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]);
    expect(sheepScore(1).length).toBeLessThan(sheepScore(3).length);
    expect(
      sheepScore(3)
        .slice(-BLEAT.length)
        .map((t) => t[0]),
    ).toEqual(BLEAT.map((t) => t[0]));
    for (const t of [...starScore(5), ...sheepScore(3), ...BLEAT]) expect(t[3]).toBeLessThanOrEqual(0.06);
    const view = WOLKEN_PACK.view!;
    expect(view.score?.({ type: 'numstar', x: 0, y: 0, n: 4 })).toEqual(starScore(4));
    expect(view.score?.({ type: 'sheep', x: 0, y: 0, stage: 2 })).toEqual(sheepScore(2));
    expect(view.score?.({ type: 'bleat', x: 0, y: 0 })).toEqual([...BLEAT]);
  });

  it('ein fertiges Wolkenschaf blökt ab und zu leise, wenn die Figur nah ist (nicht gleich beim Ankommen, nicht bei Haufen, nicht fern)', () => {
    const w = createWorld(5, [EIS_PACK, WOLKEN_PACK]); // eigene Welt: Der Takt des Blökens hängt an ihr
    const heap = heapsIn(w).find((h) => h.n === 0)!;
    const s = awake(w, withHeap({}, 0, 3));
    const near = { ...s, player: { ...s.player, x: heap.at[0] + 1, y: heap.at[1] + 1 } };
    const all = () => true;
    expect(bleatAmbient(w, near, 1000, all)).toEqual([]);
    expect(bleatAmbient(w, near, 1000 + BLEAT_EVERY - 1, all)).toEqual([]);
    const baa = bleatAmbient(w, near, 1000 + BLEAT_EVERY, all);
    expect(baa.map((t) => t[0])).toEqual(BLEAT.map((t) => t[0]));
    expect(baa.every((t, i) => t[3] < BLEAT[i]![3])).toBe(true);
    expect(bleatAmbient(w, near, 1000 + BLEAT_EVERY + 10, all)).toEqual([]);
    expect(bleatAmbient(w, { ...near, packs: {} }, 1000 + 3 * BLEAT_EVERY, all)).toEqual([]);
    expect(bleatAmbient(w, near, 1000 + 5 * BLEAT_EVERY, () => false)).toEqual([]);
    expect(bleatAmbient(w, s, 1000 + 7 * BLEAT_EVERY, all)).toEqual([]); // am Bett: fern
    WOLKEN_PACK.view?.ambient?.(w, near, 1000 + 9 * BLEAT_EVERY, all); // über die Ansicht: kommt wieder nah
    expect(WOLKEN_PACK.view?.ambient?.(w, near, 1000 + 10 * BLEAT_EVERY, all)).toEqual(baa);
  });
});
