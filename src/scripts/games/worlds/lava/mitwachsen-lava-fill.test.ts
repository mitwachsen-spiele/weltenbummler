// Rand sichtbar, Boden lebendig (#96, Aufgabe 18; Plan docs/games/lavawelt.md): Der Krustensaum ist seit #125 dunkle
// Kruste mit Glutfugen in 2D, 3D und auf der Karte, gemessen gegen Boden und Lava (Kontrast, Farbabstand); die Fülle am Boden liegt über Seeds
// fest je Seed, nie auf Saum, Lava, Brücke, Ring, Garten oder freigehaltenen Plätzen, Festes nur neben den Wegen und
// ringsum frei (alles bleibt erreichbar), so dicht wie in den anderen Welten und am Bett, an Wegen und Ufer dichter;
// ihr Bild ohne Rot, ohne Gold, ohne Zacken, nichts Begehbares leuchtet, der Dampf ist weiß und ruht bei reduzierter
// Bewegung. Ganze Welten: im tiefen Lauf Seeds 1–20 (Regel „Welten bauen ~20 Seeds tief“).
import { describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { haloCompact } from '../../../../lib/games/shade';
import type { Cell } from '../../mitwachsen-cell';
import { CRUST, flatColors } from '../../mitwachsen-ground-2d';
import { mapColor } from '../../mitwachsen-map';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { createWorld, kesselPlace, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lavaPlan, placeLava } from './mitwachsen-lava';
import { FLAT_DECOS, GLOW_DECOS, isFill, waysOf } from './mitwachsen-lava-fill';
import { VENT, fillBoxes, puffParts, ventBodies, ventPuff, ventsOf } from './mitwachsen-lava-fill-look';
import { COOL_STEPS, GLUT_DAY, GLUT_NIGHT, ringColors } from '../../mitwachsen-glut-block';
import { crustOf, view3d } from './view-3d';
import { DOT, crustDot } from './mitwachsen-lava-look';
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
    // die Glutfuge ist gedämpft: dunkler als jede Farbe der Lava am Tag, kein Rot, kein Gold
    for (const pal of GLUT_DAY)
      for (const g of Object.values(pal)) expect(luminance(CRUST.fuge)).toBeLessThan(luminance(g));
    expect(GLUT_NIGHT).toHaveLength(3);
    expect(CRUST.fuge).not.toBe(ACTION_GOLD);
    for (const c of Object.values(CRUST)) expect(reddish(c), c).toBe(false);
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

/** Was an der Lage eines Dings der Fülle falsch ist: auf Saum, Garten oder Freiem; Festes begehbar oder nicht ringsum frei */
function placeFaults(w: World, bed: Point, { plan, p, c }: ReturnType<typeof fieldsIn>[number]): string[] {
  const bad: string[] = [];
  const where = `${c.deco} ${key(...p)}`;
  if (plan.kind !== 'floor' || plan.keep || plan.lane !== undefined) bad.push(`${where} auf ${plan.kind}`);
  if (c.crust || c.ground === 'lava' || c.garden || c.roof || c.lane) bad.push(`${where} auf Saum/Garten`);
  if (Math.hypot(p[0] - bed[0], p[1] - bed[1]) <= LAVA.fill.keep.garden) bad.push(`${where} im Garten`);
  if (!(GLOW_DECOS as readonly string[]).includes(c.deco!)) return c.solid ? [...bad, `${where} fest`] : bad;
  if (!c.solid) bad.push(`${where} begehbar`);
  for (const [dx, dy] of RING) {
    const n = w.cell(p[0] + dx, p[1] + dy);
    if (n.solid || n.crust || n.ground === 'lava' || n.region !== 'lava') bad.push(`${where}: Nachbar zu`);
  }
  return bad;
}

describe('Fülle am Boden: Lage (Aufgabe 18)', () => {
  it.each(SEEDS)(
    'Seed %i: nie auf Saum, Lava, Brücke, Ring, Garten oder Freiem; Festes ringsum frei, neben den Wegen; alles erreichbar',
    (seed) => {
      const w = lavaWorld(seed);
      const bed = w.homes.lava.bed;
      const fields = fieldsIn(w, seed);
      const bad: string[] = [];
      const glow: Point[] = [];
      for (const f of fields) {
        if (!isFill(f.c)) continue;
        bad.push(...placeFaults(w, bed, f));
        if ((GLOW_DECOS as readonly string[]).includes(f.c.deco!)) glow.push(f.p);
      }
      // die Wege des Kinds (ohne die feste Fülle gerechnet, die dort ohnehin nicht steht): nichts Festes im Streifen
      const map = new Map<string, Cell>();
      for (const { p, c } of fields)
        map.set(key(...p), GLOW_DECOS.includes(c.deco as never) ? { ...c, deco: null, solid: false } : c);
      const ways = waysOf(placeOf(seed).at, w.homes.lava.wake, map);
      for (const p of glow) if (ways.band.has(key(...p))) bad.push(`${w.cell(...p).deco} ${key(...p)} am Weg`);
      // jeder begehbare Boden der Lava-Welt bleibt vom Bett aus erreichbar
      const seen = new Set(reachable(w, ['lava'], [bed[0] + 1, bed[1]]).map((q) => key(...q)));
      for (const { p, c } of fields)
        if (!c.solid && c.ground !== 'lava' && c.region === 'lava' && !seen.has(key(...p)))
          bad.push(`${key(...p)} nicht erreichbar`);
      expect(bad, `Seed ${seed}`).toEqual([]);
      expect(glow.length).toBeGreaterThanOrEqual(LAVA.fill.solid.count - 6);
    },
  );

  it.each(SEEDS)(
    'Seed %i: das Flache kommt nach Wohnplätzen und Wohnorten (nimmt keinem Tier den Platz), das Feste davor',
    (seed) => {
      const w = lavaWorld(seed);
      const spots = w.spotsOf('lava');
      const kinds = spots.map((p) => w.cell(...p).deco);
      // Wohnplätze sind frei oder tragen flache Fülle: Das Flache liegt erst danach auch auf ihnen, nie Festes
      expect(
        kinds.filter((d) => d && !(FLAT_DECOS as readonly string[]).includes(d)),
        `Seed ${seed}`,
      ).toEqual([]);
      expect(
        kinds.some((d) => d && (FLAT_DECOS as readonly string[]).includes(d)),
        `Seed ${seed}`,
      ).toBe(true);
      // jeder Wohnort eines Tiers der Lava-Welt ist ein Wohnplatz, mit oder ohne Flaches
      const home = new Set(spots.map((p) => key(...p)));
      for (const [id, p] of w.spawns)
        if (id.startsWith('lava:')) expect(home.has(key(...p)), `${id} ${key(...p)}`).toBe(true);
    },
  );

  it.each(SEEDS)(
    'Seed %i: so dicht wie in den anderen Welten, am Bett, an Wegen und Ufer dichter; fest je Seed',
    (seed) => {
      const w = lavaWorld(seed);
      const bed = w.homes.lava.bed;
      const fields = fieldsIn(w, seed);
      const walk = fields.filter(({ c }) => c.region === 'lava' && c.ground !== 'lava' && !c.solid);
      const fill = fields.filter(({ c }) => isFill(c));
      const per100 = (fill.length / (walk.length + fill.filter(({ c }) => c.solid).length)) * 100;
      expect(per100, `Seed ${seed}`).toBeGreaterThanOrEqual(7); // wie die Wolkenwelt: mindestens 7 Kulisse je 100 Felder
      expect(per100).toBeLessThanOrEqual(14);
      const near = (p: Point) => Math.hypot(p[0] - bed[0], p[1] - bed[1]) <= LAVA.fill.keep.garden + 7;
      const share = (list: typeof walk) => list.filter(({ c }) => isFill(c)).length / Math.max(1, list.length);
      // ohne den Rundweg: Dort liegt nie Fülle (seit #125 Aufgabe 2 breit, und gleich hinter dem Zuhause)
      const open = fields.filter(
        ({ plan, c }) => plan.kind === 'floor' && !plan.keep && !plan.trail && (isFill(c) || !c.deco),
      );
      const outside = open.filter(({ p }) => Math.hypot(p[0] - bed[0], p[1] - bed[1]) > LAVA.fill.keep.garden);
      expect(share(outside.filter(({ p }) => near(p)))).toBeGreaterThan(share(outside.filter(({ p }) => !near(p))));
      for (const d of [...GLOW_DECOS, ...FLAT_DECOS])
        expect(
          fill.some(({ c }) => c.deco === d),
          d,
        ).toBe(true);
      if (seed !== SEEDS[0]) return;
      // fest je Seed: dieselbe Welt noch einmal gebaut hat dieselbe Fülle; ein anderer Seed eine andere
      const again = createWorld(seed, [EIS_PACK, LAVA_PACK]);
      const sig = (x: World) =>
        fieldsIn(x, seed)
          .filter(({ c }) => isFill(c))
          .map(({ p, c }) => `${key(...p)}:${c.deco}:${c.note}`)
          .join('|');
      expect(sig(again)).toBe(sig(w));
      expect(sig(lavaWorld(seed + 1))).not.toBe(sig(w));
    },
  );
});

describe('Fülle am Boden: Bild (Aufgabe 18)', () => {
  const cell = (deco: Cell['deco'], note = 0): Cell => ({
    h: 1,
    ground: 'basalt',
    deco,
    region: 'lava',
    solid: false,
    biome: 'lava',
    note,
  });
  const all = (d: Cell['deco']) => [0, 1, 2].flatMap((n) => fillBoxes(cell(d, n), 3, 4) ?? []);

  it('ohne Rot und Gold, rund und klein im Feld; nur Kelche und Bernstein leuchten, nichts Begehbares', () => {
    const bad: string[] = [];
    const check = (d: Cell['deco'], b: Box) => {
      for (const col of [b[6], b[7]]) if (reddish(col) || col === ACTION_GOLD) bad.push(`${d}: ${col}`);
      if (b[0] < 2.95 || b[1] < 3.95 || b[0] + b[3] > 4.05 || b[1] + b[4] > 5.05) bad.push(`${d}: aus dem Feld`);
      if (b[2] + b[5] > 1 + 0.8) bad.push(`${d}: zu hoch`);
    };
    for (const d of FLAT_DECOS) {
      const boxes = all(d);
      expect(boxes.length, d).toBeGreaterThan(0);
      for (const b of boxes) check(d, b);
      expect(boxes.some((b) => b[9]?.halo || b[8] === 'glow')).toBe(false); // nichts Begehbares glüht
      expect(Math.max(...boxes.map((b) => b[2] + b[5] - 1))).toBeLessThanOrEqual(0.2); // flach
    }
    for (const d of GLOW_DECOS) {
      const boxes = all(d);
      for (const b of boxes) check(d, b);
      const lit = boxes.filter((b) => b[9]?.halo);
      for (const b of lit) expect(haloCompact(b[3], b[4], b[5]), d).toBe(true);
      expect(lit.length > 0, d).toBe(d !== 'dampfloch'); // das Dampfloch leuchtet nicht, es dampft
    }
    expect(bad).toEqual([]);
    expect(all('glutblume').filter((b) => b[9]?.halo)).toHaveLength(2 + 3 + 2); // zwei oder drei Kelche
    expect(fillBoxes(cell('lavanum'), 0, 0)).toBeNull();
    expect(view.decos.glutblume).toBe(view3d.decos.glutblume); // gleich in 2D und 3D
  });

  it('Dampf über den Dampflöchern: weiß, steigt und wächst; ruht bei reduzierter Bewegung, `calm` und nachts', () => {
    const w = lavaWorld(1);
    const vents = ventsOf(w);
    expect(vents.length).toBeGreaterThan(0);
    expect(vents.every((p) => w.cell(...p).deco === 'dampfloch')).toBe(true);
    const s: State = {
      ...initialState(w),
      player: { ...initialState(w).player, x: vents[0]![0], y: vents[0]![1] + 2 },
    };
    const at = (now: number, more: Partial<RideAt> = {}): RideAt => ({
      now,
      frac: 0,
      reduced: false,
      lit: false,
      ...more,
    });
    const [vx, vy] = vents[0]!;
    const t0 = Array.from({ length: VENT.period }, (_, t) => t).find((t) => ventPuff(vx, vy, t) === 0)!;
    const bodies = (now: number, more?: Partial<RideAt>) =>
      ventBodies(s, w, at(now, more)).filter((b) => b.id === `lava:dampf:${vx},${vy}`);
    const early = bodies(t0 + 100)[0]!;
    const late = bodies(t0 + VENT.puff - 100)[0]!;
    expect(late.z).toBeGreaterThan(early.z);
    expect(late.key > early.key).toBe(true);
    expect(bodies(t0 + VENT.puff + 100)).toEqual([]);
    expect(bodies(t0 + 100, { reduced: true })).toEqual([]);
    expect(bodies(t0 + 100, { calm: true })).toEqual([]);
    expect(bodies(t0 + 100, { night: 1 })).toEqual([]);
    for (const p of [1, 2, 3].flatMap(puffParts))
      expect([p[6], p[7]].every((col) => col === C.steam.white || col === C.steam.shade)).toBe(true);
    const away: State = { ...s, player: { ...s.player, x: w.homes.lichtung.bed[0], y: w.homes.lichtung.bed[1] } };
    expect(ventBodies(away, w, at(t0 + 100))).toEqual([]); // nur in der Lava-Welt
  });
});
