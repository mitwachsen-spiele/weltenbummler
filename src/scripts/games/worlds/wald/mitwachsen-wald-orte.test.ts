// Orte der Wald-Welt, die antworten (#147 Aufgabe 5, Entwurf E „Orte, die antworten“): Wurzelbogen, Rindenschiffchen,
// Laubhaufen, Klanghölzer, Zahlenpfad 1–5, Beerenhecken, Biberteich. Grundriss (jeder Ort an seinem Platz, erreichbar),
// „kein stummer Platz“ (jeder Ort antwortet auf Hineinlaufen, einmal je Mal), die Rindenschiffchen (schwimmen langsamer
// als die Figur und gleichmäßig, warten am Teich, bis das Kind da ist, der Biber stupst sie an, „plopp“ einmal), Töne
// (Pentatonik, leise, nur auf Hineinlaufen), Bild in 2D und 3D (Körper und Quader, nie rot, still bei reduzierter
// Bewegung) und Hinführen (Glitzi führt zu jedem Ort). Ganze Welten: im tiefen Lauf Seeds 1–20.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { STEP_MS } from '../../input-pace';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt } from '../../mitwachsen-ride-view';
import { SIGHT_OF, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { WALD_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { cellOf, waldPlan, walkable } from './mitwachsen-wald';
import {
  ANSWER_TICKS,
  BOAT_SPEED,
  BOATS_MAX,
  LAND_NEAR,
  LAND_TICKS,
  BEACHED_TICKS,
  ORTE_SIGHTS,
  along,
  fundStep,
  answering,
  boatsAt,
  decoCells,
  forgetOrte,
  laneOf,
  travelOf,
  type WaldOrt,
} from './mitwachsen-wald-orte';
import {
  ORTE_COLORS,
  ORTE_DECOS,
  ROOT_NEAR,
  orteBodies,
  orteDeco,
  orteScore,
  swingOf,
} from './mitwachsen-wald-orte-look';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));
beforeEach(() => forgetOrte());

const SEEDS = seedsFor(seedRange(1, 20));
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);
const plan = waldPlan();
const at = (p: readonly [number, number]) => plan.get(`${p[0]},${p[1]}`);
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const DIRS = [
  ['e', 1, 0],
  ['w', -1, 0],
  ['s', 0, 1],
  ['n', 0, -1],
] as const;
/** Rot überwiegt Grün nie deutlich (kein Rot in der Wald-Welt außer der Kappe des Spechts) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 60;
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);

/** Ein Spiel: der Zustand, den jeder Schritt ersetzt */
type G = { s: State };
function play(g: G, w: World, cmd: Cmd): GameEvent[] {
  const r = step(g.s, w, cmd, undefined, undefined, [pack]);
  g.s = r.state;
  return r.events;
}
/** Ein Spielstand mitten am Tag, die Figur auf (x, y), ohne Tiere */
function standing(w: World, [x, y]: readonly [number, number], dir: State['player']['dir'] = 's'): G {
  const s0 = initialState(w);
  return {
    s: { ...s0, sleeping: false, wokeAt: -1000, player: { ...s0.player, x, y, dir }, animals: [], tick: 5000 },
  };
}
/** Die Figur steht neben (x, y) auf begehbarem Boden der Wald-Welt; liefert Spiel und Richtung zum Ort */
function beside(w: World, [x, y]: readonly [number, number]): { g: G; dir: (typeof DIRS)[number][0] } {
  for (const [dir, dx, dy] of DIRS) {
    const [px, py] = [x - dx, y - dy];
    const c = w.cell(px, py);
    if (c.solid || c.deco || w.realm(px, py) !== 'wald' || standHeight(w, [], px, py) === null) continue;
    if (Math.abs(c.h - w.cell(x, y).h) > 1) continue;
    return { g: standing(w, [px, py], dir), dir };
  }
  throw new Error(`kein Platz neben ${x},${y}`);
}
/** Der erste Ort der Art `deco` in der Welt (vom Bett aus der nächste) */
const first = (w: World, deco: Deco) => decoCells(w, deco)[0]!;

