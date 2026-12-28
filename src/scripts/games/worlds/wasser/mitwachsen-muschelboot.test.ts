// Das Muschelboot, das Pendel der Wasserwelt (#235 W10b, Konzept „Das Fahrzeug: das Muschelboot“): Eintrag in `RIDES`
// (Pendel, vom ersten Besuch an, Glitzi auf der eingerollten Spitze, Tempo wie Schlitten und Zug, keine feste Dauer,
// eigenes Signal), Halte (am Strand neben dem Pfahlhaus im Kreis der Portale, nicht im Weg von der Mündung zum Bett,
// nicht am Platz des Klangsteins, nicht neben Rutsche, Becken und Stegen; auf der Lichtung am Portalstein der Wasserwelt,
// fern von allem, was anderen Fahrzeugen gehört, auch von den Plätzen, die Traktor und Segler versuchen: geprüft im Kern,
// mitwachsen-muschelboot-lichtung.test.ts, weil es die Pakete beider Welten braucht), Strecke (nur an
// Land, Schritt für Schritt befahrbar, durch das Muscheltor neben der Torplatte vorbei, in weiten Bögen, gleichmäßig
// bremsend), nichts außerhalb der Wasserwelt rückt, Fahren über `step` hin und zurück (die erste Fahrt gemerkt, seitlich
// aussteigen), Bild (Halteplätze, goldener Tritt bis zur ersten Fahrt, Rosa wie die Muschelrutsche und weit weg vom Gold,
// Schaufeln drehen sich mit dem Weg, Laterne am Abend, Glitzi oben auf der Spitze, kein Rot, fein) und Töne (Plätschern
// nur beim Anfahren, ein Ton beim Ankommen, unterwegs still, Pentatonik, leise). Glätte Bild für Bild prüft der
// Bogen-Guard (mitwachsen-bogen-guard-muschelboot.test.ts), die Fahrt der Öffnung von jedem Bett
// mitwachsen-muschelboot-tor.test.ts.
// Ganze Welten mit allen Paketen: Stichprobe und die Seeds, in denen die Wasserwelt neben dem Gang liegt oder die Grotte
// rückt (209, 660), im tiefen Lauf Seeds 1–20. Bis W12 nur mit Schalter (`tryLive('wasser')`).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { bendFor, tightest } from '../../../../lib/games/bend';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import {
  MUSCHELBOOT_COLORS,
  MUSCHELBOOT_SPARE,
  TIP_Z,
  WHEEL_STEPS,
  muschelbootParts,
} from '../../../../data/games/worlds/wasser/mitwachsen-muschelboot-model';
import { MUSCHEL_COLORS } from '../../../../data/games/worlds/wasser/mitwachsen-muschelrutsche-model';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { platformCells } from '../../mitwachsen-portal';
import { haltSight, parked, stopsOf } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { linkedBy, vehiclesOf, type RideRoute } from '../../mitwachsen-rider';
import { STOP_REACH } from '../../mitwachsen-ride-stand';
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
  WASSER_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import {
  EASE,
  HALT_RING,
  LANDING,
  MOUTH,
  MUSCHELBOOT,
  MUSCHELBOOT_SPEC,
  WAY_GAP,
  WIDE_BEND,
  haltSpots,
  muschelbootRoute,
  muschelbootStop,
  strandOk,
} from './mitwachsen-muschelboot';
import { besideOf, muschelboot } from './mitwachsen-muschelboot-fahrt';
import {
  ANKUNFT,
  DUSK,
  MUSCHELBOOT_ID,
  MUSCHELBOOT_NIGHT,
  PADDLE_STEP,
  PLITSCH,
  TURN_TICKS,
  muschelbootBodies,
  muschelbootFx,
  muschelbootGoodNight,
  turnAt,
} from './mitwachsen-muschelboot-look';
import { GROUND } from './mitwachsen-muschelboot-weg';
import { wasserField } from './mitwachsen-wasser-schwimmer';
import { pack } from '.';

beforeAll(() => {
  tryLive('lava');
  tryLive('wald');
  tryLive('sand');
  tryLive('wasser');
});
afterAll(() => {
  tryLive('wasser', false);
  tryLive('sand', false);
  tryLive('wald', false);
  tryLive('lava', false);
  forgetWorlds();
});

