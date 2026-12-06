// Kein stummer Platz in der Lava-Welt (#137 Aufgabe 2): Jeder Ort, der nach Spielen aussieht, antwortet, wenn die Figur
// hineinläuft (Glutstern, Dampfgarten, Dampfloch, warmes Becken, Blubberschlamm, nach dem Öffnen die Plattenreihe vor
// dem Lavator), einmal je Mal, nie während er noch antwortet; Bild in 2D und 3D gleich (Körper), mit Feuer und Funken am
// Glutstern, bei reduzierter Bewegung still; Töne tief und warm, kein Takt. Ganze Welten: Seeds wie die anderen Tests
// der Lava-Welt (im tiefen Lauf 1–20).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { animalId, type Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import type { LavaOrt, PackEvent } from '../../mitwachsen-pack-types';
import { SIGHT_OF } from '../../mitwachsen-sight';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { ANSWER_TICKS, answering, forgetAnswers, gardenMid } from './mitwachsen-lava-antwort';
import {
  ANSWER_SCORE,
  FLAME_TALL,
  PLATE_MS,
  PlattenTritt,
  answerBodies,
  answerScore,
} from './mitwachsen-lava-antwort-look';
import { orteOf } from './mitwachsen-lava-orte-look';
import { STAR_TOP } from './mitwachsen-lava-orte';
import { ROW, withPlatten } from './mitwachsen-lava-save';
import { poolCells } from './mitwachsen-lava-tiere-look';
import { fieldsOf, lavaField } from './mitwachsen-lava-wetter';
import { MUD } from './mitwachsen-lava-wetter-look';
import { rowAt } from './mitwachsen-puenktchen';
import { blubb } from './mitwachsen-puenktchen-look';
import { pack } from '.';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));
beforeEach(() => forgetAnswers());

const SEEDS = seedsFor(seedRange(1, 20));
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const DIRS = [
  ['e', 1, 0],
  ['w', -1, 0],
  ['s', 0, 1],
  ['n', 0, -1],
] as const;

/** Ein Spiel: der Zustand, den jeder Schritt ersetzt */
type G = { s: State };
function play(g: G, w: World, cmd: Cmd): GameEvent[] {
  const r = step(g.s, w, cmd, undefined, undefined, [pack]);
  g.s = r.state;
  return r.events;
}

/** Die Figur steht neben (x, y) auf begehbarem Boden der Lava-Welt, ohne Tiere; liefert Spiel und Richtung zum Ort */
function beside(w: World, [x, y]: Point): { g: G; dir: (typeof DIRS)[number][0] } {
  for (const [dir, dx, dy] of DIRS) {
    const [px, py] = [x - dx, y - dy];
    const c = w.cell(px, py);
    if (c.solid || c.deco || standHeight(w, ['lava'], px, py) === null) continue;
    if (Math.abs(c.h - w.cell(x, y).h) > 1) continue;
    const s0 = initialState(w);
    const s: State = {
      ...s0,
      sleeping: false,
      wokeAt: -1000,
      openGates: [...s0.openGates, 'lava'],
      player: { ...s0.player, x: px, y: py, dir },
      animals: [],
      tick: 5000,
    };
    return { g: { s }, dir };
  }
  throw new Error(`kein Platz neben ${x},${y}`);
}

/** Die Orte der Welt, die antworten, je Art: ein Feld (der erste) */
function places(w: World): Record<Exclude<LavaOrt, 'wach'>, Point> {
  const field = lavaField(w)!;
  const vents = orteOf(w, 'dampfloch');
  const [gx, gy] = field(...LAVA.orte.dampfgarten.at);
  return {
    stern: field(...LAVA.orte.glutriss),
    garten: [gx, gy],
    loch: vents[0]!,
    becken: poolCells(w)[0]!,
    schlamm: fieldsOf(w, MUD)[0]!,
  };
}
const SOLID: readonly LavaOrt[] = ['stern', 'loch', 'schlamm'];
const answers = (ev: readonly GameEvent[]) =>
  ev.flatMap((e) => (e.type === 'lavaort' ? [(e as { ort: LavaOrt }).ort] : []));

