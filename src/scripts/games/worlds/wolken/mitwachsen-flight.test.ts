// Glitzi fliegt (Lieferung 4, Plan docs/games/wolkenwelt.md, Tests „Strecken“, „Drache“): die drei Strecken des ersten
// Flugs (Lichtung, Gletschertal, Grotte) enden neben der Torplatte des Wolkentors, nie über einer Torplatte, je Fahrt
// 15–30 s; als Begleiter nach dem Glitzerfeuer (#33) seit #47 von Bett zu Bett (Kissen am Lichtungsbett ↔ Kissen am
// Wolkenbett, auch die Festfahrt endet am Lichtungsbett; Regressions-Seeds 48, 6, 147: die längsten Flüge, gemessen in
// #45); einsteigen am Kissen, fliegen, landen, als Bote weiter bis zum
// Glitzerfeuer, danach als Begleiter; nie zwei Glitzis (Bote und Fahrzeug). Reine Regeln über
// `step` mit den Paketen wie im Spiel (Eis-Welt, Grotte, Wolkenwelt, Fahr-Engine), mit eingeschaltetem Schalter.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, animalId, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { flightPath } from '../../../../lib/games/flight';
import { BESIDE, inBay, plateRow } from '../../mitwachsen-bay';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { BRIDGE_SIGHTS } from './mitwachsen-bruecken';
import { GATE_HALF, canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import type { RideRoute } from '../../mitwachsen-rider';
import {
  BAHN_PACK,
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  WOLKEN_PACK,
  emptyTicks,
  rideTicks,
  seedRange,
  seedsFor,
} from '../../test-worlds';
import { DRACHE, STAY, cushionOf, saddled } from './mitwachsen-drache';
import { FLIGHT_ID, flightBodies, flightFx } from './mitwachsen-flight-look';
import {
  HOVER,
  LOOP_AT,
  LOOP_R,
  WOLKEN_SPEC,
  buddyRoute,
  drache,
  feastRoute,
  flightRoute,
  loopWay,
} from './mitwachsen-flight';
import { clear, inMouth, legOf } from './mitwachsen-flight-way';
import { Fog, liftAt } from '../../mitwachsen-fog';
import { bettOf, withBett } from './mitwachsen-wolken-save';

/**
 * Regressions-Seeds der Flüge (#47): die längsten Flüge Lichtungsbett → Wolkenbett über Seeds 1–900 (#45: Seed 48 mit
 * 354 Feldern, dann 6 und 147, alle mit langem Wolkensteg; seit U4 #48, Steg gekürzt: 48 mit 216, 6 mit 207, dann 273
 * mit 202; seit U5 #49, Layout V2: 48 mit 206, 6 mit 197, 273 mit 192, neu 123 mit 191); hier statt in `REGRESSION_SEEDS`, weil sie nur die Flüge prüfen und dort jeden Eigenschafts-Test aller
 * Pakete um drei Welten verlängerten. Nur anhängen, nie streichen
 */
export const FLIGHT_SEEDS: readonly number[] = [48, 6, 147, 273, 123];
/**
 * Regressions-Seeds der Flüge aus Gletschertal und Grotte bis aufs Kissen am Wolkenbett (#52, gemessen über Seeds 1–900
 * mit `MITWACHSEN_MEASURE`): Grotte 657 (392 Felder, 29,7 s), 48 (382), 186 (366), Gletschertal 107 (346, 26,3 s), dazu
 * 588 (Gletschertal 345), 62 (Grotte 358, Lage Süd), 26 (Grotte 352, Lage West), 313 (Gletschertal 335, Lage Nord): die
 * weitesten je Lage. Eigene Liste (nicht in `REGRESSION_SEEDS`, wegen der Laufzeit). Nur anhängen, nie streichen
 */
export const AFAR_SEEDS: readonly number[] = [657, 48, 186, 107, 588, 62, 26, 313, 418];
/**
 * Seeds, in denen Glitzis Flug aus der Grotte bis aufs Kissen am Wolkenbett seit der Lava-Welt (Freischaltung, Aufgabe
 * 12 von #96) länger als 30 s dauert, gemessen über Seeds 1–900: Die Grotte liegt hinter der Lava-Welt weiter draußen
 * (657, 186, 418, seit dem Krater von #125 auch 80 und 146) oder die Wolkenwelt weiter neben ihrem Gang (5). Je Seed
 * der längste erlaubte Flug in Takten: gemessen plus eins; seit Aufgabe 15 (die Lava-Welt ist schmal und tief, die
 * Grotte rückt in 186, 418 und 657 weiter) gilt das auch für den ersten Flug aus der Grotte. Seit #175 Aufgabe D6 fliegt
 * er auf dem gemeinsamen Bogen-Modul (höchstens gut 11 Felder je s im Bild, sanft an und ab, in engen Kurven langsamer):
 * neu gemessen über Seeds 1–900 wie die Fahr-Engine fliegt (`emptyTicks`, `pace` 1,01), dazu kam 715. Ob ein Flug
 * länger als 30 s dauern darf, entscheidet der Vater (offen in docs/todo.md, gefragt in #175)
 */
const LONG_BUDDY: ReadonlyMap<number, number> = new Map([
  [657, 341], // D6: 34,0 s (vorher 453 Felder in 34,4 s)
  [186, 339], // D6: 33,8 s (vorher 455 Felder in 34,5 s)
  [418, 323], // D6: 32,2 s (vorher 514 Felder in 39 s)
  [5, 321], // D6: 32,0 s (vorher 438 Felder in 33,2 s)
  [80, 375], // D6: 37,4 s (vorher 470 Felder in 35,7 s; seit dem kleineren Krater mit dem See vorn, #125 Aufgabe 2)
  [146, 319], // D6: 31,8 s (vorher 420 Felder in 31,9 s)
  // seit der Wald-Welt (Freischaltung, Aufgabe 12 von #147): Die Grotte rückt in den Seeds aus `GROTTE_MOVES`
  // (mitwachsen-wald-lage.test.ts, vom Vater angenommen) weit hinaus
  [94, 355], // D6: 35,4 s (vorher 427 Felder in 32,4 s)
  [571, 343], // D6: 34,2 s (vorher 416 Felder in 31,6 s)
  [861, 342], // D6: 34,1 s (vorher 418 Felder in 31,7 s)
  // seit #175 Aufgabe D6 knapp über 30 s (vorher knapp darunter)
  [715, 316], // 31,5 s
  // seit dem Pilzwald (Freischaltung, #298 PZ15): Die Grotte rückt in den 21 Seeds aus PZ0 (docs/games/pilzwelt.md) weiter
  // hinaus, wie bei der Wasserwelt so gelassen; über 30 s in diesen sieben (die übrigen 14 bleiben darunter)
  [2, 305], // 30,4 s
  [9, 331], // 33,0 s
  [61, 321], // 32,0 s
  [155, 343], // 34,2 s (der erste Flug aus der Grotte 30,4 s)
  [309, 387], // 38,6 s (der erste Flug aus der Grotte 33,9 s)
  [676, 313], // 31,2 s
  [729, 375], // 37,4 s (der erste Flug aus der Grotte 33,3 s)
]);
/**
 * Seeds der Strecken-Tests: Stichprobe bzw. 1–20 im tiefen Lauf, dazu die Regressions-Seeds der Flüge (auch #52) und
 * die langen Flüge (`LONG_BUDDY`, so ist jede Ausnahme geprüft)
 */
const ROUTE_SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), ...FLIGHT_SEEDS, ...AFAR_SEEDS, ...LONG_BUDDY.keys()])];
/**
 * Takte eines Flugs auf der Strecke `r`, wie die Fahr-Engine fliegt (#175 D6: auf dem Bogen, Tempo längs dessen, was
 * man sieht, sanft an und ab, in engen Kurven langsamer; `emptyTicks`), und seine Grunddauer (`rideTicks` aus der
 * sichtbaren Länge `RideRoute.seen`: nie mehr als 10 % über dem Tempo)
 */
