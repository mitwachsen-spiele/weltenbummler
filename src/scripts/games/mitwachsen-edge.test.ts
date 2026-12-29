// Eigene Antwort am Rand einer Welt (Issue 41): Hecke der Lichtung, Eisklippe, Felswand der Grotte antworten mit `edge`
// statt mit dem gewöhnlichen Anstoßen, höchstens alle 1,5 s; Baum, Stein und Wasser antworten wie immer
import { describe, expect, it } from 'vitest';
import type { Cell } from './mitwachsen-cell';
import { EDGE_EVERY, bumpEdge, edgeAnswer, edgeOf, type EdgeEvent, type EdgeKind } from './mitwachsen-edge';
import { BUBBLE, STEAM, cloudlet, fly, steamPuff } from './mitwachsen-glyphs';
import { initialState, progressOf, step, type GameEvent, type State } from './mitwachsen-state';
import { standHeight, type World } from './mitwachsen-world';
import { worldOf } from './test-worlds';

const world = worldOf(1);
const DIRS = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] } as const;
type Dir = keyof typeof DIRS;

/** Schritt vom begehbaren Feld (x, y) gegen einen Rand der Art `kind`, sonst undefined */
function against(w: World, kind: EdgeKind, x: number, y: number) {
  if (standHeight(w, ['eis', 'hoehle'], x, y) === null) return undefined;
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][])
    if (edgeOf(w.cell(x + dx, y + dy)) === kind) return { x, y, dir, tx: x + dx, ty: y + dy };
  return undefined;
}
/** Ein Feld, von dem aus ein Schritt gegen einen Rand der Art `kind` geht, nah an `from` gesucht */
function before(w: World, kind: EdgeKind, [fx, fy]: readonly [number, number], r: number) {
  for (let d = 0; d <= r; d++)
    for (let y = fy - d; y <= fy + d; y++)
      for (let x = fx - d; x <= fx + d; x++) {
        const hit = Math.max(Math.abs(x - fx), Math.abs(y - fy)) === d ? against(w, kind, x, y) : undefined;
        if (hit) return hit;
      }
  throw new Error(`kein Rand ${kind}`);
}
function at(x: number, y: number, dir: Dir): State {
  const s = initialState(world, {});
  return { ...s, sleeping: false, wokeAt: -100, openGates: ['eis', 'hoehle'], player: { x, y, dir }, animals: [] };
}
const edges = (events: readonly GameEvent[]) => events.filter((e): e is EdgeEvent => e.type === 'edge');