describe('Kein stummer Platz (#137 Aufgabe 2): Regeln', () => {
  it.each(SEEDS)(
    'Seed %i: jeder Ort antwortet beim Hineinlaufen, fest bleibt die Figur stehen, ohne Anstoßen',
    (seed) => {
      const w = lavaWorld(seed);
      for (const [ort, at] of Object.entries(places(w)) as [Exclude<LavaOrt, 'wach'>, Point][]) {
        const { g, dir } = beside(w, at);
        const ev = play(g, w, { type: 'move', dir });
        expect(answers(ev), `${seed} ${ort}`).toEqual([ort]);
        const there = g.s.player.x === at[0] && g.s.player.y === at[1];
        expect(there, `${seed} ${ort}: läuft hinein`).toBe(!SOLID.includes(ort));
        expect(ev.some((e) => e.type === 'bump')).toBe(false);
      }
    },
  );

  it.each(SEEDS)(
    'Seed %i: die Mitte des Dampfgartens ist das einzige Feld mit allen sechs Dampflöchern ringsum',
    (seed) => {
      const w = lavaWorld(seed);
      const vents = orteOf(w, 'dampfloch');
      expect(vents).toHaveLength(6);
      const mids: Point[] = [];
      const [x0, y0] = vents[0]!;
      for (let y = y0 - 5; y <= y0 + 5; y++)
        for (let x = x0 - 5; x <= x0 + 5; x++) if (gardenMid(x, y, (a, b) => w.cell(a, b))) mids.push([x, y]);
      expect(mids).toEqual([places(w).garten]);
      expect(w.cell(...places(w).garten).deco).toBeNull();
    },
  );

  it('antwortet nicht noch einmal, solange er antwortet, danach wieder; nie im Schlaf des Bilds', () => {
    const w = lavaWorld(1);
    const at = places(w).stern;
    const { g, dir } = beside(w, at);
    expect(answers(play(g, w, { type: 'move', dir }))).toEqual(['stern']);
    const start = g.s.tick;
    expect(answering(g.s.tick).map((a) => a.what)).toEqual(['stern']);
    while (g.s.tick - start < ANSWER_TICKS.stern - 1) {
      expect(answers(play(g, w, { type: 'move', dir }))).toEqual([]); // dagegenlaufen: still
      play(g, w, { type: 'tick' });
    }
    while (g.s.tick - start < ANSWER_TICKS.stern) play(g, w, { type: 'tick' });
    expect(answering(g.s.tick)).toEqual([]);
    expect(answers(play(g, w, { type: 'move', dir }))).toEqual(['stern']);
  });

  it('eine neue Welt (Takt wieder bei 0) vergisst die Antworten des alten Spiels: nichts spielt von selbst', () => {
    const w = lavaWorld(3);
    const at = places(w).stern;
    const { g, dir } = beside(w, at);
    expect(answers(play(g, w, { type: 'move', dir }))).toEqual(['stern']);
    const old = g.s.tick;
    expect(answering(old)).toHaveLength(1);
    // neue Welt: der Takt beginnt vorn
    expect(answering(3)).toEqual([]);
    // später erreicht der neue Takt die Zeit der alten Antwort: still
    expect(answering(old + 2)).toEqual([]);
    // und echtes Hineinlaufen in diesem Fenster wird nicht als „antwortet noch“ verschluckt
    const { g: g2, dir: d2 } = beside(w, at);
    g2.s = { ...g2.s, tick: old + 2 };
    expect(answers(play(g2, w, { type: 'move', dir: d2 }))).toEqual(['stern']);
  });

  it('gewöhnlicher Boden, Rundweg und Farn antworten nicht; keine Sehenswürdigkeit', () => {
    const w = lavaWorld(7);
    const [bx, by] = w.homes.lava.bed;
    let quiet = 0;
    for (let y = by - 40; y <= by + 60; y += 3)
      for (let x = bx - 30; x <= bx + 30; x += 3) {
        const c = w.cell(x, y);
        if (c.deco || c.solid || c.bath || w.realm(x, y) !== 'lava') continue;
        if (gardenMid(x, y, (a, b) => w.cell(a, b))) continue;
        if (standHeight(w, ['lava'], x, y) === null) continue;
        const { g, dir } = beside(w, [x, y]);
        expect(answers(play(g, w, { type: 'move', dir }))).toEqual([]);
        quiet++;
      }
    expect(quiet).toBeGreaterThan(50);
    expect(SIGHT_OF.lavaort).toBeNull();
  });
});

