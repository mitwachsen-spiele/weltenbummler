// Orte der Wüstenwelt, die antworten (#217 Aufgabe 5; Tests wie bei den Orten der Wald-Welt): Grundriss (jeder Ort an
// seinem Platz, fest oder begehbar, Lieblingsorte frei), gebaut in den Seeds der Stichprobe (jeder Ort da und vom
// Zeltbett erreichbar), **kein stummer Platz** (jeder Ort antwortet beim Hineinlaufen oder Antippen, begehbare läuft die
// Figur hinein; jedes Ding der Wüste antwortet oder steht mit Grund in der Kulisse; jeder Ort des Grundrisses antwortet,
// das Spurenfeld mit Fußspuren im Sand), einmal je Mal, Klangkrüge mit Ton
// und Farbe des Chamäleons, singende Düne höchstens alle 30 s und nie im Takt, Kakteengarten (gießen, Blüte bis zum
// Abend), Echo, Sandburg (gespeichert), Erdmännchenbau (Pfiffe je Tag), schlafende Tür, Gefundenes aus den Handgriffen,
// Hinführen, Töne (Pentatonik, leise, höchstens einer je Antwort, Liste im Plan), 10 Minuten Stille, Bild (Körper in 2D
// und 3D dieselben, still bei reduzierter Bewegung, Dinge im Feld, kein Rot, kein Gold).
// Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`); die Welt des Kindes prüft mitwachsen-sand-live.test.ts.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { SAND, SAND_COLORS, type SandPlace } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { CHAMAELEON_TINTS } from '../../../../data/games/worlds/sand/mitwachsen-sand-models';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { fruitPicked } from '../../mitwachsen-apfel-zeit';
import { addModels } from '../../mitwachsen-packs';
import type { Cell } from '../../mitwachsen-cell';
import { FootPrints } from '../../mitwachsen-footprints';
import type { PackEvent, SandOrt } from '../../mitwachsen-pack-types';
import type { RideAt } from '../../mitwachsen-ride-view';
import type { SkyScene } from '../../mitwachsen-sky';
import { tintOf } from '../../mitwachsen-roost';
import { SANDORT_SIGHT, cellsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { SAND_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { DOOR_NOTE, DUNE_NOTE, sandPlan, walkable, type placeSand } from './mitwachsen-sand';
import {
  ANSWER_TICKS,
  DOOR_HUMS,
  HUM_GAP,
  ORTE_SIGHTS,
  TINT_HOLD,
  TOWERS,
  WHISTLES,
  WHISTLE_GAP,
  answering,
  forgetOrte,
  towersOf,
} from './mitwachsen-sand-orte';
import { ORTE_DECOS, orteDeco } from './mitwachsen-sand-orte-look';
import { KRUG, orteBodies, orteScore } from './mitwachsen-sand-orte-bild';
import { SPUR_RGB, sandPrints, soft } from './mitwachsen-sand-spuren';
import { forgetBuddel } from './mitwachsen-sand-buddel';
import { pack } from '.';

/** Die Welt aus Seed 1 mit dem Paket der Wüste (erst nach dem Schalter gebaut) */
let W: World;
beforeAll(() => {
  tryLive('sand');
  W = sandWorld(1);
  addModels(pack.models, pack.roosts, {}, pack.outlines, pack.curls, pack.tints); // wie im Spiel, wenn das Paket ankommt
});
afterAll(() => tryLive('sand', false));
beforeEach(() => {
  forgetOrte();
  forgetBuddel(); // die Buddelstelle beginnt jedes Mal frei (im tiefen Lauf teilen sich Dateien die Module)
});

/** Seeds 1–20 im tiefen Lauf (alle Lagen der Wüste), sonst die üblichen; dazu ein Seed neben dem Gang mit schmalem Steg */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 140])];
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const plan = sandPlan();
const planAt = (u: number, v: number) => plan.get(`${u},${v}`);

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [SAND_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const orte = (events: readonly GameEvent[]) =>
  events.filter((e): e is Extract<PackEvent, { type: 'sandort' }> => e.type === 'sandort');

/** Wach mitten am Tag in der Wüste, die Figur neben dem Zeltbett, ohne Tiere im Weg */
function awake(w: World, more: Partial<State> = {}): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.sand.bed;
  return {
    ...s0,
    animals: [],
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    dayStart: 4000,
    player: { x, y: y + 1, dir: 's' },
    ...more,
  };
}

/** Ein Feld ohne Ding; der Absatz der Treppe in der Türnische (Aufgabe 11c) ist eine flache Stufe, kein Ding */
const plain = (c: Cell) => !c.deco || c.deco === 'pyramidentreppe';

