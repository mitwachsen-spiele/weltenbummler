// Grundriss der Lava-Welt (#96, Aufgabe 1, Plan docs/games/lavawelt.md) ohne Welt: Der Grundriss (`lavaPlan`) hängt
// nicht vom Seed ab, darum prüfen diese Tests ihn einmal, schnell und vollständig: Lava nie begehbar und eine Stufe
// tiefer hinter dem Krustensaum, Naht ohne Stufe über eins, Terrassen, Glutsee mit Insel, Glutfluss ohne Berührung mit
// dem See, Brücken, freier Ring des Stapftopfs, Plätze für Drehkran und Glutballon, Erreichbarkeit zu Fuß. Die gebaute
// Welt über Seeds prüft mitwachsen-lava.test.ts.
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_ROOM, type Spot, type ZoneId } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { bridgeBand, inShape, lanePath, lavaAt, lavaPlan, onIsland, zoneAt, type PlanCell } from './mitwachsen-lava';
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
const walkable = (c: PlanCell | undefined): c is PlanCell =>
  !!c && (c.kind === 'floor' || c.kind === 'crust' || c.kind === 'deck');
/** Die Mündung des Gangs: dort beginnt die Fläche */
const MOUTH: Spot = [0, 1];

/** Schritte zu Fuß von `from` im Grundriss (eine Stufe hinauf, hinab immer); `skip`: Felder, die fehlen */
function walk(from: Spot, skip: (c: PlanCell) => boolean = () => false): Set<string> {
  const seen = new Set([key(...from)]);
  const queue: Spot[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, o] = queue[i]!;
    const here = at(u, o)!;
    for (const [du, dv] of FOUR) {
      const n = at(u + du, o + dv);
      if (!walkable(n) || skip(n) || seen.has(key(n.u, n.o)) || n.h - here.h > 1) continue;
      seen.add(key(n.u, n.o));
      queue.push([n.u, n.o]);
    }
  }
  return seen;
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
  it('Platz der Gegend `lava` (Aufgabe 15, vorher 24 × 36 wie in Aufgabe 0 gemessen): Fläche 29 × 90, Klippen 5, Abstand 2', () => {
    expect(REGIONS.find((r) => r.id === 'lava')?.room).toEqual(LAVA_ROOM);
    expect(LAVA_ROOM).toEqual({ rx: 34, ry: 95, gap: 2 });
    // darf neben den Gang rücken (Aufgabe 15, wie die Wolkenwelt): ihr Boden beginnt hinter dem Rand der Klippen
    expect(REGIONS.find((r) => r.id === 'lava')?.aside).toBe(LAVA.margin + 1);
    // alles Begehbare liegt in der Fläche, ringsum Klippen
    const outside = [...plan.values()].filter((c) => walkable(c) && !inShape(c.u, c.o));
    expect(outside).toEqual([]);
    const cliffs = [...plan.values()].filter((c) => c.kind === 'cliff');
    expect(cliffs.every((c) => !inShape(c.u, c.o) && c.h >= 4)).toBe(true);
    expect(at(...MOUTH)?.kind).toBe('floor');
  });

  it('jede Gegend liegt in der Fläche, ihre Mitte auf Boden; das Bett im Dampftal', () => {
    for (const [id, z] of Object.entries(LAVA.zones)) {
      expect(inShape(...z.at), id).toBe(true);
      expect(at(...z.at)?.kind, id).toBe('floor');
      expect(zoneAt(...z.at)).toBe(id);
    }
    expect(zoneAt(...LAVA.bed)).toBe('dampftal');
  });

  it('größer (Aufgabe 15): dreimal so viel begehbarer Boden wie vorher', () => {
    // gemessen 7 620 begehbare Felder (vorher 2 539 mit 24 × 36 Halbachsen); das Gletschertal hat 44 × 80 Halbachsen
    const floor = [...plan.values()].filter(walkable).length;
    expect(floor).toBeGreaterThan(7000);
  });

  it('das Bett liegt nah an der Mündung (Aufgabe 15): höchstens 7 Schritte, See und Sehenswürdigkeiten weiter hinten', () => {
    // Schritte zu Fuß von der Mündung zum Bett, Feld für Feld gezählt
    const dist = new Map([[key(...MOUTH), 0]]);
    const queue: Spot[] = [MOUTH];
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
    const bed = dist.get(key(...LAVA.bed));
    expect(bed).toBeLessThanOrEqual(7);
    const far = (p: Spot) => dist.get(key(...p)) ?? Infinity;
    expect(far(LAVA.lane.start)).toBeGreaterThan(bed! + 20);
    expect(far(LAVA.crane.halt)).toBeGreaterThan(bed! + 30);
    expect(far(LAVA.zones.terrassen.at)).toBeGreaterThan(bed! + 40);
    expect(far(LAVA.zones.saeulen.at)).toBeGreaterThan(bed! + 40);
  });
});

