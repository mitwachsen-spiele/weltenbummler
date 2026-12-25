// Geheimgänge und die Geschichte des Pharaos (#234 P11) an der gebauten Pyramide: wo Käferwand, Spiegel, Sonnenscheibe
// und Lichtschacht liegen (im Plan und in jeder Lage der Wüste), dass der Geheimgang nur Richtung Halle führt und nie
// ein Feld der Welt ändert, dass die Käferwand erst gleitet und dann durchlässt, dass ein Skarabäus eine Sonnenkugel
// gibt, ein Spiegel mit ihr hell wird und hell bleibt, die Sonne mit drei Sonnenstücken wieder leuchtet und der
// Lichtschacht hinausführt; dass Raus aus jedem dieser Zustände wirkt, nichts verloren geht, und wie es aussieht und
// klingt (eigene Formen, kein Rot, kein Gold, leise Töne aus der Pentatonik).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { carried, carryKey } from '../../mitwachsen-carry';
import { stepsFrom } from '../../mitwachsen-inside';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { RAUSCHEN } from '../../sfx';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { pack, view } from './index';
import { IRRGARTEN, PYRAMIDE_PLANS, PYRAMIDE_STAIRS, WALK } from './mitwachsen-pyramide';
import { GEHEIMGAENGE, SLIDE, geheimOf, geheimOpen } from './mitwachsen-pyramide-geheim';
import { floorOf } from './mitwachsen-pyramide-glitzi';
import { SHAFT, SONNE, SPIEGEL, sonneOf, storyOf } from './mitwachsen-pyramide-sonne';
import {
  SONNE_COLORS,
  SONNE_TOENE,
  kaeferwandParts,
  sonneBodies,
  sonneParts,
  spiegelParts,
} from './mitwachsen-pyramide-sonne-look';
import { WESEN, wesenOf } from './mitwachsen-pyramide-wesen';

const RULES = [SAND_PACK, PYRAMIDE_PACK];
const AWAKE = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, innen: { wach: ['pyramide'] } };
const k = ([x, y]: Point) => `${x},${y}`;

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

/** Wach an Feld `p`, Stufe 4, Tür wach; `packs` dazu */
function at(p: Point, dir: Dir, seed = 1, packs: Record<string, unknown> = {}): State {
  const s = initialState(
    worldOf(seed),
    { openGates: ['sand'], packs: { ...structuredClone(AWAKE), ...packs } },
    seed,
    4,
  );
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
const move = (dir: Dir): Cmd => ({ type: 'move', dir, fresh: true });
const said = (events: readonly GameEvent[]) =>
  events.filter((e): e is Extract<PackEvent, { type: 'innenwesen' }> => e.type === 'innenwesen').map((e) => e.who);
const inside = (events: readonly GameEvent[]) => events.flatMap((e) => (e.type === 'inside' ? [e.what] : []));
const plan = (id: string) => PYRAMIDE_PLANS.find((p) => p.id === id)!;
const chAt = (floor: string, [c, r]: readonly [number, number]) => plan(floor).rows[r]![c]!;
const BACK: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };
const RIDE: RideAt = { now: 1000, frac: 0, reduced: false, lit: true };
const SEEDS = [1, 2, 28, 140];

