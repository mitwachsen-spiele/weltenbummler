// Grundriss der Wald-Welt „Der Baumwald“ (#147, Aufgabe 1, Plan docs/games/waldwelt.md) ohne Welt: Der Grundriss
// (`waldPlan`) hängt nicht vom Seed ab, die Bäume eingeschlossen; darum prüfen diese Tests ihn einmal, schnell und
// vollständig: Größe mit den Bäumen, kurze Wege vom Bett, kein großer Umweg, der Bach berührt weder Rand noch Mitte,
// Stufen höchstens eins, Riesenbaum mit Hügel, Wurzeln und Wurzelbogen, Ringweg, Baumgruppen mit Abstand zum Weg. Die
// gebaute Welt über Seeds prüft mitwachsen-wald.test.ts, den Weg vom Gang zum Bett mitwachsen-wald-weg.test.ts.
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import { WALD, WALD_ROOM, type Spot } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { TREE_HULL } from '../../mitwachsen-tree-look';
import {
  archSpots,
  inShape,
  kneeSpots,
  onHill,
  onTrunk,
  pathAt,
  rootSpots,
  waldPlan,
  walkable,
  waterAt,
  zoneAt,
} from './mitwachsen-wald';

const key = (u: number, v: number) => `${u},${v}`;
const plan = waldPlan();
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
const MOUTH: Spot = [0, -WALD.shape.ry + 1];
/** Neben dem Bett (das Bett selbst ist fest, man legt sich hinein) */
const BED: Spot = [WALD.bed[0] + 1, WALD.bed[1]];
/** Neben dem Bett, wenn die Höhlung zur Mündung hin liegt (`WALD.bedTurned`; die Höhlung zeichnet erst der Bau) */
const BED_TURNED: Spot = [WALD.bedTurned[0] + 1, WALD.bedTurned[1]];

/** Schritte zu Fuß von `from` im Grundriss (eine Stufe hinauf, hinab immer) je Feld */
function steps(from: Spot): Map<string, number> {
  const dist = new Map([[key(...from), 0]]);
  const queue: Spot[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i]!;
    const here = at(u, v)!;
    for (const [du, dv] of FOUR) {
      const n = at(u + du, v + dv);
      if (!walkable(n) || dist.has(key(n.u, n.v)) || n.h - here.h > 1) continue;
      dist.set(key(n.u, n.v), dist.get(key(u, v))! + 1);
      queue.push([n.u, n.v]);
    }
  }
  return dist;
}

/** Das begehbare Feld am nächsten bei `p` (ein Ort, auf dessen Mitte ein Baum stehen kann) */
function nearest(p: Spot): Spot {
  const best = cells
    .filter(walkable)
    .reduce((a, c) => (Math.hypot(c.u - p[0], c.v - p[1]) < Math.hypot(a.u - p[0], a.v - p[1]) ? c : a));
  return [best.u, best.v];
}

const manhattan = (a: Spot, b: Spot) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const trees = cells.filter((c) => c.kind === 'tree');

