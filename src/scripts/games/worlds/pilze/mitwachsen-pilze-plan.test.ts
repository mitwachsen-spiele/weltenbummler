// Grundriss des Pilzwalds (#298 PZ1, Plan docs/games/pilzwelt.md) ohne Welt: Der Grundriss (`pilzPlan`) hängt nicht vom
// Seed ab; darum prüfen diese Tests ihn einmal, schnell und vollständig: Größe (begehbar 3 000 bis 3 500 Felder), alles
// vom Bett aus zu Fuß erreichbar ohne Sackgasse, kein Feld weiter als 80 Schritte, das Bett gleich hinter der Mündung,
// eben (keine Stufe höher als eins; nur der Weltenpilz steigt, geprüft in mitwachsen-weltenpilz.test.ts), Vorplatz,
// Hauptweg und Ringweg um die Mitte, der Tauteich an einem Stück neben dem Ringweg, die Zonen und die Plätze der
// späteren Lieferungen. Die gebaute Welt über Seeds prüft mitwachsen-pilze.test.ts,
// den Weg vom Gang zum Bett mitwachsen-pilze-weg.test.ts. Muster: worlds/wasser/mitwachsen-wasser-plan.test.ts (#235 W1).
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import {
  PILZE,
  PILZE_ROOM,
  inPilzeRoom,
  inPilzwald,
  type PilzPlace,
  type Spot,
} from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import {
  antrittAt,
  inShape,
  insideRing,
  pilzPlan,
  walkable,
  weltenpilzAt,
  type PlanCell,
  type Zone,
} from './mitwachsen-pilze';

const key = (u: number, v: number) => `${u},${v}`;
const plan = pilzPlan();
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
const MOUTH: Spot = [0, PILZE.centre[1] - PILZE.shape.ry + 1];
/** Neben dem Bett (das Bett selbst ist fest, man legt sich hinein) */
const BED: Spot = [PILZE.bed[0] + 1, PILZE.bed[1]];

/**
 * Schritte zu Fuß von `from` im Grundriss je Feld, wie im Spiel: eine Stufe hinauf, eine hinab (mehr hinab hält die
 * Kante des Weltenpilzes auf, seit PZ5); `ok` sagt, wo man gehen darf
 */
function steps(from: Spot, ok: (c: PlanCell | undefined) => boolean = walkable): Map<string, number> {
  const dist = new Map([[key(...from), 0]]);
  const queue: Spot[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i]!;
    const here = at(u, v)!;
    for (const [du, dv] of FOUR) {
      const n = at(u + du, v + dv);
      if (!n || !ok(n) || dist.has(key(n.u, n.v)) || Math.abs(n.h - here.h) > 1) continue;
      dist.set(key(n.u, n.v), dist.get(key(u, v))! + 1);
      queue.push([n.u, n.v]);
    }
  }
  return dist;
}

const kind = (k: PlanCell['kind']) => cells.filter((c) => c.kind === k);
const zone = (z: Zone) => cells.filter((c) => c.zone === z);

