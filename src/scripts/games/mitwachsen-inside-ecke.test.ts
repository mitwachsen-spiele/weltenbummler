// „Ecke mitnehmen“ drinnen (#336 R1, Rückmeldung vom 28.12.2026, entschieden am 29.12.2026): Wer über der Schulter ein
// Feld zu früh dreht, geht erst den Schritt und dreht dann. Hier die Lage der Felder (`cornerAhead`) an einem Plan aus
// Text, die Regel an jeder Abzweigung aller drei Etagen der Pyramide und der gebauten Geheimorte (aus beiden Spuren und
// beiden Richtungen, gegen ein Orakel aus den Feldern mit fest gezählten Öffnungen je Etage), nie an Treppe, Tür, Bett,
// Geheimwand (mit den echten Wänden jedes Orts) oder Wesen, „vor“ und von oben wie bisher, das Bild Bild für
// Bild (erst gleiten, dann drehen, nie schneller als 200° je Sekunde), das Licht neben der Figur und ein Bildtest: wo die
// eigene Reihe und die Öffnung im Bild liegen, vorher und nachher.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../data/games/mitwachsen';
import { tryInside, tryLive } from '../../data/games/mitwachsen-live';
import type { Dir } from '../../lib/games/front';
import { SHOULDER, forward, liftedView, shoulderOf, CAM_REST, type InsidePose } from './mitwachsen-inside-camera';
import { COMPANION, FOOT_POOL, NEAR_LIGHT, companionSpot, nearLightAt } from './mitwachsen-inside-begleiter';
import { insideGrid, type LookGrid } from './mitwachsen-inside-look';
import { INSIDE_RULES, LANES, cornerAhead, freeRun, insideCorner, type CornerGrid } from './mitwachsen-inside-rules';
import { CornerHold } from './mitwachsen-inside-eye';
import { ShownTurn, steerInside } from './mitwachsen-inside-steer';
import { BACK, CLOCK, MAX_TURN_DEG, QUARTER_MS, STEP, turned } from './mitwachsen-inside-turn';
import { withBeings, type Beings } from './mitwachsen-inside-wesen';
import { zoneOf } from './mitwachsen-inside-zonen';
import type { InsideWay } from './mitwachsen-pack-types';
import type { MoveCmd } from './mitwachsen-rider';
import { initialState, step, type GameEvent, type InsideRules, type State } from './mitwachsen-state';
import { canStep, createWorld, type World } from './mitwachsen-world';
import {
  BIBERBAU_PACK,
  EISGROTTE_PACK,
  EIS_PACK,
  GARTEN_PACK,
  GLUTKUECHE_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKENSCHLOSS_PACK,
  WOLKEN_PACK,
} from './test-worlds';
import { PYRAMIDE_PLACE } from './worlds/pyramide/mitwachsen-pyramide';
import { geheimOf } from './worlds/pyramide/mitwachsen-pyramide-geheim';
import { schmelzOf } from './worlds/eisgrotte/mitwachsen-eisgrotte-geschichte';
import { durchOf } from './worlds/glutkueche/mitwachsen-glutkueche-geschichte';
import { kuschelOf } from './worlds/wolkenschloss/mitwachsen-wolkenschloss-geschichte';
import { hinterOf } from './worlds/biberbau/mitwachsen-biberbau-geschichte';
import { OPENED, type Geheim } from './mitwachsen-inside-geheim';
import { BIBERBAU_PLACE } from './worlds/biberbau/mitwachsen-biberbau';
import { WOLKENSCHLOSS_PLACE } from './worlds/wolkenschloss/mitwachsen-wolkenschloss';
import { GARTEN_PLACE } from './worlds/garten/mitwachsen-garten';
import { GLUTKUECHE_PLACE } from './worlds/glutkueche/mitwachsen-glutkueche';
import { EISGROTTE_PLACE } from './worlds/eisgrotte/mitwachsen-eisgrotte';
import type { InsidePlace } from './mitwachsen-inside-zonen';

const DIRS4: readonly Dir[] = CLOCK;
const turn = (dir: Dir): MoveCmd => ({ type: 'move', dir, turn: true, fresh: true });
const at = (s: State): Point => [s.player.x, s.player.y];

/** Plan aus Text: `#` Wand, sonst Boden; Zeile nach unten heißt nach Süden */
const textGrid = (rows: readonly string[]): CornerGrid => {
  const free = (x: number, y: number) => (rows[y]?.[x] ?? '#') !== '#';
  return { walks: (x, y, u, v) => free(x, y) && free(u, v) };
};

// Ein Gang 2 breit von Süden nach Norden (Spalten 1 und 2), in den Reihen 3 und 4 geht nach Osten ein Gang ab
const GANG = [
  '##########',
  '#..#######',
  '#..#######',
  '#.........',
  '#.........',
  '#..#######',
  '#..#######',
  '#..#######',
  '##########',
];