describe('Wald-Welt, Grundriss: Platz, Größe und Wege', () => {
  it('Platz der Gegend `wald`: Fläche 35 × 36, Tannendickicht 3, Abstand 2; rückt neben den Gang und weicht selbst aus', () => {
    const wald = REGIONS.find((r) => r.id === 'wald');
    expect(wald?.room).toEqual(WALD_ROOM);
    expect(WALD_ROOM).toEqual({ rx: 38, ry: 39, gap: 2 });
    expect(wald?.aside).toBe(WALD.margin + 1); // ihr Boden beginnt hinter dem Dickicht
    expect(wald?.yields).toBe(true);
    expect(wald?.live).toBe('wald');
    // alles Begehbare liegt in der Fläche, ringsum nur Dickicht; der Grundriss bleibt in seinem Platz
    expect(cells.filter((c) => walkable(c) && !inShape(c.u, c.v))).toEqual([]);
    expect(cells.filter((c) => !inShape(c.u, c.v) && c.kind !== 'thicket')).toEqual([]);
    expect(Math.max(...cells.map((c) => Math.abs(c.u)))).toBeLessThanOrEqual(WALD_ROOM.rx);
    expect(Math.max(...cells.map((c) => Math.abs(c.v)))).toBeLessThanOrEqual(WALD_ROOM.ry);
    expect(walkable(at(...MOUTH))).toBe(true);
  });

  it('begehbar 3 400 bis 4 000 Felder, gezählt mit den Bäumen (Entwurf D und Frage 8)', () => {
    const floor = cells.filter(walkable).length;
    expect(floor).toBeGreaterThanOrEqual(3400); // gemessen 3 522 (Aufgabe 1), seit den begehbaren Wurzeln (Aufgabe 5) 3 527
    expect(floor).toBeLessThanOrEqual(4000);
  });

  it('alles Begehbare ist vom Bett und von der Mündung aus zu Fuß erreichbar, ohne Sackgasse', () => {
    const dist = steps(BED);
    expect(cells.filter((c) => walkable(c) && !dist.has(key(c.u, c.v)))).toEqual([]);
    expect(steps(MOUTH).size).toBe(dist.size);
    // jedes begehbare Feld hat mindestens zwei begehbare Nachbarn: keine Sackgasse, in der man umkehren muss
    const dead = cells.filter(
      (c) => walkable(c) && FOUR.filter(([du, dv]) => walkable(at(c.u + du, c.v + dv))).length < 2,
    );
    expect(dead.map((c) => key(c.u, c.v))).toEqual([]);
  });

  it('kurze Wege: kein Feld weiter als 80 Schritte vom Bett, das Bett höchstens 10 Schritte hinter der Mündung', () => {
    const dist = steps(BED);
    expect(Math.max(...dist.values())).toBeLessThanOrEqual(80); // gemessen 77 in Aufgabe 1 (ganz hinten am Kauzbaum), seit Aufgabe 5 75
    expect(Math.max(...steps(BED_TURNED).values())).toBeLessThanOrEqual(80); // gemessen 80
    expect(steps(MOUTH).get(key(...BED))).toBeLessThanOrEqual(10); // gemessen 8
    expect(steps(MOUTH).get(key(...BED_TURNED))).toBeLessThanOrEqual(10); // gemessen 9
  });

  it('kein großer Umweg (Schlauch-Test): Wege höchstens 1,5-mal so lang wie ohne Hindernis (Schritte über Eck)', () => {
    // vom Bett zu jedem Feld außerhalb des Hügels (gemessen 1,50 gleich hinter dem Stamm; am Hügel ist der Stamm mit seinen
    // Wurzeln das Hindernis), ab 10 Schritten Abstand
    const dist = steps(BED);
    const bad: string[] = [];
    for (const c of cells)
      if (walkable(c) && Math.hypot(c.u, c.v) > WALD.tree.hill + 2 && manhattan(BED, [c.u, c.v]) >= 10) {
        const n = dist.get(key(c.u, c.v))!;
        if (n > 1.5 * manhattan(BED, [c.u, c.v])) bad.push(`${c.u},${c.v}: ${n}`);
      }
    expect(bad).toEqual([]);
    // von Ort zu Ort: Bett, Mündung, die Gegenden, Station, Wurzelbogen, Quelle, Trittsteine, Damm, Teich, hinter dem Bach
    const places: Spot[] = [
      BED,
      MOUTH,
      ...Object.values(WALD.zones).map((z) => nearest(z.at)),
      [WALD.station.at[0], WALD.station.at[1] - WALD.station.r - 1],
      [WALD.tree.arch.from - 1, WALD.tree.arch.v + 1],
      nearest([WALD.brook.spring[0], WALD.brook.spring[1] + 1]),
      nearest([WALD.brook.path[2]![0], WALD.stones.v]),
      nearest([WALD.brook.path[4]![0], WALD.dam.v]),
      nearest([WALD.pond.at[0] - WALD.pond.rx - 2, WALD.pond.at[1]]),
      nearest([WALD.shape.rx - 4, 0]),
    ];
    const worst: string[] = [];
    for (const a of places) {
      const d = steps(a);
      for (const b of places) {
        const m = manhattan(a, b);
        if (m && d.get(key(...b))! > 1.5 * m) worst.push(`${key(...a)} → ${key(...b)}: ${d.get(key(...b))} / ${m}`);
      }
    }
    expect(worst).toEqual([]); // gemessen höchstens 1,33 (Kauzbaum ↔ Station, Damm ↔ Trittsteine)
  });

  it('Stufen höchstens eins: zwei benachbarte begehbare Felder trennt nie mehr als eine Stufe; Hügel eine Stufe hoch', () => {
    const bad: string[] = [];
    for (const c of cells)
      for (const [du, dv] of FOUR) {
        const n = at(c.u + du, c.v + dv);
        if (walkable(c) && walkable(n) && Math.abs(n.h - c.h) > 1) bad.push(key(c.u, c.v));
      }
    expect(bad).toEqual([]);
    expect(new Set(cells.filter(walkable).map((c) => c.h))).toEqual(new Set([WALD.floor, WALD.floor + 1]));
    const off = cells.filter((c) => walkable(c) && c.h !== (onHill(c.u, c.v) ? 2 : 1)).map((c) => key(c.u, c.v));
    expect(off).toEqual([]);
  });
});

