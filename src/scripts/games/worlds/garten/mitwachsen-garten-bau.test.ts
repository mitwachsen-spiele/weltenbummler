// Garten oben, Schritt b „Tür und Zone 1“ (#255 X1b, Plan docs/games/garten-oben.md): der Wurzeltunnel gebaut an der
// Stelle weit weg, ohne Bett drinnen, mit Tür, Raus- und Mond-Knopf ins Höhlenbett, dem Aussehen und den Tropfis an
// der Tropfquelle. Nur mit `tryInside('garten')`; ohne Schalter prüft mitwachsen-garten-live.test.ts den Abdruck. Seit
// Schritt c (#255 X1c) sind auch Moosstufen und Glashaus gebaut; was dort neu ist, prüft mitwachsen-garten-zonen.test.ts.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { DIRS } from '../../../../lib/games/front';
import { insideGrid } from '../../mitwachsen-inside-look';
import { planArea } from '../../mitwachsen-inside-zonen';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GARTEN_PACK, HOEHLE_PACK } from '../../test-worlds';
import { GARTEN, GLASHAUS, MOOSSTUFEN, WALK, WURZELTUNNEL } from './mitwachsen-garten';
import { GARTEN_BUILT, ROCK, builtStairs, cellOf, closedStairs } from './mitwachsen-garten-bau';
import {
  GARTEN_COLORS,
  GARTEN_LOOK,
  GARTEN_NOTES,
  gartenCells,
  gartenClutterSpots,
  gartenOrtAt,
  gartenThings,
  ortOf,
} from './mitwachsen-garten-look';
import { GARTEN_WESEN, GARTEN_WESEN_PLAN, gartenWesenOf } from './mitwachsen-garten-wesen';
import {
  GARTEN_WESEN_TOENE,
  TROPFI_COLORS,
  gartenWesenScore,
  jumpOf,
  tropfiParts,
} from './mitwachsen-garten-wesen-look';

beforeEach(() => tryInside('garten'));
afterEach(() => tryInside('garten', false));

const PACKS = [HOEHLE_PACK, GARTEN_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};

