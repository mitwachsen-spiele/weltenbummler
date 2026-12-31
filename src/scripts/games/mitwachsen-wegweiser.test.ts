// Wegweiser zu den Geheimorten (#255 K3): ein Wegweiser auf der Lichtung mit einem Schild je Ort, Bild statt Schrift; ein
// Schild leuchtet nur bei wacher Tür, weiß, nie Gold; drinnen am Geheimweg derselbe Wegweiser mit dem Bett. Hinter dem
// Schalter `WEGWEISER_LIVE` (aus): Ohne ihn, und ohne einen freigeschalteten Ort, bleibt die Welt des Kindes Feld für
// Feld, wie sie ist (dieselben Abdrücke wie mitwachsen-pyramide-live.test.ts und mitwachsen-sand-live.test.ts).
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, GATES, type Point } from '../../data/games/mitwachsen';
import {
  INSIDE_IDS,
  WEGWEISER_LIVE,
  tryInside,
  tryLive,
  tryWegweiser,
  wegweiserOn,
  withoutInside,
  withoutLive,
} from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import { LICHTUNG_HOME } from './mitwachsen-home';
import { signpostIn } from './mitwachsen-dev';
import { STERN_COLORS } from './mitwachsen-inside-stern';
import { SIGN_TO_WALL, wayBackSign } from './mitwachsen-inside-geheim';
import { CUSHION } from './mitwachsen-bedside';
import { BED_STONE } from '../../data/games/mitwachsen-stories';
import { DIR8, SIGN_FRONT, WEGWEISER_AT, dir8, lichtungSigns, signpostCell, signpostOn } from './mitwachsen-wegweiser';
import {
  FLOOR_PLATE,
  INSIDE_REACH,
  WEGWEISER_BILDER,
  WEGWEISER_COLORS,
  WEGWEISER_SIZE,
  boxOf,
  plateAt,
  signRows,
  signpostParts,
  wayBackBody,
  wegweiserBodies,
} from './mitwachsen-wegweiser-look';
import { createWorld, gatePlaces, type World } from './mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  printOf,
  seedRange,
  seedsFor,
} from './test-worlds';
import { geheimOf } from './worlds/pyramide/mitwachsen-pyramide-geheim';

afterEach(() => {
  tryWegweiser(false);
  for (const id of INSIDE_IDS) tryInside(id, false);
  tryLive('sand', false);
  tryLive('wasser', false);
});

const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
const ALL = [...CHILD, SAND_PACK, PYRAMIDE_PACK] as const;
const POST: Point = [LICHTUNG_HOME.bed[0] + WEGWEISER_AT[0], LICHTUNG_HOME.bed[1] + WEGWEISER_AT[1]];
const key = (x: number, y: number) => `${x},${y}`;
/** Schritt in jede Richtung auf der Karte (y nach Süden) */
const DIRS_OF = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;

describe('Schalter (#255 K3)', () => {
  it('WEGWEISER_LIVE ist aus; der Blick hinein schaltet ihn nur im Arbeitsspeicher an', () => {
    expect(WEGWEISER_LIVE).toBe(false);
    expect(wegweiserOn()).toBe(false);
    tryWegweiser();
    expect(wegweiserOn()).toBe(true);
    tryWegweiser(false);
    expect(wegweiserOn()).toBe(false);
  });

  it('ein Wegweiser steht nur mit Schalter und mindestens einem freigeschalteten Ort', () => {
    expect(signpostOn()).toBe(false); // die Pyramide ist seit #234 P11 an, `WEGWEISER_LIVE` bleibt aus: kein Wegweiser
    tryWegweiser();
    // kein Ort an (alle Schalter der Orte aus; den der Pyramide hält `withoutInside` zurück)
    expect(withoutInside('pyramide', signpostOn)).toBe(false);
    // die Pyramide braucht dazu die Wüste; die ist seit #217 Aufgabe 14 an: zum Vergleich zurückgehalten
    withoutLive('sand', () => expect(signpostOn()).toBe(false));
    expect(signpostOn()).toBe(true);
    expect(signpostCell(LICHTUNG_HOME.bed)).toEqual(POST);
    tryWegweiser(false);
    expect(signpostCell(LICHTUNG_HOME.bed)).toBeUndefined();
  });
  it('Blick hinein: `&wegweiser=1` nur der Schalter, `alle` dazu jeder Ort, sonst nichts', () => {
    expect(signpostIn('?entwickler=wolken')).toBeNull();
    expect(signpostIn('?entwickler=wolken&wegweiser=0')).toBeNull();
    expect(signpostIn('?entwickler=wolken&wegweiser=1')).toEqual([]);
    expect(signpostIn('?entwickler=sand&innen=1&wegweiser=alle')).toEqual(STAGE_PLACES.map((p) => p.id));
  });
});