describe('Ecke mitnehmen: die Lage der Felder (`cornerAhead`)', () => {
  const g = textGrid(GANG);
  it('ein Feld zu früh gedreht, aus beiden Spuren: das Feld voraus, dort geht es nach Osten mindestens zwei Felder weit', () => {
    for (const x of [1, 2]) {
      expect(cornerAhead(g, x, 5, 'n', 'e')).toEqual([x, 4]);
      expect(freeRun(g, x, 4, 'e', 5)).toBeGreaterThanOrEqual(2);
    }
  });
  it('aus der anderen Richtung (von Norden): genauso, ein Feld zu früh vor der Öffnung', () => {
    for (const x of [1, 2]) expect(cornerAhead(g, x, 2, 's', turned('s', -1))).toEqual([x, 3]);
  });
  it('richtig gedreht (die Seite ist frei), zwei Felder zu früh, zu spät, zur Wand-Seite: nur drehen wie heute', () => {
    for (const x of [1, 2]) {
      expect(cornerAhead(g, x, 4, 'n', 'e')).toBeNull(); // richtig: die Seite ist frei
      expect(cornerAhead(g, x, 3, 'n', 'e')).toBeNull(); // in der zweiten Reihe der Öffnung: auch frei
      expect(cornerAhead(g, x, 6, 'n', 'e')).toBeNull(); // zwei zu früh: voraus geht nichts ab
      expect(cornerAhead(g, x, 2, 'n', 'e')).toBeNull(); // zu spät: schon vorbei, kein Schritt zurück
      expect(cornerAhead(g, x, 5, 'n', 'w')).toBeNull(); // zur anderen Seite: dort geht nichts ab
    }
  });
  it('„vor“ und umdrehen nie; eine Sackgasse (voraus Wand) nie', () => {
    expect(cornerAhead(g, 1, 5, 'n', 'n')).toBeNull();
    expect(cornerAhead(g, 1, 5, 'n', 's')).toBeNull();
    const sack = textGrid(['#####', '#..##', '#..##', '#####']);
    expect(cornerAhead(sack, 1, 1, 'n', 'e')).toBeNull();
  });
  it('in einem Raum (quer mehr als zwei Felder frei): wie heute, auch an seiner Wand', () => {
    const raum = textGrid(['##########', '#....#####', '#.........', '#.........', '#....#####', '##########']);
    expect(cornerAhead(raum, 4, 4, 'n', 'e')).toBeNull();
    expect(LANES).toBe(2);
  });
});

/** Ein gebauter Innenraum mit seinen Paketen und den Schaltern dafür */
type Place = {
  id: string;
  packs: readonly (typeof PYRAMIDE_PACK)[];
  live?: 'sand';
};
const PLACES: readonly Place[] = [
  { id: 'pyramide', packs: [SAND_PACK, PYRAMIDE_PACK], live: 'sand' },
  { id: 'garten', packs: [HOEHLE_PACK, GARTEN_PACK] },
  { id: 'eisgrotte', packs: [EIS_PACK, EISGROTTE_PACK] },
  { id: 'glutkueche', packs: [LAVA_PACK, GLUTKUECHE_PACK] },
  { id: 'wolkenschloss', packs: [WOLKEN_PACK, WOLKENSCHLOSS_PACK] },
  { id: 'biberbau', packs: [WALD_PACK, BIBERBAU_PACK] },
] as never;

const BASE = new WeakMap<World, State>();
/** Wach auf `p` mit Blick `dir` (der Anfangszustand je Welt einmal gerechnet, Tiere je Aufruf frisch) */
function standing(w: World, p: Point, dir: Dir): State {
  let s = BASE.get(w);
  if (!s) BASE.set(w, (s = initialState(w, { openGates: [], packs: {} }, 1, 4)));
  return {
    ...s,
    animals: s.animals.map((a) => ({ ...a })),
    sleeping: false,
    wokeAt: -100,
    player: { x: p[0], y: p[1], dir },
  };
}

/** Eine Stelle, an der die Regel greift: Feld, Blick, Drehung und das Feld voraus */
type Case = { from: Point; facing: Dir; to: Dir; ahead: Point };

const CASES = new WeakMap<World, { cells: Point[]; cases: Case[] }>();
/** Alle Stellen eines gebauten Innenraums (jedes Feld jeder Etage, jeder Blick, beide Vierteldrehungen; je Welt einmal) */
function casesOf(w: World, region: string, way: InsideWay): { cells: Point[]; cases: Case[] } {
  const known = CASES.get(w);
  if (known) return known;
  const seen = new Set<string>();
  const stack: Point[] = [...way.inner, ...[...way.stairs.values()].map((v) => v.to)];
  const cells: Point[] = [];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    if (seen.has(`${x},${y}`)) continue;
    seen.add(`${x},${y}`);
    cells.push([x, y]);
    for (const d of DIRS4) {
      const [u, v] = [x + STEP[d][0], y + STEP[d][1]];
      if (w.realm(u, v) === region && canStep(w, [], x, y, u, v)) stack.push([u, v]);
    }
  }
  const cases: Case[] = [];
  for (const p of cells)
    for (const facing of DIRS4)
      for (const to of [turned(facing, -1), turned(facing, 1)]) {
        const ahead = insideCorner(standing(w, p, facing), w, turn(to));
        if (ahead) cases.push({ from: p, facing, to, ahead });
      }
  CASES.set(w, { cells, cases });
  return { cells, cases };
}

