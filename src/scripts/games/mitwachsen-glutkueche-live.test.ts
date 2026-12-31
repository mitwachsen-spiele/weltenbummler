// Die Gegend der Glutküche (#255 X4b, der Geheimort der Lava-Welt an der Stelle weit weg, Plan docs/games/glutkueche.md).
// Solange ihr Schalter `GLUTKUECHE_LIVE` aus ist, ändert sich an der Welt des Kindes nichts: dieselben Abdrücke wie in
// mitwachsen-eisgrotte-live.test.ts, auch mit dem Paket der Glutküche in der Liste. Ändert eine Lieferung von X4 sie
// ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit dem Schalter ändert sich draußen nur die Lava-Welt, und dort
// nur die zwei Felder der Ofenklappe am Westfuß der Insel des Kochtopfbergs und die acht Platten über die Lava davor
// (begehbar, vom Kachelofen-Bett aus erreichbar); die Küche selbst liegt im Platz weit weg.
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) steht die Tür
// auch ohne den Schalter in ihrer Welt (`TUEREN_LIVE`); die Abdrücke „ohne Schalter“ unten gelten darum wie vor #327 mit
// `withoutTueren` (sonst ändert sich nichts), was die verschlossene Tür ändert, prüft mitwachsen-tueren-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../data/games/mitwachsen-geheimorte';
import { GLUTKUECHE_LIVE, insideOn, tryInside, withoutTueren } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import { LAVA } from '../../data/games/worlds/lava/mitwachsen-lava';
import {
  BAHN_PACK,
  BUILT,
  EISGROTTE_PACK,
  GARTEN_PACK,
  GLUTKUECHE_PACK,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  printOf,
  reachable,
  seedsFor,
} from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';
import { lavaPlan } from './worlds/lava/mitwachsen-lava';
import { lakeBubbles, lavaField } from './worlds/lava/mitwachsen-lava-wetter';
import { frontBelow } from './mitwachsen-glut-2d';
import { KLAPPE_CELL, OFENKLAPPE, PLATTE_CELL, PLATTEN, ofenklappeAt } from './worlds/lava/mitwachsen-glutkueche-tuer';
import { ofenklappeOf } from './worlds/lava/mitwachsen-glutkueche-tuer-look';

afterEach(() => tryInside('glutkueche', false));

const GLUTKUECHE = REGIONS.find((r) => r.id === 'glutkueche') as Region;
const ALL = [
  ...PACKS,
  BAHN_PACK,
  WOLKEN_PACK,
  LAVA_PACK,
  WALD_PACK,
  SAND_PACK,
  PYRAMIDE_PACK,
  GARTEN_PACK,
  EISGROTTE_PACK,
  GLUTKUECHE_PACK,
] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;

describe('Gegend `glutkueche` (Geheimort an der Stelle weit weg)', () => {
  it('liegt in der Lava-Welt, weit weg, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(GLUTKUECHE).toMatchObject({ within: 'lava', inside: 'glutkueche', far: 'glutkueche', herd: 0, animals: [] });
    expect([GLUTKUECHE.behind, GLUTKUECHE.room, roomOf(GLUTKUECHE)]).toEqual([undefined, undefined, undefined]);
    expect(GLUTKUECHE_LIVE).toBe(false);
    expect(insideOn('glutkueche')).toBe(false);
    expect(gateOfRegion('glutkueche')).toBe('lava');
    expect(STAGE_PLACES.find((p) => p.id === 'glutkueche')).toMatchObject({ gate: 'lava', minAge: 4 });
    expect(FAR_SLOTS.glutkueche.host).toBe('lava');
  });
});

