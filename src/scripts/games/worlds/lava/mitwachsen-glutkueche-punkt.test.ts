// Pünktchen wartet mit dem Kochlöffel an der wachen Ofenklappe der Glutküche (#255 X4e, Hub-Seite „Hinein“: „Pünktchen
// bringt Jonas bis an die Ofenklappe und wartet draußen“), bis Jonas einmal drin war; solange sitzt er nicht am Bett.
// Nur mit `tryInside('glutkueche')`.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { DIRS, RIGHT, type Dir, type Part } from '../../../../lib/games/front';
import { markEntered } from '../../mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { LOEFFEL_HOLZ, LOEFFEL_PARTS, ofenklappeBodies, PUNKT_KLAPPE_PARTS } from './mitwachsen-glutkueche-tuer-look';
import { PLATTE_CELL, punktAnDerKlappe, punktSitz } from './mitwachsen-glutkueche-tuer';
import { yardOf } from './mitwachsen-lava';
import { KOMM_FOR, punktBump } from './mitwachsen-puenktchen';
import { dayBodies, KEEPER_PARTS } from './mitwachsen-puenktchen-look';
import { view } from './view-2d';

beforeEach(() => tryInside('glutkueche'));
afterEach(() => tryInside('glutkueche', false));

let cached: World | undefined;
const world = () => (cached ??= createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]));

describe('Glutküche: Pünktchen wartet mit dem Kochlöffel an der Klappe (#255 X4e)', () => {
  const AT = { now: 0, frac: 0, reduced: false, lit: true };
  /** Lava offen, Pünktchen zu Hause am warmen Stein; `wach`: die Klappe ist wach */
  function state(w: World, wach: boolean, entered = false): State {
    const innen = wach ? { wach: ['glutkueche'] } : {};
    const packs = { innen, lava: { punkt: { stage: 'offen' } } };
    const s = { ...initialState(w, { openGates: ['eis', 'wolken', 'lava'], packs }, 1, 4), sleeping: false };
    return entered ? { ...s, packs: markEntered(s.packs, 'glutkueche') } : s;
  }
  const at = (s: State, w: World) => ofenklappeBodies(s, w, AT).find((b) => b.id === 'lava:punkt:klappe');

  it('an der wachen Klappe, bis Jonas einmal drin war; dann wieder nur am Bett, nie an beiden Stellen', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const waits = state(w, true);
    expect(punktAnDerKlappe(waits.packs, 4)).toBe(true);
    const p = at(waits, w)!;
    expect(p.parts).toBe(PUNKT_KLAPPE_PARTS);
    // auf seiner Platte (Review X4e): der rechten Reihe, eine Platte vor der Klappe, nicht auf den Feldern davor
    const seat = punktSitz(way)!;
    expect([p.x, p.y]).toEqual(seat);
    expect(w.cell(...seat)).toMatchObject(PLATTE_CELL);
    expect(way.porch.some(([x, y]) => x === seat[0] && y === seat[1])).toBe(false);
    // die linke Reihe bleibt frei bis an die Klappe: der Nachbar seiner Platte quer zum Weg, vor dem Feld davor
    const [fx, fy] = DIRS[way.outward];
    const free = way.porch.find(([x, y]) => Math.abs(x + fx - seat[0]) + Math.abs(y + fy - seat[1]) === 1)!;
    expect(w.cell(free[0] + fx, free[1] + fy)).toMatchObject(PLATTE_CELL);
    expect(dayBodies(waits, w, AT)).toEqual([]);

    const inside = state(w, true, true);
    expect(punktAnDerKlappe(inside.packs, 4)).toBe(false);
    expect(at(inside, w)).toBeUndefined();
    expect(dayBodies(inside, w, AT).map((b) => b.id)).toContain('lava:punkt:tag');

    const asleep = state(w, false);
    expect(at(asleep, w)).toBeUndefined();
    expect(dayBodies(asleep, w, AT).map((b) => b.id)).toContain('lava:punkt:tag');
    // nachts liegt er am Bett (Bild der Nacht), nicht an der Klappe
    expect(at({ ...waits, sleeping: true }, w)).toBeUndefined();
  });

  it('der Kochlöffel steht aufrecht neben ihm, frei vom Körper, aus hellem Holz; kein Gold (Review X4e)', () => {
    const spoon = PUNKT_KLAPPE_PARTS.slice(KEEPER_PARTS.length);
    expect(spoon).toEqual(LOEFFEL_PARTS);
    const gold: string[] = Object.values(GOLD);
    for (const s of spoon) {
      expect([s[6], s[7]]).toEqual([LOEFFEL_HOLZ.side, LOEFFEL_HOLZ.top]);
      expect(gold).not.toContain(s[6]);
      expect(gold).not.toContain(s[7]);
    }
    // höher als Pünktchen, damit man ihn über der Schulter und in 2D sieht
    const top = (ps: readonly Part[]) => Math.max(...ps.map((q) => q[2] + q[5]));
    expect(top(spoon)).toBeGreaterThan(top(KEEPER_PARTS));
    // nicht unter ihm: im Grundriss überdeckt kein Teil des Löffels einen Teil seines Körpers
    for (const a of spoon) for (const b of KEEPER_PARTS) expect(overlap(rect(a), rect(b))).toBe(false);
  });

  it('frei von Klappe, Griff und Ofenhaus, wohin er auch schaut (Review X4e)', () => {
    const w = world();
    const s = state(w, true);
    const bodies = ofenklappeBodies(s, w, AT);
    const door = bodies.find((b) => b.id === 'lava:ofenklappe')!;
    const p = at(s, w)!;
    // nur was steht: der flache Schimmer auf den Platten (kaum höher als der Boden) darf unter ihm liegen
    const doorRects = door.parts.filter((q) => q[5] > 0.02).map((q) => place(q, door.x, door.y, door.dir));
    expect(doorRects.length).toBeGreaterThan(10);
    for (const dir of Object.keys(DIRS) as Dir[])
      for (const q of PUNKT_KLAPPE_PARTS) {
        const mine = place(q, p.x, p.y, dir);
        for (const d of doorRects) expect(overlap(mine, d)).toBe(false);
      }
  });

  it('ohne Schalter wartet er nie an der Klappe', () => {
    const w = world();
    const s = state(w, true);
    tryInside('glutkueche', false);
    expect(punktAnDerKlappe(s.packs, 4)).toBe(false);
  });
});

