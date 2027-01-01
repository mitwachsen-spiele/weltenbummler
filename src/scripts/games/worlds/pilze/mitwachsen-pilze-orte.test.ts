// Orte des Pilzwalds, die antworten (#298 PZ7; Tests wie bei den Orten der Wasserwelt): gebaut in den Seeds der
// Stichprobe (Hüpfhüte, Pustepilze, Glockenpilze, Krötenstein an ihren Plätzen; Seerosen-Pilze auf dem Wasser,
// Glitzerspur begehbar; alles vom Bett erreichbar, Lieblingsorte frei), **kein stummer Platz** (jeder Ort antwortet beim
// Betreten, Vorbeigehen, Dagegenlaufen oder Schöpfen), einmal je Mal und höchstens einmal in 2 s, die Tiere zeigen ihren
// Trick, nicht im Schlaf und nicht außerhalb, Pustepilze wachsen nach, Pilze sprießen jeden Morgen, Hinführen, Töne
// (sanft, C-Pentatonik, nichts über A5 außer dem Rauschen), 10 Minuten Stille, Bild (Körper in 2D und 3D dieselben,
// still bei reduzierter Bewegung, kein Gold, Rot nur auf Hüten). Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich (`tryLive('pilze')`).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { PilzeSpeciesId } from '../../../../data/games/mitwachsen-pilze';
import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt } from '../../mitwachsen-ride-view';
import { PILZORT_SIGHT } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { RAUSCHEN } from '../../sfx';
import { PILZE_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import {
  ANSWER_TICKS,
  ORTE_RULES,
  ORTE_SIGHTS,
  PUSTE_SMALL,
  answering,
  forgetOrte,
  orteOf,
  pilzField,
  pusteSize,
} from './mitwachsen-pilze-orte';
import { ORTE_DECOS, orteBodies, orteBoxes, orteScore } from './mitwachsen-pilze-orte-bild';
import { grown } from '../../mitwachsen-growth';
import { glockenSpots, orteCells } from './mitwachsen-pilze-orte-place';
import { view3d } from './view-3d';
import { hutrutscheBodies } from './mitwachsen-hutrutsche-look';
import { karussellBodies } from './mitwachsen-karussell-look';
import { schneckeBodies } from './mitwachsen-schneckenbahn-look';
import { schirmchenBodies } from './mitwachsen-schirmchen-look';
import { lichtBodies } from './mitwachsen-pilze-licht-look';
import { hutklappeBodies } from './mitwachsen-lichternetz-tuer-look';
import { pack } from '.';

const view = pack.view!;

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));
beforeEach(() => forgetOrte());

/** Seeds 1–20 im tiefen Lauf, sonst je eine Lage des Tors; dazu 309 und 729 (dort rückt die Grotte am weitesten, PZ0) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3]), 309, 729])];
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const W1 = () => pilzWorld(1);
const field = (w: World) => pilzField(w)!;

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [PILZE_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
type Ort = Extract<PackEvent, { type: 'pilzort' }>;
const orte = (events: readonly GameEvent[]) => events.filter((e): e is Ort => e.type === 'pilzort');

/** Wach mitten am Tag im Pilzwald an `p`, mit den Tieren `animals` (sonst keinen) */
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
    if (standHeight(w, [], ...from) !== null && ok(w.cell(...from))) return [from, d];
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Hinstellen neben `p` und hineinlaufen */
function into(s: State, w: World, p: Point, ok?: (c: Cell) => boolean): Run {
  const [from, dir] = besideOf(w, p, ok);
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
}

/** Ein Tier der Art `species` (das erste) an `p` */
const animalAt = (w: World, species: PilzeSpeciesId, p: Point) => ({
  ...initialState(w).animals.find((a) => a.id === animalId('pilze', species))!,
  x: p[0],
  y: p[1],
  mode: 'wander' as const,
});

const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light].map((g) => g.toLowerCase());
const red = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));

