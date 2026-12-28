// Biberbau, Schritt d „Zone 4 mit der Geschichte“ (#255 X6d, Plan docs/games/biberbau.md): der Wohnkessel gebaut (Nest,
// Spielecke, Lichterkette, die Rampe `W` offen), die Geschichte (Moos und Stöckchen holen und tragen, die drei Löcher
// stopfen, das Ende mit der Lichterkette, den schlafenden Biberkindern und dem Andenken draußen), die Biberkinder, die
// Hintertür mit dem Wegweiser, Bild und Ton (das Andenken draußen am Eingang prüft mitwachsen-biberbau-live.test.ts,
// weil es im Paket der Wald-Welt liegt). Nur mit `tryInside('biberbau')`; ohne Schalter prüft
// mitwachsen-biberbau-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, LOOK, figureParts, type Point } from '../../../../data/games/mitwachsen';
import { thingOf as registered } from '../../../../data/games/mitwachsen-dinge';
import { BIBERBAU_LICHTER } from '../../../../data/games/mitwachsen-geheimorte';
import { tryInside, tryWegweiser } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { DIRS } from '../../../../lib/games/front';
import { carried, handsFree } from '../../mitwachsen-carry';
import { SLIDE } from '../../mitwachsen-inside-geheim';
import { insideGrid } from '../../mitwachsen-inside-look';
import { placeMap, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { keepsakes } from '../../mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { BIBERBAU_PACK, WALD_PACK } from '../../test-worlds';
import { BIBERBAU_PLACE, HINTER, HINTERTUER, LOCH, NEST } from './mitwachsen-biberbau';
import {
  DONE,
  LICHTER,
  LOCH_IDS,
  alleZu,
  biberbauSettle,
  biberbauStory,
  fundOf,
  geschichteOf,
  heldFund,
  hinterOf,
  lochZu,
  thingOf,
  waerme,
} from './mitwachsen-biberbau-geschichte';
import {
  GESCHICHTE_COLORS,
  GESCHICHTE_TOENE,
  geschichteBodies,
  geschichteScore,
  hintertuerParts,
  lochOben,
  stopfParts,
  ZUG_BLAETTER,
  zugParts,
} from './mitwachsen-biberbau-geschichte-look';
import { BIBERBAU_THINGS } from './mitwachsen-biberbau-hand';
import { BIBERBAU_COLORS, biberbauCells, biberbauOrtAt, biberbauThings, ortOf } from './mitwachsen-biberbau-look';
import { DECKE_COLORS, DECKE_HOCH, kindParts, kindPose } from './mitwachsen-biberbau-tiere-look';
import { BIBERBAU_WESEN_TOENE, biberbauWesenBodies } from './mitwachsen-biberbau-wesen-look';
import { biberbauWesenOf } from './mitwachsen-biberbau-wesen';
import { KETTE, NEST_FORM, kettenPlaetze } from './mitwachsen-biberbau-wohnkessel';

beforeEach(() => tryInside('biberbau'));
afterEach(() => {
  tryInside('biberbau', false);
  tryWegweiser(false);
});

const PACKS = [WALD_PACK, BIBERBAU_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const on = (w: World, floor: string, c: number, r: number): Point =>
  placeMap(w, 'biberbau', BIBERBAU_PLACE)!(floor, c, r);
const zone = (w: World, p: Point) => zoneOf(w, 'biberbau', BIBERBAU_PLACE, p);

/** Wach an Feld `p`, Stufe 4, der Eingang wach; dazu ein Stand der Pakete */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', packs = {}): State {
  const s = initialState(w, { openGates: ['wald'], packs: { innen: { wach: ['biberbau'] }, ...packs } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, player: { x: p[0], y: p[1], dir } };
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
/** Nur die Ereignisse der Geschichte (ein Moospuschel am Regal nahe dem Moos darf dabei antworten) */
const story = (events: GameEvent[]) => whos(events).filter((w) => w in GESCHICHTE_TOENE);
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const STILL: RideAt = { ...AT, reduced: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const noGold = (parts: readonly (readonly unknown[])[]) =>
  parts.every((p) => !GOLDS.includes(p[6] as string) && !GOLDS.includes(p[7] as string));

/** Vor dem Loch `id`, den Blick hinein, mit `thing` in der Hand und einem Stand der Geschichte */
function amLoch(w: World, id: string, thing?: string, geschichte?: unknown): State {
  const l = biberbauStory(w).loecher.find((x) => x.id === id)!;
  const s = at(w, l.front, l.to, geschichte ? { biberbau: { geschichte } } : {});
  return { ...s, ...(thing && { thing }) };
}
const into = (w: World, id: string): Cmd => ({
  type: 'move',
  dir: biberbauStory(w).loecher.find((x) => x.id === id)!.to,
});

describe('Bau: der Wohnkessel (#255 X6d)', () => {
  it('das Nest fest auf der Höhe des Kessels, Löcher und Hintertür in der Wand, die Spielecke begehbar', () => {
    const w = world();
    const floor = w.cell(...on(w, 'wohnkessel', 19, 13)).h; // die 9 vor dem Nest
    const nest = biberbauCells(w, NEST);
    expect(nest).toHaveLength(16);
    for (const p of nest) expect(w.cell(...p), key(p)).toMatchObject({ solid: true, h: floor, region: 'biberbau' });
    for (const ch of [LOCH, HINTER.wall])
      for (const p of biberbauCells(w, ch, 'wohnkessel'))
        expect(w.cell(...p), `${ch} ${key(p)}`).toMatchObject({ solid: true, region: 'border' });
    for (const p of biberbauCells(w, 'E')) expect(w.cell(...p).solid).toBe(false);
  });

  it('Räume: der Gang (8) im Block, der Kessel, die Spielecke; jeder mit eigenem Ton, warm wie ein Zuhause', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    expect(biberbauOrtAt(w, grid, on(w, 'wohnkessel', 19, 24))).toBe('gang');
    expect(biberbauOrtAt(w, grid, on(w, 'wohnkessel', 19, 13))).toBe('kessel');
    expect(biberbauOrtAt(w, grid, on(w, 'wohnkessel', 40, 19))).toBe('spielecke');
    expect(ortOf(6, 30, 'wohnkessel')).toBe('kessel');
  });

  it('Dinge: das Blätternest, Tannenzapfen in der Spielecke, die Lichterkette dunkel an der Außenwand; kein Gold', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('biberbau')!);
    const parts = biberbauThings(w, grid);
    expect(noGold(parts)).toBe(true);
    const nest = biberbauCells(w, NEST);
    const [nx, ny] = [Math.min(...nest.map((p) => p[0])), Math.min(...nest.map((p) => p[1]))];
    const inNest = parts.filter(([x, y]) => x >= nx && x <= nx + 4 && y >= ny && y <= ny + 4);
    expect(inNest.some((p) => p[6] === BIBERBAU_COLORS.leaf2)).toBe(true);
    const h = w.cell(...nest[0]!).h;
    expect(Math.max(...inNest.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(h + NEST_FORM.rim + 0.1); // flach
    const [ex, ey] = biberbauCells(w, 'E')[0]!;
    expect(parts.some(([x, y]) => x >= ex && x < ex + 1 && y >= ey && y < ey + 1 && true)).toBe(true);
    const { cord, lights } = kettenPlaetze(w);
    expect(lights.length).toBeGreaterThanOrEqual(30); // jede zweite Stelle, dicht genug, dass man die Kette als Kette liest
    expect(lights.length).toBeLessThanOrEqual(50);
    for (const s of cord) {
      expect(zone(w, [s.x, s.y])).toBe('wohnkessel');
      expect(biberbauOrtAt(w, grid, [s.x, s.y])).toBe('kessel');
    }
    // nicht vor einem Loch oder der Hintertür
    const free = [...biberbauCells(w, LOCH), ...biberbauCells(w, HINTER.wall)];
    for (const s of cord)
      for (const [fx, fy] of free) expect(Math.abs(fx - s.x) + Math.abs(fy - s.y), key([s.x, s.y])).toBeGreaterThan(1);
  });
});

describe('Holen und tragen (#255 X6d)', () => {
  const holen = (w: World, was: 'moos' | 'stoeckchen') =>
    [...biberbauStory(w).holen]
      .find(([, v]) => v === was)![0]
      .split(',')
      .map(Number) as unknown as Point;

  it('auf das Moos treten: Moos in der Hand (einmal); dann auf die Stöckchen: beides', () => {
    const w = world();
    let r = go(w, at(w, holen(w, 'moos')), { type: 'tick' });
    expect(r.s.thing).toBe(thingOf('moos'));
    expect(story(r.events)).toEqual(['nehmen']);
    expect(story(go(w, r.s, ...ticks(5)).events)).toEqual([]);
    const [sx, sy] = holen(w, 'stoeckchen');
    r = go(w, { ...r.s, player: { ...r.s.player, x: sx, y: sy } }, { type: 'tick' });
    expect(heldFund(r.s)).toBe('beides');
    expect(story(r.events)).toEqual(['nehmen']);
    // mit beidem in der Hand auf dem Moos: bleibt beides, still
    const [mx, my] = holen(w, 'moos');
    const again = go(w, { ...r.s, player: { ...r.s.player, x: mx, y: my } }, { type: 'tick' });
    expect(heldFund(again.s)).toBe('beides');
    expect(story(again.events)).toEqual([]);
  });

  it('erst Stöckchen, dann Moos: auch beides; was es zusammen ist, sagt `fundOf`', () => {
    const w = world();
    let r = go(w, at(w, holen(w, 'stoeckchen')), { type: 'tick' });
    expect(heldFund(r.s)).toBe('stoeckchen');
    const [mx, my] = holen(w, 'moos');
    r = go(w, { ...r.s, player: { ...r.s.player, x: mx, y: my } }, { type: 'tick' });
    expect(heldFund(r.s)).toBe('beides');
    expect(fundOf(['moos'])).toBe('moos');
    expect(fundOf(['stock'])).toBe('stoeckchen');
    expect(fundOf(['moos', 'stock'])).toBe('beides');
    expect(fundOf([])).toBeUndefined();
  });

  it('es bleibt drinnen: raus, dann ist es weg; über Nacht auch', () => {
    const w = world();
    const s = { ...at(w, holen(w, 'moos')), thing: thingOf('beides') };
    const r = go(w, s, { type: 'raus' });
    expect(w.realm(r.s.player.x, r.s.player.y)).toBe('wald');
    expect(r.s.thing).toBeUndefined();
    const night = go(w, { ...s, late: true }, { type: 'mond' });
    expect(night.s.sleeping).toBe(true);
    expect(night.s.thing).toBeUndefined();
  });

  it('in der linken Hand neben der Figur (2D und 3D dieselben Teile); die Hände sind nicht frei; kein Gold', () => {
    expect(BIBERBAU_PACK.things).toBe(BIBERBAU_THINGS);
    const figure = figureParts(LOOK);
    const left = Math.min(...figure.map((p) => p[1]));
    expect(Object.keys(BIBERBAU_THINGS).sort()).toEqual(['beides', 'moos', 'stoeckchen'].map((f) => `biberbau:${f}`));
    for (const [id, t] of Object.entries(BIBERBAU_THINGS)) {
      expect(registered(id)).toBe(t);
      expect(t.realm).toBe('biberbau');
      expect(carried({ basket: false, shrooms: false, bucket: false, fish: false, thing: id }, 'biberbau')).toEqual(
        t.parts,
      );
      expect(handsFree({ thing: id })).toBe(false);
      expect(noGold(t.parts)).toBe(true);
      expect(Math.min(...t.parts.map((p) => p[1])), id).toBeLessThan(left - 0.2);
    }
  });
});

describe('Die Löcher stopfen (#255 X6d)', () => {
  it('drei Löcher: eins im Fenstergang, zwei im Wohnkessel; vor jedem ein Feld Boden', () => {
    const w = world();
    const story = biberbauStory(w);
    expect(story.loecher.map((l) => l.id)).toEqual([...LOCH_IDS]);
    expect(story.loecher.map((l) => zone(w, l.front))).toEqual(['teichgang', 'wohnkessel', 'wohnkessel']);
    for (const l of story.loecher) {
      expect(w.cell(...l.front).solid).toBe(false);
      expect(Math.abs(l.front[0] - l.wall[0]) + Math.abs(l.front[1] - l.wall[1])).toBe(1);
    }
  });

  it('mit beidem in ein Loch: „zu“, die Hand ist leer, Jonas bleibt davor stehen', () => {
    const w = world();
    const s = amLoch(w, 'loch-1', thingOf('beides'));
    const r = go(w, s, into(w, 'loch-1'));
    expect(whos(r.events)).toEqual(['zu']);
    expect(r.s.thing).toBeUndefined();
    expect([r.s.player.x, r.s.player.y]).toEqual([s.player.x, s.player.y]);
    expect(lochZu(geschichteOf(r.s.packs), 'loch-1')).toBe(true);
    expect(waerme(geschichteOf(r.s.packs))).toBe(1);
  });

  it('mit Moos allein: halb („stopfen“); später Stöckchen dazu: zu; in welcher Reihenfolge, ist gleich', () => {
    const w = world();
    let r = go(w, amLoch(w, 'loch-2', thingOf('moos')), into(w, 'loch-2'));
    expect(whos(r.events)).toEqual(['stopfen']);
    expect(geschichteOf(r.s.packs).loecher['loch-2']).toEqual(['moos']);
    expect(lochZu(geschichteOf(r.s.packs), 'loch-2')).toBe(false);
    r = go(w, { ...r.s, thing: thingOf('stoeckchen') }, into(w, 'loch-2'));
    expect(whos(r.events)).toEqual(['zu']);
    expect(geschichteOf(r.s.packs).loecher['loch-2']).toEqual(['stock', 'moos']);
  });

  it('was das Loch schon hat, bleibt in der Hand: aus beidem bleibt das andere übrig; nichts geht verloren', () => {
    const w = world();
    const r = go(w, amLoch(w, 'loch-3', thingOf('beides'), { loecher: { 'loch-3': ['moos'] } }), into(w, 'loch-3'));
    expect(whos(r.events)).toEqual(['zu']);
    expect(heldFund(r.s)).toBe('moos');
  });

  it('mit leeren Händen, mit dem Falschen oder an einem Loch, das zu ist: sanft anstoßen wie an jede Wand', () => {
    const w = world();
    const cases: [string | undefined, unknown][] = [
      [undefined, undefined],
      [thingOf('moos'), { loecher: { 'loch-1': ['moos'] } }],
      [thingOf('beides'), { loecher: { 'loch-1': ['stock', 'moos'] } }],
    ];
    for (const [thing, g] of cases) {
      const r = go(w, amLoch(w, 'loch-1', thing, g), into(w, 'loch-1'));
      expect(whos(r.events), String(thing)).toEqual([]);
      expect(r.events.some((e) => e.type === 'bump')).toBe(true);
      expect(r.s.thing).toBe(thing);
    }
  });

  it('das dritte Loch zu: die Lichterkette geht an, die Biberkinder kuscheln sich ein, draußen das Andenken', () => {
    const w = world();
    const g = { loecher: { 'loch-1': ['stock', 'moos'], 'loch-2': ['stock', 'moos'] } };
    const s = amLoch(w, 'loch-3', thingOf('beides'), g);
    expect(keepsakes(s.packs)).toEqual([]);
    const r = go(w, s, into(w, 'loch-3'));
    expect(whos(r.events)).toEqual(['zu', 'lichter', 'biberkind', 'biberkind']);
    const st = geschichteOf(r.s.packs);
    expect(alleZu(st)).toBe(true);
    expect(st.fertig).toBe(s.tick);
    expect(keepsakes(r.s.packs)).toEqual(['biberbau']);
    // danach: Stopfen geht nicht mehr (alles zu), die Lichter bleiben an
    const later = go(w, { ...r.s, thing: thingOf('beides') }, into(w, 'loch-1'), ...ticks(LICHTER + 5));
    expect(whos(later.events).filter((x) => x === 'lichter')).toEqual([]);
    expect(geschichteOf(later.s.packs).fertig).toBeDefined();
  });

  it('nach dem Laden (Takt wieder 0): nichts läuft noch einmal ab, alles bleibt fertig', () => {
    const w = world();
    const g = {
      loecher: { 'loch-1': ['stock', 'moos'], 'loch-2': ['stock', 'moos'], 'loch-3': ['stock', 'moos'] },
      zuletzt: 500,
      in: 'loch-3',
      fertig: 500,
    };
    const s = { ...amLoch(w, 'loch-3', undefined, g), tick: 0 };
    biberbauSettle(s);
    expect(geschichteOf(s.packs)).toMatchObject({ zuletzt: DONE, fertig: DONE });
    expect(whos(go(w, s, ...ticks(LICHTER + 5)).events)).toEqual([]);
  });

  it('kaputter Spielstand: nichts geschafft, Unbekanntes fällt weg, jede Lage einmal', () => {
    expect(geschichteOf({})).toEqual({ loecher: {} });
    expect(
      geschichteOf({
        biberbau: {
          geschichte: { loecher: { 'loch-1': ['moos', 'moos', 'stein'], 'loch-9': ['moos'], 'loch-2': 3 }, in: 'x' },
        },
      }),
    ).toEqual({ loecher: { 'loch-1': ['moos'] } });
  });
});

describe('Die Biberkinder (#255 X6d)', () => {
  it('zwei im Nest, je auf einer Hälfte (die Felder des Nests), Blick nach Süden zur 9; ohne Bahn', () => {
    const w = world();
    const kids = biberbauWesenOf(w).filter((b) => b.kind === 'biberkind');
    expect(kids.map((b) => b.id)).toEqual(['biberkind-1', 'biberkind-2']);
    const nest = new Set(biberbauCells(w, NEST).map(key));
    const all = kids.flatMap((b) => b.cells.map(key));
    expect(new Set(all)).toEqual(nest);
    for (const b of kids) {
      expect(b.cells).toHaveLength(8);
      expect(b.lane).toBeUndefined();
      expect(b.dir).toBe('s');
    }
  });

  it('läuft Jonas ins Nest, kichert das Kind dieser Hälfte, einmal je Annäherung', () => {
    const w = world();
    const s = at(w, on(w, 'wohnkessel', 18, 13), 'n');
    const r = go(w, s, { type: 'move', dir: 'n' }, { type: 'move', dir: 'n' });
    expect(whos(r.events)).toEqual(['biberkind']);
    expect([r.s.player.x, r.s.player.y]).toEqual([s.player.x, s.player.y]);
    const own = r.s.packs.biberbau as { wesen: { said: Record<string, number> } };
    expect(Object.keys(own.wesen.said)).toEqual(['biberkind-1']);
  });

  it('wach, solange es zieht; mit jedem Loch die Decke höher; am Ende Augen zu, tiefer im Nest', () => {
    const awake = kindPose(0, false, undefined, true, 0, 0.3);
    expect(awake).toMatchObject({ augen: 'auf', decke: DECKE_HOCH[0], sink: 0 });
    expect(kindPose(1, false, undefined, true, 0, 0.3)).toMatchObject({ augen: 'auf', decke: DECKE_HOCH[1] });
    expect(kindPose(2, false, undefined, true, 0, 0.3)).toMatchObject({ augen: 'schwer', decke: DECKE_HOCH[2] });
    const asleep = kindPose(3, true, undefined, true, 0, 0.3);
    expect(asleep.augen).toBe('zu');
    expect(asleep.decke).toBe(DECKE_HOCH[3]);
    expect(asleep.sink).toBeGreaterThan(0);
    expect([...DECKE_HOCH]).toEqual([...DECKE_HOCH].sort((a, b) => a - b));
    // kichern: Schultern hüpfen, es lächelt; still ein festes Bild
    expect(kindPose(0, false, 0.1, false, 0, 0.3).smile).toBe(true);
    expect(kindPose(3, true, 0.5, true, 0, 0.3)).toMatchObject({ smile: true, augen: 'zu' });
    // die Decke im Bild: so hoch wie gesagt, kein Gold
    const hi = (decke: number) =>
      Math.max(
        ...kindParts(0, false, 'auf', decke)
          .filter((p) => p[6] === DECKE_COLORS.leaf)
          .map((p) => p[5]),
      );
    expect(hi(DECKE_HOCH[3])).toBeGreaterThan(hi(DECKE_HOCH[0]));
    expect(noGold(kindParts(0, true, 'zu', 0.5))).toBe(true);
  });

  it('im Bild: wach nach vorn, am Ende einander zugewandt; nur im Biberbau', () => {
    const w = world();
    const s = at(w, on(w, 'wohnkessel', 19, 15));
    const kids = (st: State) => biberbauWesenBodies(st, w, STILL).filter((b) => b.id.startsWith('innen:biberkind'));
    expect(kids(s).map((b) => b.dir)).toEqual(['s', 's']);
    const done = at(w, on(w, 'wohnkessel', 19, 15), 'n', {
      biberbau: { geschichte: { loecher: {}, fertig: DONE } },
    });
    const [a, b] = kids(done);
    expect(a!.dir).not.toBe(b!.dir);
    expect(a!.key).toContain('zu');
    // einander zugewandt, nicht voneinander weg (jedes schaut zum anderen)
    const faces = (p: typeof a, q: typeof a) => DIRS[p!.dir][0] * (q!.x - p!.x) + DIRS[p!.dir][1] * (q!.y - p!.y) > 0;
    expect(faces(a, b)).toBe(true);
    expect(faces(b, a)).toBe(true);
    // von oben in 2D schlafend nach vorn, damit man die Augen zu sieht; von der Seite (3D) je ein Strich am Kopf
    const plan = biberbauWesenBodies(done, w, { ...STILL, plan: true }).filter((x) =>
      x.id.startsWith('innen:biberkind'),
    );
    expect(plan.map((x) => x.dir)).toEqual(['s', 's']);
    const sides = (augen: 'zu' | 'auf') => kindParts(0, false, augen, 0.5).filter((x) => x[8] === 'r' || x[8] === 'l');
    expect(sides('zu')).toHaveLength(2);
    expect(sides('auf')).toEqual([]);
  });
});

describe('Geheimweg: die Hintertür (#255 X6d)', () => {
  it('genau einer; hineinlaufen: die Tür schwingt auf; danach hindurch in den Raum am Eingang, nah an Eingang und Bett', () => {
    const w = world();
    expect(hinterOf(w)).toHaveLength(1);
    const g = hinterOf(w)[0]!;
    const s = at(w, g.from[0]!, g.into);
    const first = go(w, s, { type: 'move', dir: g.into });
    expect(whos(first.events)).toEqual(['hintertuer']);
    const early = go(w, first.s, { type: 'move', dir: g.into });
    expect(zone(w, [early.s.player.x, early.s.player.y])).toBe('wohnkessel');
    const open = go(w, first.s, ...ticks(SLIDE + 1)).s;
    const through = go(w, open, { type: 'move', dir: g.into });
    expect(through.events.find((e) => e.type === 'inside')).toBeDefined();
    expect([through.s.player.x, through.s.player.y]).toEqual(on(w, 'dammtunnel', ...HINTERTUER.to[0]!));
    expect(zone(w, [through.s.player.x, through.s.player.y])).toBe('dammtunnel');
    const bed = w.homes.biberbau.bed;
    expect(Math.abs(through.s.player.x - bed[0]) + Math.abs(through.s.player.y - bed[1])).toBeLessThanOrEqual(15);
  });

  it('Bild: die runde Tür aus Rinde schwingt auf, offen die Röhre mit Tageslicht; daneben der Wegweiser', () => {
    const wide = (p: number) =>
      Math.max(
        ...hintertuerParts(p)
          .filter((x) => x[9]?.skin === 'rinde')
          .map((x) => x[4]),
      );
    expect(wide(1)).toBeLessThan(wide(0));
    expect(hintertuerParts(0).some((x) => x[9]?.halo)).toBe(false);
    expect(hintertuerParts(1).some((x) => x[9]?.halo)).toBe(true);
    expect(noGold(hintertuerParts(0.5))).toBe(true);
    // offen: die Röhre warm und hell zum Ende hin (kein schwarzes Loch), das Tageslicht groß
    const light = hintertuerParts(1).filter((x) => x[9]?.halo);
    expect(Math.max(...light.map((x) => x[4]))).toBeGreaterThanOrEqual(0.6);
    const tube = hintertuerParts(1).filter((x) => Object.values(GESCHICHTE_COLORS).includes(x[6] as never));
    const dark = (c: string) => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16);
    for (const x of tube.filter((t) => t[9]?.skin !== 'rinde')) expect(dark(x[6]), x[6]).toBeGreaterThan(150);
    const w = world();
    const g = hinterOf(w)[0]!;
    const s = at(w, g.from[0]!, g.into);
    const sign = () => geschichteBodies(s, w, AT).filter((b) => b.id === 'innen:wegweiser:hintertuer');
    expect(sign()).toEqual([]);
    tryWegweiser();
    const [b] = sign();
    expect(b).toBeDefined();
    const cell: Point = [Math.floor(b!.x + 0.5), Math.floor(b!.y + 0.5)];
    expect(w.cell(...cell).solid).toBe(false);
    expect(zone(w, cell)).toBe('wohnkessel');
  });
});

describe('Bild der Geschichte (#255 X6d)', () => {
  it('ein offenes Loch: Blätter wehen heraus (fünf, halb gestopft zwei), bis gut zwei Felder weit; zu: keine', () => {
    const w = world();
    const zug = (g: unknown) =>
      geschichteBodies(amLoch(w, 'loch-1', undefined, g), w, AT).filter((b) => b.id === 'innen:loch-1:zug');
    expect(zug(undefined)[0]!.parts).toHaveLength(ZUG_BLAETTER.offen);
    expect(zug({ loecher: { 'loch-1': ['moos'] } })[0]!.parts).toHaveLength(ZUG_BLAETTER.halb);
    expect(zug({ loecher: { 'loch-1': ['stock', 'moos'] } })).toEqual([]);
    const far = Math.min(...[0, 900, 1700, 2600].flatMap((t) => zugParts(3, t, false).map((p) => p[0])));
    expect(far).toBeLessThan(-1.8); // weiter als die zwei Reihen, die eine Südwand in 2D zudeckt
    expect(zugParts(3, 0, true)).toEqual(zugParts(3, 5000, true)); // still: ein festes Bild
  });

  it('gestopft: Moos als Pfropfen, Stöckchen davor; was gerade hineinkam, schiebt sich hinein; kein Gold', () => {
    expect(stopfParts(['moos']).every((p) => p[9]?.skin === 'fell')).toBe(true);
    expect(stopfParts(['stock']).every((p) => p[9]?.skin === 'holz')).toBe(true);
    const front = (push: number) => Math.min(...stopfParts(['stock', 'moos'], push).map((p) => p[0]));
    expect(front(0)).toBeLessThan(front(1));
    expect(noGold(stopfParts(['stock', 'moos']))).toBe(true);
    const w = world();
    const b = geschichteBodies(
      amLoch(w, 'loch-2', undefined, { loecher: { 'loch-2': ['stock', 'moos'] } }),
      w,
      AT,
    ).find((x) => x.id === 'innen:loch-2');
    expect(b?.key).toContain('stock+moos');
  });

  it('die Lichterkette leuchtet erst am Ende, Licht für Licht, dann alle; in den Farben des Andenkens', () => {
    const w = world();
    const p = on(w, 'wohnkessel', 19, 15);
    const lit = (st: State, a: RideAt = AT) => geschichteBodies(st, w, a).filter((b) => b.id.startsWith('innen:licht'));
    /** Die leuchtenden Lämpchen (je eins ein Teil mit Schein in einer Farbe der Kette) */
    const bulbs = (bs: readonly { parts: readonly (readonly unknown[])[] }[]) =>
      bs.flatMap((b) =>
        b.parts.filter((x) => (x[9] as { halo?: boolean })?.halo && BIBERBAU_LICHTER.includes(x[6] as never)),
      );
    expect(lit(at(w, p))).toEqual([]);
    const start = at(w, p, 'n', { biberbau: { geschichte: { loecher: {}, fertig: 0 } } });
    const n = kettenPlaetze(w).lights.length;
    const half = bulbs(lit({ ...start, tick: LICHTER / 2 })).length;
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(n);
    // über der Schulter (3D) seit #255 X6e alle Lämpchen ein Körper (ein Zeichenaufruf, `joinBodies`)
    const all = lit({ ...start, tick: LICHTER + 1 });
    expect(all.map((b) => b.id)).toEqual(['innen:lichter']);
    expect(bulbs(all)).toHaveLength(n);
    expect(bulbs(lit(start, STILL))).toHaveLength(n);
    expect(all[0]!.shine).toBe(true);
    expect(noGold(all[0]!.parts)).toBe(true);
    for (const bulb of bulbs(all)) {
      expect(bulb[2]).toBeGreaterThan(1);
      expect(bulb[2]).toBeLessThan(KETTE.z + 0.1);
    }
    expect(BIBERBAU_LICHTER.some((c) => GOLDS.includes(c))).toBe(false);
    // von oben in 2D sitzt jedes Licht oben auf der Kante der Wand (sonst deckte die Wand es zu)
    const top = lit(start, { ...STILL, plan: true });
    expect(top).toHaveLength(n);
    for (const b of top) {
      const [dx, dy] = DIRS[b.dir];
      expect(b.z + b.parts[0]![2]).toBeCloseTo(w.cell(b.x + dx, b.y + dy).h);
      expect(b.parts[0]![0]).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('von oben in 2D: über einem offenen Loch ein dunkler Fleck mit Blatt auf der Wand; zu oder in 3D keiner', () => {
    const w = world();
    const oben = (g: unknown, a: RideAt) =>
      geschichteBodies(amLoch(w, 'loch-1', undefined, g), w, a).filter((b) => b.id === 'innen:loch-1:oben');
    const [b] = oben(undefined, { ...AT, plan: true });
    expect(b).toBeDefined();
    const l = biberbauStory(w).loecher.find((x) => x.id === 'loch-1')!;
    expect(b!.z + b!.parts[0]![2]).toBeCloseTo(w.cell(...l.wall).h);
    expect(oben(undefined, AT)).toEqual([]);
    expect(oben({ loecher: { 'loch-1': ['stock', 'moos'] } }, { ...AT, plan: true })).toEqual([]);
    expect(noGold(lochOben(1))).toBe(true);
  });

  it('nur in der Zone der Figur: die Löcher des Fenstergangs nicht im Kessel, draußen nichts', () => {
    const w = world();
    const kessel = geschichteBodies(at(w, on(w, 'wohnkessel', 19, 15)), w, AT).map((b) => b.id);
    expect(kessel.some((id) => id.startsWith('innen:loch-1'))).toBe(false);
    expect(kessel.some((id) => id.startsWith('innen:loch-2'))).toBe(true);
    const outside = { ...at(w, on(w, 'wohnkessel', 19, 15)), player: { x: 0, y: 0, dir: 'n' as const } };
    expect(geschichteBodies(outside, w, AT)).toEqual([]);
  });
});

describe('Töne der Geschichte (#255 X6d)', () => {
  const PENTA = [0, 2, 4, 7, 9];
  const inPenta = (hz: number) => {
    const semi = Math.round(12 * Math.log2(hz / 261.63));
    return Math.abs(261.63 * 2 ** (semi / 12) - hz) < 1 && PENTA.includes(((semi % 12) + 12) % 12);
  };

  it('nur als Antwort, leise, kurz, C-Pentatonik oder weiches Rauschen; kein „Pling“ über C6', () => {
    const all = { ...GESCHICHTE_TOENE, biberkind: BIBERBAU_WESEN_TOENE.biberkind };
    for (const [who, tones] of Object.entries(all)) {
      for (const [hz, len, wave, gain, , delay] of tones) {
        expect(gain, who).toBeLessThanOrEqual(0.02);
        expect(len + delay, who).toBeLessThanOrEqual(1.6);
        expect(hz, who).toBeLessThanOrEqual(1046.5);
        if (wave === 'sine' || wave === 'triangle') expect(inPenta(hz), `${who} ${hz}`).toBe(true);
      }
      if (who in GESCHICHTE_TOENE)
        expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who, act: 'antwort' })).toEqual(tones);
    }
    expect(geschichteScore({ type: 'innenwesen', x: 0, y: 0, who: 'biber', act: 'antwort' })).toBeUndefined();
  });

  it('zehn Minuten im Kessel ohne zu tun: still', () => {
    const w = world();
    const s = at(w, on(w, 'wohnkessel', 10, 25));
    expect(whos(go(w, s, ...ticks(6000)).events)).toEqual([]);
  });
});
