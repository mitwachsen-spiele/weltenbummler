// Schnecke Schnirkel mit dem Blattwägelchen, das Pendel des Pilzwalds (#298 PZ10, Konzept „Das Fahrzeug: Schnecke
// Schnirkel mit dem Blattwägelchen“): Eintrag in `RIDES` (Pendel, vom ersten Besuch an, Glitzi oben auf dem Haus, Tempo
// wie Schlitten und Zug, keine feste Dauer, eigenes Signal), Halte (am Vorplatz im Platz `halt` rechts vom Hauptweg,
// nicht am Weg von der Mündung zum Weltenpilz, nicht am Platz des Klangsteins; auf der Lichtung am Portalstein des
// Pilzwalds, fern von allem, was anderen Fahrzeugen gehört, auch von den Plätzen, die Traktor, Segler und Muschelboot
// versuchen: geprüft im Kern, mitwachsen-schnirkel-lichtung.test.ts, weil es die Pakete aller Welten braucht), Strecke
// (nur an Land, Schritt für Schritt befahrbar, durch das Pilztor neben der Torplatte vorbei, in weiten Bögen, gleichmäßig
// bremsend), die Glitzerspur des Vorplatzes liegt an ihrer Strecke, nichts außerhalb des Pilzwalds rückt, Fahren über
// `step` hin und zurück (die erste Fahrt gemerkt, seitlich aussteigen), Bild (Halteplätze, goldener Saum bis zur ersten
// Fahrt, Rosa des Hauses weit weg vom Gold, der Fuß wellt mit dem Weg, Glitzerspur hinter ihr, das Haus glimmt am
// Abend, Glitzi oben auf dem Haus, kein Rot, fein) und Töne („blubb“ nur beim Anfahren, ein Ton beim Ankommen, unterwegs
// still, Pentatonik, leise). Glätte Bild für Bild prüft der Bogen-Guard (mitwachsen-bogen-guard.test.ts, Fahrt
// `schnirkel`); die Fahrt der Öffnung von jedem Bett kommt mit PZ11.
// Ganze Welten mit allen Paketen: Stichprobe und die Seeds der Mess- und Nachbesserungsrunde (docs/games/pilzwelt.md,
// „PZ10“), im tiefen Lauf Seeds 1–20. Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich (`tryLive('pilze')`).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { bendFor, tightest } from '../../../../lib/games/bend';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import {
  HOUSE_TOP,
  SCHNIRKEL_COLORS,
  SCHNIRKEL_SPARE,
  WAVE_STEPS,
  schnirkelParts,
} from '../../../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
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
  PILZE_PACK,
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
import { orteOf, pilzField } from './mitwachsen-pilze-orte';
import {
  EASE,
  HALT,
  MOUTH,
  SCHNIRKEL,
  SCHNIRKEL_SPEC,
  WAY_GAP,
  WIDE_BEND,
  haltOk,
  haltSpots,
  schnirkelRoute,
  schnirkelStop,
} from './mitwachsen-schnirkel';
import { besideOf, schnirkel } from './mitwachsen-schnirkel-fahrt';
import {
  ANKUNFT,
  BLUBB_GO,
  DUSK,
  SCHNIRKEL_ID,
  SCHNIRKEL_NIGHT,
  SPUR,
  TURN_TICKS,
  WAVE_STEP,
  schnirkelBodies,
  schnirkelFx,
  schnirkelGoodNight,
  waveAt,
} from './mitwachsen-schnirkel-look';
import { GROUND } from './mitwachsen-schnirkel-weg';
import { pack } from '.';

