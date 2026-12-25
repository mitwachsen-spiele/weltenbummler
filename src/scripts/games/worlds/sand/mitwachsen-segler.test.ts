// Der Sandsegler, das Pendel der Wüstenwelt (#217 Aufgabe 9, Entwurf „Das Fahrzeug: der Sandsegler“): Eintrag in
// `RIDES` (Pendel, vom ersten Besuch an, Glitzi im Ausguck-Korb, Tempo wie Schlitten und Zug, keine feste Dauer, eigenes
// Signal), Halte (in der Oase im Kreis der Portale ums Zeltbett, nicht auf der Sandspur, nicht neben Gleis und Halt der
// Dattelbahn; auf der Lichtung am Portalstein der Wüste; Platz neben allen Plattformen und allen anderen Fahrzeugen),
// Strecke (auf dem Boden, Schritt für Schritt befahrbar, durch den Sandsteinbogen neben der Torplatte vorbei, in weiten
// Bögen, gleichmäßig bremsend), nichts außerhalb der Wüste rückt (die Strecken aller anderen Fahrzeuge bleiben, wie sie
// ohne das Paket der Wüste sind), Fahren über `step` hin und zurück (die erste Fahrt gemerkt), Bild für Bild geschmeidig
// wie Zug und Schlitten (abgetastet je Bild, auch beim Einsteigen und beim Wenden am Halt), Bild (Halteplätze, goldener
// Tritt bis zur ersten Fahrt, Segel orange und creme, bläht sich in Kurven, hängt abends schlaff, flattert bei der
// Ankunft einmal, Glitzi im Ausguck-Korb zeigt in der Oase zur Pyramide, kein Rot, fein) und Töne (das „Huii“ nur beim
// Anfahren, das Glöckchen einmal beim Ankommen, unterwegs still, Pentatonik, leise).
// Ganze Welten mit allen Paketen: Stichprobe und die Lagen der Wüste neben dem Gang (140, 320, 628), im tiefen Lauf
// Seeds 1–20. Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { bendFor, tightest } from '../../../../lib/games/bend';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import {
  BASKET,
  BASKET_Z,
  BILLOW_STEPS,
  BOOM_Z,
  HEAD_Z,
  MAST_F,
  SEGLER_COLORS,
  SHEET_MAX,
  SHEET_STEP,
  SEGLER_SPARE,
  STRIPES,
  seglerParts,
} from '../../../../data/games/worlds/sand/mitwachsen-segler-model';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { platformCells } from '../../mitwachsen-portal';
import { preloadOf } from '../../mitwachsen-preload';
import { SIGHT, haltSight, parked, stopsOf } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { withPillion, type RideAt, type RideBody } from '../../mitwachsen-ride-view';
import { linkedBy, vehiclesOf, type RideRoute } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  FAHRT_PACK,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  SAMPLE_SEEDS,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import {
  EASE,
  HALT_RING,
  SEGLER,
  SEGLER_SPEC,
  WIDE_BEND,
  haltSpots,
  seglerRoute,
  seglerStop,
} from './mitwachsen-segler';
import { besideOf, segler } from './mitwachsen-segler-fahrt';
import { boomSide } from './mitwachsen-segler-segel';
import { STOP_REACH } from '../../mitwachsen-ride-stand';
import { reedRoad } from './mitwachsen-segler-weg';
/** Wo er fahren darf, zur Not auch über Schilf (`reedRoad`, Seed 56) */
const drivable = (w: World, x: number, y: number) => reedRoad(w).ok(x, y);
import {
  DUSK,
  FLUTTER,
  GLOECKCHEN,
  HUII,
  SEGLER_ID,
  SEGLER_NIGHT,
  TURN_TICKS,
  billowAt,
  flutterAt,
  rampAt,
  pointTurn,
  seglerBodies,
  seglerFx,
  seglerGoodNight,
} from './mitwachsen-segler-look';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

const RULES = [pack, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
/** Rot überwiegt Grün nie deutlich (kein Rot am Sandsegler; Orange ist Rot mit viel Grün) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 110;
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test der Sandberge */
const labOf = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const [fx, fy, fz] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ].map(f) as [number, number, number];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)] as const;
};
const deltaE = (a: string, b: string) => Math.hypot(...labOf(a).map((v, i) => v - labOf(b)[i]!));
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const OTHERS = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK];
const SAVED = { ...DUG, ...BUILT };
/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt der Wüste */
const worldFor = (seed: number) => worldOf(seed, [...OTHERS, SAND_PACK], SAVED);
/**
 * Stichprobe, die Lagen der Wüste neben dem Gang (140, 320, 628), im tiefen Lauf Seeds 1–20; dazu 56 (Schilf und ein
 * Teich zu beiden Seiten der Torplatte: nur zur Not über Schilf, `reedRoad`)
 */
const SEEDS = seedsFor(seedRange(1, 20), [...SAMPLE_SEEDS, 140, 320, 628, 56]);

/** Ein Feld neben dem Sitz `seat` (in seiner Gegend, begehbar, nicht auf Halt oder Strecke) und die Richtung zu ihm */
function besideSeat(w: World, r: RideRoute, seat: Point): { at: Point; dir: Dir } {
  const realm = w.realm(...seat);
  const halt = new Set([...stopsOf(r).home.cells, ...stopsOf(r).out.cells]);
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const at: Point = [seat[0] - dx, seat[1] - dy];
    if (halt.has(key(at)) || r.on.has(key(at)) || w.realm(...at) !== realm) continue;
    if (standHeight(w, OPEN, ...at) !== null && canStep(w, OPEN, ...at, ...seat)) return { at, dir };
  }
  throw new Error('kein Platz neben dem Sitz');
}

/** Wach neben dem Sitz `seat`, ohne Tiere, alle Tore offen; `packs`: Stand der Pakete (sonst der erste Besuch) */
function nextTo(w: World, seat: Point, packs: Record<string, unknown> = {}): { s: State; dir: Dir } {
  const r = seglerRoute(w)!;
  const { at, dir } = besideSeat(w, r, seat);
  const s = initialState(w, { packs });
  return {
    s: { ...s, sleeping: false, wokeAt: -100, openGates: OPEN, player: { x: at[0], y: at[1], dir }, animals: [] },
    dir,
  };
}

function play(s: State, w: World, cmds: readonly Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const rides = (events: readonly GameEvent[]) =>
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === SEGLER);