describe('Weltrand: eigene Antwort', () => {
  it('erkennt die vier Ränder (Hecke, Eis, Fels, Wolke) und sonst nichts', () => {
    const cell = (more: Partial<Cell>): Cell => ({
      h: 3,
      ground: 'stone',
      deco: 'rock',
      region: 'border',
      solid: true,
      ...more,
    });
    expect(edgeOf(cell({}))).toBe('hedge'); // Felsring der Lichtung
    expect(edgeOf(cell({ h: 2, rim: true }))).toBe('hedge'); // seine innerste Reihe
    expect(edgeOf(cell({ ground: 'ice', biome: 'eis' }))).toBe('ice');
    expect(edgeOf(cell({ ground: 'grotto', region: 'hoehle', biome: 'hoehle' }))).toBe('cave');
    const puff = { ground: 'cloud', deco: 'cloudpuff', biome: 'wolken' } as const;
    expect(edgeOf(cell(puff))).toBe('cloud'); // Wolkenwulst am Rand einer Wolkeninsel
    expect(edgeOf(cell({ ...puff, deco: null, ground: 'sky', solid: false, region: 'wolken' }))).toBe('cloud'); // Himmel
    expect(edgeOf(cell({ ...puff, region: 'wild', solid: false }))).toBeNull(); // lockerer Puff der Landschaft
    expect(edgeOf(cell({ ground: 'grass', deco: 'tree', region: 'lichtung' }))).toBeNull();
    expect(edgeOf(cell({ h: 2, region: 'lichtung' }))).toBeNull(); // ein Stein auf der Wiese
    expect(edgeOf(cell({ ground: 'water', deco: null, region: 'lichtung', solid: false }))).toBeNull();
    expect(edgeOf(cell({ ground: 'grotto', deco: 'stalagmite', region: 'hoehle' }))).toBeNull();
  });

  it('antwortet höchstens alle 1,5 s; dazwischen nimmt der Rand den Schritt still', () => {
    const rim: Cell = { h: 3, ground: 'stone', deco: 'rock', region: 'border', solid: true };
    const tree: Cell = { h: 1, ground: 'grass', deco: 'tree', region: 'lichtung', solid: true };
    const s: { tick: number; edgeAt?: number } = { tick: 100 };
    const out: EdgeEvent[] = [];
    expect(bumpEdge(s, tree, 1, 1, out)).toBe(false);
    expect(out).toEqual([]);
    expect(bumpEdge(s, rim, 4, 5, out)).toBe(true);
    expect(out).toEqual([{ type: 'edge', kind: 'hedge', x: 4, y: 5 }]);
    s.tick = 100 + EDGE_EVERY - 1;
    expect(bumpEdge(s, rim, 4, 5, out)).toBe(true); // still: kein Ereignis, aber auch kein Anstoßen
    expect(out).toHaveLength(1);
    s.tick = 100 + EDGE_EVERY;
    expect(bumpEdge(s, rim, 4, 5, out)).toBe(true);
    expect(out).toHaveLength(2);
    expect(bumpEdge({ tick: 0 }, rim, 0, 0, out)).toBe(true); // gleich am Anfang des Spiels antwortet er auch
    expect(out).toHaveLength(3);
  });

  it.each([
    ['hedge', world.homes.lichtung.bed, 90],
    ['ice', world.homes.eis.bed, 70],
    ['cave', world.homes.hoehle.bed, 60],
  ] as const)(
    'im Spiel, Rand %s: `edge` statt Anstoßen, die Figur bleibt stehen, nichts wird gespeichert',
    (kind, from, r) => {
      const b = before(world, kind, from, r);
      const s = at(b.x, b.y, b.dir);
      const first = step(s, world, { type: 'move', dir: b.dir, fresh: true });
      expect(edges(first.events)).toEqual([{ type: 'edge', kind, x: b.tx, y: b.ty }]);
      expect(first.events.some((e) => e.type === 'bump')).toBe(false);
      expect(first.state.player).toMatchObject({ x: b.x, y: b.y });
      const again = step(first.state, world, { type: 'move', dir: b.dir, fresh: true });
      expect(again.events.filter((e) => e.type === 'edge' || e.type === 'bump')).toEqual([]); // gleich danach: still
      let t = first.state;
      for (let i = 0; i < EDGE_EVERY; i++) t = step(t, world, { type: 'tick' }).state;
      expect(edges(step(t, world, { type: 'move', dir: b.dir, fresh: true }).events)).toHaveLength(1);
      expect('edgeAt' in progressOf(first.state)).toBe(false);
    },
  );

  it('ein Baum antwortet wie immer mit dem sanften Anstoßen', () => {
    const [bx, by] = world.homes.lichtung.bed;
    for (let d = 2; d < 60; d++)
      for (let x = bx - d; x <= bx + d; x++) {
        const c = world.cell(x, by + d);
        if (c.deco !== 'tree' || standHeight(world, [], x, by + d + 1) === null) continue;
        const r = step(at(x, by + d + 1, 'n'), world, { type: 'move', dir: 'n', fresh: true });
        expect(r.events.map((e) => e.type)).toContain('bump');
        expect(edges(r.events)).toEqual([]);
        return;
      }
    throw new Error('kein Baum gefunden');
  });
});