describe('ohne GLUTKUECHE_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-eisgrotte-live.test.ts, hier dazu mit dem Paket der Glutküche
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher a3cf57cb)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 5d07e200)
    [1, '457d093d'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher b4c8fa1e)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher f2833ed9)
    [42, '581ab78a'],
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket der Glutküche', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...PACKS, GLUTKUECHE_PACK])))).toBe(print);
  });

  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 17e37781)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4af8a0dc)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 1a5d9840)
    [7, '982be5fd'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher d02bdf4e)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 1d28f091)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher c5fa0768)
    [861, 'c18e35b8'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher f5f79232)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher dc3f66af)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 733749a3)
    [367, '37387645'],
  ])(
    'Seed %i mit allen Paketen samt Wüste, Pyramide, Garten, Eisgrotte und Glutküche, ganz gebautem Gleis',
    (seed, print) => {
      expect(printOf(withoutTueren(() => createWorld(seed, ALL, BUILT)))).toBe(print);
    },
  );

  // die Welt, die das Kind wirklich hat (Stufe 3: das Paket der Pyramide kommt nie, `insideWanted`): mit dem Paket der
  // Glutküche in der Liste dieselben Abdrücke wie vor #234 P11
  const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2c4f399f)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 5e8a9f2a)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 8e5e9242)
    [7, '66665ae9'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 38ea1070)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher cf798f88)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 370f149d)
    [861, 'cb4ad62d'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 279235b3)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher b0b08978)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 044cb470)
    [367, '4f13030e'],
  ])('Seed %i wie beim Kind auf Stufe 3: alle Pakete samt Wüste und Glutküche, ohne Pyramide', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...CHILD, SAND_PACK, GLUTKUECHE_PACK], BUILT)))).toBe(print);
  });

  it('ohne Schalter keine Glutküche, auch mit dem Paket: seit #327 meldet die Lava-Welt nur die verschlossene Klappe', () => {
    const w = createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]);
    expect(w.insides?.has('glutkueche') ?? false).toBe(false);
    expect(w.doors?.get('glutkueche')?.open({ innen: { wach: ['glutkueche'] } }, 4)).toBe(false);
    expect(withoutTueren(() => createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK])).doors?.has('glutkueche')).toBe(false);
  });
});

/** Felder, die sich zwischen zwei Welten im Umkreis `r` um `at` unterscheiden */
function changes(a: World, b: World, at: readonly [number, number], r: number): string[] {
  const out: string[] = [];
  for (let y = at[1] - r; y <= at[1] + r; y++)
    for (let x = at[0] - r; x <= at[0] + r; x++)
      if (JSON.stringify(a.cell(x, y)) !== JSON.stringify(b.cell(x, y))) out.push(`${x},${y}`);
  return out.sort();
}

describe('Grundriss: Klappe am Westfuß der Insel, Platten über die Lava (in jedem Seed gleich)', () => {
  const plan = lavaPlan();
  const kind = (u: number, o: number) => plan.get(`${u},${o}`)?.kind;

  it('die Klappe sitzt auf der Insel des Kochtopfbergs, an ihrem Rand, hinter ihr die Insel', () => {
    for (const [u, o] of OFENKLAPPE.gate) {
      expect(kind(u, o), `${u},${o}`).toBe('cliff');
      expect(kind(u - OFENKLAPPE.out[0], o - OFENKLAPPE.out[1])).toBe('cliff'); // dahinter der Berg
      expect(kind(u + OFENKLAPPE.out[0], o + OFENKLAPPE.out[1])).toBe('lava'); // davor die Lava des Sees
    }
    // nicht vorn, wo der Lavafall in den See fällt (vorn heißt zum Bett hin: in der Spalte des Bergs, kleiner `o`)
    expect(OFENKLAPPE.gate.every(([u]) => u !== LAVA.berg[0])).toBe(true);
  });

  it('die Platten: zwei breit, vom Krustensaum des Westufers bis vor die Klappe, vorher alles Lava des Sees', () => {
    expect(PLATTEN).toHaveLength(8);
    for (const [u, o] of PLATTEN) expect(kind(u, o), `${u},${o}`).toBe('lava');
    const west = Math.min(...PLATTEN.map(([u]) => u));
    for (const [, o] of OFENKLAPPE.gate) expect(['crust', 'floor']).toContain(kind(west - 1, o)); // das Ufer
    // höchstens 4 Platten lang (Hub-Seite: „ein kurzer Weg“)
    expect(new Set(PLATTEN.map(([u]) => u)).size).toBeLessThanOrEqual(4);
  });

  it('weder auf dem Steg des Topfboots noch vor ihm (dort liegt das Boot)', () => {
    const near = (a: readonly [number, number], b: readonly [number, number]) =>
      Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1;
    for (const p of [...PLATTEN, ...OFENKLAPPE.gate]) expect(near(p, LAVA.topf.halt), p.join(',')).toBe(false);
  });

  it('Platten und Klappe in der Farbe und Höhe der Welt: Platten auf der Höhe der Lava, die Klappe auf der der Insel', () => {
    expect(PLATTE_CELL).toMatchObject({ h: 0, ground: 'basalt', solid: false, region: 'lava', trail: true });
    expect(KLAPPE_CELL).toMatchObject({ h: 1, ground: 'basalt', solid: true, region: 'lava', deco: null });
  });
});

