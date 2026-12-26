// Pyramide von innen (#234 P3b, P4): die Gegend `pyramide` in der freien Stelle der Wüste. Plan der Halle, die drei
// Etagen-Karten mit den Prüfungen aus mitwachsen-inside.ts (P4), Lage der drei Etagen und die gebaute Welt mit den Schaltern (`tryLive('sand')`, `tryInside('pyramide')`) in Seeds mit der Wüste
// gerade hinter dem Gang (1), daneben (2), mit gerückter Grotte (28) und mit schmalem Steg (140).
// Plan: docs/games/pyramide-innen.md
import { afterEach, describe, expect, it } from 'vitest';
import { gateOfRegion, realmsOfBed } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive, withoutInside, withoutLive } from '../../../../data/games/mitwachsen-live';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import {
  fitProblems,
  floorSize,
  levelAt,
  levelProblems,
  narrowSpots,
  planAt,
  pockets,
  reachInFloor,
  stairLanding,
  stairProblems,
  stepsFrom,
  wayBack,
  BED,
  type InsideFloor,
} from '../../mitwachsen-inside';
import { canStep, createWorld, type World } from '../../mitwachsen-world';
import { skyOfRealm } from '../../mitwachsen-sky';
import { wayOut } from '../../mitwachsen-way-out';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import {
  FINDS,
  FLOOR_GAP,
  GOALS,
  GRABKAMMER,
  HALLE,
  IRRGARTEN,
  MASONRY,
  PLAN_LIMITS,
  PYRAMIDE_DOOR,
  PYRAMIDE_FLOORS,
  PYRAMIDE_PLANS,
  PYRAMIDE_STAIRS,
  WALK,
  cellOf,
} from './mitwachsen-pyramide';

afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

// Für die Prüfungen der Pläne ist das Bett fest wie in der gebauten Welt (`cellOf('B')`): Es darf keinen Gang verengen
// und keinen Weg sperren. WALK selbst (für buildInside) behält das Bett, dort ist es schon fest.
const walk = (ch: string) => ch !== BED && WALK.has(ch);
/** Für die Sackgassen zählt das Bett als Ziel (`GOALS`), darum steht es dort mit auf dem Weg */
const walkToGoal = (ch: string) => WALK.has(ch);
/** Lage [Spalte, Reihe von unten] des ersten Zeichens `ch` in der Halle */
function find(ch: string): [number, number] {
  const row = HALLE.rows.findIndex((r) => r.includes(ch));
  return [HALLE.rows[row]!.indexOf(ch), HALLE.rows.length - 1 - row];
}
const at = (c: number, r: number) => HALLE.rows[HALLE.rows.length - 1 - r]?.[c] ?? ' ';