const walksIn = (w: World, region: string) => ({
  walks: (x: number, y: number, u: number, v: number) => w.realm(u, v) === region && canStep(w, [], x, y, u, v),
});

const add = (p: Point, d: Dir, n = 1): Point => [p[0] + STEP[d][0] * n, p[1] + STEP[d][1] * n];
const key = (c: Pick<Case, 'from' | 'facing' | 'to'>) => `${c.from.join()}|${c.facing}|${c.to}`;

/**
 * Orakel ohne `cornerAhead` (Review R1): jede Öffnung eines Gangs zur Seite, nur aus den Feldern gelesen. Ein Gang ist
 * quer höchstens zwei Spuren breit (die Spur an der Seite `to` hat dort eine Wand); eine Öffnung ist die erste Reihe, in
 * der diese Wand fehlt und hinter ihr mindestens zwei Felder Gang liegen (keine Nische von einem Feld). Je Öffnung und
 * Richtung, aus der man kommt, die Stellen ein Feld davor: aus jeder Spur eine. Die Mündung (`mouth`, das erste Feld
 * hinter der Wandlinie) nennt die Abzweigung
 */
function openings(g: CornerGrid, cells: readonly Point[]): (Case & { mouth: Point })[] {
  const out: (Case & { mouth: Point })[] = [];
  for (const from of cells)
    for (const facing of DIRS4)
      for (const to of [turned(facing, -1), turned(facing, 1)]) {
        const ahead = add(from, facing);
        if (!g.walks(...from, ...ahead)) continue;
        // die Spuren quer zum Gang in dieser Reihe: zur Seite `to` und zurück
        const toSide = g.walks(...from, ...add(from, to)) ? 1 : 0;
        const near = add(from, to, toSide); // die Spur an der Seite `to`
        if (toSide && g.walks(...near, ...add(near, to))) continue; // dort geht es schon weiter: richtig gedreht
        const back = g.walks(...from, ...add(from, BACK[to])) ? 1 : 0;
        if (back && g.walks(...add(from, BACK[to]), ...add(from, BACK[to], 2))) continue; // drei Spuren: ein Raum
        if (toSide + back + 1 > LANES) continue;
        // ein Feld voraus: über die Wandlinie neben `near` hinaus zwei Felder Gang
        const nearAhead = add(near, facing);
        if (toSide && !g.walks(...ahead, ...nearAhead)) continue;
        const mouth = add(nearAhead, to);
        if (!g.walks(...nearAhead, ...mouth) || !g.walks(...mouth, ...add(mouth, to))) continue;
        out.push({ from, facing, to, ahead, mouth });
      }
  return out;
}

/** Abzweigungen: zusammenhängende Mündungen (vier Nachbarn) je Seite, zu der sie abgehen */
function mouths(found: readonly { mouth: Point; to: Dir }[]): number {
  const groups = new Map<Dir, Point[]>();
  for (const o of found) groups.set(o.to, [...(groups.get(o.to) ?? []), o.mouth]);
  let n = 0;
  for (const cells of groups.values()) {
    const left = new Set(cells.map((p) => p.join()));
    for (const k of [...left]) {
      if (!left.delete(k)) continue;
      n++;
      const todo = [k];
      while (todo.length) {
        const [x, y] = todo.pop()!.split(',').map(Number) as [number, number];
        todo.push(
          ...[`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`].filter((r) => left.delete(r)),
        );
      }
    }
  }
  return n;
}

/**
 * Öffnungen zur Seite (Mündungen, `mouths`) und Stellen der Regel (ein Feld davor, aus jeder Spur, aus jeder Richtung) je
 * Etage oder Kammer, fest gezählt aus den Plänen (29.12.2026). Gezählt wird jede Öffnung, an der man ein Feld zu früh
 * drehen kann: Abzweigungen, Biegungen, Kreuzungen und Türen von Räumen (der Plan des Irrgartens zählt nur seine sechs
 * Abzweigungen der Wege). Ändert sich ein Plan, die Zahlen hier mitziehen
 */
const OPENINGS: Record<string, Record<string, [number, number]>> = {
  pyramide: { irrgarten: [45, 108], grabkammer: [34, 68], halle: [19, 40] },
  garten: { glashaus: [6, 12], garten: [2, 4], moosstufen: [23, 46], wurzeltunnel: [3, 6] },
  eisgrotte: { eissee: [3, 6], flockensaal: [2, 4], klanghalle: [4, 8], eisgang: [7, 13] },
  glutkueche: { speisesaal: [4, 8], kuechenhalle: [1, 2], backstube: [6, 12], warmgang: [9, 20] },
  wolkenschloss: { tuerme: [5, 10], glockensaal: [4, 8], schlosshof: [12, 24], wolkenwege: [7, 14] },
  biberbau: { teichgang: [6, 12], wohnkessel: [4, 8], vorrat: [8, 16], dammtunnel: [14, 28] },
};

