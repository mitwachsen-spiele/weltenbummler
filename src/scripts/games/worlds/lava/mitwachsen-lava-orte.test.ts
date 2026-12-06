// Krustensaum und Orte statt Streu (Plan docs/games/lavawelt.md): Der Krustensaum ist seit #125 dunkle Kruste mit
// Glutfugen in 2D, 3D und auf der Karte, gemessen gegen Boden und Lava (Kontrast, Farbabstand; Aufgabe 18 von #96). Seit
// #125 Aufgabe 4 („Lava-Leben“) liegt keine gewürfelte Fülle mehr am Boden: Die Welt hat feste Orte (Dampfgarten,
// Säulenwald, Obsidianfeld, Glutriss-Platz, Farne im Farnhain, Glutblumen am Rundweg), gleich in jedem Seed, jedes Ding
// ringsum frei (alles bleibt erreichbar), bis nach hinten verteilt, dazwischen ruhiger Boden. Ihr Bild ohne Aktionsgold (Rot
// ist seit #137 erlaubt), nichts Begehbares leuchtet; das Lava-Leben (Dampf reihum, Glitzern, die große Fontäne im Herz des Sees) ist stumm,
// wirft kein Licht und ruht bei reduzierter Bewegung, `calm`, nachts und im Schlaf. Ganze Welten: im tiefen Lauf Seeds
// 1–20 (Regel „Welten bauen ~20 Seeds tief“).
import { describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { haloCompact } from '../../../../lib/games/shade';
import type { Cell } from '../../mitwachsen-cell';
import { CRUST, flatColors } from '../../mitwachsen-ground-2d';
import { mapColor } from '../../mitwachsen-map';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, kesselPlace, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lavaPlan, placeLava } from './mitwachsen-lava';
import { SOLID_ORTE, blumenSpots, isOrt, orteSpots } from './mitwachsen-lava-orte';
import {
  HERZ_STEPS,
  HERZ_TALL,
  glintBodies,
  glints,
  herzAt,
  herzBodies,
  herzParts,
  hopBodies,
  hopLifts,
  hopSpots,
  orteBoxes,
  orteOf,
  puffParts,
  threadAt,
  threadBodies,
  threadSpots,
  ventBodies,
  ventPuff,
} from './mitwachsen-lava-orte-look';
import { COOL_STEPS, GLUT_DAY, GLUT_NIGHT, ringColors } from '../../mitwachsen-glut-block';
import { crustOf, view3d } from './view-3d';
import { DOT, crustDot } from './mitwachsen-lava-look';
import { organBoxes, pipeBoxes } from './mitwachsen-lava-spielorte-look';
import { view } from './view-2d';

const SEEDS = seedsFor(seedRange(1, 20));
const key = (x: number, y: number) => `${x},${y}`;
const RING = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const)).filter(([dx, dy]) => dx || dy);
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, LAVA_PACK) as ReturnType<typeof placeLava>;

/* ---------- Farben messen (WCAG-Kontrast, Farbabstand ΔE in Lab) ---------- */

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(lin) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [lo, hi] = [luminance(a), luminance(b)].sort((p, q) => p - q) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
function lab(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map(lin) as [number, number, number];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [x, y, z] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ];
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
const deltaE = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]!));
const chroma = (hex: string) => Math.hypot(lab(hex)[1], lab(hex)[2]);
const reddish = (hex: string) => {
  const [r, g] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16)];
  return r > 150 && g < 0.45 * r;
};

/** Oberseite eines Bodens der Lava-Welt in 2D */
const topOf = (c: Cell) => flatColors(c)?.[1];
/** Alle Farben der Block-Lava: jeder Ring, am Tag und in jeder Stufe des Abkühlens bis zur Herdplatten-Nacht */
const GLUT = Array.from({ length: COOL_STEPS + 1 }, (_, step) =>
  [0, 1, 2].flatMap((r) => Object.values(ringColors(r, 0, step))),
).flat();

