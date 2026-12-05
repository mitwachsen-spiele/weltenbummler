// Rand sichtbar, Boden lebendig (#96, Aufgabe 18; Plan docs/games/lavawelt.md): Der Krustensaum hat eine eigene Farbe in
// 2D, 3D und auf der Karte, gemessen gegen Boden und Lava (Kontrast, Farbabstand); die Fülle am Boden liegt über Seeds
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
import { crustEdges, mapColor } from '../../mitwachsen-map';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { createWorld, kesselPlace, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lavaPlan, placeLava } from './mitwachsen-lava';
import { FLAT_DECOS, GLOW_DECOS, isFill, waysOf } from './mitwachsen-lava-fill';
import { VENT, fillBoxes, puffParts, ventBodies, ventPuff, ventsOf } from './mitwachsen-lava-fill-look';
import { COOL_STEPS, glutPalette } from './mitwachsen-lava-wetter-look';
import { CRUST_3D, view3d } from './view-3d';
import { CRUST_SEAM } from './mitwachsen-lava-look';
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

/** Oberseite eines Bodens der Lava-Welt in 2D (Sand zeichnet der Kern als Textur: seine Grundfarbe) */
const topOf = (c: Cell) => flatColors(c)?.[1] ?? (c.ground === 'sand' ? '#e3cf95' : undefined);
/** Alle Farben der Lava: am Tag, jede Stufe des Abkühlens bis ganz abgekühlt in der Herdplatten-Nacht */
const GLUT = Array.from({ length: COOL_STEPS + 1 }, (_, i) => glutPalette(i / COOL_STEPS)).flatMap((g) => [
  g.orange,
  g.yellow,
  g.glint,
]);

describe('Krustensaum: eigene Farbe (Aufgabe 18)', () => {
  it('in 2D, 3D und auf der Karte; hebt sich von Basalt, Boden und Lava ab, auch in der Herdplatten-Nacht, und glüht nie', () => {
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
    // 2D: dunkler Block, darauf etwas kleiner der helle Stein (feine dunkle Fuge ringsum); 3D ebenso (`inlay`)
    expect(flatColors(crust)).toEqual([CRUST.side, CRUST.side]);
    const stone = view.ground(crust, 4, 7, true)!;
    expect(stone[0]).toBeCloseTo(4 + CRUST_SEAM);
    expect(stone[1]).toBeCloseTo(7 + CRUST_SEAM);
    expect(stone[3]).toBeCloseTo(1 - 2 * CRUST_SEAM);
    expect(stone[7]).toBe(CRUST.top);
    expect(stone[8]).toBeUndefined(); // kein Leuchten
    expect(view.ground(floor, 4, 7, true)).toBeNull();
    expect(mapColor(crust)).toBe(CRUST.top);
    expect(view3d.ground(crust, [], 0, 0)).toEqual(CRUST_3D);
    expect(CRUST_3D).toMatchObject({
      top: CRUST.side,
      side: CRUST.side,
      inlay: { color: CRUST.top, seam: CRUST_SEAM },
    });
    expect(CRUST_3D.glow).toBeUndefined();
    // Karte: hell, zur Lava hin eine dunkle Fuge (nur an Kanten zur Lava)
    const lavaCell: Cell = { ...floor, ground: 'lava' };
    const around = (x: number, y: number) => (x === 0 && y === 0 ? crust : y === -1 || x === 1 ? lavaCell : floor);
    expect(crustEdges(around, 0, 0)).toEqual([
      [1, 0],
      [0, -1],
    ]);
    expect(crustEdges((x, y) => (x || y ? lavaCell : floor), 0, 0)).toEqual([]); // kein Saum, keine Fuge
    // Kontrast (WCAG): hell gegen den Basaltboden, dunkel gegen jede Lava (Tag und Herdplatten-Nacht), hell gegen dunkel
    const basalt = flatColors(floor)!;
    expect(contrast(CRUST.top, basalt[1])).toBeGreaterThanOrEqual(6); // gemessen 6,6 : 1
    expect(contrast(CRUST.top, basalt[0])).toBeGreaterThanOrEqual(6);
    // Was in jeder Ansicht an die Lava stößt, ist dunkel (Fuge und Seiten), nie der helle Stein: mindestens 3 : 1 gegen
    // jede Farbe der Lava, am Tag und in jeder Stufe der Herdplatten-Nacht (gemessen ab 3,7 : 1); auf der Karte gegen
    // ihre Lava
    const touching = {
      '2D Seiten': flatColors(crust)![0],
      '2D Fuge': flatColors(crust)![1],
      '3D Seiten': CRUST_3D.side!,
      '3D Fuge': CRUST_3D.top!,
    };
    for (const [where, color] of Object.entries(touching))
      for (const g of GLUT) expect(contrast(color, g), `${where} ${g}`).toBeGreaterThanOrEqual(3.5);
    expect(contrast(CRUST.side, mapColor(lavaCell)), 'Karte').toBeGreaterThanOrEqual(3.5);
    expect(stone[6]).toBe(CRUST.side); // Seiten des hellen Steins in 2D
    expect(contrast(CRUST.top, CRUST.side)).toBeGreaterThanOrEqual(7); // gemessen 7,9 : 1
    for (const g of GLUT) expect(deltaE(CRUST.top, g), g).toBeGreaterThanOrEqual(25); // hell, aber grau statt Honig (gemessen ab 30)
    expect(chroma(CRUST.top)).toBeLessThanOrEqual(10); // matt, kein Schein
    expect(chroma(CRUST.side)).toBeLessThanOrEqual(10);
    expect(reddish(CRUST.top) || reddish(CRUST.side)).toBe(false);
  });

  it.each(SEEDS)(
    'Seed %i: jedes Feld des Saums trägt die Farbe, jeder Nachbar am Boden ist deutlich heller oder dunkler',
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
          if (deltaE(top, CRUST.top) < 25 || contrast(top, CRUST.top) < 3)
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
      const open = fields.filter(({ plan, c }) => plan.kind === 'floor' && !plan.keep && (isFill(c) || !c.deco));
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