/** Die Zonen (Etagen, Kammern) je Ort */
const PLACE_OF: Record<string, InsidePlace> = {
  pyramide: PYRAMIDE_PLACE,
  garten: GARTEN_PLACE,
  eisgrotte: EISGROTTE_PLACE,
  glutkueche: GLUTKUECHE_PLACE,
  wolkenschloss: WOLKENSCHLOSS_PLACE,
  biberbau: BIBERBAU_PLACE,
};

/** Die Geheimwände je Ort (der Garten hat keine) */
const WALLS: Record<string, { of: (w: World) => readonly Geheim[]; pack: string }> = {
  pyramide: { of: geheimOf, pack: 'pyramide' },
  eisgrotte: { of: schmelzOf, pack: 'eisgrotte' },
  glutkueche: { of: durchOf, pack: 'glutkueche' },
  wolkenschloss: { of: kuschelOf, pack: 'wolkenschloss' },
  biberbau: { of: hinterOf, pack: 'biberbau' },
};

describe.each(PLACES)('Ecke mitnehmen an jeder Abzweigung: $id', (place) => {
  let w: World;
  let way: InsideWay;
  let cases: Case[];
  beforeAll(() => {
    if (place.live) tryLive(place.live);
    tryInside(place.id as never);
    w = createWorld(1, place.packs);
    way = w.insides!.get(place.id as never)!;
    cases = casesOf(w, place.id, way).cases;
  });
  afterAll(() => {
    if (place.live) tryLive(place.live, false);
    tryInside(place.id as never, false);
  });
  const go = (s: State, cmd: MoveCmd) => step(s, w, cmd, undefined, undefined, place.packs);

  it('das Paket reicht die Regel weiter (`InsideRules.corner`, auch durch Wesen und Geschichte)', () => {
    const inside = (place.packs[1] as { rules?: { inside?: InsideRules } }).rules?.inside;
    expect(typeof inside?.corner).toBe('function');
  });

  it('ein Feld zu früh gedreht: die Figur steht danach in der ersten Reihe des Seitengangs und schaut hinein', () => {
    expect(cases.length).toBeGreaterThan(5);
    let moved = 0;
    for (const c of cases) {
      const s = standing(w, c.from, c.facing);
      const r = go(s, turn(c.to));
      // ein schlichter Schritt voraus (keine Treppe, Tür, kein Bett, Wesen, keine Geheimwand)?
      const f = go(s, { type: 'move', dir: c.facing });
      const plain =
        at(f.state).join() === c.ahead.join() && !f.state.sleeping && !f.events.some((e) => e.type === 'inside');
      const where = `${c.from.join()} ${c.facing}→${c.to}`;
      if (plain) {
        moved++;
        expect(at(r.state), where).toEqual(c.ahead);
        expect(r.state.player.dir, where).toBe(c.to);
        expect(freeRun(walksIn(w, place.id), ...c.ahead, c.to, 2), where).toBe(2); // schaut in den Gang hinein
        expect(
          r.events.some((e: GameEvent) => e.type === 'step'),
          where,
        ).toBe(true); // ein ganz normaler Schritt
        // dort noch einmal gedreht: nur drehen (die Seite ist frei)
        expect(insideCorner(standing(w, c.ahead, c.facing), w, turn(c.to)), where).toBeNull();
      } else {
        expect(at(r.state), where).toEqual(c.from); // nur drehen, wie heute
        expect(r.state.player.dir, where).toBe(c.to);
      }
    }
    expect(moved).toBeGreaterThan(cases.length * 0.9);
  });

  it('aus beiden Spuren: Wer in der anderen Spur ein Feld zu früh dreht, nimmt dieselbe Ecke mit', () => {
    const keys = new Set(cases.map((c) => `${c.from.join()}|${c.facing}|${c.to}`));
    const g = walksIn(w, place.id);
    let pairs = 0;
    for (const c of cases) {
      const side = freeRun(g, ...c.from, c.to, LANES) === 1 ? c.to : BACK[c.to];
      const other: Point = [c.from[0] + STEP[side][0], c.from[1] + STEP[side][1]];
      const [ox, oy] = [other[0] + STEP[c.facing][0], other[1] + STEP[c.facing][1]];
      if (!g.walks(...c.from, ...other) || !g.walks(...other, ox, oy)) continue; // keine zweite Spur (eine Säule im Raum)
      pairs++;
      expect(keys.has(`${other.join()}|${c.facing}|${c.to}`), `${c.from.join()} ${c.facing}→${c.to}`).toBe(true);
    }
    expect(pairs).toBeGreaterThan(cases.length * 0.8);
  });

  it('Orakel aus den Feldern: jede Öffnung zur Seite, aus beiden Spuren und beiden Richtungen, genau die Stellen der Regel', () => {
    const { cells } = casesOf(w, place.id, way);
    const expected = openings(walksIn(w, place.id), cells);
    const got = new Map(cases.map((c) => [key(c), c]));
    for (const o of expected) {
      const where = `${o.from.join()} ${o.facing}→${o.to}`;
      expect(got.get(key(o))?.ahead, where).toEqual(o.ahead);
    }
    // und die Regel greift nirgends sonst
    expect(new Set(expected.map(key))).toEqual(new Set(got.keys()));
    // Anzahl der Öffnungen und Stellen je Etage fest: geht eine verloren (Plan geändert, Regel schweigt), fällt das auf
    const byFloor: Record<string, typeof expected> = {};
    for (const o of expected)
      (byFloor[zoneOf(w, place.id as never, PLACE_OF[place.id]!, o.mouth) ?? '?'] ??= []).push(o);
    const counts = Object.fromEntries(Object.entries(byFloor).map(([k, v]) => [k, [mouths(v), v.length]]));
    expect(counts).toEqual(OPENINGS[place.id]);
  });

  it('nie an einer Geheimwand: vor ihr zur Wand gedreht, nur drehen; geschlossen und offen', () => {
    const walls = WALLS[place.id];
    if (!walls) return; // der Garten hat keine Geheimwand
    const gs = walls.of(w);
    expect(gs.length).toBeGreaterThan(0);
    const spots = gs.flatMap((g) =>
      [false, true].flatMap((open) =>
        g.from.flatMap((from) => [turned(g.into, -1), turned(g.into, 1)].map((facing) => ({ g, open, from, facing }))),
      ),
    );
    for (const { g, open, from, facing } of spots) {
      const s = standing(w, from, facing);
      if (open) s.packs = { ...s.packs, [walls.pack]: { geheim: { [g.id]: OPENED } } };
      const where = `${g.id} ${from.join()} ${facing}→${g.into} ${open ? 'offen' : 'zu'}`;
      expect(insideCorner(s, w, turn(g.into)), where).toBeNull();
      const r = go(s, turn(g.into));
      expect(at(r.state), where).toEqual(from);
      expect(r.state.player.dir, where).toBe(g.into);
      expect(
        r.events.some((e) => e.type === 'inside'),
        where,
      ).toBe(false);
    }
  });

  it('nie durch eine offene Geheimwand: vor ihr stehend zur Seite gedreht, keine Ecke; „vor“ schlüpft hindurch (echtes Paket)', () => {
    const walls = WALLS[place.id];
    if (!walls) return;
    for (const g of walls.of(w))
      for (const from of g.from) {
        const s = standing(w, from, g.into);
        s.packs = { ...s.packs, [walls.pack]: { geheim: { [g.id]: OPENED } } };
        const where = `${g.id} ${from.join()}`;
        for (const to of [turned(g.into, -1), turned(g.into, 1)]) {
          expect(insideCorner(s, w, turn(to)), where).toBeNull();
          const r = go(s, turn(to));
          expect(
            r.events.some((e) => e.type === 'inside'),
            where,
          ).toBe(false);
          expect(at(r.state), where).toEqual(from);
          expect(r.state.player.dir, where).toBe(to);
        }
        // die Wand ist wirklich offen: „vor“ schlüpft hindurch (Ereignis `inside`)
        const vor = go(s, { type: 'move', dir: g.into, fresh: true });
        expect(
          vor.events.some((e) => e.type === 'inside'),
          where,
        ).toBe(true);
      }
  });

  it('„vor“ bleibt; von oben (2D, reduzierte Bewegung) gelten die Pfeile wie draußen', () => {
    for (const c of cases.slice(0, 12)) {
      const s = standing(w, c.from, c.facing);
      const vor = go(s, { type: 'move', dir: c.facing });
      expect(vor.state.player.dir).toBe(c.facing);
      // ein Pfeil ohne `turn` (von oben): ein Schritt in Himmelsrichtung oder Anstoßen, nie die Ecke
      const flat = go(s, { type: 'move', dir: c.to, fresh: true });
      expect(at(flat.state).join() === c.ahead.join() && flat.state.player.dir === c.to).toBe(false);
      expect(insideCorner(s, w, { type: 'move', dir: c.to, fresh: true })).toBeNull();
    }
  });
});