/** Bis die Figur ausgestiegen ist; liefert Zustand, Ereignisse und die Takte unterwegs (go → arrive) */
function ride(s: State, w: World, max = 1200) {
  const events: GameEvent[] = [];
  let [go, arrive] = [-1, -1];
  for (let i = 0; i < max && (s.ride || !events.length); i++) {
    const r = step(s, w, TICK, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
    for (const e of rides(r.events)) {
      if (e.what === 'go') go = s.tick;
      if (e.what === 'arrive') arrive = s.tick;
    }
  }
  return { s, events, ticks: arrive - go };
}

const bodyOf = (bodies: readonly RideBody[], id: string) => bodies.find((b) => b.id === id);
/** Glitzi als Begleiter, mit im Fahrzeug (wie die Fahr-Engine ihn setzt) */
const withGlitzi = (s: State): State => ({
  ...s,
  animals: [{ ...initialState(worldFor(1)).animals[0]!, id: 'drache', aboard: true as const, aloft: true as const }],
});

describe('Sandsegler: Eintrag', () => {
  it('ein Pendel der Wüste, vom ersten Besuch an da, Glitzi hat einen Platz, Tempo wie Schlitten und Zug, keine feste Dauer, „Huii“ E4 → A4 und Glöckchen C5', () => {
    expect(SEGLER_SPEC).toMatchObject({
      id: 'segler',
      gate: 'sand',
      pace: 0.8,
      out: 'bereit',
      pennant: 'pyramide',
      always: true,
      perch: true,
      color: '#e07b39', // ruhiges Orange für Ruf und Hinführen (das Segel selbst seit dem Review kräftiger, `SEGLER_COLORS`)
    });
    expect(SEGLER_SPEC.pace).toBe(RIDES.find((r) => r.id === 'hoehle')!.pace);
    expect(SEGLER_SPEC.ticks[0]).toBeLessThan(30); // keine feste Dauer, die das Tempo erzwingt
    expect(SEGLER_SPEC.loop ?? SEGLER_SPEC.slide ?? SEGLER_SPEC.ferry ?? SEGLER_SPEC.tunnel).toBeUndefined();
    expect(SEGLER_SPEC.signal).toEqual([329.63, 440, 523.25]);
    expect(SEGLER_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([SAND_PACK]).map((v) => v.spec.id)).toEqual(['segler', 'duenenrutsche', 'dattelbahn']);
    expect(pack.rules?.vehicle).toBe(segler);
    expect(pack.sights!.map((x) => x.id)).toContain('halt:segler');
    expect('ready' in segler).toBe(false); // er ist immer da (`RideSpec.always`), kein Bote
    expect('needs' in segler).toBe(false); // er braucht nur die Lichtung und seine eigene Welt
  });

  it('Farben: Orange und Creme, Palmholz, Sandstein; kein Rot und kein Gold außer am Tritt bis zur ersten Fahrt', () => {
    const colors = Object.values(SEGLER_COLORS).flatMap((c) => (typeof c === 'string' ? [c] : [...c]));
    expect(colors.filter((c) => !notRed(c))).toEqual([]);
    expect(colors).not.toContain(GOLD.side);
    expect(colors).not.toContain(GOLD.top);
  });

  it('Segel: Orange und Creme deutlich kein Gold (ΔE ≥ 15 von jedem Gold des Spiels), Orange röter als Gold', () => {
    const sail = [...SEGLER_COLORS.orange, ...SEGLER_COLORS.cream];
    const near = sail.filter((c) => Math.min(...GOLDS.map((g) => deltaE(c, g))) < 15);
    expect(near).toEqual([]);
    const hue = (hex: string) => {
      const [, a, b] = labOf(hex);
      return Math.atan2(b, a);
    };
    for (const c of SEGLER_COLORS.orange) expect(hue(c)).toBeLessThan(hue(GOLD.top));
  });

  it('verbindet die Wüste mit der Lichtung, sobald das Sandtor offen ist (ohne es nicht)', () => {
    expect(linkedBy([SAND_PACK], { packs: {}, openGates: OPEN })('sand')).toBe(true);
    expect(linkedBy([SAND_PACK], { packs: {}, openGates: ['eis'] })('sand')).toBe(false);
  });
});

describe('Sandsegler: Halte und Strecke', () => {
  afterEach(() => forgetWorlds(1));

  it.each(SEEDS)(
    'Seed %i: Oase → Sandspur → Gang → Sandsteinbogen neben der Torplatte → Weltpfad → Portalstein; auf dem Boden, weite Bögen, Platz neben allen Plattformen und Fahrzeugen',
    (seed) => {
      const w = worldFor(seed);
      const r = seglerRoute(w)!;
      expect(r).toBeDefined();
      expect(r.air).toBeUndefined(); // er fährt auf dem Boden
      expect(r.oneway).toBeUndefined();
      expect(r.ease).toBe(EASE);
      expect(r.even).toBe(true); // gleichmäßig in den Halt wie der Zug (#217 Aufgabe 1)
      expect(r.both).toBe(true);
      // Halt in der Oase: im Kreis der Portale ums Zeltbett, nicht auf der Sandspur, nicht neben der Dattelbahn
      const home = w.homes.sand;
      expect(w.realm(...r.stops.home)).toBe('sand');
      const d = Math.hypot(r.stops.home[0] - home.bed[0], r.stops.home[1] - home.bed[1]);
      expect(d).toBeGreaterThanOrEqual(HALT_RING.from);
      expect(d).toBeLessThanOrEqual(HALT_RING.to);
      expect(haltSpots(w).map(key)).toContain(key(r.stops.home));
      expect(w.cell(...r.stops.home).ground).not.toBe('path');
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const c = w.cell(r.stops.home[0] + dx, r.stops.home[1] + dy);
          expect(!!c.ride || c.deco === 'dattelhalt').toBe(false); // Gleis und Halt der Dattelbahn nicht daneben
        }
      // Halt auf der Lichtung am Portalstein der Wüste, außerhalb der Wiese und des Kreises der Portalsteine
      const portal = w.portals.get('sand')!;
      const lbed = w.homes.lichtung.bed;
      expect(w.realm(...r.stops.out)).toBe('lichtung');
      expect(seglerStop(w)).toEqual(r.stops.out);
      expect(Math.hypot(r.stops.out[0] - portal.home[0], r.stops.out[1] - portal.home[1])).toBeLessThanOrEqual(
        2 * STOP_REACH,
      );
      expect(Math.hypot(r.stops.out[0] - lbed[0], r.stops.out[1] - lbed[1])).toBeGreaterThan(
        w.homes.lichtung.portalRing + 2,
      );
      // beide Halte ganz eben: Wagen und Halteplatz liegen flach auf allen neun Feldern (kein Feld verdeckt die Räder)
      for (const stop of [r.stops.home, r.stops.out]) {
        const hs = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => standHeight(w, OPEN, stop[0] + dx, stop[1] + dy)));
        expect(Math.max(...hs.map(Number)) - Math.min(...hs.map(Number)), key(stop)).toBe(0);
      }
      // ein Körper: Am Halt belegt er Sitz und das Feld davor
      const out = stopsOf(r).out;
      expect([...out.cells].sort()).toEqual([key(r.stops.out), key(r.path.at(-2)!)].sort());
      // Schritt für Schritt, befahrbar, höchstens eine Stufe, über keine Torplatte, durch den Sandsteinbogen
      const bad: string[] = [];
      r.path.forEach((p, i) => {
        if (!drivable(w, ...p)) bad.push(`nicht befahrbar ${key(p)}`);
        const q = r.path[i - 1];
        if (!q) return;
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
        if (Math.abs((standHeight(w, OPEN, ...p) ?? 0) - (standHeight(w, OPEN, ...q) ?? 0)) > 1) bad.push(`Stufe ${i}`);
      });
      expect(bad).toEqual([]);
      expect(r.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
      expect(r.path.some(([x, y]) => w.cell(x, y).gate === 'sand')).toBe(true);
      expect(r.path.some(([x, y]) => w.cell(x, y).garden)).toBe(false); // nie über eine Wiese
      // Platz neben allen Plattformen: Halt (3 × 3 um den Sitz) auf keiner Plattform
      const plates = new Set(
        [...w.portals.values()].flatMap((p) =>
          [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key([f.x, f.y]))),
        ),
      );
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          expect(plates.has(key([r.stops.out[0] + dx, r.stops.out[1] + dy]))).toBe(false);
      // Halte, Strecke und Warteplätze meiden Halte, Sitze, Strecken und Warteplätze aller anderen Fahrzeuge (auch des
      // Traktors und des Glutballons, deren Halte nur ihr Paket kennt); Glitzis Flug hält nur an Betten und fliegt
      const ours = new Set(
        [...out.cells, ...stopsOf(r).home.cells, ...r.seats.out.map(key), ...r.seats.home.map(key)].map(String),
      );
      const route = new Set(r.path.map(key));
      const others = vehiclesOf([...OTHERS, SAND_PACK]).filter((v) => !['segler', 'wolken'].includes(v.spec.id));
      expect(others.length).toBeGreaterThanOrEqual(10);
      for (const v of others) {
        const o = v.route(w, { packs: SAVED, openGates: OPEN });
        if (!o) continue;
        const halts = [...stopsOf(o).home.cells, ...stopsOf(o).out.cells];
        const cells = [...halts, ...(o.air ? [] : o.path.map(key)), ...o.seats.home.map(key), ...o.seats.out.map(key)];
        expect(
          cells.filter((c) => ours.has(c)),
          v.spec.id,
        ).toEqual([]);
        // er fährt durch keinen Halt eines anderen Fahrzeugs
        expect(
          halts.filter((c) => route.has(c)),
          v.spec.id,
        ).toEqual([]);
      }
      // Warteplätze in der Gegend ihres Halts, nicht auf der Strecke
      expect(r.seats.home.length).toBeGreaterThanOrEqual(4);
      expect(r.seats.out.length).toBeGreaterThanOrEqual(4);
      for (const p of r.seats.home) expect(w.realm(...p)).toBe('sand');
      for (const p of r.seats.out) expect(w.realm(...p)).toBe('lichtung');
      for (const p of [...r.seats.home, ...r.seats.out]) expect(r.on.has(key(p))).toBe(false);
      // in weiten Bögen: der Bogen beginnt und endet an den Halten, nirgends enger als `WIDE_BEND` (gemessen in der
      // Stichprobe 2,8 bis 4: knapp darunter, wo Felsen oder Dünen vor dem Gang stehen)
      const b = bendFor(r)!;
      expect(b.arcs).toHaveLength(r.path.length);
      expect(tightest(b.curve)).toBeGreaterThan(WIDE_BEND - 0.75);
      const [first, last] = [b.curve.at(0), b.curve.at(b.curve.length)];
      expect(Math.hypot(first.x - r.stops.home[0], first.y - r.stops.home[1])).toBeLessThan(1e-6);
      expect(Math.hypot(last.x - r.stops.out[0], last.y - r.stops.out[1])).toBeLessThan(1e-6);
      expect(r.seen!.every((v, i) => i === 0 || v >= r.seen![i - 1]!)).toBe(true);
      expect(r.seen!.at(-1)!).toBeGreaterThanOrEqual(b.curve.length - 1e-6);
    },
  );

  it.each([1, 42, 140])(
    'Seed %i: nichts außerhalb der Wüste rückt: jedes andere Fahrzeug fährt und hält wie ohne das Paket der Wüste',
    (seed) => {
      const w = worldFor(seed);
      const bare = worldOf(seed, OTHERS, SAVED);
      const same = (v: ReturnType<typeof vehiclesOf>[number], a: World, b: World) => {
        const [x, y] = [v.route(a, { packs: SAVED, openGates: OPEN }), v.route(b, { packs: SAVED, openGates: OPEN })];
        return JSON.stringify([x?.path, x?.stops, x?.seats]) === JSON.stringify([y?.path, y?.stops, y?.seats]);
      };
      const moved = vehiclesOf(OTHERS)
        .filter((v) => !same(v, w, bare))
        .map((v) => v.spec.id);
      expect(moved).toEqual([]);
      expect(seglerRoute(w)).toBeDefined();
    },
  );

  it('nur mit offenem Sandtor und gebauter Wüste; ohne Paket keine Strecke', () => {
    const w = worldFor(1);
    expect(segler.route(w, { packs: {}, openGates: ['eis', 'hoehle', 'wolken', 'lava', 'wald'] })).toBeUndefined();
    expect(segler.route(w, { packs: {}, openGates: OPEN })).toBe(seglerRoute(w));
    expect(seglerRoute(worldOf(1, OTHERS, SAVED))).toBeUndefined();
  });
});