describe('Geheimgang im Plan (#234 P11)', () => {
  it('die Käferwand liegt im Mauerwerk, davor und drüben ist Boden, der Gang ist 2 Felder breit', () => {
    for (const g of GEHEIMGAENGE) {
      expect(g.wall).toHaveLength(2);
      for (const c of [...g.wall, ...g.back]) expect(chAt(g.floor, c), `${g.id} Wand ${c.join(',')}`).toBe('#');
      for (const c of [...g.from, ...g.to])
        expect(WALK.has(chAt(g.floor, c)), `${g.id} Boden ${c.join(',')}`).toBe(true);
      // Wand und Bild liegen in einer Reihe Mauerwerk zwischen beiden Räumen, nichts als Mauerwerk dazwischen
      g.from.forEach((f, i) => {
        const [w, b, t] = [g.wall[i]!, g.back[i]!, g.to[i]!];
        expect(w[1] - f[1] === 0 || w[0] - f[0] === 0).toBe(true);
        const [dc, dr] = [Math.sign(t[0] - f[0]), Math.sign(t[1] - f[1])];
        for (let c = w[0], r = w[1]; c !== t[0] || r !== t[1]; c += dc, r += dr)
          expect(chAt(g.floor, [c, r]), `${g.id} zwischen ${c},${r}`).toBe('#');
        expect([b[0] + dc, b[1] + dr]).toEqual([...t]);
      });
    }
  });

  it('führt nur Richtung Halle: drüben ist es näher zur Treppe hinab, und zu Fuß sind beide Seiten verbunden', () => {
    for (const g of GEHEIMGAENGE) {
      const down = PYRAMIDE_STAIRS.find((s) => s.floors[1] === g.floor)!.ch;
      const steps = stepsFrom(
        plan(g.floor),
        (ch) => ch === down,
        (ch) => WALK.has(ch),
      );
      g.from.forEach((f, i) => {
        const [a, b] = [steps.get(`${f[0]},${f[1]}`), steps.get(`${g.to[i]![0]},${g.to[i]![1]}`)];
        expect(a, 'tiefe Seite erreichbar').toBeDefined();
        expect(b, 'andere Seite erreichbar').toBeDefined();
        expect(b!, `${g.id}: drüben ${b} Schritte, hier ${a}`).toBeLessThan(a! - 6);
      });
    }
    expect(GEHEIMGAENGE.map((g) => g.floor)).toEqual(['irrgarten']);
    expect(IRRGARTEN.rows[13]!.slice(10, 16)).toBe('######');
  });

  it.each(SEEDS)('Seed %i: auf der Karte zeigt die Käferwand in festes Mauerwerk, der Ausgang auf Boden', (seed) => {
    const w = worldOf(seed);
    const all = geheimOf(w);
    expect(all).toHaveLength(GEHEIMGAENGE.length);
    for (const g of all) {
      g.from.forEach((f, i) => {
        const wall = g.wall[i]!;
        expect([f[0] + DIRS[g.into][0], f[1] + DIRS[g.into][1]]).toEqual(wall);
        expect(w.cell(...wall).solid).toBe(true);
        expect(w.cell(...f).solid).toBe(false);
        expect(w.cell(...g.to[i]!).solid).toBe(false);
        expect(w.realm(...g.to[i]!)).toBe('pyramide');
        const ahead: Point = [g.to[i]![0] + DIRS[g.out][0], g.to[i]![1] + DIRS[g.out][1]];
        expect(w.cell(...ahead).solid, 'Blick in den Gang, nicht gegen die Wand').toBe(false);
        expect(floorOf(w, f)).toBe('irrgarten');
      });
    }
  });
});