/** Ein Feld neben `p`, auf dem man steht (ohne Ding, nicht `not`), und die Richtung von dort zu `p` */
function besideOf(w: World, p: Point, ok: (c: Cell) => boolean = () => true): [Point, Dir] {
  for (const [d, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const from: Point = [p[0] - dx, p[1] - dy];
    const c = w.cell(...from);
    if (standHeight(w, [], ...from) !== null && plain(c) && ok(c)) return [from, d];
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Hinstellen neben `p` und hineinlaufen (bzw. antippen: das Antippen läuft hin und hinein) */
function into(s: State, w: World, p: Point, ok?: (c: Cell) => boolean): Run {
  const [from, dir] = besideOf(w, p, ok);
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
}

/** Die Felder der Wüste mit diesem Ding, vom Zeltbett aus */
const thingsOf = (w: World, is: (c: Cell) => boolean, name: string) => cellsOf(w, 'sand', `test:${name}`, is);
const decoOf = (w: World, deco: Cell['deco']) => thingsOf(w, (c) => c.deco === deco, `deco:${deco}`);

const ridgeOf = (w: World) => thingsOf(w, (c) => !c.deco && c.note === DUNE_NOTE.kamm, 'kamm');
const summitOf = (w: World) => thingsOf(w, (c) => !c.deco && c.note === DUNE_NOTE.gipfel, 'gipfel');
const doorOf = (w: World) => thingsOf(w, (c) => c.deco === 'pyramide' && c.note === DOOR_NOTE, 'tuer');

/** Ein Feld von `cells`, das ein Nachbarfeld hat, auf dem man steht und das `ok` erfüllt */
const withSide = (w: World, cells: readonly Point[], ok: (c: Cell) => boolean) =>
  cells.find((p) => {
    try {
      besideOf(w, p, ok);
      return true;
    } catch {
      return false;
    }
  })!;

const red = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light].map((g) => g.toLowerCase());
const colorsOf = (boxes: readonly Box[]) => [...new Set(boxes.flatMap((b) => [b[6], b[7]]))];

/** Bild um `cam` zur Zeit `now` (für die Fußspuren): alles erkundet, Windstille */
const sceneAt = (now: number, cam: Point): SkyScene => ({
  width: 800,
  height: 600,
  zoom: 1,
  now,
  cam: { x: cam[0], y: cam[1] },
  reduced: false,
  mood: { id: 'sand', strength: 1 },
  wind: 0,
  weather: { cloud: 0, rain: 0, rainbow: 0, snow: 0, wind: 0, gust: 0, sparkle: 0 },
  aurora: 0,
  explored: () => true,
});

describe('Orte der Wüste: Grundriss', () => {
  it('Klangkrüge, Sandburg, Kakteengarten, Erdmännchenbau: fest, in ihren Orten; die Halte begehbar mit Bohle', () => {
    expect(SAND.orte.kruege.map((p) => planAt(...p)?.kind)).toEqual(['jug', 'jug', 'jug', 'jug', 'jug']);
    expect(SAND.orte.kruege.map((p) => planAt(...p)?.note)).toEqual([0, 1, 2, 3, 4]);
    expect(planAt(...SAND.orte.burg)?.kind).toBe('castle');
    expect(SAND.orte.garten.map((p) => planAt(...p)?.kind)).toEqual(['garden', 'garden', 'garden', 'garden']);
    expect(planAt(...SAND.orte.bau)?.kind).toBe('burrow');
    const inPlace = (p: Point, place: keyof typeof SAND.places, slack: number) =>
      Math.hypot(p[0] - SAND.places[place].at[0], p[1] - SAND.places[place].at[1]) <= SAND.places[place].r + slack;
    expect(SAND.orte.kruege.every((p) => inPlace(p, 'kruege', 2))).toBe(true);
    expect(inPlace(SAND.orte.burg, 'sandburg', 0)).toBe(true);
    expect(SAND.orte.garten.every((p) => inPlace(p, 'kakteengarten', 0))).toBe(true);
    expect(inPlace(SAND.orte.bau, 'erdmaennchen', 0)).toBe(true);
    const halts = Object.values(SAND.stops).map((p) => planAt(...p)!);
    expect(halts.map((c) => c.halt)).toEqual([0, 1, 2]);
    expect(halts.every((c) => walkable(c) && c.keep)).toBe(true);
  });

  it('die Lieblingsorte von Chamäleon und Springmaus bleiben frei, jeder Ort hat ringsum Platz zum Gehen', () => {
    // (der Klippschliefer wohnt neben dem Felsen, `near`: sein Platz ist der Fels selbst)
    for (const a of SAND.animals) if (!('near' in a)) expect(walkable(planAt(...a.at)), a.species).toBe(true);
    const solid = [...SAND.orte.kruege, SAND.orte.burg, ...SAND.orte.garten, SAND.orte.bau];
    for (const [u, v] of solid) {
      const free = Object.values(DIRS).filter(([du, dv]) => walkable(planAt(u + du, v + dv)));
      expect(free.length, `${u},${v}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('Kamm der singenden Düne, Gipfel der großen Düne und die Tür hinter der Türnische tragen ihre Note', () => {
    const cells = [...plan.values()];
    const kamm = cells.filter((c) => c.note === DUNE_NOTE.kamm && c.kind === 'dune');
    const gipfel = cells.filter((c) => c.note === DUNE_NOTE.gipfel && c.kind === 'dune');
    expect(kamm.length).toBeGreaterThan(20); // ein langer Kamm
    expect(gipfel.length).toBeGreaterThanOrEqual(5);
    expect(gipfel.every((c) => Math.hypot(c.u - SAND.dunes[0].at[0], c.v - SAND.dunes[0].at[1]) < 5)).toBe(true);
    const door = cells.filter((c) => c.kind === 'pyramid' && c.note === DOOR_NOTE);
    expect(door.length).toBe(SAND.door.x1 - SAND.door.x0 + 1);
    for (const d of door) expect(planAt(d.u, d.v - 1)?.door).toBe(true); // gleich hinter der Türnische
  });
});

describe.each(SEEDS)('Orte der Wüste gebaut, Seed %i', (seed) => {
  it('jeder Ort ist da, fest oder begehbar, und vom Zeltbett erreichbar', () => {
    const w = sandWorld(seed);
    const reach = new Set(reachable(w, [], w.homes.sand.wake[0]!).map(key));
    const near = (p: Point) => Object.values(DIRS).some(([dx, dy]) => reach.has(key([p[0] + dx, p[1] + dy])));
    const bad: string[] = [];
    const want: [string, readonly Point[], number][] = [
      ['klangkrug', decoOf(w, 'klangkrug'), 5],
      ['sandburg', decoOf(w, 'sandburg'), 1],
      ['gartenkaktus', decoOf(w, 'gartenkaktus'), 4],
      ['erdbau', decoOf(w, 'erdbau'), 1],
      ['dattelhalt', decoOf(w, 'dattelhalt'), 3],
      ['kamm', ridgeOf(w), 20],
      ['gipfel', summitOf(w), 5],
      ['tuer', doorOf(w), 2],
    ];
    for (const [name, cells, n] of want) {
      if (cells.length < n) bad.push(`${name}: ${cells.length} statt ${n}`);
      for (const p of cells) if (!near(p) && !reach.has(key(p))) bad.push(`${name} ${key(p)} nicht erreichbar`);
    }
    for (const p of decoOf(w, 'dattelhalt')) if (!reach.has(key(p))) bad.push(`Halt ${key(p)} nicht begehbar`);
    expect(bad, `Seed ${seed}`).toEqual([]);
  });
});

/** Jedes Ding der Wüste, das nicht selbst antwortet, mit seinem Grund */
const KULISSE: Partial<Record<NonNullable<Cell['deco']>, string>> = {
  sandberg: 'Rand: Sand rieselt mit „schhh“ (mitwachsen-edge.ts)',
  pyramide: 'Wahrzeichen; die Tür hinter der Türnische antwortet (im Sturm schiebt der Wind zurück, Aufgabe 11)',
  zelt: 'Zeltstange des Zuhauses, wie Bett und Tröge',
  bed: 'schlafen',
  // die Dünenrutsche (Aufgabe 6) antwortet über die Fahr-Engine (mitwachsen-sand-rutsche.test.ts)
  duenenrutsche: 'Dünenrutsche: oben steigt man in die Schale, unten stupst man die Rinne an (Hüpfer und Herz)',
  duenenkissen: 'Sandkissen am Fuß der Rutsche: darauf treten lässt still Sand stieben',
  duenenstufe: 'Treppe aus Sandsteinplatten hinauf zur Rutsche: man steigt darüber, oben lockt die Schale',
  // Pyramidenplatte und Eingang (Aufgabe 11c): die Antwort der Platte ist das Bild (mitwachsen-sand-eingang.test.ts)
  pyramidenplatte: 'goldene Platte: die Kamera dreht zum Eingang, die drei Katzen drehen die Köpfe her und blinzeln',
  pyramidentreppe: 'flache Stufen hinauf zur Tür: man steigt darüber, oben antwortet die Tür',
  katzensockel: 'Sockel einer Pharaonenkatze: sie schaut von der Platte aus her (nur Bild)',
  // die festen Gruppen (#336 R2): nur zum Anschauen, sie rufen nicht (mitwachsen-sand-gruppen.test.ts)
  akazie:
    'Schirmakazie: Wegzeichen, Schatten für Oryx und Strauß, die dort ruhen; die Krone scheint über der Figur durch',
  sandsaeule: 'umgefallene Säule mit eigener Hieroglyphe; daneben sitzt gern ein Klippschliefer',
  saeulenkaktus: 'schlanker Säulenkaktus ohne Stacheln, zum Anschauen',
  rundstein: 'runder Stein neben dem Wüstengras, zum Anschauen',
  wuestengras: 'Wüstengras: man läuft hinein, es wiegt sich (nur Bild)',
};

describe('kein stummer Platz', () => {
  /** Ein Ort antwortet: ein Ereignis `sandort` (oder ein Handgriff), kein sanftes Anstoßen */
  const answers = (r: Run, ort?: string) =>
    (ort ? orte(r.events).some((e) => e.ort === ort) : orte(r.events).length > 0) &&
    !r.events.some((e) => e.type === 'bump');

  it('jeder feste Ort antwortet beim Hineinlaufen oder Antippen, die Figur bleibt stehen', () => {
    const s = awake(W);
    const cases: [string, Point, State][] = [
      ['krug', decoOf(W, 'klangkrug')[0]!, s],
      ['burg', decoOf(W, 'sandburg')[0]!, s],
      ['garten', decoOf(W, 'gartenkaktus')[0]!, s],
      ['bau', decoOf(W, 'erdbau')[0]!, s],
      ['echo', withSide(W, decoOf(W, 'sandfels'), () => true), s],
      ['fackel', withSide(W, decoOf(W, 'feuerschale'), () => true), s], // Glitzi pustet sie an (Aufgabe 11)
      ['tuer', doorOf(W)[0]!, { ...s, packs: { ...s.packs, sand: { fackeln: [0, 1, 2, 3, 4, 5] } } }], // Sturm fort
      ['rad', decoOf(W, 'brunnen')[0]!, { ...s, bucket: true }],
      [
        'wasser',
        withSide(
          W,
          thingsOf(W, (c) => c.ground === 'water', 'wasser'),
          () => true,
        ),
        { ...s, bucket: true },
      ],
    ];
    const palm = decoOf(W, 'dattelpalme')[0]!;
    const cactus = decoOf(W, 'kaktusfeige')[0]!;
    cases.push(['palme', palm, { ...s, packs: fruitPicked(s.packs, ...palm) }]);
    cases.push(['kaktus', cactus, { ...s, packs: fruitPicked(s.packs, ...cactus) }]);
    cases.push(['trog', decoOf(W, 'oasentrog')[0]!, s], ['becken', decoOf(W, 'oasenbecken')[0]!, s]); // leere Hände
    for (const [ort, p, s0] of cases) {
      forgetOrte();
      const r = into(s0, W, p);
      expect(answers(r, ort), ort).toBe(true);
      expect([r.s.player.x, r.s.player.y], ort).not.toEqual(p);
    }
  });

  it('auf begehbare Orte läuft die Figur hinein: Halt, Kamm der singenden Düne, Gipfel, Düne, Buddelstelle', () => {
    const s = awake(W);
    const halt = decoOf(W, 'dattelhalt')[0]!;
    const kamm = withSide(W, ridgeOf(W), (c) => c.note !== DUNE_NOTE.kamm);
    const gipfel = withSide(W, summitOf(W), (c) => c.note !== DUNE_NOTE.gipfel);
    const dune = withSide(
      W,
      thingsOf(W, (c) => !c.deco && c.h === SAND.floor + 1 && c.note === undefined, 'duene'),
      (c) => c.h === SAND.floor,
    );
    for (const [ort, p, ok] of [
      ['halt', halt, undefined],
      ['duene', kamm, (c: Cell) => c.note !== DUNE_NOTE.kamm],
      ['gipfel', gipfel, (c: Cell) => c.note !== DUNE_NOTE.gipfel],
      ['puff', dune, (c: Cell) => c.h === SAND.floor],
      ['buddeln', decoOf(W, 'buddelstelle')[0]!, undefined], // Buddelstelle (Aufgabe 11b): die Figur buddelt
    ] as const) {
      forgetOrte();
      const r = into(s, W, p, ok);
      expect(answers(r, ort), ort).toBe(true);
      expect([r.s.player.x, r.s.player.y], ort).toEqual(p);
    }
  });

  it('jedes Ding der Wüste antwortet selbst oder steht mit Grund in der Kulisse', () => {
    const own = new Set<Cell['deco']>([
      ...ORTE_DECOS,
      'sandfels',
      'feuerschale',
      'brunnen',
      'dattelpalme',
      'kaktusfeige',
      'oasentrog',
      'oasenbecken',
      'buddelstelle', // die Figur buddelt, ein Fund kommt heraus (Aufgabe 11b, mitwachsen-sand-buddel.test.ts)
    ]);
    const all = new Set(thingsOf(W, (c) => !!c.deco, 'alle').map((p) => W.cell(...p).deco));
    const mute = [...all].filter((d) => !own.has(d) && !(d! in KULISSE));
    expect(mute).toEqual([]);
    for (const reason of Object.values(KULISSE)) expect(reason.length).toBeGreaterThan(4);
  });

  it('jeder Ort des Grundrisses (`SAND.places`) antwortet beim Hineinlaufen oder Antippen, das Spurenfeld mit Spuren', () => {
    // je Ort, womit er antwortet: Ereignisse `sandort` oder Fußspuren im Sand (`spuren`, nur Bild)
    const WANT: Record<SandPlace, readonly SandOrt[] | 'spuren'> = {
      oase: ['rad', 'schoepfen', 'datteln', 'feigen', 'palme', 'kaktus', 'trog', 'becken'],
      wasserloch: ['wasser'],
      spurenfeld: 'spuren',
      kakteengarten: ['garten', 'bluete'],
      duenenkamm: ['gipfel', 'puff'],
      singende: ['duene'],
      felsen: ['echo'],
      kruege: ['krug'],
      sandburg: ['burg'],
      erdmaennchen: ['bau'],
    };
    const { at } = kesselPlace(1, SAND_PACK) as ReturnType<typeof placeSand>;
    const s = awake(W);
    const silent: string[] = [];
    for (const [name, place] of Object.entries(SAND.places) as [SandPlace, { at: Point; r: number }][]) {
      const cells = [...plan.values()]
        .map((c) => ({ c, d: Math.hypot(c.u - place.at[0], c.v - place.at[1]) }))
        .filter(({ d }) => d <= place.r)
        .sort((p, q) => p.d - q.d)
        .map(({ c }) => at(c.u, c.v));
      const want = WANT[name];
      if (want === 'spuren') {
        // über das Feld laufen: hinter der Figur bleibt ein Abdruck im Sand (still, nur Bild)
        const [a, b] = cells.flatMap((p) => {
          const q: Point = [p[0] + 1, p[1]];
          return soft(W.cell(...p)) && soft(W.cell(...q)) ? [[p, q] as const] : [];
        })[0]!;
        const prints = new FootPrints(sandPrints.spec);
        prints.step(W, { ...s, player: { ...s.player, x: a[0], y: a[1] } }, sceneAt(0, a));
        prints.step(W, { ...s, player: { ...s.player, x: b[0], y: b[1] } }, sceneAt(100, a));
        if (!prints.seen.some(([p]) => p.x === a[0] && p.y === a[1])) silent.push(`${name}: keine Spur`);
        const sandy = cells.filter((p) => soft(W.cell(...p))).length;
        if (sandy < cells.length * 0.8) silent.push(`${name}: nur ${sandy} von ${cells.length} Feldern nehmen Spuren`);
        continue;
      }
      const heard = cells.some((p) =>
        [s, { ...s, bucket: true }].some((s0) =>
          (Object.entries(DIRS) as [Dir, readonly [number, number]][]).some(([dir, [dx, dy]]) => {
            const from: Point = [p[0] - dx, p[1] - dy];
            if (standHeight(W, [], ...from) === null || W.cell(...from).deco) return false;
            forgetOrte();
            const r = run({ ...s0, player: { x: from[0], y: from[1], dir } }, W, [{ type: 'move', dir, fresh: true }]);
            return orte(r.events).some((e) => want.includes(e.ort));
          }),
        ),
      );
      if (!heard) silent.push(`${name}: stumm`);
    }
    expect(silent).toEqual([]);
  });

  it('Fußspuren im Sand: warmer Schatten aus den Farben der Wüste, kein Gold; Weg, Wasser und Feste nehmen keine', () => {
    expect(SPUR_RGB).toBe([1, 3, 5].map((i) => parseInt(SAND_COLORS.spur.slice(i, i + 2), 16)).join(','));
    expect(GOLDS).not.toContain(SAND_COLORS.spur.toLowerCase());
    const base = W.cell(...W.homes.sand.bed);
    expect(soft({ ...base, ground: 'sand', region: 'sand', solid: false, deco: null })).toBe(true);
    expect(soft({ ...base, ground: 'path', region: 'sand', solid: false, deco: null })).toBe(false);
    expect(soft({ ...base, ground: 'water', region: 'sand', solid: false, deco: null })).toBe(false);
    expect(soft({ ...base, ground: 'sand', region: 'border', solid: true, deco: 'sandberg' })).toBe(false);
    expect(soft({ ...base, ground: 'sand', region: 'lichtung', solid: false, deco: null })).toBe(false);
  });

  it('einmal je Mal: Solange ein Ort antwortet, antwortet er nicht noch einmal; danach wieder', () => {
    const jug = decoOf(W, 'klangkrug')[0]!;
    let s = awake(W);
    const first = into(s, W, jug);
    expect(orte(first.events)).toHaveLength(1);
    s = { ...first.s, tick: first.s.tick + 1 };
    expect(orte(into(s, W, jug).events)).toHaveLength(0);
    s = { ...s, tick: s.tick + ANSWER_TICKS.krug };
    expect(orte(into(s, W, jug).events)).toHaveLength(1);
  });
});

describe('Klangkrüge und Chamäleon', () => {
  it('jeder Krug sein Ton C4 D4 E4 G4 A4, Sand hüpft heraus', () => {
    const s = awake(W);
    const jugs = [...decoOf(W, 'klangkrug')].sort((p, q) => (W.cell(...p).note ?? 0) - (W.cell(...q).note ?? 0));
    jugs.forEach((p, n) => {
      forgetOrte();
      const [e] = orte(into(s, W, p).events);
      expect(e).toMatchObject({ ort: 'krug', n });
      expect(orteScore(e!)![0]![0]).toBe(KRUG[n]);
      const bodies = orteBodies({ ...s, sleeping: false }, W, { ...AT, now: 1 });
      expect(bodies.some((b) => b.id.startsWith(`sand:krug:${key(p)}`))).toBe(true);
    });
  });

  it('das Chamäleon in der Nähe nimmt die Farbe des Krugs an und wechselt danach wieder langsam', () => {
    const jug = decoOf(W, 'klangkrug').find((p) => W.cell(...p).note === 3)!;
    const [from] = besideOf(W, jug);
    const cham = { ...initialState(W).animals.find((a) => a.species === 'chamaeleon')! };
    const far = { ...cham, id: 'fern', x: jug[0] + 20, y: jug[1] };
    const s = awake(W, { animals: [{ ...cham, x: from[0] + 1, y: from[1] + 1, mode: 'wander' }, far] });
    const r = into(s, W, jug);
    const t = r.s.tick;
    expect(tintOf(cham, t)?.i).toBe(SAND_COLORS.krug[3]);
    expect(tintOf(cham, t)?.parts).toBe(CHAMAELEON_TINTS[SAND_COLORS.krug[3]]);
    expect(tintOf(cham, t + TINT_HOLD - 1)?.i).toBe(SAND_COLORS.krug[3]);
    expect(tintOf(far, t)?.i).toBe(tintOf(far, t)?.i); // ein Chamäleon weit weg wechselt weiter von selbst
    const later = [0, 20, 40, 60, 80].map((d) => tintOf(cham, t + TINT_HOLD + d)?.i);
    expect(new Set(later).size).toBeGreaterThan(1);
  });
});

describe('singende Düne', () => {
  it('summt höchstens alle 30 s (mit Streuung, nie im Takt), dazwischen tanzen die Körner still', () => {
    const kamm = withSide(W, ridgeOf(W), (c) => c.note !== DUNE_NOTE.kamm);
    const [from, dir] = besideOf(W, kamm, (c) => c.note !== DUNE_NOTE.kamm);
    const back: Dir = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
    let s = awake(W, { player: { x: from[0], y: from[1], dir } });
    const hums: number[] = [];
    let quiet = 0;
    for (let i = 0; i < 600; i++) {
      const r = run(s, W, [{ type: 'move', dir: i % 2 ? back : dir, fresh: true }, { type: 'tick' }, { type: 'tick' }]);
      for (const e of orte(r.events)) {
        if (e.ort !== 'duene') continue;
        if (e.n) hums.push(r.s.tick);
        else quiet++;
      }
      s = r.s;
    }
    expect(hums.length).toBeGreaterThanOrEqual(4);
    const gaps = hums.slice(1).map((t, i) => t - hums[i]!);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(HUM_GAP);
    expect(new Set(gaps).size).toBeGreaterThan(1); // kein fester Abstand
    expect(quiet).toBeGreaterThan(hums.length);
    expect(orteScore({ type: 'sandort', x: 0, y: 0, ort: 'duene', n: 0 })).toEqual([]);
  });
});

describe('Kakteengarten', () => {
  it('mit voller Kanne gießen: die Kanne ist leer, die Blüte geht auf und bleibt bis zum Abend', () => {
    const p = decoOf(W, 'gartenkaktus')[0]!;
    const s = awake(W, { bucket: true });
    const r = into(s, W, p);
    expect(r.s.bucket).toBe(false);
    expect(orte(r.events).map((e) => e.ort)).toEqual(['bluete']);
    const bloom = (st: State) =>
      orteBodies({ ...st, player: { x: p[0], y: p[1] + 2 } }, W, AT).find((b) => b.id === `sand:bluete:${key(p)}`);
    expect(bloom({ ...r.s, tick: r.s.tick + 3000 })?.key).toBe('sand:bluete:1');
    expect(bloom({ ...r.s, tick: r.s.tick + 3000, late: true })).toBeUndefined(); // am Abend wieder Knospe
    expect(bloom({ ...r.s, tick: r.s.tick + 3000, dayStart: r.s.tick + 10 })).toBeUndefined(); // neuer Tag
  });

  it('ohne Wasser nickt die Knospe still', () => {
    const p = decoOf(W, 'gartenkaktus')[1]!;
    const r = into(awake(W), W, p);
    const [e] = orte(r.events);
    expect(e?.ort).toBe('garten');
    expect(orteScore(e!)).toEqual([]);
    const near = (dt: number) =>
      orteBodies({ ...r.s, tick: r.s.tick + dt, player: { x: p[0], y: p[1] + 2 } }, W, { ...AT, frac: 0 }).find(
        (b) => b.id === `sand:knospe:${key(p)}`,
      );
    expect(near(3)!.x).not.toBe(p[0]);
    expect(near(ANSWER_TICKS.garten)!.x).toBe(p[0]);
  });
});

describe('Echo, Sandburg, Erdmännchenbau, Tür', () => {
  it('der Sandsteinfelsen gibt die letzte Note leise und etwas später zurück, sonst G4', () => {
    const rock = withSide(W, decoOf(W, 'sandfels'), () => true);
    const s = awake(W);
    const [e0] = orte(into(s, W, rock).events);
    expect(orteScore(e0!)![0]!.slice(0, 1)).toEqual([392]);
    const jug = decoOf(W, 'klangkrug').find((p) => W.cell(...p).note === 2)!;
    forgetOrte();
    const r = into(s, W, jug);
    const [e1] = orte(into({ ...r.s, tick: r.s.tick + 1 }, W, rock).events);
    const [f, , , gain, , delay] = orteScore(e1!)![0]!;
    expect(f).toBe(KRUG[2]);
    expect(gain).toBeLessThanOrEqual(0.025);
    expect(delay).toBeGreaterThan(0);
  });

  it('die Sandburg wächst um einen Turm, höchstens drei, gespeichert; voll klopft sie leiser', () => {
    const castle = decoOf(W, 'sandburg')[0]!;
    let s = awake(W);
    const ns: number[] = [];
    for (let i = 0; i < TOWERS + 1; i++) {
      const r = into(s, W, castle);
      ns.push(orte(r.events)[0]!.n ?? -1);
      s = { ...r.s, tick: r.s.tick + ANSWER_TICKS.burg };
    }
    expect(ns).toEqual([1, 2, 3, 0]);
    expect(towersOf(s.packs)).toBe(TOWERS);
    const [full, grew] = [
      orteScore(orte(into(s, W, castle).events)[0]!)!,
      orteScore({ type: 'sandort', x: 0, y: 0, ort: 'burg', n: 1 })!,
    ];
    expect(full[0]![3]).toBeLessThan(grew[0]![3]);
    for (const bad of [undefined, null, 'x', -3, 99, NaN])
      expect(towersOf({ sand: { burg: bad } })).toBeLessThanOrEqual(3);
    expect(towersOf({ sand: { burg: 99 } })).toBe(TOWERS);
    expect(towersOf({})).toBe(0);
    const bodies = orteBodies({ ...s, player: { x: castle[0], y: castle[1] + 2 } }, W, AT);
    expect(bodies.filter((b) => b.id.startsWith('sand:turm:'))).toHaveLength(TOWERS);
  });

  it('Erdmännchenbau: kommt die Figur nah, ploppen die Köpfe; Pfiffe höchstens zweimal je Tag, 30 s auseinander', () => {
    const bau = decoOf(W, 'erdbau')[0]!;
    const near = SAND.orte.near;
    /** ein Weg von weit weg (Schachbrett near + 2) zum Bau */
    const path: [Point, Dir] | undefined = (Object.entries(DIRS) as [Dir, readonly [number, number]][])
      .map(([d, [dx, dy]]): [Point, Dir] => [[bau[0] - dx * (near + 2), bau[1] - dy * (near + 2)], d])
      .find(([p, d]) => {
        const [dx, dy] = DIRS[d];
        return [0, 1, 2].every((i) => standHeight(W, [], p[0] + dx * i, p[1] + dy * i) !== null);
      });
    const [start, dir] = path!;
    const back: Dir = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
    const visit = (s: State) => {
      const go = run({ ...s, player: { x: start[0], y: start[1], dir } }, W, [
        { type: 'move', dir, fresh: true },
        { type: 'move', dir, fresh: true },
      ]);
      const out = run(go.s, W, [
        { type: 'move', dir: back, fresh: true },
        { type: 'move', dir: back, fresh: true },
      ]);
      return { s: { ...out.s, tick: out.s.tick + 40 }, e: orte(go.events).filter((e) => e.ort === 'bau') };
    };
    let s = awake(W, { day: 3 });
    const whistles: number[] = [];
    for (let i = 0; i < 6; i++) {
      const v = visit(s);
      expect(v.e, `Besuch ${i}`).toHaveLength(1);
      if (v.e[0]!.n) whistles.push(v.s.tick);
      s = { ...v.s, tick: v.s.tick + (i === 0 ? 10 : WHISTLE_GAP) };
    }
    expect(whistles).toHaveLength(WHISTLES);
    const next = visit({ ...s, day: 4, tick: s.tick + WHISTLE_GAP });
    expect(next.e[0]!.n).toBe(1); // ein neuer Tag
    expect(
      orteBodies({ ...next.s, tick: next.s.tick - 38 }, W, AT).some((b) => b.key === 'sand:erdmaennchen:kopf'),
    ).toBe(true);
    expect(orteScore({ type: 'sandort', x: 0, y: 0, ort: 'bau', n: 0 })).toEqual([]);
  });

  it('die schlafende Tür summt höchstens zweimal am Tag, danach rieselt nur still Sand', () => {
    const door = doorOf(W)[0]!;
    let s = awake(W, { day: 2 });
    s = { ...s, packs: { ...s.packs, sand: { fackeln: [0, 1, 2, 3, 4, 5] } } }; // der Sturm ist fort (Aufgabe 11)
    const hums: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = into(s, W, door);
      hums.push(orte(r.events)[0]!.n ?? -1);
      s = { ...r.s, tick: r.s.tick + ANSWER_TICKS.tuer };
    }
    expect(hums).toEqual([...Array.from({ length: DOOR_HUMS }, () => 1), 0, 0]);
    expect(orte(into({ ...s, day: 3 }, W, door).events)[0]!.n).toBe(1);
  });
});

describe('gefunden und Hinführen', () => {
  it('Schöpfen am Brunnen und Pflücken an Palme und Kaktus der Oase melden sie als gefunden (nur in der Wüste)', () => {
    const s = awake(W);
    const well = into(s, W, decoOf(W, 'brunnen')[0]!);
    expect(orte(well.events).map((e) => e.ort)).toEqual(['schoepfen']);
    expect(orte(into(s, W, decoOf(W, 'dattelpalme')[0]!).events).map((e) => e.ort)).toEqual(['datteln']);
    expect(orte(into(s, W, decoOf(W, 'kaktusfeige')[0]!).events).map((e) => e.ort)).toEqual(['feigen']);
    for (const ort of ['schoepfen', 'datteln', 'feigen'] as const)
      expect(orteScore({ type: 'sandort', x: 0, y: 0, ort })).toEqual([]); // den Ton spielt der Handgriff
  });

  it('Glitzi führt zu Brunnen, Palmen, Kakteen, Krügen, Düne, Felsen, Sandburg und Kakteengarten; jede gefunden durch ihren Ort', () => {
    const ids = ORTE_SIGHTS.map((x) => x.id);
    expect(ids).toEqual([
      'sand:brunnen',
      'sand:datteln',
      'sand:feigen',
      'sand:kruege',
      'sand:duene',
      'sand:felsen',
      'sand:burg',
      'sand:garten',
    ]);
    for (const id of ids) expect(pack.sights!.map((x) => x.id)).toContain(id);
    for (const id of ids) expect(Object.values(SANDORT_SIGHT)).toContain(id);
    const s = initialState(W);
    for (const sight of ORTE_SIGHTS) expect(sight.cells(W, s).length, sight.id).toBeGreaterThan(0);
  });

  it('der Ruf ist der eigene Klang: Brunnen plätschert, Krug C4, Düne C3, Felsen Echo, Burg klopft, Garten E5; Palme und Kaktus still', () => {
    const call = (id: string) => {
      const sight = ORTE_SIGHTS.find((x) => x.id === id)!;
      return orteScore(sight.call(W, sight.cells(W, initialState(W))[0]!) as PackEvent)!;
    };
    expect(call('sand:brunnen').length).toBeGreaterThan(0);
    expect(call('sand:kruege')[0]![0]).toBe(KRUG[0]);
    expect(call('sand:duene')[0]![0]).toBeCloseTo(130.81);
    expect(call('sand:felsen')[0]![0]).toBe(392);
    expect(call('sand:burg').length).toBe(1);
    expect(call('sand:garten')[0]![0]).toBeCloseTo(659.25);
    expect(call('sand:datteln')).toEqual([]);
    expect(call('sand:feigen')).toEqual([]);
  });
});

/** Alle Spielarten eines Orts: jede Zahl −1 … 6 */
const ALL_ORTE = Object.keys(SANDORT_SIGHT) as Extract<PackEvent, { type: 'sandort' }>['ort'][];
const variants = ALL_ORTE.flatMap((ort) =>
  [-1, 0, 1, 2, 3, 4, 5, 6].map((n): PackEvent => ({ type: 'sandort', x: 0, y: 0, ort, n })),
);

describe('Töne der Orte', () => {
  const PENTA = new Set([0, 2, 4, 7, 9]); // C D E G A
  const semi = (f: number) => ((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12;

  it('aus der C-Pentatonik, leise, kurz, höchstens ein Klang je Antwort', () => {
    const bad: string[] = [];
    for (const e of variants) {
      const tones = orteScore(e) ?? [];
      for (const [f, len, , gain, slide, delay] of tones) {
        if (!PENTA.has(semi(f)) || !PENTA.has(semi(f * slide))) bad.push(`${JSON.stringify(e)} ${f}`);
        if (gain > 0.06) bad.push(`${JSON.stringify(e)} zu laut`);
        if (len > 0.9) bad.push(`${JSON.stringify(e)} zu lang`);
        if (delay > 0.25) bad.push(`${JSON.stringify(e)} ein zweiter Klang`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('jeder Ton steht in der Liste des Plans (docs/games/wuestenwelt.md, Aufgabe 5)', () => {
    const doc = readFileSync('docs/games/wuestenwelt.md', 'utf8');
    const part = doc.slice(doc.indexOf('## Aufgabe 5'));
    const rows = part.slice(part.indexOf('### Töne dieser Aufgabe'), part.indexOf('### Gemessen'));
    for (const name of [
      'Klangkrüge',
      'Singende Düne',
      'Blüte',
      'Echo',
      'Sandburg',
      'Erdmännchenbau',
      'Schlafende Tür',
      'Brunnen',
    ])
      expect(rows, name).toContain(`| ${name}`);
    const sounding = ALL_ORTE.filter((ort) =>
      variants.some((e) => e.type === 'sandort' && e.ort === ort && orteScore(e)!.length),
    );
    expect(sounding.sort()).toEqual(['bau', 'bluete', 'burg', 'duene', 'echo', 'krug', 'rad', 'tuer']);
  });

  it('10 Minuten Stillstand am Zeltbett und am Erdmännchenbau: kein Ort antwortet', () => {
    const bau = decoOf(W, 'erdbau')[0]!;
    const [side] = besideOf(W, bau);
    for (const at of [W.homes.sand.bed, side] as const) {
      forgetOrte();
      let s = awake(W, { player: { x: at[0], y: at[1] + (at === side ? 0 : 1), dir: 's' } });
      const events: GameEvent[] = [];
      for (let i = 0; i < 6000; i++) {
        const r = step(s, W, { type: 'tick' }, undefined, undefined, [SAND_PACK]);
        s = r.state;
        events.push(...r.events);
      }
      expect(orte(events)).toEqual([]);
    }
  });
});

describe('Bild der Orte', () => {
  it('Dinge in ihrem Feld, nichts Rotes, kein Gold; in 2D und 3D dieselben Quader', () => {
    const bad: string[] = [];
    const things = [...ORTE_DECOS].flatMap((d) => decoOf(W, d));
    for (const [x, y] of things) {
      const c = W.cell(x, y);
      const boxes = orteDeco(W, c, x, y, { picked: {}, packs: {} } as never) ?? [];
      if (!boxes.length) bad.push(`${c.deco} ohne Bild`);
      for (const b of boxes)
        if (b[0] < x - 0.05 || b[1] < y - 0.05 || b[0] + b[3] > x + 1.05 || b[1] + b[4] > y + 1.05)
          bad.push(`${c.deco} ragt aus dem Feld`);
      for (const col of colorsOf(boxes)) {
        if (red(col) > 90) bad.push(`${c.deco} rot ${col}`);
        if (GOLDS.includes(col.toLowerCase())) bad.push(`${c.deco} Gold ${col}`);
      }
    }
    expect(bad).toEqual([]);
    expect(pack.view?.decos.klangkrug).toBeDefined();
  });

  it('Körper der Antworten: in 2D und 3D dieselben (View2D.bodies), still bei reduzierter Bewegung, kein Gold', () => {
    const s = awake(W);
    let st = s;
    for (const p of [decoOf(W, 'klangkrug')[0]!, decoOf(W, 'sandburg')[0]!, doorOf(W)[0]!]) st = into(st, W, p).s;
    const at = (tick: number, more: Partial<RideAt> = {}) =>
      orteBodies(
        { ...st, tick, player: { x: decoOf(W, 'klangkrug')[0]![0], y: decoOf(W, 'klangkrug')[0]![1] + 2 } },
        W,
        {
          ...AT,
          ...more,
        },
      );
    expect(answering(st.tick).length).toBeGreaterThan(0);
    expect(at(st.tick + 2, { reduced: true }).map((b) => [b.key, b.z])).toEqual(
      at(st.tick + 6, { reduced: true }).map((b) => [b.key, b.z]),
    );
    expect(at(st.tick + 2).map((b) => b.z)).not.toEqual(at(st.tick + 6).map((b) => b.z));
    for (const b of at(st.tick + 3))
      for (const p of b.parts)
        for (const col of [p[6], p[7]].filter((c): c is string => !!c)) {
          expect(GOLDS).not.toContain(col.toLowerCase());
          expect(red(col), col).toBeLessThan(90);
        }
    // die Ansicht reicht sie durch (2D zeichnet sie, 3D zeichnet die Körper aus `View2D.bodies`)
    const ids = pack.view!.bodies!({ ...st, tick: st.tick + 3 }, W, AT).map((b) => b.id);
    expect(ids.some((id) => id.startsWith('sand:krug:'))).toBe(true);
  });
});
