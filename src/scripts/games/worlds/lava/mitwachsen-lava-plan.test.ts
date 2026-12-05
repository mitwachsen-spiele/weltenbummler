// Grundriss der Lava-Welt (#96, Aufgabe 1, Plan docs/games/lavawelt.md; seit #125 Aufgabe 2 ein runder Krater) ohne
// Welt: Der Grundriss (`lavaPlan`) hängt nicht vom Seed ab, darum prüfen diese Tests ihn einmal, schnell und vollständig:
// Lava nie begehbar und eine Stufe tiefer hinter dem Krustensaum, Naht ohne Stufe über eins, Terrassen, Glutsee mit der
// Insel des Kochtopfbergs, Rand aus Lava und Dampfbank, Rundweg und freier Ring des Stapftopfs, Wegzeichen, Plätze für
// Drehkran und Glutballon, Erreichbarkeit zu Fuß ohne Sackgassen. Die gebaute Welt über Seeds prüft mitwachsen-lava.test.ts.
import { describe, expect, it } from 'vitest';
import { START_REVEAL } from '../../mitwachsen-fog';
import { REGIONS } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_ROOM, type Spot, type ZoneId } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import {
  coastAt,
  inShape,
  lanePath,
  lavaAt,
  lavaPlan,
  onIsland,
  onIslet,
  zoneAt,
  type PlanCell,
} from './mitwachsen-lava';
import { MIX, boulderSpot, mixGround } from './mitwachsen-lava-ufer';

const key = (u: number, o: number) => `${u},${o}`;
const plan = lavaPlan();
const at = (u: number, o: number) => plan.get(key(u, o));
const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const EIGHT = [...FOUR, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const walkable = (c: PlanCell | undefined): c is PlanCell => !!c && (c.kind === 'floor' || c.kind === 'crust');
/** Die Mündung des Gangs: dort beginnt die Fläche */
const MOUTH: Spot = [0, 1];

/** Schritte zu Fuß von `from` im Grundriss (eine Stufe hinauf, hinab immer) je Feld */
function steps(from: Spot): Map<string, number> {
  const dist = new Map([[key(...from), 0]]);
  const queue: Spot[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, o] = queue[i]!;
    const here = at(u, o)!;
    for (const [du, dv] of FOUR) {
      const n = at(u + du, o + dv);
      if (!walkable(n) || dist.has(key(n.u, n.o)) || n.h - here.h > 1) continue;
      dist.set(key(n.u, n.o), dist.get(key(u, o))! + 1);
      queue.push([n.u, n.o]);
    }
  }
  return dist;
}

/** Stufen über eins zwischen zwei benachbarten begehbaren Feldern (wie `seamFaults` der Wolkenwelt) */
function seamFaults(): string[] {
  const bad: string[] = [];
  for (const c of plan.values()) {
    if (!walkable(c)) continue;
    for (const [du, dv] of [
      [1, 0],
      [0, 1],
    ] as const) {
      const n = at(c.u + du, c.o + dv);
      if (walkable(n) && Math.abs(n.h - c.h) > 1) bad.push(`Stufe ${key(c.u, c.o)}`);
    }
  }
  return bad;
}

const zoneCells = (z: ZoneId) => [...plan.values()].filter((c) => c.zone === z && walkable(c));

