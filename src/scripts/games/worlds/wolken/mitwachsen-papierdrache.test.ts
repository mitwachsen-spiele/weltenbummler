// Papierdrache am Pfahl und Rad des Pfaus (#71, Plan docs/games/wolkenwelt.md, Teil D): Bild des Pfahls (fein, im Feld,
// kein Gold), der Drache als Körper hoch über ihm (nur in der Wolkenwelt, tanzt im Wind, still bei reduzierter Bewegung
// und `calm`) in allen vier Lagen samt quer versetzter Welten; der Pfau bleibt beim Hüpfen auf dem Trampolin stehen und
// schlägt sein Rad auf, wenn die Figur aufhört (nicht während sie hüpft, nicht wenn er folgt), bleibt dabei stehen, Ton
// einmal je Rad (Rascheln und C–E–G), nichts gespeichert. Die Lage des Pfahls prüft mitwachsen-wolken.test.ts
// („Höhe und Himmel“, Füllung).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { haloCompact } from '../../../../lib/games/shade';
import { initialState, step, type Cmd, type State } from '../../mitwachsen-state';
import { createWorld, standHeight, type World } from '../../mitwachsen-world';
import { BAHN_PACK, BUILT, EIS_PACK, FAHRT_PACK, HOEHLE_PACK, WOLKEN_PACK } from '../../test-worlds';
import { kiteBodies, kitePole, kitePoleOf } from './mitwachsen-himmel';
import { FAN, fanning, trampolineSpots } from './mitwachsen-spielorte';
import { FAN_SCORE, fanAmbient, fanBodies } from './mitwachsen-spielorte-look';
import { wolkenField } from './mitwachsen-ferry';
import { view } from './view-2d';
import { view3d } from './view-3d';

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const AT = { now: 0, frac: 1, reduced: false, lit: false };
const GOLD = ['#ffd45a', '#f2b632', '#ffc83d'];
const SOFT_GLOW = new Set(['#ffe9a8', '#fff6c2', '#ffc06a']);
/**
 * Wenige Welten in allen vier Lagen, auch neben dem Gang gerückte (wie „Plätze (U6 #50)“); die Lage des Pfahls über alle
 * Seeds prüft mitwachsen-wolken.test.ts mit den Welten, die es dort schon gibt (jede Welt hier kostet gut 0,2 s)
 */
const PLACES = [1, 48, 123, 147, 273, 6];

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

function run(s: State, w: World, cmds: readonly Cmd[]): State {
  for (const c of cmds) s = step(s, w, c, undefined, undefined, RULES).state;
  return s;
}
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);

/** Wach in der Wolkenwelt am Wolkenbett (schon zu Gast) */
function awake(w: World): State {
  const s0 = initialState(w, {
    openGates: [...OPEN],
    packs: { wolken: { gast: 1 } },
    position: [...w.homes.wolken.bed],
  });
  return run(s0, w, [{ type: 'move', dir: 's' }, TICK]);
}

const colorsOf = (parts: readonly Part[]) => parts.flatMap((p) => [p[6], p[7] ?? p[6]]);

/** Fehler des Pfahls: fest, fein, im Feld, kein Gold */
function poleFaults(w: World, p: Point): string[] {
  const bad: string[] = [];
  const c = w.cell(...p);
  if (c.deco !== 'kitepole' || !c.solid || w.realm(...p) !== 'wolken') bad.push(`Pfahl ${c.deco}`);
  const boxes = kitePole(w, c, ...p, { now: 0, reduced: false, picked: {}, packs: {} }) ?? [];
  if (!boxes.some((b) => b[9]?.skin)) bad.push('Pfahl nicht fein');
  for (const b of boxes) {
    if (b[0] < p[0] || b[1] < p[1] || b[0] + b[3] > p[0] + 1 || b[1] + b[4] > p[1] + 1) bad.push('Pfahl ragt hinaus');
    if (GOLD.includes(b[6]) || GOLD.includes(b[7])) bad.push('Pfahl golden');
  }
  return bad;
}