describe('Der Feuersalamander auf dem Glutstern (#137 Aufgabe 5): der Platz tut etwas', () => {
  const SALAMANDER = animalId('lava', 'feuersalamander');

  /** Wach in der Lava-Welt, nur der erste Feuersalamander; die Figur zwei Felder vor dem Stern, zu ihm gewandt */
  function before(w: World): { g: G; dir: (typeof DIRS)[number][0]; star: Point; platz: Point } {
    const star = places(w).stern;
    const s0 = initialState(w, { openGates: ['eis', 'hoehle', 'wolken', 'lava'] });
    for (const [dir, dx, dy] of DIRS) {
      const platz: Point = [star[0] - dx, star[1] - dy];
      const from: Point = [star[0] - 2 * dx, star[1] - 2 * dy];
      if ([platz, from].some(([x, y]) => standHeight(w, ['lava'], x, y) === null || w.cell(x, y).solid)) continue;
      const s: State = {
        ...s0,
        sleeping: false,
        wokeAt: -1000,
        tick: 5000,
        player: { ...s0.player, x: from[0], y: from[1], dir },
        animals: s0.animals.filter((a) => a.id === SALAMANDER),
      };
      return { g: { s }, dir, star, platz };
    }
    throw new Error('kein Weg zum Stern');
  }

  it.each([1, 7, 42])(
    'Seed %i: Salamander auf dem Stern, Stern leuchtet beim Treffen (ohne Feuer durch ihn, stumm bis auf seinen Ruf)',
    (seed) => {
      const w = lavaWorld(seed);
      const { g, dir, star, platz } = before(w);
      const sal = () => g.s.animals.find((a) => a.id === SALAMANDER)!;
      // er liegt eingerollt auf dem Stern (fest, ein Sitzplatz) und bleibt dort, bis man ihn trifft
      expect(w.cell(...star)).toMatchObject({ deco: 'glutstern', solid: true, perch: STAR_TOP });
      expect([sal().x, sal().y, sal().mode]).toEqual([...star, 'wander']);
      for (let i = 0; i < 60; i++) play(g, w, { type: 'tick' });
      expect([sal().x, sal().y]).toEqual(star);
      // die Figur betritt den Glutriss-Platz: er wacht auf, der Stern leuchtet unter ihm auf
      const ev = play(g, w, { type: 'move', dir });
      expect([g.s.player.x, g.s.player.y]).toEqual(platz);
      expect(ev.filter((e) => e.type === 'lavaort')).toEqual([
        { type: 'lavaort', x: star[0], y: star[1], ort: 'wach' },
      ]);
      expect(answerScore(ev.find((e) => e.type === 'lavaort') as PackEvent)).toEqual([]); // stumm
      const lit = answerBodies(g.s, w, AT);
      expect(lit.map((b) => b.id)).toEqual([`lava:stern:risse:${star[0]},${star[1]}`]); // nur die Risse, kein Feuer
      // reduzierte Bewegung: nur ein ruhiges Aufhellen (ein festes Bild der Risse)
      const calm = answerBodies(g.s, w, { ...AT, reduced: true });
      expect(calm.map((b) => b.id)).toEqual(lit.map((b) => b.id));
      expect(answerBodies({ ...g.s, tick: g.s.tick + 9 }, w, { ...AT, reduced: true })).toEqual(calm);
      // ins Tier auf dem Stern laufen: das Treffen (sein Ruf), der Stern leuchtet noch
      const meet = play(g, w, { type: 'move', dir });
      expect(meet).toContainEqual(expect.objectContaining({ type: 'sing', id: SALAMANDER, first: true }));
      expect(g.s.met).toContain(SALAMANDER);
      expect(answering(g.s.tick).map((a) => [a.what, a.x, a.y])).toEqual([['wach', ...star]]);
      expect(sal().mode).toBe('follow');
      // geht das Kind weiter, folgt er und verlässt den Stern
      play(g, w, { type: 'move', dir: ({ e: 'w', w: 'e', s: 'n', n: 's' } as const)[dir] });
      expect([sal().x, sal().y]).toEqual(platz);
    },
  );

  it('gewöhnliche Felder neben dem Stern ohne Salamander darauf: still; einmal je Mal', () => {
    const w = lavaWorld(1);
    const { g, dir, star } = before(w);
    const empty: G = { s: { ...g.s, animals: [] } };
    expect(answers(play(empty, w, { type: 'move', dir }))).toEqual([]);
    expect(answers(play(g, w, { type: 'move', dir }))).toEqual(['wach']);
    // zurück und wieder auf den Platz, solange der Stern noch leuchtet: nichts Neues
    const back = ({ e: 'w', w: 'e', s: 'n', n: 's' } as const)[dir];
    play(g, w, { type: 'move', dir: back });
    expect(answers(play(g, w, { type: 'move', dir }))).toEqual([]);
    expect(answering(g.s.tick)).toHaveLength(1);
    expect(answering(g.s.tick)[0]).toMatchObject({ x: star[0], y: star[1], what: 'wach' });
  });
});