describe('Geheimgang in den Regeln (#234 P11)', () => {
  const g = () => geheimOf(worldOf(1))[0]!;

  it('erst gleitet die Käferwand zur Seite (einmal, gespeichert), Jonas bleibt stehen; dann schlüpft er hindurch', () => {
    const w = worldOf(1);
    const cells = [...g().wall, ...g().from, ...g().to].map((p) => JSON.stringify(w.cell(...p)));
    let r = go(at(g().from[0]!, g().into), [move(g().into)]);
    expect(said(r.events)).toEqual(['kaeferwand']);
    expect(Object.keys(geheimOpen(r.s.packs))).toEqual([g().id]);
    expect([r.s.player.x, r.s.player.y]).toEqual(g().from[0]);
    // noch während sie gleitet: stehen bleiben, still
    r = go(r.s, [move(g().into), move(g().into)]);
    expect(said(r.events)).toEqual([]);
    expect(inside(r.events)).toEqual([]);
    expect([r.s.player.x, r.s.player.y]).toEqual(g().from[0]);
    r = go(r.s, [...ticks(SLIDE), move(g().into)]);
    expect(inside(r.events)).toEqual(['geheim']);
    expect([r.s.player.x, r.s.player.y]).toEqual(g().to[0]);
    expect(r.s.player.dir).toBe(g().out);
    // das Mauerwerk bleibt Mauerwerk: kein Feld der Welt hat sich geändert
    expect([...g().wall, ...g().from, ...g().to].map((p) => JSON.stringify(w.cell(...p)))).toEqual(cells);
  });

  it('auch vom zweiten Feld aus, und offen bleibt offen (auch nach dem Laden, Takt wieder bei 0)', () => {
    const open = { pyramide: { geheim: { [g().id]: 5000 } } };
    const r = go(at(g().from[1]!, g().into, 1, open), [move(g().into)]);
    expect(inside(r.events)).toEqual(['geheim']);
    expect([r.s.player.x, r.s.player.y]).toEqual(g().to[1]);
  });

  it('keiner führt tiefer hinein: drüben ist das Käferbild nur Wand, und quer an der Wand vorbei geht nichts auf', () => {
    const open = { pyramide: { geheim: { [g().id]: 5000 } } };
    let r = go(at(g().to[0]!, g().backTo, 1, open), [move(g().backTo)]);
    expect(said(r.events)).toEqual([]);
    expect(inside(r.events)).toEqual([]);
    expect([r.s.player.x, r.s.player.y]).toEqual(g().to[0]);
    r = go(at(g().to[0]!, g().backTo), [move(g().backTo)]);
    expect(geheimOpen(r.s.packs)).toEqual({});
  });

  it('offen bleibt offen, auch wenn der Takt nach dem Laden den gespeicherten Takt des Öffnens einholt', () => {
    // geöffnet bei Takt 50 in einem früheren Besuch; nach dem Laden beginnt der Takt wieder bei 0
    const s0 = at(g().from[0]!, g().into, 1, { pyramide: { geheim: { [g().id]: 50 } } });
    let r = go(s0, ticks(55));
    expect(r.s.tick).toBeGreaterThan(50);
    const wall = sonneBodies(r.s, worldOf(1), RIDE).find((b) => b.id === 'innen:kaefer:wand')!.key;
    expect(wall).toBe('innen:kaeferwand:20');
    r = go(r.s, [move(g().into)]);
    expect(inside(r.events)).toEqual(['geheim']);
    expect([r.s.player.x, r.s.player.y]).toEqual(g().to[0]);
  });

  it('Raus wirkt, während die Wand gleitet, und sie bleibt danach offen', () => {
    let r = go(at(g().from[0]!, g().into), [move(g().into), { type: 'raus' }]);
    expect(inside(r.events)).toEqual(['raus']);
    expect(r.s.player.x === g().from[0]![0] && r.s.player.y === g().from[0]![1]).toBe(false);
    expect(Object.keys(geheimOpen(r.s.packs))).toEqual([g().id]);
    r = go(r.s, ticks(3));
    expect(worldOf(1).realm(r.s.player.x, r.s.player.y)).not.toBe('pyramide');
  });
});

describe('Spiegel, Sonnenscheibe und Lichtschacht im Plan (#234 P11)', () => {
  it('je Etage ein Spiegel an der Wand, der Strahl läuft über ebenen Boden einen Gang von 2 Feldern hinab', () => {
    expect(SPIEGEL.map((m) => m.floor)).toEqual(['halle', 'irrgarten', 'grabkammer']);
    for (const m of SPIEGEL) {
      for (const c of m.wall) expect(chAt(m.floor, c)).toBe('#');
      const away = [m.from[0]![0] - m.wall[0]![0], m.from[0]![1] - m.wall[0]![1]] as const;
      for (let i = 0; i < m.beam; i++)
        for (const f of m.from) {
          const c: [number, number] = [f[0] + away[0] * i, f[1] + away[1] * i];
          expect(chAt(m.floor, c), `${m.floor} Strahl ${c.join(',')}`).toBe('.');
          expect(plan(m.floor).levels?.[c[1]]?.[c[0]] ?? '0', `${m.floor} eben ${c.join(',')}`).toBe('0');
        }
    }
  });

  it('die Sonnenscheibe steht auf dem Sarkophag, der Lichtschacht auf Boden fern der Bahn des Skarabäus', () => {
    const [dc, dr] = SONNE.disc;
    expect(chAt('grabkammer', [Math.floor(dc), Math.floor(dr)])).toBe('Z');
    expect(chAt('grabkammer', [Math.ceil(dc), Math.floor(dr)])).toBe('Z');
    const lane = WESEN.find((w) => w.id === 'skarabaeus-grabkammer')!.lane!;
    for (const c of SHAFT) {
      expect(chAt('grabkammer', c)).toBe('.');
      expect(lane.every(([a, b]) => Math.abs(a - c[0]) + Math.abs(b - c[1]) > 1)).toBe(true);
    }
  });

  it.each(SEEDS)('Seed %i: Spiegel an festem Mauerwerk, Strahl auf freiem Boden ihrer Etage', (seed) => {
    const w = worldOf(seed);
    const story = storyOf(w);
    expect(story.spiegel.map((m) => m.floor)).toEqual(['halle', 'irrgarten', 'grabkammer']);
    for (const m of story.spiegel) {
      m.from.forEach((f, i) => {
        expect([f[0] + DIRS[m.into][0], f[1] + DIRS[m.into][1]]).toEqual(m.wall[i]);
        expect(w.cell(...m.wall[i]!).solid).toBe(true);
      });
      for (const pair of m.beam)
        for (const p of pair) {
          expect(w.cell(...p).solid, k(p)).toBe(false);
          expect(floorOf(w, p)).toBe(m.floor);
        }
    }
    expect(story.sonne!.shaft.every((p) => !w.cell(...p).solid && floorOf(w, p) === 'grabkammer')).toBe(true);
  });
});