describe('ohne Schalter: der Abdruck der Lichtung bleibt, wie er ist', () => {
  // dieselben Abdrücke wie in mitwachsen-pyramide-live.test.ts (auf main gemessen)
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher a3cf57cb)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5d07e200)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 598611f1)
    [1, 'dcb1b6b0'], // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher aba80184)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher b4c8fa1e)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f2833ed9)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 878068a0)
    [42, '10117023'], // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 69d38e0c)
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket der Pyramide', (seed, print) => {
    expect(printOf(createWorld(seed, [...PACKS, PYRAMIDE_PACK]))).toBe(print);
  });

  it('auch der Schalter der Wegweiser allein ändert nichts, solange kein Ort an ist (alle Pakete, Seed 7)', () => {
    tryWegweiser();
    // #217 Aufgabe 14: Wüste freigeschaltet, ihre Welt kommt dazu (vorher 44cad025, wie in mitwachsen-pyramide-live.test.ts);
    // seit #234 P11 ist die Pyramide an: „kein Ort an“ hält ihren Schalter mit `withoutInside` zurück
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2c4f399f)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5e8a9f2a)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4647774e)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 36638d40)
    expect(withoutInside('pyramide', () => printOf(createWorld(7, ALL, BUILT)))).toBe('d691084b');
  });

  it('die Pyramide an (#234 P11), `WEGWEISER_LIVE` aus: kein Wegweiser, die Lichtung bleibt (alle Pakete, Seed 7)', () => {
    // derselbe Abdruck wie „mit PYRAMIDE_LIVE und ihrem Paket“ in mitwachsen-pyramide-live.test.ts: nur die Gegend der
    // Pyramide kommt dazu, auf der Lichtung steht nichts Neues
    const world = createWorld(7, ALL, BUILT);
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 17e37781)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4af8a0dc)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 9a2b7b10)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 209bd02a)
    expect(printOf(world)).toBe('652ff78b');
    expect(world.cell(...POST).deco).not.toBe('wegweiser');
    expect(wegweiserBodies({ packs: { innen: { wach: ['pyramide'] } }, age: 4 }, world)).toEqual([]);
  });

  it('und ein Ort allein (ohne den Schalter der Wegweiser) stellt keinen auf', () => {
    tryInside('garten'); // Garten oben braucht keinen Welt-Schalter (die Grotte ist immer da)
    const world = createWorld(1, [...PACKS, PYRAMIDE_PACK]);
    expect(world.cell(...POST).deco).not.toBe('wegweiser');
    expect(wegweiserBodies({ packs: {}, age: 4 }, world)).toEqual([]);
  });
});

