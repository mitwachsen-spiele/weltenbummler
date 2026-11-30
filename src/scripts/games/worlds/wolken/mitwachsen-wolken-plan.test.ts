// Umbau der Wolkenwelt „größere Inseln, weniger Übergänge“ (#29), Spike U1 (#45, Plan docs/games/wolkenwelt.md,
// Nachtrag „Umbau U1–U8“): Grenzen gemessen statt geschätzt. Rechnet in [quer, vom Tor weg] mit denselben Bausteinen
// wie der Bau (`groundAt` für die Naht, `bridgeCells`, `lanePath`), ohne Welt: eine Skizze aus Böden, Wulst, Brücken
// und Geländer. Eine gebaute Welt prüft, dass die Skizze stimmt. Geprüft werden die Regeln (Naht, Zusammenhang), die
// Werte vor U5 als Bezug (`TODAY`, eingefroren) und der Entwurf V2, seit U5 (#49) gebaut (`V2` eingefroren, geprüft
// wird `WOLKEN`), dazu warum V1 nicht geht und wo Ausbuchtung und Gieß-Wölkchen in allen vier Lagen des Gangs hinkommen.
import { describe, expect, it } from 'vitest';
import { type Point } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import { WOLKEN, type Bridge, type Isle, type IsleId } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { kesselPlace } from '../../mitwachsen-world';
import { EIS_PACK, WOLKEN_PACK, worldOf } from '../../test-worlds';
import { bridgeCells, groundAt, lanePath, type placeWolken } from './mitwachsen-wolken';

type Layout = { isles: Readonly<Record<IsleId, Isle>>; bridges: readonly Bridge[] };
type Kind = 'floor' | 'rim' | 'bridge' | 'rail';
type Sketch = Map<string, { kind: Kind; h: number; u: number; o: number }>;

const key = (u: number, o: number) => `${u},${o}`;
/** Die Zahlen `from` bis `to` (beide eingeschlossen) */
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** Ein Feld und seine acht Nachbarn */
const AROUND = range(-1, 1).flatMap((du) => range(-1, 1).map((dv) => [du, dv] as const));
const STAR: Isle = { at: [0, 57], r: 6, h: 6 };
const PEAK = (at: readonly [number, number]) => ({ at, h: 5, run: 2 });

/** Die Welt von heute (Stand #26, 29.11.2026), eingefroren: Bezug für „nicht länger als heute“ */
const TODAY: Layout = {
  isles: {
    ankunft: { at: [0, 6], r: 6, h: 1 },
    kuschel: { at: [-13, 20], r: 9, h: 2 },
    huepf: { at: [14, 19], r: 7, h: 1 },
    blueten: { at: [-15, 42], r: 8, h: 2, rim: 3 },
    berg: { at: [14, 44], r: 8, h: 1, peak: PEAK([14, 49]) },
    stern: STAR,
  },
  bridges: [
    { id: 'a', from: 'ankunft', to: 'kuschel' },
    { id: 'b', from: 'ankunft', to: 'huepf', top: 2 },
    { id: 'c', from: 'kuschel', to: 'blueten', top: 3, shift: -5 },
    { id: 'd', from: 'huepf', to: 'berg', top: 2, shift: -4 },
    { id: 'e', from: 'blueten', to: 'berg', top: 3, shift: -3, ends: [2, 2] },
  ],
};

/**
 * Entwurf für U5 (Variante V2, gemessen in U1, vom Vater bestätigt): Bettwolke aus Ankunft und Kuschelwolke (eine
 * Fläche), Hüpfwolke mit kurzer Brücke D zum Berg, Blütenwolke näher am Bett; Brücken B, C, D (A und E entfallen). Berg
 * und Sternwolke wie heute. Seit U5 (#49) gebaut: `V2` hält die gemessenen Werte fest, die Tests prüfen `WOLKEN`
 */
