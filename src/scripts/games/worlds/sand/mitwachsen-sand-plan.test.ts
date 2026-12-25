// Grundriss der Wüstenwelt „Sandwelt“ (#217, Aufgabe 2, Plan docs/games/wuestenwelt.md) ohne Welt: Der Grundriss
// (`sandPlan`) hängt nicht vom Seed ab; darum prüfen diese Tests ihn einmal, schnell und vollständig: Größe, kurze Wege
// vom Zeltbett (weitester Weg höchstens 80, Oase bis Pyramiden-Vorplatz 40 bis 50), alles erreichbar ohne Sackgasse,
// Stufen höchstens eins, das Wasserloch teilt die Welt nicht, Pyramide 24 × 24 mit festen Fußfeldern und freier
// Türnische, Vorplatz mit den Plätzen der sechs Feuerschalen, die drei Halte der Dattelbahn, die Rutsche, die Orte, und
// die freie Stelle für das Innere der Pyramide bleibt ohne Feld des Grundrisses. Die gebaute Welt über Seeds prüft
// mitwachsen-sand.test.ts, den Weg vom Gang zum Zeltbett mitwachsen-sand-weg.test.ts.
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import {
  SAND,
  SAND_ROOM,
  inBlock,
  inDesert,
  pyramidBlock,
  type SandPlace,
  type Spot,
} from '../../../../data/games/worlds/sand/mitwachsen-sand';
import {
  DUNE_NOTE,
  bowlSpots,
  crestAt,
  doorSpots,
  duneAt,
  inShape,
  sandPlan,
  walkable,
  type PlanCell,
} from './mitwachsen-sand';
import { slideSpots } from './mitwachsen-sand-rutsche-place';

const key = (u: number, v: number) => `${u},${v}`;
const plan = sandPlan();
const at = (u: number, v: number) => plan.get(key(u, v));
const cells = [...plan.values()];
const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const EIGHT = [...FOUR, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Die Mündung: die erste Reihe der Fläche vor dem Gang */
const MOUTH: Spot = [0, SAND.centre[1] - SAND.shape.ry + 1];
/** Neben dem Zeltbett (das Bett selbst ist fest, man legt sich hinein) */
const BED: Spot = [SAND.bed[0] + 1, SAND.bed[1]];

/** Schritte zu Fuß von `from` im Grundriss (eine Stufe hinauf, hinab immer) je Feld; `ok` sagt, wo man gehen darf */
function steps(from: Spot, ok: (c: PlanCell | undefined) => c is PlanCell = walkable): Map<string, number> {
  const dist = new Map([[key(...from), 0]]);
  const queue: Spot[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i]!;
    const here = at(u, v)!;
    for (const [du, dv] of FOUR) {
      const n = at(u + du, v + dv);
      if (!ok(n) || dist.has(key(n.u, n.v)) || n.h - here.h > 1) continue;
      dist.set(key(n.u, n.v), dist.get(key(u, v))! + 1);
      queue.push([n.u, n.v]);
    }
  }
  return dist;
}

const manhattan = (a: Spot, b: Spot) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const pyramid = pyramidBlock();