describe('Platz auf der Wiese', () => {
  const seeds = seedsFor(seedRange(1, 40), [1, 7, 42, 367, 861]);
  it('fern vom Bett, den Plätzen zum Aufwachen, Glitzis Kissen, Klangstein, Trögen und Unterstand', () => {
    const near = (p: Point) => Math.max(Math.abs(p[0] - POST[0]), Math.abs(p[1] - POST[1]));
    expect(near(LICHTUNG_HOME.bed)).toBeGreaterThan(1);
    for (const w of LICHTUNG_HOME.wake) expect(near(w), String(w)).toBeGreaterThan(0);
    for (const p of [CUSHION, BED_STONE, LICHTUNG_HOME.food, LICHTUNG_HOME.water])
      expect(near([LICHTUNG_HOME.bed[0] + p[0], LICHTUNG_HOME.bed[1] + p[1]]), String(p)).toBeGreaterThan(0);
    const { x0, y0, x1, y1 } = LICHTUNG_HOME.shelter;
    expect(POST[0] < x0 || POST[0] > x1 || POST[1] < y0 || POST[1] > y1).toBe(true);
    expect(Math.hypot(WEGWEISER_AT[0], WEGWEISER_AT[1])).toBeLessThanOrEqual(LICHTUNG_HOME.meadow);
  });

  it('vor ihm (3 × 2 Felder nach Süden, so weit die Arme reichen) steht nichts Festes, das eine Tafel verdeckt', () => {
    // Review K3: Bei [−3, −1] stand der Klangstein der Lichtung zwei Reihen davor und verdeckte die Tafeln nach Süden
    expect(SIGN_FRONT).toHaveLength(6);
    const front = new Set(SIGN_FRONT.map(([dx, dy]) => key(POST[0] + dx, POST[1] + dy)));
    const at = (p: Point) => key(LICHTUNG_HOME.bed[0] + p[0], LICHTUNG_HOME.bed[1] + p[1]);
    const fixed = [
      key(...LICHTUNG_HOME.bed),
      ...LICHTUNG_HOME.wake.map((w) => key(...w)),
      at(CUSHION),
      at(BED_STONE),
      key(...LICHTUNG_HOME.food),
      key(...LICHTUNG_HOME.water),
      key(...LICHTUNG_HOME.shelterStem),
    ];
    for (const f of fixed) expect(front.has(f), f).toBe(false);
  });

  it.each(seeds)(
    'Seed %i: ohne Schalter freie Wiese; mit ihm steht nur dort der Wegweiser, sonst bleibt alles',
    (seed) => {
      const before = createWorld(seed, CHILD, BUILT);
      const c = before.cell(...POST);
      expect(c).toMatchObject({ garden: true, ground: 'grass', solid: false });
      expect([null, 'flower']).toContain(c.deco);
      expect([c.way, c.ride, c.rail, c.portal, c.plate, c.roof]).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
      ]);
      // davor (Süden) nichts Festes und keine Deko außer Blumen: Die Tafeln nach Süden bleiben zu sehen
      for (const [dx, dy] of SIGN_FRONT) {
        const f = before.cell(POST[0] + dx, POST[1] + dy);
        expect(f.solid, `${dx},${dy}`).toBe(false);
        expect([null, 'flower'], `${dx},${dy}`).toContain(f.deco);
      }
      tryWegweiser();
      tryInside('garten');
      const after = createWorld(seed, CHILD, BUILT);
      expect(after.cell(...POST)).toMatchObject({ deco: 'wegweiser', solid: true, garden: true, h: c.h });
      // die Lichtung samt Felsring: nur das eine Feld ist anders; Tore, Portale, Klangsteine, Wegsteine, Betten gleich
      const changed: string[] = [];
      for (let y = -60; y <= 60; y++)
        for (let x = -60; x <= 60; x++)
          if (JSON.stringify(before.cell(x, y)) !== JSON.stringify(after.cell(x, y))) changed.push(key(x, y));
      expect(changed).toEqual([key(...POST)]);
      expect([...after.stones]).toEqual([...before.stones]);
      expect([...after.waystones]).toEqual([...before.waystones]);
      expect([...after.portals]).toEqual([...before.portals]);
      expect(after.homes).toEqual(before.homes);
    },
  );
});