const V2: Layout = {
  isles: {
    ankunft: { at: [0, 7], r: 7, h: 1 },
    kuschel: { at: [-9, 14], r: 9, h: 2 },
    huepf: { at: [15, 21], r: 8, h: 1 },
    blueten: { at: [-16, 34], r: 8, h: 2, rim: 3 },
    berg: { at: [14, 44], r: 8, h: 1, peak: PEAK([14, 49]) },
    stern: STAR,
  },
  bridges: [
    { id: 'b', from: 'ankunft', to: 'huepf', top: 2 },
    { id: 'c', from: 'kuschel', to: 'blueten', top: 3, shift: -5 },
    { id: 'd', from: 'huepf', to: 'berg', top: 2 },
  ],
};
/** Die gebaute Welt (seit U5 die Variante V2) */
const DRAFT: Layout = WOLKEN;

/** Skizze eines Layouts: Böden mit Naht (`groundAt`), Brücken samt Geländer, wie der Bau (ohne Ausbuchtung, Zuhause) */
function sketch({ isles, bridges }: Layout): Sketch {
  const out: Sketch = new Map();
  const all = Object.values(isles);
  for (let o = -12; o <= 75; o++)
    for (let u = -40; u <= 40; u++) {
      const g = groundAt(all, u, o);
      if (g) out.set(key(u, o), { kind: g.kind, h: g.h, u, o });
    }
  for (const b of bridges) {
    const cells = bridgeCells(isles[b.from], isles[b.to], b);
    for (const c of cells.values()) out.set(key(c.u, c.o), { kind: 'bridge', h: c.h, u: c.u, o: c.o });
    for (const c of cells.values())
      for (const [du, dv] of AROUND)
        if (!out.has(key(c.u + du, c.o + dv)))
          out.set(key(c.u + du, c.o + dv), { kind: 'rail', h: c.h, u: c.u + du, o: c.o + dv });
  }
  return out;
}

/** Kleinster Abstand eines Felds der Schleife der Glitzerblase zu Boden, Wulst, Brücke oder Geländer */
function laneGap(s: Sketch): number {
  let gap = Infinity;
  for (const [u, o] of lanePath()) for (const c of s.values()) gap = Math.min(gap, Math.hypot(c.u - u, c.o - o));
  return gap;
}

/** Breite der Naht zweier Inseln: Sehne, in der sich ihre Böden (Radius r − 1) schneiden; 0 ohne Überlappung */
function waist(a: Isle, b: Isle): number {
  const [r1, r2, d] = [a.r - 1, b.r - 1, Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1])];
  if (d >= r1 + r2) return 0;
  const x = (d * d + r1 * r1 - r2 * r2) / (2 * d);
  return 2 * Math.sqrt(Math.max(0, r1 * r1 - x * x));
}

/** Länge einer Brücke von Boden zu Boden entlang ihrer Achse (wie `bridgeCells`: quer verschoben kürzer im Boden) */
function span(l: Layout, b: Bridge): number {
  const [a, c] = [l.isles[b.from], l.isles[b.to]];
  const chord = (r: number) => Math.sqrt(Math.max(0, (r - 1) ** 2 - (b.shift ?? 0) ** 2));
  return Math.hypot(c.at[0] - a.at[0], c.at[1] - a.at[1]) - chord(a.r) - chord(c.r);
}

/** Schritte zu Fuß von `from` (Boden und Brücke, eine Stufe hinauf, hinab immer), je Feld */
function walk(s: Sketch, from: readonly [number, number]): Map<string, number> {
  const dist = new Map([[key(...from), 0]]);
  const queue: [number, number][] = [[from[0], from[1]]];
  for (let i = 0; i < queue.length; i++) {
    const [u, o] = queue[i]!;
    const here = s.get(key(u, o))!;
    for (const [du, dv] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const k = key(u + du, o + dv);
      const n = s.get(k);
      if (dist.has(k) || !n || (n.kind !== 'floor' && n.kind !== 'bridge') || n.h - here.h > 1) continue;
      dist.set(k, dist.get(key(u, o))! + 1);
      queue.push([u + du, o + dv]);
    }
  }
  return dist;
}