const flightTicks = (r: RideRoute) => ({
  all: emptyTicks(WOLKEN_SPEC, r),
  base: rideTicks(WOLKEN_SPEC, r.seen!.at(-1)!),
});

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK];
const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle'];
const TICK: Cmd = { type: 'tick' };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const AT = { now: 0, frac: 1, reduced: false, lit: false };

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

const ALL_MET = REGIONS.filter((r) => BEDS.includes(r.id)).flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);

type Run = { s: State; events: GameEvent[] };
type Seen = (x: number, y: number) => boolean;
function run(s: State, w: World, cmds: readonly Cmd[], seen?: Seen): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, seen, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);
const rides = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'ride' && e.id === 'wolken' ? [e.what] : []));

/** Wach am Bett `realm`, Glitzi wach und bereit an diesem Bett (`packs`: mehr Spielstand), alle Arten getroffen */
function ready(w: World, realm: RegionId, packs: Record<string, unknown> = {}, open = ['eis', 'hoehle']): State {
  const s0 = initialState(w, {
    openGates: open as State['openGates'],
    met: [...ALL_MET],
    packs: withBett({ fahrt: { wolken: { stage: 'bereit' } }, ...packs }, realm),
  });
  const [bx, by] = w.homes[realm].bed;
  return run({ ...s0, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }, ...ticks(2)]).s;
}

/** Schläft er noch am Bett (Lieferung 3: fällig), weckt ihn hineinlaufen; als Begleiter wacht er seit #73 mit der Figur auf */
function woken(s: State, w: World): State {
  const d = glitzi(s);
  if (!d?.nap) return s;
  const near = beside(s, w, [d.x, d.y])!;
  return run(near, w, [{ type: 'move', dir: near.player.dir }, ...ticks(2)]).s;
}

/** Die Figur steht auf einem Nachbarfeld von `p` und schaut dorthin; null, wenn keins frei ist */
function beside(s: State, w: World, p: Point): State | null {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (standHeight(w, s.openGates, x, y) === null || s.animals.some((a) => a.x === x && a.y === y)) continue;
    if (!canStep(w, s.openGates, x, y, ...p)) continue;
    return { ...s, player: { x, y, dir } };
  }
  return null;
}

/** Einsteigen (neuer Druck zum Sitz) und fahren, bis die Figur ausgestiegen ist */
function fly(s: State, w: World, seat: Point, seen?: Seen, each?: (s: State) => void): Run {
  const near = beside(s, w, seat)!;
  const r = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }], seen);
  const all = [...r.events];
  let cur = r.s;
  // bis zum Aussteigen, höchstens 45 s (der längste Flug, `LONG_BUDDY`, dauert 39 s)
  for (let i = 0; i < 450 && (cur.ride || i === 0); i++) {
    const t = run(cur, w, [TICK], seen);
    cur = t.s;
    each?.(cur);
    all.push(...t.events);
  }
  return { s: cur, events: all };
}

const toward = (dx: number, dy: number): Dir =>
  Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';
/** Ein gehaltener Pfeil zu seinem Sattel am Kissen `seat` (kein neuer Druck), 2,5 s lang; liefert Stand und Fahrten */
function holdToward(s: State, w: World, seat: Point): Run {
  const dir = toward(seat[0] - s.player.x, seat[1] - s.player.y);
  const events: GameEvent[] = [];
  let cur = s;
  for (let i = 0; i < 5; i++) {
    const r = run(cur, w, [{ type: 'move', dir }, ...ticks(5)]);
    cur = r.s;
    events.push(...r.events);
  }
  return { s: cur, events };
}
type Check = (name: string, r: ReturnType<typeof flightRoute>) => void;

/**
 * Als Begleiter (#33): von jedem Bett, an dem er liegen kann; seit #47 von Bett zu Bett (Lichtung ↔ Wolkenbett), seit #52
 * aus Gletschertal und Grotte bis ans Wolkenbett, gerade über die Felsen oder durch die Tür seiner Welt
 */
function buddyBad(w: World, check: Check, bad: string[]) {
  const g = w.gates.get('wolken')!;
  const other: Record<RegionId, RegionId> = {
    lichtung: 'wolken',
    wolken: 'lichtung',
    eis: 'wolken',
    hoehle: 'wolken',
    lava: 'wolken',
    wald: 'wolken',
    sand: 'wolken',
    pyramide: 'wolken', // Gegend in einer Gegend (#234 P3): ohne Schalter ohne Felder, ihr Bett ist das der Lichtung
    garten: 'wolken', // Geheimort der Grotte (#255 X1b): ohne Schalter ohne Felder, ihr Bett ist das der Lichtung
    eisgrotte: 'wolken', // Geheimort der Eis-Welt (#255 X3b): ohne Schalter ohne Felder, ihr Bett ist das der Lichtung
    glutkueche: 'wolken', // Geheimort der Lava-Welt (#255 X4b): ohne Schalter ohne Felder, ihr Bett ist das der Lichtung
    wolkenschloss: 'wolken', // Geheimort der Wolkenwelt (#255 X5b): ohne Schalter ohne Felder, ihr Bett ist das der Lichtung
    biberbau: 'wolken', // Geheimort der Wald-Welt (#255 X6b): ohne Schalter ohne Felder, sein Bett ist das der Lichtung
    lichternetz: 'wolken', // Geheimort des Pilzwalds (#255 X7b): ohne Schalter ohne Felder, sein Bett ist das der Lichtung
    riff: 'wolken', // Geheimort der Wasserwelt (#255 X2b): ohne Schalter ohne Felder, sein Bett ist das der Lichtung
    wasser: 'wolken', // Wasserwelt (#235 W0): ohne Schalter ohne Platz, ihr Bett ist das der Lichtung
    pilze: 'wolken', // Pilzwald (#298 PZ0): ohne Schalter ohne Platz, ihr Bett ist das der Lichtung
  };
  /** Liegt das Feld im Gang des Wolkentors (hinter der Tür bis zu seinem Ende, quer höchstens `GATE_HALF`)? */
  const inGang = ([x, y]: readonly [number, number]) => {
    const [dx, dy] = [x - g.mid[0], y - g.mid[1]];
    const t = dx * g.out[0] + dy * g.out[1];
    return t >= 1 && t <= g.deep && Math.abs(-dx * g.out[1] + dy * g.out[0]) <= GATE_HALF;
  };
  for (const [bett, straight] of [...[...BEDS, 'wolken'].map((b) => [b, false]), ['eis', true], ['hoehle', true]] as [
    RegionId,
    boolean,
  ][]) {
    const name = `Begleiter ${bett}${straight ? ' gerade' : ''}`;
    const p = buddyRoute(w, bett, straight);
    check(name, p);
    if (!p) continue;
    if (key(p.stops.home) !== key(cushionOf(w, bett)!)) bad.push(`${name}: nicht vom Kissen`);
    // bis aufs Kissen am anderen Bett
    if (key(p.stops.out) !== key(cushionOf(w, other[bett])!)) bad.push(`${name}: Ziel ${key(p.stops.out)}`);
    if (!p.oneway) bad.push(`${name}: nicht nur hin`);
    // durch den Gang des Wolkentors (nie über Felsen in die Wolkenwelt); auf dem Bogen (#175 D6) schneidet er die Ecke
    // am Ende des Gangs, ein Feld im Gang genügt
    if (!p.path.some(inGang)) bad.push(`${name}: nicht durch den Gang`);
    // aus der Grotte steigt er erst senkrecht auf (wie ein Aufzug), aus dem Gletschertal nicht
    const up = p.path.filter((c) => key(c) === key(p.path[0]!)).length - 1;
    if ((bett === 'eis' || bett === 'hoehle') && up !== (bett === 'eis' ? 0 : HOVER))
      bad.push(`${name}: Aufstieg ${up}`);
  }
  // gerade ist nie länger als durch die Tür seiner Welt
  for (const bett of ['eis', 'hoehle'] as const)
    if (buddyRoute(w, bett, true)!.path.length > buddyRoute(w, bett)!.path.length) bad.push(`${bett}: gerade länger`);
}