describe('Schilder: eins je freigeschaltetem Ort, Bild statt Schrift, leuchtet nur bei wacher Tür', () => {
  const gates = gatePlaces(1);
  const awake = (...wach: string[]) => ({ innen: { wach } });

  it('ohne Schalter keins; ein Ort ohne Schalter hat kein Schild (noch nicht gebaut)', () => {
    tryInside('garten');
    expect(lichtungSigns(POST, gates, awake('garten'), 4)).toEqual([]);
    tryWegweiser();
    // seit #234 P11 ist die Pyramide an: hier nur der Garten, ihren Schalter hält `withoutInside` zurück
    expect(withoutInside('pyramide', () => lichtungSigns(POST, gates, {}, 4).map((s) => s.id))).toEqual(['garten']);
    expect(lichtungSigns(POST, gates, {}, 4).map((s) => s.id)).toEqual(['pyramide', 'garten']);
  });

  it('in der Reihe der Tür-Kette, je Ort sein eigenes Bild', () => {
    tryWegweiser();
    tryLive('sand');
    tryLive('wasser'); // das Riff hängt seit #235 W0 am Schalter der Wasserwelt
    for (const id of INSIDE_IDS) tryInside(id);
    const ids = lichtungSigns(POST, gates, {}, 4).map((s) => s.id);
    expect(ids).toEqual(STAGE_PLACES.map((p) => p.id));
    const pictures = ids.map((id) => JSON.stringify(WEGWEISER_BILDER[id]));
    expect(new Set(pictures).size).toBe(ids.length);
  });

  it('leuchtet nur, wenn die Tür wach ist: wach im Spielstand, Stufe 4, Ort an', () => {
    tryWegweiser();
    tryInside('garten');
    // seit #234 P11 ist die Pyramide an: hier nur Garten und Eisgrotte, ihren Schalter hält `withoutInside` zurück
    const lit = (packs: Readonly<Record<string, unknown>>, age: 3 | 4) =>
      withoutInside('pyramide', () => lichtungSigns(POST, gates, packs, age).map((s) => s.lit));
    expect(lit({}, 4)).toEqual([false]); // schläft: matt
    expect(lit(awake('garten'), 4)).toEqual([true]);
    expect(lit(awake('garten'), 3)).toEqual([false]); // Stufe heruntergestellt: schläft
    expect(lit(awake('pyramide'), 4)).toEqual([false]); // die Tür eines anderen Orts
    tryInside('eisgrotte');
    expect(lit(awake('eisgrotte'), 4)).toEqual([false, true]);
  });

  it('weiß wie der Wach-Stern, nie Gold; matt ohne Schein, leuchtend mit weichem Schein', () => {
    expect(WEGWEISER_COLORS.lit).toBe(STERN_COLORS.arm);
    expect(WEGWEISER_COLORS.litFrame).toBe(STERN_COLORS.core);
    const all = [
      ...Object.values(WEGWEISER_COLORS),
      ...Object.values(WEGWEISER_BILDER).flatMap((p) => p.map((s) => s[4])),
    ].map((c) => c.toLowerCase());
    expect(all).not.toContain(ACTION_GOLD.toLowerCase());
    const halo = (lit: boolean) =>
      signpostParts([{ id: 'garten', to: 0, lit }])
        .filter((p) => p[9]?.halo)
        .map((p) => p[6]);
    expect(halo(false)).toEqual([]);
    expect(halo(true)).toEqual([WEGWEISER_COLORS.lit]);
  });
});