describe.each(SEEDS)('Orte des Pilzwalds gebaut, Seed %i', (seed) => {
  it('Hüpfhüte, Pustepilze, Glockenpilze, Krötenstein an ihren Plätzen; Seerosen auf dem Wasser, Spur begehbar; alles erreichbar', () => {
    const w = pilzWorld(seed);
    const at = field(w);
    const reach = new Set(reachable(w, [], w.homes.pilze.wake[0]!).map(key));
    const bad: string[] = [];
    for (const o of orteCells()) {
      const p = at(...o.at);
      const c = w.cell(...p);
      const want = o.make({ h: 1, ground: 'moss', deco: null, region: 'pilze', solid: false, biome: 'pilze' });
      if (c.deco !== want.deco || c.h !== want.h || c.note !== want.note)
        bad.push(`${key(o.at)}: ${c.deco} statt ${want.deco}`);
      if (!c.solid && !reach.has(key(p))) bad.push(`${key(o.at)}: nicht erreicht`);
      if (c.solid && ![...Object.values(DIRS)].some(([dx, dy]) => reach.has(key([p[0] + dx, p[1] + dy]))))
        bad.push(`${key(o.at)}: nicht erreichbar`);
    }
    const o = orteOf(w)!;
    for (const p of o.seerosen) if (w.cell(...p).ground !== 'water') bad.push(`Seerose ${key(p)} nicht auf Wasser`);
    for (const p of o.spur) if (standHeight(w, [], ...p) === null || !reach.has(key(p))) bad.push(`Spur ${key(p)}`);
    expect(bad).toEqual([]);
  });

  it('Lieblingsorte bleiben frei: Marienkäfer, Hütchen, Kröte und Pustling wohnen an ihren Orten, nie auf einem Ort', () => {
    const w = pilzWorld(seed);
    const at = field(w);
    for (const species of ['marienkaefer', 'huetchen', 'kroete', 'pustling'] as const) {
      const home = w.spawns.get(animalId('pilze', species))!;
      const haunt = PILZE.animals.find((a) => a.species === species)!.at as readonly [number, number];
      expect(w.cell(...home).deco, species).toBeNull();
      expect(
        Math.max(Math.abs(home[0] - at(...haunt)[0]), Math.abs(home[1] - at(...haunt)[1])),
        species,
      ).toBeLessThanOrEqual(2);
    }
  });
});

