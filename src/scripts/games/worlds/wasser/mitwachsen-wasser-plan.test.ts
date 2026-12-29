// Grundriss der Wasserwelt (#235 W1, Plan docs/games/wasserwelt.md) ohne Welt: Der Grundriss (`wasserPlan`) hängt nicht
// vom Seed ab; darum prüfen diese Tests ihn einmal, schnell und vollständig: Größe und See (etwa ein Drittel), alles vom
// Bett aus zu Fuß erreichbar ohne Sackgasse, kein Feld weiter als 80 Schritte, das Bett gleich hinter der Mündung, die
// Insel nur über die Plankenbrücke, Stege zwei Felder breit über dem Wasser mit Halten an ihren Enden, der See an einem
// Stück bis an die Klippe, die Orte für spätere Lieferungen, und die freie Fläche für unter Wasser bleibt ohne Feld des
// Grundrisses. Die gebaute Welt über Seeds prüft mitwachsen-wasser.test.ts, den Weg vom Gang zum Bett
// mitwachsen-wasser-weg.test.ts. Muster: worlds/sand/mitwachsen-sand-plan.test.ts (#217 Aufgabe 2).
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import {
  WASSER,
  WASSER_ROOM,
  inBlock,
  inWasserRoom,
  inWasserwelt,
  type Spot,
  type WasserPlace,
} from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { STEGS, houseOf, inShape, islandAt, liftOf, wasserPlan, walkable, type PlanCell } from './mitwachsen-wasser';

const key = (u: number, v: number) => `${u},${v}`;
const plan = wasserPlan();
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
const MOUTH: Spot = [0, WASSER.centre[1] - WASSER.shape.ry + 1];
/** Neben dem Bett (das Bett selbst ist fest, man legt sich hinein) */
const BED: Spot = [WASSER.bed[0] + 1, WASSER.bed[1]];

/** Schritte zu Fuß von `from` im Grundriss (eine Stufe hinauf, hinab immer) je Feld; `ok` sagt, wo man gehen darf */
function steps(from: Spot, ok: (c: PlanCell | undefined) => boolean = walkable): Map<string, number> {
  const dist = new Map([[key(...from), 0]]);
  const queue: Spot[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i]!;
    const here = at(u, v)!;
    for (const [du, dv] of FOUR) {
      const n = at(u + du, v + dv);
      if (!n || !ok(n) || dist.has(key(n.u, n.v)) || n.h - here.h > 1) continue;
      dist.set(key(n.u, n.v), dist.get(key(u, v))! + 1);
      queue.push([n.u, n.v]);
    }
  }
  return dist;
}

const kind = (k: PlanCell['kind']) => cells.filter((c) => c.kind === k);