describe('mit dem Schalter: nur Ofenklappe und Platten, die Küche weit weg', () => {
  it.each([1, 42, 96, 7])(
    'Seed %i: draußen ändern sich genau die zwei Felder der Klappe und die acht Platten, vom Bett aus erreichbar',
    (seed) => {
      const before = withoutTueren(() => createWorld(seed, [LAVA_PACK])); // wie vor #327: ohne Tür
      tryInside('glutkueche');
      const after = createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]);
      expect(after.homes.lava.bed).toEqual(before.homes.lava.bed);
      const way = after.insides!.get('glutkueche')!;
      expect(way.gate).toHaveLength(2);
      const bed = after.homes.lava.bed;
      // die ganze Lava-Welt liegt in 60 Feldern um ihr Bett (Krater 33 × 40 samt Rand)
      const changed = changes(before, after, bed, 70);
      expect(changed).toHaveLength(way.gate.length + PLATTEN.length);
      for (const p of way.gate) expect(changed).toContain(key(p));
      for (const p of way.gate) {
        expect(after.cell(...p)).toMatchObject(KLAPPE_CELL);
        expect(before.cell(...p)).toMatchObject({ deco: 'rock', solid: true }); // vorher Fels der Insel
      }
      // davor die Platten: begehbar, in der Lava-Welt, vom Kachelofen-Bett aus zu Fuß erreichbar
      const reach = new Set(reachable(after, ['lava'], after.homes.lava.wake[0]!).map(key));
      for (const k of changed.filter((c) => !way.gate.some((g) => key(g) === c))) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        expect(after.cell(x, y)).toMatchObject(PLATTE_CELL);
        expect(before.cell(x, y)).toMatchObject({ ground: 'lava' });
        expect(after.realm(x, y)).toBe('lava');
        expect(reach.has(k), k).toBe(true);
      }
      for (const p of way.porch) expect(reach.has(key(p))).toBe(true);
      // das Bild nimmt dieselbe Tür (`ofenklappeOf`), und sie ist die Stelle, die der Grundriss nennt
      const k = ofenklappeOf(after)!;
      expect(k).toMatchObject({ gate: way.gate, porch: way.porch });
      // gebaut wird die Küche in ihrem Platz, das Bett drinnen
      const a = FAR_SLOTS.glutkueche.area;
      expect(way.landing.every(([x, y]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1)).toBe(true);
      expect(after.homes.glutkueche.bed).not.toEqual(after.homes.lava.bed);
    },
  );

  // in jedem Seed (tiefer Lauf: 1 bis 40, sonst die Stichprobe): Die Lava-Welt liegt je Seed anders (gerade hinter dem
  // Gang oder daneben), der Grundriss ist derselbe; Klappe, Platten und Blick hinein folgen ihm
  it.each(seedsFor(Array.from({ length: 40 }, (_, i) => i + 1)))(
    'Seed %i: zwei Felder Klappe, davor zwei Platten, Blick hinein zum Berg',
    (seed) => {
      tryInside('glutkueche');
      const w = createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]);
      const k = ofenklappeOf(w)!;
      expect(k.gate).toHaveLength(2);
      k.porch.forEach((p, i) => {
        const g = k.gate[i]!;
        expect(w.cell(...g)).toMatchObject(KLAPPE_CELL);
        expect(w.cell(...p)).toMatchObject(PLATTE_CELL);
        // hinter der Klappe der Fels der Insel
        expect(w.cell(2 * g[0] - p[0], 2 * g[1] - p[1])).toMatchObject({ deco: 'rock', solid: true });
      });
    },
  );

  it('die Reihe der Klappe: von den Platten aus gesehen links nach rechts', () => {
    // eine Abbildung wie gerade hinter dem Gang nach Norden (quer = x, vom Tor weg = −y)
    const at = (u: number, o: number): [number, number] => [u, -o];
    const k = ofenklappeAt(at);
    expect(k.inward).toBe('e'); // zum Berg (nach Osten)
    // Blick nach Osten: links ist Norden (kleineres y), also das Feld mit größerem o zuerst
    expect(k.gate).toEqual([
      [-3, -24],
      [-3, -23],
    ]);
    expect(k.porch).toEqual([
      [-4, -24],
      [-4, -23],
    ]);
  });
});

