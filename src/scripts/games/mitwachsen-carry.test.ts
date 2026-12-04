import { describe, expect, it } from 'vitest';
import { BASKET_PARTS, BUCKET_PARTS, PUMPKIN_BASKET_PARTS, PUMPKIN_SPARKS } from '../../data/games/mitwachsen';
import { FISH_PARTS } from '../../data/games/mitwachsen-eis';
import { JUG_PARTS, SHROOM_BASKET_PARTS } from '../../data/games/mitwachsen-hoehle';
import { carried, carryKey } from './mitwachsen-carry';
import { SPARKS, choreSparks } from './mitwachsen-glyphs';

const none = { basket: false, shrooms: false, bucket: false, fish: false };

describe('Was die Figur trägt', () => {
  it('Korb mit Beeren oder mit Leuchtpilzen, Eimer (in der Grotte Kanne) und Netz; mit leeren Händen nichts', () => {
    expect(carried(none, 'lichtung')).toEqual([]);
    expect(carried({ ...none, basket: true }, 'hoehle')).toEqual(BASKET_PARTS);
    expect(carried({ ...none, shrooms: true }, 'hoehle')).toEqual(SHROOM_BASKET_PARTS);
    expect(carried({ ...none, bucket: true }, 'lichtung')).toEqual(BUCKET_PARTS);
    expect(carried({ ...none, bucket: true }, 'hoehle')).toEqual(JUG_PARTS); // Tropfwasser trägt sie in der Kanne
    expect(carried({ basket: true, shrooms: false, bucket: true, fish: true }, 'lichtung')).toEqual([
      ...BASKET_PARTS,
      ...BUCKET_PARTS,
      ...FISH_PARTS,
    ]);
  });

  it('in der Lava-Welt liegen Kürbisse im Korb (dasselbe Tragen wie Beeren), der Eimer bleibt ein Eimer; kein Rot', () => {
    expect(carried({ ...none, basket: true }, 'lava')).toEqual(PUMPKIN_BASKET_PARTS);
    expect(carried({ ...none, bucket: true }, 'lava')).toEqual(BUCKET_PARTS);
    expect(carryKey({ ...none, basket: true }, 'lava')).not.toBe(carryKey({ ...none, basket: true }, 'lichtung'));
    // der Korb wie bei den Beeren, nur obenauf Kürbisse statt roter Beeren
    expect(PUMPKIN_BASKET_PARTS.slice(0, 5)).toEqual(BASKET_PARTS.slice(0, 5));
    const red = (c: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
      return r > 150 && g < 90 && b < 90;
    };
    expect(PUMPKIN_BASKET_PARTS.flatMap((p) => [p[6], p[7] ?? p[6]]).filter(red)).toEqual([]);
    // Pflücken am Kürbisbeet und Füllen der Futterkrippe: Kürbis-Funken statt roter Beeren, nie Rot
    const lava = { realm: (x: number) => (x > 0 ? ('lava' as const) : ('lichtung' as const)) };
    const [inLava, outside] = [
      { x: 5, y: 0 },
      { x: -5, y: 0 },
    ];
    for (const kind of ['pick', 'berries'] as const) {
      expect(choreSparks(kind, lava, inLava)).toEqual(PUMPKIN_SPARKS);
      expect(choreSparks(kind, lava, inLava).filter(red)).toEqual([]);
      expect(choreSparks(kind, lava, outside)).toEqual(SPARKS[kind]); // draußen bleiben es Beeren
    }
    expect(choreSparks('pour', lava, inLava)).toEqual(SPARKS.pour);
  });

  it('jede Kombination hat ihren eigenen Schlüssel für das Modell in 3D', () => {
    // der Korb trägt nur eine Sorte; ohne Wasser sieht die Figur in der Grotte aus wie draußen
    const baskets = [{}, { basket: true }, { shrooms: true }];
    const water = [
      { realm: 'lichtung' as const },
      { bucket: true, realm: 'lichtung' as const },
      { bucket: true, realm: 'hoehle' as const },
    ];
    const keys = new Set(
      baskets.flatMap((b) =>
        water.flatMap(({ realm, ...w }) => [false, true].map((fish) => carryKey({ ...none, ...b, ...w, fish }, realm))),
      ),
    );
    expect(keys.size).toBe(3 * 3 * 2);
    expect(carryKey(none, 'hoehle')).toBe('');
  });
});
