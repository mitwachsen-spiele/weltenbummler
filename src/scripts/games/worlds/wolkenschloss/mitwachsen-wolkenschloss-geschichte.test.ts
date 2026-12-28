// Wolkenschloss, Schritt d „Zone 4 mit der Geschichte“ (#255 X5d, Plan docs/games/wolkenschloss.md): der Glockensaal
// gebaut (Treppe `W` offen, die Brüstung am Balkon), die Geschichte (Federn holen und tragen, an die Glocken hängen, das
// Wolkenlied mit dem Regenbogen und dem Andenken draußen), das Federvögelchen, die Kuschelwand mit dem Wegweiser, Bild
// und Ton. Nur mit `tryInside('wolkenschloss')`; ohne Schalter prüft mitwachsen-wolkenschloss-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { thingOf as registered } from '../../../../data/games/mitwachsen-dinge';
import { WOLKENSCHLOSS_REGENBOGEN } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside, tryWegweiser } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { carried } from '../../mitwachsen-carry';
import { SLIDE } from '../../mitwachsen-inside-geheim';
import { insideGrid } from '../../mitwachsen-inside-look';
import { placeMap, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { keepsakes } from '../../mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { WOLKENSCHLOSS_PACK, WOLKEN_PACK } from '../../test-worlds';
import { KUSCHELWAND, WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_STAIRS } from './mitwachsen-wolkenschloss';
import { BASE_H, BRUESTUNG, MAUER_UP, WOLKENSCHLOSS_BUILT, bruestung } from './mitwachsen-wolkenschloss-bau';
import {
  DONE,
  FEDER_ARTEN,
  FEDER_FARBEN,
  FEDER_TON,
  LIED,
  VOGEL_NAH,
  geschichteOf,
  heldFeder,
  kissenPlan,
  kuschelOf,
  liedReady,
  thingOf,
  vogelZiel,
  wolkenschlossSettle,
  wolkenschlossStory,
  zielAt,
  type Feder,
} from './mitwachsen-wolkenschloss-geschichte';
import {
  BOGEN,
  GESCHICHTE_TOENE,
  bogenParts,
  federParts,
  geschichteBodies,
  geschichteScore,
  glockeParts,
  kuschelParts,
  swingOf,
  vogelParts,
} from './mitwachsen-wolkenschloss-geschichte-look';
import { WOLKENSCHLOSS_THINGS } from './mitwachsen-wolkenschloss-hand';
import { kuschelwolkeTief, ortOf, wolkenschlossThings, wolkenschlossWalls } from './mitwachsen-wolkenschloss-look';
import { WOLKENSCHLOSS_COLORS as C } from './mitwachsen-wolkenschloss-teile';

beforeEach(() => tryInside('wolkenschloss'));
afterEach(() => {
  tryInside('wolkenschloss', false);
  tryWegweiser(false);
});

const PACKS = [WOLKEN_PACK, WOLKENSCHLOSS_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const on = (w: World, floor: string, c: number, r: number): Point =>
  placeMap(w, 'wolkenschloss', WOLKENSCHLOSS_PLACE)!(floor, c, r);
const zone = (w: World, p: Point) => zoneOf(w, 'wolkenschloss', WOLKENSCHLOSS_PLACE, p);
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];

/** Wach an Feld `p`, Stufe 4, das Aufzug-Wölkchen wach; dazu ein Stand der Pakete und vielleicht eine Feder in der Hand */
function at(
  w: World,
  p: readonly [number, number],
  dir: State['player']['dir'] = 'n',
  packs = {},
  thing?: string,
): State {
  const s = initialState(
    w,
    { openGates: ['eis', 'wolken'], packs: { innen: { wach: ['wolkenschloss'] }, ...packs } },
    1,
    4,
  );
  return { ...s, sleeping: false, wokeAt: -1000, player: { x: p[0], y: p[1], dir }, ...(thing && { thing }) };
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
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => ({ type: 'tick' }));
const whos = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'innenwesen' ? [e.who] : []));
const story = (w: World) => wolkenschlossStory(w);
/** Ein Feld neben dem Kissen der Glocke `i` (eins darunter auf der Karte, wo Boden ist) und das Kissen selbst */
function vorKissen(w: World, i: number): { vor: Point; kissen: Point; dir: State['player']['dir'] } {
  const g = story(w).glocken[i]!;
  for (const [dx, dy, dir] of [
    [0, 1, 'n'],
    [0, -1, 's'],
    [1, 0, 'w'],
    [-1, 0, 'e'],
  ] as const) {
    for (const c of g.cells) {
      const v: Point = [c[0] + dx, c[1] + dy];
      if (!story(w).kissen.has(key(v)) && !w.cell(...v).solid) return { vor: v, kissen: c, dir };
    }
  }
  throw new Error('kein Feld vor dem Kissen');
}
/** Einmal vom Feld davor auf das Kissen der Glocke `i` treten */
function aufKissen(w: World, s: State, i: number) {
  const { vor, dir } = vorKissen(w, i);
  return go(w, { ...s, player: { x: vor[0], y: vor[1], dir } }, { type: 'move', dir }, { type: 'tick' });
}