describe('Wasserwelt, Grundriss: Platz, Größe und Wege', () => {
  it('Platz der Gegend `wasser`: der Grundriss liegt ganz im Raum, alles Begehbare in der Fläche, ringsum Riff', () => {
    expect(REGIONS.find((r) => r.id === 'wasser')?.room).toEqual(WASSER_ROOM);
    expect(cells.filter((c) => !inWasserwelt(c.u, c.v))).toEqual([]);
    expect(cells.filter((c) => c.kind !== 'rim' && !inShape(c.u, c.v))).toEqual([]);
    expect(walkable(at(...MOUTH))).toBe(true);
    // jedes Feld, auf dem man steht oder das Wasser ist, hat ringsum (auch schräg) ein Feld des Grundrisses: Die Welt
    // endet nirgends offen
    const open = cells.filter((c) => c.kind !== 'rim' && EIGHT.some(([du, dv]) => !at(c.u + du, c.v + dv)));
    expect(open).toEqual([]);
  });

  it('Land etwa wie in der Wüste, so viel, wie in 80 Schritten Platz hat; etwa ein Drittel der Fläche ist See', () => {
    const land = cells.filter(walkable).length;
    expect(land).toBeGreaterThanOrEqual(2700); // gemessen 2 713 (W1); Konzept „etwa 3 000 bis 3 500“, Grenze 80 Schritte
    expect(land).toBeLessThanOrEqual(3500);
    const water = kind('water').length;
    const area = cells.filter((c) => c.kind !== 'rim').length;
    expect(water / area).toBeGreaterThanOrEqual(0.3); // gemessen 0,35
    expect(water / area).toBeLessThanOrEqual(0.4);
  });

  it('alles Begehbare ist vom Bett und von der Mündung aus zu Fuß erreichbar, ohne Sackgasse', () => {
    const dist = steps(BED);
    expect(cells.filter((c) => walkable(c) && !dist.has(key(c.u, c.v)))).toEqual([]);
    expect(steps(MOUTH).size).toBe(dist.size);
    // jedes begehbare Feld hat mindestens zwei begehbare Nachbarn: keine Sackgasse, auch nicht am Ende eines Stegs
    const dead = cells.filter(
      (c) => walkable(c) && FOUR.filter(([du, dv]) => walkable(at(c.u + du, c.v + dv))).length < 2,
    );
    expect(dead.map((c) => key(c.u, c.v))).toEqual([]);
  });

  // Wo man aufwacht, liegt im Grundriss je nach Lage des Gangs auf einer anderen Seite des Betts (das Zuhause liegt im
  // Raster der Karte): von jeder der vier Seiten höchstens 80 Schritte. Das hält das Bett, wo es ist: Eine Reihe näher an
  // der Mündung wären es 81 (#235 W1 Review, docs/games/wasserwelt.md)
  it('kurze Wege: kein Feld weiter als 80 Schritte vom Bett, von jeder Seite; das Bett höchstens 10 Schritte hinter der Mündung', () => {
    const sides = FOUR.map(([du, dv]) => Math.max(...steps([WASSER.bed[0] + du, WASSER.bed[1] + dv]).values()));
    expect(Math.max(...sides)).toBeLessThanOrEqual(80); // gemessen 80 (W1; von der Seite rechts des Betts 79)
    expect(steps(MOUTH).get(key(...BED))).toBeLessThanOrEqual(10); // gemessen 10
  });

  // #336 R3a: nur der Bogen der Brücke liegt eine Stufe höher (darunter fährt das Tretboot hindurch), man geht hinauf
  it('eben: Land, Stege und Brücke auf einer Höhe (der Bogen eine Stufe höher), das Wasser eine Stufe tiefer', () => {
    expect(new Set(cells.filter((c) => walkable(c) && !c.arch).map((c) => c.h))).toEqual(new Set([WASSER.floor]));
    const arch = cells.filter((c) => c.arch);
    expect(arch.map((c) => c.kind)).toEqual(arch.map(() => 'bridge'));
    expect(arch.map((c) => c.h)).toEqual(arch.map(() => WASSER.floor + 1));
    expect(arch).toHaveLength(4);
    expect(kind('water').every((c) => c.h === 0)).toBe(true);
  });
});