describe('Orte des Pilzwalds antworten', () => {
  it('Hüpfhut: Betreten federt, die Figur hüpft, der Marienkäfer in der Nähe fliegt auf; einmal je Mal, höchstens alle 2 s', () => {
    const w = W1();
    const p = field(w)(...(PILZE.orte.huepfhuete[0]!.slice(0, 2) as [number, number]));
    const bug = animalAt(w, 'marienkaefer', [p[0] + 3, p[1]]);
    const r = into(awake(w, p, { animals: [bug] }), w, p, (c) => c.deco !== 'huepfhut');
    expect(orte(r.events)).toEqual([
      { type: 'pilzort', x: p[0], y: p[1], ort: 'hut', n: 2, greets: [bug.id], trick: 'loop' },
    ]);
    expect(r.events.some((e) => e.type === 'hop')).toBe(true);
    expect(r.s.player).toMatchObject({ x: p[0], y: p[1] });
    // stehen bleiben: nichts mehr; herunter und gleich wieder hinauf (in 2 s): still
    const back = run(r.s, w, [{ type: 'tick' }, { type: 'tick' }]);
    expect(orte(back.events)).toEqual([]);
    const [from, dir] = besideOf(w, p, (c) => c.deco !== 'huepfhut');
    const opp = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
    const again = run(r.s, w, [
      { type: 'move', dir: opp, fresh: true },
      { type: 'move', dir, fresh: true },
    ]);
    expect(again.s.player).toMatchObject({ x: p[0], y: p[1] });
    expect(from).toBeDefined();
    expect(orte(again.events)).toEqual([]);
    const later = run({ ...again.s, tick: again.s.tick + ANSWER_TICKS.hut }, w, [
      { type: 'move', dir: opp, fresh: true },
      { type: 'move', dir, fresh: true },
    ]);
    expect(orte(later.events).map((e) => e.ort)).toEqual(['hut']);
  });

  it('Pustepilz: Dagegenlaufen pustet eine Sporenwolke, die Figur bleibt stehen; er wird kleiner und wächst über Minuten nach', () => {
    const w = W1();
    const [u, v, size] = PILZE.orte.pustepilze[0]!;
    const p = field(w)(u, v);
    const s0 = awake(w, p);
    const r = into(s0, w, p);
    expect(orte(r.events)).toEqual([{ type: 'pilzort', x: p[0], y: p[1], ort: 'puste', n: size }]);
    expect(r.s.player).not.toMatchObject({ x: p[0], y: p[1] });
    expect(r.events.some((e) => e.type === 'bump')).toBe(false);
    const t = r.s.tick;
    expect(pusteSize(...p, t)).toBeCloseTo(PUSTE_SMALL);
    expect(pusteSize(...p, t + PILZE.orte.regrow / 2)).toBeGreaterThan(PUSTE_SMALL);
    expect(pusteSize(...p, t + PILZE.orte.regrow)).toBe(1);
    expect(PILZE.orte.regrow).toBeGreaterThanOrEqual(600); // über Minuten
    // gleich noch einmal dagegen: still, solange die Wolke steigt
    const [from, dir] = besideOf(w, p);
    const again = run({ ...r.s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
    expect(orte(again.events)).toEqual([]);
  });

  it('gehaltener Pfeil gegen einen Glockenpilz oder Pustepilz: eine Antwort, nicht alle 2 s wie ein Takt; neu von woanders', () => {
    const w = W1();
    const at = field(w);
    const bell = at(...glockenSpots()[0]!);
    const puff = at(...(PILZE.orte.pustepilze[0]!.slice(0, 2) as [number, number]));
    for (const p of [bell, puff]) {
      forgetOrte();
      const [from, dir] = besideOf(w, p);
      const here = (events: readonly GameEvent[]) => orte(events).filter((e) => e.x === p[0] && e.y === p[1]);
      // 40 Schritte mit gehaltenem Pfeil, dazwischen je drei Takte (12 s, länger als jede Sperre von 2 s oder 4,5 s)
      let cur: Run = { s: { ...awake(w, from), player: { x: from[0], y: from[1], dir } }, events: [] };
      const held: Ort[] = [];
      for (let i = 0; i < 40; i++) {
        cur = run(cur.s, w, [
          { type: 'tick' },
          { type: 'tick' },
          { type: 'tick' },
          i ? { type: 'move', dir } : { type: 'move', dir, fresh: true },
        ]);
        held.push(...here(cur.events));
      }
      expect(held, key(p)).toHaveLength(1);
      expect(cur.s.player).toMatchObject({ x: from[0], y: from[1] });
      // einmal woandershin (oder in eine andere Richtung), dann wieder dagegen: Er antwortet wieder
      const opp = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
      const again = run({ ...cur.s, tick: cur.s.tick + 100 }, w, [
        { type: 'move', dir: opp, fresh: true },
        { type: 'move', dir, fresh: true },
        { type: 'move', dir, fresh: true },
      ]);
      expect(here(again.events), key(p)).toHaveLength(1);
    }
  });

  it('Tanzkreis: an jedem Glockenpilz, an den die Figur herankommt, ein Ton; Hütchen drehen sich beim Hineingehen', () => {
    const w = W1();
    const at = field(w);
    const bells = glockenSpots().map((s) => at(...s));
    bells.forEach((b, i) => expect(w.cell(...b)).toMatchObject({ deco: 'glockenpilz', note: i, solid: true }));
    // von außen neben den ersten Glockenpilz (Osten), Hütchen in der Nähe
    const b0 = bells[0]!;
    const centre = at(...PILZE.orte.glocken.at);
    const hut = animalAt(w, 'huetchen', centre);
    const out = besideOf(w, b0, () => true)[0];
    const s = awake(w, [out[0] + (out[0] - b0[0]) * 2, out[1] + (out[1] - b0[1]) * 2], { animals: [hut] });
    // hinlaufen, bis eine Glocke klingt
    let cur: Run = { s, events: [] };
    const dx = Math.sign(b0[0] - s.player.x);
    const dy = Math.sign(b0[1] - s.player.y);
    const dir: Dir = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
    const all: Ort[] = [];
    for (let i = 0; i < 4 && !all.length; i++) {
      cur = run(cur.s, w, [{ type: 'move', dir, fresh: true }]);
      all.push(...orte(cur.events));
    }
    expect(all.length).toBeGreaterThanOrEqual(1);
    expect(all.every((e) => e.ort === 'glocke')).toBe(true);
    expect(all[0]!.greets).toEqual([hut.id]);
    expect(all[0]!.trick).toBe('twirl');
    // stehen bleiben: nichts mehr
    expect(orte(run(cur.s, w, [{ type: 'tick' }, { type: 'tick' }]).events)).toEqual([]);
    // dagegenlaufen: nickt und klingt (wenn er nicht gerade klang)
    const bump = into(awake(w, b0, { tick: 9000 }), w, b0);
    expect(orte(bump.events).map((e) => [e.ort, e.n])).toEqual([['glocke', 0]]);
  });

  it('Tauteich: Schöpfen am Ufer lässt Ringe laufen, die Kröte blinzelt; der Krötenstein weckt sie, die Seerosen öffnen sich', () => {
    const w = W1();
    const o = orteOf(w)!;
    const toad = animalAt(w, 'kroete', besideOf(w, o.stein, (c) => c.deco !== 'kroetenstein')[0]);
    // Wasser schöpfen: vom Ufer, zu dem Glitzi führt, ins Wasser laufen
    const s0 = awake(w, o.stein, { animals: [toad], bucket: false });
    const shore = ORTE_SIGHTS.find((x) => x.id === 'pilze:tauteich')!.cells(w, s0)[0]!;
    const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => w.cell(shore[0] + dx, shore[1] + dy).ground === 'water',
    )![0];
    const t = run(awake(w, shore, { animals: [{ ...toad, x: shore[0] + 2, y: shore[1] }], bucket: false }), w, [
      { type: 'move', dir, fresh: true },
    ]);
    expect(t.events.some((e) => e.type === 'fill')).toBe(true);
    expect(orte(t.events)).toEqual([
      expect.objectContaining({ type: 'pilzort', ort: 'teich', greets: [toad.id], trick: 'blink' }),
    ]);
    expect(orteScore(orte(t.events)[0]!)!.length).toBeGreaterThan(0);
    expect(orteBodies(run(t.s, w, [{ type: 'tick' }]).s, w, AT).some((b) => b.id.startsWith('pilze:ring'))).toBe(true);
    forgetOrte();
    const st = into(awake(w, o.stein, { animals: [toad] }), w, o.stein, (c) => c.deco !== 'kroetenstein');
    expect(st.s.player).toMatchObject({ x: o.stein[0], y: o.stein[1] });
    expect(orte(st.events)).toEqual([
      { type: 'pilzort', x: o.stein[0], y: o.stein[1], ort: 'stein', n: 0, greets: [toad.id] },
    ]);
    // die Seerosen öffnen sich im Bild
    const open = orteBodies(st.s, w, AT).filter((b) => b.id.startsWith('pilze:seerose'));
    expect(open).toHaveLength(3);
    const shut = orteBodies({ ...st.s, tick: st.s.tick + ANSWER_TICKS.stein }, w, AT).filter((b) =>
      b.id.startsWith('pilze:seerose'),
    );
    const later = orteBodies({ ...st.s, tick: st.s.tick + 25 }, w, AT).filter((b) => b.id.startsWith('pilze:seerose'));
    expect(later[0]!.key).toBe('pilze:seerose:1');
    expect(shut[0]!.key).toBe('pilze:seerose:0');
  });

  it('Glitzerspur: auf jedem ihrer Felder funkelt sie kurz unter den Füßen, still', () => {
    const w = W1();
    const o = orteOf(w)!;
    const p = o.spur[3]!;
    const r = into(awake(w, p), w, p);
    expect(orte(r.events)).toEqual([{ type: 'pilzort', x: p[0], y: p[1], ort: 'spur', n: 0 }]);
    expect(orteScore(orte(r.events)[0]!)).toEqual([]);
    expect(orteBodies(r.s, w, AT).some((b) => b.id.startsWith('pilze:funke'))).toBe(true);
    expect(orteBodies(r.s, w, { ...AT, reduced: true }).some((b) => b.id.startsWith('pilze:funke'))).toBe(false);
  });

  it('nicht im Schlaf, nicht im Fahrzeug, nicht außerhalb des Pilzwalds; nichts von selbst in 10 Minuten', () => {
    const w = W1();
    const p = field(w)(...(PILZE.orte.huepfhuete[1]!.slice(0, 2) as [number, number]));
    const [from, dir] = besideOf(w, p, (c) => c.deco !== 'huepfhut');
    const events: { type: string }[] & { push(...e: never[]): number } = [] as never;
    const s = awake(w, from, { sleeping: true });
    ORTE_RULES.step({ ...s, player: { x: p[0], y: p[1], dir } }, w, 'move', events, () => true);
    expect(events).toEqual([]);
    const riding = { ...s, sleeping: false, ride: { id: 'schlitten' }, player: { x: p[0], y: p[1], dir } };
    ORTE_RULES.step(riding as never, w, 'move', events, () => true);
    expect(events).toEqual([]);
    // eine Welt ohne Pilzwald: nichts
    const plain = worldOf(1);
    ORTE_RULES.step(awake(plain, plain.homes.lichtung.bed), plain, 'move', events, () => true);
    expect(events).toEqual([]);
    // 10 Minuten stehen auf dem Krötenstein, am Bett: still
    for (const at of [orteOf(w)!.stein, w.homes.pilze.wake[0]!]) {
      forgetOrte();
      let cur = awake(w, at);
      const all: GameEvent[] = [];
      for (let i = 0; i < 6000; i++) {
        const r = step(cur, w, { type: 'tick' }, undefined, undefined, [PILZE_PACK]);
        cur = r.state;
        all.push(...r.events);
      }
      expect(orte(all)).toEqual([]);
    }
  });
});

describe('Pilze sprießen', () => {
  it('wie auf der Lichtung (`grown`): zwei, drei Stellen je Tag auf freiem Moos in der Hutfarbe der Gegend; was gewachsen ist, bleibt', () => {
    const w = W1();
    const cells: Point[] = [];
    for (let y = -150; y <= 150; y++)
      for (let x = -150; x <= 150; x++) if (w.cell(x, y).region === 'pilze') cells.push([x, y]);
    const sprouted = (day: number) =>
      cells.filter(
        (p) => w.cell(...p).deco !== 'pilzchen' && grown(w.seed, day, ...p, w.cell(...p)).deco === 'pilzchen',
      );
    expect(sprouted(0)).toEqual([]);
    const hats = new Set<string>(Object.values(PILZE_COLORS.hut).map((h) => h.cap[0]));
    let before = new Set<string>();
    for (let day = 1; day <= 30; day++) {
      const now = sprouted(day);
      const keys = new Set(now.map(key));
      for (const k of before) expect(keys.has(k), `Tag ${day}: ${k} bleibt`).toBe(true);
      before = keys;
      for (const p of now) {
        const c = w.cell(...p);
        expect(c).toMatchObject({ region: 'pilze', ground: 'moss', deco: null, solid: false });
        expect(c.garden).toBeUndefined();
        expect(hats.has(c.color!)).toBe(true);
        const g = grown(w.seed, day, ...p, c);
        expect(g.note).toBeGreaterThanOrEqual(1);
        expect(g.note).toBeLessThanOrEqual(3);
        expect(view.decos.pilzchen!(w, g, ...p, {} as never)).toEqual(view3d.decos.pilzchen!(w, g, ...p, {} as never));
      }
    }
    // im Schnitt zwei, drei neue Stellen je Morgen
    expect(before.size / 30).toBeGreaterThanOrEqual(1.5);
    expect(before.size / 30).toBeLessThanOrEqual(4);
    // nie auf den Plätzen (Lieblingsorte, Tanzkreis) und nicht am Pilzbett (Vorplatz), wie die kleinen Pilze des Grundrisses
    const at = field(w);
    for (const o of orteCells()) expect(before.has(key(at(...o.at)))).toBe(false);
    expect(cells.some((p) => before.has(key(p)) && w.cell(...p).garden)).toBe(false);
  });
});

describe('Hinführen und Töne', () => {
  it('Glitzi führt still zu Hüpfhüten, Pustepilzen, Tanzkreis, Tauteich und Krötenstein; gefunden mit ihrer ersten Antwort', () => {
    const w = W1();
    const s = initialState(w);
    expect(ORTE_SIGHTS.map((x) => x.id)).toEqual([
      'pilze:huepfhuete',
      'pilze:pustepilze',
      'pilze:tanzkreis',
      'pilze:tauteich',
      'pilze:kroetenstein',
    ]);
    for (const sight of ORTE_SIGHTS) {
      const cells = sight.cells(w, s);
      expect(cells.length, sight.id).toBeGreaterThan(0);
      const call = sight.call(w, cells[0]!) as Ort;
      expect(orteScore(call), sight.id).toEqual([]); // gerufen wird still
      expect(PILZORT_SIGHT[call.ort]).toBe(sight.id);
      expect(GOLDS).not.toContain(sight.color.toLowerCase());
    }
    expect(PILZORT_SIGHT.spur).toBeNull();
  });

  it('Töne sanft und kurz: Hüpfhut je Größe, Glockenpilze in C-Pentatonik, Stein mit dem „ung“ der Kröte, Spur still', () => {
    const tone = (ort: Ort['ort'], n = 0) => orteScore({ type: 'pilzort', x: 0, y: 0, ort, n })!;
    const hz = [0, 1, 2].map((n) => tone('hut', n)[0]![0]);
    expect(new Set(hz).size).toBe(3);
    const penta = [0, 2, 4, 7, 9];
    for (let n = 0; n < 8; n++) {
      const [f] = tone('glocke', n)[0]!;
      const semis = Math.round(12 * Math.log2(f / 261.63));
      expect(penta).toContain(((semis % 12) + 12) % 12);
    }
    expect(tone('stein')[0]![0]).toBe(220);
    expect(tone('spur')).toEqual([]);
    for (const ort of ['hut', 'puste', 'glocke', 'teich', 'stein'] as const)
      for (const [f, len, wave, gain] of tone(ort, 2)) {
        expect(gain).toBeLessThanOrEqual(0.11);
        expect(len).toBeLessThanOrEqual(0.6);
        if (wave !== RAUSCHEN) {
          expect(f).toBeGreaterThanOrEqual(220);
          expect(f).toBeLessThanOrEqual(880 * 1.5);
        }
      }
    expect(orteScore({ type: 'meet' } as never)).toBeUndefined();
    for (const t of Object.values(ANSWER_TICKS)) expect(t).toBeGreaterThanOrEqual(20); // höchstens einmal in 2 s je Ort
    expect(view.score!({ type: 'pilzort', x: 0, y: 0, ort: 'glocke', n: 3 })).toEqual(tone('glocke', 3));
  });
});

describe('Bild der Orte', () => {
  it('in 2D und 3D dieselben Quader; Körper im ganzen Pilzwald, auch fern der Figur; kein Gold, Rot nur auf Hüten', () => {
    const w = W1();
    const at = field(w);
    for (const d of ORTE_DECOS) {
      expect(view.decos[d], d).toBeDefined();
      expect(view3d.decos[d], d).toBeDefined();
    }
    const cells = orteCells().map((o) => at(...o.at));
    for (const p of cells) {
      const c = w.cell(...p);
      const a = view.decos[c.deco!]!(w, c, ...p, {} as never);
      const b = view3d.decos[c.deco!]!(w, c, ...p, {} as never);
      expect(a).toEqual(b);
      expect(a).toEqual(orteBoxes(c, ...p));
    }
    const s = awake(w, at(...PILZE.orte.glocken.at), { day: 3 });
    const bodies = orteBodies(s, w, AT);
    // vom Pilzbett aus (fast 60 Felder bis zum Tanzkreis) dieselben: jeder Hut, Pustepilz, jede Glocke, Seerose, Spur
    const bed = orteBodies(awake(w, w.homes.pilze.wake[0]!, { day: 3 }), w, AT);
    expect(bed.map((b) => b.id)).toEqual(bodies.map((b) => b.id));
    const count = (k: string) => bodies.filter((b) => b.id.split(':')[1] === k).length;
    expect(count('hut')).toBe(PILZE.orte.huepfhuete.length);
    expect(count('puste')).toBe(PILZE.orte.pustepilze.length);
    expect(count('glocke')).toBe(PILZE.orte.glocken.n);
    expect(count('seerose')).toBe(PILZE.orte.seerosen.length);
    expect(count('spur')).toBe(PILZE.orte.spur.length);
    const colors = new Set(bodies.flatMap((b) => b.parts.flatMap((p) => [p[6], p[7]])).filter((c): c is string => !!c));
    for (const c of colors) expect(GOLDS).not.toContain(c.toLowerCase());
    const reds = [...colors].filter((c) => red(c) > 90);
    const hats = [
      ...Object.values(PILZE_COLORS.hut).flatMap((h) => [...h.cap, ...h.kuppe]),
      ...PILZE_COLORS.orte.glocke, // die Glocken der Glockenpilze sind Hüte (orange wie am Tanzkreis)
      ...PILZE_COLORS.orte.spitze,
    ];
    for (const c of reds) expect(hats, c).toContain(c);
    // dazu das Blatt der Hutrutsche (PZ8, mitwachsen-hutrutsche.test.ts), das Karussell (PZ9, mitwachsen-karussell.test.ts),
    // das Schirmchen (#352 F6, mitwachsen-schirmchen.test.ts) und Tau und Dunst des Morgens (PZ12, mitwachsen-pilze-licht.test.ts); seit #255 X7b die Hutklappe zum Lichternetz
    // (#327: von Anfang an, verschlossen; mitwachsen-lichternetz-tuer.test.ts); seit #352 F5 die Schneckenbahn mit ihren
    // Halteplätzen (mitwachsen-schneckenbahn.test.ts)
    expect(view.bodies!(s, w, AT)).toEqual([
      ...bodies,
      ...hutrutscheBodies(s, w, AT),
      ...karussellBodies(s, w, AT),
      ...schneckeBodies(s, w, AT),
      ...schirmchenBodies(s, w, AT),
      ...lichtBodies(s, w, AT),
      ...hutklappeBodies(s, w, AT),
    ]);
  });

  it('der Krötenstein: drei Lagen übereinander, nach oben schmaler, oben Moos auf seiner Höhe, alles im eigenen Feld (Review PZ14)', () => {
    const w = W1();
    const p = field(w)(...PILZE.orte.stein);
    const c = w.cell(...p);
    expect(c.deco).toBe('kroetenstein');
    const boxes = orteBoxes(c, ...p);
    const stein = boxes.filter((b) => b[6] === PILZE_COLORS.orte.stein[0]);
    expect(stein).toHaveLength(3);
    const area = stein.map((b) => b[3] * b[4]);
    expect(area[0]!).toBeGreaterThan(area[2]!);
    expect(area[1]!).toBeGreaterThan(area[2]!);
    for (let i = 1; i < stein.length; i++) expect(stein[i]![2]).toBeCloseTo(stein[i - 1]![2] + stein[i - 1]![5], 5);
    // die Lagen sind gegeneinander versetzt (kein gerader Klotz)
    expect(new Set(stein.map((b) => b[1].toFixed(2))).size).toBeGreaterThan(1);
    expect(Math.max(...boxes.map((b) => b[2] + b[5]))).toBeCloseTo(c.h, 5);
    const top = boxes.find((b) => Math.abs(b[2] + b[5] - c.h) < 1e-6)!;
    expect(top[6]).toBe(PILZE_COLORS.orte.moos[0]);
    // der Moosbart hängt vorn (zur Kamera) unter dem Moos obenauf und ragt deutlich über die mittlere Lage hinaus
    const front = Math.max(...stein.slice(1).map((b) => b[1] + b[4]));
    const bart = boxes.find((b) => b[6] === PILZE_COLORS.orte.moos[0] && b[2] + b[5] < c.h - 1e-6)!;
    expect(bart).toBeDefined();
    expect(bart[1] + bart[4] - front).toBeGreaterThanOrEqual(0.04);
    expect(bart[2] + bart[5]).toBeLessThanOrEqual(top[2] + 1e-6);
    for (const [x, y, , bw, bd] of boxes) {
      expect(x).toBeGreaterThanOrEqual(p[0]);
      expect(y).toBeGreaterThanOrEqual(p[1]);
      expect(x + bw).toBeLessThanOrEqual(p[0] + 1);
      expect(y + bd).toBeLessThanOrEqual(p[1] + 1);
    }
  });

  it('antwortet ein Ort, bewegt sich sein Bild; bei reduzierter Bewegung steht es still', () => {
    const w = W1();
    const p = field(w)(...(PILZE.orte.pustepilze[2]!.slice(0, 2) as [number, number]));
    const r = into(awake(w, p), w, p);
    const t = r.s.tick + 5;
    expect(answering(t).map((a) => a.what)).toEqual(['puste']);
    const moving = orteBodies({ ...r.s, tick: t }, w, AT);
    expect(moving.some((b) => b.id.startsWith('pilze:spore'))).toBe(true);
    const calm = orteBodies({ ...r.s, tick: t }, w, { ...AT, calm: true });
    expect(calm.some((b) => b.id.startsWith('pilze:spore'))).toBe(false);
    // nach der Antwort wieder still
    expect(
      orteBodies({ ...r.s, tick: r.s.tick + ANSWER_TICKS.puste + 1 }, w, AT).some((b) =>
        b.id.startsWith('pilze:spore'),
      ),
    ).toBe(false);
  });
});
