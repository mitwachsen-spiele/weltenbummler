// Kronen über Figur, Tieren und Fahrzeugen durchsichtig (#147 Aufgabe 3, mitwachsen-crowns.ts): Rechtecke im Bild wie die
// Projektion, welcher Körper unter Laub liegt (2D: nur wer vorher gezeichnet ist), die Ziele des Durchblicks in 3D und
// der Durchblick des Shaders nachgerechnet. Die Prüfung an jedem Baum der Wald-Welt steht in
// worlds/wald/mitwachsen-wald-baum.test.ts
import { describe, expect, it } from 'vitest';
import { projection } from '../../lib/games/front';
import {
  BODY,
  CROWN_SEE,
  SEE,
  SEE_LIFT,
  SEE_MORE,
  SEE_REACH,
  bodySeen,
  boxRect,
  boxesRect,
  covers,
  crossesCrown,
  footprint,
  overlap,
  rectOf,
  seeCut,
  roofAlpha,
  seeTargets,
  seenOf,
  treeCrownAt,
  wideIn,
  known,
} from './mitwachsen-crowns';
import { ROOF_LEFT } from './mitwachsen-home';
import { TREE_HULL } from './mitwachsen-tree-look';
import { SPECIES } from '../../data/games/mitwachsen';
import type { Box } from './mitwachsen-view';
import type { World } from './mitwachsen-world';

describe('Rechtecke im Bild', () => {
  it('wie die Projektion ohne Kamera: oben die Oberkante, unten die Vorderkante am Boden', () => {
    const P = projection(0, 0, 0, 0, 1);
    const [x0, y0, x1, y1] = rectOf(1, 2, 0.5, 2, 3, 2);
    expect([x0, y1]).toEqual(P(1, 3, 0.5));
    expect([x1, y0]).toEqual(P(2, 2, 2));
    const b: Box = [1, 2, 0.5, 1, 1, 1.5, '#000000', '#000000'];
    expect(boxRect(b)).toEqual(rectOf(1, 2, 0.5, 2, 3, 2));
    // um beide: links und oben vom einen, rechts vom anderen, unten vom ersten
    const other: Box = [4, 0, 0, 1, 1, 1, '#000000', '#000000'];
    const [a, c] = [boxRect(b), boxRect(other)];
    expect(boxesRect([b, other])).toEqual([a[0], c[1], c[2], a[3]]);
  });

  it('ein Körper: Reihe wie die Wesen in 2D (`ceil`), Größe mindestens die der Figur', () => {
    expect(bodySeen(3, 4, 1).row).toBe(4);
    expect(bodySeen(3, 3.2, 1).row).toBe(4); // geht gerade nach vorn: schon in der Zielreihe
    expect(bodySeen(3, 4, 1, 0.5).rect).toEqual(bodySeen(3, 4, 1).rect);
    expect(bodySeen(3, 4, 1, 2).rect[2] - bodySeen(3, 4, 1, 2).rect[0]).toBeCloseTo(
      2 * bodySeen(3, 4, 1).rect[2] - 2 * bodySeen(3, 4, 1).rect[0],
    );
    const r = bodySeen(0, 0, 0).rect;
    expect(r).toEqual(rectOf(0.5 - BODY.r, 0.5 - BODY.r, 0, 0.5 + BODY.r, 0.5 + BODY.r, BODY.h));
  });

  it('Laub verdeckt nur, was vorher gezeichnet ist (eine Reihe weiter hinten) und im Bild darunter liegt', () => {
    const body = bodySeen(0, 0, 0); // Reihe 0
    const crown = rectOf(-1, 0.5, 1.2, 2, 1.5, 3); // ein Baum eine Reihe weiter vorn, hoch
    expect(overlap(crown, body.rect)).toBe(true);
    expect(covers(crown, 1, [body])).toBe(true);
    expect(covers(crown, 0, [body])).toBe(false); // dieselbe Reihe: der Körper kommt danach
    expect(covers(rectOf(5, 0.5, 1.2, 6, 1.5, 3), 1, [body])).toBe(false); // daneben
    expect(covers(crown, 1, [])).toBe(false);
    expect(CROWN_SEE).toBeGreaterThan(0.2);
    expect(CROWN_SEE).toBeLessThan(0.6);
  });
});