const RULES = [pack, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
/** Rot überwiegt Grün nie deutlich (kein Rot am Muschelboot; Rosa ist Rot mit viel Grün und Blau) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 110;
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test des Seglers */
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
const OTHERS = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK];
const SAVED = { ...DUG, ...BUILT };
/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt Wüste und Wasserwelt */
const worldFor = (seed: number) => worldOf(seed, [...OTHERS, WASSER_PACK], SAVED);
/**
 * Seeds, in denen das Pendel vor dem Muscheltor eng biegt (Teich und Portal gleich neben dem Tor, Seed 9: Teiche zu
 * beiden Seiten vor der Torplatte), mit der gemessenen Grenze (Halbmesser, Felder); sonst mindestens `WIDE_BEND` − 0,75
 */
const NARROW: Readonly<Record<number, number>> = { 7: 0.4, 9: 0.6 };
/** Stichprobe, 209 (die Wasserwelt neben dem Gang) und 660 (die Grotte rückt), im tiefen Lauf Seeds 1–20 */
const SEEDS = seedsFor(seedRange(1, 20), [...SAMPLE_SEEDS, 209, 660]);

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
  const r = muschelbootRoute(w)!;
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
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === MUSCHELBOOT);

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

describe('Muschelboot: Eintrag', () => {
  it('ein Pendel der Wasserwelt, vom ersten Besuch an da, Glitzi hat einen Platz, Tempo wie Schlitten und Zug, keine feste Dauer, eigenes Signal', () => {
    expect(MUSCHELBOOT_SPEC).toMatchObject({
      id: 'muschelboot',
      gate: 'wasser',
      pace: 0.8,
      out: 'bereit',
      pennant: 'muschel',
      always: true,
      perch: true,
    });
    expect(MUSCHELBOOT_SPEC.pace).toBe(RIDES.find((r) => r.id === 'hoehle')!.pace);
    expect(MUSCHELBOOT_SPEC.ticks[0]).toBeLessThan(30); // keine feste Dauer, die das Tempo erzwingt
    expect(
      MUSCHELBOOT_SPEC.loop ?? MUSCHELBOOT_SPEC.slide ?? MUSCHELBOOT_SPEC.ferry ?? MUSCHELBOOT_SPEC.tunnel,
    ).toBeUndefined();
    expect(MUSCHELBOOT_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([WASSER_PACK]).map((v) => v.spec.id)).toEqual(['muschelboot', 'muschelrutsche', 'glasboot']);
    expect(pack.rules?.vehicle).toBe(muschelboot);
    expect(pack.sights!.map((x) => x.id)).toContain('halt:muschelboot');
    expect('ready' in muschelboot).toBe(false); // es ist immer da (`RideSpec.always`); die Otter bringen es erst mit W11
    expect('needs' in muschelboot).toBe(false); // es braucht nur die Lichtung und seine eigene Welt
    // es fährt nur an Land: sein Weg kennt nur Lichtung, Gang und Wasserwelt, und Wasser ist dort nie befahrbar
    expect(GROUND.realms).toEqual(['lichtung', 'wasser']);
  });

  it('Farben: Rosa wie die Muschelrutsche, Blau, Holz, Türkis; kein Rot, kein Gold außer am Tritt bis zur ersten Fahrt, Rosa weit weg vom Gold', () => {
    const colors = Object.values(MUSCHELBOOT_COLORS).flatMap((c) => (typeof c === 'string' ? [c] : [...c]));
    expect(colors.filter((c) => !notRed(c))).toEqual([]);
    expect(colors).not.toContain(GOLD.side);
    expect(colors).not.toContain(GOLD.top);
    expect(MUSCHELBOOT_COLORS.shell).toEqual(MUSCHEL_COLORS.shell); // dieselbe Muschel der Welt
    const near = colors.filter((c) => Math.min(...GOLDS.map((g) => deltaE(c, g))) < 15);
    const own: readonly string[] = [...MUSCHELBOOT_COLORS.shell, ...MUSCHELBOOT_COLORS.pennant];
    expect(near.filter((c) => own.includes(c))).toEqual([]);
    // Gold nur am Tritt, bis zur ersten Fahrt
    const gold = (look: Parameters<typeof muschelbootParts>[0]) =>
      muschelbootParts(look).filter((p) => p[6] === GOLD.side || p[7] === GOLD.top).length;
    expect(gold({ gold: true })).toBeGreaterThan(0);
    expect(gold({ gold: false, rider: true, lit: true })).toBe(0);
  });

  it('verbindet die Wasserwelt mit der Lichtung, sobald das Muscheltor offen ist (ohne es nicht)', () => {
    expect(linkedBy([WASSER_PACK], { packs: {}, openGates: OPEN })('wasser')).toBe(true);
    expect(linkedBy([WASSER_PACK], { packs: {}, openGates: ['eis'] })('wasser')).toBe(false);
  });
});