/** Fehler des Drachen: nur in der Wolkenwelt, tanzt, still bei reduzierter Bewegung und `calm`, hoch, kein Gold */
function kiteFaults(w: World, p: Point): string[] {
  const bad: string[] = [];
  const home = initialState(w, { openGates: [...OPEN], position: [...w.homes.lichtung.bed] });
  if (kiteBodies(home, w, AT).length) bad.push('Drache auf der Lichtung');
  const s = awake(w);
  const at = (now: number, more = {}) => kiteBodies(s, w, { ...AT, now, ...more })[0];
  const [a, b] = [at(0), at(1500)];
  if (!a || !b) return ['kein Drache'];
  if (a.x === b.x && a.z === b.z) bad.push('tanzt nicht');
  for (const more of [{ reduced: true }, { calm: true }]) {
    const [q, r] = [at(0, more), at(1500, more)];
    const same = [q?.x === r?.x, q?.z === r?.z, q?.key === r?.key, q?.x === p[0]];
    if (same.includes(false)) bad.push(`nicht still ${JSON.stringify(more)}`);
  }
  // der Drache selbst hoch über dem Pfahl, kein Gold, kein Fleck am Boden
  const top = Math.max(...a.parts.map((q) => q[2] + q[5]));
  if (top < 2.5 || !a.aloft || a.foot !== 0) bad.push(`Drache zu tief ${top}`);
  if (colorsOf(a.parts).some((x) => x && GOLD.includes(x))) bad.push('Drache golden');
  return bad;
}

describe('Papierdrache am Pfahl: Bild', () => {
  it.each(PLACES)(
    'Seed %i: Pfahl fein und im Feld, der Drache hoch darüber, nur in der Wolkenwelt; er tanzt, still bei reduzierter Bewegung und calm',
    (seed) => {
      const w = worldFor(seed);
      const p = kitePoleOf(w);
      expect(p, `Seed ${seed}: kein Pfahl`).not.toBeNull();
      expect([...poleFaults(w, p!), ...kiteFaults(w, p!)], `Seed ${seed}`).toEqual([]);
    },
  );

  it('steht in 2D und 3D: Pfahl als Ding, der Drache als Körper', () => {
    expect(view.decos.kitepole).toBe(kitePole);
    expect(view3d.decos.kitepole).toBe(kitePole);
    const w = worldFor(1);
    const ids = view.bodies?.(awake(w), w, AT).map((b) => b.id) ?? [];
    expect(ids).toContain('wolken:drache');
  });
});

/** Die Figur neben der Mitte des Trampolins (auf einem Feld des Trampolins), ein Pfau zwei Felder daneben */
function atTrampoline(w: World, follow = false): { s: State; dir: Dir; pfau: string } {
  const at = wolkenField(w)!;
  const spots = trampolineSpots().map((p) => at(...p));
  const mid = spots[4]!;
  let s = awake(w);
  const pfau = s.animals.find((a) => a.species === 'pfau')!;
  const taken = new Set(spots.map(([x, y]) => `${x},${y}`));
  // ein freier Platz bis 3 Felder vom Trampolin, nicht darauf
  let spot: Point | undefined;
  for (let d = 2; d <= 3 && !spot; d++)
    for (const [dx, dy] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
      [d, d],
      [-d, -d],
    ] as const) {
      const q: Point = [mid[0] + dx, mid[1] + dy];
      if (!taken.has(`${q[0]},${q[1]}`) && standHeight(w, OPEN, ...q) !== null && !w.cell(...q).deco) {
        spot = q;
        break;
      }
    }
  const animals = s.animals
    .filter((a) => a.id === pfau.id || !taken.has(`${a.x},${a.y}`))
    .map((a) =>
      a.id === pfau.id
        ? { ...a, x: spot![0], y: spot![1], mode: follow ? ('follow' as const) : ('wander' as const), rest: 0 }
        : a,
    );
  const [from, dir] = (Object.entries(DIRS) as [Dir, readonly [number, number]][])
    .map(([d, [dx, dy]]): [Point, Dir] => [[mid[0] - dx, mid[1] - dy], d])
    .find(([q]) => taken.has(`${q[0]},${q[1]}`) && !animals.some((a) => a.x === q[0] && a.y === q[1]))!;
  s = { ...s, animals, followers: follow ? [pfau.id] : [], player: { x: from[0], y: from[1], dir } };
  return { s, dir, pfau: pfau.id };
}

