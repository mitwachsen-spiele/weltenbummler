// Kronen über Figur, Tieren und Fahrzeugen durchsichtig (#147 Aufgabe 3, mitwachsen-crowns.ts): Rechtecke im Bild wie die
// Projektion, welcher Körper unter Laub liegt (2D: nur wer vorher gezeichnet ist), die Ziele des Durchblicks in 3D und
// der Durchblick des Shaders nachgerechnet. Die Prüfung an jedem Baum der Wald-Welt steht in
// worlds/wald/mitwachsen-wald-baum.test.ts
import { describe, expect, it } from 'vitest';
import { projection } from '../../lib/games/front';
import {
  BODY,
  CROWN_SEE,
  DECK_LEVEL,
  SEE,
  SEE_LIFT,
  SEE_MORE,
  SEE_REACH,
  bodySeen,
  boxRect,
  boxesRect,
  covers,
  crossesCrown,
  deckCovers,
  deckHas,
  footprint,
  groundUnder,
  leavesAt,
  ghostless,
  levelSeen,
  levelTargets,
  nearDeck,
  onDeck,
  standTop,
  standsOn,
  wideAlphas,
  wideSeen,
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
import type { Box, Deck } from './mitwachsen-view';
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
    expect(seen[0]).toEqual({ id: 'player', x: 0, y: 0, z: 1.2, ...bodySeen(0, 0, 1.2) });
    expect(seen[1]).toEqual({ id: 'fuchs-1', x: 2, y: 0, z: 1, ...bodySeen(2, 0, 1, SPECIES[species].scale) });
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

// Höhencheck (#168 Aufgabe C1): Mit der begehbaren Krone des Riesenbaums gibt es zwei Ebenen. Steht die Figur oben, wird
// die Krone unter ihr nicht durchsichtig, weder in 2D noch in 3D; wer oben steht, macht sie nie durchsichtig. Unten wie
// bisher. An der echten Krone: worlds/wald/mitwachsen-wald-hoehe.test.ts
describe('Höhencheck: zwei Ebenen', () => {
  // eine Ebene auf Höhe 5 über den Feldern 0…3 × 0…3
  const deck: Deck = { z: 5, cells: Array.from({ length: 16 }, (_, i) => [i % 4, Math.floor(i / 4)] as const) };
  const body = (id: string, x: number, y: number, z: number) => ({ id, x, y, z, ...bodySeen(x, y, z) });

  it('Felder der Ebene, daneben, oben auf ihr (bis knapp darunter, auch im Loch daneben), nicht darunter', () => {
    expect(deckHas(deck, 3, 3)).toBe(true);
    expect(deckHas(deck, 4, 3)).toBe(false);
    expect(nearDeck(deck, 4, 3, 1)).toBe(true);
    expect(nearDeck(deck, 5, 3, 1)).toBe(false);
    expect(nearDeck(deck, 5, 3, 2)).toBe(true);
    expect(nearDeck(deck, -40, 3, 2)).toBe(false);
    expect(onDeck(deck, 1, 1, 5)).toBe(true);
    expect(onDeck(deck, 1.4, 0.6, 5 - DECK_LEVEL.below)).toBe(true); // gleitet noch, hüpft
    expect(onDeck(deck, 4, 1, 5)).toBe(true); // im Loch gleich daneben (Korb des Seilzugs)
    expect(onDeck(deck, 1, 1, 9)).toBe(true); // darüber (Glitzi über der Figur oben)
    expect(onDeck(deck, 1, 1, 1)).toBe(false); // unten darunter
    expect(onDeck(deck, 7, 1, 5)).toBe(false); // weit daneben
    // wirklich auf ihr (`standsOn`): bis `standTop`, nicht, was höher fliegt
    expect(standTop(deck)).toBeCloseTo(5 + DECK_LEVEL.above + SEE.below - SEE_LIFT, 9);
    expect(standsOn(deck, 1, 1, 5)).toBe(true);
    expect(standsOn(deck, 4, 1, 5)).toBe(true); // der Korb im Loch
    expect(standsOn(deck, 1, 1, standTop(deck))).toBe(true);
    expect(standsOn(deck, 1, 1, standTop(deck) + 0.01)).toBe(false);
    expect(standsOn(deck, 1, 1, 9)).toBe(false); // Glitzi oder die Gondel darüber
    expect(standsOn(deck, 1, 1, 1)).toBe(false);
  });

  it('das Raster der Ebene sagt dasselbe wie ein Blick auf jedes Feld (`nearDeck`, `deckHas`)', () => {
    // eine unregelmäßige Ebene mit Loch
    const odd: Deck = {
      z: 3,
      cells: [
        [0, 0],
        [1, 0],
        [3, 0],
        [0, 2],
        [2, 2],
        [3, 3],
        [-2, 1],
      ],
    };
    const has = new Set(odd.cells.map(([x, y]) => `${x},${y}`));
    const brute = (x: number, y: number, n: number) => {
      for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) if (has.has(`${x + dx},${y + dy}`)) return true;
      return false;
    };
    for (const n of [0, 1, 2, 3])
      for (let y = -7; y <= 9; y++)
        for (let x = -8; x <= 9; x++) expect(nearDeck(odd, x, y, n), `${x},${y} n ${n}`).toBe(brute(x, y, n));
    for (let y = -3; y <= 5; y++) for (let x = -4; x <= 5; x++) expect(deckHas(odd, x, y)).toBe(has.has(`${x},${y}`));
  });

  it('2D: wer oben steht, zählt nicht (`levelSeen`, auch in `seenOf`); ohne Ebene alle', () => {
    const seen = [body('unten', 1, 1, 1), body('oben', 2, 2, 5), body('korb', 4, 1, 5)];
    expect(levelSeen(seen, deck).map((s) => s.id)).toEqual(['unten']);
    expect(levelSeen(seen, null)).toEqual(seen);
    // steht die Figur oben, kommt nicht als Geist obenauf, wer darunter oder gleich daneben steht; weiter weg wie bisher
    const ground = [body('unten', 1, 1, 1), body('daneben', 5, 1, 1), body('weg', 9, 1, 1)];
    expect(ground.filter((s) => !ghostless(s, deck, true)).map((s) => s.id)).toEqual(['weg']);
    expect(ground.filter((s) => ghostless(s, deck, false))).toEqual([]); // die Figur unten: alle wie bisher
    expect(ground.filter((s) => ghostless(s, null, true))).toEqual([]);
    const sc = {
      bodies: new Map([['fuchs', { x: 1, y: 1, z: 1, hop: 0 }]]),
      rides: [{ id: 'ride:seilzug', x: 4, y: 1, z: 5 }], // der Korb oben im Loch
      explored: () => true,
    };
    const animals = new Map([['fuchs', { species: Object.keys(SPECIES)[0] as keyof typeof SPECIES }]]);
    expect(seenOf({}, sc, animals, deck).map((s) => s.id)).toEqual(['fuchs']);
    expect(seenOf({}, sc, animals).map((s) => s.id)).toEqual(['fuchs', 'ride:seilzug']);
    // die Figur oben: Der Fuchs darunter zählt für kleine Bäume weiter (die Krone hält `wideSeen` ganz, `ghostless`
    // den Geist zurück)
    expect(seenOf({ deck: {} }, sc, animals, deck).map((s) => [s.id, s.roofed])).toEqual([['fuchs', true]]);
    expect(seenOf({}, sc, animals, deck).map((s) => [s.id, s.roofed])).toEqual([['fuchs', undefined]]);
  });

  it('2D: steht die Figur oben, scheint die Krone unter ihr nicht durch (`wideSeen`, `wideAlphas` mit `up`); andere Dinge und unten wie bisher', () => {
    // Dach von 3 bis 5 über den Feldern, Büschel obenauf; dahinter (Reihe -1) ein Tier darunter
    const crown: Box[] = [
      [0, 0, 3, 4, 4, 2, '#000000', '#000000', 'see'],
      [3, 1, 5, 1, 1, 0.25, '#000000', '#000000', 'see'],
    ];
    const roofed = [{ row: 3, boxes: crown }];
    const under = body('tier', 1, -1, 1);
    expect(covers(boxRect(crown[0]!), 3, [under])).toBe(true);
    expect(wideAlphas(crown, 3, [under], 1)).toEqual([CROWN_SEE, 1]); // unten: wie bisher
    expect(wideAlphas(crown, 3, [under], 1, 5)).toBeNull(); // oben: ganz, aus dem Cache
    expect(wideSeen(roofed[0]!, [under], 5)).toEqual([]);
    expect(wideSeen(roofed[0]!, [under], 2)).toEqual([under]); // eine andere Höhe ist nicht diese Ebene
    expect(wideSeen(roofed[0]!, [under])).toEqual([under]);
    const other: Box[] = [[0, 0, 0, 2, 2, 4, '#000000', '#000000', 'see']]; // ein kleiner Baum unten
    expect(wideAlphas(other, 3, [under], 1, 5)).not.toBeNull();
  });

  it('3D: wessen Durchblick an die Ebene reicht (`deckCovers`), darunter, dahinter und gleich daneben; davor und weit weg nicht', () => {
    const eye: [number, number, number] = [2, 16, 14]; // vorn oben (Süden, große z)
    const t = (x: number, y: number, z: number) => [x + 0.5, z + SEE_LIFT, y + 0.5] as const;
    expect(deckCovers(eye, t(1, 1, 1), deck)).toBe(true); // darunter
    expect(deckCovers(eye, t(1, -3, 1), deck)).toBe(true); // dahinter
    expect(deckCovers(eye, t(5, 2, 1), deck)).toBe(true); // gleich daneben, unter dem Rand
    expect(deckCovers(eye, t(1, 8, 1), deck)).toBe(false); // davor
    expect(deckCovers(eye, t(12, 2, 1), deck)).toBe(false); // weit daneben
  });

  it('3D: Ziele außer der Figur nie oben auf der Ebene; steht die Figur oben, nichts, was die Ebene verdeckt; unten wie bisher', () => {
    const eye: [number, number, number] = [2, 16, 14];
    const bodies = [
      { id: 'unter', x: 1, y: 1, z: 1 },
      { id: 'davor', x: 1, y: 8, z: 1 },
      { id: 'oben', x: 2, y: 2, z: 5 },
      { id: 'flug', x: 1, y: 2, z: 6.2 },
    ];
    const ids = (up: boolean, d: Deck | null = deck) => levelTargets(bodies, eye, d, up).map((b) => b.id);
    expect(ids(true)).toEqual(['davor']);
    // die Figur unten: Was über der Ebene fliegt (Gondel, Glitzi), behält den Durchblick; es reicht nicht an ihr Laub
    expect(ids(false)).toEqual(['unter', 'davor', 'flug']);
    expect(ids(true, null)).toEqual(['unter', 'davor', 'oben', 'flug']);
  });

  it('3D: der schnelle Ausschluss von `deckCovers` sagt dasselbe wie das Abtasten jedes Punkts', () => {
    const slow = (eye: readonly [number, number, number], t: readonly [number, number, number]) =>
      crossesCrown(
        eye,
        t,
        (x, y, h) => h <= deck.z + DECK_LEVEL.above && nearDeck(deck, Math.floor(x), Math.floor(y), DECK_LEVEL.reach),
      );
    const eyes = [
      [2, 16, 14],
      [-6, 12, 9],
      [10, 4, -8],
      [1.5, 5.2, 1.5],
    ] as const;
    const steps = Array.from({ length: 15 }, (_, i) => -10 + 1.5 * i);
    const targets = steps.flatMap((y) =>
      steps.flatMap((x) => [0.6, 4.9, 5.4, 8].map((h) => [x + 0.5, h, y + 0.5] as const)),
    );
    let hits = 0,
      n = 0;
    for (const eye of eyes)
      for (const t of targets) {
        const want = slow(eye, t);
        n++;
        if (want) hits++;
        expect(deckCovers(eye, t, deck), `${eye.join(',')} -> ${t.join(',')}`).toBe(want);
      }
    expect(n).toBeGreaterThan(3000);
    expect(hits).toBeGreaterThan(500);
    expect(n - hits).toBeGreaterThan(500);
  });
});