describe('Bau: der Glockensaal (#255 X5d)', () => {
  it('alle vier Zonen gebaut, jede Treppe offen; die Kissen und die Federn begehbar, die Kuschelwand Mauer', () => {
    expect(WOLKENSCHLOSS_BUILT.map((f) => f.id)).toEqual(['wolkenwege', 'schlosshof', 'tuerme', 'glockensaal']);
    const w = world();
    const way = w.insides!.get('wolkenschloss')!;
    expect(way.stairs.size).toBe(2 * 2 * WOLKENSCHLOSS_STAIRS.length);
    const st = story(w);
    expect(st.glocken).toHaveLength(4);
    expect(st.kissen.size).toBe(16);
    for (const g of st.glocken) {
      expect(g.cells).toHaveLength(4);
      for (const p of g.cells) expect(w.cell(...p).solid).toBe(false);
    }
    expect(Object.keys(st.federAt).sort()).toEqual([...FEDER_ARTEN].sort());
    expect(zone(w, st.federAt.hof!)).toBe('schlosshof');
    expect(zone(w, st.federAt.stern!)).toBe('tuerme');
    expect(zone(w, st.federAt.harfe!)).toBe('tuerme');
    expect(zone(w, st.federAt.balkon!)).toBe('glockensaal');
    for (const p of Object.values(st.federAt)) expect(w.cell(...p).solid).toBe(false);
    for (const p of kuschelOf(w)[0]!.wall) expect(w.cell(...p)).toMatchObject({ solid: true, region: 'border' });
    expect(kissenPlan().map((k) => k.length)).toEqual([4, 4, 4, 4]);
  });

  it('die Feder im Sternenzimmer liegt im rosa Turm (links), die der Harfe im lila Turm (rechts)', () => {
    const w = world();
    const st = story(w);
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    expect(ortOf(7, 7, 'tuerme')).toBe('rosa');
    expect(ortOf(26, 7, 'tuerme')).toBe('lila');
    expect(st.federAt.stern).toEqual(on(w, 'tuerme', 7, 7));
    expect(st.federAt.harfe).toEqual(on(w, 'tuerme', 26, 7));
    expect(grid.cell(...st.federAt.harfe!).wall).toBe(false);
  });

  it('die Brüstung am Balkon: niedrig (man sieht hinunter), fest; sonst Mauer MAUER_UP; ohne Zinnen', () => {
    const w = world();
    const cells = bruestung();
    expect(cells.length).toBeGreaterThan(8);
    // bis zum Rand des Plans (Review X5d: sonst lag hinter der Brüstung eine hohe Mauerfläche vor dem Blick hinunter)
    for (const r of [26, 27, 28, 29]) expect(cells).toContainEqual([53, r]);
    for (const [c, r] of cells) {
      const p = on(w, 'glockensaal', c, r);
      expect(w.cell(...p)).toMatchObject({ solid: true, h: BASE_H + 1 + BRUESTUNG });
    }
    // eine Mauer des Saals weiter links bleibt hoch
    expect(w.cell(...on(w, 'glockensaal', 30, 32)).h).toBe(BASE_H + MAUER_UP);
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const low = new Set(cells.map(([c, r]) => key(on(w, 'glockensaal', c, r))));
    for (const p of wolkenschlossThings(w, grid)) {
      // ein Zahn (0,64 breit, 0,42 hoch) auf der Brüstung?
      if (p[3] !== 0.64 || p[5] !== 0.42) continue;
      expect(low.has(key([Math.floor(p[0]), Math.floor(p[1])]))).toBe(false);
    }
  });

  it('Aussehen: Saal und Balkon je eine Note, Mauern des Saals himmelblau; Gold nur am Saum der Kissen', () => {
    const w = world();
    expect(ortOf(24, 18, 'glockensaal')).toBe('saal');
    expect(ortOf(50, 27, 'glockensaal')).toBe('balkon');
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const wallAt = wolkenschlossWalls(w, grid);
    expect(wallAt(...on(w, 'glockensaal', 30, 32))?.color).toBe(C.saal);
    const things = wolkenschlossThings(w, grid);
    const gold = things.filter((p) => GOLDS.includes(p[6]) || GOLDS.includes(p[7] ?? ''));
    const kissen = gold.filter((p) => story(w).kissen.has(key([Math.floor(p[0]), Math.floor(p[1])])));
    // die Hüpfkanten der Wolkenwege und die vier Säume der Kissen, sonst nirgends
    expect(kissen).toHaveLength(4);
    for (const p of kissen) expect(p[5]).toBeLessThanOrEqual(0.05);
  });

  it('vom Balkon tief unten die eigene Kuschelwolke, winzig (Kulisse nur aus dem Saal)', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('wolkenschloss')!);
    const parts = kuschelwolkeTief(w, grid);
    expect(parts.length).toBeGreaterThan(5);
    const floor = w.cell(...on(w, 'glockensaal', 50, 27)).h;
    for (const p of parts) expect(p[2] + p[5]).toBeLessThan(floor);
  });
});