describe('Rad des Pfaus am Trampolin', () => {
  it.each(PLACES)(
    'Seed %i: bleibt beim Hüpfen stehen, schlägt das Rad zur Kamera auf, wenn die Figur aufhört, bleibt stehen; Ton einmal; ein neuer Sprung klappt es zu; nichts gespeichert',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      const t = atTrampoline(w);
      let s = run(t.s, w, [{ type: 'move', dir: t.dir }]);
      const pf = () => s.animals.find((a) => a.id === t.pfau)!;
      const where = `${pf().x},${pf().y}`;
      if (fanning(s)) bad.push('Rad schon beim Sprung');
      s = run(s, w, ticks(FAN.after - 1));
      if (fanning(s)) bad.push('Rad zu früh');
      s = run(s, w, ticks(1));
      const f = fanning(s);
      if (!f?.ids.includes(t.pfau)) bad.push('kein Rad');
      const body = fanBodies(s, w, AT).find((b) => b.id === `pfau:rad:${t.pfau}`);
      if (body?.x !== pf().x || body.y !== pf().y || body.dir !== 's') bad.push('Rad nicht am Pfau');
      if (fanAmbient(s) !== FAN_SCORE) bad.push('kein Ton');
      if (fanAmbient(run(s, w, ticks(3))).length) bad.push('Ton doppelt');
      // offen bis zum Ende, dabei bleibt er stehen
      s = run(s, w, ticks(FAN.show - 1));
      if (!fanning(s)) bad.push('Rad zu kurz');
      if (`${pf().x},${pf().y}` !== where) bad.push('Pfau lief weg');
      s = run(s, w, ticks(1));
      if (fanning(s)) bad.push('Rad bleibt offen');
      if (JSON.stringify(s.packs) !== JSON.stringify(t.s.packs)) bad.push('gespeichert');
      // ein neuer Sprung klappt das Rad zu (dann hüpft er mit)
      const again = atTrampoline(w);
      let r = run(again.s, w, [{ type: 'move', dir: again.dir }, ...ticks(FAN.after + 2)]);
      if (!fanning(r)) bad.push('kein Rad beim zweiten Mal');
      const back = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
        ([, [dx, dy]]) => w.cell(r.player.x + dx, r.player.y + dy).deco === 'trampoline',
      )![0];
      r = run(r, w, [{ type: 'move', dir: back }]);
      if (fanning(r)) bad.push('Rad bleibt beim Hüpfen offen');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('kein Rad, wenn der Pfau der Figur folgt', () => {
    const w = worldFor(1);
    const t = atTrampoline(w, true);
    const s = run(t.s, w, [{ type: 'move', dir: t.dir }, ...ticks(FAN.after + 1)]);
    expect(fanning(s)?.ids ?? []).not.toContain(t.pfau);
  });

  it('Bild: neun Federn in den Bändern des Regenbogens hinter dem Pfau, Augen leuchten kompakt in Hellgelb; geht auf und zu, bei reduzierter Bewegung gleich ganz', () => {
    const w = worldFor(1);
    const t = atTrampoline(w);
    const s = run(t.s, w, [{ type: 'move', dir: t.dir }, ...ticks(FAN.after)]);
    const [first] = fanBodies(s, w, { ...AT, frac: 0 });
    const [mid] = fanBodies(run(s, w, ticks(10)), w, AT);
    const [reduced] = fanBodies(s, w, { ...AT, frac: 0, reduced: true });
    expect(first!.key).not.toBe(mid!.key);
    expect(reduced!.key).toBe(mid!.key);
    const parts = mid!.parts;
    expect(parts.filter((p) => !p[9]?.halo)).toHaveLength(9);
    for (const p of parts) {
      expect(p[0] + p[3]).toBeLessThan(-0.2); // hinter dem Körper
      expect(GOLD).not.toContain(p[6]);
      if (p[9]?.halo) {
        expect(SOFT_GLOW.has(p[6])).toBe(true);
        expect(haloCompact(p[3], p[4], p[5])).toBe(true);
      }
    }
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeGreaterThan(0.9); // höher als der Pfau
  });

  it('Ton: Rascheln, dann leise C–E–G', () => {
    const notes = FAN_SCORE.slice(1).map((n) => n[0]);
    expect(notes).toEqual([523.25, 659.25, 783.99]);
    for (const n of FAN_SCORE) expect(n[3]).toBeLessThanOrEqual(0.03);
  });
});