const LIVE = ['lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
beforeAll(() => LIVE.forEach((g) => tryLive(g)));
afterAll(() => {
  LIVE.forEach((g) => tryLive(g, false));
  forgetWorlds();
});

const RULES = [pack, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
/** Rot überwiegt Grün nie deutlich (kein Rot an Schnirkel; Rosa ist Rot mit viel Grün und Blau) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 110;
/** CIELAB (D65) aus sRGB und der Farbabstand ΔE (CIE 1976), wie im Test des Muschelboots */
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
const OTHERS = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK];
const SAVED = { ...DUG, ...BUILT };
/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt Pilzwald */
const worldFor = (seed: number) => worldOf(seed, [...OTHERS, PILZE_PACK], SAVED);
/**
 * Seeds, in denen das Pendel vor dem Pilztor eng biegt, mit der gemessenen Grenze (Halbmesser, Felder; Messung über
 * Seeds 1–100 in docs/games/pilzwelt.md, „PZ10“); sonst mindestens `WIDE_BEND` − 0,75
 */
const NARROW: Readonly<Record<number, number>> = {
  8: 0.9,
  11: 1.8,
  13: 2.1,
  24: 0.3,
  29: 1.1,
  51: 0.8,
  83: 0.4,
  89: 0.6,
};
/**
 * Stichprobe und die engsten Seeds der Messung (8, 24), im tiefen Lauf Seeds 1–20 und alle Seeds der Messung unter 1,5
 * Feldern (24, 29, 51, 83, 89; 8 liegt in 1–20)
 */
const SEEDS = seedsFor([...seedRange(1, 20), 24, 29, 51, 83, 89], [...SAMPLE_SEEDS, 8, 24]);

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
  const r = schnirkelRoute(w)!;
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
  events.filter((e): e is RideEvent => e.type === 'ride' && e.id === SCHNIRKEL);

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

describe('Schnirkel: Eintrag', () => {
  it('ein Pendel des Pilzwalds, vom ersten Besuch an da, Glitzi hat einen Platz, Tempo wie Schlitten und Zug, keine feste Dauer, eigenes Signal', () => {
    expect(SCHNIRKEL_SPEC).toMatchObject({
      id: 'schnirkel',
      gate: 'pilze',
      pace: 0.9,
      out: 'bereit',
      pennant: 'pilz',
      always: true,
      perch: true,
    });
    // #352 F1: Im Gang und hinter dem Pilztor biegt sie enger als Zug und Schlitten und fuhr mit `pace` 0,8 im Mittel
    // langsamer (Seed 1: 5,7 Felder je s, der Segler 6,7); 0,9 hebt ihr Mittel auf das der anderen, auf geraden Stücken
    // bleibt sie unter dem schnellsten Schlitten (9 Felder je s)
    expect(SCHNIRKEL_SPEC.pace).toBeGreaterThan(RIDES.find((r) => r.id === 'hoehle')!.pace!);
    expect(SCHNIRKEL_SPEC.pace).toBeLessThanOrEqual(0.9);
    expect(SCHNIRKEL_SPEC.ticks[0]).toBeLessThan(30); // keine feste Dauer, die das Tempo erzwingt (nicht die 20 s aus „Reisewege“)
    expect(
      SCHNIRKEL_SPEC.loop ?? SCHNIRKEL_SPEC.slide ?? SCHNIRKEL_SPEC.ferry ?? SCHNIRKEL_SPEC.tunnel,
    ).toBeUndefined();
    expect(SCHNIRKEL_SPEC.signal.every(penta)).toBe(true);
    expect(SCHNIRKEL_SPEC.signal[0]).toBeCloseTo(523.25, 1); // „Blubb C5–E5“ (Konzept)
    expect(SCHNIRKEL_SPEC.signal.at(-1)).toBeCloseTo(659.25, 1);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(pack.rules?.vehicle).toBe(schnirkel);
    expect(pack.sights!.map((x) => x.id)).toContain('halt:schnirkel');
    expect('ready' in schnirkel).toBe(false); // sie ist immer da (`RideSpec.always`); ans Bett kommt sie erst mit PZ11
    expect('needs' in schnirkel).toBe(false); // sie braucht nur die Lichtung und ihre eigene Welt
    // sie gleitet nur an Land: ihr Weg kennt nur Lichtung, Gang und Pilzwald, und Wasser ist dort nie befahrbar
    expect(GROUND.realms).toEqual(['lichtung', 'pilze']);
  });

  it('Farben: Haus Rosa (#f4a6cc), Beige, Waldgrün, Moos; kein Rot, kein Gold außer am Saum bis zur ersten Fahrt, Rosa weit weg vom Gold', () => {
    const colors = Object.values(SCHNIRKEL_COLORS).flatMap((c) => (typeof c === 'string' ? [c] : [...c]));
    expect(colors.filter((c) => !notRed(c))).toEqual([]);
    expect(colors).not.toContain(GOLD.side);
    expect(colors).not.toContain(GOLD.top);
    expect(SCHNIRKEL_COLORS.house[1]).toBe('#f4a6cc'); // Konzept Teil G: „Schnirkels Haus #f4a6cc“
    const near = colors.filter((c) => Math.min(...GOLDS.map((g) => deltaE(c, g))) < 15);
    const own: readonly string[] = [...SCHNIRKEL_COLORS.house, ...SCHNIRKEL_COLORS.coil, ...SCHNIRKEL_COLORS.foot];
    expect(near.filter((c) => own.includes(c))).toEqual([]);
    // Gold nur am Saum des Blatts, bis zur ersten Fahrt
    const gold = (look: Parameters<typeof schnirkelParts>[0]) =>
      schnirkelParts(look).filter((p) => p[6] === GOLD.side || p[7] === GOLD.top).length;
    expect(gold({ gold: true })).toBeGreaterThan(0);
    expect(gold({ gold: false, rider: true, lit: true })).toBe(0);
    // die Glitzerspur hinter ihr: Silber und Rosa wie die Glitzerspur des Vorplatzes (Konzept: „kein Gold“)
    expect([PILZE_COLORS.orte.silber, PILZE_COLORS.orte.rosa].flat().every((c) => notRed(c))).toBe(true);
  });

  it('verbindet den Pilzwald mit der Lichtung, sobald das Pilztor offen ist (ohne es nicht)', () => {
    expect(linkedBy([PILZE_PACK], { packs: {}, openGates: OPEN })('pilze')).toBe(true);
    expect(linkedBy([PILZE_PACK], { packs: {}, openGates: ['eis'] })('pilze')).toBe(false);
  });
});

describe('Schnirkel: Halte und Strecke', () => {
  afterEach(() => forgetWorlds(1));

  it('ihr Halt liegt im Platz `halt` rechts vom Hauptweg am Vorplatz, fern vom Hauptweg und vom Klangstein', () => {
    expect(haltOk(...HALT.at)).toBe(true);
    expect(haltOk(...PILZE.bed)).toBe(false); // nicht am Bett
    expect(haltOk(...PILZE.gateStone)).toBe(false);
    expect(haltOk(...MOUTH)).toBe(false); // nicht gleich hinter der Mündung, wie in PZ10
    expect(haltOk(PILZE.way.x1, HALT.at[1])).toBe(false); // nicht am Hauptweg
    expect(HALT.at[0]).toBeGreaterThan(PILZE.way.x1); // rechts vom Hauptweg, das Bett links (Skizze 5)
    expect(PILZE.bed[0]).toBeLessThan(PILZE.way.x0);
    expect(WAY_GAP).toBeGreaterThanOrEqual(2);
  });

  it.each(SEEDS)(
    'Seed %i: Vorplatz → Gang → Pilztor neben der Torplatte → Weltpfad → Portalstein; nur an Land, weite Bögen, Platz neben allen Plattformen und Fahrzeugen',
    (seed) => {
      const w = worldFor(seed);
      const r = schnirkelRoute(w)!;
      expect(r).toBeDefined();
      expect(r.air).toBeUndefined(); // sie gleitet an Land
      expect(r.oneway).toBeUndefined();
      expect(r.ease).toBe(EASE);
      expect(r.even).toBe(true);
      expect(r.both).toBe(true);
      // Halt am Vorplatz: im Platz `halt`, auf Moos oder Erdpfad ohne Zierde, kein Wasser
      expect(w.realm(...r.stops.home)).toBe('pilze');
      expect(haltSpots(w).map(key)).toContain(key(r.stops.home));
      const at = pilzField(w)!;
      const plan = new Map<string, readonly [number, number]>();
      for (let v = -40; v <= -20; v++) for (let u = -10; u <= 15; u++) plan.set(key(at(u, v)), [u, v]);
      expect(haltOk(...plan.get(key(r.stops.home))!)).toBe(true);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const c = w.cell(r.stops.home[0] + dx, r.stops.home[1] + dy);
          expect(['moss', 'path']).toContain(c.ground);
          expect(c.deco).toBeNull();
        }
      // Halt auf der Lichtung am Portalstein des Pilzwalds, außerhalb der Wiese und des Kreises der Portalsteine
      const portal = w.portals.get('pilze')!;
      const lbed = w.homes.lichtung.bed;
      expect(w.realm(...r.stops.out)).toBe('lichtung');
      expect(schnirkelStop(w)).toEqual(r.stops.out);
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
      // nur an Land, Schritt für Schritt, befahrbar, höchstens eine Stufe, über keine Torplatte, durch das Pilztor
      const bad: string[] = [];
      r.path.forEach((p, i) => {
        // Schilf nur zur Not (`reedRoad` im Pendel): in Seed 24 steht es am Teich gleich hinter dem Pilztor
        if (!GROUND.drivable(w, ...p) && w.cell(...p).deco !== 'reed') bad.push(`nicht befahrbar ${key(p)}`);
        if (w.cell(...p).ground === 'water') bad.push(`Wasser ${key(p)}`);
        const q = r.path[i - 1];
        if (!q) return;
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
        if (Math.abs((standHeight(w, OPEN, ...p) ?? 0) - (standHeight(w, OPEN, ...q) ?? 0)) > 1) bad.push(`Stufe ${i}`);
      });
      expect(bad).toEqual([]);
      expect(r.path.some(([x, y]) => w.cell(x, y).plate)).toBe(false);
      expect(r.path.some(([x, y]) => w.cell(x, y).gate === 'pilze')).toBe(true);
      expect(r.path.some(([x, y]) => w.cell(x, y).garden)).toBe(false); // nie über eine Wiese
      expect(r.path.some(([x, y]) => w.cell(x, y).deco === 'hutrutsche')).toBe(false);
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
      const others = vehiclesOf([...OTHERS, PILZE_PACK]).filter((v) => !['schnirkel', 'wolken'].includes(v.spec.id));
      expect(others.length).toBeGreaterThanOrEqual(15);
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
      for (const p of r.seats.home) expect(w.realm(...p)).toBe('pilze');
      for (const p of r.seats.out) expect(w.realm(...p)).toBe('lichtung');
      for (const p of [...r.seats.home, ...r.seats.out]) expect(r.on.has(key(p))).toBe(false);
      // in weiten Bögen, wo es geht: der Bogen beginnt und endet an den Halten. Enger als `WIDE_BEND` nur, wo vor dem
      // Pilztor Teich, Portal und Felsen eng stehen (`NARROW`), nie enger als der Bogen-Guard erlaubt
      const b = bendFor(r)!;
      expect(b.arcs).toHaveLength(r.path.length);
      expect(tightest(b.curve)).toBeGreaterThan(NARROW[seed] ?? WIDE_BEND - 0.75);
      const [first, last] = [b.curve.at(0), b.curve.at(b.curve.length)];
      expect(Math.hypot(first.x - r.stops.home[0], first.y - r.stops.home[1])).toBeLessThan(1e-6);
      expect(Math.hypot(last.x - r.stops.out[0], last.y - r.stops.out[1])).toBeLessThan(1e-6);
      expect(r.seen!.every((v, i) => i === 0 || v >= r.seen![i - 1]!)).toBe(true);
      // die Glitzerspur des Vorplatzes (PZ7, nur Bild) liegt auf ihrer Strecke gleich hinter dem Halt, im Pilzwald
      const spur = orteOf(w)!.spur;
      expect(spur).toHaveLength(PILZE.orte.spur.length);
      expect(spur).toEqual(r.path.slice(1, 1 + spur.length));
      for (const p of spur) expect(w.realm(...p)).toBe('pilze');
    },
  );

  it.each([1, 42])(
    'Seed %i: nichts außerhalb des Pilzwalds rückt: jedes andere Fahrzeug fährt und hält wie ohne das Paket des Pilzwalds',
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
      expect(schnirkelRoute(w)).toBeDefined();
    },
  );

  it('nur mit offenem Pilztor und gebautem Pilzwald; ohne Paket keine Strecke', () => {
    const w = worldFor(1);
    expect(schnirkel.route(w, { packs: {}, openGates: OPEN.filter((g) => g !== 'pilze') })).toBeUndefined();
    expect(schnirkel.route(w, { packs: {}, openGates: OPEN })).toBe(schnirkelRoute(w));
    expect(schnirkelRoute(worldOf(1, OTHERS, SAVED))).toBeUndefined();
  });
});