/** Stufen über eins zwischen benachbarten Böden und Wulst mit Boden auf zwei gegenüberliegenden Seiten (Kerbe, Wand) */
function seamFaults(s: Sketch): string[] {
  const floor = (u: number, o: number) => s.get(key(u, o))?.kind === 'floor';
  const bad: string[] = [];
  for (const c of s.values()) {
    if (c.kind === 'floor')
      for (const [du, dv] of [
        [1, 0],
        [0, 1],
      ] as const) {
        const n = s.get(key(c.u + du, c.o + dv));
        if (n?.kind === 'floor' && Math.abs(n.h - c.h) > 1) bad.push(`Stufe ${key(c.u, c.o)}`);
      }
    if (
      c.kind === 'rim' &&
      ((floor(c.u - 1, c.o) && floor(c.u + 1, c.o)) || (floor(c.u, c.o - 1) && floor(c.u, c.o + 1)))
    )
      bad.push(`Wulst ${key(c.u, c.o)}`);
  }
  return bad;
}

/** Wie weit ein Feld außen liegt: über 1 außerhalb der Fläche `WOLKEN.shape` (dort beginnt der Rand aus Himmel) */
const shapeOf = (s: Sketch) =>
  Math.max(
    ...[...s.values()]
      .filter((c) => c.o > 1) // die Reihe der Mündung und davor gehört dem Steg
      .map((c) => (c.u / WOLKEN.shape.rx) ** 2 + ((c.o - WOLKEN.shape.ry) / WOLKEN.shape.ry) ** 2),
  );
const floors = (s: Sketch) => [...s.values()].filter((c) => c.kind === 'floor').length;
const MOUTH = [0, 1] as const;
const bridgeOf = (l: Layout, from: IsleId, to: IsleId) => l.bridges.find((b) => b.from === from && b.to === to)!;

describe('Umbau U1: die Skizze rechnet wie der Bau', () => {
  it.each([1, 2])('Seed %i: Böden und Brücken der Skizze der Welt liegen in der gebauten Welt gleich hoch', (seed) => {
    const w = worldOf(seed, [EIS_PACK, WOLKEN_PACK]);
    const place = kesselPlace(seed, WOLKEN_PACK) as ReturnType<typeof placeWolken>;
    const s = sketch(WOLKEN);
    const bad: string[] = [];
    for (const c of s.values()) {
      if (c.kind !== 'floor' && c.kind !== 'bridge') continue;
      const cell = w.cell(...place.at(c.u, c.o));
      if (cell.ground === 'sky' || cell.h !== c.h) bad.push(`${key(c.u, c.o)}: ${cell.ground} ${cell.h} statt ${c.h}`);
    }
    expect(bad, `Seed ${seed}`).toEqual([]);
    expect(sketch(V2)).toEqual(s); // seit U5 (#49) ist die Welt der Entwurf V2
    expect(sketch(TODAY)).not.toEqual(s); // der eingefrorene Bezug ist die Welt vor U5
  });
});