describe('Wüstenwelt, Grundriss: Platz, Größe und Wege', () => {
  it('Platz der Gegend `sand`: der Grundriss liegt ganz im Raum, alles Begehbare in der Fläche, ringsum Sandberge', () => {
    const sand = REGIONS.find((r) => r.id === 'sand');
    expect(sand?.room).toEqual(SAND_ROOM);
    expect(sand?.wayClear).toBe(true); // ihr Steg samt Abstand bleibt fern der früheren Welten (Fälle ohne Platz)
    expect(cells.filter((c) => !inDesert(c.u, c.v))).toEqual([]);
    expect(cells.filter((c) => walkable(c) && !inShape(c.u, c.v) && !c.door)).toEqual([]);
    expect(cells.filter((c) => !inShape(c.u, c.v) && c.kind !== 'rim' && c.kind !== 'pyramid' && !c.door)).toEqual([]);
    expect(walkable(at(...MOUTH))).toBe(true);
    // jedes begehbare Feld hat ringsum (auch schräg) ein Feld des Grundrisses: Die Welt endet nirgends offen
    const open = cells.filter((c) => walkable(c) && EIGHT.some(([du, dv]) => !at(c.u + du, c.v + dv)));
    expect(open).toEqual([]);
  });

  it('begehbar 3 400 bis 3 800 Felder (Entwurf B: zwischen Lava und Wald)', () => {
    const floor = cells.filter(walkable).length;
    expect(floor).toBeGreaterThanOrEqual(3400); // gemessen 3 545 (Aufgabe 2)
    expect(floor).toBeLessThanOrEqual(3800);
  });

  it('alles Begehbare ist vom Zeltbett und von der Mündung aus zu Fuß erreichbar, ohne Sackgasse', () => {
    const dist = steps(BED);
    expect(cells.filter((c) => walkable(c) && !dist.has(key(c.u, c.v)))).toEqual([]);
    expect(steps(MOUTH).size).toBe(dist.size);
    // jedes begehbare Feld hat mindestens zwei begehbare Nachbarn: keine Sackgasse (die Türnische ist eine Nische)
    const dead = cells.filter(
      (c) => walkable(c) && !c.door && FOUR.filter(([du, dv]) => walkable(at(c.u + du, c.v + dv))).length < 2,
    );
    expect(dead.map((c) => key(c.u, c.v))).toEqual([]);
  });

  it('kurze Wege: kein Feld weiter als 80 Schritte vom Zeltbett, das Bett höchstens 10 Schritte hinter der Mündung', () => {
    const dist = steps(BED);
    expect(Math.max(...dist.values())).toBeLessThanOrEqual(80); // gemessen 80 (Aufgabe 2)
    expect(steps(MOUTH).get(key(...BED))).toBeLessThanOrEqual(10); // gemessen 8
  });

  it('Oase bis Pyramide 40 bis 50 Schritte: vom Zeltbett zum Halt auf dem Vorplatz und zum ersten Feld des Vorplatzes', () => {
    const dist = steps(BED);
    const halt = dist.get(key(...SAND.stops.vorplatz))!;
    expect(halt).toBeGreaterThanOrEqual(40); // gemessen 49 (Aufgabe 2)
    expect(halt).toBeLessThanOrEqual(50);
    const plaza = Math.min(
      ...cells.filter((c) => c.kind === 'plaza' && !c.door).map((c) => dist.get(key(c.u, c.v)) ?? Infinity),
    );
    expect(plaza).toBeGreaterThanOrEqual(40); // gemessen 45
    expect(plaza).toBeLessThanOrEqual(50);
    // bis in die Türnische ist es weiter: die Pyramide steht hinter dem Vorplatz
    const door = Math.min(...doorSpots().map((p) => dist.get(key(...p))!));
    expect(door).toBeGreaterThan(halt);
  });

  it('kein großer Umweg (Schlauch-Test): vom Zeltbett höchstens 1,5-mal so lang wie ohne Hindernis', () => {
    const dist = steps(BED);
    const bad: string[] = [];
    for (const c of cells)
      if (walkable(c) && manhattan(BED, [c.u, c.v]) >= 10) {
        const n = dist.get(key(c.u, c.v))!;
        if (n > 1.5 * manhattan(BED, [c.u, c.v])) bad.push(`${c.u},${c.v}: ${n}`);
      }
    expect(bad).toEqual([]);
  });

  it('Stufen höchstens eins: Dünen eine Stufe über dem Sand mit einem Grat eine darüber (die große Düne ein runder Hügel bis drei), das Wasserloch eine darunter', () => {
    const heights = new Set(cells.filter(walkable).map((c) => c.h));
    expect([...heights].sort()).toEqual([SAND.floor, SAND.floor + 1, SAND.floor + 2, SAND.floor + 3]);
    for (const c of cells.filter(walkable))
      for (const [du, dv] of FOUR) {
        const n = at(c.u + du, c.v + dv);
        if (walkable(n)) expect(Math.abs(n.h - c.h), `${c.u},${c.v}`).toBeLessThanOrEqual(1);
      }
    // die große Düne ist ein Hügel (Aufgabe 6: der Hügel der Dünenrutsche), je Ring eine Stufe, der Gipfel oben; die
    // anderen Dünen eine Stufe hoch, innen ein Grat eine Stufe darüber (#217 Review B: Dünen mit Kamm, keine Terrasse)
    const big = SAND.dunes[0];
    const onBig = (c: PlanCell) => Math.hypot((c.u - big.at[0]) / big.rx, (c.v - big.at[1]) / big.ry) < 1;
    const small = cells.filter((c) => c.kind === 'dune' && !onBig(c));
    for (const c of small) expect(c.h, `${c.u},${c.v}`).toBe(SAND.floor + 1 + crestAt(c.u, c.v));
    const crest = small.filter((c) => c.h === SAND.floor + 2);
    expect(crest.length).toBeGreaterThanOrEqual(20);
    // jede kleine Düne und die singende Düne tragen einen Grat, und er liegt ganz innen (ringsum Düne)
    for (const d of SAND.dunes.slice(1))
      expect(crest.some((c) => Math.hypot(c.u - d.at[0], c.v - d.at[1]) < 1.5)).toBe(true);
    expect(crest.filter((c) => c.note === DUNE_NOTE.kamm).length).toBeGreaterThanOrEqual(10);
    for (const c of crest)
      for (const [du, dv] of FOUR) expect(at(c.u + du, c.v + dv)?.kind, `${c.u + du},${c.v + dv}`).toBe('dune');
    expect(at(...big.at)?.h).toBe(SAND.floor + 3);
    expect(cells.filter((c) => c.kind === 'dune' && c.h === SAND.floor + 3).length).toBeGreaterThanOrEqual(12);
    expect(cells.filter((c) => c.kind === 'water').every((c) => c.h === 0)).toBe(true);
  });

  it('das Wasserloch ist klein, rund und teilt die Welt nicht: ringsum Sand (am Ostufer der Brunnen), fern vom Rand', () => {
    const water = cells.filter((c) => c.kind === 'water');
    expect(water.length).toBeGreaterThan(10);
    expect(water.length).toBeLessThanOrEqual(30);
    for (const c of water)
      for (const [du, dv] of EIGHT) {
        const n = at(c.u + du, c.v + dv);
        expect(n?.kind === 'water' || n?.kind === 'well' || walkable(n), `${c.u},${c.v}`).toBe(true);
      }
    // ohne das Wasser ist alles genauso erreichbar wie mit
    expect(steps(BED).size).toBe(cells.filter(walkable).length);
  });
});