describe('Pilzwald, Grundriss: Platz, Größe und Wege', () => {
  it('Platz der Gegend `pilze`: der Grundriss liegt ganz im Raum, alles Begehbare in der Fläche, ringsum Pilzwall', () => {
    expect(REGIONS.find((r) => r.id === 'pilze')?.room).toEqual(PILZE_ROOM);
    expect(cells.filter((c) => !inPilzwald(c.u, c.v) || !inPilzeRoom(c.u, c.v))).toEqual([]);
    expect(cells.filter((c) => c.kind !== 'rim' && !inShape(c.u, c.v))).toEqual([]);
    expect(walkable(at(...MOUTH))).toBe(true);
    // jedes Feld, auf dem man steht oder das Wasser ist, hat ringsum (auch schräg) ein Feld des Grundrisses: Die Welt
    // endet nirgends offen
    const open = cells.filter((c) => c.kind !== 'rim' && EIGHT.some(([du, dv]) => !at(c.u + du, c.v + dv)));
    expect(open).toEqual([]);
  });

  it('begehbar etwa wie die Wüste (3 000 bis 3 500 Felder), so viel, wie in 80 Schritten Platz hat', () => {
    const land = cells.filter(walkable).length;
    expect(land).toBeGreaterThanOrEqual(3300); // gemessen 3 432 (PZ1), 3 387 mit Riesenpilzen und Weltenpilz (PZ5); Konzept „3 000 bis 3 500“
    expect(land).toBeLessThanOrEqual(3500);
  });

  it('alles Begehbare ist vom Bett und von der Mündung aus zu Fuß erreichbar, ohne Sackgasse', () => {
    const dist = steps(BED);
    expect(cells.filter((c) => walkable(c) && !dist.has(key(c.u, c.v)))).toEqual([]);
    expect(steps(MOUTH).size).toBe(dist.size);
    // jedes begehbare Feld hat mindestens zwei begehbare Nachbarn: keine Sackgasse
    const dead = cells.filter(
      (c) => walkable(c) && FOUR.filter(([du, dv]) => walkable(at(c.u + du, c.v + dv))).length < 2,
    );
    expect(dead.map((c) => key(c.u, c.v))).toEqual([]);
  });

  // Wo man aufwacht, liegt im Grundriss je nach Lage des Gangs auf einer anderen Seite des Betts (das Zuhause liegt im
  // Raster der Karte): von jeder der vier Seiten höchstens 80 Schritte, mit Luft für die Stiele der Riesenpilze (PZ4)
  it('kurze Wege: kein Feld weiter als 78 Schritte vom Bett, von jeder Seite; das Bett höchstens 10 Schritte hinter der Mündung', () => {
    const sides = FOUR.map(([du, dv]) => Math.max(...steps([PILZE.bed[0] + du, PILZE.bed[1] + dv]).values()));
    expect(Math.max(...sides)).toBeLessThanOrEqual(78); // gemessen 78 (PZ1); Grenze des Konzepts 80
    expect(steps(MOUTH).get(key(...BED))).toBeLessThanOrEqual(10); // gemessen 9, neben das Bett
  });

  it('eben: Moos und Erdpfad auf einer Höhe (nur der Weltenpilz steigt), der Tauteich eine Stufe tiefer', () => {
    const flach = cells.filter((c) => c.kind === 'floor' || c.kind === 'path');
    expect(new Set(flach.map((c) => c.h))).toEqual(new Set([PILZE.floor]));
    expect(cells.filter((c) => walkable(c) && c.h !== PILZE.floor && c.zone !== 'mitte')).toEqual([]);
    expect(kind('water').every((c) => c.h === PILZE.floor - 1)).toBe(true);
  });
});