describe('Umbau U1: Regeln für größere Inseln', () => {
  it('Naht: Wo zwei Inseln Boden haben, gilt der höchste Boden; Wulst nur, wo keine Boden hat', () => {
    const low: Isle = { at: [0, 0], r: 6, h: 1 };
    const high: Isle = { at: [8, 0], r: 6, h: 2 };
    expect(groundAt([low, high], 4, 0)).toEqual({ kind: 'floor', h: 2 });
    expect(groundAt([high, low], 4, 0)).toEqual({ kind: 'floor', h: 2 }); // nicht die zuletzt gebaute Insel
    expect(groundAt([low, high], 5, 0)).toEqual({ kind: 'floor', h: 2 }); // Wulst von `low`, Boden von `high`
    expect(groundAt([low, high], 0, 5)).toEqual({ kind: 'rim', h: 1 });
    expect(groundAt([low, high], 0, 7)).toBeNull();
    // Stufe an der Naht: zwei Höhen nebeneinander nur, wenn sie sich um höchstens eins unterscheiden
    const steep = sketch({ isles: { ...TODAY.isles, huepf: { at: [0, 14], r: 9, h: 3 } }, bridges: [] });
    expect(seamFaults(steep).some((f) => f.startsWith('Stufe'))).toBe(true);
  });

  it('Zusammenhang: ab Mittenabstand r1 + r2 − 1 nie eine Fläche, mit einer Naht von 7 Feldern immer (Radien 6–10)', () => {
    // je Paar von Radien die zweite Insel in Schritten von 5° und einem halben Feld, auf Felder gerundet, jede Lage einmal
    const cases = new Map<string, { a: Isle; b: Isle }>();
    for (const [r1, r2, deg, d] of range(6, 10).flatMap((r1) =>
      range(r1, 10).flatMap((r2) =>
        range(0, 18).flatMap((i) => range(2 * r1, 2 * (r1 + r2 + 1)).map((h) => [r1, r2, i * 5, h / 2] as const)),
      ),
    )) {
      const at = [d * Math.cos((deg * Math.PI) / 180), d * Math.sin((deg * Math.PI) / 180)].map(Math.round) as [
        number,
        number,
      ];
      cases.set(`${r1},${r2},${at.join(',')}`, { a: { at: [0, 0], r: r1, h: 1 }, b: { at, r: r2, h: 1 } });
    }
    const box = range(-11, 32).flatMap((o) => range(-11, 32).map((u) => [u, o] as const));
    const bad: string[] = [];
    for (const { a, b } of cases.values()) {
      const s: Sketch = new Map();
      for (const [u, o] of box) {
        const g = groundAt([a, b], u, o);
        if (g) s.set(key(u, o), { kind: g.kind, h: g.h, u, o });
      }
      const one = walk(s, a.at).has(key(...b.at));
      const dist = Math.hypot(...b.at);
      if (dist >= a.r + b.r - 1 && one) bad.push(`r${a.r}+r${b.r} d ${dist.toFixed(2)}: verbunden`);
      if (waist(a, b) >= 7 && !one) bad.push(`r${a.r}+r${b.r} d ${dist.toFixed(2)}: getrennt`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Umbau U1: Werte vor U5 (Bezug)', () => {
  it('Schleife: Wulst und Geländer liegen heute direkt daneben (Abstand 1 an Kuschelwolke und Brücke D)', () => {
    const s = sketch(TODAY);
    expect(laneGap(s)).toBe(1);
    expect(laneGap(sketch({ ...TODAY, bridges: [] }))).toBe(1); // die Kuschelwolke am Blasensteg
    expect(seamFaults(s)).toEqual([]);
    expect(floors(s)).toBe(730);
    expect(TODAY.bridges.map((b) => Math.round(span(TODAY, b) * 10) / 10)).toEqual([6.1, 8.1, 10.9, 14.8, 16.4]);
    const fromMouth = walk(s, MOUTH);
    const fromBed = walk(s, TODAY.isles.kuschel.at);
    expect(fromMouth.get(key(...TODAY.isles.kuschel.at))).toBe(32);
    expect(fromBed.get(key(...TODAY.isles.huepf.at))).toBe(46);
    expect(fromBed.get(key(...TODAY.isles.berg.peak!.at))).toBe(66);
    expect(fromBed.get(key(...TODAY.isles.blueten.at))).toBe(30);
  });
});

describe('Umbau U5: die Welt nach dem Entwurf V2 (WOLKEN)', () => {
  const s = sketch(DRAFT);
  const { ankunft, kuschel, huepf, blueten, berg, stern } = DRAFT.isles;

  it('hält Abstand 2 zur Schleife, bleibt in der Fläche, Naht ohne Stufe und Kerbe, mehr Boden als heute', () => {
    expect(laneGap(s)).toBeGreaterThanOrEqual(2);
    expect(shapeOf(s)).toBeLessThanOrEqual(1);
    expect(seamFaults(s)).toEqual([]);
    expect(waist(ankunft, kuschel)).toBeGreaterThanOrEqual(7); // Bettwolke: eine Fläche
    expect(floors(s)).toBe(793); // heute 730
    expect(floors(s)).toBeGreaterThan(floors(sketch(TODAY)));
  });

  it('keine Brücke länger als heute; zu Fuß kürzer zum Bett, zur Hüpfwolke und zum Gipfel', () => {
    const lengths = DRAFT.bridges.map((b) => Math.round(span(DRAFT, b) * 10) / 10);
    expect(lengths).toEqual([7.5, 10, 9]); // B, C, D
    expect(span(DRAFT, bridgeOf(DRAFT, 'ankunft', 'huepf'))).toBeLessThanOrEqual(span(TODAY, TODAY.bridges[1]!));
    expect(span(DRAFT, bridgeOf(DRAFT, 'kuschel', 'blueten'))).toBeLessThanOrEqual(span(TODAY, TODAY.bridges[2]!));
    expect(span(DRAFT, bridgeOf(DRAFT, 'huepf', 'berg'))).toBeLessThanOrEqual(span(TODAY, TODAY.bridges[3]!));
    const fromMouth = walk(s, MOUTH);
    const fromBed = walk(s, kuschel.at);
    expect(fromMouth.get(key(...kuschel.at))).toBe(22); // heute 32
    expect(fromBed.get(key(...huepf.at))).toBe(35); // heute 46
    expect(fromBed.get(key(...berg.peak!.at))).toBe(62); // heute 66
    expect(fromBed.get(key(...blueten.at))).toBe(31); // heute 30
    expect(fromBed.has(key(...stern.at))).toBe(false); // die Sternwolke nur mit den Trage-Wölkchen
  });

  it('V1 (Hüpf- und Bergwolke eine Fläche) braucht Brücke B von 15 Feldern: doppelt so lang wie heute, länger als D', () => {
    // alle Lagen der Hüpfwolke, die mit dem Berg (wie heute oder mit Radius 9 eins näher) eine Naht von 7 Feldern bildet,
    // 2 Felder fern der Schleife, in der Fläche; die kürzeste Brücke B dorthin
    let best = { len: Infinity, at: [0, 0] as readonly number[], walk: 0 };
    const bigBerg: Isle = { at: [14, 43], r: 9, h: 1, peak: PEAK([14, 48]) };
    const tries = [berg, bigBerg].flatMap((mountain) =>
      [8, 9].flatMap((r) => range(12, 19).flatMap((u) => range(22, 33).map((o) => ({ mountain, r, u, o })))),
    );
    for (const { mountain, r, u, o } of tries) {
      const hop: Isle = { at: [u, o], r, h: 1 };
      if (waist(hop, mountain) < 7) continue;
      const v1: Layout = {
        isles: { ...DRAFT.isles, huepf: hop, berg: mountain },
        bridges: [{ id: 'b', from: 'ankunft', to: 'huepf', top: 2 }, bridgeOf(DRAFT, 'kuschel', 'blueten')],
      };
      const one = sketch(v1);
      const len = span(v1, v1.bridges[0]!);
      if (laneGap(one) < 2 || shapeOf(one) > 1 || len >= best.len) continue;
      best = { len, at: [u, o, r, mountain.r], walk: walk(one, kuschel.at).get(key(u, o)) ?? -1 };
    }
    expect(Math.round(best.len * 10) / 10).toBe(15); // V2: B 7,5 und D 9
    expect(best.at).toEqual([16, 30, 8, 9]); // dafür rückt der Berg samt Gipfel, Rutsche und Halt von T1
    expect(best.len).toBeGreaterThan(span(TODAY, TODAY.bridges[3]!)); // länger als D heute (14,8)
    expect(best.walk).toBe(45); // Bett → Hüpfwolke, V2: 35
  });

  it('Blütenwolke und Berg bleiben bei Radius 8: mit 9 lägen sie außerhalb der Fläche oder zu nah an der Schleife', () => {
    expect(shapeOf(sketch({ isles: { ...DRAFT.isles, berg: { ...berg, r: 9 } }, bridges: [] }))).toBeGreaterThan(1);
    const bad = range(-18, -11)
      .flatMap((u) => range(34, 44).map((o) => [u, o] as const))
      .filter(([u, o]) => {
        const one = sketch({ isles: { ...DRAFT.isles, blueten: { ...blueten, at: [u, o], r: 9 } }, bridges: [] });
        return laneGap(one) >= 2 && shapeOf(one) <= 1;
      });
    expect(bad).toEqual([]);
  });
});

/** Die vier Lagen des Gangs: `out` im Raster der Karte, quer wie `wolkenAt` (mitwachsen-flight.ts) */
const LAGEN: readonly Point[] = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
const across = (out: Point): Point => (out[0] ? [0, 1] : [1, 0]);
/** Wie weit ein Ort [quer, vom Tor weg] im Raster der Karte nördlich des Betts liegt (negativ: nördlich, hinter dem Dach) */
const southOf = (out: Point, d: readonly [number, number]) => across(out)[1] * d[0] + out[1] * d[1];
/** Ein Versatz im Raster der Karte als [quer, vom Tor weg] */
const toUo = (out: Point, [dx, dy]: Point): [number, number] => (out[0] ? [dy, dx * out[0]] : [dx, dy * out[1]]);
/** Abstand eines Punkts zur Strecke a–b */
function toSegment(p: readonly number[], a: readonly number[], b: readonly number[]) {
  const [vx, vy, wx, wy] = [b[0]! - a[0]!, b[1]! - a[1]!, p[0]! - a[0]!, p[1]! - a[1]!];
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy)));
  return Math.hypot(wx - t * vx, wy - t * vy);
}

describe('Umbau U1: Ausbuchtung und Gieß-Wölkchen in der Welt V2, in allen vier Lagen des Gangs', () => {
  const { kuschel, ankunft } = DRAFT.isles;
  const bed = kuschel.at;
  const ring = HOMES.wolken.portalRing;
  // Brückenkopf von C (Feld an der Kuschelwolke) aus der Skizze: der Pfad Bett → C
  const cHead = (() => {
    const cells = [...bridgeCells(kuschel, DRAFT.isles.blueten, bridgeOf(DRAFT, 'kuschel', 'blueten')).values()];
    const near = (c: { u: number; o: number }) => Math.hypot(c.u - bed[0], c.o - bed[1]);
    return cells.reduce((a, c) =>
      Math.abs(c.band - 2.5) * 100 + near(c) < Math.abs(a.band - 2.5) * 100 + near(a) ? c : a,
    );
  })();
  const paths = [
    [MOUTH, bed],
    [bed, [cHead.u, cHead.o]],
  ] as const;
  const offPath = (p: readonly number[]) => Math.min(...paths.map(([a, b]) => toSegment(p, a, b)));

  it('Ausbuchtung: außen, sonst zum Tor hin; nie hinter dem Dach, nie auf dem Weg, fern Schleife und Portal am Tor', () => {
    const bad: string[] = [];
    for (const out of LAGEN) {
      const sides = [
        [bed[0] - ring, bed[1] - 2],
        [bed[0], bed[1] - ring],
      ] as const;
      const nook = sides.find((p) => southOf(out, [p[0] - bed[0], p[1] - bed[1]]) >= -2);
      if (!nook) {
        bad.push(`${out.join(',')}: kein Platz`);
        continue;
      }
      if (Math.abs(Math.hypot(nook[0] - bed[0], nook[1] - bed[1]) - ring) > 0.5)
        bad.push(`${out.join(',')}: nicht im Kreis`);
      if (offPath(nook) < 4) bad.push(`${out.join(',')}: ${nook.join(',')} am Weg (${offPath(nook).toFixed(1)})`);
      if (Math.hypot(nook[0] - WOLKEN.portal[0], nook[1] - WOLKEN.portal[1]) < 6)
        bad.push(`${out.join(',')}: am Portal`);
      const isle: Isle = { at: nook, ...WOLKEN.nook };
      if (laneGap(sketch({ isles: { ...DRAFT.isles, huepf: isle }, bridges: [] })) < 2)
        bad.push(`${out.join(',')}: Schleife`);
    }
    expect(bad).toEqual([]);
  });

  it('Gieß-Wölkchen: die Seite fern von Ankunft und Brückenkopf C; auf der Kuschelwolke, nie am Weg', () => {
    const bad: string[] = [];
    for (const out of LAGEN) {
      const [dx, dy] = WOLKEN.rain;
      const sides = [toUo(out, [-dx, dy]), toUo(out, [dx, dy])].map(([du, dv]) => [bed[0] + du, bed[1] + dv] as const);
      const far = (p: readonly number[]) =>
        Math.min(
          Math.hypot(p[0]! - ankunft.at[0], p[1]! - ankunft.at[1]),
          Math.hypot(p[0]! - cHead.u, p[1]! - cHead.o),
        );
      const rain = far(sides[0]!) >= far(sides[1]!) ? sides[0]! : sides[1]!;
      if (Math.hypot(rain[0] - bed[0], rain[1] - bed[1]) >= kuschel.r - 1)
        bad.push(`${out.join(',')}: nicht auf der Wolke`);
      if (offPath(rain) < 4) bad.push(`${out.join(',')}: ${rain.join(',')} am Weg (${offPath(rain).toFixed(1)})`);
    }
    expect(bad).toEqual([]);
  });
});