describe('Krustensaum: dunkle Kruste mit Glutfugen (Aufgabe 18, seit #125 Ufer A)', () => {
  it('in 2D, 3D und auf der Karte fast schwarzbraun, dunkler als der Boden; die Lava bleibt das Hellste, nichts glüht', () => {
    const crust: Cell = {
      h: 1,
      ground: 'basalt',
      deco: null,
      region: 'lava',
      solid: false,
      biome: 'lava',
      crust: true,
    };
    const floor: Cell = { ...crust, crust: undefined };
    expect(flatColors(crust)).toEqual([CRUST.side, CRUST.top]);
    expect(mapColor(crust)).toBe(CRUST.top);
    // Glutfugen: auf gut jedem dritten Feld ein kleiner Punkt Honig an einer Fuge, in 2D und 3D an derselben Stelle
    let dots = 0;
    for (let y = 0; y < 30; y++)
      for (let x = 0; x < 30; x++) {
        const dot = crustDot(x, y);
        const flat = view.ground(crust, x, y, true);
        const own = view3d.ground(crust, [], x, y)!;
        expect(own).toMatchObject({ top: CRUST.top, side: CRUST.side });
        if (!dot) {
          expect(flat).toBeNull();
          expect(own.inlay).toBeUndefined();
          continue;
        }
        dots++;
        expect(flat!.slice(0, 5)).toEqual([x + dot[0], y + dot[1], 1, DOT, DOT]);
        expect(flat![7]).toBe(CRUST.fuge);
        expect(flat![8]).toBeUndefined(); // kein Leuchten
        expect(own.inlay).toEqual({ color: CRUST.fuge, rect: [dot[0], dot[1], DOT, DOT] });
        expect(own).toEqual(crustOf(x, y));
        for (const v of dot) expect(v > 0 && v < 1 - DOT + 1e-9).toBe(true); // im Block, nie an seinem Rand
      }
    expect(dots / 900).toBeGreaterThan(0.25); // gut jedes dritte Feld …
    expect(dots / 900).toBeLessThan(0.42); // … nicht mehr: nur wenige Punkte
    expect(view.ground(floor, 4, 7, true)).toBeNull();
    // dunkler als Boden und Dampftal, die Lava (Tag und Herdplatten-Nacht) weit heller als die Kruste
    const basalt = flatColors(floor)!;
    expect(luminance(CRUST.top)).toBeLessThan(luminance(basalt[1]));
    expect(contrast(CRUST.top, basalt[1])).toBeGreaterThanOrEqual(1.6); // gemessen 1,7 : 1 (Dampftal 3,6 : 1)
    // gegen jede Farbe der Lava, auch den dunklen Fleck der Herdplatten-Nacht: oben gemessen ab 3,44 : 1, Seite ab 3,02 : 1
    for (const g of GLUT) expect(contrast(CRUST.top, g), g).toBeGreaterThanOrEqual(3.4);
    for (const g of GLUT) expect(contrast(CRUST.side, g), g).toBeGreaterThanOrEqual(3);
    expect(contrast(CRUST.top, mapColor({ ...floor, ground: 'lava' })), 'Karte').toBeGreaterThanOrEqual(3.5);
    // die Glutfuge ist ein roter Riss (#137 Aufgabe 3): dunkler als jede Farbe der Lava am Tag, kein Gold
    for (const pal of GLUT_DAY)
      for (const g of Object.values(pal)) expect(luminance(CRUST.fuge)).toBeLessThan(luminance(g));
    expect(GLUT_NIGHT).toHaveLength(3);
    expect(CRUST.fuge).not.toBe(ACTION_GOLD);
    expect(reddish(CRUST.fuge)).toBe(true); // glüht rot …
    for (const c of [CRUST.top, CRUST.side]) expect(reddish(c), c).toBe(false); // … in der matten Kruste
    expect(chroma(CRUST.top)).toBeLessThanOrEqual(10); // matt, kein Schein
  });

  it.each(SEEDS)(
    'Seed %i: jedes Feld des Saums trägt die Farbe, jeder Nachbar am Boden ist deutlich heller',
    (seed) => {
      const w = lavaWorld(seed);
      const { at } = placeOf(seed);
      const bad: string[] = [];
      let n = 0;
      for (const c of lavaPlan().values()) {
        if (c.kind !== 'crust') continue;
        const p = at(c.u, c.o);
        const cell = w.cell(...p);
        if (cell.deco || cell.region !== 'lava') continue; // ein Ding steht darauf (Halt, Spielort): eigenes Bild
        n++;
        if (!cell.crust) bad.push(`${key(...p)} ohne Saum`);
        for (const [dx, dy] of RING) {
          const m = w.cell(p[0] + dx, p[1] + dy);
          const top = topOf(m);
          if (m.crust || m.region !== 'lava' || m.ground === 'lava' || !top) continue;
          if (deltaE(top, CRUST.top) < 15 || contrast(top, CRUST.top) < 1.6)
            bad.push(`${key(...p)}: Nachbar ${m.ground} ${top}`);
        }
      }
      expect(n).toBeGreaterThan(60);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

/** Felder der Lava-Welt (Grundriss in der Karte) mit ihrer Zelle */
const fieldsIn = (w: World, seed: number) => {
  const { at } = placeOf(seed);
  return [...lavaPlan().values()].map((c) => ({ plan: c, p: at(c.u, c.o), c: w.cell(...at(c.u, c.o)) }));
};

/** Was an der Lage eines Dings der Orte falsch ist: auf Saum, Lava, Rundweg oder Garten; Festes nicht ringsum frei */
function ortFaults(w: World, bed: Point, { plan, p, c }: ReturnType<typeof fieldsIn>[number]): string[] {
  const bad: string[] = [];
  const where = `${c.deco} ${key(...p)}`;
  if (plan.kind !== 'floor' || plan.keep || plan.lane !== undefined || plan.trail)
    bad.push(`${where} auf ${plan.kind}`);
  if (c.crust || c.ground === 'lava' || c.garden || c.roof || c.lane || c.trail) bad.push(`${where} auf Saum/Garten`);
  if (Math.hypot(p[0] - bed[0], p[1] - bed[1]) <= LAVA.home) bad.push(`${where} im Garten`);
  const solid = (SOLID_ORTE as readonly string[]).includes(c.deco!);
  if (solid !== c.solid) bad.push(`${where} ${c.solid ? 'fest' : 'begehbar'}`);
  if (!solid) return bad;
  for (const [dx, dy] of RING) {
    const n = w.cell(p[0] + dx, p[1] + dy);
    if (n.solid || n.ground === 'lava' || n.region !== 'lava') bad.push(`${where}: Nachbar zu`);
  }
  return bad;
}

describe('Orte statt Streu: Lage (#125 Aufgabe 4)', () => {
  it.each(SEEDS)(
    'Seed %i: jedes Ding an seinem Ort, fest ringsum frei, nie auf Saum, Lava, Rundweg oder Garten; alles erreichbar',
    (seed) => {
      const w = lavaWorld(seed);
      const { at } = placeOf(seed);
      const bed = w.homes.lava.bed;
      const bad: string[] = [];
      // jedes geplante Ding steht da, wo es geplant ist (Glutstern, Dampfgarten, Säulenwald, Obsidianfeld)
      for (const s of orteSpots()) {
        const c = w.cell(...at(...s.at));
        if (c.deco !== s.deco || c.note !== s.note) bad.push(`${s.deco} ${s.at.join(',')}: ${c.deco}`);
      }
      // Farne im Farnhain und Glutblumen am Rundweg: fast alle (ein Tier wohnt vielleicht auf einem Feld)
      const farn = LAVA.orte.farn.filter((s) => w.cell(...at(...s)).deco === 'lavafarn').length;
      expect(farn, `Seed ${seed}`).toBeGreaterThanOrEqual(LAVA.orte.farn.length - 1);
      const blumen = blumenSpots([...lavaPlan().values()]);
      const blooms = blumen.filter((s) => w.cell(...at(...s)).deco === 'glutblume').length;
      expect(blooms, `Seed ${seed}`).toBeGreaterThanOrEqual(12);
      for (const f of fieldsIn(w, seed)) if (isOrt(f.c)) bad.push(...ortFaults(w, bed, f));
      // der Glutriss-Platz: dunkle Kruste rings um den Glutstern, begehbar
      const [su, so] = LAVA.orte.glutriss;
      for (const [dx, dy] of RING) {
        const c = w.cell(...at(su + dx, so + dy));
        if (!c.crust || c.solid || c.deco) bad.push(`Platz ${su + dx},${so + dy}: ${c.deco}`);
      }
      // jeder begehbare Boden der Lava-Welt bleibt vom Bett aus erreichbar
      const seen = new Set(reachable(w, ['lava'], [bed[0] + 1, bed[1]]).map((q) => key(...q)));
      for (const { p, c } of fieldsIn(w, seed))
        if (!c.solid && c.ground !== 'lava' && c.region === 'lava' && !seen.has(key(...p)))
          bad.push(`${key(...p)} nicht erreichbar`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)('Seed %i: fest gesetzt statt gewürfelt, ruhiger Boden dazwischen, Orte bis nach hinten', (seed) => {
    const w = lavaWorld(seed);
    const fields = fieldsIn(w, seed);
    const walk = fields.filter(({ c }) => c.region === 'lava' && c.ground !== 'lava' && !c.solid);
    const orte = fields.filter(({ c }) => isOrt(c));
    // Streu der Aufgabe 18 lag bei 10,8 bis 11,8 Dingen je 100 begehbare Felder; jetzt nur an den Orten
    const per100 = (orte.length / walk.length) * 100;
    expect(per100, `Seed ${seed}`).toBeLessThan(3);
    // ruhiger Boden: weiter als 4 Felder von jedem Ort, vom Rundweg und von allem anderen frei liegt kein Ding der Orte
    const [cu, co] = LAVA.orte.dampfgarten.at;
    const spots = [
      [cu, co],
      ...LAVA.orte.saeulen.map(([u, o]) => [u, o]),
      ...LAVA.orte.obsidian,
      LAVA.orte.glutriss,
      ...LAVA.orte.farn,
      ...blumenSpots([...lavaPlan().values()]),
    ];
    const lonely = orte.filter(
      ({ plan }) => !spots.some(([u, o]) => Math.hypot(plan.u - u, plan.o - o) <= LAVA.orte.dampfgarten.r + 0.5),
    );
    expect(
      lonely.map(({ p }) => key(...p)),
      `Seed ${seed}`,
    ).toEqual([]);
    // Orte bis nach hinten: Dampfgarten, Säulenwald, Obsidianfeld und Glutriss-Platz liegen in der hinteren Hälfte
    for (const o of [co, LAVA.orte.saeulen[0]![1], LAVA.orte.obsidian[0]![1], LAVA.orte.glutriss[1]])
      expect(o).toBeGreaterThan(LAVA.shape.ry + 6);
    if (seed !== SEEDS[0]) return;
    // gleich in jedem Seed: dieselben Dinge an denselben Lagen [quer, vom Tor weg] (ein Seed mit 14 Glutblumen: 3)
    const sig = (s: number) =>
      fieldsIn(lavaWorld(s), s)
        // auf einem Farn kann ein Tier wohnen; einer Glutblume nimmt je nach Lage des Säulendachs das Zuhause den Platz
        .filter(({ c }) => isOrt(c) && c.deco !== 'lavafarn' && c.deco !== 'glutblume')
        .map(({ plan, c }) => `${plan.u},${plan.o}:${c.deco}:${c.note}`)
        .sort()
        .join('|');
    expect(sig(seed + 1)).toBe(sig(seed));
    expect(sig(3)).toBe(sig(seed));
    expect(createWorld(seed, [EIS_PACK, LAVA_PACK]).cell(...placeOf(seed).at(...LAVA.orte.glutriss)).deco).toBe(
      'glutstern',
    );
  });

  it('jeder Ort ist vom Bett aus höchstens 80 Schritte weit und keine Sehenswürdigkeit (stumm, ruft nie)', () => {
    const w = lavaWorld(1);
    const { at } = placeOf(1);
    const bed = w.homes.lava.bed;
    const dist = new Set(reachable(w, ['lava'], [bed[0] + 1, bed[1]]).map((p) => key(...p)));
    // Schritte zu Fuß vom Bett (Breitensuche über begehbare Felder, eine Stufe hinauf)
    const steps = new Map<string, number>([[key(bed[0] + 1, bed[1]), 0]]);
    const queue: Point[] = [[bed[0] + 1, bed[1]]];
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i]!;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const n: Point = [x + dx, y + dy];
        const c = w.cell(...n);
        if (steps.has(key(...n)) || !dist.has(key(...n)) || c.h - w.cell(x, y).h > 1) continue;
        steps.set(key(...n), steps.get(key(x, y))! + 1);
        queue.push(n);
      }
    }
    for (const s of orteSpots()) {
      const p = at(...s.at);
      const near = RING.map(([dx, dy]) => steps.get(key(p[0] + dx, p[1] + dy)) ?? Infinity);
      expect(Math.min(...near), `${s.deco} ${s.at.join(',')}`).toBeLessThanOrEqual(80);
    }
    // keine Sehenswürdigkeit an einem Ort: sie riefe sonst. Nur der Feuersalamander liegt eingerollt auf dem Glutstern
    // (#137 Aufgabe 5): Glitzi führt zu ihm, dem Wesen, nicht zum Ort
    const placed = new Set(orteSpots().map((s) => key(...at(...s.at))));
    const sighted = initialState(w);
    for (const sight of LAVA_PACK.sights ?? [])
      for (const p of sight.cells(w, sighted))
        expect(
          placed.has(key(...p)) && !(sight.id === 'lava:feuersalamander' && w.cell(...p).deco === 'glutstern'),
          sight.id,
        ).toBe(false);
  });
});

describe('Orte statt Streu: Bild (#125 Aufgabe 4)', () => {
  const cell = (deco: Cell['deco'], note = 0): Cell => ({
    h: 1,
    ground: 'basalt',
    deco,
    region: 'lava',
    solid: false,
    biome: 'lava',
    note,
  });
  const all = (d: Cell['deco']) => [0, 1, 2, 3].flatMap((n) => orteBoxes(cell(d, n), 3, 4) ?? []);

  it('ohne Aktionsgold, im Feld; nur Kelche der Glutblumen und der Glutstern leuchten, nichts Begehbares', () => {
    const bad: string[] = [];
    for (const d of [...SOLID_ORTE, 'lavafarn'] as const) {
      const boxes = all(d);
      expect(boxes.length, d).toBeGreaterThan(0);
      for (const b of boxes) {
        for (const col of [b[6], b[7]]) if (col === ACTION_GOLD) bad.push(`${d}: ${col}`);
        if (b[0] < 2.95 || b[1] < 3.95 || b[0] + b[3] > 4.05 || b[1] + b[4] > 5.05) bad.push(`${d}: aus dem Feld`);
        if (b[2] + b[5] > 1 + 2.5) bad.push(`${d}: zu hoch`);
      }
      const lit = boxes.filter((b) => b[9]?.halo || b[8] === 'glow');
      for (const b of lit) expect(haloCompact(b[3], b[4], b[5]), d).toBe(true);
      expect(lit.length > 0, d).toBe(d === 'glutblume' || d === 'glutstern');
    }
    expect(bad).toEqual([]);
    // der Farn ist flach (begehbar), die Säulen verschieden hoch
    expect(Math.max(...all('lavafarn').map((b) => b[2] + b[5] - 1))).toBeLessThanOrEqual(0.1);
    const tops = [0, 1, 2, 3].map((n) => Math.max(...orteBoxes(cell('saeule', n), 0, 0)!.map((b) => b[2] + b[5])));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(4);
    expect(orteBoxes(cell('lavanum'), 0, 0)).toBeNull();
    // die festen Säulen des Säulenwalds sehen anders aus als die Säulen der Orgel, auf die man steigt: keine gemeinsame
    // Farbe, kein Klangring, oben eine runde Kuppe (schmaler als der Stamm)
    const colours = (boxes: readonly (readonly unknown[])[]) => new Set(boxes.flatMap((b) => [b[6], b[7]]));
    const wald = colours(all('saeule'));
    const orgel = colours(
      [0, 1, 2].flatMap((n) => [...organBoxes(cell('lavaorgan', n), 3, 4), ...pipeBoxes(cell('lavapipe', n), 3, 4)]),
    );
    expect([...wald].filter((col) => orgel.has(col))).toEqual([]);
    expect(wald.has(C.ring)).toBe(false);
    const [stamm, ...kuppe] = orteBoxes(cell('saeule', 2), 0, 0)!;
    for (const b of kuppe) expect(b[3]).toBeLessThan(stamm![3]);
    for (const d of [...SOLID_ORTE, 'lavafarn'] as const) expect(view.decos[d], d).toBe(view3d.decos[d]); // gleich in 2D und 3D
  });
});

describe('Lava-Leben: stumm und ohne Licht (#125 Aufgabe 4)', () => {
  const w = lavaWorld(1);
  const { at: place } = placeOf(1);
  const near = (p: Point): State => ({
    ...initialState(w),
    sleeping: false,
    player: { ...initialState(w).player, x: p[0], y: p[1] + 2 },
  });
  const at = (now: number, more: Partial<RideAt> = {}): RideAt => ({
    now,
    frac: 0,
    reduced: false,
    lit: false,
    ...more,
  });
  const resting: Partial<RideAt>[] = [{ reduced: true }, { calm: true }, { night: 1 }];

  it('Dampfgarten: sechs Dampflöcher pusten reihum weiße Wölkchen, die steigen; ruhen wie alles Lava-Leben', () => {
    const vents = orteOf(w, 'dampfloch');
    expect(vents).toHaveLength(6);
    const s = near(vents[0]!);
    const notes = vents.map((p) => w.cell(...p).note!);
    expect([...notes].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const [period, step, puff] = T.vent;
    // reihum: das Loch mit der Stelle k beginnt k · step ms nach dem ersten
    for (const k of [0, 1, 5]) {
      expect(ventPuff(k, k * step)).toBe(0);
      expect(ventPuff(k, k * step + puff + 1)).toBeNull();
      expect(ventPuff(k, k * step + period)).toBe(0);
    }
    const first = vents[notes.indexOf(0)]!;
    const of = (now: number, more?: Partial<RideAt>) =>
      ventBodies(s, w, at(now, more)).filter((b) => b.id === `lava:dampf:${key(...first)}`);
    const early = of(100)[0]!;
    const late = of(puff - 100)[0]!;
    expect(late.z).toBeGreaterThan(early.z);
    expect(late.key > early.key).toBe(true);
    expect(ventBodies(s, w, at(100)).length).toBeLessThan(6); // nie alle zugleich
    for (const more of resting) expect(of(100, more)).toEqual([]);
    expect(of(100).length).toBe(1);
    expect(ventBodies({ ...s, sleeping: true }, w, at(100))).toEqual([]);
    for (const p of [1, 2, 3].flatMap(puffParts))
      expect([p[6], p[7]].every((col) => col === C.steam.white || col === C.steam.shade)).toBe(true);
    const away: State = { ...s, player: { ...s.player, x: w.homes.lichtung.bed[0], y: w.homes.lichtung.bed[1] } };
    expect(ventBodies(away, w, at(100))).toEqual([]); // nur in der Lava-Welt
  });

  it('Obsidianfeld: je Splitter kurz und versetzt ein Glitzern, nie alle zugleich, ohne Licht; ruht', () => {
    const shards = orteOf(w, 'splitter');
    expect(shards).toHaveLength(LAVA.orte.obsidian.length);
    const s = near(shards[0]!);
    let most = 0;
    let any = 0;
    for (let t = 0; t < 60_000; t += 100) {
      const n = shards.filter(([x, y]) => glints(x, y, t)).length;
      most = Math.max(most, n);
      if (n) any++;
    }
    expect(most).toBeLessThanOrEqual(4); // nie alle sieben, gemessen höchstens vier
    expect(any).toBeGreaterThan(30);
    const t = Array.from({ length: 20_000 }, (_, i) => i * 10).find((q) => glintBodies(s, w, at(q)).length > 0)!;
    const bodies = glintBodies(s, w, at(t));
    expect(bodies.length).toBeGreaterThan(0);
    for (const b of bodies) {
      expect(b.parts.some((p) => p[9]?.halo)).toBe(false);
      expect(b.glow).toBeUndefined();
      expect(b.parts.every((p) => p[6] === C.gloss)).toBe(true);
    }
    for (const more of resting) expect(glintBodies(s, w, at(t, more))).toEqual([]);
  });

  it('Herz des Sees: die große Fontäne steigt alle 20 bis 30 s, langsam, rund, ohne Licht und ohne Spritzer ans Ufer', () => {
    // Beginn jeder Fontäne über eine Stunde: Abstände 20 bis 30 s, nie im festen Takt
    const starts: number[] = [];
    let was = herzAt(-50) !== null; // eine Fontäne, die schon vor 0 begann, zählt nicht
    for (let t = 0; t < 3_600_000; t += 50) {
      const on = herzAt(t) !== null;
      if (on && !was) starts.push(t);
      was = on;
    }
    const gaps = starts.slice(1).map((t, i) => t - starts[i]!);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(20_000 - 100);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(30_000 + 100);
    expect(new Set(gaps.map((g) => Math.round(g / 1000))).size).toBeGreaterThan(3);
    // das Bild: eine Feuer-Fontäne (#137 Aufgabe 3) in den Farben der Flamme, kein Schein, eng bei der Säule, höchstens
    // so hoch wie geplant; unten Rot, oben Gelbweiß
    const glut = new Set(Object.values(C.orte.flame));
    expect(herzParts(HERZ_STEPS / 2)[0]![6]).toBe(C.orte.flame.red);
    expect(herzParts(HERZ_STEPS / 2).at(-1)![7]).toBe(C.orte.flame.tip);
    for (let s = 0; s <= HERZ_STEPS; s++)
      for (const p of herzParts(s)) {
        expect(p[9]?.halo).toBeUndefined();
        expect(glut.has(p[6]) && glut.has(p[7]!)).toBe(true);
        expect(Math.max(Math.abs(p[0]), Math.abs(p[0] + p[3]), Math.abs(p[1]), Math.abs(p[1] + p[4]))).toBeLessThan(
          0.6,
        );
        expect(p[2] + p[5]).toBeLessThanOrEqual(HERZ_TALL + 0.3);
      }
    const tallest = (s: number) => Math.max(...herzParts(s).map((p) => p[2] + p[5]));
    expect(tallest(HERZ_STEPS / 2)).toBeGreaterThan(tallest(1) + 1.5); // steigt hoch …
    expect(tallest(HERZ_STEPS)).toBeLessThan(0.5); // … und sinkt ganz zurück
    // in der Welt: hinten im See auf der Lava, nur in der Lava-Welt; ruht, und während das Topfboot fährt, zeigt sie nur das Boot
    const lake = place(...LAVA.topf.bubble);
    expect(w.cell(...lake).ground).toBe('lava');
    const s = near(place(0, 14));
    const t = starts[0]! + T.show / 2;
    const [body] = herzBodies(s, w, at(t));
    expect(body).toMatchObject({ id: 'lava:herz', x: lake[0], y: lake[1] });
    expect(body!.glow).toBeUndefined();
    expect(herzBodies(s, w, at(starts[0]! - 1000))).toEqual([]);
    for (const more of resting) expect(herzBodies(s, w, at(t, more))).toEqual([]);
    expect(herzBodies({ ...s, sleeping: true }, w, at(t))).toEqual([]);
    expect(herzBodies({ ...s, ride: { id: 'topf' } as State['ride'] }, w, at(t))).toEqual([]);
  });

  it('am Ufer: kleine Fontänen auf der Lava, drei Würfelchen hüpfen nacheinander einen Block, versetzt, ohne Licht; ruhen', () => {
    const spots = hopSpots(w);
    expect(spots).toHaveLength(LAVA.orte.fontaenen.length);
    for (const p of spots) expect(w.cell(...p).ground).toBe('lava');
    // am Ufer: in zwei Feldern liegt der Saum, nie auf der Bahn des Topfboots (`loop`) oder an der Tierinsel
    const { loop, islet } = LAVA.topf;
    for (const [u, o] of LAVA.orte.fontaenen) {
      const [a, b] = LAVA.lake.at;
      expect(((u - a) / LAVA.lake.rx) ** 2 + ((o - b) / LAVA.lake.ry) ** 2).toBeGreaterThan(0.6);
      expect(((u - a) / loop.rx) ** 2 + ((o - b) / loop.ry) ** 2).toBeGreaterThan(1.1);
      expect(Math.hypot(u - islet[0], o - islet[1])).toBeGreaterThan(3);
    }
    // je Fontäne: drei Hüpfer nacheinander, nie zwei Fontänen im Takt, die meiste Zeit Ruhe
    const starts = spots.map((_, k) => {
      const out: number[] = [];
      let was = hopLifts(k, -50)[0] !== null;
      for (let t = 0; t < 600_000; t += 50) {
        const on = hopLifts(k, t)[0] !== null;
        if (on && !was) out.push(t);
        was = on;
      }
      return out;
    });
    const [every, jitter] = T.hop;
    for (const list of starts) {
      const gaps = list.slice(1).map((t, i) => t - list[i]!);
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(every - 2 * jitter - 100);
      expect(Math.max(...gaps)).toBeLessThanOrEqual(every + 2 * jitter + 100);
      expect(new Set(gaps.map((g) => Math.round(g / 500))).size).toBeGreaterThan(3);
    }
    expect(starts[0]).not.toEqual(starts[1]);
    let busy = 0;
    for (let t = 0; t < 60_000; t += 50) if (hopLifts(0, t).some((l) => l !== null)) busy++;
    expect(busy / 1200).toBeLessThan(0.35);
    const t0 = starts[0]![0]!;
    const [, , hop, step] = T.hop;
    const mid = hopLifts(0, t0 + step + hop / 2);
    expect(mid[1]).toBeGreaterThan(0.95); // Beginn auf 50 ms genau gemessen
    expect(mid[0]).not.toBeNull();
    const s = near(spots[0]!);
    const bodies = hopBodies(s, w, at(t0 + step + hop / 2)).filter((b) => b.id.startsWith('lava:huepfer:0:'));
    expect(bodies.length).toBeGreaterThanOrEqual(2);
    const base = w.cell(...spots[0]!).h;
    for (const b of bodies) {
      expect(b.z - base).toBeLessThanOrEqual(1); // höchstens einen Block
      expect(b.glow).toBeUndefined();
      expect(b.parts.some((p) => p[9]?.halo)).toBe(false);
      expect(b.parts.every((p) => Object.values(C.glut).includes(p[6]))).toBe(true);
      expect(Math.hypot(b.x - spots[0]![0], b.y - spots[0]![1])).toBeLessThan(0.3);
    }
    for (const more of resting) expect(hopBodies(s, w, at(t0 + step + hop / 2, more))).toEqual([]);
    expect(hopBodies({ ...s, sleeping: true }, w, at(t0 + step + hop / 2))).toEqual([]);
  });

  it('über dem See: weiße Dampffäden steigen einer nach dem anderen, nie alle zugleich; ruhen', () => {
    const spots = threadSpots(w);
    expect(spots).toHaveLength(LAVA.orte.faeden.length);
    for (const p of spots) expect(w.cell(...p).ground).toBe('lava');
    const [period, step, show] = T.thread;
    expect(threadAt(0, 0)).toBe(0);
    expect(threadAt(1, step)).toBe(0);
    expect(threadAt(0, show + 1)).toBeNull();
    for (let t = 0; t < period; t += 100)
      expect(spots.filter((_, k) => threadAt(k, t) !== null).length).toBeLessThan(spots.length);
    const s = near(spots[0]!);
    const early = threadBodies(s, w, at(100)).find((b) => b.id === 'lava:faden:0')!;
    const late = threadBodies(s, w, at(show - 100)).find((b) => b.id === 'lava:faden:0')!;
    expect(late.z).toBeGreaterThan(early.z);
    for (const p of early.parts) {
      expect([p[6], p[7]].every((col) => col === C.steam.white || col === C.steam.shade)).toBe(true);
      expect(p[9]?.halo).toBeUndefined();
    }
    for (const more of resting) expect(threadBodies(s, w, at(100, more))).toEqual([]);
    expect(threadBodies({ ...s, sleeping: true }, w, at(100))).toEqual([]);
  });
});