// Boden für den gemalten Schatten eines Dings in der Luft (#210 J2)
describe('Boden unter einem Ding in der Luft', () => {
  const tree = { deco: 'tree', tree: 'oak', h: 1, ground: 'grass' };
  const cell = (x: number, y: number) =>
    x === 3 && y === 3
      ? tree
      : x >= 20
        ? { h: 0, ground: 'sky' }
        : x === 10
          ? { h: 0, ground: 'water' }
          : { h: 1, ground: 'grass' };
  const world = { cell } as never;

  it('Oberfläche des Felds, Wasser auf seiner Höhe im Bild, kein Boden über dem Himmel', () => {
    const at = groundUnder(world, 9, null);
    expect(at(6.5, 6.5)).toBe(1);
    expect(at(10.5, 6.5)).toBe(0.8); // WATER_TOP
    expect(at(21.5, 6.5)).toBeNull();
  });

  it('Laub einer Krone: in ihrer Hülle und in großen Kronen eines Pakets, sonst nicht', () => {
    const leaves = leavesAt(world);
    expect(leaves(3.5, 3.5, 2.5)).toBe(true);
    expect(leaves(3.5, 3.5, 1 + TREE_HULL.oak.z + 0.1)).toBe(false);
    expect(leaves(6.5, 3.5, 2.5)).toBe(false);
    const big = leavesAt(world, (x, _y, h) => x > 12 && x < 13 && h < 4.2);
    expect(big(12.5, 1.5, 4)).toBe(true);
    expect(big(12.5, 1.5, 4.5)).toBe(false);
  });

  it('die Ebene einer Welt (Krone des Riesenbaums), nur unter dem Ding und über ihren Feldern', () => {
    const deck = { z: 6, cells: [[7, 7]] as const };
    expect(groundUnder(world, 9, deck)(7.5, 7.5)).toBe(6);
    expect(groundUnder(world, 9, deck)(8.5, 7.5)).toBe(1);
    expect(groundUnder(world, 5, deck)(7.5, 7.5)).toBe(1); // unter der Ebene
  });

  it('die Oberseite dessen, was auf dem Feld steht (Block, Busch, Stamm), nicht höher als das Ding', () => {
    const things = (x: number, y: number, below: number) => {
      const top = x >= 5.2 && x <= 5.8 && y >= 5 && y < 6 ? 2.2 : x >= 6 && x < 7 && y >= 5 && y < 6 ? 6.5 : null;
      return top !== null && top <= below ? top : null;
    };
    const at = groundUnder(world, 5, null, things);
    expect(at(5.5, 5.5)).toBe(2.2); // auf dem Block
    expect(at(5.1, 5.5)).toBe(1); // daneben auf dem Boden (dasselbe Feld)
    expect(at(6.5, 5.5)).toBe(1); // höher als das Ding: zählt nicht (Arm eines Masts über der Gondel)
    expect(groundUnder(world, 9, null, things)(21.5, 5.5)).toBeNull(); // über dem Himmel bleibt nichts
  });
});