describe('Federn holen und tragen (#255 X5d)', () => {
  it('auf die Feder treten: Jonas nimmt sie (einmal); eine andere tauscht, die alte liegt wieder', () => {
    const w = world();
    const st = story(w);
    const stern = st.federAt.stern!;
    const harfe = st.federAt.harfe!;
    const r1 = go(w, at(w, stern), { type: 'tick' });
    expect(heldFeder(r1.s)).toBe('stern');
    expect(whos(r1.events)).toContain('feder:stern');
    // auf dem Feld bleiben: nichts mehr
    expect(whos(go(w, r1.s, { type: 'tick' }).events).filter((x) => x.startsWith('feder'))).toEqual([]);
    const r2 = go(w, { ...r1.s, player: { ...r1.s.player, x: harfe[0], y: harfe[1] } }, { type: 'tick' });
    expect(heldFeder(r2.s)).toBe('harfe');
    // die Feder vom Sternenzimmer liegt wieder an ihrem Platz (im Bild)
    const keys = geschichteBodies(r2.s, w, AT).map((b) => b.id);
    expect(keys).toContain('innen:feder:stern');
    expect(keys).not.toContain('innen:feder:harfe');
  });

  it('in der linken Hand, 2D und 3D dieselben Teile; der Kern trägt sie ein; raus nimmt sie weg', () => {
    const w = world();
    for (const f of FEDER_ARTEN) {
      expect(registered(thingOf(f))).toBe(WOLKENSCHLOSS_THINGS[thingOf(f)]);
      const parts = WOLKENSCHLOSS_THINGS[thingOf(f)]!.parts;
      for (const p of parts) {
        expect(p[1] + p[4]).toBeLessThanOrEqual(-0.3); // links neben der Figur
        for (const c of [p[6], p[7]]) if (c) expect(GOLDS).not.toContain(c);
      }
    }
    const s = at(w, story(w).federAt.hof!, 'n', {}, thingOf('hof'));
    expect(carried(s, 'wolkenschloss').some((p) => WOLKENSCHLOSS_THINGS[thingOf('hof')]!.parts.includes(p))).toBe(true);
    const out = go(w, s, { type: 'raus' });
    expect(out.s.thing).toBeUndefined();
  });
});

