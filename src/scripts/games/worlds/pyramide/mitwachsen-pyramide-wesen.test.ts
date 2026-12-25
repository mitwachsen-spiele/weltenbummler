// Die Wesen der Pyramide (#234 P9; Issue: „Mumien dösen und kichern, Skarabäen rollen Sonnenkugeln, der Pharao ist
// müde. Zischen kommt nur als Antwort.“) an der gebauten Pyramide: wo sie stehen (in jeder Lage der Wüste, nie im Weg),
// dass sie antworten, wenn Jonas hineinläuft, und nur dann (der Krug zischt nie von selbst), dass Sand höchstens einmal
// je Mumie und Besuch rieselt, dass kein Skarabäus auf Jonas zurollt oder hinter ihn, dass Raus mitten im Kichern wirkt,
// und wie sie aussehen (eigene, runde Formen, kein Rot, kein Gold) und klingen.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, figureParts, LOOK, type Point } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { insideGrid } from '../../mitwachsen-inside-look';
import { CALM, beingsOf, behind, cellsNow, type BeingPlan } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, type World } from '../../mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { view } from './index';
import { clutterSpots } from './mitwachsen-pyramide-look';
import { signSpots } from './mitwachsen-pyramide-wegweiser';
import { WESEN, WESEN_ARTEN, planCells, wesenOf } from './mitwachsen-pyramide-wesen';
import {
  WESEN_COLORS,
  WESEN_TOENE,
  krugParts,
  mumieParts,
  pharaoParts,
  skarabaeusParts,
  wesenBodies,
  wesenScore,
} from './mitwachsen-pyramide-wesen-look';

const RULES = [SAND_PACK, PYRAMIDE_PACK];
const AWAKE = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, innen: { wach: ['pyramide'] } };
const k = ([x, y]: Point) => `${x},${y}`;
const BACK: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };

beforeAll(() => {
  tryLive('sand');
  tryInside('pyramide');
});
afterAll(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

const worlds = new Map<number, World>();
const worldOf = (seed: number) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, RULES)));
  return w;
};

/** Wach an Feld `p` in Seed 1, Stufe 4, Tür wach */
function at(p: Point, dir: Dir = 's', seed = 1): State {
  const s = initialState(worldOf(seed), { openGates: ['sand'], packs: structuredClone(AWAKE) }, seed, 4);
  return { ...s, sleeping: false, wokeAt: -100, player: { x: p[0], y: p[1], dir } };
}
function go(s: State, cmds: readonly Cmd[], seed = 1): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, worldOf(seed), c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const move = (dir: Dir): Cmd => ({ type: 'move', dir });
/** Ereignisse der Wesen (ohne die der Geschichte aus P11: Sonnenkugel, Spiegel, Sonne, Käferwand) */
const answers = (events: readonly GameEvent[]) =>
  events.filter(
    (e): e is Extract<PackEvent, { type: 'innenwesen' }> => e.type === 'innenwesen' && e.who in WESEN_ARTEN,
  );
const being = (id: string, seed = 1): BeingPlan => wesenOf(worldOf(seed)).find((b) => b.id === id)!;
/** Das Feld vor einem stehenden Wesen (in seiner Blickrichtung) */
const before = (b: BeingPlan): Point => [b.cells[0]![0] + DIRS[b.dir][0], b.cells[0]![1] + DIRS[b.dir][1]];