describe('Glitzi fliegt: Strecken', () => {
  it.each(ROUTE_SEEDS)(
    'Seed %i: erster Flug von jedem Bett: vom Kissen bis neben die Torplatte des Wolkentors, nie über eine Torplatte, 15–30 s, höchstens 11 Felder je s im Bild; als Begleiter von Bett zu Bett (Lichtung ↔ Wolkenbett, Festfahrt bis zum Lichtungsbett), seit #52 aus Gletschertal und Grotte bis aufs Kissen am Wolkenbett (gerade oder durch die Tür seiner Welt)',
    (seed) => {
      const w = worldFor(seed);
      const g = w.gates.get('wolken')!;
      const bad: string[] = [];
      const check = (name: string, r: ReturnType<typeof flightRoute>) => {
        if (!r) return void bad.push(`${name}: keine Strecke`);
        if (!r.air) bad.push(`${name}: fliegt nicht`);
        if (r.path.some(([x, y]) => w.cell(x, y).plate)) bad.push(`${name}: über eine Torplatte`);
        if (r.path.some((p, i) => i > 0 && Math.abs(p[0] - r.path[i - 1]![0]) + Math.abs(p[1] - r.path[i - 1]![1]) > 1))
          bad.push(`${name}: springt`);
        for (const end of [r.stops.home, r.stops.out])
          if (standHeight(w, [], ...end) === null) bad.push(`${name}: Halt ${key(end)} nicht begehbar`);
        const seen = r.seen!.at(-1)!;
        const { all, base } = flightTicks(r);
        const most = ((name === 'hoehle' || name.startsWith('Begleiter hoehle')) && LONG_BUDDY.get(seed)) || 300;
        if (seen / base > WOLKEN_SPEC.pace! * 1.1 + 1e-9 || all > most)
          bad.push(`${name}: ${seen.toFixed(0)} Felder in ${all / 10} s`);
      };
      for (const bett of BEDS) {
        const r = flightRoute(w, bett);
        check(bett, r);
        if (!r) continue;
        if (key(r.stops.home) !== key(cushionOf(w, bett)!)) bad.push(`${bett}: nicht vom Kissen`);
        if (![BESIDE, -BESIDE].some((u) => key(plateRow(g, u)) === key(r.stops.out))) bad.push(`${bett}: Landung`);
        if (!r.oneway) bad.push(`${bett}: nicht nur hin`);
        const up = r.path.filter((p) => key(p) === key(r.path[0]!)).length - 1;
        if (up !== (bett === 'eis' ? 0 : HOVER)) bad.push(`${bett}: Aufstieg ${up}`);
      }
      buddyBad(w, check, bad);
      // die Festfahrt (#26): Schleife über die Lichtung vor der Bucht, dann wie der Heimflug aufs Kissen am Lichtungsbett
      const f = feastRoute(w);
      check('Festfahrt', f);
      if (f) {
        if (key(f.stops.home) !== key(cushionOf(w, 'wolken')!)) bad.push('Festfahrt: nicht vom Kissen');
        if (key(f.stops.out) !== key(cushionOf(w, 'lichtung')!)) bad.push(`Festfahrt: Ziel ${key(f.stops.out)}`);
        // die Schleife: seit #175 D6 ein Kreis um ihre Mitte (`LOOP_AT` vor der Landung neben der Platte, Halbmesser
        // `LOOP_R`; bis dahin eine Raute), die Felder unter dem Bogen ringsum höchstens 1,5 Felder neben dem Kreis
        const loop = Math.max(
          ...[BESIDE, -BESIDE].map((u) => {
            const land = plateRow(g, u);
            const mid: Point = [land[0] - g.out[0] * LOOP_AT, land[1] - g.out[1] * LOOP_AT];
            return f.path.filter(([x, y]) => Math.abs(Math.hypot(x - mid[0], y - mid[1]) - LOOP_R) <= 1.5).length;
          }),
        );
        if (loop < LOOP_R * 5) bad.push(`Festfahrt: keine Schleife (${loop})`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
  // nach den Strecken: Die Welten sind dann schon gebaut (sonst baut dieser Test allein alle, auf dem Runner über 60 s)
  it('die Seeds der Strecken liegen in allen vier Lagen des Gangs (Süd, Nord, West, Ost)', () => {
    const lagen = new Set(ROUTE_SEEDS.map((seed) => worldFor(seed).gates.get('wolken')!.out.join()));
    expect([...lagen].sort()).toEqual(['-1,0', '0,-1', '0,1', '1,0']);
  });
});

describe('Glitzi fliegt: Regeln', () => {
  it.each(BEDS)(
    'vom Bett %s: am Kissen mit Sattel, einsteigen, fliegen, neben der Torplatte landen, dann als Bote zum Glitzerfeuer',
    (bett) => {
      const w = worldFor(1);
      const s = ready(w, bett);
      expect(glitzi(s)).toBeUndefined(); // kein Wesen: Er liegt mit Sattel auf dem Kissen
      expect(saddled(s)).toBe(true);
      const r = drache.route(w, s)!;
      expect(parked(WOLKEN_SPEC, r, s, w)?.seat).toEqual(cushionOf(w, bett));
      const body = flightBodies(s, w, AT).find((b) => b.id === FLIGHT_ID)!;
      expect([body.x, body.y]).toEqual(cushionOf(w, bett));
      expect(body.key.endsWith(':100')).toBe(true); // Goldsaum, die Figur sitzt noch nicht, Flügel in Ruhe
      const flown = fly(s, w, r.stops.home);
      expect(rides(flown.events)).toEqual(expect.arrayContaining(['board', 'go', 'arrive', 'alight']));
      const g = w.gates.get('wolken')!;
      const { x, y } = flown.s.player;
      expect(
        inBay(g, x, y) ||
          Math.max(...[BESIDE, -BESIDE].map((u) => -Math.hypot(x - plateRow(g, u)[0], y - plateRow(g, u)[1]))) >= -2,
      ).toBe(true);
      expect(ridden(flown.s.packs, 'wolken')).toBe(true);
      expect(stageOf(flown.s.packs, 'wolken')).toBe('bereit');
      const d = glitzi(flown.s)!;
      expect(d).toBeDefined(); // wieder der Bote, neben der Figur
      expect(saddled(flown.s)).toBe(false);
      expect(flightBodies(flown.s, w, AT).some((b) => b.id === FLIGHT_ID)).toBe(false); // nie zwei Glitzis
      // auf die Torplatte, still stehen: das Glitzerfeuer, das Tor geht auf, ab dann das Pendel
      const onPlate = { ...flown.s, player: { x: plateRow(g, 0)[0], y: plateRow(g, 0)[1], dir: 'n' as Dir } };
      const fire = run(onPlate, w, ticks(140));
      expect(fire.s.openGates).toContain('wolken');
      expect(stageOf(fire.s.packs, 'wolken')).toBe('offen');
      expect(glitzi(fire.s)?.buddy).toBe(true); // er bleibt als Begleiter (#33)
      expect(flightBodies(fire.s, w, AT).some((b) => b.id === FLIGHT_ID)).toBe(false);
    },
  );

  it('im Flug: er hält nie vor Tieren, die Figur steht in den Regeln auf dem Feld unter ihm; im Bild hoch in der Luft, mit ihr im Sattel', () => {
    const w = worldFor(1);
    const s = ready(w, 'lichtung');
    const r = drache.route(w, s)!;
    const near = beside(s, w, r.stops.home)!;
    let cur = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, ...ticks(80)]).s;
    expect(cur.ride?.id).toBe('wolken');
    const mid = r.path[Math.floor(cur.ride!.pos)]!;
    expect([cur.player.x, cur.player.y]).toEqual(mid);
    const b = flightBodies(cur, w, AT).find((x) => x.id === FLIGHT_ID)!;
    expect(b.seat).toBe(true);
    expect(b.aloft).toBe(true);
    expect(b.z - w.cell(...mid).h).toBeGreaterThan(1.5);
    // ein Tier auf den nächsten Feldern hält ihn nicht auf
    const ahead = r.path[Math.floor(cur.ride!.pos) + 2]!;
    cur = { ...cur, animals: [...cur.animals.slice(0, 1).map((a) => ({ ...a, x: ahead[0], y: ahead[1] }))] };
    const next = run(cur, w, [TICK]);
    expect(rides(next.events)).not.toContain('stop');
    // reduzierte Bewegung: in Sprüngen
    const jumpy = flightBodies(cur, w, { ...AT, reduced: true }).find((x) => x.id === FLIGHT_ID)!;
    expect(Number.isInteger(jumpy.x) && Number.isInteger(jumpy.y)).toBe(true);
  });

  it('geht die Figur weg, steht er auf und folgt (ohne Sattel zu zeigen); zurück am Kissen liegt er wieder mit Sattel', () => {
    const w = worldFor(1);
    const s = ready(w, 'lichtung');
    const [bx, by] = w.homes.lichtung.bed;
    const far = [10, 11, 12]
      .flatMap(
        (d) =>
          [
            [bx + d, by],
            [bx - d, by],
            [bx, by + d],
            [bx, by - d],
          ] as Point[],
      )
      .find((p) => standHeight(w, s.openGates, ...p) !== null && w.realm(...p) === 'lichtung')!;
    const away = run({ ...s, player: { ...s.player, x: far[0], y: far[1] } }, w, ticks(3)).s;
    expect(glitzi(away)).toBeDefined();
    expect(drache.route(w, away)).toBeUndefined();
    expect(flightBodies(away, w, AT)).toEqual([]);
    const back = run({ ...away, player: { ...away.player, x: bx, y: by } }, w, ticks(2)).s;
    expect(glitzi(back)).toBeUndefined();
    expect(drache.route(w, back)).toBeDefined();
  });

  it('als Begleiter (#33): am Kissen am Lichtungsbett einsteigen, in die Wolkenwelt fliegen, dort liegt er sofort wieder mit Sattel (#73); vom Wolkenbett auf die Lichtung', () => {
    const w = worldFor(1);
    const s0 = woken(ready(w, 'lichtung', { fahrt: { wolken: { stage: 'offen' } } }, ['eis', 'hoehle', 'wolken']), w);
    const r = buddyRoute(w, 'lichtung')!;
    const stop = parked(WOLKEN_SPEC, r, s0, w)!;
    expect(stop.seat).toEqual(cushionOf(w, 'lichtung'));
    expect(glitzi(s0)).toBeUndefined();
    expect(flightBodies(s0, w, AT).some((b) => b.id === 'wolken:kissen')).toBe(true);
    const there = fly(s0, w, stop.seat);
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('wolken');
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'wolken')).toBe(true);
    expect(glitzi(there.s)).toBeUndefined(); // gelandet: sofort wieder mit Sattel auf dem Kissen am Wolkenbett (#73)
    expect(drache.route(w, there.s)?.stops.home).toEqual(cushionOf(w, 'wolken'));
    const s1 = woken(ready(w, 'wolken', { fahrt: { wolken: { stage: 'offen' } } }, ['eis', 'hoehle', 'wolken']), w);
    const home = parked(WOLKEN_SPEC, buddyRoute(w, 'wolken')!, s1, w)!;
    expect(home.seat).toEqual(cushionOf(w, 'wolken'));
    const back = fly(s1, w, home.seat);
    expect(w.realm(back.s.player.x, back.s.player.y)).toBe('lichtung');
  });

  it('im Flug schlagen die Flügel, dahinter eine Glitzerspur; bei reduzierter Bewegung ruhig und ohne Spur', () => {
    const w = worldFor(1);
    const s = ready(w, 'lichtung');
    const r = drache.route(w, s)!;
    const near = beside(s, w, r.stops.home)!;
    const cur = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, ...ticks(60)]).s;
    expect(cur.ride?.phase).toBe('go');
    const keys = new Set(
      [0, 140, 280, 420].map((now) => flightBodies(cur, w, { ...AT, now }).find((b) => b.id === FLIGHT_ID)!.key),
    );
    expect(keys.size).toBeGreaterThan(1); // verschiedene Bilder des Flügelschlags
    expect(flightBodies(cur, w, AT).filter((b) => b.id.startsWith('wolken:spur')).length).toBeGreaterThan(0);
    const calm = flightBodies(cur, w, { ...AT, now: 140, reduced: true });
    expect(calm.find((b) => b.id === FLIGHT_ID)!.key.endsWith('0')).toBe(true);
    expect(calm.some((b) => b.id.startsWith('wolken:spur'))).toBe(false);
  });

  it('Töne: Fwupp und Triller in der Pentatonik, nur zu seinen Ereignissen', () => {
    const e = (what: string) => ({ type: 'ride', what, id: 'wolken', x: 0, y: 0 }) as never;
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'snore'])
      expect(flightFx(e(what))!.score.length).toBeGreaterThan(0);
    expect(flightFx({ type: 'ride', what: 'board', id: 'schlitten', x: 0, y: 0 })).toBeUndefined();
  });
});