describe('Die Glocken (#255 X5d)', () => {
  it('draufstellen läutet, einmal je Hineintreten; ohne Feder weich und tief', () => {
    const w = world();
    const r = aufKissen(w, at(w, [0, 0]), 0);
    expect(whos(r.events)).toContain('glocke');
    // auf dem Kissen weiter: nichts mehr
    expect(whos(go(w, r.s, ...ticks(30)).events)).not.toContain('glocke');
    expect(geschichteOf(r.s.packs).klang['glocke-1']).toBeDefined();
  });

  it('mit einer Feder: sie fliegt an die Glocke, die klingt in ihrem Ton; die Feder ist aus der Hand', () => {
    const w = world();
    const r = aufKissen(w, at(w, [0, 0], 'n', {}, thingOf('balkon')), 2);
    expect(r.s.thing).toBeUndefined();
    const st = geschichteOf(r.s.packs);
    expect(st.glocken).toEqual({ 'glocke-3': 'balkon' });
    expect(whos(r.events)).toContain('glocke:balkon');
    // die Feder liegt nicht mehr auf dem Balkon, sie steckt an der Glocke
    const ids = geschichteBodies(at(w, story(w).federAt.balkon!, 'n', r.s.packs), w, AT).map((b) => b.key);
    expect(ids).not.toContain('innen:feder:balkon:0');
    expect(ids.some((k) => k.startsWith('innen:glocke:balkon'))).toBe(true);
  });

  it('hängt schon eine: die Glocke läutet nur, die Feder bleibt in der Hand (kein „falsch“)', () => {
    const w = world();
    const packs = { wolkenschloss: { geschichte: { glocken: { 'glocke-1': 'hof' } } } };
    const r = aufKissen(w, at(w, [0, 0], 'n', packs, thingOf('stern')), 0);
    expect(heldFeder(r.s)).toBe('stern');
    expect(whos(r.events)).toContain('glocke:hof');
    expect(geschichteOf(r.s.packs).glocken).toEqual({ 'glocke-1': 'hof' });
  });

  it('alle vier, gleich welche Reihenfolge und welche Glocke: das Wolkenlied, der Regenbogen, draußen das Andenken', () => {
    const w = world();
    let s = at(w, [0, 0]);
    const order: Feder[] = ['harfe', 'hof', 'balkon', 'stern'];
    const events: GameEvent[] = [];
    order.forEach((f, i) => {
      s = { ...s, thing: thingOf(f) };
      const r = aufKissen(w, s, 3 - i);
      s = r.s;
      events.push(...r.events);
    });
    const st = geschichteOf(s.packs);
    expect(liedReady(st)).toBe(true);
    expect(st.fertig).toBeDefined();
    expect(whos(events).filter((x) => x === 'lied')).toHaveLength(1);
    expect(keepsakes(s.packs)).toEqual(['wolkenschloss']);
    // der Regenbogen wächst, dann bleibt er
    const later = go(w, s, ...ticks(LIED + 5)).s;
    const bogen = geschichteBodies(later, w, AT).find((b) => b.id === 'innen:regenbogen')!;
    expect(bogen.parts).toHaveLength(BOGEN.n * 6);
    // weiter läuten: kein zweites Lied
    const again = aufKissen(w, go(w, later, { type: 'move', dir: 's' }).s, 0);
    expect(whos(again.events)).not.toContain('lied');
  });

  it('nach dem Laden (Takt wieder 0): Lied und Regenbogen laufen nicht noch einmal ab, alles bleibt fertig', () => {
    const w = world();
    const glocken = { 'glocke-1': 'hof', 'glocke-2': 'stern', 'glocke-3': 'harfe', 'glocke-4': 'balkon' };
    const s = at(w, on(w, 'glockensaal', 24, 20), 'n', {
      wolkenschloss: { geschichte: { glocken, klang: { 'glocke-1': 500 }, fertig: 480 } },
    });
    wolkenschlossSettle(s);
    const st = geschichteOf(s.packs);
    expect(st.fertig).toBe(DONE);
    expect(st.klang['glocke-1']).toBe(DONE);
    const bogen = geschichteBodies(s, w, AT).find((b) => b.id === 'innen:regenbogen')!;
    expect(bogen.parts).toHaveLength(BOGEN.n * 6);
  });

  it('kaputter Spielstand: nichts geschafft; Unbekanntes fällt weg, jede Feder höchstens einmal', () => {
    expect(geschichteOf({ wolkenschloss: { geschichte: 'x' } })).toEqual({ glocken: {}, klang: {} });
    const st = geschichteOf({
      wolkenschloss: { geschichte: { glocken: { a: 'hof', b: 'hof', c: 'drache' }, klang: { a: 'x', b: 3 } } },
    });
    expect(st.glocken).toEqual({ a: 'hof' });
    expect(st.klang).toEqual({ b: 3 });
  });
});