describe('Lava-Welt, Grundriss: Lava nie begehbar, eine Stufe tiefer hinter dem Krustensaum', () => {
  it('Lava liegt auf Höhe 0; jedes Feld daneben (auch schräg) ist Saum, Brückenboden, Geländer oder Klippe auf Höhe 1', () => {
    const bad: string[] = [];
    for (const c of plan.values()) {
      if (c.kind !== 'lava') continue;
      if (c.h !== 0 || c.ground !== 'lava') bad.push(`Lava ${key(c.u, c.o)} auf ${c.h}`);
      for (const [du, dv] of EIGHT) {
        const n = at(c.u + du, c.o + dv);
        if (!n || n.kind === 'lava' || n.kind === 'cliff') continue;
        if (n.kind === 'floor') bad.push(`Boden ohne Saum ${key(n.u, n.o)}`);
        if (n.h !== LAVA.floor) bad.push(`neben Lava ${key(n.u, n.o)} auf ${n.h}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('der Krustensaum ist ein Feld breit: Jedes Saumfeld grenzt an Lava, ist Basalt, eben auf Höhe 1', () => {
    const crust = [...plan.values()].filter((c) => c.kind === 'crust');
    expect(crust.length).toBeGreaterThan(80);
    const bad = crust.filter(
      (c) =>
        c.ground !== 'basalt' ||
        c.h !== LAVA.floor ||
        !EIGHT.some(([du, dv]) => at(c.u + du, c.o + dv)?.kind === 'lava'),
    );
    expect(bad).toEqual([]);
  });

  it('geschlossen: Kein Feld Lava und kein begehbares Feld grenzt an etwas außerhalb des Grundrisses', () => {
    const open = [...plan.values()]
      .filter((c) => c.kind === 'lava' || walkable(c))
      .flatMap((c) => (FOUR.some(([du, dv]) => !at(c.u + du, c.o + dv)) ? [`${c.kind} ${key(c.u, c.o)}`] : []));
    expect(open).toEqual([]);
  });

  it('der Glutfluss kommt aus einer Kerbe der oberen Klippe: dahinter mindestens zwei Reihen Klippe bis zum Rand', () => {
    const notch = [...plan.values()].filter((c) => c.kind === 'lava' && !inShape(c.u, c.o));
    expect(notch.length).toBeGreaterThan(0); // der Lavafall reicht in die Klippe
    const bad = notch.flatMap((c) => {
      // vom Tor weg hinter der letzten Lava der Spalte liegen noch zwei Reihen Klippe
      let d = 1;
      while (at(c.u, c.o + d)?.kind === 'lava') d++;
      const behind = [at(c.u, c.o + d), at(c.u, c.o + d + 1)];
      return behind.every((n) => n?.kind === 'cliff') ? [] : [key(c.u, c.o)];
    });
    expect(bad).toEqual([]);
  });

  it('Naht: zwei benachbarte begehbare Felder trennt nie mehr als eine Stufe (`seamFaults`)', () => {
    expect(seamFaults()).toEqual([]);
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
        .filter((c) => c.kind === 'floor' && edge(c) <= -MIX / 2)
        .every((c) => c.ground === 'ochre'),
    ).toBe(true);
    expect(zoneCells('bucht').every((c) => c.h === 1 && (c.ground === 'basalt' || edge(c) > -MIX / 2))).toBe(true);
  });

  it('an der Grenze des Dampftals mischen sich Bernstein und Basalt, innen mehr Bernstein (#125, keine gerade Kante)', () => {
    const z = LAVA.zones.dampftal;
    const band = [...plan.values()].filter((c) => {
      const d = Math.hypot(c.u - z.at[0], c.o - z.at[1]) - z.r;
      return c.kind === 'floor' && !c.zone?.match(/terrassen|saeulen/) && Math.abs(d) < MIX / 2;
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

  it('Basaltbrocken an der Glutpfütze und den Glutteichen: fest gesetzt, hinter dem Saum, nie auf einem Weg (#125)', () => {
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

  it('Glutsee etwa 14 × 12 mit der Muschelinsel in der Mitte (begehbar, ihr Rand ist Saum)', () => {
    const lake = [...plan.values()].filter(
      (c) =>
        c.kind !== 'cliff' &&
        Math.hypot((c.u - LAVA.lake.at[0]) / LAVA.lake.rx, (c.o - LAVA.lake.at[1]) / LAVA.lake.ry) < 1,
    );
    const us = lake.map((c) => c.u);
    const os = lake.map((c) => c.o);
    expect(Math.max(...us) - Math.min(...us) + 1).toBe(13);
    expect(Math.max(...os) - Math.min(...os) + 1).toBe(11);
    const island = [...plan.values()].filter((c) => onIsland(c.u, c.o));
    expect(island.length).toBeGreaterThanOrEqual(20);
    // begehbar auf Höhe 1, ihr Rand ist Saum
    expect(island.every((c) => walkable(c) && c.h === 1)).toBe(true);
    expect(island.filter((c) => c.kind === 'crust').length).toBeGreaterThanOrEqual(8);
  });

  it('Glutfluss gut 3 Felder breit, endet in der Glutpfütze und berührt den See nie (Platz für den Ring)', () => {
    const river = [...plan.values()].filter((c) => {
      const inLake = Math.hypot((c.u - LAVA.lake.at[0]) / LAVA.lake.rx, (c.o - LAVA.lake.at[1]) / LAVA.lake.ry) < 1;
      return lavaAt(c.u, c.o) && !inLake;
    });
    const lake = [...plan.values()].filter((c) => lavaAt(c.u, c.o) && !river.includes(c));
    let gap = Infinity;
    for (const a of river) for (const b of lake) gap = Math.min(gap, Math.hypot(a.u - b.u, a.o - b.o));
    expect(gap).toBeGreaterThan(5);
    // Breite quer zur Strecke: in jeder Reihe des geraden Stücks zwischen Terrassenberg und Säulenfeld 3 oder 4 Felder Lava
    for (let o = 108; o <= 122; o++) {
      const row = [...plan.values()].filter((c) => c.o === o && lavaAt(c.u, c.o) && c.u > -8 && c.u < 3);
      expect(row.length, `Reihe ${o}`).toBeGreaterThanOrEqual(3);
      expect(row.length, `Reihe ${o}`).toBeLessThanOrEqual(5);
    }
  });

  it('Glutteiche (Aufgabe 15): drei runde Teiche mit Saum in den weiten Ebenen, fern von See, Fluss, Ring und Gegenden', () => {
    const ring = lanePath();
    const near = (c: PlanCell, d: number) => (p: Spot) => Math.hypot(c.u - p[0], c.o - p[1]) < d;
    const faults: string[] = [];
    for (const p of LAVA.ponds) {
      const cells = [...plan.values()].filter((c) => Math.hypot(c.u - p.at[0], c.o - p.at[1]) < p.r);
      if (!cells.every((c) => c.kind === 'lava' && c.h === 0)) faults.push(`${key(...p.at)}: nicht ganz Lava`);
      if (cells.length < 20) faults.push(`${key(...p.at)}: zu klein (${cells.length})`);
      // ringsum Saum, dahinter freier Boden: kein Feld des Teichs nahe See, Fluss, Ring oder einer Gegend
      for (const c of cells) {
        if (Math.hypot((c.u - LAVA.lake.at[0]) / LAVA.lake.rx, (c.o - LAVA.lake.at[1]) / LAVA.lake.ry) < 2)
          faults.push(`${key(...p.at)}: am See`);
        if (LAVA.river.path.some(near(c, 8))) faults.push(`${key(...p.at)}: am Fluss`);
        if (ring.some(near(c, 5))) faults.push(`${key(...p.at)}: am Ring`);
        if (zoneAt(c.u, c.o)) faults.push(`${key(...p.at)}: in einer Gegend`);
      }
      // ein Feld außerhalb des Saums ist in jeder Richtung begehbar
      for (const [du, dv] of FOUR) {
        const rim = at(Math.round(p.at[0] + du * (p.r + 1)), Math.round(p.at[1] + dv * (p.r + 1)));
        if (!walkable(rim)) faults.push(`${key(...p.at)}: Rand nicht begehbar`);
      }
    }
    expect([...new Set(faults)]).toEqual([]);
  });
});

describe('Lava-Welt, Grundriss: Brücken', () => {
  it('drei Basaltbrücken mit fester Kennung: 3 Felder breit auf Höhe 1, Geländerknubbel außen daneben', () => {
    expect(LAVA.bridges.map((b) => b.id)).toEqual(['a', 'b', 'c']);
    LAVA.bridges.forEach((b, i) => {
      const deck = [...plan.values()].filter((c) => c.kind === 'deck' && c.note === i);
      const knobs = [...plan.values()].filter((c) => c.kind === 'knob' && c.note === i);
      expect(deck.length, b.id).toBeGreaterThanOrEqual(9);
      expect(knobs.length, b.id).toBeGreaterThanOrEqual(4);
      expect(deck.every((c) => c.h === 1 && c.ground === 'basalt')).toBe(true);
      // der Boden liegt im Band, die Knubbel ein Feld außen
      const band = new Map(bridgeBand(b).map((c) => [key(c.u, c.o), Math.abs(c.s)]));
      expect(deck.every((c) => band.get(key(c.u, c.o))! <= 1.5)).toBe(true);
      expect(knobs.every((c) => band.get(key(c.u, c.o))! > 1.5)).toBe(true);
      // beide Enden auf Boden, der nicht Lava ist
      expect([b.from, b.to].every((p) => walkable(at(...p)))).toBe(true);
    });
  });

  it('jede Brücke führt über Lava: ohne ihren Boden kommt man vom Kopf nicht geradeaus ans andere Ende', () => {
    for (const [i, b] of LAVA.bridges.entries()) {
      const over = walk(b.from).has(key(...b.to));
      const without = walk(b.from, (c) => c.kind === 'deck' && c.note === i);
      expect(over, b.id).toBe(true);
      if (b.id === 'a') expect(without.has(key(...b.to)), b.id).toBe(false); // die Insel nur über A
    }
  });
});

describe('Lava-Welt, Grundriss: Ring des Stapftopfs, Drehkran, Glutballon', () => {
  const ring = lanePath();

  it('der Ring ist geschlossen, jedes Feld neben dem vorigen, 76 Felder (Schritt für Schritt gezählt), beginnt beim Dampftal', () => {
    expect(ring.length).toBe(76);
    const bad = ring.filter((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1;
    });
    expect(bad).toEqual([]);
    expect(new Set(ring.map((p) => key(...p))).size).toBe(ring.length);
    const [su, so] = ring[0]!;
    expect(Math.hypot(su - LAVA.lane.start[0], so - LAVA.lane.start[1])).toBeLessThanOrEqual(1);
  });

  it('Ring frei: auf Basaltboden außerhalb des Saums, eben auf Höhe 1, nie auf oder neben Lava, Brücke oder Knubbel', () => {
    const bad: string[] = [];
    ring.forEach(([u, o], i) => {
      const c = at(u, o);
      if (c?.kind !== 'floor' || c.h !== 1 || c.lane !== i || !c.keep) bad.push(`${key(u, o)}: ${c?.kind} ${c?.h}`);
      for (const [du, dv] of EIGHT) {
        const n = at(u + du, o + dv);
        if (!walkable(n) || n.kind === 'deck' || n.h !== 1) bad.push(`neben ${key(u, o)}: ${n?.kind}`);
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

  it('Drehkran am Ostufer außerhalb des Rings, sein Arm reicht über den See; Ballon-Halt in der Bucht; beide eben und frei', () => {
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
    const toLake = Math.hypot(crane.at[0] - LAVA.lake.at[0], crane.at[1] - LAVA.lake.at[1]);
    expect(crane.arm).toBeGreaterThanOrEqual(toLake); // der Topf schwebt bis über die Mitte des Sees
    expect(Math.min(...ring.map(([u, o]) => Math.hypot(u - crane.at[0], o - crane.at[1])))).toBeGreaterThan(2);
    expect(zoneAt(...balloon.at) ?? 'bucht').toBe('bucht');
    expect(Math.hypot(balloon.at[0] - LAVA.zones.bucht.at[0], balloon.at[1] - LAVA.zones.bucht.at[1])).toBeLessThan(
      LAVA.zones.bucht.r + 1,
    );
  });
});

describe('Lava-Welt, Grundriss: zu Fuß erreichbar', () => {
  const places: [string, Spot][] = [
    ['Bucht', LAVA.zones.bucht.at],
    ['Bett', LAVA.bed],
    ['Insel', LAVA.lake.at],
    ['Gipfel', LAVA.zones.terrassen.at],
    ['Säulenfeld', LAVA.zones.saeulen.at],
    ['Drehkran', LAVA.crane.at],
    ['Ballon', LAVA.balloon.at],
    ['Ring', LAVA.lane.start],
  ];

  it('von der Mündung und vom Bett aus: jede Gegend, jeder Platz, jedes begehbare Feld', () => {
    for (const from of [MOUTH, LAVA.bed]) {
      const reach = walk(from);
      expect(places.filter(([, p]) => !reach.has(key(...p))).map(([n]) => n)).toEqual([]);
      const lost = [...plan.values()].filter((c) => walkable(c) && !reach.has(key(c.u, c.o)));
      expect(lost.map((c) => key(c.u, c.o))).toEqual([]);
    }
  });

  it('die Erreichbarkeit hängt an keiner Brücke außer A zur Insel: Terrassenberg und Säulenfeld auch zu Fuß', () => {
    const reach = walk(LAVA.bed, (c) => c.kind === 'deck');
    expect(places.filter(([, p]) => !reach.has(key(...p))).map(([n]) => n)).toEqual(['Insel']);
  });
});