/* ---------- Bild ---------- */

const colorsOf = (bs: readonly RideBody[]) => bs.flatMap((b) => b.parts.flatMap((p) => [p[6], p[7] ?? p[6]]));
/** Bild eines Orts bei Fortschritt `p` (der Takt, an dem er antwortet, plus Bruchteil) */
function lookAt(w: World, ort: Exclude<LavaOrt, 'wach'>, p: number, at: Partial<RideAt> = {}): readonly RideBody[] {
  const where = places(w)[ort];
  const { g, dir } = beside(w, where);
  play(g, w, { type: 'move', dir });
  const t = p * ANSWER_TICKS[ort];
  const s = { ...g.s, tick: g.s.tick + Math.floor(t) };
  const bodies = answerBodies(s, w, { ...AT, now: 1000 * t, frac: t % 1, ...at });
  forgetAnswers();
  return bodies;
}

describe('Kein stummer Platz: Bild in 2D und 3D (Körper)', () => {
  const w = lavaWorld(42);

  it('Glutstern: Risse glühen auf, Feuerfontäne mit Rot und Funken, höchstens so hoch wie geplant, sinkt zurück', () => {
    const [x, y] = places(w).stern;
    const z = w.cell(x, y).h;
    expect(lookAt(w, 'stern', 0.02).map((b) => b.id)).toEqual([`lava:stern:risse:${x},${y}`]);
    const mid = lookAt(w, 'stern', 0.5);
    const fire = mid.find((b) => b.id === `lava:stern:feuer:${x},${y}`)!;
    expect(fire).toBeDefined();
    expect(colorsOf([fire])).toContain(C.orte.flame.red);
    expect(Math.max(...fire.parts.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(FLAME_TALL + 0.05);
    expect(mid.filter((b) => b.key === 'lava:stern:funke').length).toBeGreaterThan(0);
    for (const b of mid) {
      expect(Math.hypot(b.x - x, b.y - y)).toBeLessThan(0.5); // eng beim Stern, nichts fliegt weg
      expect(b.z).toBeGreaterThanOrEqual(z);
    }
    expect(lookAt(w, 'stern', 0.97)).toEqual([]);
    expect(lookAt(w, 'stern', 1.01)).toEqual([]);
  });

  it('reduzierte Bewegung und ruhige Kamera: festes Bild ohne Flamme, gleich zu jeder Zeit', () => {
    for (const still of [{ reduced: true }, { calm: true }]) {
      const a = lookAt(w, 'stern', 0.2, still).map((b) => b.key);
      const b = lookAt(w, 'stern', 0.7, still).map((b) => b.key);
      expect(a).toEqual(['lava:stern:risse:3']);
      expect(b).toEqual(a);
    }
  });

  it('Dampfgarten pustet rund um die Figur nacheinander, Dampfloch, Becken und Schlamm zeigen sich', () => {
    const early = lookAt(w, 'garten', 0.05).length;
    const later = lookAt(w, 'garten', 0.5).length;
    expect(early).toBeGreaterThan(0);
    expect(later).toBeGreaterThan(early);
    expect(colorsOf(lookAt(w, 'garten', 0.5)).every((c) => c === C.steam.white || c === C.steam.shade)).toBe(true);
    expect(lookAt(w, 'loch', 0.5)).toHaveLength(1);
    expect(lookAt(w, 'becken', 0.5)).toHaveLength(5); // Welle und vier Tropfen
    expect(lookAt(w, 'schlamm', 0.4)[0]!.key).toMatch(/^lava:schlamm:gross:/);
    expect(lookAt(w, 'schlamm', 0.9)[0]!.key).toMatch(/^lava:dampf:/); // geplatzt: ein weißer Hauch
  });

  it('zwei gleiche Orte zugleich (zwei Felder des Beckens, zwei Dampflöcher): beide zeigen sich, jede Kennung einmal', () => {
    for (const [ort, cells] of [
      ['becken', poolCells(w).slice(0, 2)],
      ['loch', orteOf(w, 'dampfloch').slice(0, 2)],
    ] as const) {
      const [first, second] = cells as readonly Point[];
      const one = beside(w, first!);
      play(one.g, w, { type: 'move', dir: one.dir });
      const two = beside(w, second!);
      two.g.s = { ...two.g.s, tick: one.g.s.tick + 1 };
      expect(answers(play(two.g, w, { type: 'move', dir: two.dir })), ort).toEqual([ort]);
      const s = { ...two.g.s, tick: two.g.s.tick + 2 };
      const bodies = answerBodies(s, w, { ...AT, now: 300 });
      const ids = bodies.map((b) => b.id);
      expect(new Set(ids).size, ort).toBe(ids.length);
      const name = ort === 'becken' ? 'lava:becken:welle' : 'lava:loch';
      for (const [x, y] of [first!, second!]) expect(ids, `${ort} ${x},${y}`).toContain(`${name}:${x},${y}`);
      forgetAnswers();
    }
  });

  it('nichts im Schlaf', () => {
    const where = places(w).stern;
    const { g, dir } = beside(w, where);
    play(g, w, { type: 'move', dir });
    expect(answerBodies({ ...g.s, sleeping: true }, w, AT)).toEqual([]);
  });
});

/* ---------- Ton ---------- */

describe('Kein stummer Platz: Töne', () => {
  it('jeder Ort klingt einmal, tief und warm, leise, nie im Takt wiederholt', () => {
    for (const [ort, score] of Object.entries(ANSWER_SCORE) as [LavaOrt, readonly (readonly unknown[])[]][]) {
      // stumm nur das Aufwachen des Feuersalamanders auf dem Stern: Es klingt sein Ruf, wenn das Kind ihn trifft
      if (ort === 'wach') {
        expect(score).toEqual([]);
        continue;
      }
      expect(score.length, ort).toBeGreaterThan(0);
      for (const [f, , , gain] of score as readonly [number, number, string, number][]) {
        expect(f).toBeLessThan(1000);
        expect(gain).toBeLessThanOrEqual(0.08);
      }
      const ends = (score as readonly [number, number, string, number, number, number][]).map(
        ([, d, , , , t]) => t + d,
      );
      expect(Math.max(...ends), ort).toBeLessThan(ANSWER_TICKS[ort] / 10 + 0.5); // vorbei, wenn der Ort fertig ist
      expect(answerScore({ type: 'lavaort', x: 0, y: 0, ort })).toEqual([...score]);
    }
    expect(answerScore({ type: 'lavanum', x: 0, y: 0, n: 1 })).toBeUndefined();
  });
});

/* ---------- Plattenreihe vor dem Lavator ---------- */

describe('Kein stummer Platz: die Plattenreihe vor dem Lavator', () => {
  it.each(SEEDS)(
    'Seed %i: nach dem Öffnen klingt jede Platte unter den Füßen mit ihrem „blubb“, ein Wölkchen steigt',
    (seed) => {
      const w = lavaWorld(seed);
      const row = rowAt(w);
      expect(row.length).toBeGreaterThanOrEqual(ROW);
      const s0 = initialState(w);
      const base: State = {
        ...s0,
        sleeping: false,
        openGates: [...s0.openGates, 'lava'],
        packs: withPlatten(s0.packs, ROW),
      };
      const tritt = new PlattenTritt();
      const at = (x: number, y: number): State => ({ ...base, player: { ...base.player, x, y } });
      const [fx, fy] = row[0]!;
      expect(tritt.step(at(fx + 9, fy + 9), w, 0)).toEqual([]); // neue Welt: nur merken
      for (let k = ROW; k >= 1; k--) {
        const [x, y] = row[ROW - k]!;
        expect(tritt.step(at(x, y), w, 1000 * k), `Platte ${k}`).toEqual([blubb(k)]);
        expect(tritt.step(at(x, y), w, 1000 * k + 50)).toEqual([]); // stehen bleiben: still
        expect(tritt.bodies(w, { ...AT, now: 1000 * k + PLATE_MS / 2 })).toHaveLength(1);
        expect(tritt.bodies(w, { ...AT, now: 1000 * k + PLATE_MS })).toHaveLength(0);
      }
      // vor dem Öffnen (Pünktchen hüpft dort voraus) und im Fahrzeug: still
      const shut = new PlattenTritt();
      const [x1, y1] = row[ROW - 1]!;
      shut.step({ ...at(fx + 9, fy + 9), openGates: s0.openGates }, w, 0);
      expect(shut.step({ ...at(x1, y1), openGates: s0.openGates }, w, 100)).toEqual([]);
    },
  );
});