describe('Das Federvögelchen (#255 X5d)', () => {
  it('nicht auf den Wolkenwegen; im Hof bei der Feder; im Turm bei der nächsten; im Saal ohne Feder beim Balkon', () => {
    const w = world();
    const st = story(w);
    const wege = w.insides!.get('wolkenschloss')!.landing[0]!;
    expect(vogelZiel(at(w, wege), w)).toBeUndefined();
    expect(vogelZiel(at(w, on(w, 'schlosshof', 21, 17)), w)?.id).toBe('feder:hof');
    expect(vogelZiel(at(w, on(w, 'tuerme', 8, 12)), w)?.id).toBe('feder:stern');
    expect(vogelZiel(at(w, on(w, 'tuerme', 25, 12)), w)?.id).toBe('feder:harfe');
    expect(vogelZiel(at(w, on(w, 'glockensaal', 24, 20)), w)?.id).toBe('feder:balkon');
    expect(zielAt(w, 'feder:hof')?.at).toEqual(st.federAt.hof);
  });

  it('mit einer Feder: zur Treppe hinauf, im Saal beim nächsten freien Kissen; liegt keine mehr im Hof: zur Treppe hinauf', () => {
    const w = world();
    const hof = at(w, on(w, 'schlosshof', 21, 17), 'n', {}, thingOf('hof'));
    expect(vogelZiel(hof, w)?.id).toBe('treppe:schlosshof:tuerme');
    const saal = at(w, on(w, 'glockensaal', 24, 20), 'n', {}, thingOf('hof'));
    expect(vogelZiel(saal, w)?.id).toMatch(/^kissen:glocke-/);
    const voll = { wolkenschloss: { geschichte: { glocken: { 'glocke-1': 'hof' } } } };
    expect(vogelZiel(at(w, on(w, 'schlosshof', 21, 17), 'n', voll), w)?.id).toBe('treppe:schlosshof:tuerme');
    // im Saal liegt keine mehr, wohl aber im Hof: zur Treppe hinab
    const saalLeer = {
      wolkenschloss: { geschichte: { glocken: { 'glocke-1': 'balkon', 'glocke-2': 'stern', 'glocke-3': 'harfe' } } },
    };
    expect(vogelZiel(at(w, on(w, 'glockensaal', 24, 20), 'n', saalLeer), w)?.id).toBe('treppe:glockensaal:tuerme');
    // alle hängen: auf der ersten Glocke
    const alle = {
      wolkenschloss: { geschichte: { glocken: { ...saalLeer.wolkenschloss.geschichte.glocken, 'glocke-4': 'hof' } } },
    };
    expect(vogelZiel(at(w, on(w, 'glockensaal', 24, 20), 'n', alle), w)?.id).toBe('glocke:glocke-1');
    expect(vogelZiel(at(w, on(w, 'schlosshof', 21, 17), 'n', alle), w)).toBeUndefined();
  });

  it('nah heran: tschilpt einmal je Ziel; ändert sich das Ziel, hüpft er hinüber (von, seit)', () => {
    const w = world();
    const f = story(w).federAt.hof!;
    const near: Point = [f[0], f[1] + 2];
    const r = go(w, at(w, near), { type: 'tick' });
    expect(whos(r.events).filter((x) => x === 'vogel')).toEqual(['vogel']);
    // (die Pustel daneben antwortet aufs Stehenbleiben, das Vögelchen tschilpt nicht noch einmal)
    expect(whos(go(w, r.s, ...ticks(50)).events).filter((x) => x === 'vogel')).toEqual([]);
    // die Feder genommen: das Ziel wird die Treppe, er hüpft von der Feder hinüber
    const took = go(w, { ...r.s, player: { ...r.s.player, x: f[0], y: f[1] } }, { type: 'tick' }).s;
    const st = geschichteOf(took.packs);
    expect(st.vogel).toBe('treppe:schlosshof:tuerme');
    expect(st.von).toBe('feder:hof');
    expect(st.hops).toBe(took.tick);
    expect(VOGEL_NAH).toBeLessThanOrEqual(3);
  });

  it('nie im Weg: nur Bild, kein Feld; im Bild über seinem Ziel, mit Blick zu Jonas; kein Gold, kein Rot', () => {
    const w = world();
    const s = at(w, on(w, 'schlosshof', 21, 17));
    const vogel = geschichteBodies(s, w, AT).find((b) => b.id === 'innen:federvogel')!;
    const f = story(w).federAt.hof!;
    expect(vogel.x).toBeCloseTo(f[0] + 0.5);
    expect(vogel.z).toBeGreaterThan(w.cell(...f).h + 1);
    for (const wing of [0, 1] as const)
      for (const p of vogelParts(wing))
        for (const c of [p[6], p[7]]) {
          if (!c) continue;
          expect(GOLDS).not.toContain(c);
          const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
          expect(r - Math.min(g, b), c).toBeLessThan(100);
        }
  });
});