describe('Ziele des Durchblicks in 3D', () => {
  it('die nächsten bis zu vier Körper im Umkreis, im Nebel keiner; Lage wie in der 3D-Ansicht', () => {
    const bodies = Array.from({ length: 8 }, (_, i) => ({ x: i * 2, y: 0, z: 1 }));
    const t = seeTargets(bodies, [0, 0]);
    expect(t).toHaveLength(SEE_MORE);
    expect(t[0]).toEqual([0.5, 1 + SEE_LIFT, 0.5]);
    expect(t.map((p) => p[0])).toEqual([0.5, 2.5, 4.5, 6.5]);
    expect(seeTargets([{ x: SEE_REACH + 1, y: 0, z: 0 }], [0, 0])).toEqual([]);
    expect(seeTargets(bodies, [0, 0], (x) => x > 3).map((p) => p[0])).toEqual([4.5, 6.5, 8.5, 10.5]);
  });

  it('verdeckte Körper zuerst: Das Tier unter Laub wird gewählt, auch wenn es am weitesten weg ist', () => {
    const bodies = Array.from({ length: SEE_MORE + 2 }, (_, i) => ({ x: i, y: 0, z: 1 }));
    const far = { x: 12, y: 0, z: 1 };
    const hides = (t: readonly number[]) => t[0] === 12.5;
    const t = seeTargets([...bodies, far], [0, 0], undefined, hides);
    expect(t).toHaveLength(SEE_MORE);
    expect(t[0]).toEqual([12.5, 1 + SEE_LIFT, 0.5]);
    expect(t.slice(1).map((p) => p[0])).toEqual([0.5, 1.5, 2.5]); // die übrigen Plätze: die nächsten
    // ohne Laub: die nächsten wie bisher; genug Plätze: jeder, ohne zu fragen
    expect(seeTargets([...bodies, far], [0, 0]).map((p) => p[0])).toEqual([0.5, 1.5, 2.5, 3.5]);
    let asked = 0;
    seeTargets(bodies.slice(0, SEE_MORE), [0, 0], undefined, () => (asked++, true));
    expect(asked).toBe(0);
  });

  it('Sichtlinie durch eine Krone: abgetastet bis kurz vor das Ziel, schmaler als jedes Büschel', () => {
    const box = (x: number, y: number, h: number) => Math.abs(x - 5) < 0.2 && Math.abs(y) < 0.2 && h > 2 && h < 3;
    expect(crossesCrown([0, 5, 0], [10, 0.5, 0], box)).toBe(true); // geht bei x 5 auf Höhe 2,75 durch
    expect(crossesCrown([0, 9, 0], [10, 0.5, 0], box)).toBe(false); // darüber
    expect(crossesCrown([0, 5, 0], [5.1, 2.5, 0], box)).toBe(false); // dicht davor zählt nicht (Durchblick ab `nearMore`)
  });

  it('Bäume des Kerns: Laub in ihrer Hülle, über dem Stamm, auch über die Nachbarfelder', () => {
    const tree = { deco: 'tree', tree: 'oak', h: 1 };
    const world = { cell: (x: number, y: number) => (x === 3 && y === 3 ? tree : { h: 1 }) } as never;
    const hull = TREE_HULL.oak;
    expect(treeCrownAt(world, 3.5, 3.5, 2.5)).toBe(true);
    expect(treeCrownAt(world, 3 + hull.x[0] + 0.05, 3.5, 2.5)).toBe(true); // ragt ins Nachbarfeld
    expect(treeCrownAt(world, 3.5, 3.5, 1.5)).toBe(false); // Stamm
    expect(treeCrownAt(world, 3.5, 3.5, 1 + hull.z + 0.1)).toBe(false); // darüber
    expect(treeCrownAt(world, 6.5, 3.5, 2.5)).toBe(false);
  });

  it('nachgerechneter Shader: auf der Sichtlinie vor dem Ziel weg, hinter und unter ihm nicht, seitlich weich', () => {
    const eye = [0, 10, 10] as const,
      target = [0, 1, 0] as const;
    const on = (s: number) => [0, 10 - 9 * s, 10 - 10 * s] as const;
    expect(seeCut(eye, target, on(0.5))).toBeCloseTo(SEE.cut);
    expect(seeCut(eye, target, on(1.02))).toBe(0); // hinter dem Ziel
    expect(seeCut(eye, target, on(0.97))).toBe(0); // dicht davor (unter `near`)
    expect(seeCut(eye, target, on(0.97), SEE.nearMore)).toBeCloseTo(SEE.cut); // bei Tieren schon dort
    expect(seeCut(eye, target, [0, 0.1, 0.5])).toBe(0); // unter dem Ziel (Boden)
    const side = (d: number) => seeCut(eye, target, [d, 5.5, 5]);
    expect(side(0.5)).toBeCloseTo(SEE.cut);
    expect(side(1.3)).toBeGreaterThan(0);
    expect(side(1.3)).toBeLessThan(SEE.cut);
    expect(side(2)).toBe(0);
  });
});