describe('Schnirkel: fahren', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = schnirkelRoute(w)!;
  });

  it('vom ersten Besuch an steht sie an beiden Halten; Tiere meiden Halt und Strecke; Glitzi führt hin bis zur ersten Fahrt', () => {
    const pilze = nextTo(w, r.stops.home).s;
    const lichtung = nextTo(w, r.stops.out).s;
    expect(stageOf(pilze.packs, SCHNIRKEL)).toBeUndefined();
    expect(parked(SCHNIRKEL_SPEC, r, pilze, w)?.end).toBe('home');
    expect(parked(SCHNIRKEL_SPEC, r, lichtung, w)?.end).toBe('out');
    const sight = haltSight(schnirkel);
    expect(sight.cells(w, pilze)).toEqual([r.stops.home]);
    expect(sight.cells(w, lichtung)).toEqual([r.stops.out]);
    const engine = FAHRT_PACK.rules!.ride!(vehiclesOf([PILZE_PACK]));
    const walker = { ...initialState(w).animals[0]!, mode: 'wander' as const };
    for (const p of [r.stops.home, r.path[1]!, r.stops.out, r.path.at(-2)!])
      expect(engine.blocks(lichtung, w, walker, ...p)).toBe(true);
  });

  it('hin: hineinlaufen steigt ein, sie gleitet durch das Pilztor auf die Lichtung, die erste Fahrt ist gemerkt; zurück an den Vorplatz; seitlich aussteigen', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    const seated = play(s, w, [{ type: 'move', dir, fresh: true }]);
    expect(seated.s.ride).toMatchObject({ id: SCHNIRKEL, to: 'out', phase: 'seated' });
    expect(rides(seated.events).map((e) => e.what)).toEqual(['board']);
    const there = ride(seated.s, w);
    expect(there.s.ride).toBeUndefined();
    expect(w.realm(there.s.player.x, there.s.player.y)).toBe('lichtung');
    expect(cheb([there.s.player.x, there.s.player.y], r.stops.out)).toBeLessThanOrEqual(2);
    expect(there.s.docked?.[SCHNIRKEL]).toBe('out');
    expect(ridden(there.s.packs, SCHNIRKEL)).toBe(true);
    expect(haltSight(schnirkel).done!(there.s)).toBe(true);
    const whats = rides(there.events).map((e) => e.what);
    expect(whats).toContain('go');
    expect(whats.at(-1)).toBe('alight');
    expect(there.events.some((e) => e.type === 'realm' && e.to === 'lichtung')).toBe(true);
    // im Mittel so schnell wie Segler und Muschelboot, sanft an- und abfahren, keine feste Dauer (Seed 1: 142 Felder; #352
    // F1: vorher 20,8 s, jetzt knapp 19 s)
    expect(r.path.length / (there.ticks / 10)).toBeGreaterThan(7);
    expect(there.ticks / 10).toBeLessThan(20);
    // seitlich neben dem Blattwägelchen ausgestiegen, wo frei ist: die erste Wahl von `besideOf`, sonst nah daneben
    const wish = besideOf(there.s, w, 'out');
    expect(wish.length).toBeGreaterThanOrEqual(3);
    expect(cheb([there.s.player.x, there.s.player.y], r.stops.out)).toBeGreaterThanOrEqual(1);
    // zurück: von der Lichtung an den Vorplatz
    const { s: back, dir: d2 } = nextTo(w, r.stops.out, there.s.packs);
    const home = ride(play(back, w, [{ type: 'move', dir: d2, fresh: true }]).s, w);
    expect(w.realm(home.s.player.x, home.s.player.y)).toBe('pilze');
    expect(home.s.docked?.[SCHNIRKEL]).toBe('home');
    expect(Math.abs(home.ticks - there.ticks)).toBeLessThanOrEqual(3 + 10);
    // nie im Tauteich ausgestiegen
    expect(w.cell(home.s.player.x, home.s.player.y).ground).not.toBe('water');
  });
});