describe('Sandsegler: fahren', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = seglerRoute(w)!;
  });
  afterAll(() => forgetWorlds());

  it('vom ersten Besuch an steht er an beiden Halten; Tiere meiden Halt und Strecke; der Sitz steigt ein', () => {
    const sand = nextTo(w, r.stops.home).s;
    const lichtung = nextTo(w, r.stops.out).s;
    expect(stageOf(sand.packs, SEGLER)).toBeUndefined();
    expect(parked(SEGLER_SPEC, r, sand, w)?.end).toBe('home');
    expect(parked(SEGLER_SPEC, r, lichtung, w)?.end).toBe('out');
    const sight = haltSight(segler);
    expect(sight.cells(w, sand)).toEqual([r.stops.home]);
    expect(sight.cells(w, lichtung)).toEqual([r.stops.out]);
    const engine = FAHRT_PACK.rules!.ride!(vehiclesOf([SAND_PACK]));
    const walker = { ...initialState(w).animals[0]!, mode: 'wander' as const };
    for (const p of [r.stops.home, r.path[1]!, r.stops.out, r.path.at(-2)!])
      expect(engine.blocks(lichtung, w, walker, ...p)).toBe(true);
    const mid = r.path[Math.floor(r.path.length / 2)]!;
    expect(engine.blocks(lichtung, w, walker, ...mid)).toBe(true);
  });

  it('hin: hineinlaufen steigt ein, 2 s später fährt er los, durch den Bogen auf die Lichtung, die erste Fahrt ist gemerkt; zurück in die Oase', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]);
    expect(seated.s.ride).toMatchObject({ id: SEGLER, to: 'out', phase: 'seated' });
    expect(rides(seated.events).map((e) => e.what)).toEqual(['board']);
    const there = ride(seated.s, w);
    expect(there.s.ride).toBeUndefined();
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('lichtung');
    expect(cheb([there.s.player.x, there.s.player.y], r.stops.out)).toBeLessThanOrEqual(2);
    expect(there.s.docked?.[SEGLER]).toBe('out');
    expect(ridden(there.s.packs, SEGLER)).toBe(true);
    expect(haltSight(segler).done!(there.s)).toBe(true);
    const whats = rides(there.events).map((e) => e.what);
    expect(whats).toContain('go');
    expect(whats.at(-1)).toBe('alight');
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'lichtung')).toBe(true);
    // gemessen: Seed 1 knapp 16 s unterwegs (8 Felder je s längs des Bogens, sanft an- und abfahren)
    expect(there.ticks / 10).toBeGreaterThan(10);
    expect(there.ticks / 10).toBeLessThan(30);
    // zurück: von der Lichtung in die Oase
    const { s: back, dir: d2 } = nextTo(w, r.stops.out, there.s.packs);
    const home = ride(play(back, w, [{ type: 'move', dir: d2, fresh: true }]).s, w);
    expect(w.realm(home.s.player.x, home.s.player.y)).toBe('sand');
    expect(home.s.docked?.[SEGLER]).toBe('home');
    expect(Math.abs(home.ticks - there.ticks)).toBeLessThanOrEqual(3 + 10);
  });

  it.each(seedsFor([...seedRange(1, 20), 140], [1, 2, 7, 12, 140]))(
    'Seed %i: an beiden Halten steigt die Figur seitlich neben dem Wagen aus, gegenüber dem Segel (Review der Wüste)',
    (seed) => {
      const ws = worldFor(seed);
      const rs = seglerRoute(ws)!;
      const b = bendFor(rs)!;
      const { s, dir } = nextTo(ws, rs.stops.home);
      const there = ride(play(s, ws, [{ type: 'move', dir, fresh: true }]).s, ws);
      const { s: back, dir: d2 } = nextTo(ws, rs.stops.out, there.s.packs);
      const home = ride(play(back, ws, [{ type: 'move', dir: d2, fresh: true }]).s, ws);
      for (const [end, got] of [
        ['out', there.s],
        ['home', home.s],
      ] as const) {
        const [x, y] = rs.stops[end];
        const [dx, dy] = [got.player.x - x, got.player.y - y];
        // seitlich: in der Karte östlich oder westlich, höchstens eine Reihe davor oder dahinter
        expect([seed, end, Math.abs(dx), Math.abs(dy) <= 1]).toEqual([seed, end, 1, true]);
        // gegenüber dem Segel, wo dort frei ist (die erste Wahl der Liste, die die Engine nimmt)
        const side = boomSide(b, end);
        const wish = besideOf({ ...got, ride: undefined }, ws, end);
        expect(wish[0]![0] - x).toBe(-side || 1);
        if (side) expect(Math.sign(dx), `${seed} ${end}`).toBe(-side);
      }
      // das Bild dreht den Wagen am Halt so, wie die Regeln rechnen: der Baum zur Seite von `boomSide`
      const parkedAt = (st: State) => {
        const later = { ...st, tick: st.tick + TURN_TICKS + 5 };
        return bodyOf(seglerBodies(later, ws, AT), SEGLER_ID)!;
      };
      for (const [end, st] of [
        ['out', there.s],
        ['home', home.s],
      ] as const) {
        const body = parkedAt(st);
        const sheet = Number(body.key.split(':')[4]); // ride:segler:<Blähen>:<Flattern>:<Ausstellen>:…
        const boom = Math.cos(Math.PI + (body.yaw ?? 0) - sheet * SHEET_STEP);
        if (boomSide(b, end)) expect(Math.sign(boom)).toBe(boomSide(b, end));
      }
    },
  );

  it('in den ersten 2 s steigt ein Pfeil weg wieder aus; gelenkt wird nie; Vorladen am Halt holt die Fahr-Engine', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const back = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
    const off = play(seated, w, [{ type: 'move', dir: back, fresh: true }]);
    expect(off.s.ride).toBeUndefined();
    expect(rides(off.events).map((e) => e.what)).toEqual(['leave']);
    // unterwegs lenkt kein Pfeil: Die Strecke bleibt dieselbe
    let cur = play(
      seated,
      w,
      Array.from({ length: 40 }, () => TICK),
    ).s;
    expect(cur.ride?.phase).toBe('go');
    const pos = cur.ride!.pos;
    cur = play(cur, w, [{ type: 'move', dir: back, fresh: true }, TICK]).s;
    expect(cur.ride?.id).toBe(SEGLER);
    expect(cur.ride!.pos).toBeGreaterThan(pos);
    const near: Point = [r.stops.out[0] + 3, r.stops.out[1]];
    expect(preloadOf([pack], w, { packs: {}, openGates: OPEN }, [near])).toContain('fahrt');
  });
});

