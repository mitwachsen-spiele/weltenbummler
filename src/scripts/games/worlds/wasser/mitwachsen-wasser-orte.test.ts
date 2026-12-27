// Orte der Wasserwelt, die antworten (#235 W6; Tests wie bei den Orten der Wüste): gebaut in den Seeds der Stichprobe
// (Gezeitenbecken, Lagune, Schilf, Leuchtturm, Nische hinter dem Wasserfall, Ende des langen Stegs, Platz der
// Flaschenpost; begehbar, vom Bett erreichbar, Lieblingsorte frei), **kein stummer Platz** (jeder Ort antwortet beim
// Hineinlaufen, Herankommen oder Antippen), einmal je Mal, Wasserfall rauscht höchstens alle 30 s und nie im Takt,
// Seestern und Krabbe zeigen am Becken ihren Trick, Flaschenpost nach drei Nächten (gespeichert, Karte der Reihe nach),
// Gefundenes aus den Handgriffen, Hinführen, Töne (nur das Rauschen, leise), 10 Minuten Stille, Bild (Körper in 2D und
// 3D dieselben, still bei reduzierter Bewegung, Lampe am Abend, kein Rot, kein Gold).
// Bis W12 nur mit Schalter (`tryLive('wasser')`).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { WASSER, WASSER_COLORS, type WasserHaunt } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt } from '../../mitwachsen-ride-view';
import { WASSERORT_SIGHT } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { standHeight, type World } from '../../mitwachsen-world';
import { RAUSCHEN } from '../../sfx';
import { WASSER_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import {
  ANSWER_TICKS,
  ORTE_RULES,
  ORTE_SIGHTS,
  RAUSCH_GAP,
  RAUSCH_SPREAD,
  answering,
  forgetOrte,
  orteOf,
  postLies,
  postOf,
} from './mitwachsen-wasser-orte';
import { LAGOON, POOL } from './mitwachsen-wasser-orte-place';
import { ORTE_DECOS, orteBoxes } from './mitwachsen-wasser-orte-look';
import { DUSK, cardSpecies, orteBodies, orteScore, towerSheer } from './mitwachsen-wasser-orte-bild';
import { wasserField } from './mitwachsen-wasser-schwimmer';
import { view3d } from './view-3d';
import { pack } from '.';

const view = pack.view!;

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));
beforeEach(() => forgetOrte());

/** Seeds 1–20 im tiefen Lauf, sonst je eine Lage des Tors; dazu 209 (die Wasserwelt liegt dort neben dem Gang) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3, 16]), 209])];
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const W1 = () => wasserWorld(1);

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [WASSER_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
type Ort = Extract<PackEvent, { type: 'wasserort' }>;
const orte = (events: readonly GameEvent[]) => events.filter((e): e is Ort => e.type === 'wasserort');

/** Wach mitten am Tag in der Wasserwelt an `p`, ohne Tiere im Weg */
function awake(w: World, p: Point, more: Partial<State> = {}): State {
  return {
    ...initialState(w),
    animals: [],
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    dayStart: 4000,
    player: { x: p[0], y: p[1], dir: 's' },
    ...more,
  };
}