describe('Pilzwald, Grundriss: Vorplatz, Wege, Mitte und Tauteich', () => {
  it('der Hauptweg führt von der Mündung über den Vorplatz und den Ringweg bis an den Fuß des Weltenpilzes, zwei Felder breit', () => {
    const way = zone('weg').filter((c) => !antrittAt(c.u, c.v));
    expect(new Set(way.map((c) => c.u))).toEqual(new Set([PILZE.way.x0, PILZE.way.x1]));
    expect(PILZE.way.x1 - PILZE.way.x0).toBe(1);
    expect(way.every((c) => c.kind === 'path')).toBe(true);
    // auf dem Erdpfad allein von der Mündung zur Hutklappe am Fuß des Weltenpilzes und auf den Ringweg
    const onPath = steps(MOUTH, (c) => c?.kind === 'path');
    expect(onPath.has(key(0, PILZE.way.y1))).toBe(true);
    expect(zone('ring').every((c) => onPath.has(key(c.u, c.v)))).toBe(true);
    expect(at(0, PILZE.way.y1 + 1)?.place).toBe('hutklappe');
    expect(at(0, PILZE.way.y1 + 1)?.kind).toBe('floor');
    // die Hutklappe (Tür zum Lichternetz, X7) liegt am Fuß des Weltenpilzes in der Mitte, das Bett an der Mündung: zu
    // Fuß von neben dem Bett 30 Schritte, nicht etwa 15 wie in der Skizze (docs/games/pilzwelt.md, „Selbst entschieden“)
    expect(steps(BED).get(key(...PILZE.places.hutklappe.at))).toBe(30); // gemessen (PZ1)
  });

  it('der Ringweg ist ein geschlossener Ring aus Erdpfad um die Mitte: Wer von der Mitte zum Pilzwall läuft, kreuzt ihn', () => {
    const ring = zone('ring');
    expect(ring.length).toBeGreaterThan(200);
    expect(ring.every((c) => c.kind === 'path')).toBe(true);
    // ohne Ringweg und Hauptweg kommt man von der Mitte nicht nach draußen
    // (vom Moos westlich des Weltenpilzes aus: Die Hutklappe liegt seit #352 F3 zwischen dem Erdpfad des Antritts)
    const without = steps([-7, 2], (c) => c?.kind === 'floor');
    expect(without.size).toBeGreaterThan(50); // um den Fuß des Weltenpilzes
    expect(cells.filter((c) => c.zone === 'aussen' && without.has(key(c.u, c.v)))).toEqual([]);
    expect(cells.filter((c) => c.zone === 'vorplatz' && without.has(key(c.u, c.v)))).toEqual([]);
    // auf dem Ring selbst kommt man ganz herum: links und rechts der Mitte, ohne den Hauptweg
    const round = steps([ring[0]!.u, ring[0]!.v], (c) => c?.zone === 'ring');
    expect(round.size).toBe(ring.length);
  });

  it('Vorplatz: Bett, Schnirkels Halt und Klangstein liegen zwischen Mündung und Ringweg, das Bett links, der Halt rechts des Hauptwegs', () => {
    expect(at(...PILZE.bed)?.zone).toBe('vorplatz');
    expect(at(...PILZE.places.halt.at)?.zone).toBe('vorplatz');
    expect(at(...PILZE.gateStone)?.zone).toBe('vorplatz');
    expect(PILZE.bed[0]).toBeLessThan(PILZE.way.x0);
    expect(PILZE.places.halt.at[0]).toBeGreaterThan(PILZE.way.x1);
    expect(zone('vorplatz').length).toBeGreaterThan(300);
  });

  it('die Mitte: der Weltenpilz mit Hut und Rampe, ringsum Moos (Platz `mitte`; im Einzelnen mitwachsen-weltenpilz.test.ts)', () => {
    const pilz = [...kind('hut'), ...kind('rampe')];
    expect(pilz.length).toBeGreaterThanOrEqual(100);
    // ringsum Moos, nur am untersten Stück der Antritt aus Erdpfad (#352 F3)
    for (const c of pilz) {
      expect(c.place).toBe('mitte');
      for (const [du, dv] of EIGHT)
        if (!antrittAt(c.u + du, c.v + dv)) expect(at(c.u + du, c.v + dv)?.kind).toMatch(/floor|hut|rampe/);
    }
    expect(
      cells.filter((c) => c.place === 'mitte' && !antrittAt(c.u, c.v) && !['floor', 'hut', 'rampe'].includes(c.kind)),
    ).toEqual([]);
    expect(cells.filter((c) => c.place === 'mitte').every((c) => c.zone === 'mitte')).toBe(true);
  });

  it('der Antritt (#352 F3): Erdpfad vom Ende des Hauptwegs zu beiden Seiten um die Hutklappe bis an das unterste Stück der Rampe', () => {
    const antritt = PILZE.weltenpilz.antritt.map(([u, v]) => at(u, v)!);
    expect(antritt.every((c) => c.kind === 'path' && c.h === PILZE.floor)).toBe(true);
    // die Hutklappe selbst bleibt Moos (ihre zwei Felder legt der Bau fest)
    expect(at(...PILZE.places.hutklappe.at)?.kind).toBe('floor');
    // auf Erdpfad allein vom Ende des Hauptwegs bis an die Rampe: Er endet nicht mehr vor der Klappe im Moos
    const onPath = steps([PILZE.way.x0, PILZE.way.y1], (c) => c?.kind === 'path');
    const first = Math.min(...PILZE.weltenpilz.rampe.levels);
    const foot = PILZE.weltenpilz.antritt.filter(([u, v]) =>
      FOUR.some(([du, dv]) => weltenpilzAt(u + du, v + dv)?.h === first),
    );
    expect(foot.length).toBeGreaterThanOrEqual(4);
    expect(foot.every(([u, v]) => onPath.has(key(u, v)))).toBe(true);
    // zu beiden Seiten der Klappe
    expect(foot.some(([u]) => u < PILZE.way.x0) && foot.some(([u]) => u > PILZE.way.x1)).toBe(true);
    // eine Stufe hinauf aufs unterste Stück, von dort über die Rampe auf den Hut (nie mehr als eine Stufe)
    expect(first - PILZE.floor).toBe(1);
  });

  it('der Tauteich liegt an einem Stück außen gleich am Ringweg, ringsum Ufer; man kommt um ihn herum', () => {
    const water = kind('water');
    expect(water.length).toBeGreaterThan(100); // gemessen 119
    const seen = steps([water[0]!.u, water[0]!.v], (c) => c?.kind === 'water');
    expect(seen.size).toBe(water.length);
    expect(water.every((c) => !insideRing(c.u, c.v) && c.zone === 'aussen')).toBe(true);
    // am Ufer: Jedes Wasserfeld hat ringsum (auch schräg) nur Wasser oder Land, nie den Pilzwall
    expect(water.filter((c) => EIGHT.some(([du, dv]) => at(c.u + du, c.v + dv)?.kind === 'rim'))).toEqual([]);
    // der Ringweg führt am Ufer entlang: ein Feld des Rings liegt höchstens zwei Felder vom Wasser
    const near = zone('ring').filter((c) => water.some((w) => Math.abs(w.u - c.u) + Math.abs(w.v - c.v) <= 2));
    expect(near.length).toBeGreaterThan(5);
  });
});