describe('Sandsegler: Bild für Bild (wie Zug und Schlitten)', () => {
  afterEach(() => forgetWorlds(1));
  type Frame = { x: number; y: number; yaw: number; go: boolean; billow: number; sheet: number };

  /** Fährt eine Fahrt vom Halt `from` und tastet dabei je Bild ab (zwei je Takt), vom Einsteigen bis nach dem Wenden */
  function frames(w: World, from: Point, packs: Record<string, unknown> = {}): Frame[] {
    const { s, dir } = nextTo(w, from, packs);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const out: Frame[] = [];
    const sample = (st: State, frac: number) => {
      const t = bodyOf(seglerBodies(st, w, { ...AT, now: (st.tick + frac) * 100, frac, calm: true }), SEGLER_ID)!;
      // Blähen aus dem Schlüssel des Modells (`ride:segler:<billow>:…`)
      out.push({
        x: t.x,
        y: t.y,
        yaw: t.yaw!,
        go: st.ride?.phase === 'go',
        billow: Number(t.key.split(':')[2]),
        sheet: Number(t.key.split(':')[4]), // ausgestellt (`ride:segler:<billow>:<flutter>:<sheet>:…`)
      });
    };
    sample(play(s, w, []).s, 0); // am Halt, bevor sie einsteigt
    for (let k = 0; k < 1200 && cur.ride; k++) {
      for (const frac of [0, 0.5]) sample(cur, frac);
      cur = play(cur, w, [TICK]).s;
    }
    expect(cur.ride).toBeUndefined();
    for (let k = 0; k < TURN_TICKS + 2; k++) {
      for (const frac of [0, 0.5]) sample(cur, frac);
      cur = play(cur, w, [TICK]).s;
    }
    return out;
  }

  const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  it.each(SEEDS)(
    'Seed %i: ohne Sprung, ohne Ecke, ohne Ruck, sanft an- und gleichmäßig in den Halt, hin und zurück, auch beim Wenden',
    (seed) => {
      const w = worldFor(seed);
      const r = seglerRoute(w)!;
      for (const from of [r.stops.home, r.stops.out]) {
        const f = frames(w, from, { fahrt: { segler: { stage: 'bereit', gefahren: true } } });
        const all = f.slice(1).map((g, i) => ({ g, h: f[i]! }));
        // je Bild höchstens ein knappes halbes Feld, auch am Halt und beim Wenden
        const jumps = all.map(({ g, h }) => Math.hypot(g.x - h.x, g.y - h.y));
        expect(Math.max(...jumps)).toBeLessThan(0.45);
        // unterwegs: der Kurs je Bild unter 0,1 (er regelt auf `TURN`), kein Ruck im Tempo
        const going = all.filter(({ g, h }) => g.go && h.go);
        expect(going.length).toBeGreaterThan(100);
        expect(Math.max(...going.map(({ g, h }) => turn(g.yaw, h.yaw)))).toBeLessThan(0.1);
        const steps = going.map(({ g, h }) => Math.hypot(g.x - h.x, g.y - h.y));
        const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
        expect(Math.max(...jerk)).toBeLessThan(0.08);
        // Reisetempo längs des Bogens wie Schlitten (6,6 bis 9 Felder je s) und Zug (bis 8)
        const cruise = [...steps].sort((a, b) => a - b)[Math.floor(steps.length * 0.75)]!;
        expect(cruise * 20).toBeGreaterThanOrEqual(6.6);
        expect(cruise * 20).toBeLessThanOrEqual(9);
        // sanft anfahren; gleichmäßig in den Halt: Im letzten Bild noch langsam, aber kein langes Kriechen (`even`)
        const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
        expect(mean(steps.slice(0, 4))).toBeLessThan(0.4 * cruise);
        expect(mean(steps.slice(-4))).toBeLessThan(0.4 * cruise);
        const crawl = steps.slice(-40).filter((d) => d < 0.3 * cruise).length;
        expect(crawl).toBeLessThanOrEqual(12); // höchstens gut eine halbe Sekunde unter 30 % des Reisetempos
        // beim Wenden am Halt: Er dreht sich in kleinen Schritten auf der Stelle
        const after = all.slice(-2 * TURN_TICKS);
        expect(Math.max(...after.map(({ g, h }) => turn(g.yaw, h.yaw)))).toBeLessThan(0.45);
        // das Segel schwingt je Bild höchstens um eine Stufe, auch beim An- und Abfahren; am Halt ausgestellt (0)
        expect(Math.max(...all.map(({ g, h }) => Math.abs(g.billow - h.billow)))).toBeLessThanOrEqual(1);
        expect([f[0]!.billow, f.at(-1)!.billow]).toEqual([0, 0]);
        // nur über befahrbare Felder
        const off = f.filter(({ x, y }) => !drivable(w, Math.round(x), Math.round(y)));
        expect(off.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)).toEqual([]);
      }
    },
  );

  it.each([1, 6, 9, 140, 320])(
    'Seed %i: das Segel steht zur Kamera quer im Bild (nie lange nur als Strich), wechselt die Seite weich (#217 Aufgabe 9b)',
    (seed) => {
      const w = worldFor(seed);
      const r = seglerRoute(w)!;
      /** Wie quer der Baum im Bild steht (|cos| seiner Richtung in der Karte; 1: Ost–West, 0: auf die Kamera zu) */
      const across = (f: Frame) => Math.abs(Math.cos(f.yaw + Math.PI - (f.sheet + f.billow) * SHEET_STEP));
      for (const from of [r.stops.home, r.stops.out]) {
        const f = frames(w, from, { fahrt: { segler: { stage: 'bereit', gefahren: true } } });
        // am Halt (vor dem Einsteigen und nach dem Wenden): quer im Bild
        expect(across(f[0]!)).toBeGreaterThan(0.8);
        expect(across(f.at(-1)!)).toBeGreaterThan(0.8);
        // unterwegs: fast immer quer, höchstens kurz beim Wechsel der Seite (über die Mitte, wenn er auf die Kamera zu
        // oder von ihr weg fährt; gemessen in Seeds 1–10, 140, 320 höchstens 7 % der Bilder, mit dem festen Ausstellen
        // nach rechts von Aufgabe 9 bis 81 %)
        const going = f.filter((g) => g.go);
        const edge = going.filter((g) => across(g) < 0.5).length / going.length;
        expect(edge).toBeLessThan(0.1);
        expect(Math.max(...f.map((g) => Math.abs(g.sheet)))).toBeLessThanOrEqual(SHEET_MAX);
        // weich: je Bild höchstens eine Stufe, unterwegs wie beim Wenden am Halt
        const all = f.slice(1).map((g, i) => ({ g, h: f[i]! }));
        const step = ({ g, h }: { g: Frame; h: Frame }) => Math.abs(g.sheet - h.sheet);
        expect(Math.max(...all.map(step))).toBeLessThanOrEqual(1);
      }
    },
  );
});