/** Ein Feld neben `p`, auf dem man steht und das `ok` erfüllt, und die Richtung von dort zu `p` */
function besideOf(w: World, p: Point, ok: (c: Cell) => boolean = () => true): [Point, Dir] {
  for (const [d, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const from: Point = [p[0] - dx, p[1] - dy];
    const c = w.cell(...from);
    if (standHeight(w, [], ...from) !== null && ok(c)) return [from, d];
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Hinstellen neben `p` (auf ein Feld, das `ok` erfüllt) und hineinlaufen */
function into(s: State, w: World, p: Point, ok?: (c: Cell) => boolean): Run {
  const [from, dir] = besideOf(w, p, ok);
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
}

/** Alle Felder der Wasserwelt mit `is` (im Raum um den Plan) */
function cellsWith(w: World, is: (c: Cell) => boolean): Point[] {
  const at = wasserField(w)!;
  const out = new Map<string, Point>();
  for (let v = -80; v <= 12; v++)
    for (let u = -50; u <= 50; u++) {
      const p = at(u, v);
      const c = w.cell(...p);
      if (c.region === 'wasser' && is(c)) out.set(key(p), p);
    }
  return [...out.values()];
}
const isPool = (c: Cell) => c.deco === 'flachwasser' && c.note === POOL;
const isLagoon = (c: Cell) => c.deco === 'flachwasser' && c.note === LAGOON;
const isReed = (c: Cell) => c.deco === 'reed';

const red = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light].map((g) => g.toLowerCase());
const colorsOf = (boxes: readonly Box[]) =>
  [...new Set(boxes.flatMap((b) => [b[6], b[7]]))].filter((c): c is string => typeof c === 'string');

describe.each(SEEDS)('Orte der Wasserwelt gebaut, Seed %i', (seed) => {
  it('Becken, Lagune, Schilf, Leuchtturm, Nische, Stegende, Strand der Flaschenpost: da, begehbar und vom Bett erreichbar', () => {
    const w = wasserWorld(seed);
    const o = orteOf(w)!;
    const pools = cellsWith(w, isPool);
    const lagoon = cellsWith(w, isLagoon);
    const reeds = cellsWith(w, isReed);
    expect(pools.length).toBeGreaterThanOrEqual(6);
    expect(lagoon.length).toBeGreaterThanOrEqual(4);
    expect(reeds.length).toBeGreaterThanOrEqual(12);
    expect(w.cell(...o.tower).deco).toBe('leuchtturm');
    for (const p of [...pools, ...lagoon]) {
      expect(w.cell(...p).bath, key(p)).toBe(true);
      expect(w.cell(...p).ground, key(p)).toBe('sand');
    }
    const reach = new Set(reachable(w, [], w.homes.wasser.wake[0]!).map(key));
    const walk = [...pools, ...lagoon, ...reeds.slice(0, 6), ...o.niche, ...o.end, o.post];
    for (const p of walk) {
      expect(standHeight(w, [], ...p), key(p)).not.toBeNull();
      expect(reach.has(key(p)), key(p)).toBe(true);
    }
    expect(w.cell(...o.post).ground).toBe('sand');
    expect(w.cell(...o.post).deco).toBeNull();
    // die Lieblingsorte der Tiere bleiben frei
    const at = wasserField(w)!;
    for (const h of WASSER.animals as readonly WasserHaunt[]) {
      const c = w.cell(...at(...h.at));
      expect(c.deco === 'flachwasser' || c.deco === 'reed', h.species).toBe(false);
    }
  });
});

describe('kein stummer Platz', () => {
  it('Leuchtturm: Antippen oder Dagegenlaufen, die Figur bleibt stehen; einmal je Mal, danach wieder', () => {
    const w = W1();
    const o = orteOf(w)!;
    const tower = cellsWith(w, (c) => c.deco === 'leuchtturm');
    const p = tower.find((q) => {
      try {
        besideOf(w, q, (c) => !c.deco);
        return true;
      } catch {
        return false;
      }
    })!;
    const s0 = awake(w, o.post);
    const a = into(s0, w, p, (c) => !c.deco);
    expect(orte(a.events).map((e) => e.ort)).toEqual(['leuchtturm']);
    expect(w.cell(a.s.player.x, a.s.player.y).deco).not.toBe('leuchtturm');
    expect(answering(a.s.tick).map((e) => e.what)).toEqual(['leuchtturm']);
    const b = into(a.s, w, p, (c) => !c.deco);
    expect(orte(b.events)).toEqual([]);
    const later = into({ ...a.s, tick: a.s.tick + ANSWER_TICKS.leuchtturm }, w, p, (c) => !c.deco);
    expect(orte(later.events).map((e) => e.ort)).toEqual(['leuchtturm']);
  });

  it('Wasserfall: beim Herankommen rauscht er leise, hinter dem Vorhang antwortet die Nische', () => {
    const w = W1();
    const o = orteOf(w)!;
    // aus der Ferne an den Rand der Nähe: ein Schritt hinein rauscht
    const far = awake(w, w.homes.wasser.wake[0]!);
    const r0 = run(far, w, [{ type: 'tick' }]);
    expect(orte(r0.events)).toEqual([]);
    const near = into(r0.s, w, o.niche[0]!, (c) => c.region === 'wasser');
    const kinds = orte(near.events).map((e) => [e.ort, e.n]);
    expect(kinds).toContainEqual(['rauschen', 1]);
    expect(kinds).toContainEqual(['vorhang', 0]);
    expect(answering(near.s.tick).some((a) => a.what === 'vorhang')).toBe(true);
  });

  it('Wasserfall: höchstens einmal je 30 s (mit Streuung, nie im Takt); dazwischen still', () => {
    const w = W1();
    const o = orteOf(w)!;
    const far: Point = w.homes.wasser.wake[0]!;
    const times: number[] = [];
    let s = awake(w, far);
    for (let i = 0; i < 12; i++) {
      // hin an die Nische und wieder weg, alle 7 s
      const t = 5000 + i * 70;
      const there = into(
        { ...s, tick: t, player: { x: far[0], y: far[1], dir: 's' } },
        w,
        o.niche[0]!,
        (c) => c.region === 'wasser',
      );
      for (const e of orte(there.events)) if (e.ort === 'rauschen') times.push(t);
      s = run({ ...there.s, player: { x: far[0], y: far[1], dir: 's' } }, w, [
        { type: 'move', dir: 'n', fresh: true },
      ]).s;
    }
    expect(times.length).toBeGreaterThanOrEqual(2);
    expect(times.length).toBeLessThan(12);
    const gaps = times.slice(1).map((t, i) => t - times[i]!);
    for (const g of gaps) expect(g).toBeGreaterThanOrEqual(RAUSCH_GAP);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(RAUSCH_GAP + RAUSCH_SPREAD + 70);
  });

  it('Fischschwarm: am Ende des langen Stegs springen die Fische, einmal je Ankunft', () => {
    const w = W1();
    const o = orteOf(w)!;
    const s = awake(w, o.post);
    const end = o.end[0]!;
    const a = into(s, w, end, (c) => c.region === 'wasser');
    expect(orte(a.events).map((e) => e.ort)).toContain('fische');
    const b = run(a.s, w, [{ type: 'tick' }, { type: 'tick' }]);
    expect(orte(b.events)).toEqual([]);
  });

  it('Gezeitenbecken: Hineinlaufen antwortet; Seestern und Krabbe in der Nähe zeigen ihren Trick (`greets`)', () => {
    const w = W1();
    const pool = cellsWith(w, isPool).find((p) => {
      try {
        besideOf(w, p, (c) => !c.deco);
        return true;
      } catch {
        return false;
      }
    })!;
    const krabbe = { id: animalId('wasser', 'krabbe'), species: 'krabbe', x: pool[0] + 2, y: pool[1] };
    const stern = { id: animalId('wasser', 'seestern'), species: 'seestern', x: pool[0], y: pool[1] + 3 };
    const weit = { id: animalId('wasser', 'krabbe', 2), species: 'krabbe', x: pool[0] + 20, y: pool[1] };
    const s0 = awake(w, pool, { animals: [krabbe, stern, weit] as unknown as State['animals'] });
    const a = into(s0, w, pool, (c) => !c.deco);
    const e = orte(a.events).find((x) => x.ort === 'becken')!;
    expect(e).toBeDefined();
    expect([...(e.greets ?? [])].sort()).toEqual([krabbe.id, stern.id].sort());
  });

  it('Schilf: Hineinlaufen wiegt das ganze Schilf, einmal je Mal', () => {
    const w = W1();
    const reed = cellsWith(w, isReed).find((p) => {
      try {
        besideOf(w, p, (c) => !c.deco);
        return true;
      } catch {
        return false;
      }
    })!;
    const a = into(awake(w, reed), w, reed, (c) => !c.deco);
    expect(orte(a.events).map((e) => e.ort)).toEqual(['schilf']);
    expect(answering(a.s.tick).filter((x) => x.what === 'schilf')).toHaveLength(1);
  });

  it('Flaschenpost: liegt erst nach drei Nächten; Hineinlaufen zeigt die Karte, dann zählen die Nächte neu (gespeichert)', () => {
    const w = W1();
    const o = orteOf(w)!;
    const s0 = awake(w, o.post, { day: 4 });
    const first = run(s0, w, [{ type: 'tick' }]);
    expect(postOf(first.s.packs)).toEqual({ from: 4, n: 0 });
    expect(postLies(first.s.packs, 6)).toBe(false);
    expect(postLies(first.s.packs, 7)).toBe(true);
    // zu früh: nichts
    const early = into({ ...first.s, day: 6 }, w, o.post);
    expect(orte(early.events)).toEqual([]);
    // nach drei Nächten: die Karte
    const late = into({ ...first.s, day: 7 }, w, o.post);
    expect(orte(late.events).map((e) => [e.ort, e.n])).toEqual([['post', 0]]);
    expect(postOf(late.s.packs)).toEqual({ from: 7, n: 1 });
    expect(postLies(late.s.packs, 7)).toBe(false);
    const again = into({ ...late.s, day: 10, tick: late.s.tick + 200 }, w, o.post);
    expect(orte(again.events).map((e) => [e.ort, e.n])).toEqual([['post', 1]]);
    // andere Pakete bleiben
    expect(postOf({ wasser: { post: { from: 'x', n: 1 } } })).toBeUndefined();
  });

  it('nicht im Schlaf und außerhalb der Wasserwelt', () => {
    const w = W1();
    const o = orteOf(w)!;
    const events = [] as unknown as Parameters<typeof ORTE_RULES.step>[3];
    const s = { ...awake(w, o.niche[0]!), sleeping: true };
    ORTE_RULES.step(s, w, 'move', events, () => true);
    expect(events).toEqual([]);
    const meadow = initialState(w);
    const s2 = { ...meadow, sleeping: false };
    ORTE_RULES.step(s2, w, 'move', events, () => true);
    expect(events).toEqual([]);
    expect(postOf(s2.packs)).toBeUndefined();
  });
});

describe('gefunden und Hinführen', () => {
  it('Pflücken an Kokospalme und Seegras meldet sie als gefunden', () => {
    const w = W1();
    const events = [{ type: 'pick', x: 0, y: 0, fruit: 'kokos' }] as unknown as Parameters<typeof ORTE_RULES.step>[3];
    const o = orteOf(w)!;
    const s = awake(w, o.post);
    const [px, py] = o.post;
    (events[0] as unknown as { x: number; y: number }).x = px;
    (events[0] as unknown as { x: number; y: number }).y = py;
    ORTE_RULES.step(s, w, 'move', events, () => true);
    expect(orte(events as unknown as GameEvent[]).map((e) => e.ort)).toEqual(['kokos']);
  });

  it('jede Sehenswürdigkeit hat Felder und wird durch ihren Ort gefunden; nur der Wasserfall ruft hörbar', () => {
    const w = W1();
    const s = awake(w, w.homes.wasser.wake[0]!);
    const lying = { ...s, packs: { wasser: { post: { from: 0, n: 0 } } }, day: 3 };
    const found = new Set(Object.values(WASSERORT_SIGHT).filter((x): x is string => !!x));
    for (const sight of ORTE_SIGHTS) {
      const cells = sight.cells(w, lying);
      expect(cells.length, sight.id).toBeGreaterThan(0);
      expect(found.has(sight.id), sight.id).toBe(true);
      const call = sight.call(w, cells[0]!) as PackEvent;
      const sc = orteScore(call)!;
      expect(sc.length > 0, sight.id).toBe(sight.id === 'wasser:wasserfall');
      expect(red(sight.color), sight.id).toBeLessThan(60);
      expect(GOLDS.includes(sight.color.toLowerCase()), sight.id).toBe(false);
    }
    // die Flaschenpost lockt nur, solange sie liegt
    const post = ORTE_SIGHTS.find((x) => x.id === 'wasser:post')!;
    expect(post.cells(w, { ...s, packs: {} })).toEqual([]);
  });
});

describe('Töne der Orte', () => {
  it('nur der Wasserfall rauscht: weiches Rauschen ohne Tonhöhe, leise; alles andere still', () => {
    for (const ort of ['leuchtturm', 'vorhang', 'fische', 'becken', 'schilf', 'post', 'kokos', 'seegras'] as const)
      expect(orteScore({ type: 'wasserort', x: 0, y: 0, ort, n: 0 }), ort).toEqual([]);
    const r = orteScore({ type: 'wasserort', x: 0, y: 0, ort: 'rauschen', n: 1 })!;
    expect(r.length).toBeGreaterThan(0);
    for (const [, len, wave, gain] of r) {
      expect(wave).toBe(RAUSCHEN);
      expect(gain).toBeLessThanOrEqual(0.02);
      expect(len).toBeLessThanOrEqual(2.5);
    }
    expect(orteScore({ type: 'meet', x: 0, y: 0 } as unknown as PackEvent)).toBeUndefined();
  });

  it('10 Minuten Stillstand am Bett und in der Nische: kein Ort antwortet', () => {
    const w = W1();
    const o = orteOf(w)!;
    for (const p of [w.homes.wasser.wake[0]!, o.niche[0]!]) {
      forgetOrte();
      const s = awake(w, p);
      const r = run(
        s,
        w,
        Array.from({ length: 6000 }, () => ({ type: 'tick' })),
      );
      expect(orte(r.events), key(p)).toEqual([]);
    }
  });
});

describe('Bild der Orte', () => {
  it('die Farben der Orte stehen in WASSER_COLORS: nichts Rotes, kein Gold', () => {
    const W6 = [
      'turm',
      'turmBand',
      'sockel',
      'umgang',
      'glas',
      'dach',
      'licht',
      'turmTuer',
      'turmFenster',
      'lampeAus',
      'fall',
      'fallHell',
      'gischt',
      'hell',
      'fisch',
      'fischFlosse',
      'halm',
      'kolben',
      'seerose',
      'bluete',
      'kiesel',
      'muschel',
      'flasche',
      'korken',
      'papier',
      'karte',
      'karteRand',
      'marke',
    ] as const;
    for (const k of W6)
      for (const c of [WASSER_COLORS[k]].flat()) {
        expect(GOLDS.includes(c.toLowerCase()), `${k} ${c}`).toBe(false);
        expect(red(c), `${k} ${c}`).toBeLessThan(60);
      }
  });

  it('Becken, Lagune und Schilf: in ihrem Feld, nichts Rotes, kein Gold; in 2D und 3D dieselben Quader', () => {
    const w = W1();
    for (const d of ORTE_DECOS) expect(view.decos[d] === view3d.decos[d], d).toBe(true);
    for (const is of [isPool, isLagoon, isReed]) {
      const p = cellsWith(w, is)[0]!;
      const boxes = orteBoxes(w, w.cell(...p), ...p)!;
      expect(boxes.length).toBeGreaterThan(0);
      for (const b of boxes) {
        expect(b[0]).toBeGreaterThanOrEqual(p[0] - 0.001);
        expect(b[0] + b[3]).toBeLessThanOrEqual(p[0] + 1.001);
        expect(b[1]).toBeGreaterThanOrEqual(p[1] - 0.001);
        expect(b[1] + b[4]).toBeLessThanOrEqual(p[1] + 1.001);
      }
      for (const c of colorsOf(boxes)) {
        expect(red(c), c).toBeLessThan(60);
        expect(GOLDS.includes(c.toLowerCase()), c).toBe(false);
      }
    }
  });

  it('Körper: Leuchtturm immer, Lampe am Abend warmweiß; jede Antwort zeigt sich; still bei reduzierter Bewegung; kein Gold', () => {
    const w = W1();
    const o = orteOf(w)!;
    const near = awake(w, o.niche[0]!);
    const day = orteBodies(near, w, AT);
    expect(day.some((b) => b.id === 'wasser:leuchtturm' && b.landmark)).toBe(true);
    expect(day.find((b) => b.id === 'wasser:lampe')!.glow).toBeUndefined();
    const eve = orteBodies(near, w, { ...AT, evening: DUSK, lit: true });
    expect(eve.find((b) => b.id === 'wasser:lampe')!.glow).toBe(true);
    expect(day.some((b) => b.id.startsWith('wasser:vorhang'))).toBe(true);
    // der Vorhang teilt sich um die Figur in der Nische, dahinter ist es heller
    expect(day.some((b) => b.id.startsWith('wasser:hell'))).toBe(true);
    // jede Antwort zeigt sich: Leuchtturm, Fische, Schilf, Becken, Flaschenpost
    const s0 = awake(w, o.post, {
      day: 7,
      packs: { wasser: { post: { from: 0, n: 0 } } },
      met: [animalId('lichtung', 'fuchs')],
    });
    const a = into(s0, w, o.post);
    const card = orteBodies(a.s, w, { ...AT, now: 1000 });
    expect(card.some((b) => b.id === 'wasser:karte' && b.key === 'wasser:karte:fuchs')).toBe(true);
    // Leuchtturm antwortet: Strahl und Möwe
    const tower = cellsWith(w, (c) => c.deco === 'leuchtturm');
    const t = into(a.s, w, tower[0]!, (c) => !c.deco);
    const tb = orteBodies(t.s, w, { ...AT, now: 1000 });
    expect(tb.some((b) => b.id === 'wasser:strahl')).toBe(true);
    expect(tb.some((b) => b.id === 'wasser:moewe')).toBe(true);
    // reduzierte Bewegung: gleiche Bilder zu verschiedenen Zeiten
    const still = (now: number) =>
      orteBodies(near, w, { ...AT, now, reduced: true })
        .map((b) => `${b.id}:${b.key}:${b.x.toFixed(3)},${b.y.toFixed(3)},${b.z.toFixed(3)}`)
        .join('|');
    expect(still(0)).toBe(still(7777));
    // kein Gold; nichts Rotes (Blüte und Briefmarke hell, kaum rot)
    for (const b of [...day, ...eve, ...card, ...tb])
      for (const part of b.parts)
        for (const c of [part[6], part[7]].filter((x): x is string => typeof x === 'string')) {
          expect(GOLDS.includes(c.toLowerCase()), `${b.id} ${c}`).toBe(false);
          // das Tier auf der Karte trägt seine eigenen Farben (der Fuchs ist orange)
          if (b.id !== 'wasser:karte') expect(red(c), `${b.id} ${c}`).toBeLessThan(90);
        }
  });

  it('der Leuchtturm wird durchscheinend, nur wenn die Figur dicht hinter ihm steht', () => {
    expect(towerSheer(0, -3, 0, 0)).toBe(true);
    expect(towerSheer(0, 3, 0, 0)).toBe(false);
    expect(towerSheer(5, -3, 0, 0)).toBe(false);
    expect(towerSheer(0, -20, 0, 0)).toBe(false);
  });

  it('die Karte zeigt der Reihe nach Tiere anderer Welten, die das Kind getroffen hat; sonst den Hasen', () => {
    expect(cardSpecies([], 0)).toBe('hase');
    expect(cardSpecies([animalId('wasser', 'krabbe')], 3)).toBe('hase');
    const met = [
      animalId('lichtung', 'fuchs'),
      animalId('wasser', 'krabbe'),
      animalId('eis', 'pinguin'),
      animalId('lichtung', 'fuchs', 2),
    ];
    expect([0, 1, 2].map((n) => cardSpecies(met, n))).toEqual(['fuchs', 'pinguin', 'fuchs']);
  });
});