describe('Glitzi fliegt von Bett zu Bett (#47)', () => {
  const OPEN = ['eis', 'hoehle', 'wolken'];
  const OFFEN = { fahrt: { wolken: { stage: 'offen' } } };
  const cheb = (p: { x: number; y: number }, [x, y]: Point) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y));
  const far = (p: { x: number; y: number }, [x, y]: Point) => Math.hypot(p.x - x, p.y - y);
  /** Ein begehbares, freies Feld der Gegend `realm`, `d` bis `d + 8` Felder (Schachbrett) von `c` */
  function farFrom(s: State, w: World, realm: RegionId, c: Point, d: number): Point {
    for (let k = d; k < d + 8; k++)
      for (const [dx, dy] of [
        [k, 0],
        [-k, 0],
        [0, k],
        [0, -k],
      ] as const) {
        const [x, y] = [c[0] + dx, c[1] + dy];
        if (standHeight(w, s.openGates, x, y) === null || w.realm(x, y) !== realm) continue;
        if (!s.animals.some((a) => a.x === x && a.y === y)) return [x, y];
      }
    throw new Error('kein Feld weit weg');
  }
  const dirOf = (dx: number, dy: number): Dir =>
    Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';

  it.each([1, ...FLIGHT_SEEDS])(
    'Seed %i: vom Lichtungsbett bis aufs Kissen am Wolkenbett, absteigen zur Seite des Betts, er übernimmt das Bett und liegt sofort mit Sattel dort (#73); gehalten steigt nie ein, ein neuer Druck fliegt zurück, ein Pfeil in den ersten 2 s steigt wieder ab; zurück bis aufs Kissen am Lichtungsbett, dort ebenso',
    (seed) => {
      const w = worldFor(seed);
      const s0 = woken(ready(w, 'lichtung', OFFEN, OPEN), w);
      expect(saddled(s0)).toBe(true);
      const home = cushionOf(w, 'lichtung')!;
      const hin = fly(s0, w, home);
      const cloud = cushionOf(w, 'wolken')!;
      const bed = w.homes.wolken.bed;
      expect(rides(hin.events)).toEqual(expect.arrayContaining(['board', 'go', 'arrive', 'alight']));
      expect(hin.events.some((e) => e.type === 'ride' && e.what === 'alight' && e.persist)).toBe(true); // gleich gespeichert
      expect(bettOf(hin.s.packs)).toBe('wolken');
      expect(w.realm(hin.s.player.x, hin.s.player.y)).toBe('wolken');
      expect(cheb(hin.s.player, cloud)).toBeLessThanOrEqual(2);
      expect(far(hin.s.player, bed)).toBeLessThan(far({ x: cloud[0], y: cloud[1] }, bed)); // zur Seite des Betts
      // sofort mit Sattel auf dem Kissen (#73): kein Wesen, nie zwei Glitzis, der Flug geht zur Lichtung
      expect(glitzi(hin.s)).toBeUndefined();
      expect(saddled(hin.s)).toBe(true);
      const r = drache.route(w, hin.s)!;
      expect(r.stops).toEqual({ home: cloud, out: home });
      // ein gehaltener Pfeil zu ihm steigt nie ein (er stupst nur an)
      const held = holdToward(hin.s, w, cloud);
      expect(rides(held.events)).not.toContain('board');
      expect(held.s.ride).toBeUndefined();
      // ein neuer Druck zu ihm steigt ein; ein Pfeil weg von ihm in den ersten 2 s steigt wieder ab, am Wolkenbett
      const near = beside(held.s, w, cloud)!;
      const on = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, ...ticks(5)]).s;
      expect(on.ride?.id).toBe('wolken');
      const backDir = dirOf(near.player.x - cloud[0], near.player.y - cloud[1]);
      const off = run(on, w, [{ type: 'move', dir: backDir }, ...ticks(2)]);
      expect(rides(off.events)).toContain('leave');
      expect(off.s.ride).toBeUndefined();
      expect(w.realm(off.s.player.x, off.s.player.y)).toBe('wolken');
      expect(saddled(off.s)).toBe(true);
      // zurück bis aufs Kissen am Lichtungsbett: Dort liegt er ebenso sofort mit Sattel, der nächste Flug geht zur Wolkenwelt
      const heim = fly(off.s, w, cloud);
      expect(rides(heim.events)).toEqual(expect.arrayContaining(['board', 'go', 'arrive', 'alight']));
      expect(bettOf(heim.s.packs)).toBe('lichtung');
      expect(glitzi(heim.s)).toBeUndefined();
      expect(drache.route(w, heim.s)?.stops).toEqual({ home, out: cloud });
      expect(far(heim.s.player, w.homes.lichtung.bed)).toBeLessThan(
        far({ x: home[0], y: home[1] }, w.homes.lichtung.bed),
      );
      expect(rides(holdToward(heim.s, w, home).events)).not.toContain('board');
    },
  );

  it('Antippen während und direkt nach der Landung (#73, `tapCalm`): kein Rückflug, er stupst nur an; ein neuer Pfeil zu ihm steigt sofort ein, Antippen erst nach 3 s', () => {
    const w = worldFor(1);
    const s0 = woken(ready(w, 'lichtung', OFFEN, OPEN), w);
    const cloud = cushionOf(w, 'wolken')!;
    const calm = WOLKEN_SPEC.tapCalm!;
    expect(calm).toBe(30);
    const tap = (s: State): Cmd => ({
      type: 'move',
      dir: toward(cloud[0] - s.player.x, cloud[1] - s.player.y),
      fresh: true,
      tap: true,
      ride: 'wolken',
    });
    // hin bis kurz vor der Landung, dann jeden Takt antippen: über die Landung und `calm` Takte danach
    const start = beside(s0, w, cushionOf(w, 'lichtung')!)!;
    let cur = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]).s;
    for (let i = 0; i < 400 && cur.ride?.phase !== 'arrive'; i++) cur = run(cur, w, [TICK]).s;
    expect(cur.ride?.phase).toBe('arrive');
    const events: GameEvent[] = [];
    for (let i = 0; i < 400 && (cur.ride || cur.tick - (cur.alighted?.at ?? cur.tick) < calm - 1); i++) {
      const r = run(cur, w, [tap(cur), TICK]);
      cur = r.s;
      events.push(...r.events);
    }
    expect(rides(events)).toContain('alight');
    expect(rides(events.slice(events.findIndex((e) => e.type === 'ride' && e.what === 'alight')))).not.toContain(
      'board',
    );
    expect(rides(events)).toContain('nudge'); // er antwortet (bimmelt), fliegt aber nicht
    expect(cur.ride).toBeUndefined();
    expect(bettOf(cur.packs)).toBe('wolken');
    expect(saddled(cur)).toBe(true);
    // nach `calm` Takten steigt Antippen wieder ein
    const later = run(cur, w, [TICK, tap(cur), TICK]).s;
    expect(later.ride?.id).toBe('wolken');
    // ein neuer Pfeil zu ihm gleich nach der Landung steigt sofort ein
    const landed = fly(s0, w, cushionOf(w, 'lichtung')!).s;
    expect(landed.tick - landed.alighted!.at).toBeLessThan(calm);
    const near = beside(landed, w, cloud)!;
    const on = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, TICK]).s;
    expect(on.ride?.id).toBe('wolken');
  });

  it('zu Fuß mit ihm am Kissen angekommen, übernimmt er das Bett (Lichtung und Wolkenwelt, seit #52 auch das Schneebett: von dort fliegt er bis ans Wolkenbett)', () => {
    const w = worldFor(1);
    const s0 = woken(ready(w, 'lichtung', OFFEN, OPEN), w);
    // in der Wolkenwelt, weit weg vom Wolkenbett: Er steht auf und folgt
    const cloud = cushionOf(w, 'wolken')!;
    const [x, y] = farFrom(s0, w, 'wolken', cloud, STAY + 3);
    const walking = run({ ...s0, player: { ...s0.player, x, y } }, w, ticks(30)).s;
    expect(glitzi(walking)).toBeDefined();
    expect(bettOf(walking.packs)).toBe('lichtung');
    // an das Kissen am Wolkenbett: Er übernimmt das Bett und liegt mit Sattel darauf
    const there = run(beside(walking, w, cloud)!, w, ticks(2)).s;
    expect(bettOf(there.packs)).toBe('wolken');
    expect(glitzi(there)).toBeUndefined();
    expect(drache.route(w, there)?.stops.home).toEqual(cloud);
    // am Schneebett (#52): Er übernimmt es und liegt mit Sattel darauf; der Flug geht bis aufs Kissen am Wolkenbett
    const ice = cushionOf(w, 'eis')!;
    const [ix, iy] = farFrom(there, w, 'eis', ice, STAY + 3);
    const inIce = run({ ...there, player: { ...there.player, x: ix, y: iy } }, w, ticks(30)).s;
    expect(bettOf(inIce.packs)).toBe('wolken');
    const atIce = run(beside(inIce, w, ice)!, w, ticks(2)).s;
    expect(bettOf(atIce.packs)).toBe('eis');
    expect(glitzi(atIce)).toBeUndefined();
    expect(drache.route(w, atIce)?.stops).toEqual({ home: ice, out: cloud });
  });

  it('der Tag nach einem Flug: im Wolkenbett geschlafen liegt er morgens dort; neu geladen liegt er am Bett, in dem die Figur aufwacht', () => {
    const w = worldFor(1);
    const hin = fly(woken(ready(w, 'lichtung', OFFEN, OPEN), w), w, cushionOf(w, 'lichtung')!).s;
    expect(bettOf(hin.packs)).toBe('wolken');
    // ins Wolkenbett: zum Bett schauen und schlafen
    const bed = w.homes.wolken.bed;
    const spot = w.homes.wolken.wake.find(([x, y]) => standHeight(w, hin.openGates, x, y) !== null)!;
    const dir = dirOf(bed[0] - spot[0], bed[1] - spot[1]);
    const night = run({ ...hin, player: { x: spot[0], y: spot[1], dir } }, w, [{ type: 'action' }, ...ticks(40)]).s;
    expect(night.sleeping).toBe(true);
    const d = glitzi(run(night, w, ticks(20)).s)!;
    expect(d.nap).toBe(true); // schläft mit ihr am Wolkenbett
    expect(w.realm(d.x, d.y)).toBe('wolken');
    // morgens wacht er mit ihr auf und liegt sofort mit Sattel auf dem Kissen (#73)
    const morning = run(night, w, [{ type: 'move', dir: 's' }, ...ticks(20)]).s;
    expect(glitzi(morning)).toBeUndefined();
    expect(drache.route(w, morning)?.stops.home).toEqual(cushionOf(w, 'wolken'));
    expect(bettOf(morning.packs)).toBe('wolken');
    // neu geladen im Lichtungsbett (nach dem Flug ohne Schlaf): Er liegt dort und merkt sich dieses Bett
    const s0 = initialState(w, {
      openGates: OPEN as State['openGates'],
      met: [...ALL_MET],
      packs: hin.packs,
      position: [...w.homes.lichtung.bed],
    });
    const loaded = run(s0, w, ticks(2)).s;
    expect(w.realm(glitzi(loaded)!.x, glitzi(loaded)!.y)).toBe('lichtung');
    expect(bettOf(loaded.packs)).toBe('lichtung');
  });

  it('Hinführen nach der Landung: der erste Schalter (`first`) der Wolkenwelt ist eine Sehenswürdigkeit dort', () => {
    const w = worldFor(1);
    const first = BRIDGE_SIGHTS.find((x) => x.first)!;
    const hin = fly(woken(ready(w, 'lichtung', OFFEN, OPEN), w), w, cushionOf(w, 'lichtung')!).s;
    const cells = first.cells(w, hin);
    expect(cells.length).toBeGreaterThan(0);
    expect(cells.every(([x, y]) => w.realm(x, y) === 'wolken')).toBe(true);
  });
});