/** Grundriss eines Teils im Körper (vorn, rechts, tief, breit): [x0, y0, x1, y1] */
const rect = (q: Part): [number, number, number, number] => [q[0], q[1], q[0] + q[3], q[1] + q[4]];
/** Grundriss eines Teils auf der Karte, gedreht wie `drawModel` (lib/games/front.ts) */
function place(q: Part, cx: number, cy: number, dir: Dir): [number, number, number, number] {
  const [fx, fy] = DIRS[dir];
  const [rx, ry] = RIGHT[dir];
  const [ax, ay] = [cx + fx * q[0] + rx * q[1], cy + fy * q[0] + ry * q[1]];
  const [bx, by] = [cx + fx * (q[0] + q[3]) + rx * (q[1] + q[4]), cy + fy * (q[0] + q[3]) + ry * (q[1] + q[4])];
  return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
}
const overlap = (a: readonly number[], b: readonly number[]) =>
  a[0]! < b[2]! - 1e-9 && b[0]! < a[2]! - 1e-9 && a[1]! < b[3]! - 1e-9 && b[1]! < a[3]! - 1e-9;

describe('Glutküche: Pünktchen antwortet dort, wo er sitzt (Review X4e)', () => {
  const OPEN: State['openGates'] = ['eis', 'wolken', 'lava'];
  function state(w: World, wach: boolean, entered = false, tick = 5000): State {
    const innen = wach ? { wach: ['glutkueche'] } : {};
    const packs = { innen, lava: { punkt: { stage: 'offen' } } };
    const s = { ...initialState(w, { openGates: [...OPEN], packs }, 1, 4), sleeping: false, tick };
    return entered ? { ...s, packs: markEntered(s.packs, 'glutkueche') } : s;
  }
  function run(s: State, w: World, cmds: readonly Cmd[]) {
    const events: GameEvent[] = [];
    for (const c of cmds) {
      const r = step(s, w, c, undefined, undefined, [LAVA_PACK, GLUTKUECHE_PACK]);
      s = r.state;
      events.push(...r.events);
    }
    return { s, events };
  }
  const punkte = (events: readonly GameEvent[]) => events.filter((e) => e.type === 'punkt');

  it('am warmen Stein still, solange er an der Klappe wartet; nach dem ersten Besuch antwortet er dort wieder', () => {
    const w = world();
    const [x, y] = yardOf(w.homes.lava.bed).warm;
    const c = w.cell(x, y);
    expect(c.deco).toBe('warmstone');
    const bump = (s: State) => {
      const events: unknown[] = [];
      const move = { here: c, walks: false, cell: (a: number, b: number) => w.cell(a, b) };
      return { hit: punktBump(s, c, x, y, { push: (e) => events.push(e) }, move), events };
    };
    const waits = bump(state(w, true, false, 9000));
    expect(waits.hit).toBe(false);
    expect(waits.events).toEqual([]);
    const home = bump(state(w, true, true, 9000 + KOMM_FOR));
    expect(home.hit).toBe(true);
    expect(home.events).toEqual([{ type: 'punkt', x, y }]);
  });

  it('läuft Jonas an der Klappe in ihn, antwortet er mit seinen fünf Tönen und Jonas bleibt stehen', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const seat = punktSitz(way)!;
    // Jonas kommt über die rechte Reihe der Platten vom Ufer her auf ihn zu
    const [fx, fy] = DIRS[way.outward];
    const from: [number, number] = [seat[0] + fx, seat[1] + fy];
    expect(w.cell(...from)).toMatchObject(PLATTE_CELL);
    const dir = (Object.keys(DIRS) as Dir[]).find((d) => DIRS[d][0] === -fx && DIRS[d][1] === -fy)!;
    const s0: State = { ...state(w, true, false, 20000), player: { x: from[0], y: from[1], dir } };
    const r = run(s0, w, [{ type: 'move', dir }]);
    expect(punkte(r.events)).toEqual([{ type: 'punkt', x: seat[0], y: seat[1] }]);
    expect([r.s.player.x, r.s.player.y]).toEqual(from);
    // dieselben fünf Töne wie am warmen Stein (C–D–E–G–A), leise
    const score = view.score?.({ type: 'punkt', x: seat[0], y: seat[1] }) ?? [];
    expect(score.slice(-5).map((t) => t[0])).toEqual([523.25, 587.33, 659.25, 783.99, 880]);
    // gleich noch einmal: Die Antwort läuft noch, es bleibt still (nie im Takt)
    expect(punkte(run(r.s, w, [{ type: 'move', dir }]).events)).toEqual([]);
    // war Jonas einmal drin, sitzt er nicht mehr dort: Jonas geht über die Platte
    const after = run({ ...state(w, true, true, 40000), player: { x: from[0], y: from[1], dir } }, w, [
      { type: 'move', dir },
    ]);
    expect(punkte(after.events)).toEqual([]);
    expect([after.s.player.x, after.s.player.y]).toEqual(seat);
    // ein Antippen läuft nie zu ihm (er ist nur Bild)
    const tap = run(s0, w, [{ type: 'move', dir, tap: true, fresh: true }]);
    expect(punkte(tap.events)).toEqual([]);
  });

  it('ohne Schalter gibt es keine Klappe und keinen Sitz', () => {
    tryInside('glutkueche', false);
    const w = createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]);
    expect(punktSitz(w.insides?.get('glutkueche'))).toBeUndefined();
    const s: State = state(w, true);
    expect(punktAnDerKlappe(s.packs, 4)).toBe(false);
  });
});