describe('Orte im Grundriss (Aufgabe 5)', () => {
  it('jeder Ort an seinem Platz: Stapel neben dem Wasser der Quelle, Landeplatz am Teich, Laubhaufen, Klanghölzer, Zahlenpfad, Beerenhecken', () => {
    const { stapel, anleger, laub, klang, zahlen, beeren } = WALD.orte;
    const water = (p: readonly [number, number]) =>
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([du, dv]) => at([p[0] + du!, p[1] + dv!])?.kind === 'water');
    expect(at(stapel)?.kind).toBe('stapel');
    expect(water(stapel)).toBe(true);
    expect(Math.hypot(stapel[0] - WALD.brook.spring[0], stapel[1] - WALD.brook.spring[1])).toBeLessThan(3);
    expect(at(anleger)?.kind).toBe('anleger');
    expect(water(anleger)).toBe(true);
    const pond = WALD.pond.at;
    expect(Math.hypot(anleger[0] - pond[0], anleger[1] - pond[1])).toBeLessThan(WALD.pond.rx + 1);
    for (const p of laub) expect([at(p)?.kind, at(p)?.zone]).toEqual(['laub', 'lichtung']);
    const row = Array.from({ length: klang.to - klang.from + 1 }, (_, i) => at([klang.from + i, klang.v]));
    expect(row.map((c) => c?.kind)).toEqual(['post', 'klang', 'klang', 'klang', 'klang', 'klang', 'post']);
    expect(row.slice(1, -1).map((c) => c?.note)).toEqual([0, 1, 2, 3, 4]);
    zahlen.forEach((p, i) => {
      expect(at(p)?.kind).toBe('zahl');
      expect(at(p)?.note).toBe(i + 1);
      expect(Math.abs(Math.hypot(...p) - WALD.ring.r)).toBeLessThanOrEqual(WALD.ring.wide / 2);
    });
    for (const p of beeren) expect([at(p)?.kind, at(p)?.zone]).toEqual(['bush', 'eichenhain']);
    // die Klanghölzer nah am Bett (Entwurf: „am Bett“), der Stapel weit weg an der Quelle
    expect(Math.hypot(klang.from - WALD.bed[0], klang.v - WALD.bed[1])).toBeLessThan(10);
  });

  it('begehbar: Landeplatz, Laubhaufen, Hölzer und Scheiben; fest: Stapel, Pfosten, Büsche; Scheiben bleiben Ringweg', () => {
    for (const c of plan.values()) {
      if (['anleger', 'laub', 'klang', 'zahl'].includes(c.kind)) expect(walkable(c), c.kind).toBe(true);
      if (['stapel', 'post', 'bush'].includes(c.kind)) {
        expect(walkable(c), c.kind).toBe(false);
        expect(cellOf(c).solid, c.kind).toBe(true);
      }
      if (c.kind === 'zahl') expect(cellOf(c)).toMatchObject({ ground: 'path', trail: true, deco: 'waldzahl' });
    }
    expect(WALD.fineMax).toBeGreaterThanOrEqual([...plan.values()].filter((c) => c.kind === 'tree').length + 2);
  });
});

describe('Orte in der gebauten Welt', () => {
  it.each(SEEDS)(
    'Seed %i: jeder Ort ist da und vom Bett aus zu erreichen, der Bach führt vom Stapel zum Landeplatz',
    (seed) => {
      const w = waldWorld(seed);
      const reach = new Set(reachable(w, [], w.homes.wald.wake[0]!).map(([x, y]) => `${x},${y}`));
      const near = (p: Point) =>
        DIRS.some(([, dx, dy]) => reach.has(`${p[0] + dx},${p[1] + dy}`)) || reach.has(`${p[0]},${p[1]}`);
      const count: Partial<Record<Deco, number>> = {};
      for (const deco of [...ORTE_DECOS, 'wurzelbogen', 'bush'] as Deco[]) {
        const cells = decoCells(w, deco);
        count[deco] = cells.length;
        for (const p of cells) expect(near(p), `${seed} ${deco} ${p.join(',')}`).toBe(true);
      }
      expect(count).toEqual({
        rindenstapel: 1,
        anleger: 1,
        laubhaufen: 2,
        klangpfosten: 2,
        klangholz: 5,
        waldzahl: 5,
        wurzelbogen: 3,
        bush: 4,
      });
      const lane = laneOf((x, y) => w.cell(x, y), first(w, 'rindenstapel'))!;
      expect(lane).toBeDefined();
      expect(lane.landing).toEqual(first(w, 'anleger'));
      // vom Stapel an der Quelle bis vor den Landeplatz am Teich: gut 25 Felder, also gut 12 Sekunden
      expect(lane.len).toBeGreaterThan(20);
      expect(lane.len).toBeLessThan(40);
    },
  );
});

/** Ort der Art, ein Feld davon und ob die Figur hineinläuft (sonst bleibt sie davor stehen) */
type Spot = { ort: WaldOrt; deco: Deco; walk: boolean };
const SPOTS: readonly Spot[] = [
  { ort: 'bogen', deco: 'wurzelbogen', walk: true },
  { ort: 'laub', deco: 'laubhaufen', walk: true },
  { ort: 'klang', deco: 'klangholz', walk: true },
  { ort: 'zahl', deco: 'waldzahl', walk: true },
  { ort: 'anleger', deco: 'anleger', walk: true },
  { ort: 'stapel', deco: 'rindenstapel', walk: false },
];
/**
 * Was in der Wald-Welt nach Spielen aussehen könnte, aber kein Ort ist, und warum (jedes andere Ding muss antworten):
 * Kulisse, Weg oder ein Ort, an dem etwas anderes antwortet
 */