describe('Klangstein des Tors und Portal der Wolkenwelt (Lieferung 4)', () => {
  const SEEDS = seedsFor(seedRange(1, 20));
  it.each(SEEDS)(
    'Seed %i: Klangstein `wolken-offen` auf der Ankunftswolke; Portal `wolkenhimmel` auf der Ankunftswolke und 9 Felder vom Wolkenbett, alle Felder begehbar und vom Bett zu Fuß erreichbar',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      const stone = w.stones.get('wolken-offen');
      if (!stone || w.cell(...stone).story !== 'wolken-offen' || w.realm(...stone) !== 'wolken') bad.push('Klangstein');
      const p = w.portals.get('wolkenhimmel');
      const bed = w.homes.wolken.bed;
      if (!p) bad.push('kein Portal');
      else {
        if (Math.round(Math.hypot(p.home[0] - bed[0], p.home[1] - bed[1])) !== 9)
          bad.push('nicht im Kreis um das Bett');
        const open = ['eis', 'hoehle', 'wolken'] as const;
        const seen = new Set([key(w.homes.wolken.wake[0]!)]);
        const queue: Point[] = [w.homes.wolken.wake[0]!];
        for (let i = 0; i < queue.length; i++)
          for (const [dx, dy] of Object.values(DIRS)) {
            const [x, y] = [queue[i]![0] + dx, queue[i]![1] + dy];
            if (seen.has(key([x, y])) || w.realm(x, y) !== 'wolken' || !canStep(w, [...open], ...queue[i]!, x, y))
              continue;
            seen.add(key([x, y]));
            queue.push([x, y]);
          }
        const cells = (['gate', 'home'] as const).flatMap((side) =>
          [-1, 0, 1].flatMap((dy) =>
            [-1, 0, 1].map((dx): [string, Point] => [side, [p[side][0] + dx, p[side][1] + dy]]),
          ),
        );
        for (const [side, c] of cells) {
          if (w.cell(...c).portal?.id !== 'wolkenhimmel' || !seen.has(key(c))) bad.push(`${side} ${key(c)}`);
          if (w.cell(...c).garden) bad.push(`${side} ${key(c)} in der Wiese`);
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Glitzi fliegt aus Gletschertal und Grotte bis zum Wolkenbett (#52)', () => {
  const OPEN = ['eis', 'hoehle', 'wolken'];
  const OFFEN = { fahrt: { wolken: { stage: 'offen' } } };
  const AFAR_BEDS = ['eis', 'hoehle'] as const;
  /** gerade über die Felsen geht ohne Nebel (keine Torplatte, kein Land hinter einem geschlossenen Tor)? */
  const free = (w: World, bett: RegionId) =>
    clear(legOf(w, bett, cushionOf(w, bett), cushionOf(w, 'wolken')), OPEN as never, () => true);

  it('die Seeds der Flüge aus Gletschertal und Grotte liegen in allen vier Lagen des Gangs', () => {
    const lagen = new Set([1, ...AFAR_SEEDS].map((seed) => worldFor(seed).gates.get('wolken')!.out.join()));
    expect([...lagen].sort()).toEqual(['-1,0', '0,-1', '0,1', '1,0']);
  });

  it.each([1, ...AFAR_SEEDS].flatMap((seed) => AFAR_BEDS.map((bett) => [seed, bett] as const)))(
    'Seed %i, Bett %s: einsteigen am Kissen, bis aufs Kissen am Wolkenbett fliegen (gerade, wo alles erkundet ist, sonst durch die Tür seiner Welt), er übernimmt das Bett und liegt sofort mit Sattel dort (#73), ein gehaltener Pfeil fliegt nicht zurück',
    (seed, bett) => {
      const w = worldFor(seed);
      const cloud = cushionOf(w, 'wolken')!;
      // alles erkundet (Nebel aus): gerade, wo es ohne Nebel geht; im Nebel ringsum nur Bett und Gang: durch die Tür
      const fog = new Fog();
      for (const p of [cushionOf(w, bett)!, cloud]) fog.reveal(...p, 12);
      for (const [name, seen] of [
        ['erkundet', undefined],
        ['Nebel', (x: number, y: number) => fog.has(x, y) || w.cell(x, y).region !== 'border'],
      ] as const) {
        const s0 = woken(ready(w, bett, OFFEN, OPEN), w);
        expect(saddled(s0), name).toBe(true);
        const s1 = run(s0, w, [TICK], seen).s; // er entscheidet am Boden
        const straight = !seen && free(w, bett);
        const r = drache.route(w, s1)!;
        expect(r.path, name).toEqual(buddyRoute(w, bett, straight)!.path);
        expect(r.stops, name).toEqual({ home: cushionOf(w, bett), out: cloud });
        let swapped = 0; // die Strecke wechselt unterwegs nie
        const hin = fly(s1, w, cushionOf(w, bett)!, seen, (cur) => {
          if (cur.ride && drache.route(w, cur)?.path !== r.path) swapped++;
        });
        expect(swapped, name).toBe(0);
        expect(rides(hin.events), name).toEqual(expect.arrayContaining(['board', 'go', 'arrive', 'alight']));
        expect(bettOf(hin.s.packs), name).toBe('wolken');
        expect(w.realm(hin.s.player.x, hin.s.player.y), name).toBe('wolken');
        expect(glitzi(hin.s), name).toBeUndefined();
        expect(drache.route(w, hin.s)?.stops, name).toEqual({ home: cloud, out: cushionOf(w, 'lichtung') });
        expect(rides(holdToward(hin.s, w, cloud).events), name).not.toContain('board');
      }
    },
  );

  it('gerade nur über offene Gegenden und erkundete Felder, nie über eine Torplatte oder Land hinter einem geschlossenen Tor', () => {
    const all = () => true;
    let [plate, closed, ok] = [0, 0, 0];
    for (const seed of [1, 3, 7, ...AFAR_SEEDS])
      for (const bett of AFAR_BEDS) {
        const w = worldFor(seed);
        const leg = legOf(w, bett, cushionOf(w, bett), cushionOf(w, 'wolken'))!;
        const shut = [...leg.gates].filter((g) => !OPEN.includes(g));
        expect(clear(leg, OPEN as never, all)).toBe(!leg.plate && !shut.length);
        if (leg.plate) plate++;
        else if (shut.length) {
          closed++;
          // mit offenem Tor ginge es: Es liegt nur am Tor
          expect(clear(leg, [...OPEN, ...shut] as never, all)).toBe(true);
        } else {
          ok++;
          // ein Feld im Nebel genügt, dann nicht
          const [fx, fy] = leg.cells[Math.floor(leg.cells.length / 2)]!;
          expect(clear(leg, OPEN as never, (x, y) => x !== fx || y !== fy)).toBe(false);
          // ohne das Tor seiner eigenen Welt nicht (dahinter liegt sein Bett)
          expect(clear(leg, OPEN.filter((g) => g !== bett) as never, all)).toBe(false);
        }
      }
    expect(plate).toBeGreaterThan(0);
    expect(closed).toBeGreaterThan(0);
    expect(ok).toBeGreaterThan(0);
  });

  it('der gerade Flug deckt keinen Nebel auf: über den erkundeten Felsring lichtet sich nichts', () => {
    // ein Seed, in dem das gerade Stück über den Felsring geht (Fels zwischen den Gegenden)
    const [w, bett] = [1, ...AFAR_SEEDS]
      .flatMap((seed) => AFAR_BEDS.map((b) => [worldFor(seed), b] as const))
      .find(
        ([w, b]) =>
          free(w, b) &&
          legOf(w, b, cushionOf(w, b), cushionOf(w, 'wolken'))!.cells.some(
            ([x, y]) => w.cell(x, y).region === 'border',
          ),
      )!;
    const leg = legOf(w, bett, cushionOf(w, bett), cushionOf(w, 'wolken'))!;
    const ring = leg.cells.filter(([x, y]) => w.cell(x, y).region === 'border');
    expect(ring.length).toBeGreaterThan(2);
    // erkundet: nur das gerade Stück und die Betten (wie nach einem Gang am Felsring entlang)
    const fog = new Fog();
    for (const [x, y] of leg.cells) fog.reveal(x, y, 1);
    for (const b of [bett, 'wolken'] as const) fog.reveal(...w.homes[b].bed, 12);
    const seen = (x: number, y: number) => fog.has(x, y);
    const s1 = run(woken(ready(w, bett, OFFEN, OPEN), w), w, [TICK], seen).s;
    expect(drache.route(w, s1)!.path).toEqual(buddyRoute(w, bett, true)!.path);
    const before = fog.size;
    const gates = [...w.gates.values()];
    let [onLeg, lifted] = [0, 0];
    fly(s1, w, cushionOf(w, bett)!, seen, (cur) => {
      if (!cur.ride) return;
      const air = cur.ride.id === 'wolken';
      liftAt(fog, gates, cur.player.x, cur.player.y, undefined, air);
      if (cur.ride.pos <= leg.end) {
        onLeg++;
        lifted = fog.size - before;
      }
    });
    expect(lifted).toBe(0); // über dem erkundeten Stück: nichts aufgedeckt
    expect(onLeg).toBeGreaterThan(leg.end / 2);
    // zu Fuß lichtet sich der Nebel wie immer
    expect(liftAt(fog, gates, ...ring[0]!, undefined, false).length).toBeGreaterThan(0);
  });

  it('auf dem Bogen (#175 D6): jedes Feld, über das er gerade bis zur Tür fliegt, ist im geprüften Stück (`clear`)', () => {
    // gemessen über Seeds 1–120: vor der Tür verlässt der Bogen die Treppe um 1 bis 4 Felder (etwa 104 eis, 90 und 111
    // hoehle); diese Felder prüft `clear` mit, sonst deckte der gerade Flug dort Nebel auf
    let aside = 0;
    for (const seed of [1, 90, 104, 111, ...AFAR_SEEDS])
      for (const bett of AFAR_BEDS) {
        const w = worldFor(seed);
        const leg = legOf(w, bett, cushionOf(w, bett), cushionOf(w, 'wolken'))!;
        if (!free(w, bett)) continue;
        const r = buddyRoute(w, bett, true)!;
        // geht der Bogen gerade nicht (etwa Seed 48 eis), fliegt er wie sonst durch die Tür seiner Welt
        if (!leg.route) {
          expect(r.path, `Seed ${seed} ${bett}`).toEqual(buddyRoute(w, bett)!.path);
          continue;
        }
        expect(r, `Seed ${seed} ${bett}`).toBe(leg.route);
        // bis zur Öffnung des Tors, dann im Gang
        const g = w.gates.get('wolken')!;
        expect(leg.end, `Seed ${seed} ${bett}`).toBeGreaterThan(0);
        expect(inMouth(g, r.path[leg.end]!), `Seed ${seed} ${bett}`).toBe(true);
        expect(
          r.path.slice(0, leg.end).some((p) => inMouth(g, p)),
          `Seed ${seed} ${bett}`,
        ).toBe(false);
        const vetted = new Set(leg.cells.map(key));
        const up = r.path.slice(0, leg.end + 1);
        expect(
          up.filter((p) => !vetted.has(key(p))),
          `Seed ${seed} ${bett}`,
        ).toEqual([]);
        const stair = new Set(flightPath([cushionOf(w, bett)!, leg.door]).map(key));
        aside += up.filter((p) => !stair.has(key(p))).length;
      }
    expect(aside).toBeGreaterThan(0); // der Bogen fliegt wirklich neben der Treppe
  });

  it('Rückfall: geht kein Weg bis zum Wolkenbett (Torplatte im Gang), fliegt er zum Lichtungsbett und liegt dort gleich wieder mit Sattel', () => {
    const real = worldFor(1);
    const g = real.gates.get('wolken')!;
    // im Gang des Wolkentors liegt (nur hier) eine Torplatte quer: Kein Flug kommt hindurch
    const block = new Set<string>();
    for (let u = -3; u <= 3; u++)
      block.add(key([g.mid[0] + g.out[0] * 3 - g.out[1] * u, g.mid[1] + g.out[1] * 3 + g.out[0] * u]));
    const w: World = {
      ...real,
      cell: (x, y) => (block.has(`${x},${y}`) ? { ...real.cell(x, y), plate: 'wolken' } : real.cell(x, y)),
    };
    for (const bett of AFAR_BEDS) {
      const r = buddyRoute(w, bett, true)!;
      expect(r.stops.out).toEqual(cushionOf(w, 'lichtung'));
      expect(r.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
      const s0 = woken(ready(w, bett, OFFEN, OPEN), w);
      const hin = fly(s0, w, cushionOf(w, bett)!);
      expect(bettOf(hin.s.packs)).toBe('lichtung');
      expect(w.realm(hin.s.player.x, hin.s.player.y)).toBe('lichtung');
      expect(glitzi(hin.s)).toBeUndefined(); // kein Wesen: Er liegt mit Sattel auf dem Kissen
      expect(saddled(hin.s)).toBe(true);
    }
  });
});

describe('Glitzi fliegt: Schleife der Festfahrt (#175 D6)', () => {
  it('loopWay: tangential hinein, einmal ganz herum und weiter bis zur Tangente zum Ziel, auf Felder gerundet', () => {
    const mid: Point = [0, 0];
    for (const [from, to] of [
      [
        [0, 20],
        [20, 0],
      ],
      [
        [-15, 3],
        [0, -25],
      ],
    ] as [Point, Point][]) {
      const loop = loopWay(from, mid, LOOP_R, to);
      // auf dem Kreis (auf Felder gerundet)
      for (const [x, y] of loop) expect(Math.abs(Math.hypot(x, y) - LOOP_R)).toBeLessThanOrEqual(0.75);
      // mehr als einmal herum, immer in dieselbe Richtung
      const angles = loop.map(([x, y]) => Math.atan2(y, x));
      const steps = angles.slice(1).map((a, i) => Math.atan2(Math.sin(a - angles[i]!), Math.cos(a - angles[i]!)));
      const turn = steps.reduce((a, b) => a + b, 0);
      expect(Math.abs(turn)).toBeGreaterThan(2 * Math.PI - 0.3);
      expect(steps.every((d) => Math.sign(d) === Math.sign(turn) || Math.abs(d) < 1e-9)).toBe(true);
      // hinein tangential: von `from` zum ersten Punkt fast senkrecht zum Halbmesser dort
      const [p0, pn] = [loop[0]!, loop.at(-1)!];
      const cos = (a: Point, b: Point, c: Point) =>
        ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) /
        (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]));
      expect(Math.abs(cos(from, p0, [2 * p0[0] - mid[0], 2 * p0[1] - mid[1]]))).toBeLessThan(0.25);
      // hinaus tangential zum Ziel
      expect(Math.abs(cos(mid, pn, to))).toBeLessThan(0.25);
    }
  });
});