describe('Wüstenwelt, Grundriss: Pyramide und Vorplatz', () => {
  it('die Pyramide steht 24 × 24 an der Mittellinie im Norden; ihre Fußfelder sind nie begehbar, nur die Türnische', () => {
    const feet = cells.filter((c) => inBlock(pyramid, c.u, c.v));
    expect(feet.length).toBe(24 * 24);
    const door = doorSpots();
    expect(door.length).toBe(4); // 2 breit, 2 tief, in der Mitte der Südseite
    expect(feet.filter(walkable).map((c) => key(c.u, c.v))).toEqual(door.map((p) => key(...p)));
    expect(feet.every((c) => c.kind === 'pyramid' || walkable(c))).toBe(true);
    // die Türnische liegt in der Mitte der Südseite, offen zum Vorplatz hin
    expect(door.every(([u]) => Math.abs(u + 0.5) <= 1)).toBe(true);
    expect(door.every(([, v]) => v < pyramid.y0 + SAND.door.depth)).toBe(true);
    expect(walkable(at(door[0]![0], pyramid.y0 - 1))).toBe(true);
  });

  it('der Vorplatz liegt vor der Tür, sechs Feuerschalen: zwei an der Tür, vier am Weg; ihre Felder sind nie begehbar', () => {
    const { forecourt } = SAND;
    expect(forecourt.y1).toBe(pyramid.y0 - 1); // gleich vor der Pyramide
    const bowls = bowlSpots();
    expect(bowls.length).toBe(6);
    expect(new Set(bowls.map((p) => key(...p))).size).toBe(6);
    for (const p of bowls) {
      expect(at(...p)?.kind, key(...p)).toBe('bowl');
      expect(walkable(at(...p))).toBe(false);
      expect(inBlock(forecourt, ...p), key(...p)).toBe(true);
    }
    // die beiden großen gleich neben der Tür, die vier am Weg links und rechts davon
    for (const [u, v] of SAND.bowls.door) {
      expect(v).toBe(pyramid.y0 - 1);
      expect(Math.abs(u + 0.5)).toBeLessThanOrEqual(3);
    }
    // der Weg zur Tür bleibt frei und eben, vom Ringweg bis in die Türnische
    for (let v = forecourt.y0; v <= forecourt.y1; v++)
      for (let u = SAND.bowls.walk.x0; u <= SAND.bowls.walk.x1; u++) {
        expect(at(u, v)?.kind, key(u, v)).toBe('plaza');
        expect(at(u, v)?.keep).toBe(true);
      }
    // alle anderen Felder des Vorplatzes sind Pflaster, seit Aufgabe 11c außer den Sockeln der beiden Katzen
    const plaza = cells.filter((c) => inBlock(forecourt, c.u, c.v));
    expect(plaza.filter((c) => c.kind !== 'plaza' && c.kind !== 'bowl' && c.kind !== 'socle')).toEqual([]);
  });

  it('die Oase liegt im Süden nah an der Mündung, die Pyramide im Norden gegenüber, von der Oase aus geradeaus', () => {
    expect(SAND.bed[1]).toBeLessThan(SAND.centre[1] - SAND.shape.ry / 2);
    expect(pyramid.y0).toBeGreaterThan(SAND.centre[1] + SAND.shape.ry / 2);
    expect(Math.abs(SAND.bed[0])).toBeLessThanOrEqual(4);
  });
});