describe('Wald-Welt, Grundriss: Riesenbaum, Ringweg und Gegenden', () => {
  it('der Riesenbaum: Stamm 6 × 6 in der Mitte auf dem Hügel, fest; Wurzeln begehbar, nur die Füße des Bogens fest; der Wurzelbogen drei Felder breit begehbar', () => {
    const trunk = cells.filter((c) => c.kind === 'trunk');
    expect(trunk).toHaveLength(WALD.tree.trunk ** 2);
    const bad: string[] = [];
    for (const c of trunk) if (!onTrunk(c.u, c.v) || !onHill(c.u, c.v)) bad.push(`Stamm ${key(c.u, c.v)}`);
    const knees = kneeSpots().map(([u, v]) => key(u, v));
    for (const [u, v] of rootSpots()) {
      const want = knees.includes(key(u, v)) ? 'knee' : 'root';
      if (at(u, v)?.kind !== want) bad.push(`Wurzel ${key(u, v)}`);
      if (want === 'root' && !walkable(at(u, v))) bad.push(`Wurzel nicht begehbar ${key(u, v)}`);
    }
    const arch = archSpots();
    expect(arch).toHaveLength(3);
    // der Bogen begehbar, quer durch ihn oben und unten auch
    for (const [u, v] of arch)
      if (at(u, v)?.kind !== 'arch' || !walkable(at(u, v + 1)) || !walkable(at(u, v - 1)))
        bad.push(`Bogen ${key(u, v)}`);
    expect(bad).toEqual([]);
    // links und rechts des Bogens seine Füße (fest)
    expect(at(arch[0]![0] + 1, arch[0]![1])?.kind).toBe('knee');
    expect(at(arch[2]![0] - 1, arch[2]![1])?.kind).toBe('knee');
    expect(walkable(at(arch[0]![0] + 1, arch[0]![1]))).toBe(false);
  });

  it('rund um den Stamm begehbar (Rückmeldung des Vaters vom 11.12.2026): jedes Feld am Stamm, ein Rundgang ohne Umweg über die Wurzeln, Stufen höchstens eins', () => {
    const half = WALD.tree.trunk / 2;
    // der Ring der Felder gleich am Stamm, auch über Eck, im Kreis gelaufen: jedes begehbar, jeder Schritt höchstens eine Stufe
    const loop: [number, number][] = [];
    for (let u = -half - 1; u <= half; u++) loop.push([u, -half - 1]);
    for (let v = -half; v <= half; v++) loop.push([half, v]);
    for (let u = half - 1; u >= -half - 1; u--) loop.push([u, half]);
    for (let v = half - 1; v >= -half; v--) loop.push([-half - 1, v]);
    const bad: string[] = [];
    loop.forEach(([u, v], i) => {
      const c = at(u, v);
      if (!walkable(c)) bad.push(`fest ${key(u, v)}`);
      const [nu, nv] = loop[(i + 1) % loop.length]!;
      const n = at(nu, nv);
      if (c && n && Math.abs(c.h - n.h) > 1) bad.push(`Stufe ${key(u, v)}`);
    });
    expect(bad).toEqual([]);
    // vom Fuß des Stamms vorn zu jedem Feld des Hügels: über die Wurzeln hinweg höchstens 8 Schritte Umweg (der Weg
    // um den Stamm herum); vorher führte er hinaus bis an die Enden der Wurzeln
    const from: Spot = [0, -half - 2];
    const far = steps(from);
    for (const c of cells.filter((c) => onHill(c.u, c.v) && walkable(c))) {
      const d = far.get(key(c.u, c.v));
      const line = manhattan(from, [c.u, c.v]);
      if (d === undefined || d > line + 8) bad.push(`Umweg ${key(c.u, c.v)}: ${d} statt ${line}`);
    }
    expect(bad).toEqual([]);
  });

  it('Station der Eichelgondel am Südfuß des Riesenbaums: eben, frei, auf dem Hügel, über 20 Felder vom Bett', () => {
    const { at: s, r } = WALD.station;
    const bad: string[] = [];
    for (let dv = -r; dv <= r; dv++)
      for (let du = -r; du <= r; du++) {
        const c = at(s[0] + du, s[1] + dv);
        if (!(c?.kind === 'floor' && c.keep && c.h === WALD.floor + 1)) bad.push(key(s[0] + du, s[1] + dv));
      }
    expect(bad).toEqual([]);
    for (const b of [WALD.bed, WALD.bedTurned]) expect(Math.hypot(s[0] - b[0], s[1] - b[1])).toBeGreaterThan(20);
  });

  it('Ringweg um den Hügel, geschlossen und drei Felder breit, nie auf Hügel oder Wasser', () => {
    // die Baumscheiben des Zahlenpfads liegen auf dem Ringweg (Aufgabe 5)
    const way = (c: { kind: string } | undefined) => c?.kind === 'path' || c?.kind === 'zahl';
    const ring = cells.filter((c) => way(c) && Math.abs(Math.hypot(c.u, c.v) - WALD.ring.r) <= 1.5);
    expect(ring.length).toBeGreaterThan(2 * Math.PI * WALD.ring.r * 2.5);
    const bad: string[] = [];
    for (let a = 0; a < 360; a += 2) {
      const [u, v] = [
        Math.round(WALD.ring.r * Math.cos((a * Math.PI) / 180)),
        Math.round(WALD.ring.r * Math.sin((a * Math.PI) / 180)),
      ];
      if (!way(at(u, v))) bad.push(`Lücke bei ${a}°`);
    }
    for (const c of cells.filter((c) => c.kind === 'path'))
      if (onHill(c.u, c.v) || waterAt(c.u, c.v)) bad.push(`Weg auf Hügel oder Wasser ${key(c.u, c.v)}`);
    expect(bad).toEqual([]);
    // der Waldweg führt von der Mündung an den Ring
    expect(pathAt(...WALD.arrival.from) && pathAt(...WALD.arrival.to)).toBe(true);
  });

  it('die Gegenden liegen in der Fläche: Blätterlichtung offen ohne Baum, Eichenhain und Tannenecke mit vielen Bäumen', () => {
    const outside = Object.entries(WALD.zones).filter(([id, z]) => !inShape(...z.at) || zoneAt(...z.at) !== id);
    expect(outside.map(([id]) => id)).toEqual([]);
    const inZone = (id: string) => trees.filter((c) => c.zone === id).length;
    expect(inZone('lichtung')).toBe(0);
    expect(inZone('eichenhain')).toBeGreaterThanOrEqual(8); // gemessen 12
    expect(inZone('tannenecke')).toBeGreaterThanOrEqual(8); // gemessen 14
    expect(at(...WALD.zones.kauzbaum.at)?.tree).toBe('oak'); // der Kauzbaum, alt und dick
    expect(at(...WALD.zones.tannenecke.at)?.tree).toBe('pine'); // die größte Tanne
  });

  it('das Zuhause hat Platz: rund um das Bett eben und frei auf dem Waldboden, so weit wie Wiese, Höhlung und Tröge', () => {
    const r = HOMES.wald.meadow + 0.5;
    expect(WALD.home).toBe(r);
    const bad: string[] = [];
    // an beiden Plätzen des Betts; an der Mündung (`bedTurned`) nur, was in der Fläche liegt (davor steht das Dickicht)
    for (const b of [WALD.bed, WALD.bedTurned])
      for (const c of cells)
        if (Math.hypot(c.u - b[0], c.v - b[1]) <= r && inShape(c.u, c.v))
          if (!(c.keep && c.h === WALD.floor && (c.kind === 'floor' || c.kind === 'path'))) bad.push(key(c.u, c.v));
    // `bed` ganz in der Fläche
    for (const c of cells)
      if (Math.hypot(c.u - WALD.bed[0], c.v - WALD.bed[1]) <= r && !inShape(c.u, c.v))
        bad.push(`Rand ${key(c.u, c.v)}`);
    // Höhlung samt Rinde und Tröge liegen in diesem Kreis, wie auch immer das Tor liegt
    const { shelter: s, food, water } = HOMES.wald;
    for (const [x, y] of [food, water, [s.x0 - 1, s.y0 - 1], [s.x1 + 1, s.y0 - 1]] as const)
      if (Math.hypot(x, y) > r) bad.push(`außerhalb ${x},${y}`);
    expect(bad).toEqual([]);
  });

  it('liegt die Höhlung zur Mündung hin (`bedTurned`), lehnt ihre Rinde am Dickicht und lässt den Waldweg frei', () => {
    // im Grundriss liegt die Höhlung dann vor dem Bett: Rückwand vier Reihen davor, Seiten vier Felder daneben
    const { shelter: s } = HOMES.wald;
    const [bu, bv] = WALD.bedTurned;
    const back = bv + (s.y0 - 1); // Norden der Karte ist dort vorn im Grundriss (`v` kleiner)
    expect(back).toBe(-WALD.shape.ry + 1); // die vorderste Reihe der Fläche, gleich am Dickicht
    // der Waldweg kommt quer über die drei Felder um die Mitte an; die Rinde bleibt links davon
    expect(bu + s.x1 + 1).toBeLessThan(-1);
  });
});