describe('Muschelboot: Halte und Strecke', () => {
  afterEach(() => forgetWorlds(1));

  it('der Halt am Strand liegt im Kreis der Portale ums Bett, fern vom Weg von der Mündung zum Bett und vom Klangstein', () => {
    expect(strandOk(...WASSER.bed)).toBe(false); // nicht am Bett
    expect(strandOk(...WASSER.gateStone)).toBe(false);
    expect(strandOk(...MOUTH)).toBe(false);
    expect(strandOk(...LANDING)).toBe(false); // nicht gleich hinter der Mündung (enge Bögen am Strand, W11)
    expect(strandOk(WASSER.bed[0] + 10, WASSER.bed[1])).toBe(true); // am Strand rechts des Pfahlhauses
    expect(WAY_GAP).toBeGreaterThanOrEqual(2);
  });

  it.each(SEEDS)(
    'Seed %i: Strand → Gang → Muscheltor neben der Torplatte → Weltpfad → Portalstein; nur an Land, weite Bögen, Platz neben allen Plattformen und Fahrzeugen',
    (seed) => {
      const w = worldFor(seed);
      const r = muschelbootRoute(w)!;
      expect(r).toBeDefined();
      expect(r.air).toBeUndefined(); // es fährt an Land
      expect(r.oneway).toBeUndefined();
      expect(r.ease).toBe(EASE);
      expect(r.even).toBe(true);
      expect(r.both).toBe(true);
      // Halt am Strand: im Kreis der Portale ums Bett, auf Sand, kein Wasser, keine Wiese
      const home = w.homes.wasser;
      expect(w.realm(...r.stops.home)).toBe('wasser');
      const d = Math.hypot(r.stops.home[0] - home.bed[0], r.stops.home[1] - home.bed[1]);
      expect(d).toBeGreaterThanOrEqual(HALT_RING.from);
      expect(d).toBeLessThanOrEqual(HALT_RING.to);
      expect(haltSpots(w).map(key)).toContain(key(r.stops.home));
      const at = wasserField(w)!;
      const plan = new Map<string, readonly [number, number]>();
      for (let v = -80; v <= 0; v++) for (let u = -40; u <= 40; u++) plan.set(key(at(u, v)), [u, v]);
      expect(strandOk(...plan.get(key(r.stops.home))!)).toBe(true);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const c = w.cell(r.stops.home[0] + dx, r.stops.home[1] + dy);
          expect([c.ground, !!c.garden, c.deco]).toEqual(['sand', false, null]);
        }
      // Halt auf der Lichtung am Portalstein der Wasserwelt, außerhalb der Wiese und des Kreises der Portalsteine
      const portal = w.portals.get('wasser')!;
      const lbed = w.homes.lichtung.bed;
      expect(w.realm(...r.stops.out)).toBe('lichtung');
      expect(muschelbootStop(w)).toEqual(r.stops.out);
      expect(Math.hypot(r.stops.out[0] - portal.home[0], r.stops.out[1] - portal.home[1])).toBeLessThanOrEqual(
        2 * STOP_REACH,
      );
      expect(Math.hypot(r.stops.out[0] - lbed[0], r.stops.out[1] - lbed[1])).toBeGreaterThan(
        w.homes.lichtung.portalRing + 2,
      );
      // beide Halte ganz eben
      for (const stop of [r.stops.home, r.stops.out]) {
        const hs = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => standHeight(w, OPEN, stop[0] + dx, stop[1] + dy)));
        expect(Math.max(...hs.map(Number)) - Math.min(...hs.map(Number)), key(stop)).toBe(0);
      }
      // nur an Land, Schritt für Schritt, befahrbar, höchstens eine Stufe, über keine Torplatte, durch das Muscheltor
      const bad: string[] = [];
      r.path.forEach((p, i) => {
        if (!GROUND.drivable(w, ...p)) bad.push(`nicht befahrbar ${key(p)}`);
        if (w.cell(...p).ground === 'water') bad.push(`Wasser ${key(p)}`);
        const q = r.path[i - 1];
        if (!q) return;
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
        if (Math.abs((standHeight(w, OPEN, ...p) ?? 0) - (standHeight(w, OPEN, ...q) ?? 0)) > 1) bad.push(`Stufe ${i}`);
      });
      expect(bad).toEqual([]);
      expect(r.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
      expect(r.path.some(([x, y]) => w.cell(x, y).gate === 'wasser')).toBe(true);
      expect(r.path.some(([x, y]) => w.cell(x, y).garden)).toBe(false); // nie über eine Wiese
      expect(r.path.some(([x, y]) => w.cell(x, y).deco === 'steg' || w.cell(x, y).deco === 'planke')).toBe(false);
      const plates = new Set(
        [...w.portals.values()].flatMap((p) =>
          [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key([f.x, f.y]))),
        ),
      );
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          expect(plates.has(key([r.stops.out[0] + dx, r.stops.out[1] + dy]))).toBe(false);
      // Halte, Strecke und Warteplätze meiden Halte, Sitze, Strecken und Warteplätze aller anderen Fahrzeuge
      const out = stopsOf(r).out;
      const ours = new Set(
        [...out.cells, ...stopsOf(r).home.cells, ...r.seats.out.map(key), ...r.seats.home.map(key)].map(String),
      );
      const route = new Set(r.path.map(key));
      const others = vehiclesOf([...OTHERS, WASSER_PACK]).filter((v) => !['muschelboot', 'wolken'].includes(v.spec.id));
      expect(others.length).toBeGreaterThanOrEqual(12);
      for (const v of others) {
        const o = v.route(w, { packs: SAVED, openGates: OPEN });
        if (!o) continue;
        const halts = [...stopsOf(o).home.cells, ...stopsOf(o).out.cells];
        const cells = [...halts, ...(o.air ? [] : o.path.map(key)), ...o.seats.home.map(key), ...o.seats.out.map(key)];
        expect(
          cells.filter((c) => ours.has(c)),
          v.spec.id,
        ).toEqual([]);
        expect(
          halts.filter((c) => route.has(c)),
          v.spec.id,
        ).toEqual([]);
      }
      // Warteplätze in der Gegend ihres Halts, nicht auf der Strecke
      expect(r.seats.home.length).toBeGreaterThanOrEqual(4);
      expect(r.seats.out.length).toBeGreaterThanOrEqual(4);
      for (const p of r.seats.home) expect(w.realm(...p)).toBe('wasser');
      for (const p of r.seats.out) expect(w.realm(...p)).toBe('lichtung');
      for (const p of [...r.seats.home, ...r.seats.out]) expect(r.on.has(key(p))).toBe(false);
      // in weiten Bögen, wo es geht: der Bogen beginnt und endet an den Halten. Enger als `WIDE_BEND` nur, wo vor dem
      // Muscheltor Teich und Portal eng stehen (`NARROW`; gemessen über Seeds 1–100 in docs/games/wasserwelt.md, „W10b“),
      // nie enger als der Bogen-Guard erlaubt
      const b = bendFor(r)!;
      expect(b.arcs).toHaveLength(r.path.length);
      expect(tightest(b.curve)).toBeGreaterThan(NARROW[seed] ?? WIDE_BEND - 0.75);
      const [first, last] = [b.curve.at(0), b.curve.at(b.curve.length)];
      expect(Math.hypot(first.x - r.stops.home[0], first.y - r.stops.home[1])).toBeLessThan(1e-6);
      expect(Math.hypot(last.x - r.stops.out[0], last.y - r.stops.out[1])).toBeLessThan(1e-6);
      expect(r.seen!.every((v, i) => i === 0 || v >= r.seen![i - 1]!)).toBe(true);
    },
  );

  it.each([1, 42, 209])(
    'Seed %i: nichts außerhalb der Wasserwelt rückt: jedes andere Fahrzeug fährt und hält wie ohne das Paket der Wasserwelt',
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
      expect(muschelbootRoute(w)).toBeDefined();
    },
  );

  it('nur mit offenem Muscheltor und gebauter Wasserwelt; ohne Paket keine Strecke', () => {
    const w = worldFor(1);
    expect(muschelboot.route(w, { packs: {}, openGates: OPEN.filter((g) => g !== 'wasser') })).toBeUndefined();
    expect(muschelboot.route(w, { packs: {}, openGates: OPEN })).toBe(muschelbootRoute(w));
    expect(muschelbootRoute(worldOf(1, OTHERS, SAVED))).toBeUndefined();
  });
});