describe('Pyramide: wo die Wesen stehen (#234 P9)', () => {
  it('im Plan: Mumien auf `M`, der Pharao auf `P`, der Krug auf `K`, die Bahnen der Skarabäen mitten im Raum auf Boden', () => {
    expect(planCells('irrgarten', 'M')).toHaveLength(2);
    expect(planCells('grabkammer', 'M')).toHaveLength(2);
    expect(planCells('grabkammer', 'P')).toHaveLength(2);
    expect(planCells('irrgarten', 'K')).toHaveLength(2);
    const kinds = WESEN.map((w) => w.kind);
    expect(kinds.filter((x) => x === 'mumie')).toHaveLength(2);
    expect(kinds.filter((x) => x === 'skarabaeus')).toHaveLength(4);
    expect(kinds).toContain('pharao');
    expect(kinds).toContain('krug');
  });

  it.each([1, 2, 28, 140])(
    'Seed %i: jedes Wesen auf Boden der Pyramide, schaut auf Boden, fern von Tür, Treppe, Bett und Wegweiser',
    (seed) => {
      const w = worldOf(seed);
      const way = w.insides!.get('pyramide')!;
      const all = wesenOf(w);
      expect(all.map((b) => b.id).sort()).toEqual(WESEN.map((x) => x.id).sort());
      const grid = insideGrid(w, way);
      const keep = [
        ...way.landing,
        ...way.inner,
        ...[...way.stairs.keys()].map((x) => x.split(',').map(Number) as unknown as Point),
        ...[...way.stairs.values()].map((x) => x.to),
      ];
      const signs = new Set(signSpots(w).map((x) => `${x.x},${x.y}`));
      const clutter = new Set(clutterSpots(w, grid).map((x) => `${x.x},${x.y}`));
      const bad: string[] = [];
      for (const b of all) {
        const cells = b.lane ?? b.cells;
        for (const c of cells) {
          const cell = w.cell(...c);
          if (w.realm(...c) !== 'pyramide' || cell.solid || cell.deco) bad.push(`${b.id}: ${k(c)} kein freier Boden`);
          if (keep.some((q) => Math.max(Math.abs(q[0] - c[0]), Math.abs(q[1] - c[1])) <= 2))
            bad.push(`${b.id}: ${k(c)} zu nah an Tür oder Treppe`);
          if (signs.has(k(c)) || clutter.has(k(c))) bad.push(`${b.id}: ${k(c)} auf Wegweiser oder kleinem Ding`);
        }
        const ahead = before(b);
        if (w.cell(...ahead).solid || w.realm(...ahead) !== 'pyramide') bad.push(`${b.id}: schaut gegen die Wand`);
        const lane = b.lane ?? [];
        if (new Set(lane.map((c) => w.cell(...c).h)).size > 1) bad.push(`${b.id}: Bahn nicht eben`);
        const walled = lane.filter((c) => Object.values(DIRS).some(([dx, dy]) => grid.cell(c[0] + dx, c[1] + dy).wall));
        if (walled.length) bad.push(`${b.id}: Bahn an der Wand ${walled.map(k).join(' ')}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each([1, 2, 28, 140])(
    'Seed %i: kein Wesen steht im Weg: ohne ihre Felder (samt Bahnen) ist alles andere erreichbar',
    (seed) => {
      const w = worldOf(seed);
      const way = w.insides!.get('pyramide')!;
      const blocked = new Set(wesenOf(w).flatMap((b) => (b.lane ?? b.cells).map(k)));
      const all = new Set<string>();
      for (const [x, y] of insideGrid(w, way).floors)
        if (!w.cell(x, y).solid && !blocked.has(k([x, y]))) all.add(k([x, y]));
      const seen = new Set<string>([k(way.landing[0]!)]);
      const queue: Point[] = [way.landing[0]!];
      for (let i = 0; i < queue.length; i++) {
        const [x, y] = queue[i]!;
        for (const [dx, dy] of Object.values(DIRS)) {
          let to: Point = [x + dx, y + dy];
          const stair = way.stairs.get(k(to));
          if (stair) to = stair.to;
          else if (!all.has(k(to)) || !canStep(w, ['sand'], x, y, to[0], to[1])) continue;
          if (seen.has(k(to))) continue;
          seen.add(k(to));
          queue.push(to);
        }
      }
      const missing = [...all].filter((c) => !seen.has(c) && !way.stairs.has(c));
      expect(missing, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Pyramide: die Wesen antworten (#234 P9)', () => {
  it('Hineinlaufen: jedes antwortet mit seiner Art, Jonas bleibt stehen; weiter drücken bleibt still', () => {
    const bad: string[] = [];
    for (const b of wesenOf(worldOf(1))) {
      const from = b.lane ? ([b.lane[0]![0], b.lane[0]![1] + 1] as Point) : before(b);
      const dir: Dir = b.lane ? 'n' : BACK[b.dir];
      const { s, events } = go(at(from, dir), [move(dir), TICK, move(dir), TICK, move(dir)]);
      const said = answers(events).filter((e) => e.act === 'antwort');
      if (said.length !== 1 || said[0]!.who !== b.kind) bad.push(`${b.id}: ${JSON.stringify(said)}`);
      if (k([s.player.x, s.player.y]) !== k(from) || events.some((e) => e.type === 'step'))
        bad.push(`${b.id}: ging weiter`);
    }
    expect(bad).toEqual([]);
  });

  it('Raus wirkt sofort, auch während die Mumie kichert', () => {
    const b = being('mumie-irrgarten');
    const { s } = go(at(before(b), BACK[b.dir]), [move(BACK[b.dir]), TICK]);
    const { s: out, events } = go(s, [{ type: 'raus' }]);
    expect(events.some((e) => e.type === 'inside' && e.what === 'raus')).toBe(true);
    expect(worldOf(1).realm(out.player.x, out.player.y)).toBe('sand');
  });

  it('zehn Minuten kreuz und quer: der Krug zischt nur, wenn Jonas in ihn hineinläuft; von selbst nur Sand, einmal je Mumie', () => {
    const w = worldOf(1);
    const krug = being('krug');
    const bad: string[] = [];
    let hisses = 0;
    let seed = 7;
    const r = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
    let s = at(before(krug), BACK[krug.dir]);
    const nah: string[] = [];
    for (let t = 0; t < 6000; t++) {
      const c: Cmd = r() < 0.35 ? move((['n', 'e', 's', 'w'] as const)[Math.floor(r() * 4)]!) : TICK;
      const into =
        c.type === 'move' &&
        krug.cells.some((q) => q[0] === s.player.x + DIRS[c.dir][0] && q[1] === s.player.y + DIRS[c.dir][1]);
      const res = step(s, w, c, undefined, undefined, RULES);
      for (const e of answers(res.events)) {
        if (e.who === 'krug') {
          hisses++;
          if (!into || e.act !== 'antwort') bad.push(`Takt ${t}: Krug ohne Hineinlaufen`);
        }
        if (e.act === 'nah') nah.push(`${e.who}@${e.x},${e.y}`);
        if (e.act === 'antwort' && c.type !== 'move') bad.push(`Takt ${t}: Antwort ohne Schritt`);
      }
      s = res.state;
      // ab und zu woanders hin (wie mit dem Raus-Knopf und wieder hinein: ein neuer Besuch zählt nicht, er bleibt drinnen)
      if (t % 1500 === 1499) {
        const floors = insideGrid(w, w.insides!.get('pyramide')!).floors.filter((p) => !w.cell(...p).solid);
        const p = floors[Math.floor(r() * floors.length)]!;
        s = { ...s, player: { ...s.player, x: p[0], y: p[1] } };
      }
    }
    expect(bad).toEqual([]);
    expect(hisses).toBeGreaterThan(0);
    expect(new Set(nah).size).toBe(nah.length); // jede Mumie höchstens einmal
    expect(nah.every((x) => x.startsWith('mumie@'))).toBe(true);
  });

  it('Sand rieselt einmal je Mumie und Besuch: nah dran einmal, zehn Minuten still, nach Raus und wieder hinein noch einmal', () => {
    const b = being('mumie-grabkammer');
    const ahead = before(b);
    const near: Point = [ahead[0] + DIRS[b.dir][0] * 2, ahead[1] + DIRS[b.dir][1] * 2];
    const { s, events } = go(at(near, BACK[b.dir]), ticks(6000));
    expect(answers(events).filter((e) => e.act === 'nah')).toEqual([
      { type: 'innenwesen', x: b.cells[0]![0], y: b.cells[0]![1], who: 'mumie', act: 'nah' },
    ]);
    const { s: out } = go(s, [{ type: 'raus' }, TICK]);
    expect(beingsOf(out.packs, 'pyramide').near).toEqual({});
    const again = go({ ...out, player: { ...out.player, x: near[0], y: near[1] } }, ticks(5));
    expect(answers(again.events).filter((e) => e.act === 'nah')).toHaveLength(1);
  });

  it('kein Skarabäus rollt auf Jonas zu oder hinter ihn, auch wenn er um sie herumläuft; weiter weg rollen sie', () => {
    const w = worldOf(1);
    const bad: string[] = [];
    let rolls = 0;
    for (const sc of wesenOf(w).filter((b) => b.lane)) {
      let seed = sc.id.length * 31;
      const r = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
      const lane = sc.lane!;
      let s = at([lane[0]![0], lane[0]![1] + 3], 'n');
      for (let t = 0; t < 2500; t++) {
        const c: Cmd = r() < 0.3 ? move((['n', 'e', 's', 'w'] as const)[Math.floor(r() * 4)]!) : TICK;
        const was = cellsNow(sc, beingsOf(s.packs, 'pyramide'))[0]!;
        s = step(s, w, c, undefined, undefined, RULES).state;
        const now = cellsNow(sc, beingsOf(s.packs, 'pyramide'))[0]!;
        if (k(was) === k(now)) continue;
        rolls++;
        const p = s.player;
        const d0 = Math.hypot(was[0] - p.x, was[1] - p.y);
        const d1 = Math.hypot(now[0] - p.x, now[1] - p.y);
        if (d1 < d0 && d1 < CALM.far) bad.push(`${sc.id} Takt ${t}: näher`);
        if (behind(now, p)) bad.push(`${sc.id} Takt ${t}: hinter Jonas`);
        if (!lane.some((q) => k(q) === k(now))) bad.push(`${sc.id} Takt ${t}: von der Bahn`);
      }
    }
    expect(bad).toEqual([]);
    expect(rolls).toBeGreaterThan(20);
    // steht Jonas weit weg, rollen sie hin und her
    const { s } = go(at(worldOf(1).insides!.get('pyramide')!.landing[0]!, 'n'), ticks(600));
    expect(Object.keys(beingsOf(s.packs, 'pyramide').roll).length).toBeGreaterThan(0);
  });
});

describe('Pyramide: wie die Wesen aussehen und klingen (#234 P9)', () => {
  const AT: RideAt = { now: 1000, frac: 0, reduced: false, lit: false };
  const top = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));
  const colors = (parts: readonly (readonly unknown[])[]) =>
    parts.flatMap((p) => [p[6], p[7]]).filter((c): c is string => typeof c === 'string');
  const red = (c: string) => {
    const n = parseInt(c.slice(1), 16);
    return n >> 16 > 180 && ((n >> 8) & 255) < 90;
  };

  it('nur drinnen, je Wesen ein Körper (dazu „z“ und Körner), Kennung innen:… (nie ride:, nichts zum Antippen)', () => {
    const w = worldOf(1);
    const outside = at(w.insides!.get('pyramide')!.porch[0]!);
    expect(wesenBodies(outside, w, AT)).toEqual([]);
    const inside = at(w.insides!.get('pyramide')!.landing[0]!);
    const bodies = wesenBodies(inside, w, AT);
    expect(WESEN.filter((b) => !bodies.some((x) => x.id === `innen:${b.id}`))).toEqual([]);
    expect(bodies.every((b) => b.id.startsWith('innen:') && b.landmark)).toBe(true);
    expect(new Set(bodies.map((b) => b.id)).size).toBe(bodies.length);
    expect(view.bodies?.(inside, w, AT).slice(0, bodies.length)).toEqual(bodies); // dahinter die der Geschichte (P11)
  });

  it('bei reduzierter Bewegung steht jedes Bild still (gleiche Formen zu jeder Zeit, keine „z“)', () => {
    const w = worldOf(1);
    const s = at(w.insides!.get('pyramide')!.landing[0]!);
    const shot = (now: number) =>
      wesenBodies(s, w, { ...AT, now, reduced: true }).map((b) => `${b.id}:${b.key}:${b.x},${b.y}`);
    expect(shot(1000)).toEqual(shot(4321));
    expect(shot(1000).some((x) => x.includes(':z'))).toBe(false);
    expect(wesenBodies(s, w, { ...AT, now: 2000, calm: true }).map((b) => b.key)).toEqual(
      wesenBodies(s, w, { ...AT, now: 9000, calm: true }).map((b) => b.key),
    );
    // gerade gerieselt (`near` frisch gesetzt): der Sand liegt still als Häufchen am Boden, zu jeder Zeit gleich
    const m = being('mumie-grabkammer');
    const ahead = before(m);
    const near: Point = [ahead[0] + DIRS[m.dir][0] * 2, ahead[1] + DIRS[m.dir][1] * 2];
    const { s: sand, events } = go(at(near, BACK[m.dir]), ticks(2));
    expect(answers(events).some((e) => e.act === 'nah')).toBe(true);
    const grains = (now: number, frac: number, calm: boolean) =>
      wesenBodies(sand, w, { ...AT, now, frac, ...(calm ? { calm: true } : { reduced: true }) })
        .filter((b) => b.id.includes(':sand'))
        .map((b) => `${b.id}:${b.x},${b.y},${b.z}`);
    expect(grains(1000, 0, false).length).toBeGreaterThan(0);
    expect(grains(1000, 0, false)).toEqual(grains(4321, 0.7, false));
    expect(grains(2000, 0.2, true)).toEqual(grains(9000, 0.9, true));
    const floor = w.cell(...m.cells[0]!).h;
    expect(
      wesenBodies(sand, w, { ...AT, reduced: true })
        .filter((b) => b.id.includes(':sand'))
        .every((b) => b.z < floor + 0.1),
    ).toBe(true);
  });

  it('Antwort des Skarabäus über der Schulter zu sehen: er hüpft quer zur Figur auf die freie Seite und zurück', () => {
    const w = worldOf(1);
    const sc = being('skarabaeus-halle');
    const st = at([0, 0]);
    const [x, y] = cellsNow(sc, beingsOf(st.packs, 'pyramide'))[0]!;
    // die Figur kommt von Süden, wenn dort frei ist, sonst von Norden
    const dir: Dir = !w.cell(x, y + 1).solid ? 'n' : 's';
    const from: Point = [x - DIRS[dir][0], y - DIRS[dir][1]];
    const { s, events } = go(at(from, dir), [move(dir)]);
    expect(answers(events).filter((e) => e.act === 'antwort')).toHaveLength(1);
    const scarab = (st2: State, a: RideAt = AT) => wesenBodies(st2, w, a).find((b) => b.id === `innen:${sc.id}`)!;
    const mid = go(s, ticks(Math.round(WESEN_ARTEN.skarabaeus.answer * 0.4))).s;
    const side = scarab(mid);
    expect(Math.abs(side.x - x)).toBeGreaterThan(0.5); // quer zur Figur (sie kommt von Norden oder Süden)
    expect(side.y).toBeCloseTo(y);
    expect(w.cell(Math.round(side.x), y).solid).toBe(false);
    const done = go(s, ticks(WESEN_ARTEN.skarabaeus.answer + 1)).s;
    expect([scarab(done).x, scarab(done).y]).toEqual([x, y]);
  });

  it('eigene Formen: kleine runde Mumie (kleiner als Jonas), Skarabäus ohne Zangen (nichts ragt seitlich über die Beinchen) mit Kugel vorn, Pharao sitzt; kein Rot, kein Gold', () => {
    const jonas = top(figureParts(LOOK));
    expect(top(mumieParts(0, 0, false, 0))).toBeLessThan(jonas * 0.9);
    expect(top(mumieParts(0, 0, false, 0))).toBeGreaterThan(jonas * 0.7); // klein, aber gut zu sehen
    expect(top(pharaoParts(0, false))).toBeLessThan(jonas * 0.8); // er sitzt
    const sk = skarabaeusParts(0);
    // nichts ragt seitlich über die Beinchen hinaus, das Vorderste ist die Sonnenkugel
    expect(Math.max(...sk.map((p) => Math.abs(p[1]) + (p[1] < 0 ? 0 : p[4])))).toBeLessThanOrEqual(0.3);
    const front = sk.reduce((a, p) => (p[0] + p[3] > a[0] + a[3] ? p : a));
    expect([WESEN_COLORS.sun, WESEN_COLORS.sunLine]).toContain(front[6]);
    const all = [mumieParts(2, 3, true, 1, 0.03), sk, pharaoParts(1, true), krugParts(0.02)].flatMap(colors);
    expect(all.filter((c) => red(c) || c.toLowerCase() === ACTION_GOLD.toLowerCase())).toEqual([]);
    // keine grüne Haut: kein Teil der Mumie ist grünlich
    const green = (c: string) => {
      const n = parseInt(c.slice(1), 16);
      return ((n >> 8) & 255) > (n >> 16) + 10;
    };
    expect(colors(mumieParts(0, 0, false, 0)).filter(green)).toEqual([]);
  });

  it('Antwort der Mumie: sie setzt sich, die Binde wickelt sich ab, nach 8 s döst sie wieder', () => {
    const b = being('mumie-irrgarten');
    const { s } = go(at(before(b), BACK[b.dir]), [move(BACK[b.dir])]);
    const w = worldOf(1);
    const mummy = (st: State) => wesenBodies(st, w, AT).find((x) => x.id === 'innen:mumie-irrgarten')!;
    const standing = mumieParts(0, 0, false, 0);
    const later = go(s, ticks(40)).s;
    expect(top(mummy(later).parts)).toBeLessThan(top(standing) - 0.1); // sitzt
    expect(mummy(later).parts.length).toBeGreaterThan(standing.length); // Binde, Beine, Lachen
    const done = go(s, ticks(WESEN_ARTEN.mumie.answer + 2)).s;
    expect(mummy(done).key).toMatch(/^innen:mumie:0:0:0:/);
  });

  it('Töne: Kichern, Zirpen, Gähnen, „tsss“ nur als Antwort; von selbst nur das Rieseln der Mumie', () => {
    const ev = (who: string, act: 'antwort' | 'nah'): PackEvent => ({ type: 'innenwesen', x: 0, y: 0, who, act });
    expect(wesenScore(ev('mumie', 'antwort'))).toEqual(WESEN_TOENE.mumie);
    expect(wesenScore(ev('skarabaeus', 'antwort'))).toEqual(WESEN_TOENE.skarabaeus);
    expect(wesenScore(ev('pharao', 'antwort'))).toEqual(WESEN_TOENE.pharao);
    expect(wesenScore(ev('krug', 'antwort'))).toEqual(WESEN_TOENE.krug);
    expect(wesenScore(ev('mumie', 'nah'))).toEqual(WESEN_TOENE.rieseln);
    for (const who of ['krug', 'pharao', 'skarabaeus']) expect(wesenScore(ev(who, 'nah'))).toEqual([]);
    expect(wesenScore({ type: 'snowman', x: 0, y: 0, stage: 1 })).toBeUndefined();
    expect(wesenScore(ev('fremd', 'antwort'))).toBeUndefined();
    expect(view.score?.(ev('krug', 'antwort'))).toEqual(WESEN_TOENE.krug);
    // leise und kurz: nichts lauter als das Anstoßen an eine Wand (0,1), nichts länger als 1 s
    const loud = Object.values(WESEN_TOENE)
      .flat()
      .filter(([, len, , gain]) => gain > 0.05 || len > 1);
    expect(loud).toEqual([]);
  });
});