describe('Sandsegler: Bild und Töne', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = seglerRoute(w)!;
  });
  afterAll(() => forgetWorlds());
  const gold = (parts: readonly Part[]) => parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top);
  /** Die Streifen des Segels: orange oder creme, glatte Bänder (`Ribbon`), von unten nach oben */
  const sail = (parts: readonly Part[]) =>
    parts
      .filter((p) => (p[6] === SEGLER_COLORS.orange[0] || p[6] === SEGLER_COLORS.cream[0]) && p[10])
      .sort((a, b) => a[2] - b[2]);
  /** Der unterste Streifen, am Baum */
  const foot = (parts: readonly Part[]) => sail(parts).find((p) => p[2] === BOOM_Z)!;
  /** Ecken (vorn, rechts) eines Bands in den Maßen des Modells: je Paar links und rechts */
  const corners = (p: Part) => {
    const pts = p[10]!.pts;
    return Array.from({ length: pts.length / 3 }, (_, i) => [p[0] + pts[3 * i]!, p[1] + pts[3 * i + 1]!] as const);
  };

  it('am Halt: Halteplätze an beiden Halten, goldener Tritt bis zur ersten Fahrt; fein, kein Rot', () => {
    const { s } = nextTo(w, r.stops.out);
    const all = seglerBodies(s, w, AT);
    expect(all.filter((b) => b.id.startsWith('segler:platz')).map((b) => [b.x, b.y])).toEqual([
      r.stops.home,
      r.stops.out,
    ]);
    const cart = bodyOf(all, SEGLER_ID)!;
    expect([cart.x, cart.y]).toEqual(r.stops.out);
    expect(cart.seat).toBeUndefined();
    expect(gold(cart.parts)).toBe(true);
    // er steht in Richtung der nächsten Fahrt (zum Feld davor auf der Strecke)
    const ahead = r.path.at(-2)!;
    expect(turn(cart.yaw!, Math.atan2(ahead[1] - cart.y, ahead[0] - cart.x))).toBeLessThan(Math.PI / 3);
    for (const b of all)
      for (const p of b.parts) {
        if (b.id === SEGLER_ID && !p[8]) expect(p[9], p[6]).toBeDefined(); // fein (Muster, Leuchten oder ausdrücklich ohne)
        if (p[6] !== GOLD.side) expect(notRed(p[6]) && (!p[7] || notRed(p[7])), p[6]).toBe(true);
      }
    // das Segel: orange und creme gestreift, groß (höher als die Figur im Wagen)
    const bahnen = sail(cart.parts);
    expect(new Set(bahnen.map((p) => p[6])).size).toBe(2);
    expect(Math.max(...bahnen.map((p) => p[2] + p[5]))).toBeGreaterThan(1.6);
    const after = { ...s, packs: { fahrt: { segler: { stage: 'bereit', gefahren: true } } } };
    expect(gold(bodyOf(seglerBodies(after, w, AT), SEGLER_ID)!.parts)).toBe(false);
    // Sandtor zu: nichts
    expect(seglerBodies({ ...s, openGates: ['eis'] }, w, AT)).toEqual([]);
    // in 2D und 3D dieselben Körper (der Haken des Pakets)
    expect(view.bodies!(s, w, AT).map((b) => b.id)).toEqual(expect.arrayContaining([SEGLER_ID]));
  });
  const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  it('unterwegs: die Figur im Wagen, Glitzi im Ausguck-Korb vorn am Mast; das Segel bläht sich in Kurven nach außen; bei reduzierter Bewegung auf den Feldern', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    cur = play(
      cur,
      w,
      Array.from({ length: 60 }, () => TICK),
    ).s;
    expect(cur.ride?.phase).toBe('go');
    const cart = bodyOf(seglerBodies(cur, w, AT), SEGLER_ID)!;
    expect(cart.seat).toBe(true);
    expect(cart.spare).toBeUndefined();
    const perched = bodyOf(seglerBodies(withGlitzi(cur), w, AT), SEGLER_ID)!;
    expect(perched.spare).toEqual(SEGLER_SPARE);
    // hoch oben im Korb auf dem Mast (#217 Aufgabe 9b: vorher auf Höhe des Decks gesehen): mitten über dem Mast, im Korb,
    // über dem Kopf des Segels und weit über dem Deck; von jeder Seite zu sehen, auch über die Figur und das Segel hinweg
    expect(Math.abs(SEGLER_SPARE.f - MAST_F)).toBeLessThan(0.1);
    expect(Math.abs(SEGLER_SPARE.r)).toBeLessThan(0.1);
    expect(SEGLER_SPARE.z).toBeGreaterThanOrEqual(BASKET_Z);
    expect(SEGLER_SPARE.z).toBeGreaterThan(2);
    expect(SEGLER_SPARE.z).toBeGreaterThanOrEqual(HEAD_Z);
    for (const p of sail(seglerParts({}))) expect(p[2] + p[5]).toBeLessThanOrEqual(SEGLER_SPARE.z);
    // der Korb: Weide ringsum auf der Höhe seines Bodens, breiter als der Mast, so groß, dass Glitzi darin sitzt
    const weide = seglerParts({}).filter((p) => p[6] === SEGLER_COLORS.basket[0] && p[2] >= BASKET_Z - 0.1);
    expect(weide.length).toBeGreaterThanOrEqual(5);
    const span = (k: 0 | 1, w: 3 | 4) =>
      Math.max(...weide.map((p) => p[k] + p[w])) - Math.min(...weide.map((p) => p[k]));
    expect(span(0, 3)).toBeCloseTo(BASKET, 2);
    expect(span(1, 4)).toBeCloseTo(BASKET, 2);
    const without = new Set(seglerParts({}).map((p) => JSON.stringify(p)));
    const figure = seglerParts({ rider: true }).filter((p) => !without.has(JSON.stringify(p)));
    expect(figure.length).toBeGreaterThan(3);
    expect(SEGLER_SPARE.z).toBeGreaterThan(Math.max(...figure.map((p) => p[2] + p[5])));
    expect(SEGLER_SPARE.scale).toBeGreaterThanOrEqual(0.45);
    const reduced = bodyOf(seglerBodies(cur, w, { ...AT, reduced: true }), SEGLER_ID)!;
    expect(Number.isInteger(reduced.x) && Number.isInteger(reduced.y)).toBe(true);
    // Blähen: im Geraden keine Stufe, in einer Rechtskurve nach links, in einer Linkskurve nach rechts, gleich weit
    expect(billowAt(0)).toBe(0);
    expect(billowAt(0.5)).toBe(-BILLOW_STEPS);
    expect(billowAt(-0.5)).toBe(BILLOW_STEPS);
    for (const rate of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3, 1]) expect(billowAt(-rate) + billowAt(rate)).toBe(0);
    // beim An- und Abfahren zählt es sanft (über `EASE` Felder), am Halt gar nicht
    expect([rampAt(0, 100), rampAt(EASE / 2, 100), rampAt(50, 100), rampAt(100, 100)]).toEqual([0, 0.5, 1, 0]);
    // das Segel liegt im Modell je Stufe anders (das Ende des Baums weiter zur Seite)
    const end = (b: number) => {
      const p = foot(seglerParts({ billow: b }));
      return p[1] + p[4] / 2;
    };
    expect(end(BILLOW_STEPS)).toBeGreaterThan(end(0) + 0.1);
    expect(end(-BILLOW_STEPS)).toBeLessThan(end(0) - 0.1);
    // von vorn und hinten zu sehen: Im Geraden steht das Segel schräg aus, seine Bahnen reichen quer weit über den Mast
    // hinaus (längs wäre es von vorn nur ein Strich); jede Bahn quer breiter als das Tuch dick
    const straight = sail(seglerParts({}));
    expect(Math.max(...straight.map((p) => p[1] + p[4])) - Math.min(...straight.map((p) => p[1]))).toBeGreaterThan(0.4);
    expect(Math.min(...straight.map((p) => p[4]))).toBeGreaterThan(0.05);
  });

  it('das Segel ist ein geschlossenes Tuch: Streifen lückenlos übereinander, jeder ein glattes Band vom Mast, unten breit, oben schmal, gewölbt (#217 Aufgabe 9b)', () => {
    for (const look of [
      {},
      { billow: BILLOW_STEPS },
      { billow: -BILLOW_STEPS },
      { flutter: 1 },
      { flutter: -1 },
      { slack: true },
    ]) {
      const s = sail(seglerParts(look));
      expect(s).toHaveLength(STRIPES);
      // orange und creme im Wechsel, unten am Baum beginnend
      s.forEach((p, i) => expect(p[6]).toBe(i % 2 ? SEGLER_COLORS.cream[0] : SEGLER_COLORS.orange[0]));
      expect(s[0]![2]).toBe(BOOM_Z);
      for (let i = 0; i < s.length; i++) {
        const p = s[i]!;
        // das Band ist so hoch wie sein Teil, kein Spalt zum nächsten Streifen
        expect(p[10]!.h).toBeCloseTo(p[5], 9);
        if (i + 1 < s.length) expect(s[i + 1]![2]).toBeCloseTo(p[2] + p[5], 9);
        // ein Stück Tuch: dünn quer zur Linie, jede Ecke dicht an ihrer Nachbarin (keine Lücke längs)
        const c = corners(p);
        for (let k = 0; k < c.length; k += 2) {
          const [[lf, lr], [rf, rr]] = [c[k]!, c[k + 1]!];
          expect(Math.hypot(lf - rf, lr - rr)).toBeLessThan(0.05);
          if (k + 2 < c.length) expect(Math.hypot(c[k + 2]![0] - lf, c[k + 2]![1] - lr)).toBeLessThan(0.3);
        }
        // es beginnt am Mast
        const [mf, mr] = [(c[0]![0] + c[1]![0]) / 2, (c[0]![1] + c[1]![1]) / 2];
        expect(Math.hypot(mf - MAST_F, mr)).toBeLessThan(0.05);
      }
      // unten breit, oben schmal: jeder Streifen höchstens so lang wie der darunter, der unterste weit hinter den Wagen
      const reach = (p: Part) => Math.max(...corners(p).map(([f, r]) => Math.hypot(f - MAST_F, r)));
      for (let i = 1; i < s.length; i++) expect(reach(s[i]!)).toBeLessThanOrEqual(reach(s[i - 1]!) + 1e-9);
      expect(reach(s[0]!)).toBeGreaterThan(1.2);
      expect(reach(s.at(-1)!)).toBeLessThan(reach(s[0]!) / 2);
      // der Fuß sitzt auf dem Baum: Jede Mitte des untersten Streifens liegt auf der Linie des Baums (kein Spalt)
      const boom = seglerParts(look).find((p) => p[10] && p[6] === SEGLER_COLORS.woodDark[0] && p[2] < BOOM_Z)!;
      expect(boom[2] + boom[5]).toBeCloseTo(BOOM_Z, 9);
      const line = (p: Part) => {
        const c = corners(p);
        return Array.from({ length: c.length / 2 }, (_, k) => {
          const [[lf, lr], [rf, rr]] = [c[2 * k]!, c[2 * k + 1]!];
          return [(lf + rf) / 2, (lr + rr) / 2] as const;
        });
      };
      const axis = line(boom);
      const away = ([f, r]: readonly [number, number]) =>
        Math.min(
          ...axis.slice(1).map(([bf, br], k) => {
            const [af, ar] = axis[k]!;
            const [df, dr] = [bf - af, br - ar];
            const u = Math.max(0, Math.min(1, ((f - af) * df + (r - ar) * dr) / (df * df + dr * dr || 1)));
            return Math.hypot(f - af - u * df, r - ar - u * dr);
          }),
        );
      expect(Math.max(...line(s[0]!).map(away))).toBeLessThan(0.05);
    }
    // gewölbt: Die Mitte des Streifens in halber Höhe liegt neben der Geraden vom Mast zu seinem Ende
    const mid = sail(seglerParts({}))[Math.floor(STRIPES / 2)]!;
    const c = corners(mid);
    const [a, b, m] = [c[0]!, c.at(-1)!, c[Math.floor(c.length / 4) * 2]!];
    const off =
      Math.abs((b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    expect(off).toBeGreaterThan(0.06);
    // groß: über dem Baum bis an den Korb, mehr als doppelt so hoch wie die Figur im Wagen über dem Deck
    expect(Math.max(...sail(seglerParts({})).map((p) => p[2] + p[5]))).toBeCloseTo(HEAD_Z, 9);
  });

  it('abends hängt das Segel schlaff, und eine kleine Laterne hängt am Mast', () => {
    const { s } = nextTo(w, r.stops.home);
    const day = bodyOf(seglerBodies(s, w, AT), SEGLER_ID)!;
    const dusk = bodyOf(seglerBodies(s, w, { ...AT, lit: true, evening: DUSK }), SEGLER_ID)!;
    const top = (parts: readonly Part[]) => Math.max(...sail(parts).map((p) => p[2] + p[5]));
    expect(top(dusk.parts)).toBeLessThan(top(day.parts) - 0.3);
    expect(dusk.parts.some((p) => p[9]?.halo)).toBe(true); // die Laterne leuchtet
    expect(day.parts.some((p) => p[9]?.halo)).toBe(false);
  });

  it('bei der Ankunft flattert das Segel einmal (drei Schläge, dann still); in der Oase zeigt Glitzi mit dem ganzen Körper zur Pyramide', () => {
    const beats = Array.from({ length: FLUTTER + 4 }, (_, k) => flutterAt(k));
    expect(beats.slice(FLUTTER)).toEqual([0, 0, 0, 0]);
    expect(new Set(beats.slice(0, FLUTTER))).toEqual(new Set([0, 1, -1]));
    // fahren bis zur Ankunft in der Oase, mit Glitzi im Korb
    const { s, dir } = nextTo(w, r.stops.out, { fahrt: { segler: { stage: 'bereit', gefahren: true } } });
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    for (let k = 0; k < 1200 && cur.ride?.phase !== 'arrive'; k++) cur = play(cur, w, [TICK]).s;
    expect(cur.ride?.phase).toBe('arrive');
    const keys = new Set<string>();
    for (let k = 0; k < FLUTTER && cur.ride; k++) {
      const at = { ...AT, now: (cur.tick + 0.5) * 100, frac: 0.5 };
      const cart = bodyOf(seglerBodies(withGlitzi(cur), w, at), SEGLER_ID)!;
      keys.add(cart.key);
      // Glitzi schaut im Korb zur Pyramide: die nächste der vier Richtungen vom Kurs des Wagens aus
      expect(cart.spare?.turn ?? 0).toBe(pointTurn(w, cart.x, cart.y, cart.yaw!));
      cur = play(cur, w, [TICK]).s;
    }
    expect(keys.size).toBeGreaterThan(1); // das Segel flattert
    // auf der Lichtung (Ankunft `out`) und unterwegs schaut sie nach vorn
    expect(
      bodyOf(seglerBodies(withGlitzi(play(s, w, [{ type: 'move', dir, fresh: true }]).s), w, AT), SEGLER_ID)!.spare,
    ).toEqual(SEGLER_SPARE);
    // vier Richtungen: vorn 0, rechts 1 (y nach unten), hinten 2, links 3
    const [hx, hy] = r.stops.home;
    const ahead = pointTurn(w, hx, hy, 0);
    expect([0, 1, 2, 3].map((q) => pointTurn(w, hx, hy, (-q * Math.PI) / 2))).toEqual(
      [0, 1, 2, 3].map((q) => (ahead + q) % 4),
    );
    // Glitzis Teile sitzen gedreht im Korb (der Mitfahrer im Körper, `withPillion`)
    const host: RideBody = {
      id: 'h',
      key: 'h',
      x: 0,
      y: 0,
      z: 0,
      dir: 's',
      parts: [],
      spare: { ...SEGLER_SPARE, turn: 1 },
    };
    const rider: RideBody = {
      id: 'g',
      key: 'g',
      x: 0,
      y: 0,
      z: 0,
      dir: 's',
      parts: [[0.5, -0.1, 0, 0.2, 0.2, 0.2, '#8fe0c4']],
      pillion: true,
    };
    const [seated] = withPillion([host, rider]);
    const p = seated!.parts[0]!;
    // vorn (f 0,5 … 0,7) wird rechts (r 0,5 … 0,7), um `scale` verkleinert
    expect(p[1]).toBeCloseTo(SEGLER_SPARE.r + 0.5 * SEGLER_SPARE.scale);
    expect(p[0]).toBeCloseTo(SEGLER_SPARE.f - 0.1 * SEGLER_SPARE.scale);
  });

  it('Töne: das „Huii“ nur beim Anfahren, das Glöckchen einmal je Fahrt beim Ankommen, sonst leise und nie im Takt; „Gute Nacht“ in Sichtweite des Betts', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]);
    const there = ride(seated.s, w);
    const loud = [...seated.events, ...there.events]
      .filter((e): e is RideEvent => e.type === 'ride' && e.id === SEGLER)
      .filter((e) => (seglerFx(e)?.score.length ?? 0) > 0)
      .map((e) => e.what);
    // unterwegs still; nur wenn ein Tier auf der Strecke steht, ein leiser Windhauch (`stop`); einsteigen ist still
    expect(loud.filter((x) => x !== 'stop')).toEqual(['go', 'arrive']);
    const ev = (what: RideEvent['what']): RideEvent => ({ type: 'ride', what, id: SEGLER, x: 0, y: 0 });
    expect(seglerFx(ev('go'))!.score).toBe(HUII);
    expect(seglerFx(ev('arrive'))!.score).toBe(GLOECKCHEN);
    expect(GLOECKCHEN).toHaveLength(1); // das Glöckchen einmal
    // je Fahrt nur ein Glöckchen (Entwurf „Glöckchen C5 einmal je Fahrt“): im „Huii“ klingt keins
    const C5 = SEGLER_SPEC.signal[2]!;
    const bells = loud.flatMap((what) => seglerFx(ev(what))!.score.filter(([f]) => f === C5));
    expect(bells).toHaveLength(1);
    expect(HUII.some(([f]) => f === C5)).toBe(false);
    expect(seglerFx(ev('board'))).toMatchObject({ score: [], heart: true });
    expect(seglerFx(ev('wave'))!.score).toEqual([]);
    expect(seglerFx({ ...ev('go'), id: 'dattelbahn' })).toBeUndefined();
    for (const what of ['board', 'go', 'arrive', 'nudge', 'stop', 'snort', 'leave'] as const)
      for (const [f, , , gain] of seglerFx(ev(what))!.score) {
        expect(penta(f)).toBe(true);
        expect(gain).toBeLessThanOrEqual(0.04); // leise
      }
    // Gute Nacht: schläft die Figur im Lichtungsbett und steht er in Sichtweite, klingt das Glöckchen ganz leise
    const [bx, by] = w.homes.lichtung.bed;
    const asleep = { ...nextTo(w, r.stops.out).s, sleeping: true, player: { x: bx, y: by, dir: 's' as Dir } };
    const sight = cheb(r.stops.out, [bx, by]) <= SIGHT;
    expect(seglerGoodNight(asleep, w)?.score).toEqual(sight ? SEGLER_NIGHT : undefined);
    expect(SEGLER_NIGHT.every(([f]) => penta(f))).toBe(true);
    expect(seglerGoodNight({ ...asleep, sleeping: false }, w)).toBeUndefined();
  });
});