describe('Wasserwelt, Grundriss: See, Insel, Brücke und Stege', () => {
  it('der See liegt an einem Stück, reicht im Norden an die Klippe und hat die Bucht vor dem Pfahlhaus', () => {
    const water = kind('water');
    const seen = steps([water[0]!.u, water[0]!.v], (c) => c?.kind === 'water');
    expect(seen.size).toBe(water.length); // Brücke und Stege teilen den See nicht: Das Boot (W8) kommt überall hin
    const north = Math.max(...water.map((c) => c.v));
    const top = water.filter((c) => c.v === north);
    expect(top.some((c) => at(c.u, c.v + 1)?.kind === 'rim')).toBe(true); // hier fällt später der Wasserfall
    expect(water.some((c) => inBlock({ x0: 4, y0: -54, x1: 10, y1: -48 }, c.u, c.v))).toBe(true); // die Bucht
  });

  it('die Insel erreicht man zu Fuß nur über die Plankenbrücke; sie ist zwei Felder breit und liegt nur über dem Wasser', () => {
    const isle = cells.filter((c) => walkable(c) && islandAt(c.u, c.v) && c.kind === 'floor');
    expect(isle.length).toBeGreaterThan(100);
    const all = steps(BED);
    expect(isle.every((c) => all.has(key(c.u, c.v)))).toBe(true);
    const without = steps(BED, (c) => walkable(c) && c.kind !== 'bridge');
    expect(isle.filter((c) => without.has(key(c.u, c.v)))).toEqual([]);
    const bridge = kind('bridge');
    expect(new Set(bridge.map((c) => c.u))).toEqual(new Set([WASSER.bridge.x0, WASSER.bridge.x1]));
    expect(bridge.length).toBeGreaterThanOrEqual(2 * 8); // gemessen 2 × 11 Planken über dem See
    // der Sockel des Leuchtturms steht auf der Insel, ringsum Land
    for (const c of kind('tower'))
      for (const [du, dv] of EIGHT) expect(at(c.u + du, c.v + dv)?.kind).toMatch(/floor|tower/);
  });

  it('jeder Steg ist zwei Felder breit, liegt über dem Wasser und beginnt am Land; an seinem Ende ist ringsum Wasser', () => {
    for (const steg of STEGS) {
      const own = cells.filter((c) => c.steg === steg);
      const { x0, y0, x1, y1 } = WASSER.stegs[steg];
      const across = x1 - x0 < y1 - y0 ? (c: PlanCell) => c.u : (c: PlanCell) => c.v;
      expect(new Set(own.map(across)).size, steg).toBe(2);
      expect(own.length, steg).toBeGreaterThanOrEqual(2 * 4);
      expect(
        own.some((c) => FOUR.some(([du, dv]) => at(c.u + du, c.v + dv)?.kind === 'floor')),
        steg,
      ).toBe(true);
      // das freie Ende: ein Feld weiter ist Wasser (hier legt das Glasbodenboot an, W8; dort steigt man nie ins Wasser aus)
      const ends = own.filter((c) => FOUR.filter(([du, dv]) => at(c.u + du, c.v + dv)?.kind === 'water').length >= 2);
      expect(ends.length, steg).toBeGreaterThanOrEqual(2);
    }
  });

  it('die drei Halte des Glasbodenboots an den Stegenden liegen mindestens 8 Felder auseinander, die Brücke im Westen der Insel, der Möwenfelsen im Osten', () => {
    const tip = (steg: 'lang' | 'insel' | 'bucht'): Spot => {
      const { x0, y0, x1, y1 } = WASSER.stegs[steg];
      const own = cells.filter((c) => c.steg === steg);
      return x1 - x0 < y1 - y0
        ? [x0, Math.max(...own.map((c) => c.v))]
        : [steg === 'insel' ? Math.max(...own.map((c) => c.u)) : Math.min(...own.map((c) => c.u)), y0];
    };
    const halts = (['lang', 'insel', 'bucht'] as const).map(tip);
    for (const a of halts)
      for (const b of halts) if (a !== b) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThanOrEqual(8);
    expect(WASSER.bridge.x1).toBeLessThan(WASSER.island.at[0]);
    expect(WASSER.places.moewenfelsen.at[0]).toBeGreaterThan(WASSER.island.at[0] + WASSER.island.r);
  });
});