describe('Muschelboot: fahren', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = muschelbootRoute(w)!;
  });

  it('vom ersten Besuch an steht es an beiden Halten; Tiere meiden Halt und Strecke; Glitzi führt hin bis zur ersten Fahrt', () => {
    const wasser = nextTo(w, r.stops.home).s;
    const lichtung = nextTo(w, r.stops.out).s;
    expect(stageOf(wasser.packs, MUSCHELBOOT)).toBeUndefined();
    expect(parked(MUSCHELBOOT_SPEC, r, wasser, w)?.end).toBe('home');
    expect(parked(MUSCHELBOOT_SPEC, r, lichtung, w)?.end).toBe('out');
    const sight = haltSight(muschelboot);
    expect(sight.cells(w, wasser)).toEqual([r.stops.home]);
    expect(sight.cells(w, lichtung)).toEqual([r.stops.out]);
    const engine = FAHRT_PACK.rules!.ride!(vehiclesOf([WASSER_PACK]));
    const walker = { ...initialState(w).animals[0]!, mode: 'wander' as const };
    for (const p of [r.stops.home, r.path[1]!, r.stops.out, r.path.at(-2)!])
      expect(engine.blocks(lichtung, w, walker, ...p)).toBe(true);
  });

  it('hin: hineinlaufen steigt ein, es rollt durch das Muscheltor auf die Lichtung, die erste Fahrt ist gemerkt; zurück an den Strand; seitlich aussteigen', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]);
    expect(seated.s.ride).toMatchObject({ id: MUSCHELBOOT, to: 'out', phase: 'seated' });
    expect(rides(seated.events).map((e) => e.what)).toEqual(['board']);
    const there = ride(seated.s, w);
    expect(there.s.ride).toBeUndefined();
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('lichtung');
    expect(cheb([there.s.player.x, there.s.player.y], r.stops.out)).toBeLessThanOrEqual(2);
    expect(there.s.docked?.[MUSCHELBOOT]).toBe('out');
    expect(ridden(there.s.packs, MUSCHELBOOT)).toBe(true);
    expect(haltSight(muschelboot).done!(there.s)).toBe(true);
    const whats = rides(there.events).map((e) => e.what);
    expect(whats).toContain('go');
    expect(whats.at(-1)).toBe('alight');
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'lichtung')).toBe(true);
    // 8 Felder je s längs des Bogens, sanft an- und abfahren, keine feste Dauer (Seed 1: 177 Felder)
    expect(there.ticks / 10).toBeGreaterThan(15);
    expect(there.ticks / 10).toBeLessThan(40);
    // seitlich neben der Schale ausgestiegen, wo frei ist: die erste Wahl von `besideOf`, sonst nah daneben
    const wish = besideOf(there.s, w, 'out');
    expect(wish.length).toBeGreaterThanOrEqual(3);
    expect(cheb([there.s.player.x, there.s.player.y], r.stops.out)).toBeGreaterThanOrEqual(1);
    // zurück: von der Lichtung an den Strand
    const { s: back, dir: d2 } = nextTo(w, r.stops.out, there.s.packs);
    const home = ride(play(back, w, [{ type: 'move', dir: d2, fresh: true }]).s, w);
    expect(w.realm(home.s.player.x, home.s.player.y)).toBe('wasser');
    expect(home.s.docked?.[MUSCHELBOOT]).toBe('home');
    expect(Math.abs(home.ticks - there.ticks)).toBeLessThanOrEqual(3 + 10);
    // nie im Wasser ausgestiegen
    expect(w.cell(home.s.player.x, home.s.player.y).ground).not.toBe('water');
  });
});