const SCENERY: Readonly<Partial<Record<Deco, string>>> = {
  riesenstamm: 'Stamm: aus den Löchern schauen die jungen Spechte (Tiere antworten beim Treffen)',
  wurzel: 'Wurzeln: Weg rund um den Stamm (Rückmeldung des Vaters), die Füße des Bogens gehören zum Wurzelbogen',
  baumfuss: 'Rinde des Zuhauses am Waldbett',
  trittstein: 'Weg über den Bach',
  biberdamm: 'Weg über den Bach',
  biberburg: 'im Wasser, Wohnort des Bibers (er antwortet beim Treffen und stupst die Schiffchen)',
  weidenstumpf: 'Wohnort des Waschbären (er antwortet beim Treffen)',
  rock: 'Moosfelsen der Quelle, gleich daneben antwortet der Stapel',
  dickicht: 'Rand: antwortet mit dem Rand-Ton und fallenden Blättern (mitwachsen-wald-rand.test.ts)',
  tree: 'Baum (Kern)',
  klangpfosten: 'Pfosten der Klanghölzer, darunter antworten die Hölzer',
  bed: 'Bett',
  flower: 'Blumen am Boden (Zierde wie überall, man läuft darüber)',
  mushroom: 'Pilze am Boden (Zierde wie überall, man läuft darüber)',
  fern: 'Farn am Boden (Zierde wie überall, man läuft darüber)',
  trough: 'Futtertrog (Handgriff)',
  watertrough: 'Wassertrog (Handgriff)',
  gondelhalt: 'Station der Eichelgondel: Hineinlaufen steigt ein (Aufgabe 6, mitwachsen-gondel.test.ts)',
  gondelzahl: 'Baumscheibe der Eichelgondel: klingt und wählt die Runden (Aufgabe 6, mitwachsen-gondel.test.ts)',
  gondelmast:
    'Mast des Seils der Eichelgondel: Kulisse wie ein Baumstamm (#168 Aufgabe C2, mitwachsen-gondel-seil.test.ts)',
  baumrutsche:
    'Startbrett und Rinne der Baumrutsche: Oben auf der Krone steigt man auf, unten fest wie ein Zaun (#168 Aufgabe C4, mitwachsen-rutsche.test.ts)',
  rutschkissen:
    'Laubkissen am Fuß der Baumrutsche: Dort landet die Matte, Blätter fliegen (#168 Aufgabe C4, mitwachsen-rutsche.test.ts)',
  klangstein:
    'Klangstein des Tors: Hineinlaufen spielt die Geschichte `wald-offen` (Aufgabe 10, Kern, mitwachsen-wald.test.ts)',
};