describe('Wald-Welt, Grundriss: der Bach teilt die Welt nicht', () => {
  const water = cells.filter((c) => c.kind === 'water' || c.kind === 'stone' || c.kind === 'dam');

  it('Bach und Teich liegen ganz im Osten außerhalb des Ringwegs; sie berühren weder den Rand noch die Mitte', () => {
    const bad: string[] = [];
    for (const c of water) {
      if (c.u <= WALD.ring.r) bad.push(`im Ring ${key(c.u, c.v)}`);
      if (Math.hypot(c.u, c.v) <= WALD.ring.r + WALD.ring.wide / 2 + 1) bad.push(`am Ringweg ${key(c.u, c.v)}`);
      // mindestens zwei Felder Boden bis zum Dickicht (Schachbrett)
      for (let dv = -2; dv <= 2; dv++)
        for (let du = -2; du <= 2; du++)
          if (at(c.u + du, c.v + dv)?.kind === 'thicket') bad.push(`am Rand ${key(c.u, c.v)}`);
    }
    expect([...new Set(bad)]).toEqual([]);
    expect(water.length).toBeGreaterThan(60); // gemessen 101: Bach etwa 22 Felder lang, dazu der Teich
  });

  it('Wasser eine Stufe tiefer, nie begehbar; Trittsteine und Biberdamm führen quer hinüber, auf Höhe des Bodens', () => {
    const bad = water.filter((c) => c.kind === 'water' && (c.h !== 0 || walkable(c))).map((c) => key(c.u, c.v));
    for (const kind of ['stone', 'dam'] as const) {
      const row = water.filter((c) => c.kind === kind);
      if (row.length < 2) bad.push(`${kind}: nur ${row.length}`);
      const v = row[0]?.v;
      if (!row.every((c) => c.v === v && c.h === WALD.floor && walkable(c))) bad.push(`${kind}: nicht eine Reihe`);
      // an beiden Enden Boden: links und rechts der Reihe
      const us = row.map((c) => c.u);
      if (v === undefined || !walkable(at(Math.min(...us) - 1, v)) || !walkable(at(Math.max(...us) + 1, v)))
        bad.push(`${kind}: ohne Boden an den Enden`);
    }
    expect(bad).toEqual([]);
  });

  it('um Quelle und Teich herum ist Boden: Der Weg hinter den Bach geht auch ohne Trittsteine und Damm', () => {
    const blocked = new Set(water.filter((c) => c.kind !== 'water').map((c) => key(c.u, c.v)));
    const dist = new Map([[key(...BED), 0]]);
    const queue: Spot[] = [BED];
    for (let i = 0; i < queue.length; i++) {
      const [u, v] = queue[i]!;
      for (const [du, dv] of FOUR) {
        const n = at(u + du, v + dv);
        if (!walkable(n) || blocked.has(key(n.u, n.v)) || dist.has(key(n.u, n.v)) || n.h - at(u, v)!.h > 1) continue;
        dist.set(key(n.u, n.v), 0);
        queue.push([n.u, n.v]);
      }
    }
    expect(cells.filter((c) => walkable(c) && !blocked.has(key(c.u, c.v)) && !dist.has(key(c.u, c.v)))).toEqual([]);
    expect(at(...WALD.brook.spring)?.kind).toBe('rock'); // der Moosfelsen an der Quelle
  });
});