describe('Pilzwald, Grundriss: Zuhause und Plätze der späteren Lieferungen', () => {
  // Das Zuhause liegt im Raster der Karte (`HOMES.pilze`), der Grundriss im Raster des Gangs: Je nachdem, wohin der Gang
  // zeigt, liegen Tröge und Schirmpilz anders im Grundriss (vier Richtungen, auch gespiegelt). Was fest steht oder wo man
  // aufwacht, liegt in jeder Lage auf dem Moos (nie auf dem Erdpfad, nie in der Mündung), dazu Platz für Stiel und Hut
  // des Schirmpilzes (PZ3)
  it('Zuhause: in jeder Lage des Gangs Bett, Tröge, Aufwachen und Schirmpilz auf dem Moos, nie auf dem Weg oder in der Mündung', () => {
    const { food, water, wake, shelter, shelterStem } = HOMES.pilze;
    const hat: Spot[] = [shelterStem];
    for (let x = shelter.x0; x <= shelter.x1; x++) for (let y = shelter.y0; y <= shelter.y1; y++) hat.push([x, y]);
    const turns: ((p: Spot) => Spot)[] = [1, -1].flatMap((a) =>
      [1, -1].flatMap((b) => [([x, y]: Spot): Spot => [a * x, b * y], ([x, y]: Spot): Spot => [a * y, b * x]]),
    );
    const bad: string[] = [];
    for (const turn of turns) {
      const off = (p: Spot): Spot => [PILZE.bed[0] + turn(p)[0], PILZE.bed[1] + turn(p)[1]];
      for (const [what, p] of [
        ['Bett', PILZE.bed],
        ['Trog', off(food)],
        ['Trog', off(water)],
        ...wake.map((w) => ['Aufwachen', off(w)] as const),
        ...hat.map((h) => ['Schirmpilz', off(h)] as const),
      ] as const) {
        if (at(...p)?.kind !== 'floor') bad.push(`${what} ${p.join(',')}: ${at(...p)?.kind}`);
        if (p[1] === MOUTH[1] && Math.abs(p[0] - MOUTH[0]) <= 2) bad.push(`${what} ${p.join(',')} in der Mündung`);
      }
    }
    expect(bad).toEqual([]);
    const home = cells.filter((c) => Math.hypot(c.u - PILZE.bed[0], c.v - PILZE.bed[1]) <= PILZE.home);
    expect(home.filter((c) => walkable(c) && !c.keep)).toEqual([]); // was davon begehbar ist, bleibt frei
    expect(at(...PILZE.gateStone)).toMatchObject({ kind: 'floor', keep: true });
    expect(Math.hypot(PILZE.gateStone[0] - PILZE.bed[0], PILZE.gateStone[1] - PILZE.bed[1])).toBeGreaterThan(
      PILZE.home + 0.5,
    );
  });

  it('die Plätze der späteren Lieferungen: ganz in der Fläche, Moos und Weg bleiben (in den Plätzen der Walderdbeeren dazu ihre Büsche), kein Wasser und kein Pilzwall; keiner überdeckt einen anderen', () => {
    const places = Object.entries(PILZE.places) as [PilzPlace, { at: Spot; r: number }][];
    for (const [
      p,
      {
        at: [pu, pv],
        r,
      },
    ] of places) {
      const own = cells.filter((c) => Math.hypot(c.u - pu, c.v - pv) < r);
      expect(own.length, p).toBeGreaterThan(0);
      expect(
        own.filter((c) => !(c.kind === 'beere' && p.startsWith('beeren')) && !walkable(c)),
        p,
      ).toEqual([]);
      expect(
        own.every((c) => c.place === p || (p === 'hutklappe' && c.place === 'mitte')),
        p,
      ).toBe(true);
    }
    // die Zonen: Hüpfhutwiese und Moospolster innen am Ring, Pustepilzhain und Tanzkreis außen; die Walderdbeeren auf dem
    // Vorplatz, nah am Bett (Skizze: „Tröge, Erdbeerbüsche“ am Pilzbett). Vorplatz ist alles Moos südlich des Ringwegs,
    // auch quer weit außen, nicht nur das Stück zwischen Mündung und Ring am Hauptweg
    const zoneOf = (p: PilzPlace) => at(...PILZE.places[p].at)?.zone;
    expect(['huepfhuete', 'moospolster'].map((p) => zoneOf(p as PilzPlace))).toEqual(['innen', 'innen']);
    expect(['pustepilze', 'tanzkreis', 'beerenwest', 'beerenost'].map((p) => zoneOf(p as PilzPlace))).toEqual([
      'aussen',
      'aussen',
      'vorplatz',
      'vorplatz',
    ]);
    // jede Zone hat Felder; zusammen mit Wasser, Stiel und Pilzwall ist jedes Feld genau einer zugeordnet
    for (const z of ['vorplatz', 'ring', 'weg', 'mitte', 'innen', 'aussen'] as const)
      expect(zone(z).length, z).toBeGreaterThan(0);
    expect(cells.filter((c) => c.kind !== 'rim' && !c.zone)).toEqual([]);
  });
});