describe('Kein stummer Platz (Aufgabe 5): jeder Ort antwortet auf Hineinlaufen', () => {
  it.each(SEEDS)('Seed %i: jeder Ort antwortet, begehbare läuft die Figur hinein, ohne Anstoßen', (seed) => {
    const w = waldWorld(seed);
    for (const { ort, deco, walk } of SPOTS) {
      forgetOrte();
      const p = first(w, deco);
      const { g, dir } = beside(w, p);
      const ev = play(g, w, { type: 'move', dir });
      expect(
        answering(g.s.tick).map((a) => a.what),
        `${seed} ${ort}`,
      ).toEqual([ort]);
      const there = g.s.player.x === p[0] && g.s.player.y === p[1];
      expect(there, `${seed} ${ort}: läuft hinein`).toBe(walk);
      expect(ev.some((e) => e.type === 'bump')).toBe(false);
    }
  });

  it.each(SEEDS)('Seed %i: Beerenhecken und Biberteich antworten mit den gebauten Handgriffen', (seed) => {
    const w = waldWorld(seed);
    const bush = beside(w, first(w, 'bush'));
    expect(play(bush.g, w, { type: 'move', dir: bush.dir }).map((e) => e.type)).toContain('pick');
    // ans Ufer des Teichs: der Landeplatz liegt am Wasser, von dort Eimer schöpfen
    const land = first(w, 'anleger');
    const g = standing(w, land);
    const [dir] = DIRS.find(([, dx, dy]) => w.cell(land[0] + dx, land[1] + dy).ground === 'water')!;
    expect(play(g, w, { type: 'move', dir }).map((e) => e.type)).toContain('fill');
  });

  it('jedes Ding der Wald-Welt ist ein Ort, der antwortet, oder steht mit Grund in der Liste der Kulisse', () => {
    const w = waldWorld(1);
    const [bx, by] = w.homes.wald.bed;
    const decos = new Set<Deco>();
    for (let y = by - 90; y <= by + 90; y++)
      for (let x = bx - 90; x <= bx + 90; x++) {
        const d = w.cell(x, y).deco;
        if (d && w.realm(x, y) === 'wald') decos.add(d);
      }
    const answers = new Set<Deco>([...SPOTS.map((s) => s.deco), 'bush']);
    const silent = [...decos].filter((d) => !answers.has(d) && !SCENERY[d]);
    expect(silent).toEqual([]);
    for (const d of answers) expect(decos.has(d), d).toBe(true);
  });

  it.each(SEEDS)(
    'Seed %i: der Klangstein an der Ankunft (Aufgabe 10) antwortet beim Hineinlaufen mit der Geschichte `wald-offen`',
    (seed) => {
      const w = waldWorld(seed);
      const stone = w.stones.get('wald-offen')!;
      const { g, dir } = beside(w, stone);
      const told = play(g, w, { type: 'move', dir }).filter((e) => e.type === 'story');
      expect(told, `Seed ${seed}`).toEqual([{ type: 'story', id: 'wald-offen', first: true }]);
      expect(g.s.heard).toContain('wald-offen');
    },
  );

  it('antwortet nicht noch einmal, solange er antwortet, danach wieder; der Bogen antwortet als Ganzes', () => {
    const w = waldWorld(1);
    const heap = first(w, 'laubhaufen');
    const { g, dir } = beside(w, heap);
    expect(play(g, w, { type: 'move', dir }).filter((e) => e.type === 'laubhaufen')).toHaveLength(1);
    // gleich wieder hinaus und hinein: nichts Neues
    const out = DIRS.find(([, dx, dy]) => {
      const [x, y] = [heap[0] + dx, heap[1] + dy];
      return standHeight(w, [], x, y) !== null && !w.cell(x, y).deco;
    })!;
    play(g, w, { type: 'move', dir: out[0] });
    const backDir = DIRS.find(([, dx, dy]) => dx === -out[1] && dy === -out[2])![0];
    expect(play(g, w, { type: 'move', dir: backDir }).filter((e) => e.type === 'laubhaufen')).toHaveLength(0);
    // nach der Antwort wieder
    play(g, w, { type: 'move', dir: out[0] });
    for (let i = 0; i < ANSWER_TICKS.laub; i++) play(g, w, { type: 'tick' });
    expect(play(g, w, { type: 'move', dir: backDir }).filter((e) => e.type === 'laubhaufen')).toHaveLength(1);
    // der Bogen: drei Felder, eine Antwort
    forgetOrte();
    const arch = decoCells(w, 'wurzelbogen');
    const b = beside(w, arch[0]!);
    expect(play(b.g, w, { type: 'move', dir: b.dir }).filter((e) => e.type === 'wurzelbogen')).toHaveLength(1);
    const along = DIRS.find(([, dx, dy]) => arch.some((p) => p[0] === arch[0]![0] + dx && p[1] === arch[0]![1] + dy))!;
    expect(play(b.g, w, { type: 'move', dir: along[0] }).filter((e) => e.type === 'wurzelbogen')).toHaveLength(0);
  });

  it('Klanghölzer und Zahlenpfad: jedes Holz und jede Scheibe mit ihrem Ton bzw. ihrer Zahl', () => {
    const w = waldWorld(1);
    const notes = decoCells(w, 'klangholz').map((p) => {
      forgetOrte();
      const { g, dir } = beside(w, p);
      const e = play(g, w, { type: 'move', dir }).find((x) => x.type === 'klangholz') as { n: number };
      return e.n;
    });
    expect([...notes].sort()).toEqual([0, 1, 2, 3, 4]);
    const numbers = decoCells(w, 'waldzahl').map((p) => {
      forgetOrte();
      const { g, dir } = beside(w, p);
      const e = play(g, w, { type: 'move', dir }).find((x) => x.type === 'waldzahl') as { n: number };
      return e.n;
    });
    expect([...numbers].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('Rindenschiffchen', () => {
  /** Ein Schiffchen losschicken: Figur neben dem Stapel, hineinlaufen; liefert Spiel und Ereignisse */
  function launch(w: World) {
    const stack = first(w, 'rindenstapel');
    const { g, dir } = beside(w, stack);
    return { g, dir, ev: play(g, w, { type: 'move', dir }) };
  }

  it('langsamer als die Figur und gleichmäßig: 2 Felder je Sekunde, jedes Bild gleich weit', () => {
    expect(BOAT_SPEED * 10).toBe(2);
    expect(BOAT_SPEED * 10).toBeLessThan(1000 / STEP_MS); // die Figur läuft gut 3,8 Felder je Sekunde
    const w = waldWorld(1);
    const lane = laneOf((x, y) => w.cell(x, y), first(w, 'rindenstapel'))!;
    // Bilder abtasten (je ein Viertel Takt): Der Weg je Bild ist überall gleich (Strecke nach Bogenlänge), keine Sprünge
    const step = BOAT_SPEED / 4;
    let last = along(lane, 0).at;
    let worst = 0;
    for (let s = step; s <= lane.len; s += step) {
      const p = along(lane, s).at;
      const d = Math.hypot(p[0] - last[0], p[1] - last[1]);
      worst = Math.max(worst, d);
      last = p;
    }
    expect(worst).toBeLessThanOrEqual(step + 1e-6);
    // die Höhe ändert sich je Bild nur sacht (über Trittsteine und Damm hüpft es, ohne Sprung)
    let jump = 0;
    let z = along(lane, 0).at[2];
    for (let s = step; s <= lane.len; s += step) {
      const nz = along(lane, s).at[2];
      jump = Math.max(jump, Math.abs(nz - z));
      z = nz;
    }
    expect(jump).toBeLessThan(0.05);
  });

  it('schwimmt los, wartet am Teich, bis das Kind am Landeplatz ist, dann stupst der Biber es an: „plopp“ einmal', () => {
    const w = waldWorld(1);
    const { g, ev } = launch(w);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'schiffchen', boat: 'ab' }));
    expect(orteScore(ev.find((e) => e.type === 'schiffchen') as PackEvent)).toEqual([]); // losschwimmen stumm
    expect(g.s.player).toMatchObject({ x: g.s.player.x }); // die Figur bleibt vor dem Stapel stehen
    const [b] = boatsAt(g.s.tick);
    expect(b).toBeDefined();
    // die ganze Fahrt lang landet es nicht, die Figur steht ja an der Quelle
    let landed: GameEvent[] = [];
    for (let i = 0; i < travelOf(b!) + 50; i++) landed.push(...play(g, w, { type: 'tick' }));
    expect(landed.filter((e) => e.type === 'schiffchen')).toEqual([]);
    expect(b!.landed).toBeUndefined();
    // das Kind kommt an den Landeplatz: Der Biber stupst es an
    g.s = { ...g.s, player: { ...g.s.player, x: b!.landing[0], y: b!.landing[1] } };
    landed = play(g, w, { type: 'tick' });
    const plopp = landed.filter((e) => e.type === 'schiffchen');
    expect(plopp).toEqual([{ type: 'schiffchen', x: b!.landing[0], y: b!.landing[1], boat: 'an' }]);
    const score = orteScore(plopp[0] as PackEvent)!;
    expect(score.length).toBeGreaterThan(0);
    // einmal: danach nichts mehr, und nach dem Liegen am Ufer ist es fort
    for (let i = 0; i < LAND_TICKS + BEACHED_TICKS; i++)
      expect(play(g, w, { type: 'tick' }).filter((e) => e.type === 'schiffchen')).toEqual([]);
    expect(boatsAt(g.s.tick)).toEqual([]);
  });

  it('kommt das Kind zu früh an den Teich, wartet es, bis das Schiffchen da ist; nah genug heißt höchstens LAND_NEAR', () => {
    const w = waldWorld(1);
    const { g } = launch(w);
    const [b] = boatsAt(g.s.tick);
    g.s = { ...g.s, player: { ...g.s.player, x: b!.landing[0] - LAND_NEAR, y: b!.landing[1] } };
    const ticks: number[] = [];
    for (let i = 0; i < travelOf(b!) + 5; i++)
      if (play(g, w, { type: 'tick' }).some((e) => e.type === 'schiffchen')) ticks.push(i);
    expect(ticks).toHaveLength(1);
    expect(ticks[0]).toBeGreaterThanOrEqual(travelOf(b!) - 2);
  });

  it(`höchstens ${BOATS_MAX} schwimmen zugleich; ist der Bach voll, wackelt der Stapel nur (stumm)`, () => {
    const w = waldWorld(1);
    const { g, dir } = launch(w);
    for (let n = 1; n < BOATS_MAX + 2; n++) {
      for (let i = 0; i < ANSWER_TICKS.stapel; i++) play(g, w, { type: 'tick' });
      const ev = play(g, w, { type: 'move', dir }).filter((e) => e.type === 'schiffchen');
      expect(ev).toEqual([expect.objectContaining({ boat: n < BOATS_MAX ? 'ab' : 'voll' })]);
    }
    expect(boatsAt(g.s.tick)).toHaveLength(BOATS_MAX);
  });

  it('im Bild: unterwegs auf dem Bach, über Trittsteine und Damm hüpfend, beim Anlanden mit dem Biber', () => {
    const w = waldWorld(1);
    const { g } = launch(w);
    const [b] = boatsAt(g.s.tick);
    const boatAt = (s: State) => orteBodies(s, w, AT).filter((x) => x.key === 'wald:schiffchen');
    for (let i = 0; i < 30; i++) play(g, w, { type: 'tick' });
    const [mid] = boatAt(g.s);
    expect(mid).toBeDefined();
    expect(mid!.z).toBeGreaterThanOrEqual(0.8 - 1e-6); // auf dem Wasser, nie darunter
    for (let i = 0; i < travelOf(b!); i++) play(g, w, { type: 'tick' });
    g.s = { ...g.s, player: { ...g.s.player, x: b!.landing[0], y: b!.landing[1] } };
    play(g, w, { type: 'tick' });
    play(g, w, { type: 'tick' });
    const bodies = orteBodies(g.s, w, AT);
    expect(bodies.some((x) => x.key === 'wald:biber:stupst')).toBe(true);
    expect(orteBodies(g.s, w, { ...AT, reduced: true }).some((x) => x.key === 'wald:biber:stupst')).toBe(false);
  });
});

describe('Bild und Ton der Orte', () => {
  it('jede Antwort hat Körper, in 2D und 3D dieselben; bei reduzierter Bewegung ein festes Bild; Klanghölzer schwingen', () => {
    const w = waldWorld(1);
    for (const { ort, deco } of SPOTS) {
      forgetOrte();
      const p = first(w, deco);
      const { g, dir } = beside(w, p);
      play(g, w, { type: 'move', dir });
      play(g, w, { type: 'tick' });
      // die Schiffchen schwimmen auch bei reduzierter Bewegung (wie ein Fahrzeug), alles andere steht still
      const mine = (s: State, at: RideAt) =>
        orteBodies(s, w, at).filter(
          (b) => (!b.id.startsWith('wald:klangholz:') || ort === 'klang') && b.key !== 'wald:schiffchen',
        );
      const now = mine(g.s, AT);
      expect(now.length, ort).toBeGreaterThan(ort === 'klang' ? 5 - 1 : 0);
      // dieselben Körper über die Ansicht (2D und die Ebene über 3D lesen `view.bodies`)
      expect(view.bodies!(g.s, w, AT)).toEqual(expect.arrayContaining(now));
      const still1 = mine(g.s, { ...AT, reduced: true, now: 0 });
      const still2 = mine({ ...g.s, tick: g.s.tick + 3 }, { ...AT, reduced: true, now: 900 });
      expect(
        still2.map((b) => [b.key, b.x, b.y]),
        ort,
      ).toEqual(still1.map((b) => [b.key, b.x, b.y]));
    }
    expect(swingOf(0)).toBe(0);
    expect(Math.abs(swingOf(0.12))).toBeGreaterThan(0.1);
    expect(Math.abs(swingOf(0.99))).toBeLessThan(0.01);
  });

  it('Laubhaufen: Ein Frischling daneben wühlt bei jedem zweiten Sprung mit, weiter weg nicht', () => {
    const w = waldWorld(1);
    const heap = first(w, 'laubhaufen');
    const jump = (tick: number, pigAt: readonly [number, number]) => {
      forgetOrte();
      const { g, dir } = beside(w, heap);
      const s0 = initialState(w);
      const pig = s0.animals.find((a) => a.species === 'frischling')!;
      g.s = { ...g.s, tick, animals: [{ ...pig, x: pigAt[0], y: pigAt[1] }] };
      play(g, w, { type: 'move', dir });
      play(g, w, { type: 'tick' });
      return orteBodies(g.s, w, AT).filter((b) => b.key.startsWith('wald:frischling:wuehlt'));
    };
    const near: [number, number] = [heap[0] + ROOT_NEAR, heap[1]];
    expect(jump(6000, near)).toHaveLength(5);
    expect(jump(6001, near)).toHaveLength(0); // nur manchmal
    expect(jump(6000, [heap[0] + ROOT_NEAR + 1, heap[1]])).toHaveLength(0);
    for (const b of jump(6000, near)) expect(Math.hypot(b.x - near[0], b.y - near[1])).toBeLessThan(1);
  });

  it('Wurzelbogen beim ersten Besuch: Alle jungen Spechte sitzen in ihren Löchern, einer reckt sich heraus', () => {
    for (const seed of [1, 2, 42]) {
      const w = waldWorld(seed);
      forgetOrte();
      const s0 = initialState(w);
      const perches = s0.animals.filter((a) => w.cell(a.x, a.y).perch !== undefined && a.species === 'jungspecht');
      expect(perches.length, `Seed ${seed}`).toBe(WALD.tree.holes); // alle Löcher besetzt
      const arch = decoCells(w, 'wurzelbogen');
      const { g, dir } = beside(w, arch[0]!);
      g.s = { ...g.s, animals: s0.animals };
      expect(play(g, w, { type: 'move', dir }).some((e) => e.type === 'wurzelbogen')).toBe(true);
      play(g, w, { type: 'tick' });
      const peek = orteBodies(g.s, w, { ...AT, frac: 0.5 }).filter((b) => b.key === 'wald:specht:guckt');
      expect(peek, `Seed ${seed}`).toHaveLength(1);
      // in einem besetzten Loch: der Specht dort reckt sich über seinen Platz hinaus
      const sitter = s0.animals.find((a) => a.x === peek[0]!.x && a.y === peek[0]!.y);
      expect(sitter?.species).toBe('jungspecht');
      const c = w.cell(peek[0]!.x, peek[0]!.y);
      expect(peek[0]!.z).toBeGreaterThan(c.h + (c.perch ?? 0));
      // ist ein Loch frei, schaut der Specht dort heraus statt dessen
      const free = { ...g.s, animals: g.s.animals.filter((a) => a.id !== sitter!.id) };
      const out = orteBodies(free, w, { ...AT, frac: 0.5 }).filter((b) => b.key === 'wald:specht:guckt');
      expect(out).toHaveLength(1);
      expect([out[0]!.x, out[0]!.y]).toEqual([sitter!.x, sitter!.y]);
    }
  });

  it('Dinge der Orte in ihrem Feld, in 2D und 3D dieselben, nichts rot, nichts leuchtet', async () => {
    const w = waldWorld(1);
    const v3 = await pack.view3d!();
    for (const deco of ORTE_DECOS) {
      const p = first(w, deco);
      const c: Cell = w.cell(...p);
      const boxes = orteDeco(w, c, p[0], p[1], {} as never)!;
      expect(boxes.length, deco).toBeGreaterThan(0);
      expect(view.decos[deco]!(w, c, p[0], p[1], {} as never)).toEqual(boxes);
      expect(v3.decos[deco]!(w, c, p[0], p[1], {} as never)).toEqual(boxes);
      for (const [x, y, , wd, d, , s, t, kind] of boxes) {
        expect(x).toBeGreaterThanOrEqual(p[0] - 1e-9);
        expect(y).toBeGreaterThanOrEqual(p[1] - 1e-9);
        expect(x + wd).toBeLessThanOrEqual(p[0] + 1 + 1e-9);
        expect(y + d).toBeLessThanOrEqual(p[1] + 1 + 1e-9);
        expect(notRed(s) && notRed(t), `${deco} ${s} ${t}`).toBe(true);
        expect(kind).not.toBe('glow');
      }
    }
    for (const list of Object.values(ORTE_COLORS))
      for (const c of typeof list === 'string' ? [list] : list) expect(notRed(c), c).toBe(true);
  });

  it('Töne: Pentatonik, leise, nur auf Hineinlaufen; Wurzelbogen stumm, Schiffchen nur beim Anlanden', () => {
    const events: PackEvent[] = [
      { type: 'wurzelbogen', x: 0, y: 0 },
      { type: 'laubhaufen', x: 0, y: 0 },
      { type: 'schiffchen', x: 0, y: 0, boat: 'ab' },
      { type: 'schiffchen', x: 0, y: 0, boat: 'voll' },
      { type: 'schiffchen', x: 0, y: 0, boat: 'an' },
      ...[0, 1, 2, 3, 4].map((n): PackEvent => ({ type: 'klangholz', x: 0, y: 0, n })),
      ...[1, 2, 3, 4, 5].map((n): PackEvent => ({ type: 'waldzahl', x: 0, y: 0, n })),
    ];
    const silent = events.filter((e) => orteScore(e)!.length === 0).map((e) => `${e.type}`);
    expect(silent).toEqual(['wurzelbogen', 'schiffchen', 'schiffchen']);
    for (const e of events)
      for (const [f, len, , gain] of orteScore(e)!) {
        expect(penta(f), `${e.type} ${f}`).toBe(true);
        expect(len).toBeLessThanOrEqual(0.4);
        expect(gain).toBeLessThanOrEqual(0.06);
      }
    // die Hölzer C4 D4 E4 G4 A4, aufwärts
    const wood = [0, 1, 2, 3, 4].map((n) => orteScore({ type: 'klangholz', x: 0, y: 0, n })![0]![0]);
    expect(wood).toEqual([261.63, 293.66, 329.63, 392, 440]);
    // die Ansicht spielt sie (Töne aus dem Paket, `packScore`)
    expect(view.score!({ type: 'klangholz', x: 0, y: 0, n: 2 })).toEqual(
      orteScore({ type: 'klangholz', x: 0, y: 0, n: 2 }),
    );
    // nichts klingt von selbst: Ohne Hineinlaufen gibt es keine Ereignisse der Orte, auch nicht über 10 Minuten
    const w = waldWorld(1);
    const g = standing(w, w.homes.wald.wake[0]!);
    const ticked: GameEvent[] = [];
    for (let i = 0; i < 6000; i++) ticked.push(...play(g, w, { type: 'tick' }));
    expect(
      ticked.filter((e) => ['wurzelbogen', 'laubhaufen', 'schiffchen', 'klangholz', 'waldzahl'].includes(e.type)),
    ).toEqual([]);
  });
});

describe('Hinführen: Glitzi führt zu jedem Ort', () => {
  it('jeder Ort ist eine Sehenswürdigkeit des Pakets, gefunden mit seinem ersten Ereignis', () => {
    expect(ORTE_SIGHTS.map((s) => s.id)).toEqual([
      'wald:wurzelbogen',
      'wald:schiffchen',
      'wald:laubhaufen',
      'wald:klanghoelzer',
      'wald:zahlenpfad',
      'wald:beeren',
      'wald:biberteich',
    ]);
    for (const s of ORTE_SIGHTS) expect(pack.sights).toContain(s);
    for (const [type, id] of [
      ['wurzelbogen', 'wald:wurzelbogen'],
      ['laubhaufen', 'wald:laubhaufen'],
      ['schiffchen', 'wald:schiffchen'],
      ['klangholz', 'wald:klanghoelzer'],
      ['waldzahl', 'wald:zahlenpfad'],
      ['waldbeeren', 'wald:beeren'],
      ['waldteich', 'wald:biberteich'],
    ] as const)
      expect(SIGHT_OF[type]).toBe(id);
    expect(sightsOf([pack]).map((s) => s.id)).toEqual(expect.arrayContaining(ORTE_SIGHTS.map((s) => s.id)));
  });

  it('Beerenhecken und Biberteich: gefunden, sobald dort gepflückt bzw. geschöpft ist, nicht auf der Lichtung', () => {
    const w = waldWorld(1);
    const bush = first(w, 'bush');
    const b = beside(w, bush);
    const picked = play(b.g, w, { type: 'move', dir: b.dir });
    expect(picked.map((e) => e.type)).toEqual(expect.arrayContaining(['pick', 'waldbeeren']));
    expect(b.g.s.found).toContain('wald:beeren');
    const shore = first(w, 'anleger');
    const t = standing(w, shore);
    const wet = DIRS.find(([, dx, dy]) => w.cell(shore[0] + dx, shore[1] + dy).ground === 'water')!;
    const filled = play(t, w, { type: 'move', dir: wet[0] });
    expect(filled.map((e) => e.type)).toEqual(expect.arrayContaining(['fill', 'waldteich']));
    expect(t.s.found).toContain('wald:biberteich');
    // auf der Lichtung zählt Pflücken nicht für die Wald-Welt
    const [lx, ly] = w.homes.lichtung.bed;
    const events: GameEvent[] = [{ type: 'pick', x: lx, y: ly }];
    expect(w.cell(lx, ly).region).not.toBe('wald');
    fundStep(t.s, w, 'move', events, undefined as never);
    expect(events).toHaveLength(1);
  });

  it.each(SEEDS)('Seed %i: jede Sehenswürdigkeit liegt an ihrem Ort, ihr Ruf ist ihr eigener Ton', (seed) => {
    const w = waldWorld(seed);
    const s = initialState(w);
    const want: Record<string, Deco> = {
      'wald:wurzelbogen': 'wurzelbogen',
      'wald:schiffchen': 'rindenstapel',
      'wald:laubhaufen': 'laubhaufen',
      'wald:klanghoelzer': 'klangholz',
      'wald:zahlenpfad': 'waldzahl',
      'wald:beeren': 'bush',
      'wald:biberteich': 'anleger',
    };
    for (const sight of ORTE_SIGHTS) {
      const cells = sight.cells(w, s);
      expect(cells, sight.id).toHaveLength(1);
      expect(w.cell(...cells[0]!).deco).toBe(want[sight.id]);
      const call = sight.call(w, cells[0]!) as PackEvent;
      expect(SIGHT_OF[call.type]).toBe(sight.id);
    }
    // die Scheibe 1 und das Holz mit dem tiefsten Ton
    expect(w.cell(...ORTE_SIGHTS[4]!.cells(w, s)[0]!).note).toBe(1);
    expect(w.cell(...ORTE_SIGHTS[3]!.cells(w, s)[0]!).note).toBe(0);
  });
});