describe('Wald-Welt, Grundriss: Bäume als Hauptdarsteller, aber nichts wird verdeckt', () => {
  it('80 bis 110 feine Bäume, nur Eiche, Birke, Tanne und Herbstbaum (nie der rote)', () => {
    expect(trees.length).toBeGreaterThanOrEqual(80); // gemessen 94
    expect(trees.length).toBeLessThanOrEqual(110);
    expect(new Set(trees.map((c) => c.tree))).toEqual(new Set(['oak', 'birch', 'pine', 'autumn']));
  });

  it('jeder Baum steht auf Waldboden, mindestens zwei Felder vom Weg, alle acht Nachbarn begehbar (kein Durchgang zu)', () => {
    const bad: string[] = [];
    for (const c of trees) {
      if (onHill(c.u, c.v) || c.zone === 'lichtung' || c.keep) bad.push(`Platz ${key(c.u, c.v)}`);
      if (EIGHT.some(([du, dv]) => !walkable(at(c.u + du, c.v + dv)))) bad.push(`Nachbar ${key(c.u, c.v)}`);
      for (let dv = -2; dv <= 2; dv++)
        for (let du = -2; du <= 2; du++) if (at(c.u + du, c.v + dv)?.kind === 'path') bad.push(`Weg ${key(c.u, c.v)}`);
    }
    expect(bad).toEqual([]);
  });

  it('keine Krone reicht über den Weg: Die Hülle jedes Baums (`TREE_HULL`) bleibt über Feldern ohne Weg', () => {
    const bad: string[] = [];
    // die Hülle liegt in Feldern der Karte (x quer, y nach vorn); der Weg muss in jeder Lage des Tors frei bleiben
    const turns = (du: number, dv: number) => [
      [du, dv],
      [dv, du],
      [-du, -dv],
      [-dv, -du],
    ];
    for (const c of trees) {
      const hull = TREE_HULL[c.tree!];
      const cover: number[][] = [];
      for (let du = Math.floor(hull.x[0]); du < Math.ceil(hull.x[1]); du++)
        for (let dv = Math.floor(hull.y[0]); dv < Math.ceil(hull.y[1]); dv++) cover.push(...turns(du, dv));
      if (cover.some(([a, b]) => at(c.u + a!, c.v + b!)?.kind === 'path')) bad.push(key(c.u, c.v));
    }
    expect(bad).toEqual([]);
  });
});