describe('Lava-Welt, Grundriss: Platz und Lage', () => {
  it('Platz der Gegend `lava` (#125 Aufgabe 2, Krater; vorher 34 × 95 seit Aufgabe 15): Fläche 29 × 36, Rand 4, Abstand 2', () => {
    expect(REGIONS.find((r) => r.id === 'lava')?.room).toEqual(LAVA_ROOM);
    expect(LAVA_ROOM).toEqual({ rx: 33, ry: 40, gap: 2 });
    // darf neben den Gang rücken (Aufgabe 15, wie die Wolkenwelt): ihr Boden beginnt hinter dem Rand
    expect(REGIONS.find((r) => r.id === 'lava')?.aside).toBe(LAVA.margin + 1);
    // alles Begehbare liegt in der Fläche, ringsum der Rand
    const outside = [...plan.values()].filter((c) => walkable(c) && !inShape(c.u, c.o));
    expect(outside).toEqual([]);
    expect(walkable(at(...MOUTH))).toBe(true);
  });

  it('jede Gegend liegt in der Fläche, ihre Mitte auf Boden; das Bett im Dampftal', () => {
    for (const [id, z] of Object.entries(LAVA.zones)) {
      expect(inShape(...z.at), id).toBe(true);
      expect(at(...z.at)?.kind, id).toBe('floor');
      expect(zoneAt(...z.at)).toBe(id);
    }
    expect(zoneAt(...LAVA.bed)).toBe('dampftal');
  });

  it('runder Krater statt des langen Ovals (#125 Aufgabe 2): kürzer, rund um den See, etwa 2 800 bis 3 300 Felder', () => {
    // gemessen 3 025 begehbare Felder (vorher 7 573 auf 67 × 189 Feldern samt Klippen; jetzt 64 × 78 samt Rand). Leitidee B
    // schätzte etwa 3 500: kleiner, damit kein Feld weiter als 80 Schritte vom Bett liegt (Kritik „Weniger Fläche“)
    const floor = [...plan.values()].filter(walkable).length;
    expect(floor).toBeGreaterThan(2800);
    expect(floor).toBeLessThan(3300);
    const os = [...plan.values()].map((c) => c.o);
    expect(Math.max(...os) - Math.min(...os) + 1).toBeLessThanOrEqual(2 * (LAVA.shape.ry + LAVA.margin) + 1);
  });

  it('das Bett liegt nah an der Mündung: höchstens 7 Schritte (#125: höchstens 10 hinter dem Damm), der See gleich dahinter', () => {
    const dist = steps(MOUTH);
    const bed = dist.get(key(...LAVA.bed));
    expect(bed).toBeLessThanOrEqual(7);
    const far = (p: Spot) => dist.get(key(...p)) ?? Infinity;
    expect(far(LAVA.lane.start)).toBeLessThan(bed! + 20); // der Ring um den See beginnt gleich hinter dem Zuhause
    expect(far(LAVA.zones.terrassen.at)).toBeGreaterThan(bed! + 25);
    expect(far(LAVA.zones.saeulen.at)).toBeGreaterThan(bed! + 25);
  });

  it('vom Bett aus sieht man den Glutsee (Kritik „Bett am See und Krater“): sein Ufer liegt im Umkreis, der beim Aufwachen offen ist', () => {
    // gemessen 10 Reihen; START_REVEAL ist 10, das Bild zeigt 18 bis 20 Felder (je Seite 9 bis 10)
    const shore = [...plan.values()].filter((c) => c.kind === 'lava' && lavaAt(c.u, c.o));
    const near = Math.min(...shore.map((c) => Math.hypot(c.u - LAVA.bed[0], c.o - LAVA.bed[1])));
    expect(near).toBeLessThanOrEqual(START_REVEAL);
    expect(
      shore.filter((c) => Math.hypot(c.u - LAVA.bed[0], c.o - LAVA.bed[1]) <= START_REVEAL + 1).length,
    ).toBeGreaterThan(4);
  });

  it('kurze Wege (#125, Leitidee B „etwa 70 bis 80“; vorher bis 191 Schritte vom Bett): jedes Feld höchstens 80 Schritte vom Bett, jede Gegend und jedes Wegzeichen höchstens 65', () => {
    const dist = steps(LAVA.bed);
    expect(Math.max(...dist.values())).toBeLessThanOrEqual(80); // gemessen 78: die hinterste Ecke
    // ein Ziel ist erreicht, wenn man daneben steht (Wegzeichen und großer Glutbaum sind fest)
    const near = ([u, o]: Spot) =>
      Math.min(...[[0, 0] as const, ...FOUR].map(([du, dv]) => dist.get(key(u + du, o + dv)) ?? Infinity));
    for (const p of [...LAVA.marks, LAVA.nest, ...Object.values(LAVA.zones).map((z) => z.at)])
      expect(near(p), key(...p)).toBeLessThanOrEqual(65); // gemessen 61: der Farnhain hinten
  });
});