describe('Richtung: jedes Schild zeigt zum Tor der Welt seines Orts, in jeder Lage der Tore', () => {
  it('acht Richtungen', () => {
    expect(dir8(1, 0)).toBe(0);
    expect(dir8(1, 1)).toBe(1);
    expect(dir8(0, 5)).toBe(2);
    expect(dir8(-3, 0)).toBe(4);
    expect(dir8(0, -2)).toBe(6);
    expect(dir8(2, -2)).toBe(7);
    expect(dir8(10, -3)).toBe(0); // 17° über Osten: Osten
  });

  const angle = ([x, y]: Point) => Math.atan2(y, x);
  const off = (a: number, b: number) => Math.abs(((a - b + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);

  it.each(seedsFor(seedRange(1, 300), seedRange(1, 40)))('Seed %i: höchstens 22,5° neben dem Tor', (seed) => {
    tryWegweiser();
    tryLive('sand');
    tryLive('wasser'); // das Riff hängt seit #235 W0 am Schalter der Wasserwelt
    for (const id of INSIDE_IDS) tryInside(id);
    const gates = gatePlaces(seed);
    const signs = lichtungSigns(POST, gates, {}, 4);
    expect(signs).toHaveLength(STAGE_PLACES.length);
    for (const s of signs) {
      const gate = gates.get(STAGE_PLACES.find((p) => p.id === s.id)!.gate)!;
      const truth = angle([gate.mid[0] - POST[0], gate.mid[1] - POST[1]]);
      expect(off(angle(DIR8[s.to]!), truth), `${s.id} ${gate.id}`).toBeLessThanOrEqual(Math.PI / 8 + 1e-9);
      // die Tafel sitzt am Ende des Arms genau in dieser Richtung
      expect(off(angle(plateAt(s.to)), angle(DIR8[s.to]!))).toBeLessThan(1e-9);
    }
  });

  /**
   * Im Bild von Süden (2D: ein Feld nach Norden rückt 44/40 Höhen nach oben, TILE_D zu LEVEL_H in front.ts; 3D: tan 55°
   * ≈ 1,43, `TILT_DEG` in mitwachsen-camera.ts): die Fläche einer Tafel und alles, was näher zur Kamera liegt
   */
  const SLOPES = [44 / 40, 1.43];
  type Box = ReturnType<typeof boxOf>;
  const sliced = (b: Box): Box[] => {
    const n = Math.max(1, Math.ceil((b.y1 - b.y0) / 0.05 - 1e-9));
    return Array.from({ length: n }, (_, i) => ({
      ...b,
      y0: b.y0 + ((b.y1 - b.y0) * i) / n,
      y1: b.y0 + ((b.y1 - b.y0) * (i + 1)) / n,
    }));
  };
  const all = (seed: number) => {
    tryWegweiser();
    tryLive('sand');
    tryLive('wasser'); // das Riff hängt seit #235 W0 am Schalter der Wasserwelt
    for (const id of INSIDE_IDS) tryInside(id);
    return lichtungSigns(POST, gatePlaces(seed), {}, 4);
  };

  it.each(seedsFor(seedRange(1, 300), seedRange(1, 40)))(
    'Seed %i: im Bild von Süden (2D und 3D) liegt nichts vor einem Bild, kein Arm, keine Tafel, nicht der Pfosten',
    (seed) => {
      const signs = all(seed);
      const rows = signRows(signs);
      const boxes = signpostParts(signs).map(boxOf);
      const { plateW: W, plateH: H, plateD: D } = WEGWEISER_SIZE;
      for (const r of rows) {
        const face = r.at[1] + D / 2;
        // die Teile der Tafel selbst: Rahmen, Feld, Bild
        const own = (b: Box) =>
          b.x0 >= r.at[0] - W / 2 - 1e-6 &&
          b.x1 <= r.at[0] + W / 2 + 1e-6 &&
          b.y0 >= r.at[1] - D / 2 - 1e-6 &&
          b.y1 <= face + 0.02 &&
          b.z0 >= r.z - 1e-6 &&
          b.z1 <= r.z + H + 1e-6;
        for (const b of boxes.filter((x) => !own(x)).flatMap(sliced))
          for (const k of SLOPES) {
            if (b.y1 <= face + 1e-9) continue; // dahinter
            const [lo, hi] = [r.z - k * face, r.z + H - k * face];
            // nur das Stück vor der Fläche
            const hit =
              b.x0 < r.at[0] + W / 2 &&
              b.x1 > r.at[0] - W / 2 &&
              b.z0 - k * b.y1 < hi &&
              b.z1 - k * Math.max(b.y0, face) > lo;
            expect(hit, `${r.sign.id} hinter ${JSON.stringify(b)} bei ${k}`).toBe(false);
          }
      }
    },
  );

  it('der Stapel bleibt niedrig: im Bild von Süden höchstens 3,75 Höhen über dem Fuß (vor Review K3 bis 4,3)', () => {
    // Review K3: Bei sieben Schildern stand die oberste Tafel in 3D hinter der Leiste mit dem Namen
    let top = 0;
    for (const seed of seedsFor(seedRange(1, 300), seedRange(1, 40)))
      for (const b of signpostParts(all(seed)).map(boxOf)) top = Math.max(top, ...SLOPES.map((k) => b.z1 - k * b.y0));
    expect(top).toBeLessThanOrEqual(3.75);
  });

  it('zeigen mehrere in dieselbe Richtung, hängt die nächste in der Reihe der Kette am längeren Arm weiter draußen', () => {
    const rows = signRows([
      { id: 'pyramide', to: 6, lit: false },
      { id: 'garten', to: 6, lit: false },
      { id: 'riff', to: 0, lit: false },
    ]);
    const at = Object.fromEntries(rows.map((r) => [r.sign.id, r.at]));
    expect(at['pyramide']).toEqual(plateAt(6));
    expect(at['garten']).toEqual(plateAt(6, 2 * WEGWEISER_SIZE.arm));
    expect(at['riff']).toEqual(plateAt(0));
  });

  it('der Arm zeigt wirklich hin: seine Teile liegen in Richtung der Tafel, für alle acht Richtungen', () => {
    for (let to = 0; to < 8; to++) {
      const parts = signpostParts([{ id: 'riff', to, lit: false }]);
      const [dx, dy] = DIR8[to]!;
      // Teil: [vorn (−y), rechts (x), unten, Länge, Breite, Höhe]; Mitte jedes Teils außer dem Pfosten
      const centres = parts.slice(2).map((p) => [p[1] + p[4] / 2, -(p[0] + p[3] / 2)] as const);
      for (const [x, y] of centres) expect(x * dx + y * dy, `Richtung ${to}`).toBeGreaterThan(0);
    }
  });

  // die Tore der gebauten Welt (alle Pakete, alle Schalter an), nicht nur `gatePlaces`; dazu Lagen, in denen der Wald vor
  // der Höhle kommt (Review K3)
  const waldFirst = seedRange(1, 80)
    .filter((seed) => {
      const order = [...gatePlaces(seed).keys()];
      return order.indexOf('wald') < order.indexOf('hoehle');
    })
    .slice(0, 2);
  it('es gibt Lagen, in denen der Wald vor der Höhle kommt', () => expect(waldFirst).toHaveLength(2));
  it.each([1, 42, ...waldFirst])('Seed %i: in der gebauten Welt zeigt jedes Schild zum Tor seiner Welt', (seed) => {
    tryWegweiser();
    tryLive('sand');
    tryLive('wasser'); // das Riff hängt seit #235 W0 am Schalter der Wasserwelt
    for (const id of INSIDE_IDS) tryInside(id);
    const world = createWorld(seed, ALL, BUILT);
    expect(world.cell(...POST).deco).toBe('wegweiser');
    const [body] = wegweiserBodies({ packs: {}, age: 4 }, world);
    expect(body).toMatchObject({ x: POST[0], y: POST[1] });
    const signs = body!.key.split(':')[2]!.split(',');
    expect(signs).toHaveLength(STAGE_PLACES.length);
    for (const s of signs) {
      const [, id, to] = /^([a-z]+)(\d)[+-]$/.exec(s)!;
      const place = STAGE_PLACES.find((p) => p.id === id)!;
      const gate = world.gates.get(place.gate)!;
      const truth = angle([gate.mid[0] - POST[0], gate.mid[1] - POST[1]]);
      expect(off(angle(DIR8[Number(to)]!), truth), `${id} ${place.gate}`).toBeLessThanOrEqual(Math.PI / 8 + 1e-9);
    }
  });

  it('jedes Tor jeder Lage ist eins der Spiel-Tore', () => {
    expect([...gatePlaces(1).keys()].sort()).toEqual(GATES.map((g) => g.id).sort());
    for (const p of STAGE_PLACES) expect(GATES.map((g) => g.id)).toContain(p.gate);
  });
});

describe('2D und 3D gleich: ein Körper für beide Ansichten', () => {
  it('der Wegweiser ist ein Körper mit festen Teilen; Leuchten ändert nur die Tafel und den Schlüssel der Form', () => {
    tryWegweiser();
    tryInside('garten');
    const world = createWorld(1, PACKS);
    const [sleeping] = wegweiserBodies({ packs: {}, age: 4 }, world);
    const [lit] = wegweiserBodies({ packs: { innen: { wach: ['garten'] } }, age: 4 }, world);
    expect(sleeping).toMatchObject({ id: 'wegweiser', x: POST[0], y: POST[1], dir: 'n', fixed: true });
    expect(lit!.key).not.toBe(sleeping!.key);
    expect(lit!.parts).toHaveLength(sleeping!.parts.length);
    const diff = lit!.parts.filter((p, i) => JSON.stringify(p) !== JSON.stringify(sleeping!.parts[i]));
    expect(diff.map((p) => p[6])).toEqual([WEGWEISER_COLORS.litFrame, WEGWEISER_COLORS.lit]);
    // dieselbe Liste speist 2D (mitwachsen-render.ts) und 3D (mitwachsen-3d.ts): `rides` in larmic-mitwachsen.ts
  });
});

describe('drinnen am Geheimweg derselbe Wegweiser mit dem Bett', () => {
  /** Die Pyramide gebaut (Wüste, Pyramide und Wegweiser nur hier an) */
  function pyramid(): World {
    tryLive('sand');
    tryInside('pyramide');
    return createWorld(1, [...PACKS, SAND_PACK, PYRAMIDE_PACK]);
  }

  it('ohne Schalter keiner', () => {
    const world = pyramid();
    const [g] = geheimOf(world);
    expect(g).toBeDefined();
    expect(wayBackSign(world, g!)).toBeUndefined();
  });

  it('neben der Reihe vor der Käferwand, am Rand zur Wand, der Arm zeigt an ihr entlang zur Käferwand, die Tafel zu Jonas', () => {
    const world = pyramid();
    tryWegweiser();
    const [g] = geheimOf(world);
    const sign = wayBackSign(world, g!)!;
    expect(sign).toBeDefined();
    const cell: Point = [Math.floor(sign.at[0]), Math.floor(sign.at[1])];
    expect(world.cell(...cell).solid).toBe(false);
    expect(world.realm(...cell)).toBe('pyramide');
    // gleich neben der Reihe davor, nicht auf ihr
    const ends = [g!.from[0]!, g!.from.at(-1)!];
    expect(ends.some((p) => Math.abs(p[0] - cell[0]) + Math.abs(p[1] - cell[1]) === 1)).toBe(true);
    expect(g!.from.some((p) => p[0] === cell[0] && p[1] === cell[1])).toBe(false);
    // Arm zur Mitte der Wand
    const wall = g!.wall.reduce(
      (m, p) => [m[0] + (p[0] + 0.5) / g!.wall.length, m[1] + (p[1] + 0.5) / g!.wall.length],
      [0, 0],
    );
    const [dx, dy] = DIR8[sign.to]!;
    expect(dx * (wall[0] - sign.at[0]) + dy * (wall[1] - sign.at[1])).toBeGreaterThan(0);
    // Tafel gegen die Laufrichtung in die Wand: zu Jonas
    expect({ n: 's', s: 'n', e: 'w', w: 'e' }[g!.into]).toBe(sign.facing);
    expect(SIGN_TO_WALL).toBeLessThan(0.5);
  });

  it('dasselbe Bild wie auf der Lichtung (das Bett), nicht leuchtend, mit einer Platte im Boden für den Blick von oben', () => {
    const body = wayBackBody('kaefer', [10.84, 12.5], 1, 1, 'w');
    const post = signpostParts([{ id: 'bett', to: 1, lit: false }], 'w', INSIDE_REACH);
    expect(body.parts.slice(0, post.length)).toEqual(post);
    expect(body.parts.length).toBeGreaterThan(post.length); // die Platte im Boden
    expect(body.parts.some((p) => p[9]?.halo)).toBe(false);
    expect(body).toMatchObject({ x: 10.34, y: 12, z: 1, dir: 'n' });
  });

  it('die Platte im Boden: so groß wie bei der Pyramide, neben dem Pfosten zu Jonas hin, ganz im Feld (Review K3)', () => {
    for (const facing of ['n', 's', 'e', 'w'] as const) {
      const at: Point = [10.5 - 0.34 * DIRS_OF[facing][0], 12.5 - 0.34 * DIRS_OF[facing][1]];
      const body = wayBackBody('kaefer', at, 1, 0, facing);
      const post = signpostParts([{ id: 'bett', to: 0, lit: false }], facing, INSIDE_REACH);
      const [frame] = body.parts.slice(post.length).map(boxOf);
      expect(frame!.x1 - frame!.x0).toBeCloseTo(FLOOR_PLATE.size);
      expect(frame!.y1 - frame!.y0).toBeCloseTo(FLOOR_PLATE.size);
      expect(frame!.z1).toBeLessThan(0.05);
      // zu Jonas hin (Seite der Tafel), der Pfosten steht nicht darauf
      const [cx, cy] = [(frame!.x0 + frame!.x1) / 2, (frame!.y0 + frame!.y1) / 2];
      expect(cx * DIRS_OF[facing][0] + cy * DIRS_OF[facing][1]).toBeGreaterThan(0);
      const p = WEGWEISER_SIZE.post / 2;
      expect(frame!.x0 > p || frame!.x1 < -p || frame!.y0 > p || frame!.y1 < -p).toBe(true);
      // ganz im Feld des Pfostens (at liegt in Feld [10, 12])
      expect(at[0] + frame!.x0).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(at[0] + frame!.x1).toBeLessThanOrEqual(11 + 1e-9);
      expect(at[1] + frame!.y0).toBeGreaterThanOrEqual(12 - 1e-9);
      expect(at[1] + frame!.y1).toBeLessThanOrEqual(13 + 1e-9);
    }
  });
});