describe('Wasserwelt, Grundriss: Bett, Orte und freie Fläche', () => {
  // Das Zuhause liegt im Raster der Karte (`HOMES.wasser`), der Grundriss im Raster des Gangs: Je nachdem, wohin der Gang
  // zeigt, liegen Tröge und Pfahlhaus anders im Grundriss (vier Richtungen, auch gespiegelt). Der Kreis der Wiese darf
  // über Riff und Sandweg reichen (die Wiese legt der Bau nur aufs Land, wie in der Wüste); was fest steht oder wo man
  // aufwacht, liegt in jeder Lage auf dem Land, nie auf den Feldern der Mündung, und neben dem Bett ist Platz für das
  // Pfahlhaus (W4: Rückwand, Unterstand und alle Dielen bis in die Reihe des Betts, `houseOf`)
  it('Zuhause: in jeder Lage des Gangs Bett, Tröge, Aufwachen und Pfahlhaus auf dem Land, nie in der Mündung; nah an der Bucht', () => {
    const { food, water, wake, shelter, shelterStem } = HOMES.wasser;
    const house: Spot[] = [shelterStem, ...houseOf({ bed: [0, 0], shelter, shelterStem })];
    expect(house.length).toBe(1 + 7 * 5 - 2); // Rückwand und Dielen: 7 breit, von der Rückwand bis in die Reihe des Betts
    const turns: ((p: Spot) => Spot)[] = [1, -1].flatMap((a) =>
      [1, -1].flatMap((b) => [([x, y]: Spot): Spot => [a * x, b * y], ([x, y]: Spot): Spot => [a * y, b * x]]),
    );
    const bad: string[] = [];
    for (const turn of turns) {
      const off = (p: Spot): Spot => [WASSER.bed[0] + turn(p)[0], WASSER.bed[1] + turn(p)[1]];
      for (const [what, p] of [
        ['Bett', WASSER.bed],
        ['Trog', off(food)],
        ['Trog', off(water)],
        ...wake.map((w) => ['Aufwachen', off(w)] as const),
        ...house.map((h) => ['Pfahlhaus', off(h)] as const),
      ] as const) {
        if (at(...p)?.kind !== 'floor') bad.push(`${what} ${p.join(',')}: ${at(...p)?.kind}`);
        if (p[1] === MOUTH[1] && Math.abs(p[0] - MOUTH[0]) <= 2) bad.push(`${what} ${p.join(',')} in der Mündung`);
      }
    }
    expect(bad).toEqual([]);
    const home = cells.filter((c) => Math.hypot(c.u - WASSER.bed[0], c.v - WASSER.bed[1]) <= WASSER.home);
    expect(home.filter((c) => c.kind === 'floor' && !c.keep)).toEqual([]); // was davon Land ist, bleibt frei
    const lang = cells.filter((c) => c.steg === 'lang');
    expect(Math.min(...lang.map((c) => Math.abs(c.v - WASSER.bed[1])))).toBeLessThanOrEqual(12); // gemessen 11
    expect(at(...WASSER.gateStone)).toMatchObject({ kind: 'floor', keep: true });
    expect(Math.hypot(WASSER.gateStone[0] - WASSER.bed[0], WASSER.gateStone[1] - WASSER.bed[1])).toBeGreaterThan(
      WASSER.home + 0.5,
    );
  });

  it('die Orte für spätere Lieferungen: Land bleibt Land, Wasser bleibt Wasser', () => {
    const inPlace = (p: WasserPlace) => cells.filter((c) => c.place === p);
    for (const p of ['strand', 'rutschfelsen', 'planschbecken', 'gezeitenbecken', 'schilf'] as const)
      expect(
        inPlace(p).filter((c) => c.kind !== 'floor'),
        p,
      ).toEqual([]);
    expect(inPlace('moewenfelsen').length).toBeGreaterThan(0);
    expect(inPlace('moewenfelsen').every((c) => c.kind === 'water')).toBe(true); // die Runde fährt um ihn herum (W8)
    // am Wasserfall Land und Wasser (W6: ein Weg hinter dem Vorhang), am Ende des langen Stegs der Steg
    expect(new Set(inPlace('wasserfall').map((c) => c.kind))).toEqual(new Set(['floor', 'water']));
    expect(inPlace('fischschwarm').some((c) => c.steg === 'lang')).toBe(true);
  });

  it('die freie Fläche für unter Wasser bleibt frei: kein Feld des Grundrisses näher als 4 Felder', () => {
    expect(cells.filter((c) => inBlock(WASSER.inner, c.u, c.v, WASSER.innerGap))).toEqual([]);
  });

  it('die andere Variante (Raum ohne freie Fläche, `WASSER.plain`) trägt denselben Grundriss, um `liftOf` nach Norden gerückt', () => {
    expect(liftOf()).toBe(0); // gebaut ist der Raum mit freier Fläche
    const lift = liftOf(WASSER.plain);
    expect(lift).toBe(WASSER.plain.centre[1] - WASSER.centre[1]);
    expect(cells.filter((c) => !inWasserRoom(c.u, c.v + lift, WASSER.plain))).toEqual([]);
    // die Mündung liegt gleich weit hinter dem Südrand des Raums
    expect(MOUTH[1] + lift + WASSER.plain.ry).toBe(MOUTH[1] + WASSER_ROOM.ry);
  });
});