describe('Die Geschichte des Pharaos in den Regeln (#234 P11)', () => {
  const w = () => worldOf(1);
  const scarab = (floor: string) =>
    wesenOf(w()).find((b) => b.kind === 'skarabaeus' && floorOf(w(), b.lane![0]!) === floor)!;
  /** Vor den Skarabäus stellen (westlich von ihm, er steht am Anfang seiner Bahn) und hineinlaufen */
  const intoScarab = (floor: string, packs: Record<string, unknown> = {}, from?: State) => {
    const b = scarab(floor);
    const [x, y] = b.lane![0]!;
    const dirs = (['n', 's', 'e', 'w'] as const).filter((d) => {
      const p: Point = [x - DIRS[d][0], y - DIRS[d][1]];
      return !w().cell(...p).solid && !b.lane!.some((q) => q[0] === p[0] && q[1] === p[1]);
    });
    const d = dirs[0]!;
    const p: Point = [x - DIRS[d][0], y - DIRS[d][1]];
    const s = from ? { ...from, player: { x: p[0], y: p[1], dir: d } } : at(p, d, 1, packs);
    return go(s, [move(d)]);
  };
  const mirror = (floor: string) => storyOf(w()).spiegel.find((m) => m.floor === floor)!;
  const intoMirror = (s: State, floor: string) => {
    const m = mirror(floor);
    return go({ ...s, player: { x: m.from[0]![0], y: m.from[0]![1], dir: m.into } }, [move(m.into)]);
  };

  it('ein Skarabäus gibt Jonas eine Sonnenkugel in die Hand (er zirpt dazu), aber nur eine', () => {
    const r = intoScarab('halle');
    expect(said(r.events)).toEqual(['skarabaeus', 'kugel']);
    expect(r.s.lamp).toBe('pyramide');
    expect(go(r.s, [...ticks(40)]).s.lamp).toBe('pyramide');
    // mit der Kugel in der Hand in den Skarabäus der nächsten Etage: er zirpt, gibt aber keine zweite
    const again = intoScarab('irrgarten', {}, r.s);
    expect(said(again.events)).toEqual(['skarabaeus']);
    expect(again.s.lamp).toBe('pyramide');
    // ohne Kugel gibt auch der eine
    expect(said(intoScarab('irrgarten').events)).toEqual(['skarabaeus', 'kugel']);
  });

  it('ein gehaltener Pfeil in den Spiegel klingt nicht im Takt: er antwortet einmal je Annäherung', () => {
    const m = mirror('halle');
    const held: Cmd = { type: 'move', dir: m.into };
    let r = go({ ...at(m.from[0]!, m.into) }, [held, held, held]);
    expect(said(r.events)).toEqual(['spiegel']);
    expect([r.s.player.x, r.s.player.y]).toEqual(m.from[0]);
    // weg vom Spiegel und wieder hinein: er antwortet neu
    r = go(r.s, [move(BACK[m.into]), ...ticks(3), move(m.into), move(m.into), held, held]);
    expect(said(r.events)).toEqual(['spiegel']);
    // mit der Kugel wird er hell, auch wenn er eben schon geglänzt hat
    r = intoScarab('halle', {}, r.s);
    r = go({ ...r.s, player: { x: m.from[0]![0], y: m.from[0]![1], dir: m.into } }, [move(m.into)]);
    expect(said(r.events)).toEqual(['spiegel', 'sonnenstueck']);
  });

  it('mit der Kugel in den Spiegel: er wird hell und bleibt hell, die Kugel ist fort; ohne Kugel glänzt er nur', () => {
    let r = intoMirror(at([0, 0], 'n'), 'halle');
    expect(said(r.events)).toEqual(['spiegel']);
    expect(sonneOf(r.s.packs).hell).toEqual([]);
    r = intoScarab('halle');
    r = intoMirror(r.s, 'halle');
    expect(said(r.events)).toEqual(['spiegel', 'sonnenstueck']);
    expect(sonneOf(r.s.packs).hell).toEqual(['halle']);
    expect(r.s.lamp).toBeUndefined();
    // raus und wieder hinein: hell bleibt hell
    r = go(r.s, [{ type: 'raus' }, ...ticks(5)]);
    expect(sonneOf(r.s.packs).hell).toEqual(['halle']);
    // ein heller Spiegel nimmt keine zweite Kugel
    r = intoScarab('halle', { pyramide: { sonne: { hell: ['halle'] } } });
    r = intoMirror(r.s, 'halle');
    expect(said(r.events)).toEqual(['spiegel']);
    expect(r.s.lamp).toBe('pyramide');
  });

  it('sind alle Spiegel hell, gibt kein Skarabäus mehr eine Kugel', () => {
    const r = intoScarab('halle', { pyramide: { sonne: { hell: ['halle', 'irrgarten', 'grabkammer'] } } });
    expect(said(r.events)).toEqual(['skarabaeus']);
    expect(r.s.lamp).toBeUndefined();
  });

  it('drei Sonnenstücke: läuft Jonas in den Pharao, leuchtet die Sonne wieder (er gähnt); dann führt der Lichtschacht hinaus', () => {
    const pharao = wesenOf(w()).find((b) => b.kind === 'pharao')!;
    const front: Point = [pharao.cells[0]![0] + DIRS[pharao.dir][0], pharao.cells[0]![1] + DIRS[pharao.dir][1]];
    const toward = BACK[pharao.dir];
    // mit zwei Stücken: nur Gähnen
    let r = go(at(front, toward, 1, { pyramide: { sonne: { hell: ['halle', 'irrgarten'] } } }), [move(toward)]);
    expect(said(r.events)).toEqual(['pharao']);
    expect(sonneOf(r.s.packs).sonne).toBeUndefined();
    r = go(at(front, toward, 1, { pyramide: { sonne: { hell: ['halle', 'irrgarten', 'grabkammer'] } } }), [
      move(toward),
    ]);
    expect(said(r.events)).toEqual(['pharao', 'sonne']);
    expect(sonneOf(r.s.packs).sonne).toBeDefined();
    // ein zweites Mal leuchtet nichts neu auf
    r = go(r.s, [...ticks(3), move(BACK[toward]), ...ticks(3), move(toward), move(toward)]);
    expect(said(r.events).filter((x) => x === 'sonne')).toEqual([]);
    // in den Lichtschacht: Glitzi trägt Jonas hinaus vor die Tür, die Sonne bleibt an
    const shaft = storyOf(w()).sonne!.shaft;
    const [sx, sy] = shaft[0]!;
    const d = (['n', 's', 'e', 'w'] as const).find((dd) => {
      const p: Point = [sx - DIRS[dd][0], sy - DIRS[dd][1]];
      return !w().cell(...p).solid && !shaft.some((q) => q[0] === p[0] && q[1] === p[1]);
    })!;
    r = go({ ...r.s, player: { x: sx - DIRS[d][0], y: sy - DIRS[d][1], dir: d } }, [move(d)]);
    expect(inside(r.events)).toEqual(['flug']);
    expect(w().realm(r.s.player.x, r.s.player.y)).not.toBe('pyramide');
    expect(sonneOf(r.s.packs).sonne).toBeDefined();
  });

  it('ohne Sonne ist der Lichtschacht nur Boden', () => {
    const shaft = storyOf(w()).sonne!.shaft;
    const [sx, sy] = shaft[0]!;
    const d = (['n', 's', 'e', 'w'] as const).find((dd) => !w().cell(sx - DIRS[dd][0], sy - DIRS[dd][1]).solid)!;
    const r = go(at([sx - DIRS[d][0], sy - DIRS[d][1]], d), [move(d)]);
    expect(inside(r.events)).toEqual([]);
    expect([r.s.player.x, r.s.player.y]).toEqual([sx, sy]);
  });

  it('die Kugel bleibt in der Pyramide: draußen ist sie fort, gefundene Stücke bleiben', () => {
    let r = intoScarab('halle', { pyramide: { sonne: { hell: ['irrgarten'] } } });
    expect(r.s.lamp).toBe('pyramide');
    r = go(r.s, [{ type: 'raus' }, TICK]);
    expect(r.s.lamp).toBeUndefined();
    expect(sonneOf(r.s.packs).hell).toEqual(['irrgarten']);
  });

  it('kaputter Spielstand: nichts geschafft, nichts offen', () => {
    expect(sonneOf({ pyramide: { sonne: 'x' } })).toEqual({ hell: [] });
    expect(sonneOf({ pyramide: { sonne: { hell: [1, 'halle'], sonne: 'nie' } } })).toEqual({ hell: ['halle'] });
    expect(geheimOpen({ pyramide: { geheim: { kaefer: 'x', b: 3 } } })).toEqual({ b: 3 });
    expect(geheimOpen({})).toEqual({});
  });
});