describe('Plan der Eingangshalle (P3b)', () => {
  it('24 × 24 wie die Halle des Plans, ringsum Wand, genau ein Bett, Tür unten, Treppe oben', () => {
    expect(floorSize(HALLE)).toEqual({ w: 24, h: 24 });
    expect(PYRAMIDE_FLOORS.halle).toMatchObject({ w: 24, h: 24 });
    const all = HALLE.rows.join('');
    expect(all.split('B').length - 1).toBe(1);
    expect(all.split('T').length - 1).toBe(2); // Tür 2 breit
    expect(all.split('S').length - 1).toBe(2); // Treppe 2 breit
    expect(HALLE.rows[0]).toMatch(/^#+$/);
    expect(HALLE.rows[23]).toMatch(/^#+$/);
    expect(HALLE.rows.filter((r) => `${r[0]}${r[23]}` !== '##')).toEqual([]);
    expect(find('T')[1]).toBe(1); // die Tür liegt unten
    expect(find('S')[1]).toBe(22); // die Treppe oben
  });

  it('von der Tür aus ist jedes begehbare Feld zu Fuß erreichbar, auch die Treppe', () => {
    const seen = reachInFloor(HALLE, find('T'), walk);
    let n = 0;
    for (let r = 0; r < 24; r++) for (let c = 0; c < 24; c++) if (walk(at(c, r))) n++;
    expect(seen.size).toBe(n);
  });

  it('Gänge mindestens 2 breit: jedes begehbare Feld liegt in einem 2 × 2 aus begehbaren Feldern', () => {
    const narrow: string[] = [];
    for (let r = 0; r < 24; r++)
      for (let c = 0; c < 24; c++) {
        if (!walk(at(c, r))) continue;
        const squares = [
          [0, 0],
          [-1, 0],
          [0, -1],
          [-1, -1],
        ].some(([dc, dr]) => [0, 1].every((i) => [0, 1].every((j) => walk(at(c + dc! + i, r + dr! + j)))));
        if (!squares) narrow.push(`${c},${r}`);
      }
    expect(narrow).toEqual([]);
  });

  it('Bettkammer gleich neben der Tür: ringsum ums Bett Boden (Aufwachen in jeder Drehung), höchstens 7 Schritte', () => {
    const [bc, br] = find('B');
    const around = [-1, 0, 1].flatMap((dc) => [-1, 0, 1].filter((dr) => dc || dr).map((dr) => at(bc + dc, br + dr)));
    expect(around.filter((ch) => ch !== '.')).toEqual([]);
    expect(HOMES.pyramide.wake.filter(([dx, dy]) => Math.max(Math.abs(dx), Math.abs(dy)) !== 1)).toEqual([]);
    // Schritte von der Tür bis neben das Bett (Breitensuche über die vier Nachbarn)
    const [tc, tr] = find('T');
    const dist = new Map<string, number>([[`${tc},${tr}`, 0]]);
    const todo: [number, number][] = [[tc, tr]];
    while (todo.length) {
      const [c, r] = todo.shift()!;
      for (const [dc, dr] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const k = `${c + dc},${r + dr}`;
        if (dist.has(k) || at(c + dc, r + dr) !== '.') continue;
        dist.set(k, dist.get(`${c},${r}`)! + 1);
        todo.push([c + dc, r + dr]);
      }
    }
    expect(dist.get(`${bc - 1},${br}`)).toBeLessThanOrEqual(7);
    // die Kammer öffnet sich zum Gang hinter der Tür: neben dem Türfeld nach innen geht es seitlich in die Kammer
    expect(at(tc + 3, tr + 1)).toBe('.');
  });

  it('nur Sandtöne: kein Rot, kein Gold; Mauerwerk fest, Boden begehbar in der Gegend `pyramide`', () => {
    expect(cellOf('.')).toMatchObject({ region: 'pyramide', solid: false, h: 1 });
    expect(cellOf('T')).toEqual(cellOf('.'));
    expect(cellOf('S')).toMatchObject({ region: 'pyramide', solid: false, ground: 'path' });
    expect(cellOf('B')).toMatchObject({ region: 'pyramide', deco: 'bed', solid: true });
    expect(cellOf('#')).toBe(MASONRY);
    expect(MASONRY).toMatchObject({ solid: true, region: 'border', h: 3 }); // 2 über dem Boden wie im Test-Gang
    expect([cellOf('.'), cellOf('S'), cellOf('B'), MASONRY].map((c) => c.color)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });
});

/** Alle begehbaren Felder einer Etage als "c,r" */
function walkables(f: InsideFloor): string[] {
  const { w, h } = floorSize(f);
  const out: string[] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (walk(planAt(f, c, r))) out.push(`${c},${r}`);
  return out;
}
const goal = (ch: string) => GOALS.has(ch);
const isFind = (ch: string) => ch in FINDS;
const chAt = (f: InsideFloor, k: string) => planAt(f, ...(k.split(',').map(Number) as [number, number]));

describe('Etagen-Karten (P4)', () => {
  it('drei Etagen in der Größe ihres Platzes, ringsum Wand, nur bekannte Zeichen; sie passen mit Abstand in die Stelle', () => {
    expect(PYRAMIDE_PLANS.map((f) => f.id)).toEqual(['halle', 'irrgarten', 'grabkammer']);
    for (const f of PYRAMIDE_PLANS) {
      const spot = PYRAMIDE_FLOORS[f.id as keyof typeof PYRAMIDE_FLOORS];
      expect(floorSize(f), f.id).toEqual({ w: spot.w, h: spot.h });
      expect(f.at).toEqual(spot.at);
      expect(f.rows[0]).toMatch(/^#+$/);
      expect(f.rows.at(-1)).toMatch(/^#+$/);
      expect(f.rows.filter((r) => `${r[0]}${r.at(-1)}` !== '##')).toEqual([]);
      expect(f.rows.join('').replace(/[#.BTSGPZKMXW]/g, ''), f.id).toBe('');
    }
    expect(fitProblems({ x0: 0, y0: 0, x1: 71, y1: 54 }, PYRAMIDE_PLANS, FLOOR_GAP)).toEqual([]); // SAND.inner 72 × 55
    // genau ein Bett, eine Tür, ein Pharao mit Sarkophag, nur in ihrer Etage
    const count = (ch: string) => PYRAMIDE_PLANS.map((f) => f.rows.join('').split(ch).length - 1);
    expect(count('B')).toEqual([1, 0, 0]);
    expect(count('T')).toEqual([2, 0, 0]);
    expect(count('P')).toEqual([0, 0, 2]);
    expect(count('Z')).toEqual([0, 0, 12]);
  });

  it('Treppen-Paare: Halle–Irrgarten (S) und Irrgarten–Grabkammer (G), je 2 breit mit Absatz, jede Etage erreichbar', () => {
    expect(stairProblems(PYRAMIDE_PLANS, PYRAMIDE_STAIRS, PYRAMIDE_DOOR, walk)).toEqual([]);
    expect(PYRAMIDE_STAIRS.map((s) => [s.ch, ...s.floors])).toEqual([
      ['S', 'halle', 'irrgarten'],
      ['G', 'irrgarten', 'grabkammer'],
    ]);
    // gerade davor, 2 breit
    const landings = PYRAMIDE_PLANS.flatMap((f) =>
      PYRAMIDE_STAIRS.filter((x) => x.floors.includes(f.id)).map((s) => [
        f.id,
        s.ch,
        stairLanding(f, s.ch, walk).length,
      ]),
    );
    expect(landings.filter(([, , n]) => n !== 2)).toEqual([]);
    expect(landings).toHaveLength(4);
  });

  for (const f of PYRAMIDE_PLANS) {
    it(`${f.id}: alles zu Fuß erreichbar, Gänge mindestens 2 breit, Rückweg höchstens 40 Schritte`, () => {
      const all = walkables(f);
      const back = wayBack(f.id, PYRAMIDE_STAIRS, PYRAMIDE_DOOR)!;
      expect(back).toBe({ halle: 'T', irrgarten: 'S', grabkammer: 'G' }[f.id]);
      const start = all.find((k) => chAt(f, k) === back)!;
      expect(reachInFloor(f, start.split(',').map(Number) as [number, number], walk).size).toBe(all.length);
      expect(narrowSpots(f, walk)).toEqual([]);
      const steps = stepsFrom(f, (ch) => ch === back, walk);
      expect(steps.size).toBe(all.length);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

    it(`${f.id}: Sackgassen höchstens 4 Felder, jede endet mit einem Fund; Höhen bis 2, je Schritt eine Stufe`, () => {
      const bad = pockets(f, walkToGoal, goal).filter(
        (p) => p.depth > PLAN_LIMITS.deadEnd || !p.cells.some((k) => isFind(chAt(f, k))),
      );
      expect(bad).toEqual([]);
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
    });
  }

  it('jeder Fund liegt am Ende einer Sackgasse; der Irrgarten hat Krug, Mumie, Schatz und Bild', () => {
    const bad = PYRAMIDE_PLANS.flatMap((f) => {
      const ends = new Set(
        pockets(f, walkToGoal, goal)
          .filter((p) => p.depth === 1)
          .flatMap((p) => p.cells),
      );
      return walkables(f)
        .filter((k) => isFind(chAt(f, k)) && !ends.has(k))
        .map((k) => `${f.id} ${k}`);
    });
    expect(bad).toEqual([]);
    const finds = (f: InsideFloor) => new Set(f.rows.join('').replace(/[^KMXW]/g, ''));
    expect([...finds(IRRGARTEN)].sort()).toEqual(['K', 'M', 'W', 'X']);
    expect(pockets(IRRGARTEN, walkToGoal, goal).filter((p) => p.depth === 4)).toHaveLength(4); // vier Sackgassen
    expect(finds(GRABKAMMER).size).toBe(2);
    expect(pockets(HALLE, walkToGoal, goal)).toEqual([]); // die Halle hat keine
  });

  it('der Irrgarten hat Schleifen: Ohne den Mittelgang kommt man über beide Flügel weiter zur Treppe G', () => {
    // den Mittelgang zumauern (Spalten 16 und 17 zwischen Ankunft und rosigem Raum)
    const rows = IRRGARTEN.rows.map((r, i) => (i >= 8 && i <= 19 ? `${r.slice(0, 16)}##${r.slice(18)}` : r));
    const cut = { ...IRRGARTEN, rows };
    const s = cut.rows.length - 1 - cut.rows.findIndex((r) => r.includes('S'));
    const seen = reachInFloor(cut, [16, s], walk);
    const g = cut.rows.length - 1 - cut.rows.findIndex((r) => r.includes('G'));
    expect(seen.has(`16,${g}`)).toBe(true);
    // und ohne den blauen Flügel über den grünen (und umgekehrt): je eine Wand quer durch einen Flügel
    const wings = [
      [2, 9],
      [24, 31],
    ].map((cols) => {
      const wing = rows.map((r, i) =>
        i === 15 ? `${r.slice(0, cols[0])}${'#'.repeat(cols[1]! - cols[0]! + 1)}${r.slice(cols[1]! + 1)}` : r,
      );
      return reachInFloor({ ...IRRGARTEN, rows: wing }, [16, s], walk).has(`16,${g}`);
    });
    expect(wings).toEqual([true, true]);
  });

  it('der grüne Flügel liegt auf Höhe 2, zwei Rampen führen hinauf; Halle und Grabkammer sind eben', () => {
    const levels = (f: InsideFloor) =>
      walkables(f).map((k) => levelAt(f, ...(k.split(',').map(Number) as [number, number])));
    expect(Math.max(...levels(IRRGARTEN))).toBe(2);
    expect(levels(IRRGARTEN).filter((l) => l === 1)).toHaveLength(4); // zwei Rampen, je 2 breit: eine Reihe auf Höhe 1
    expect(Math.max(...levels(HALLE), ...levels(GRABKAMMER))).toBe(0);
    // ein Fund steht oben: der Schatz
    const x = walkables(IRRGARTEN).find((k) => chAt(IRRGARTEN, k) === 'X')!;
    expect(levelAt(IRRGARTEN, ...(x.split(',').map(Number) as [number, number]))).toBe(2);
  });

  it('Felder: Boden und Wände mit Höhe; Treppen hell, Sarkophag ein niedriger fester Block; kein Rot, kein Gold', () => {
    expect(cellOf('.', 2)).toMatchObject({ h: 3, solid: false, region: 'pyramide' });
    expect(cellOf('#', 2)).toMatchObject({ h: 5, solid: true }); // 2 über dem Boden daneben
    expect(cellOf('#', 0)).toBe(MASONRY);
    expect(cellOf('G')).toEqual(cellOf('S'));
    expect(cellOf('Z')).toMatchObject({ h: 2, solid: true, region: 'pyramide' });
    expect(cellOf('B', 2)).toMatchObject({ h: 3, deco: 'bed', solid: true }); // auch ein Bett stünde oben auf dem Boden
    expect(
      ['P', 'K', 'M', 'X', 'W'].filter((ch) => JSON.stringify(cellOf(ch)) !== JSON.stringify(cellOf('.'))),
    ).toEqual([]);
    const colored = [...'.#BTSGPZKMXW'].flatMap((ch) =>
      [0, 1, 2].filter((l) => cellOf(ch, l).color !== undefined).map((l) => `${ch}${l}`),
    );
    expect(colored).toEqual([]);
  });
});

/** Die Welt eines Seeds mit dem Paket der Wüste, mit und ohne das Paket der Pyramide, beide Schalter an */
function both(seed: number): { with: World; without: World } {
  tryLive('sand');
  tryInside('pyramide');
  return { with: createWorld(seed, [SAND_PACK, PYRAMIDE_PACK]), without: createWorld(seed, [SAND_PACK]) };
}

describe('gebaut mit den Schaltern (Gegend in einer Gegend)', () => {
  for (const seed of [1, 2, 28, 140]) {
    it(`Seed ${seed}: die Gegend liegt ganz in der freien Stelle der Wüste, sonst ändert sich kein Feld`, () => {
      const w = both(seed);
      expect(w.with.worlds).toContain('pyramide');
      expect(w.without.worlds).not.toContain('pyramide');
      const sandBed = w.with.homes.sand.bed;
      const bed = w.with.homes.pyramide.bed;
      expect(w.with.homes.sand).toEqual(w.without.homes.sand);
      expect(w.with.cell(...bed).deco).toBe('bed');
      expect(w.with.realm(...bed)).toBe('pyramide');
      expect(w.with.climate(...bed)).toEqual({ id: 'sand', strength: 1 }); // drinnen das Licht der Wüste
      // im Umkreis um Wüste und freie Stelle: jedes Feld außerhalb der Gegend wie ohne Pyramide, jedes in ihr gehört ihr
      const [cx, cy] = [(sandBed[0] + bed[0]) / 2, (sandBed[1] + bed[1]) / 2];
      let inside = 0;
      for (let y = Math.round(cy) - 110; y <= Math.round(cy) + 110; y++)
        for (let x = Math.round(cx) - 110; x <= Math.round(cx) + 110; x++) {
          if (w.with.realm(x, y) === 'pyramide') {
            inside++;
            continue;
          }
          expect(w.with.cell(x, y)).toEqual(w.without.cell(x, y));
        }
      expect(inside).toBe(72 * 55); // die ganze freie Stelle, nicht mehr
    });
  }

  it('Seed 1: zu Fuß führt kein Weg aus der Wüste hinein oder hinaus (nur die Tür, P5); die Halle ist ganz begehbar', () => {
    const w = both(1).with;
    const bed = w.homes.pyramide.bed;
    const seen = new Set<string>();
    const todo = [...w.homes.pyramide.wake];
    let stairs = 0;
    while (todo.length) {
      const [x, y] = todo.pop()!;
      const k = `${x},${y}`;
      const c = w.cell(x, y);
      if (seen.has(k) || c.solid) continue;
      seen.add(k);
      expect(w.realm(x, y)).toBe('pyramide');
      if (c.ground === 'path') stairs++;
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    expect(stairs).toBe(2); // die Treppe, 2 breit
    expect(seen.size).toBe(HALLE.rows.join('').replace(/[^.TS]/g, '').length);
    // Wohnplätze: jedes begehbare Feld aller drei Etagen ohne das Bett (es ist fest)
    expect(w.spotsOf('pyramide').length).toBe(PYRAMIDE_PLANS.map(walkables).flat().length);
    expect(seen.has(`${bed[0]},${bed[1]}`)).toBe(false); // das Bett ist fest
  });

  it('Seed 1: im gebauten Irrgarten kommt man nach den Regeln des Spiels (`canStep`) überall hin, auch die Rampen hinauf', () => {
    const w = both(1).with;
    const [bx, by] = w.homes.pyramide.bed;
    const cells: [number, number][] = [];
    for (let y = by - 90; y <= by + 90; y++)
      for (let x = bx - 90; x <= bx + 90; x++) if (w.realm(x, y) === 'pyramide') cells.push([x, y]);
    const high = cells.filter(([x, y]) => !w.cell(x, y).solid && w.cell(x, y).h === 3);
    const plateau = walkables(IRRGARTEN).filter(
      (k) => levelAt(IRRGARTEN, ...(k.split(',').map(Number) as [number, number])) === 2,
    );
    expect(high).toHaveLength(plateau.length); // nur der grüne Flügel liegt so hoch
    const seen = new Set<string>();
    const todo = [high[0]!];
    while (todo.length) {
      const [x, y] = todo.pop()!;
      if (seen.has(`${x},${y}`)) continue;
      seen.add(`${x},${y}`);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (canStep(w, [], x, y, x + dx, y + dy)) todo.push([x + dx, y + dy]);
    }
    expect(seen.size).toBe(walkables(IRRGARTEN).length); // hinab und hinauf, ganz, und nicht hinaus
    // die Wände am grünen Flügel stehen 2 über seinem Boden
    expect(Math.max(...cells.map(([x, y]) => w.cell(x, y).h))).toBe(5);
  });

  it('drinnen sagen 2D und 3D dasselbe: Himmel, Abend und Laub der Wüste wie ihr Licht, auch mit offenem Eistor', () => {
    const w = both(1).with;
    const realm = w.realm(...w.homes.pyramide.bed);
    expect(realm).toBe('pyramide');
    expect(w.climate(...w.homes.pyramide.bed).id).toBe('sand'); // 3D folgt `climate`
    expect(gateOfRegion(realm)).toBe('sand'); // 2D: Himmel, Abendlicht und Laub (`gateOfRegion` in mitwachsen-render.ts)
    expect([false, true].map((eis) => skyOfRealm(realm, eis))).toEqual([
      ['sand', 'sand'],
      ['sand', 'sand'],
    ]); // Wetter und Weltgrenze
    expect(skyOfRealm('lichtung', true)).toEqual(['eis', 'eis']); // auf der Lichtung bleibt es, wie es war
    expect(skyOfRealm('lichtung', false)).toEqual(['lichtung', undefined]);
  });

  it('aus dem Bett der Pyramide geht es hinaus wie aus der Wüste (`wayOut`), Fahrzeuge fahren durch die Wüste', () => {
    const w = both(1).with;
    expect(wayOut(w, 'pyramide')).toEqual(wayOut(w, 'sand'));
    expect(realmsOfBed('pyramide')).toEqual(['pyramide', 'sand']);
    expect(realmsOfBed('sand')).toEqual(['sand']);
  });

  it('ohne den Schalter der Pyramide oder ohne ihr Paket baut die Welt nichts; ohne Wüste auch nicht', () => {
    tryLive('sand');
    // seit P11 ist die Pyramide an: zum Vergleich hält `withoutInside` ihren Schalter zurück
    const off = withoutInside('pyramide', () => createWorld(1, [SAND_PACK, PYRAMIDE_PACK]));
    expect(off.worlds).not.toContain('pyramide');
    tryInside('pyramide');
    expect(createWorld(1, [SAND_PACK]).worlds).not.toContain('pyramide');
    // ohne Wüste: seit #217 Aufgabe 14 ist sie an, zum Vergleich hält `withoutLive` sie zurück
    const noSand = withoutLive('sand', () => createWorld(1, [SAND_PACK, PYRAMIDE_PACK]));
    expect(noSand.worlds).not.toContain('pyramide');
    expect(noSand.homes.pyramide.bed).toEqual(noSand.homes.lichtung.bed); // ohne Felder das Bett der Lichtung, wie jede Gegend ohne Welt
  });
});