describe('Geheimweg: die Kuschelwand (#255 X5d)', () => {
  it('genau einer; hineinlaufen: die Kissen geben nach; danach hindurch in die Torhalle vor das kleine Aufzug-Wölkchen', () => {
    tryWegweiser(true);
    const w = world();
    const [g] = kuschelOf(w);
    expect(kuschelOf(w)).toHaveLength(1);
    const from = g!.from[0]!;
    const r1 = go(w, at(w, from, g!.into), { type: 'move', dir: g!.into });
    expect(whos(r1.events)).toEqual(['kuschelwand']);
    expect([r1.s.player.x, r1.s.player.y]).toEqual(from); // erst geben die Kissen nach
    const r2 = go(w, r1.s, ...ticks(SLIDE), { type: 'move', dir: g!.into });
    const there: Point = [r2.s.player.x, r2.s.player.y];
    expect(zone(w, there)).toBe(KUSCHELWAND.toFloor);
    expect(there).toEqual(g!.to[0]);
    expect(r2.s.player.dir).toBe(g!.out);
    // das kleine Aufzug-Wölkchen wartet gleich hinter ihm, nah am Himmelbett
    const bodies = geschichteBodies(r1.s, w, AT).map((b) => b.id);
    expect(bodies).toContain('innen:kuschelwand');
    expect(bodies.some((id) => id.startsWith('wegweiser') || id.includes('wegweiser'))).toBe(true);
  });

  it('das Bild: zu vier Kissen vor der Wand, offen schmaler, dahinter das Wölkchen lachend; kein Gold', () => {
    const zu = kuschelParts(0);
    const auf = kuschelParts(1);
    expect(zu).toHaveLength(4);
    expect(auf.length).toBeGreaterThan(10);
    const width = (ps: ReturnType<typeof kuschelParts>) => ps.slice(0, 4).reduce((a, p) => a + p[4], 0);
    expect(width(auf)).toBeLessThan(width(zu) * 0.5);
    for (const p of [...zu, ...auf]) {
      for (const c of [p[6], p[7]]) if (c) expect(GOLDS).not.toContain(c);
      expect(p[0] + p[3]).toBeLessThanOrEqual(0.6 + 1e-9); // nichts steckt in der Mauer dahinter
    }
  });
});