/** Wach an Feld `p`, Stufe 4, Tür zum Garten wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], late = false, wach = true): State {
  const packs = wach ? { innen: { wach: ['garten'] } } : {};
  const s = initialState(w, { openGates: ['hoehle'], packs }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, late, player: { x: p[0], y: p[1], dir: 'n' } };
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
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;

describe('Bau: der Wurzeltunnel an der Stelle weit weg (#255 X1b)', () => {
  it.each([1, 42, 96, 367])(
    'Seed %i: nur Felder des Platzes, kein Bett drinnen, Zuhause ist das Höhlenbett',
    (seed) => {
      const w = world(seed);
      expect(w.worlds).toContain('garten');
      const area = FAR_SLOTS.garten.area;
      const way = w.insides!.get('garten')!;
      for (const p of [...way.inner, ...way.landing]) {
        expect(p[0]).toBeGreaterThanOrEqual(area.x0);
        expect(p[0]).toBeLessThanOrEqual(area.x1);
        expect(p[1]).toBeGreaterThanOrEqual(area.y0);
        expect(p[1]).toBeLessThanOrEqual(area.y1);
        expect(w.realm(...p)).toBe('garten');
      }
      // kein Bett drinnen: Bett, Aufwachen und Wiese sind die der Grotte (#255 K1, `homeIn`)
      expect(w.homes.garten).toBe(w.homes.hoehle);
      expect(w.realm(...w.homes.garten.bed)).toBe('hoehle');
      // der Weg durch die Tür: hinein nach Norden (im Plan nach oben), hinaus nach Süden; seit Schritt c die
      // Wurzeltreppen U und V offen, seit Schritt d auch W (je 2 Felder breit, in je zwei Zonen)
      expect(way.inward).toBe('n');
      expect(way.stairs.size).toBe(12);
    },
  );

  it('gebaut sind alle vier Zonen (seit X1d): so viele begehbare Felder wie in den Plänen, alle Treppen offen', () => {
    expect(GARTEN_BUILT.map((f) => f.id)).toEqual(['wurzeltunnel', 'moosstufen', 'glashaus', 'garten']);
    expect([...closedStairs(GARTEN_BUILT)]).toEqual([]);
    expect(builtStairs(GARTEN_BUILT).map((s) => s.ch)).toEqual(['U', 'V', 'W']);
    const w = world();
    const grid = insideGrid(w, w.insides!.get('garten')!);
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid);
    expect(gartenCells(w, 'W')).toHaveLength(4); // in Glashaus und Garten
    const area = [WURZELTUNNEL, MOOSSTUFEN, GLASHAUS, GARTEN].reduce(
      (a, f) => a + planArea(f, (ch) => WALK.has(ch)),
      0,
    );
    expect(open).toHaveLength(area);
    // eine Treppe, deren Zone fehlt, wäre zu (so war es bis X1d mit W): ohne den Garten ist W wieder Wurzelwerk
    expect([...closedStairs([WURZELTUNNEL, MOOSSTUFEN, GLASHAUS])]).toEqual(['W']);
  });

  it('Felder: Boden aus Erde der Grotte mit den Höhen des Plans, Wände 2 darüber aus Fels, eine geschlossene Treppe fest', () => {
    expect(cellOf('.', 0)).toMatchObject({ h: 1, solid: false, region: 'garten', ground: 'grotto' });
    expect(cellOf('3', 3)).toMatchObject({ h: 4, solid: false });
    expect(cellOf('#', 2)).toMatchObject({ h: 5, solid: true, region: 'border' });
    expect(cellOf('U', 3, new Set(['U']))).toMatchObject({ h: 4, solid: true, region: 'garten' });
    expect(ROCK.deco).toBeNull(); // Mauerwerk antwortet nicht wie Fels der Grotte
  });
});

describe('Regeln: Tür, Raus, Mond-Knopf (#255 X1b, alles neutral)', () => {
  it('wache Tür: vom Platz davor nach Norden hinein, an der Ankunft hinter der Tür, Blick hinein', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    const { s, events } = go(w, at(w, way.porch[0]!), { type: 'move', dir: 'n' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'in', region: 'garten' });
    expect(w.realm(s.player.x, s.player.y)).toBe('garten');
    expect([s.player.x, s.player.y]).toEqual([...way.landing[0]!]);
    expect(s.player.dir).toBe('n');
  });

  it('schlafende Tür: sanft anstoßen, draußen bleiben', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    const { s, events } = go(w, at(w, way.porch[0]!, false, false), { type: 'move', dir: 'n' });
    expect(events.some((e) => e.type === 'inside')).toBe(false);
    expect(events.some((e) => e.type === 'bump')).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...way.porch[0]!]);
  });

  it('Raus aus jedem Feld der Zone: sofort draußen vor der Tür, am Höhlenbett', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    const grid = insideGrid(w, way);
    for (const p of grid.floors.filter(([x, y]) => !w.cell(x, y).solid).filter((_, i) => i % 37 === 0)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('hoehle');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
  });

  it('zu Fuß hinaus: auf die Wurzeltreppe hinab treten', () => {
    const w = world();
    const way = w.insides!.get('garten')!;
    const { s, events } = go(
      w,
      { ...at(w, way.landing[0]!), player: { ...at(w, way.landing[0]!).player, dir: 's' } },
      {
        type: 'move',
        dir: 's',
      },
    );
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'out' });
    expect(w.realm(s.player.x, s.player.y)).toBe('hoehle');
  });

  it('Mond-Knopf am Abend: ins Höhlenbett, dort schlafen und aufwachen; nicht tagsüber', () => {
    const w = world();
    const deep = gartenCells(w, '3')[0]!; // der Kristallgang, tief drinnen
    const day = go(w, at(w, deep), { type: 'mond' });
    expect(day.s.sleeping).toBe(false);
    const { s, events } = go(w, at(w, deep, true), { type: 'mond' });
    expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'mond', region: 'garten' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.hoehle.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(morning.sleeping).toBe(false);
    expect(w.realm(morning.player.x, morning.player.y)).toBe('hoehle');
  });
});

describe('Wesen: die Tropfis an der Tropfquelle (#255 X1b)', () => {
  it('zwei Tropfis im Nebenraum der Quelle, auf Boden, nie auf Tür, Ankunft oder Quelle; die Bahn ist begehbar', () => {
    const w = world();
    expect(gartenWesenOf(w).map((b) => b.id)).toEqual(GARTEN_WESEN_PLAN.map((p) => p.id));
    // die beiden an der Quelle im Wurzeltunnel (Knospis und Teich: mitwachsen-garten-zonen.test.ts)
    const all = gartenWesenOf(w).filter((b) => ['tropfi-quelle', 'tropfi-hupf'].includes(b.id));
    expect(all).toHaveLength(2);
    const way = w.insides!.get('garten')!;
    const keep = new Set([...way.inner, ...way.landing, ...gartenCells(w, 'Q')].map(key));
    for (const b of all) {
      for (const p of [...b.cells, ...(b.lane ?? [])]) {
        expect(w.cell(...p).solid, `${b.id} ${key(p)}`).toBe(false);
        expect(w.realm(...p)).toBe('garten');
        expect(keep.has(key(p)), `${b.id} ${key(p)}`).toBe(false);
      }
      // nah an der Quelle (höchstens 3 Felder)
      const [q] = gartenCells(w, 'Q');
      expect(Math.max(Math.abs(b.cells[0]![0] - q![0]), Math.abs(b.cells[0]![1] - q![1]))).toBeLessThanOrEqual(3);
    }
    // der Weg zur Quelle bleibt frei: neben ihr ein Feld ohne Wesen und ohne Bahn
    const taken = new Set(all.flatMap((b) => [...b.cells, ...(b.lane ?? [])]).map(key));
    const [q] = gartenCells(w, 'Q');
    const free = Object.values(DIRS).some(([dx, dy]) => {
      const p = [q![0] + dx, q![1] + dy] as const;
      return !w.cell(...p).solid && w.realm(...p) === 'garten' && !taken.has(key(p));
    });
    expect(free).toBe(true);
  });

  it('Hineinlaufen: Der Tropfi antwortet einmal mit „plip“, gehaltener Pfeil bleibt still', () => {
    const w = world();
    const t = gartenWesenOf(w).find((b) => b.id === 'tropfi-quelle')!;
    const [x, y] = t.cells[0]!;
    // von Süden in ihn hinein (der Platz darunter ist Boden)
    const s0 = at(w, [x, y + 1]);
    const first = go(w, s0, { type: 'move', dir: 'n' });
    const said = first.events.filter((e) => e.type === 'innenwesen');
    expect(said).toEqual([{ type: 'innenwesen', x, y, who: 'tropfi', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual([x, y + 1]);
    const again = go(w, first.s, { type: 'move', dir: 'n' });
    expect(again.events.some((e) => e.type === 'innenwesen')).toBe(false);
    const score = gartenWesenScore(said[0] as never);
    expect(score).toEqual([...GARTEN_WESEN_TOENE.tropfi]);
    expect(score!.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.03)).toBe(true);
  });

  it('der Tropfi auf der Bahn hüpft weiter, nie auf Jonas zu (die neutralen Regeln der Pyramide)', () => {
    const w = world();
    const hupf = gartenWesenOf(w).find((b) => b.id === 'tropfi-hupf')!;
    expect(hupf.lane).toHaveLength(3);
    // weit weg (an der Ankunft): Nach genug Takten ist er ein Feld weiter
    let s = at(w, w.insides!.get('garten')!.landing[0]!);
    for (let i = 0; i < 60; i++) s = go(w, s, { type: 'tick' }).s;
    const roll = (s.packs.garten as { wesen: { roll: Record<string, { i: number }> } }).wesen.roll['tropfi-hupf'];
    expect(roll?.i).toBeGreaterThan(0);
    expect(GARTEN_WESEN.kinds.tropfi?.roll).toBeDefined();
  });

  it('Bild: ein Tropfen in Türkis mit Augen, kein Gold; die Antwort ein Sprung, bei stillem Bild oben', () => {
    const parts = tropfiParts();
    const colors = new Set(parts.flatMap((p) => [p[6], p[7]]));
    expect(colors.has(TROPFI_COLORS.water)).toBe(true);
    expect(colors.has(TROPFI_COLORS.eye)).toBe(true);
    expect(colors.has(ACTION_GOLD)).toBe(false);
    expect(jumpOf(undefined, false)).toEqual({ up: 0, squash: 0 });
    expect(jumpOf(0.45, false).up).toBeGreaterThan(0.4);
    expect(jumpOf(0.1, false)).toMatchObject({ up: 0 });
    expect(jumpOf(0.1, true).up).toBeGreaterThan(0);
    expect(jumpOf(0.95, false)).toEqual({ up: 0, squash: 0 });
  });
});

describe('Aussehen: Zone 1 (#255 X1b)', () => {
  it('Wurzeln an den Wänden, Erde und Moos am Boden, Leuchtkristalle; kein Gold, kein Rot', () => {
    expect(GARTEN_LOOK.realm).toBe('garten');
    expect(GARTEN_LOOK.skins).toMatchObject({ wall: 'rinde', floor: 'fell' });
    const all = [...Object.values(GARTEN_COLORS), ...Object.values(GARTEN_NOTES).flatMap((n) => [n.band, ...n.floor])];
    expect(all).not.toContain(ACTION_GOLD);
    for (const c of all) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! - Math.max(g!, b!), c).toBeLessThan(60); // nichts Rotes
    }
    expect(GARTEN_LOOK.top?.mask).toBeLessThan(0.82); // dünner als das Dunkel der Pyramide: hier beginnt der Weg ins Helle
  });

  it('Räume: oben der Kristallgang, links unten die Quelle, sonst Tunnel und Halle; je Feld der gebauten Zone', () => {
    expect(ortOf(16, 4)).toBe('kristall');
    expect(ortOf(17, 11)).toBe('tunnel');
    expect(ortOf(4, 13)).toBe('quelle');
    expect(ortOf(17, 23)).toBe('halle');
    const w = world();
    const grid = insideGrid(w, w.insides!.get('garten')!);
    expect(gartenOrtAt(w, grid, gartenCells(w, '3')[0]!)).toBe('kristall');
    expect(gartenOrtAt(w, grid, gartenCells(w, 'Q')[0]!)).toBe('quelle');
    expect(gartenOrtAt(w, grid, gartenCells(w, '1')[0]!)).toBe('halle');
  });

  it('Dinge: Treppe hinab an der Tür, Wurzelwerk an der Treppe hinauf, die Quelle; alles in der Zone', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('garten')!);
    const parts = gartenThings(w, grid);
    expect(parts.length).toBeGreaterThan(20);
    const area = FAR_SLOTS.garten.area;
    for (const [x, y] of parts) {
      expect(x).toBeGreaterThanOrEqual(area.x0);
      expect(x).toBeLessThanOrEqual(area.x1 + 1);
      expect(y).toBeGreaterThanOrEqual(area.y0);
      expect(y).toBeLessThanOrEqual(area.y1 + 1);
    }
    for (const ch of ['T', 'U', 'Q'])
      for (const [cx, cy] of gartenCells(w, ch))
        expect(
          parts.some(([x, y]) => Math.floor(x + 0.001) === cx && Math.floor(y + 0.001) === cy),
          ch,
        ).toBe(true);
  });

  it('Moosbüschel und Leuchtpilze an geraden Wänden: neutral gesucht (`wallSpots`), dieselben Plätze wie vorher', () => {
    // seit dem Review von X1b sucht `wallSpots` (mitwachsen-inside-look.ts) die Plätze wie bei der Pyramide; die Plätze
    // im Wurzeltunnel blieben dieselben, auch seit Schritt c (dort kommen nur die der neuen Zonen dazu, in anderer
    // Reihenfolge gesucht); die Zone liegt in jedem Seed gleich im Platz weit weg
    const was = '1006,-12s 1010,-11s 1013,-11s 1018,-28w 1019,-31e 1020,-20n 1027,-11s';
    for (const seed of [1, 42, 96]) {
      const w = world(seed);
      const grid = insideGrid(w, w.insides!.get('garten')!);
      const spots = gartenClutterSpots(w, grid).filter((p) =>
        ['halle', 'tunnel', 'kristall', 'quelle'].includes(gartenOrtAt(w, grid, [p.x, p.y]) ?? ''),
      );
      const got = spots.map((p) => `${p.x},${p.y}${p.to}`).sort();
      expect(got.join(' '), `Seed ${seed}`).toBe(was);
    }
  });
});