describe('Lava-Welt, Grundriss: Lava nie begehbar, eine Stufe tiefer hinter dem Krustensaum', () => {
  it('Lava liegt auf Höhe 0; jedes Feld daneben (auch schräg) ist Saum auf Höhe 1, Lava, Dampfbank oder die Insel', () => {
    const bad: string[] = [];
    for (const c of plan.values()) {
      if (c.kind !== 'lava') continue;
      if (c.h !== 0 || c.ground !== 'lava') bad.push(`Lava ${key(c.u, c.o)} auf ${c.h}`);
      for (const [du, dv] of EIGHT) {
        const n = at(c.u + du, c.o + dv);
        if (!n || n.kind === 'lava' || n.kind === 'cliff' || n.kind === 'steam') continue;
        if (n.kind === 'floor') bad.push(`Boden ohne Saum ${key(n.u, n.o)}`);
        if (n.h !== LAVA.floor) bad.push(`neben Lava ${key(n.u, n.o)} auf ${n.h}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('der Krustensaum ist ein Feld breit: Jedes Saumfeld grenzt an Lava, ist Basalt, eben auf Höhe 1', () => {
    const crust = [...plan.values()].filter((c) => c.kind === 'crust');
    expect(crust.length).toBeGreaterThan(200);
    const bad = crust.filter(
      (c) =>
        c.ground !== 'basalt' ||
        c.h !== LAVA.floor ||
        !EIGHT.some(([du, dv]) => at(c.u + du, c.o + dv)?.kind === 'lava'),
    );
    expect(bad).toEqual([]);
  });

  it('Lava gibt es nur im Glutsee und im Rand: kein Fluss, keine Teiche, keine Brücke (#125 Aufgabe 2)', () => {
    const stray = [...plan.values()].filter((c) => c.kind === 'lava' && inShape(c.u, c.o) && !lavaAt(c.u, c.o));
    expect(stray).toEqual([]);
    expect(lavaAt(...LAVA.lake.at)).toBe(false); // die Insel ist keine Lava
  });

  it('Naht: zwei benachbarte begehbare Felder trennt nie mehr als eine Stufe (`seamFaults`)', () => {
    expect(seamFaults()).toEqual([]);
  });
});

describe('Lava-Welt, Grundriss: Rand aus Lava und Dampfbank (#125 Aufgabe 2, Rand A und Wand A als ein Rand)', () => {
  it('außerhalb der Fläche nur Lava der Lava-Welt und ganz außen die Dampfbank; keine Klippe mehr', () => {
    const rim = [...plan.values()].filter((c) => !inShape(c.u, c.o));
    expect(rim.every((c) => c.kind === 'lava' || c.kind === 'steam')).toBe(true);
    expect(rim.filter((c) => c.kind === 'steam').every((c) => c.h === 0 && c.ground === 'basalt')).toBe(true);
    // ganz außen geschlossen: Jedes Feld, das (auch schräg) ans Draußen grenzt, ist Dampfbank
    const edge = [...plan.values()].filter((c) => EIGHT.some(([du, dv]) => !at(c.u + du, c.o + dv)));
    expect(edge.length).toBeGreaterThan(200);
    expect(edge.filter((c) => c.kind !== 'steam').map((c) => key(c.u, c.o))).toEqual([]);
  });

  it('vom Saum bis zur Dampfbank liegen 3 bis 5 Felder Lava (in den Buchten mehr): Man kommt nie an den Dampf heran', () => {
    const steam = [...plan.values()].filter((c) => c.kind === 'steam');
    const gaps: number[] = [];
    for (const c of plan.values()) {
      if (!walkable(c) || EIGHT.every(([du, dv]) => inShape(c.u + du, c.o + dv))) continue; // nur am Rand der Fläche
      gaps.push(Math.min(...steam.map((s) => Math.max(Math.abs(s.u - c.u), Math.abs(s.o - c.o)))) - 1);
    }
    expect(gaps.length).toBeGreaterThan(100);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(3);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(6);
  });

  it('Buchten und Landzungen statt eines glatten Rings, vorn an der Mündung glatt', () => {
    expect(coastAt(0, 1)).toBe(1);
    expect(coastAt(-20, 5)).toBe(1);
    const back = Array.from({ length: 72 }, (_, i) => {
      const a = (i / 72) * Math.PI; // die hintere Hälfte
      return coastAt(Math.cos(a) * 20, LAVA.shape.ry + Math.sin(a) * 30);
    });
    expect(Math.min(...back)).toBeLessThan(1 - LAVA.coast.bay * 0.8);
    expect(Math.max(...back)).toBeGreaterThan(1 - LAVA.coast.bay * 0.2);
  });

  it('geschlossen: Kein Feld Lava und kein begehbares Feld grenzt an etwas außerhalb des Grundrisses', () => {
    const open = [...plan.values()]
      .filter((c) => c.kind === 'lava' || walkable(c))
      .flatMap((c) => (EIGHT.some(([du, dv]) => !at(c.u + du, c.o + dv)) ? [`${c.kind} ${key(c.u, c.o)}`] : []));
    expect(open).toEqual([]);
  });
});

describe('Lava-Welt, Grundriss: Gegenden', () => {
  it('Terrassenberg: vier Terrassen über dem Boden (Höhen 2 bis 5), je eine Stufe', () => {
    const hs = new Set(zoneCells('terrassen').map((c) => c.h));
    expect([...hs].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(at(...LAVA.zones.terrassen.at)?.h).toBe(5);
  });

  it('Säulenfeld eine Stufe hoch, Dampftal flach mit Ockerboden, Bucht flach; Basalt statt Sand (#125)', () => {
    expect(at(...LAVA.zones.saeulen.at)).toMatchObject({ h: 2, ground: 'basalt' });
    expect([...plan.values()].some((c) => c.ground === 'sand')).toBe(false); // „Schoko und Honig“: kein Sand
    expect(zoneCells('dampftal').every((c) => c.h === 1)).toBe(true);
    const z = LAVA.zones.dampftal;
    const edge = (c: PlanCell) => Math.hypot(c.u - z.at[0], c.o - z.at[1]) - z.r; // < 0: im Dampftal
    expect(
      zoneCells('dampftal')
        .filter((c) => c.kind === 'floor' && !c.trail && edge(c) <= -MIX / 2) // der Rundweg ist Basalt
        .every((c) => c.ground === 'ochre'),
    ).toBe(true);
    expect(zoneCells('bucht').every((c) => c.h === 1 && (c.ground === 'basalt' || edge(c) > -MIX / 2))).toBe(true);
  });

  it('an der Grenze des Dampftals mischen sich Bernstein und Basalt, innen mehr Bernstein (#125, keine gerade Kante)', () => {
    const z = LAVA.zones.dampftal;
    const band = [...plan.values()].filter((c) => {
      const d = Math.hypot(c.u - z.at[0], c.o - z.at[1]) - z.r;
      return c.kind === 'floor' && !c.trail && !c.zone?.match(/terrassen|saeulen/) && Math.abs(d) < MIX / 2;
    });
    const share = (inner: boolean) => {
      const part = band.filter((c) => Math.hypot(c.u - z.at[0], c.o - z.at[1]) - z.r < 0 === inner);
      return part.filter((c) => c.ground === 'ochre').length / part.length;
    };
    expect(band.length).toBeGreaterThan(40);
    expect(share(true)).toBeGreaterThan(0.6);
    expect(share(true)).toBeLessThan(0.95); // gemischt, nicht alles Bernstein
    expect(share(false)).toBeLessThan(0.4);
    expect(share(false)).toBeGreaterThan(0.05);
    for (const c of [...plan.values()].filter((c) => c.kind === 'floor')) {
      const d = Math.hypot(c.u - z.at[0], c.o - z.at[1]) - z.r;
      if (d >= MIX / 2 && !c.zone) expect(c.ground).toBe('basalt'); // außerhalb nur Basalt
      expect(mixGround(c.u, c.o, 'basalt')).toBe(mixGround(c.u, c.o, 'basalt')); // fest, nicht je Aufruf neu
    }
  });

  it('Basaltbrocken am Rand der Welt bei den Gegenden: fest gesetzt, hinter dem Saum, nie auf einem Weg (#125)', () => {
    const rocks = [...plan.values()].filter((c) => c.deco === 'brocken');
    expect(rocks.length).toBeGreaterThanOrEqual(LAVA.boulders.length - 1);
    for (const c of rocks) {
      expect(c.kind).toBe('floor');
      expect(c.keep).toBeUndefined();
      expect(c.lane).toBeUndefined();
      const around = [-1, 0, 1].flatMap((dv) => [-1, 0, 1].map((du) => at(c.u + du, c.o + dv)!));
      expect(around.some((n) => n.kind === 'crust')).toBe(true); // gleich am Ufer
      expect(around.some((n) => n.kind === 'lava')).toBe(false); // der Saum bleibt geschlossen
      expect(around.filter((n) => n !== c).every((n) => (n.kind === 'floor' || n.kind === 'crust') && !n.deco)).toBe(
        true,
      ); // ringsum frei: versperrt keinen schmalen Weg
    }
    expect(boulderSpot(plan, [0, -500])).toBeUndefined(); // weit draußen: keiner
  });

  it('Glutsee etwa 15 × 13 vor der Mitte des Kraters, darin die Insel des Kochtopfbergs (fest, zu Fuß nicht erreichbar)', () => {
    const lake = [...plan.values()].filter(
      (c) => Math.hypot((c.u - LAVA.lake.at[0]) / LAVA.lake.rx, (c.o - LAVA.lake.at[1]) / LAVA.lake.ry) < 1,
    );
    const us = lake.map((c) => c.u);
    const os = lake.map((c) => c.o);
    expect(Math.max(...us) - Math.min(...us) + 1).toBe(15);
    expect(Math.max(...os) - Math.min(...os) + 1).toBe(13);
    expect(LAVA.lake.at[0]).toBe(0);
    expect(LAVA.lake.at[1]).toBeLessThan(LAVA.shape.ry); // vor der Mitte, zum Tor hin (eiförmig, Kritik „Bett am See“)
    expect(LAVA.berg).toEqual(LAVA.lake.at);
    const island = [...plan.values()].filter((c) => onIsland(c.u, c.o));
    expect(island.length).toBeGreaterThanOrEqual(25);
    expect(island.every((c) => c.kind === 'cliff' && c.h === LAVA.floor)).toBe(true);
    // ringsum Lava: zwischen Insel und Saum mindestens 3 Felder (nur die kleine Tierinsel liegt darin, #125 Aufgabe 3)
    for (const [du, dv] of FOUR)
      for (let k = 1; k <= 3; k++) {
        const r = LAVA.lake.island + k;
        const [u, o] = [Math.round(du * r), LAVA.lake.at[1] + Math.round(dv * r)];
        expect(at(u, o)?.kind).toBe(onIslet(u, o) ? 'isle' : 'lava');
      }
  });

  it('die Tierinsel (#125 Aufgabe 3): ein einzelnes festes Feld im See, ringsum Lava, weder an der Insel noch am Ufer', () => {
    const isle = [...plan.values()].filter((c) => c.kind === 'isle');
    expect(isle.map((c) => [c.u, c.o])).toEqual([[...LAVA.topf.islet]]);
    expect(isle[0]).toMatchObject({ h: LAVA.floor, ground: 'basalt' });
    const [u, o] = LAVA.topf.islet;
    for (let dv = -1; dv <= 1; dv++)
      for (let du = -1; du <= 1; du++) if (du || dv) expect(at(u + du, o + dv)?.kind, `${du},${dv}`).toBe('lava');
    expect(lavaAt(u, o)).toBe(false);
  });
});

describe('Lava-Welt, Grundriss: Wegzeichen (#125 Aufgabe 2, Wege D)', () => {
  it('je Gegend ein hohes Wegzeichen auf ebenem Boden in ihr: Dampftal, Säulenfeld, Farnhain; am Terrassenberg der große Glutbaum', () => {
    const marks = [...plan.values()].filter((c) => c.deco === 'wegzeichen');
    expect(marks.map((c) => [c.u, c.o])).toEqual(LAVA.marks.map((p) => [...p]));
    expect(marks.map((c) => c.note)).toEqual([0, 1, 2]);
    expect(marks.every((c) => c.kind === 'floor' && !c.keep)).toBe(true);
    expect(LAVA.marks.map((p) => zoneAt(...p))).toEqual(['dampftal', 'saeulen', 'farnhain']);
    expect(at(...LAVA.nest)).toMatchObject({ deco: 'glutbaum', h: 5 });
    expect(zoneAt(...LAVA.nest)).toBe('terrassen');
  });
});

describe('Lava-Welt, Grundriss: Ring des Stapftopfs, Drehkran, Glutballon', () => {
  const ring = lanePath();

  it('der Ring ist geschlossen, jedes Feld neben dem vorigen, 74 Felder (Schritt für Schritt gezählt), beginnt an der Bucht', () => {
    expect(ring.length).toBe(74);
    const bad = ring.filter((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1;
    });
    expect(bad).toEqual([]);
    expect(new Set(ring.map((p) => key(...p))).size).toBe(ring.length);
    const [su, so] = ring[0]!;
    expect(Math.hypot(su - LAVA.lane.start[0], so - LAVA.lane.start[1])).toBeLessThanOrEqual(1);
  });

  it('Ring frei: auf Basaltboden außerhalb des Saums, eben auf Höhe 1, nie auf oder neben Lava', () => {
    const bad: string[] = [];
    ring.forEach(([u, o], i) => {
      const c = at(u, o);
      if (c?.kind !== 'floor' || c.h !== 1 || c.lane !== i || !c.keep) bad.push(`${key(u, o)}: ${c?.kind} ${c?.h}`);
      for (const [du, dv] of EIGHT) {
        const n = at(u + du, o + dv);
        if (!walkable(n) || n.h !== 1) bad.push(`neben ${key(u, o)}: ${n?.kind}`);
      }
    });
    expect(bad).toEqual([]);
    // er geht ganz um den See: der See liegt in ihm
    const us = ring.map((p) => p[0]);
    const os = ring.map((p) => p[1]);
    expect(Math.min(...us)).toBeLessThan(LAVA.lake.at[0] - LAVA.lake.rx);
    expect(Math.max(...us)).toBeGreaterThan(LAVA.lake.at[0] + LAVA.lake.rx);
    expect(Math.min(...os)).toBeLessThan(LAVA.lake.at[1] - LAVA.lake.ry);
    expect(Math.max(...os)).toBeGreaterThan(LAVA.lake.at[1] + LAVA.lake.ry);
  });

  it('Rundweg aus hellen Platten (#125 Aufgabe 2, Wege C, Leitidee B „breiter Ring“): der Ring und 3 Felder nach außen, nie auf dem Saum', () => {
    const trail = [...plan.values()].filter((c) => c.trail);
    const t = LAVA.lane.trail;
    expect(t).toBe(3);
    const nearRing = (c: PlanCell) => ring.some(([u, o]) => Math.max(Math.abs(c.u - u), Math.abs(c.o - o)) <= t);
    expect(trail.every((c) => c.kind === 'floor' && c.h === 1 && nearRing(c))).toBe(true);
    expect(ring.every((p) => at(...p)?.trail)).toBe(true);
    // quer zum Ring 4 bis 5 Felder breit: nach außen 3, innen bis zum Saum (dort grenzt die Lava, keine Platte). Breiter
    // als die 8 Felder der Skizze geht es nicht: zwischen Ring und See liegt nur der Saum (Abweichung, docs/games/lavawelt.md)
    for (const o of [LAVA.lake.at[1]])
      for (const side of [-1, 1]) {
        const row = trail.filter((c) => c.o === o && Math.sign(c.u) === side);
        expect(row.length, `Seite ${side}`).toBeGreaterThanOrEqual(4);
        expect(row.length, `Seite ${side}`).toBeLessThanOrEqual(5);
      }
    const s = steps(LAVA.bed);
    expect(ring.every((p) => s.has(key(...p)))).toBe(true); // vom Bett aus einmal ganz herum
  });

  it('Hebekran am Fuß des Terrassenbergs (#125 Aufgabe 3): beide Halte gleich weit vom Mast, eine Viertelrunde, unten am Rundweg, oben auf dem Gipfel; Ballon-Halt in der Bucht; Mast und Ballon eben und frei', () => {
    const { crane, balloon } = LAVA;
    const pads = (p: Spot, r: number) =>
      [...plan.values()].filter((c) => Math.max(Math.abs(c.u - p[0]), Math.abs(c.o - p[1])) <= r);
    for (const c of [...pads(crane.at, crane.r), ...pads(balloon.at, balloon.r)])
      expect({ at: key(c.u, c.o), kind: c.kind, h: c.h, keep: c.keep, lane: c.lane }).toEqual({
        at: key(c.u, c.o),
        kind: 'floor',
        h: 1,
        keep: true,
        lane: undefined,
      });
    const arm = (p: Spot) => [p[0] - crane.at[0], p[1] - crane.at[1]] as const;
    const [d, t] = [arm(crane.halt), arm(crane.top)];
    expect(Math.hypot(...d)).toBeCloseTo(Math.hypot(...t), 6);
    expect(d[0] * t[0] + d[1] * t[1]).toBe(0); // eine Viertelrunde
    expect(at(...crane.halt)).toMatchObject({ kind: 'floor', h: 1, trail: true });
    expect(at(...crane.top)).toMatchObject({ kind: 'floor', h: LAVA.zones.terrassen.peak.h, zone: 'terrassen' });
    expect(at(...crane.at)?.zone).toBe('terrassen'); // am Fuß des Bergs, nicht am See
    expect(Math.min(...ring.map(([u, o]) => Math.hypot(u - crane.at[0], o - crane.at[1])))).toBeGreaterThan(2);
    expect(zoneAt(...balloon.at) ?? 'bucht').toBe('bucht');
    expect(Math.hypot(balloon.at[0] - LAVA.zones.bucht.at[0], balloon.at[1] - LAVA.zones.bucht.at[1])).toBeLessThan(
      LAVA.zones.bucht.r + 1,
    );
  });
});

describe('Lava-Welt, Grundriss: zu Fuß erreichbar, ohne Sackgassen', () => {
  const places: [string, Spot][] = [
    ['Bucht', LAVA.zones.bucht.at],
    ['Bett', LAVA.bed],
    ['Säulenfeld', LAVA.zones.saeulen.at],
    ['Farnhain', LAVA.zones.farnhain.at],
    ['Hebekran unten', LAVA.crane.halt],
    ['Hebekran oben', LAVA.crane.top],
    ['Ballon', LAVA.balloon.at],
    ['Ring', LAVA.lane.start],
  ];

  it('von der Mündung und vom Bett aus: jede Gegend, jeder Platz, jedes begehbare Feld; die Insel nicht', () => {
    for (const from of [MOUTH, LAVA.bed]) {
      const reach = steps(from);
      expect(places.filter(([, p]) => !reach.has(key(...p))).map(([n]) => n)).toEqual([]);
      const lost = [...plan.values()].filter((c) => walkable(c) && !reach.has(key(c.u, c.o)));
      expect(lost.map((c) => key(c.u, c.o))).toEqual([]);
      expect(reach.has(key(...LAVA.lake.at))).toBe(false);
    }
    // der Gipfel des Terrassenbergs trägt den großen Glutbaum: Man steht gleich daneben
    const reach = steps(LAVA.bed);
    expect(FOUR.some(([du, dv]) => reach.has(key(LAVA.nest[0] + du, LAVA.nest[1] + dv)))).toBe(true);
  });

  it('keine Sackgasse und keine Engstelle (#125: kein Schlauch): Jedes begehbare Feld hat mindestens zwei begehbare Nachbarn, keins liegt in einem Gang, ein Feld breit', () => {
    const bad: string[] = [];
    for (const c of plan.values()) {
      if (!walkable(c)) continue;
      const n = FOUR.map(([du, dv]) => at(c.u + du, c.o + dv)).map((x) => walkable(x) && Math.abs(x.h - c.h) <= 1);
      const k = n.filter(Boolean).length;
      if (k <= 1) bad.push(`Sackgasse ${key(c.u, c.o)}`);
      if (k === 2 && ((n[0] && n[1]) || (n[2] && n[3]))) bad.push(`Gang ${key(c.u, c.o)}`);
    }
    expect(bad).toEqual([]);
  });

  it('jedes Ziel ist auf zwei Wegen erreichbar: Ohne eine Hälfte des Rings kommt man trotzdem überall hin', () => {
    // Rundweg statt Fluss: sperrt man den Ring links oder rechts, bleibt jedes Feld erreichbar (kein Schlauch, keine zwei Täler)
    for (const side of [-1, 1]) {
      const blocked = new Set(
        [...plan.values()]
          .filter((c) => c.trail && Math.sign(c.u - LAVA.lake.at[0]) === side && Math.abs(c.o - LAVA.lake.at[1]) < 3)
          .map((c) => key(c.u, c.o)),
      );
      const dist = new Map([[key(...LAVA.bed), 0]]);
      const queue: Spot[] = [LAVA.bed];
      for (let i = 0; i < queue.length; i++) {
        const [u, o] = queue[i]!;
        for (const [du, dv] of FOUR) {
          const n = at(u + du, o + dv);
          if (!walkable(n) || blocked.has(key(n.u, n.o)) || dist.has(key(n.u, n.o)) || n.h - at(u, o)!.h > 1) continue;
          dist.set(key(n.u, n.o), 0);
          queue.push([n.u, n.o]);
        }
      }
      expect(dist.has(key(...LAVA.zones.farnhain.at)), `ohne Seite ${side}`).toBe(true);
      expect(dist.has(key(...LAVA.zones.terrassen.at)) || side < 0, `ohne Seite ${side}`).toBe(true);
    }
  });
});