describe('Bild der Geschichte (#234 P11)', () => {
  const w = () => worldOf(1);

  it('nur auf der Etage der Figur, nie draußen; Spiegel, Käferwand und Bild im Irrgarten', () => {
    const m = storyOf(w()).spiegel.find((x) => x.floor === 'irrgarten')!;
    const s = at(m.from[0]!, 's');
    const ids = sonneBodies(s, w(), RIDE).map((b) => b.id);
    expect(ids).toContain('innen:spiegel:irrgarten');
    expect(ids).toContain('innen:kaefer:wand');
    expect(ids).toContain('innen:kaefer:bild');
    expect(ids.some((id) => id.includes('halle') || id.includes('grabkammer'))).toBe(false);
    const out = { ...s, player: { ...s.player, ...{ x: s.player.x, y: s.player.y - 200 } } };
    expect(sonneBodies(out, w(), RIDE)).toEqual([]);
  });

  it('Lichtband und Lichtschacht liegen flach am Boden, je Reihe ein Körper (in 2D nie unter dem Boden, nie über der Figur)', () => {
    /** Die Felder, die die Körper bedecken (breiteste Lage), und ob jeder in seiner eigenen Reihe bleibt */
    const covered = (bodies: readonly RideBody[]) => {
      const cells = new Set<string>();
      for (const b of bodies) {
        expect(b.flat).toBe(true);
        expect(b.dir).toBe('e'); // vorn Osten, rechts Süden
        const [f, r, , lf, wr] = b.parts[0]!;
        const [x0, y0] = [b.x + 0.5 + f, b.y + 0.5 + r];
        expect(Math.floor(y0 + 1e-6)).toBe(b.y); // in der Reihe des Körpers
        expect(y0 + wr).toBeLessThanOrEqual(b.y + 1 + 1e-6);
        for (let x = Math.floor(x0 + 1e-6); x < x0 + lf - 1e-6; x++) cells.add(`${x},${b.y}`);
      }
      return cells;
    };
    for (const seed of [1, 2]) {
      const world = worldOf(seed);
      const hell = { pyramide: { sonne: { hell: ['halle', 'irrgarten', 'grabkammer'], sonne: 3 } } };
      for (const m of storyOf(world).spiegel) {
        const s = at(m.from[0]!, 's', seed, hell);
        const band = sonneBodies(s, world, RIDE).filter((b) => b.id.startsWith(`innen:band:${m.floor}`));
        const rows = new Set(m.beam.flat().map((p) => p[1]));
        expect(band).toHaveLength(rows.size);
        expect([...covered(band)].sort()).toEqual([...new Set(m.beam.flat().map(k))].sort());
      }
      const sun = storyOf(world).sonne!;
      const s = at(sun.shaft[0]!, 's', seed, hell);
      const schacht = sonneBodies(s, world, RIDE).filter(
        (b) => b.id === 'innen:schacht' || b.id === 'innen:schacht:reihe1',
      );
      expect(schacht).toHaveLength(2);
      expect([...covered(schacht)].sort()).toEqual(sun.shaft.map(k).sort());
    }
  });

  it('ein heller Spiegel leuchtet, die Flecken seines Strahls glimmen; die Sonne mit Lichtschacht und Körnchen', () => {
    const m = storyOf(w()).spiegel.find((x) => x.floor === 'grabkammer')!;
    const s = at(m.from[0]!, 's', 1, { pyramide: { sonne: { hell: ['grabkammer'], sonne: 3 } } });
    const all = sonneBodies(s, w(), RIDE);
    expect(all.find((b) => b.id === 'innen:spiegel:grabkammer')!.beacon).toBe(true);
    expect(all.filter((b) => b.id.startsWith('innen:band:grabkammer')).length).toBeGreaterThan(1);
    expect(all.filter((b) => b.key === 'innen:glimmen' && b.beacon).length).toBeGreaterThan(5);
    expect(all.find((b) => b.id === 'innen:sonne')!.key).toBe('innen:sonne:1');
    expect(all.find((b) => b.id === 'innen:schacht')!.beacon).toBe(true);
    expect(all.filter((b) => b.key === 'innen:korn')).toHaveLength(6);
    const dark = sonneBodies(at(m.from[0]!, 's'), w(), RIDE);
    expect(dark.find((b) => b.id === 'innen:sonne')!.key).toBe('innen:sonne:0');
    expect(dark.some((b) => b.id.startsWith('innen:schacht') || b.id.startsWith('innen:band'))).toBe(false);
  });

  it('die Käferwand gleitet in gut einer Sekunde zur Seite; bei stillem Bild gleich offen', () => {
    const g = geheimOf(w())[0]!;
    const s0 = at(g.from[0]!, g.into, 1, { pyramide: { geheim: { [g.id]: 100 } } });
    const wall = (s: State, ride: RideAt) => sonneBodies(s, w(), ride).find((b) => b.id === 'innen:kaefer:wand')!.key;
    expect(wall({ ...s0, tick: 100 }, RIDE)).toBe('innen:kaeferwand:0');
    expect(wall({ ...s0, tick: 106 }, RIDE)).not.toBe('innen:kaeferwand:0');
    expect(wall({ ...s0, tick: 100 + SLIDE }, RIDE)).toBe('innen:kaeferwand:20');
    expect(wall({ ...s0, tick: 101 }, { ...RIDE, reduced: true })).toBe('innen:kaeferwand:20');
    expect(wall({ ...s0, tick: 50 }, RIDE)).toBe('innen:kaeferwand:20'); // aus einem früheren Laden
    const zu = at(g.from[0]!, g.into);
    expect(wall(zu, RIDE)).toBe('innen:kaeferwand:0');
    expect(kaeferwandParts(0).length).toBeLessThan(kaeferwandParts(1).length); // offen: die dunkle Öffnung dazu
  });

  it('eigene Formen: kein Rot, kein Aktionsgold; die Kugel in der Hand nur in der Pyramide, in der Grotte die Laterne', () => {
    const colors = new Set(
      [
        ...Object.values(SONNE_COLORS),
        ...[...kaeferwandParts(1), ...spiegelParts(true), ...sonneParts(true)].map((p) => p[6]),
      ].map((c) => c.toLowerCase()),
    );
    expect(colors.has(ACTION_GOLD.toLowerCase())).toBe(false);
    for (const c of colors) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! > 180 && g! < 90 && b! < 90, `rot ${c}`).toBe(false);
    }
    const hands = { lamp: 'pyramide' as const, basket: false, shrooms: false, bucket: false, fish: false };
    expect(carryKey(hands, 'pyramide')).toBe('-sonne');
    expect(carryKey(hands, 'hoehle')).toBe('-lamp');
    expect(carried(hands, 'pyramide')).not.toEqual(carried(hands, 'hoehle'));
  });
});

describe('Töne der Geschichte (#234 P11)', () => {
  it('leise, kurz, aus der Pentatonik, nur als Antwort; die Käferwand rauscht nur sanft', () => {
    const PENTA = new Set([0, 2, 4, 7, 9]);
    for (const [who, score] of Object.entries(SONNE_TOENE)) {
      for (const [hz, len, wave, gain, , delay] of score) {
        expect(gain, who).toBeLessThanOrEqual(0.05);
        expect(len + delay, who).toBeLessThanOrEqual(1);
        if (wave === RAUSCHEN) continue;
        const midi = Math.round(69 + 12 * Math.log2(hz / 440));
        expect(PENTA.has(((midi % 12) + 12) % 12), `${who} ${hz}`).toBe(true);
      }
      const e: PackEvent = { type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' };
      expect(view.score!(e)?.length, who).toBe(score.length);
      expect(view.score!({ ...e, act: 'nah' }) ?? [], who).toEqual([]);
    }
    expect(pack.rules?.inside?.meet).toBeTypeOf('function');
  });
});