describe('Schnirkel: Bild und Töne', () => {
  let w: World;
  let r: RideRoute;
  beforeAll(() => {
    w = worldFor(1);
    r = schnirkelRoute(w)!;
  });

  it('am Halt: Halteplätze an beiden Halten, goldener Saum bis zur ersten Fahrt, keine Glitzerspur; nach dem Ankommen dreht sie auf der Stelle', () => {
    const { s } = nextTo(w, r.stops.home);
    const bodies = schnirkelBodies(s, w, AT);
    expect(bodies.filter((b) => b.id.startsWith('schnirkel:platz')).map((b) => [b.x, b.y])).toEqual([
      r.stops.home,
      r.stops.out,
    ]);
    expect(bodies.filter((b) => b.id.startsWith('schnirkel:spur'))).toEqual([]);
    const snail = bodyOf(bodies, SCHNIRKEL_ID)!;
    expect([snail.x, snail.y]).toEqual(r.stops.home);
    expect(snail.key.endsWith('1')).toBe(true); // goldener Saum
    expect(snail.seat).toBeUndefined();
    const after = { ...s, packs: { fahrt: { schnirkel: { stage: 'bereit', gefahren: true } } } } as State;
    expect(bodyOf(schnirkelBodies(after, w, AT), SCHNIRKEL_ID)!.key.endsWith('0')).toBe(true);
    expect(TURN_TICKS).toBeGreaterThan(5);
    // ohne offenes Pilztor nichts
    expect(schnirkelBodies({ ...s, openGates: ['eis'] }, w, AT)).toEqual([]);
  });

  it('unterwegs: die Figur im Blatt, Glitzi oben auf dem Haus, der Fuß wellt mit dem Weg, dahinter die Glitzerspur; bei reduzierter Bewegung ruht beides', () => {
    const { s, dir } = nextTo(w, r.stops.home);
    let cur = play(s, w, [{ type: 'move', dir, fresh: true }]).s;
    cur = {
      ...cur,
      animals: [{ ...initialState(w).animals[0]!, id: 'drache', aboard: true as const, aloft: true as const }],
    };
    const waves = new Set<string>();
    let trail = 0;
    for (let i = 0; i < 80; i++) {
      cur = step(cur, w, TICK, undefined, undefined, RULES).state;
      const bodies = schnirkelBodies(cur, w, AT);
      const b = bodyOf(bodies, SCHNIRKEL_ID)!;
      if (cur.ride?.phase === 'go') {
        expect(b.seat).toBe(true);
        expect(b.spare).toEqual(SCHNIRKEL_SPARE);
        waves.add(b.key.split(':')[2]!);
        trail = Math.max(trail, bodies.filter((x) => x.id.startsWith('schnirkel:spur')).length);
        const still = schnirkelBodies(cur, w, { ...AT, reduced: true });
        expect(bodyOf(still, SCHNIRKEL_ID)!.key.split(':')[2]).toBe('0');
        expect(still.filter((x) => x.id.startsWith('schnirkel:spur'))).toEqual([]);
      }
    }
    expect(waves.size).toBe(WAVE_STEPS); // alle Stellungen der Welle kommen vor
    expect(trail).toBe(SPUR);
    expect([waveAt(0), waveAt(WAVE_STEP), waveAt(2 * WAVE_STEP), waveAt(3 * WAVE_STEP)]).toEqual([0, 1, 2, 0]);
    // Glitzi sitzt hoch: oben auf dem Haus, über dem Kopf des Kinds
    expect(SCHNIRKEL_SPARE.z).toBe(HOUSE_TOP);
    expect(HOUSE_TOP).toBeGreaterThan(0.9);
  });

  it('abends glimmt ihr Haus', () => {
    const { s } = nextTo(w, r.stops.home);
    const day = bodyOf(schnirkelBodies(s, w, { ...AT, evening: 0, lit: true }), SCHNIRKEL_ID)!;
    const dusk = bodyOf(schnirkelBodies(s, w, { ...AT, evening: DUSK, lit: true }), SCHNIRKEL_ID)!;
    const halo = (b: RideBody) => b.parts.filter((p) => p[9]?.halo).length;
    expect(halo(day)).toBe(0);
    expect(halo(dusk)).toBeGreaterThan(0);
  });

  it('Töne: das „blubb“ nur beim Anfahren, ein Ton beim Ankommen, sonst leise und nie im Takt; „Gute Nacht“ in Sichtweite des Betts', () => {
    const fx = (what: RideEvent['what']) => schnirkelFx({ type: 'ride', what, id: SCHNIRKEL } as RideEvent)!;
    expect(fx('go').score).toBe(BLUBB_GO);
    expect(fx('arrive').score).toBe(ANKUNFT);
    expect(fx('board').score).toEqual([]);
    expect(fx('alight').score).toEqual([]);
    expect(schnirkelFx({ type: 'ride', what: 'go', id: 'muschelboot' } as RideEvent)).toBeUndefined();
    for (const [hz, , , gain] of [...BLUBB_GO, ...ANKUNFT, ...SCHNIRKEL_NIGHT]) {
      expect(penta(hz)).toBe(true);
      expect(gain).toBeLessThanOrEqual(0.035);
    }
    const asleep = { ...nextTo(w, r.stops.out).s, sleeping: true };
    expect(schnirkelGoodNight({ ...asleep, dozing: ['schnirkel'] }, w)).toBeUndefined();
  });
});