describe('Blasen im Glutsee (#255 X4b): nie auf den Platten', () => {
  const near = (p: readonly [number, number], q: readonly [number, number]) =>
    Math.abs(p[0] - q[0]) <= 1 && Math.abs(p[1] - q[1]) <= 1;

  it.each([1, 42, 96, 7])('Seed %i: mit dem Schalter keine Blase auf einer Platte oder daneben', (seed) => {
    tryInside('glutkueche');
    const w = createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]);
    const at = lavaField(w)!;
    const plates = PLATTEN.map(([u, o]) => at(u, o));
    const list = lakeBubbles(w);
    expect(list.length).toBeGreaterThan(0);
    for (const b of list) for (const p of plates) expect(near(b, p), `${b.join(',')} bei ${p.join(',')}`).toBe(false);
  });

  it.each([1, 42, 96, 7])(
    'Seed %i: wie vor #327 ohne Schalter liegt die Lava des Plans gebaut als Lava, die Blasen bleiben',
    (seed) => {
      const w = withoutTueren(() => createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]));
      const at = lavaField(w)!;
      // die neue Bedingung (Lava auch in der gebauten Welt) schließt ohne Schalter kein Feld aus, das zählt: im See samt
      // dem Ring eines Felds darum ist jede Lava des Plans gebaut Lava (weiter draußen liegen Krusten und Damm darauf)
      const { lake } = LAVA;
      const inLake = (u: number, o: number) =>
        ((u - lake.at[0]) / (lake.rx + 1.5)) ** 2 + ((o - lake.at[1]) / (lake.ry + 1.5)) ** 2 < 1;
      for (const c of lavaPlan().values())
        if (c.kind === 'lava' && inLake(c.u, c.o)) expect(w.cell(...at(c.u, c.o)).ground, `${c.u},${c.o}`).toBe('lava');
      // und dieselben Stellen wie in der Welt ohne das Paket der Glutküche
      expect(lakeBubbles(w)).toEqual(lakeBubbles(withoutTueren(() => createWorld(seed, [LAVA_PACK]))));
    },
  );
});

describe('Kante der Block-Lava in 2D (#255 X4b): ohne Schalter nirgends', () => {
  it.each([1, 42, 7])('Seed %i: wie vor #327 ohne Schalter vor keinem Lavafeld der Lava-Welt eine Kante', (seed) => {
    const w = withoutTueren(() => createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]));
    const bed = w.homes.lava.bed;
    let lava = 0;
    for (let y = bed[1] - 70; y <= bed[1] + 70; y++)
      for (let x = bed[0] - 70; x <= bed[0] + 70; x++) {
        if (w.cell(x, y).ground !== 'lava') continue;
        lava++;
        expect(frontBelow(w, x, y), `${x},${y}`).toBeNull();
      }
    expect(lava).toBeGreaterThan(100);
  });

  it.each([1, 42, 7])('Seed %i: mit dem Schalter nur vor den Platten', (seed) => {
    tryInside('glutkueche');
    const w = createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]);
    const at = lavaField(w)!;
    const plates = new Set(PLATTEN.map((p) => key(at(...p))));
    const bed = w.homes.lava.bed;
    for (let y = bed[1] - 70; y <= bed[1] + 70; y++)
      for (let x = bed[0] - 70; x <= bed[0] + 70; x++)
        if (w.cell(x, y).ground === 'lava' && frontBelow(w, x, y) !== null)
          expect(plates.has(key([x, y + 1])), `${x},${y}`).toBe(true);
  });
});