describe('Bild der Geschichte (#255 X5d)', () => {
  it('Federn in ihrer Farbe, leuchtend; Glocke ohne Feder hell, mit Feder in deren Farbe; Gold nirgends', () => {
    for (const f of FEDER_ARTEN) {
      const parts = federParts(f);
      expect(parts.some((p) => p[6] === FEDER_FARBEN[f].color && p[9]?.halo)).toBe(true);
      const g = glockeParts(0, f);
      expect(g.some((p) => p[6] === FEDER_FARBEN[f].light)).toBe(true);
      for (const p of [...parts, ...g]) for (const c of [p[6], p[7]]) if (c) expect(GOLDS).not.toContain(c);
    }
    expect(glockeParts(0).some((p) => p[9]?.halo)).toBe(false);
  });

  it('die Glocke schwingt aus und wird ruhig; still schwingt sie nicht', () => {
    expect(swingOf(0, false)).toBe(0);
    const seen = new Set(Array.from({ length: 20 }, (_, i) => swingOf(i / 20, false)));
    expect(seen.size).toBeGreaterThan(2);
    expect(swingOf(0.98, false)).toBe(0);
    for (let p = 0; p < 1; p += 0.05) expect(swingOf(p, true)).toBe(0);
    // der breite Rand unten schwingt am weitesten zur Seite
    const rim = (sw: number) => glockeParts(sw)[7]![1];
    expect(rim(-2)).toBeLessThan(rim(0));
    expect(rim(2)).toBeGreaterThan(rim(0));
  });

  it('der Regenbogen: sechs Bänder in Pastell, wächst von links nach rechts; nicht unter dem Boden', () => {
    expect(bogenParts(0)).toEqual([]);
    const half = bogenParts(0.5);
    const full = bogenParts(1);
    expect(full).toHaveLength(BOGEN.n * 6);
    expect(half.length).toBe(full.length / 2);
    expect(new Set(full.map((p) => p[6]))).toEqual(new Set(WOLKENSCHLOSS_REGENBOGEN));
    expect(Math.max(...half.map((p) => p[1]))).toBeLessThan(Math.max(...full.map((p) => p[1])));
    for (const p of full) expect(p[2]).toBeGreaterThanOrEqual(0);
  });

  it('im Saal: Glocken, Kuschelwand, Federn der Zone, das Vögelchen; draußen nichts; in den Wolkenwegen nichts', () => {
    const w = world();
    const saal = geschichteBodies(at(w, on(w, 'glockensaal', 24, 20)), w, AT).map((b) => b.id);
    for (const id of [
      'innen:glocke-1',
      'innen:glocke-4',
      'innen:kuschelwand',
      'innen:feder:balkon',
      'innen:federvogel',
    ])
      expect(saal).toContain(id);
    expect(saal).not.toContain('innen:feder:hof');
    expect(saal).not.toContain('innen:regenbogen');
    expect(geschichteBodies(at(w, w.homes.wolken.bed), w, AT)).toEqual([]);
    expect(geschichteBodies(at(w, w.insides!.get('wolkenschloss')!.landing[0]!), w, AT)).toEqual([]);
  });
});

describe('Töne der Geschichte (#255 X5d)', () => {
  it('nur als Antwort, leise, Sinus aus der C-Pentatonik (oder weiches Rauschen); das Lied kurz', () => {
    const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((hz) => [hz, hz * 2, hz * 4, hz * 8, hz * 0.5]);
    for (const [who, tones] of Object.entries(GESCHICHTE_TOENE)) {
      for (const [hz, len, wave, gain, , delay] of tones) {
        expect(gain, who).toBeLessThanOrEqual(0.02);
        expect(len + delay, who).toBeLessThanOrEqual(who === 'lied' ? 5 : 2);
        if (wave === 'sine')
          expect(
            PENTA.some((p) => Math.abs(p - hz) / p < 0.01),
            `${who} ${hz}`,
          ).toBe(true);
      }
      expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' })).toEqual(tones);
    }
    for (const f of FEDER_ARTEN) expect(GESCHICHTE_TOENE[`glocke:${f}`]![0]![0]).toBe(FEDER_TON[f]);
    expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who: 'pustel', act: 'antwort' })).toBeUndefined();
  });

  it('zehn Minuten im Saal ohne zu tun: höchstens ein Tschilpen zu Beginn, sonst still', () => {
    const w = world();
    const s = at(w, on(w, 'glockensaal', 24, 28));
    const said = whos(go(w, s, ...ticks(6000)).events);
    expect(said.filter((x) => x !== 'vogel')).toEqual([]);
    expect(said.length).toBeLessThanOrEqual(1);
  });
});