describe('Muschelboot: Bild und Töne', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = muschelbootRoute(w)!;
  });

  it('am Halt: Halteplätze an beiden Halten, goldener Tritt bis zur ersten Fahrt; nach dem Ankommen wendet es auf der Stelle', () => {
    const { s } = nextTo(w, r.stops.home);
    const bodies = muschelbootBodies(s, w, AT);
    expect(bodies.filter((b) => b.id.startsWith('muschelboot:platz')).map((b) => [b.x, b.y])).toEqual([
      r.stops.home,
      r.stops.out,
    ]);
    const boot = bodyOf(bodies, MUSCHELBOOT_ID)!;
    expect([boot.x, boot.y]).toEqual(r.stops.home);
    expect(boot.key.endsWith('1')).toBe(true); // goldener Tritt
    expect(boot.seat).toBeUndefined();
    const after = { ...s, packs: { fahrt: { muschelboot: { stage: 'bereit', gefahren: true } } } } as State;
    expect(bodyOf(muschelbootBodies(after, w, AT), MUSCHELBOOT_ID)!.key.endsWith('0')).toBe(true);
    expect(TURN_TICKS).toBeGreaterThan(5);
    // ohne offenes Muscheltor nichts
    expect(muschelbootBodies({ ...s, openGates: ['eis'] }, w, AT)).toEqual([]);
  });

  it('unterwegs: die Figur in der Schale, Glitzi oben auf der eingerollten Spitze, die Schaufeln drehen sich mit dem Weg; bei reduzierter Bewegung stehen sie', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    cur = {
      ...cur,
      animals: [{ ...initialState(w).animals[0]!, id: 'drache', aboard: true as const, aloft: true as const }],
    };
    const turns = new Set<string>();
    for (let i = 0; i < 80; i++) {
      cur = step(cur, w, TICK, undefined, undefined, RULES).state;
      const b = bodyOf(muschelbootBodies(cur, w, AT), MUSCHELBOOT_ID)!;
      if (cur.ride?.phase === 'go') {
        expect(b.seat).toBe(true);
        expect(b.spare).toEqual(MUSCHELBOOT_SPARE);
        turns.add(b.key.split(':')[2]!);
        const still = bodyOf(muschelbootBodies(cur, w, { ...AT, reduced: true }), MUSCHELBOOT_ID)!;
        expect(still.key.split(':')[2]).toBe('0');
      }
    }
    expect(turns.size).toBe(WHEEL_STEPS); // alle Stellungen der Schaufeln kommen vor
    expect([turnAt(0), turnAt(PADDLE_STEP), turnAt(2 * PADDLE_STEP), turnAt(3 * PADDLE_STEP)]).toEqual([0, 1, 2, 0]);
    // Glitzi sitzt hoch: oben auf der Spitze, über dem Kopf des Kinds
    expect(MUSCHELBOOT_SPARE.z).toBe(TIP_Z);
    expect(TIP_Z).toBeGreaterThan(1.2);
  });

  it('abends hängt eine Laterne am Bug', () => {
    const { s } = nextTo(w, r.stops.home);
    const day = bodyOf(muschelbootBodies(s, w, { ...AT, evening: 0, lit: true }), MUSCHELBOOT_ID)!;
    const dusk = bodyOf(muschelbootBodies(s, w, { ...AT, evening: DUSK, lit: true }), MUSCHELBOOT_ID)!;
    const halo = (b: RideBody) => b.parts.filter((p) => p[9]?.halo).length;
    expect(halo(day)).toBe(0);
    expect(halo(dusk)).toBeGreaterThan(0);
  });

  it('Töne: das Plätschern nur beim Anfahren, ein Ton beim Ankommen, sonst leise und nie im Takt; „Gute Nacht“ in Sichtweite des Betts', () => {
    const fx = (what: RideEvent['what']) => muschelbootFx({ type: 'ride', what, id: MUSCHELBOOT } as RideEvent)!;
    expect(fx('go').score).toBe(PLITSCH);
    expect(fx('arrive').score).toBe(ANKUNFT);
    expect(fx('board').score).toEqual([]);
    expect(fx('alight').score).toEqual([]);
    expect(muschelbootFx({ type: 'ride', what: 'go', id: 'segler' } as RideEvent)).toBeUndefined();
    for (const [hz, , , gain] of [...PLITSCH, ...ANKUNFT, ...MUSCHELBOOT_NIGHT]) {
      expect(penta(hz)).toBe(true);
      expect(gain).toBeLessThanOrEqual(0.035);
    }
    const asleep = { ...nextTo(w, r.stops.out).s, sleeping: true };
    expect(muschelbootGoodNight({ ...asleep, dozing: ['muschelboot'] }, w)).toBeUndefined();
  });
});