describe('Dach am Zuhause', () => {
  it('durchscheinend nur im Kreis des offenen Dachs (wie 3D `mwRoof`), je nachdem wie offen', () => {
    const at = (x: number): Box => [x, 0, 2, 2, 2, 1, '#000000', '#000000', 'see'];
    const roof = { x: 1, y: 1, r: 4, open: 1 };
    expect(roofAlpha([at(0)], roof)).toBeCloseTo(ROOF_LEFT);
    expect(roofAlpha([at(0)], { ...roof, open: 0.5 })).toBeCloseTo(1 - (1 - ROOF_LEFT) / 2);
    expect(roofAlpha([at(10)], roof)).toBe(1); // weiter weg: bleibt ganz
    expect(roofAlpha([at(0)], { ...roof, open: 0 })).toBe(1);
  });
});

describe('Körper eines Bilds in 2D und große Dinge im Bild', () => {
  const sc = {
    bodies: new Map([
      ['player', { x: 0, y: 0, z: 1, hop: 0.2 }],
      ['fuchs-1', { x: 2, y: 0, z: 1, hop: 0 }],
      ['fern', { x: 30, y: 0, z: 1, hop: 0 }],
      ['fremd', { x: 3, y: 0, z: 1, hop: 0 }],
    ]),
    rides: [
      { id: 'ride:krone', x: 1, y: 1, z: 1 },
      { id: 'ride:flug', x: 1, y: 1, z: 6, aloft: true as const },
      { id: 'wald:fleck:0', x: 0, y: 0, z: 1, sheer: true as const }, // ein Sonnenfleck scheint selbst durch
    ],
    explored: (x: number) => x < 20,
  };
  const species = Object.keys(SPECIES)[0] as keyof typeof SPECIES;
  const animals = new Map([
    ['fuchs-1', { species }],
    ['fern', { species }],
  ]);

  it('Figur (wach, zu Fuß), Tiere außerhalb des Nebels, Fahrzeuge am Boden (nicht, was selbst durchscheint); Größe nach der Art', () => {
    const seen = seenOf({}, sc, animals);
    expect(seen.map((s) => s.id)).toEqual(['player', 'fuchs-1', 'ride:krone']);
    expect(seen[0]).toEqual({ id: 'player', ...bodySeen(0, 0, 1.2) });
    expect(seen[1]).toEqual({ id: 'fuchs-1', ...bodySeen(2, 0, 1, SPECIES[species].scale) });
    expect(seenOf({ sleeping: true }, sc, animals).map((s) => s.id)).not.toContain('player');
    expect(seenOf({ ride: 'zug' }, sc, animals).map((s) => s.id)).not.toContain('player');
  });

  it('große Dinge: nur bekannte Felder, nur was ins Bild ragt; Reihe der Vorderkante, Schlüssel, Anker', () => {
    const crownAt = (x: number): Box => [x - 2, -4, 6, 6, 6, 3, '#000000', '#000000', 'see'];
    const crown = crownAt(0);
    const world = { cell: () => ({ h: 2 }) } as unknown as World;
    // eine Krone hier, eine weit rechts (nicht im Bild), eine auf einem Feld im Nebel
    const view = {
      wide: {
        at: () =>
          [
            [0, 0],
            [100, 0],
            [-5, 0],
          ] as const,
        draw: (_w: World, x: number) => [crownAt(x)],
      },
    };
    const P = projection(0, 0, 400, 300, 1);
    const out = wideIn([view, {}], world, { width: 800, height: 600, explored: (x) => x > -1 }, P);
    expect(out).toEqual([{ row: 1, boxes: [crown], key: 'wide|0,0', at: [0.5, 0.5, 2] }]);
    // irgendein Feld unter dem Ding genügt (Kind kommt von hinten), nicht nur sein Anker: wie in 3D der Nebel je Feld
    expect(footprint([crown])).toEqual([-2, -4, 3, 1]);
    const back = wideIn([view], world, { width: 800, height: 600, explored: (x, y) => x === 3 && y === -4 }, P);
    expect(back.map((w) => w.key)).toEqual(['wide|0,0']);
    // je Quader gefragt, nicht im Rechteck um alle: ein bekanntes Feld in der Lücke zwischen zwei Quadern zeigt nichts
    const pair: Box[] = [
      [0, 0, 6, 1, 1, 1, '#000000', '#000000', 'see'],
      [4, 4, 6, 1, 1, 1, '#000000', '#000000', 'see'],
    ];
    expect(known(pair, (x, y) => x === 4 && y === 0)).toBe(false);
    expect(known(pair, (x, y) => x === 4 && y === 4)).toBe(true);
    const none = { wide: { at: () => [[0, 0]] as const, draw: () => null } };
    expect(wideIn([none], world, { width: 800, height: 600, explored: () => true }, P)).toEqual([]);
  });
});