describe('Rand der Lava: freundliche Antwort (#96)', () => {
  const lava = { ground: 'lava' } as const;
  const cliff = { ground: 'basalt' } as const;

  it('die Lava: „blubb“, warme Hände und Dampf; bei reduzierter Bewegung die Hände ohne Dampf; nie ein Fehlerton', () => {
    expect(edgeAnswer('lava', lava, false)).toEqual({ sound: 'blubb', warm: true, show: 'steam' });
    expect(edgeAnswer('lava', lava, true)).toEqual({ sound: 'blubb', warm: true, show: null });
  });

  it('mit vollen Händen (Eimer, Netz, Laterne) wärmt die Figur nicht, „blubb“ und Dampf bleiben; der Korb stört nicht', () => {
    const none = { basket: false, shrooms: false, bucket: false, fish: false };
    for (const full of [{ bucket: true }, { fish: true }, { lamp: 1 }])
      expect(edgeAnswer('lava', lava, false, { ...none, ...full })).toEqual({
        sound: 'blubb',
        warm: false,
        show: 'steam',
      });
    expect(edgeAnswer('lava', lava, false, { ...none, basket: true }).warm).toBe(true);
    expect(edgeAnswer('lava', lava, true, { ...none, shrooms: true }).warm).toBe(true);
  });

  it('die Basaltklippen der Lava-Welt (dieselbe Art): weicher Ton wie jeder Rand, keine warmen Hände, kein Dampf', () => {
    for (const reduced of [false, true])
      expect(edgeAnswer('lava', cliff, reduced)).toEqual({ sound: 'soft', warm: false, show: null });
  });

  it('die anderen Ränder antworten wie bisher (Vogel, Glitzern am Eis, Wölkchen außer bei reduzierter Bewegung, Hall)', () => {
    expect(edgeAnswer('hedge', cliff, true)).toEqual({ sound: 'soft', warm: false, show: 'bird' });
    expect(edgeAnswer('ice', cliff, true)).toEqual({ sound: 'soft', warm: false, show: 'glint' });
    expect(edgeAnswer('cloud', cliff, false)).toEqual({ sound: 'boing', warm: false, show: 'puffs' });
    expect(edgeAnswer('cloud', cliff, true)).toEqual({ sound: 'boing', warm: false, show: null });
    expect(edgeAnswer('cave', cliff, false)).toEqual({ sound: 'echo', warm: false, show: null });
  });

  it('Dampf: zuerst eine runde Blase, dann ein weißes Wölkchen; alles steigt langsam auf, wächst und verblasst, nichts fällt', () => {
    const near = (c: string) => [1, 3, 5].every((i) => parseInt(c.slice(i, i + 2), 16) >= 0xd6);
    const puff = steamPuff([100, 100], 1);
    expect(puff[0]!.color).toBe(BUBBLE);
    expect(puff[0]!.soft?.wait).toBe(0);
    for (const p of puff.slice(1)) {
      expect(STEAM as readonly string[]).toContain(p.color);
      expect(p.soft!.wait).toBeGreaterThanOrEqual(puff[0]!.life); // erst wenn die Blase geplatzt ist
    }
    for (const p of puff) {
      expect(near(p.color), p.color).toBe(true);
      expect(p.vy).toBeLessThan(0);
      expect(p.soft).toBeDefined();
    }
    // jedes Teilchen für sich: steigt nur, ohne Schwerkraft, wächst ein wenig, bis es verblasst ist
    for (const p0 of puff) {
      const p = { ...p0, soft: { ...p0.soft! } };
      let [y, size] = [p.y, p.size];
      for (let i = 0; i < 200 && fly([p], 1 / 60).length; i++) {
        expect(p.y).toBeLessThanOrEqual(y);
        expect(p.size).toBeGreaterThanOrEqual(size);
        expect(p.vy).toBe(p0.vy);
        [y, size] = [p.y, p.size];
      }
      expect(p.y).toBeLessThan(p0.y);
    }
    // am Ende ist alles verblasst
    let all = steamPuff([0, 0], 1);
    for (let i = 0; i < 200; i++) all = fly(all, 1 / 60);
    expect(all).toEqual([]);
  });

  it('das Wölkchen des Pustlings (#298 PZ6) ist das Wölkchen des Dampfs ohne Blase: sofort da, weiß, steigt und verblasst', () => {
    const puff = cloudlet([100, 100], 1);
    expect(puff.map((p) => p.soft!.wait)).toEqual([0, 3, 6, 9]);
    for (const p of puff) {
      expect(STEAM as readonly string[]).toContain(p.color);
      expect(p.vy).toBeLessThan(0);
    }
    // dasselbe Wölkchen wie nach der Blase am Rand der Lava, nur ohne zu warten
    const steam = steamPuff([104, 100], 1).slice(1);
    expect(steam.map((p) => ({ ...p, soft: { ...p.soft!, wait: p.soft!.wait - 14 } }))).toEqual(puff);
    let all = cloudlet([0, 0], 1);
    for (let i = 0; i < 200; i++) all = fly(all, 1 / 60);
    expect(all).toEqual([]);
  });
});