describe('Wüstenwelt, Grundriss: Oase, Ringweg, Dünen und Orte', () => {
  it('der Kreis des Zuhauses liegt ganz auf der Fläche, eben und frei (`keep`)', () => {
    const home = cells.filter((c) => Math.hypot(c.u - SAND.bed[0], c.v - SAND.bed[1]) <= SAND.home);
    expect(home.length).toBeGreaterThan(120);
    expect(home.filter((c) => !c.keep || c.h !== SAND.floor)).toEqual([]);
    // Futtertrog und Wassertrog im Raster der Karte, gleich wo das Tor liegt: in jeder Drehung im Kreis
    const { food, water } = HOMES.sand;
    for (const [x, y] of [food, water])
      for (const [a, b] of [
        [x, y],
        [-y, x],
        [-x, -y],
        [y, -x],
      ] as const)
        expect(at(SAND.bed[0] + a, SAND.bed[1] + b)?.keep, `${a},${b}`).toBe(true);
  });

  it('Ringweg und Sandspur: zusammen ein Weg von der Mündung bis an den Vorplatz, ohne Lücke', () => {
    const path = (c: PlanCell | undefined): c is PlanCell =>
      !!c && (c.kind === 'path' || (c.kind === 'plaza' && !c.door));
    const dist = steps([0, SAND.arrival.from[1]], path);
    expect(dist.size).toBe(cells.filter(path).length);
    expect(dist.has(key(0, SAND.ring.at[1] + SAND.ring.ry))).toBe(true); // Süden des Rings
    expect(dist.has(key(...SAND.stops.vorplatz))).toBe(true);
    // der Ring liegt ganz auf der Fläche und umschließt die Mitte
    expect(cells.filter((c) => c.kind === 'path').length).toBeGreaterThan(300);
  });

  it('Dünen: begehbar, nie auf Weg, Wasser oder Zuhause; die große Düne trägt die Rutsche', () => {
    const dunes = cells.filter((c) => c.kind === 'dune');
    expect(dunes.length).toBeGreaterThan(100);
    expect(dunes.every((c) => duneAt(c.u, c.v))).toBe(true);
    expect(at(...SAND.dunes[0].at)?.kind).toBe('dune'); // die große Düne
    // die Rutsche: Startplatz oben auf dem Gipfel der großen Düne, das Ende im Sand, die Linie und ihre Nachbarn frei
    expect(at(...SAND.slide.from)?.kind).toBe('dune');
    expect(at(...SAND.slide.from)?.h).toBe(SAND.floor + 3);
    expect(at(...SAND.slide.to)?.kind).toBe('floor');
    for (const [u, v] of slideSpots()) {
      expect(at(u, v)?.stair, `${u},${v}`).toBeUndefined();
      for (const [du, dv] of [[0, 0], ...EIGHT]) {
        const c = at(u + du, v + dv);
        expect(c?.keep && (c.kind === 'dune' || c.kind === 'floor'), `${u + du},${v + dv}`).toBe(true);
      }
    }
    // die Treppe aus Sandsteinplatten führt auf der Rückseite gerade hinauf bis neben den Startplatz, je Stufe eins
    const stair = cells.filter((c) => c.stair).sort((p, q) => p.v - q.v);
    expect(stair.length).toBe(6);
    expect(stair.every((c) => c.kind === 'dune' && c.note === undefined)).toBe(true);
    expect(stair.at(-1)!.h).toBe(SAND.floor + 1);
    expect(stair[0]!.h).toBe(SAND.floor + 3);
    expect(Math.hypot(stair[0]!.u - SAND.slide.from[0], stair[0]!.v - SAND.slide.from[1])).toBe(1);
  });

  it('die drei Halte der Dattelbahn (Oase, Rutsche, Vorplatz): je 3 × 3 eben und frei', () => {
    const near = (p: Spot, q: Spot) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const { oase, rutsche, vorplatz } = SAND.stops;
    for (const s of [oase, rutsche, vorplatz])
      for (let dv = -SAND.stopPad; dv <= SAND.stopPad; dv++)
        for (let du = -SAND.stopPad; du <= SAND.stopPad; du++) {
          const c = at(s[0] + du, s[1] + dv);
          expect(walkable(c) && c.keep && c.h === SAND.floor, key(s[0] + du, s[1] + dv)).toBe(true);
        }
    expect(near(oase, SAND.bed)).toBeLessThanOrEqual(SAND.places.oase.r + 6); // an der Oase
    expect(near(rutsche, SAND.slide.to)).toBeLessThanOrEqual(5); // am Ende der Rutsche
    expect(inBlock(SAND.forecourt, ...vorplatz)).toBe(true); // auf dem Vorplatz
  });

  it('jeder Ort liegt auf der Fläche, die Lieblingsorte haben begehbaren Boden', () => {
    const places = Object.entries(SAND.places) as [SandPlace, { at: Spot; r: number }][];
    expect(places.map(([id]) => id).sort()).toEqual(
      [
        'duenenkamm',
        'erdmaennchen',
        'felsen',
        'kakteengarten',
        'kruege',
        'oase',
        'sandburg',
        'singende',
        'spurenfeld',
        'wasserloch',
      ].sort(),
    );
    for (const [id, p] of places) {
      expect(inShape(...p.at), id).toBe(true);
      const ground = cells.filter((c) => walkable(c) && Math.hypot(c.u - p.at[0], c.v - p.at[1]) < p.r);
      expect(ground.length, id).toBeGreaterThan(5);
    }
    // die singende Düne ist ein Kamm, der Sandsteinfelsen fest
    expect(at(...SAND.places.singende.at)?.kind).toBe('dune');
    expect(SAND.rocks.every((p) => at(...p)?.kind === 'rock')).toBe(true);
    expect(at(...SAND.gateStone)?.keep).toBe(true);
  });
});

describe('Wüstenwelt, Grundriss: die freie Stelle für das Innere der Pyramide', () => {
  it('kein Feld des Grundrisses liegt in der freien Stelle oder näher als `innerGap` an ihr', () => {
    expect(cells.filter((c) => inBlock(SAND.inner, c.u, c.v, SAND.innerGap))).toEqual([]);
  });
});