describe('Ecke mitnehmen: die drei Etagen der Pyramide', () => {
  let w: World;
  let way: InsideWay;
  beforeAll(() => {
    tryLive('sand');
    tryInside('pyramide');
    w = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
    way = w.insides!.get('pyramide')!;
  });
  afterAll(() => {
    tryLive('sand', false);
    tryInside('pyramide', false);
  });
  const RULES = [SAND_PACK, PYRAMIDE_PACK];
  /** Die Regeln der Pyramide und dazu eine Regel, die immer `there` als Feld voraus sagt (für die Ausnahmen) */
  const saying = (there: Point) => [
    { rules: { bump: () => false, inside: { ...INSIDE_RULES, corner: () => there } } },
    ...RULES,
  ];
  const go = (s: State, cmd: MoveCmd, rules: readonly unknown[] = RULES) =>
    step(s, w, cmd, undefined, undefined, rules as never);

  it('Öffnungen in allen drei Etagen, im Irrgarten mehr als die sechs Abzweigungen des Plans (dazu Biegungen, Räume)', () => {
    const { cases } = casesOf(w, 'pyramide', way);
    const floors = new Set(cases.map((c) => zoneOf(w, 'pyramide', PYRAMIDE_PLACE, c.ahead) ?? '?'));
    expect([...floors].sort()).toEqual(['grabkammer', 'halle', 'irrgarten']);
    expect(OPENINGS.pyramide!.irrgarten![0]).toBeGreaterThanOrEqual(6);
  });

  it('an der Ankunft hinter der Tür: links und rechts drehen auf der Stelle wie bisher', () => {
    for (const p of way.landing)
      for (const by of [-1, 1])
        expect(insideCorner(standing(w, p, way.inward), w, turn(turned(way.inward, by)))).toBeNull();
  });

  it('nie auf eine Treppe: nur drehen', () => {
    const [stair, { to, dir }] = [...way.stairs][0]!;
    void stair;
    const onStair: Point = [to[0] + STEP[BACK[dir]][0], to[1] + STEP[BACK[dir]][1]];
    const s = standing(w, to, BACK[dir]);
    const r = go(s, turn(turned(BACK[dir], 1)), saying(onStair));
    expect(at(r.state)).toEqual(to);
    expect(r.state.player.dir).toBe(turned(BACK[dir], 1));
    expect(r.events.some((e) => e.type === 'inside')).toBe(false);
  });

  it('nie durch die Tür hinaus: nur drehen', () => {
    const outward = BACK[way.inward];
    const s = standing(w, way.landing[0]!, outward);
    const r = go(s, turn(turned(outward, 1)), saying(way.inner[0]!));
    expect(at(r.state)).toEqual(way.landing[0]);
    expect(r.state.player.dir).toBe(turned(outward, 1));
    expect(r.events.some((e) => e.type === 'inside')).toBe(false);
  });

  it('nie ins Bett: nur drehen, wach', () => {
    const { cases } = casesOf(w, 'pyramide', way);
    const bed = findBed(w);
    expect(bed).not.toBeNull();
    const c = cases[0]!;
    const r = go(standing(w, c.from, c.facing), turn(c.to), saying(bed as Point));
    expect(at(r.state)).toEqual(c.from);
    expect(r.state.sleeping).toBe(false);
  });

  it('nie in ein Wesen: steht voraus ein Tier, nur drehen; ein Wesen drinnen voraus, auch eins zum Drübergehen: keine Ecke', () => {
    const { cases } = casesOf(w, 'pyramide', way);
    const c = cases.find((k) => {
      const f = go(standing(w, k.from, k.facing), { type: 'move', dir: k.facing });
      return at(f.state).join() === k.ahead.join();
    })!;
    const s = standing(w, c.from, c.facing);
    const friend = s.animals.find((a) => a.realm === 'sand')!;
    Object.assign(friend, { x: c.ahead[0], y: c.ahead[1], mode: 'wander' });
    const r = go(s, turn(c.to));
    expect(at(r.state)).toEqual(c.from);
    expect(r.state.player.dir).toBe(c.to);
    // ein Wesen drinnen voraus (`withBeings`), auch eins, über das die Figur hinweggeht (`steppedOn`)
    const beings: Beings = {
      pack: 'probe',
      realm: 'pyramide',
      kinds: { flach: { answer: 5, steppedOn: true } },
      of: () => [{ id: 'f1', kind: 'flach', cells: [c.ahead], dir: 'n' }],
    };
    const plain = standing(w, c.from, c.facing);
    expect(INSIDE_RULES.corner!(plain, w, turn(c.to))).toEqual(c.ahead);
    expect(withBeings(INSIDE_RULES, beings).corner!(plain, w, turn(c.to))).toBeNull();
  });

  it('nie im Schlaf, nie im Fahrzeug, nie per Antippen', () => {
    const { cases } = casesOf(w, 'pyramide', way);
    const c = cases[0]!;
    const s = standing(w, c.from, c.facing);
    expect(insideCorner({ ...s, sleeping: true }, w, turn(c.to))).toBeNull();
    expect(insideCorner(s, w, { ...turn(c.to), tap: true })).toBeNull();
    expect(insideCorner({ ...s, ride: {} as never }, w, turn(c.to))).toBeNull();
  });

  // Bildtest: wo die eigene Reihe und die Öffnung im Bild liegen (Tablet 4 : 3, die Kamera wie im Spiel). Vorher (ein
  // Feld zu früh) liegt die Öffnung neben dem Körper der Figur, darum dreht man dort; nachher (nach dem Schritt der Regel)
  // liegt sie unten neben ihren Füßen, und nach der Drehung genau vor ihr in der Mitte des Bilds
  it('Bildtest: eigene Reihe und Öffnung im Bild, vorher und nachher', () => {
    const grid: LookGrid = insideGrid(w, way);
    const { cases } = casesOf(w, 'pyramide', way);
    const maze = cases.filter((c) => zoneOf(w, 'pyramide', PYRAMIDE_PLACE, c.ahead) === 'irrgarten');
    const g = walksIn(w, 'pyramide');
    let checked = 0;
    for (const c of maze) {
      const k = freeRun(g, ...c.from, c.to, LANES) + 1; // so weit liegt die Wand neben der eigenen Reihe
      const wall: Point = [c.from[0] + STEP[c.to][0] * k, c.from[1] + STEP[c.to][1] * k];
      const hole: Point = [c.ahead[0] + STEP[c.to][0] * k, c.ahead[1] + STEP[c.to][1] * k];
      const q = (d: Dir) => CLOCK.indexOf(d);
      const before = shotAt(grid, c.from, q(c.facing));
      const stepped = shotAt(grid, c.ahead, q(c.facing));
      const after = shotAt(grid, c.ahead, q(c.to));
      const where = `${c.from.join()} ${c.facing}→${c.to}`;
      // vorher: die Wand neben der eigenen Reihe unten am Rand, die Öffnung höher, auf Höhe des Körpers
      const [, wallY] = before.at(wall);
      const [, holeY] = before.at(hole);
      const [, feet] = before.at(c.from);
      const [, head] = before.at(c.from, SHOULDER.head);
      expect(wallY, where).toBeLessThan(holeY);
      expect(holeY, where).toBeGreaterThan(feet);
      expect(holeY, where).toBeLessThan(head + 0.12);
      // nach dem Schritt: die Öffnung so tief im Bild wie vorher die eigene Reihe (neben den Füßen)
      expect(stepped.at(hole)[1], where).toBeLessThan(holeY);
      expect(Math.abs(stepped.at(hole)[1] - wallY), where).toBeLessThan(0.03);
      // nach der Drehung: der Seitengang liegt vor der Figur in der Mitte des Bilds
      const far: Point = [c.ahead[0] + STEP[c.to][0] * (k + 1), c.ahead[1] + STEP[c.to][1] * (k + 1)];
      expect(Math.abs(after.at(far)[0] - 0.5), where).toBeLessThan(0.08);
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(12);
  });
});

/** Ein Bett der Pyramide (Halle, `B`) */
function findBed(w: World): Point | null {
  const way = w.insides!.get('pyramide')!;
  const { floors } = insideGrid(w, way);
  const xs = floors.map(([x]) => x);
  const ys = floors.map(([, y]) => y);
  for (let x = Math.min(...xs) - 1; x <= Math.max(...xs) + 1; x++)
    for (let y = Math.min(...ys) - 1; y <= Math.max(...ys) + 1; y++)
      if (w.realm(x, y) === 'pyramide' && w.cell(x, y).deco === 'bed') return [x, y];
  return null;
}

/**
 * Ein Bild über der Schulter (Kamera wie im Spiel, `shoulderOf`, `liftedView`): Lage eines Punkts im Bild, x von links,
 * y von unten (0 … 1), Tablet 4 : 3; `up` Höhe über dem Boden der Figur
 */
function shotAt(grid: LookGrid, p: Point, quarter: number) {
  const pose: InsidePose = { x: p[0], y: p[1], z: grid.cell(p[0], p[1]).h, quarter };
  const view = liftedView(grid.cell, pose, shoulderOf(grid.cell, pose), CAM_REST);
  const f = norm(view.look.map((n, i) => n - view.eye[i]!) as V);
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const t = Math.tan((view.fov * Math.PI) / 360);
  return {
    at(c: Point, up = 0): [number, number] {
      const d: V = [c[0] + 0.5 - view.eye[0], pose.z + up - view.eye[1], c[1] + 0.5 - view.eye[2]];
      const z = dot(d, f);
      return [0.5 + dot(d, r) / (z * t * (4 / 3)) / 2, 0.5 + dot(d, u) / (z * t) / 2];
    },
  };
}
type V = [number, number, number];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => {
  const n = Math.hypot(...a);
  return [a[0] / n, a[1] / n, a[2] / n];
};

describe('Ecke mitnehmen im Bild: erst gleiten, dann drehen (`CornerHold`)', () => {
  /** Bild für Bild (16 ms): Körper gleitet mit `speed` Feldern je Sekunde zum Feld der Regeln, Blick im Bild */
  function film(rules: { x: number; y: number; dir: Dir }[], speed = 4.5) {
    const hold = new CornerHold();
    const shown = new ShownTurn();
    const body = { x: rules[0]!.x, y: rules[0]!.y };
    const frames: { t: number; x: number; y: number; q: number; holding: boolean }[] = [];
    let t = 0;
    for (const r of rules) {
      for (let i = 0; i < 90; i++, t += 16) {
        const [dx, dy] = [r.x - body.x, r.y - body.y];
        const d = Math.hypot(dx, dy);
        const len = (speed * 16) / 1000;
        if (d <= len) [body.x, body.y] = [r.x, r.y];
        else [body.x, body.y] = [body.x + (dx / d) * len, body.y + (dy / d) * len];
        const q = shown.at(hold.dir(r, body), t);
        frames.push({ t, x: body.x, y: body.y, q, holding: hold.holding });
      }
    }
    return frames;
  }

  it('ein Schritt und eine Viertel in einem Zug: erst gleitet der Körper, dann dreht der Blick, nie beides zugleich', () => {
    const f = film([
      { x: 1, y: 5, dir: 'n' },
      { x: 1, y: 4, dir: 'e' },
    ]);
    let arrived = -1;
    for (let i = 1; i < f.length; i++) {
      const [a, b] = [f[i - 1]!, f[i]!];
      const moved = Math.hypot(b.x - a.x, b.y - a.y) > 1e-9;
      const turnedNow = Math.abs(b.q - a.q) > 1e-9;
      expect(moved && turnedNow, `Bild ${i}`).toBe(false);
      // nie schneller als 200° je Sekunde
      expect((Math.abs(b.q - a.q) * 90) / ((b.t - a.t) / 1000), `Bild ${i}`).toBeLessThanOrEqual(MAX_TURN_DEG + 1e-6);
      if (arrived < 0 && b.y === 4) arrived = b.t;
    }
    const last = f[f.length - 1]!;
    expect(last.q).toBe(1); // schaut jetzt nach Osten
    expect(arrived).toBeGreaterThan(0);
    // die Drehung beginnt erst, als der Körper da ist, und dauert eine Viertel (`QUARTER_MS`)
    const firstTurn = f.find((x) => x.q > 0)!;
    expect(firstTurn.t).toBeGreaterThanOrEqual(arrived);
    const done = f.find((x) => x.q === 1)!;
    expect(done.t - firstTurn.t).toBeLessThanOrEqual(QUARTER_MS + 32);
    expect(done.t - firstTurn.t).toBeGreaterThanOrEqual(QUARTER_MS - 32);
  });

  it('ein Schritt ohne Drehen, eine Drehung auf der Stelle, ein Sprung: nichts wird zurückgehalten', () => {
    for (const later of [
      { x: 1, y: 4, dir: 'n' as Dir },
      { x: 1, y: 5, dir: 'e' as Dir },
      { x: 1, y: 3, dir: 'e' as Dir },
    ]) {
      const f = film([{ x: 1, y: 5, dir: 'n' }, later]);
      expect(f.some((x) => x.holding)).toBe(false);
    }
  });

  it('solange die Ecke gleitet, nimmt der Pfeil keine neue Drehung an; „vor“ geht', () => {
    expect(steerInside({ type: 'move', dir: 'w', fresh: true }, 'e', true)).toBeNull();
    expect(steerInside({ type: 'move', dir: 'n', fresh: true }, 'e', true)).toEqual({
      type: 'move',
      dir: 'e',
      fresh: true,
    });
  });
});

describe('Licht neben der Figur (#336 R1)', () => {
  it('der Lichtkreis unter der Figur reicht aus jeder Spur quer bis an beide Wände', () => {
    // die fernere Wand steht 1,5 Felder von der Mitte der Figur; sie liegt im inneren Dreiviertel des Kreises
    expect(FOOT_POOL.r * 0.75).toBeGreaterThanOrEqual(1.5);
    expect(FOOT_POOL.opacity).toBeGreaterThan(0);
  });
  it('Glitzis Licht schwebt näher an der Figur als Glitzi selbst, ohne Glitzi näher als früher (0,9 voraus)', () => {
    const open = () => ({ wall: false, h: 0 });
    const pose: InsidePose = { x: 4, y: 4, z: 0, quarter: 0 };
    const pal = companionSpot(open, pose, 0, true);
    const light = nearLightAt(pose, pal);
    const [fx, fz] = forward(0);
    const ahead = (p: readonly number[]) => (p[0]! - 4.5) * fx + (p[2]! - 4.5) * fz;
    expect(ahead(pal)).toBeCloseTo(COMPANION.ahead, 6);
    expect(ahead(light)).toBeCloseTo(COMPANION.ahead * (1 - NEAR_LIGHT.back), 6);
    expect(ahead(light)).toBeLessThan(COMPANION.ahead - 0.3);
    expect(ahead(nearLightAt(pose, null))).toBeLessThan(0.9);
    expect(nearLightAt(pose, null)[1]).toBeCloseTo(NEAR_LIGHT.up, 6);
  });
});
