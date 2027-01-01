import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import {
  AIR_FROM,
  AIR_MIN,
  AIR_SOLO,
  airAlpha,
  airFall,
  airRadius,
  contactAlpha,
  contactFall,
  contactRadius,
  sunSlope,
} from '../../lib/games/shade';
import {
  CONTACT_LIFT,
  Contacts,
  airDisc,
  airSpot,
  contactQuads,
  contactSpots,
  placeHalos,
  shadeSpot,
  softDisc,
  spotQuads,
} from './mitwachsen-fine-bodies-3d';

describe('Weicher Fleck unter Körpern in 3D', () => {
  it('ist ein weicher Kreis: Mitte voll, außen 0, über den Radius wie in 2D', () => {
    const n = 32;
    const d = softDisc(n);
    const alpha = (x: number, y: number) => d[(y * n + x) * 4 + 3]!;
    expect(alpha(15, 15)).toBeGreaterThan(240);
    expect(alpha(0, 0)).toBe(0);
    expect(alpha(0, 15)).toBeLessThan(20);
    expect(d[0]).toBe(255); // Farbe weiß, sie kommt je Ecke
    expect(alpha(23, 15) / 255).toBeCloseTo(contactFall(Math.hypot(23.5 / n - 0.5, 15.5 / n - 0.5) * 2), 2);
  });

  it('liegt knapp über dem Boden unter jedem Körper, kleiner und blasser beim Hüpfen', () => {
    const { pos, rgba, uv } = contactQuads(
      [
        { x: 2.5, y: 3.5, z: 1, hop: 0, foot: 0.3 },
        { x: 0.5, y: 0.5, z: 2, hop: 0.6, foot: 0.3 },
      ],
      false,
    );
    expect(pos).toHaveLength(2 * 6 * 3);
    expect(uv).toHaveLength(2 * 6 * 2);
    const r = contactRadius(0.3);
    const xs = pos.filter((_, i) => i % 3 === 0).slice(0, 6);
    expect(Math.min(...xs)).toBeCloseTo(2.5 - r);
    expect(Math.max(...xs)).toBeCloseTo(2.5 + r);
    expect(pos[1]).toBeCloseTo(1 + CONTACT_LIFT);
    expect(rgba[3]).toBeCloseTo(contactAlpha(0));
    const hopX = pos.filter((_, i) => i % 3 === 0).slice(6);
    expect(Math.max(...hopX) - 0.5).toBeCloseTo(contactRadius(0.3, 0.6));
    expect(rgba[6 * 4 + 3]).toBeCloseTo(contactAlpha(0.6));
  });

  it('füllt ein Netz je Bild, ohne neue Puffer, und zeigt nichts ohne Körper', () => {
    const c = new Contacts();
    const geo = c.mesh.geometry;
    const before = geo.attributes.position;
    c.update([{ x: 0, y: 0, z: 1, hop: 0, foot: 0.3 }], false);
    expect(geo.drawRange.count).toBe(6);
    expect(c.mesh.visible).toBe(true);
    expect(geo.attributes.position).toBe(before);
    expect(c.mesh.castShadow).toBe(false);
    c.update([], false);
    expect(c.mesh.visible).toBe(false);
    c.update(
      Array.from({ length: 200 }, () => ({ x: 0, y: 0, z: 1, hop: 0, foot: 0.3 })),
      true,
    );
    expect(geo.drawRange.count).toBe(96 * 6); // höchstens 96 Körper
    c.dispose();
  });
});

// Gemalte Schatten liegen dort, wo die Sonne sie hinwirft (#210 J2)
describe('Gemalte Schatten in Sonnenrichtung', () => {
  const slope = sunSlope([-9, 22, 7]);

  it('der Fleck unter einem Körper rückt beim Hüpfen um die Sprunghöhe in Sonnenrichtung, am Boden liegt er darunter', () => {
    const [stand, hop] = contactSpots(
      [
        { x: 2.5, y: 3.5, z: 1, hop: 0, foot: 0.3 },
        { x: 2.5, y: 3.5, z: 1, hop: 0.4, foot: 0.3 },
      ],
      false,
      slope,
    );
    expect(stand).toMatchObject({ x: 2.5, y: 3.5, z: 1 });
    expect(hop!.x).toBeCloseTo(2.5 + 0.4 * slope[0]);
    expect(hop!.y).toBeCloseTo(3.5 + 0.4 * slope[1]);
    expect(hop!.z).toBe(1); // auf dem Boden, nicht in der Luft
    // ohne Sonne (bisherige Aufrufe) genau darunter
    expect(contactSpots([{ x: 1, y: 1, z: 1, hop: 0.4, foot: 0.3 }], false)[0]).toMatchObject({ x: 1, y: 1 });
  });

  it('ein Ding hoch in der Luft: Schatten versetzt auf den Boden, wo die Sonne die Mitte seiner Höhe hinwirft', () => {
    const ballon = { x: 10.5, y: 4.5, z: 7, mid: 1.2, half: 0.6 };
    const s = airSpot(ballon, slope, () => 2)!;
    const lift = 7 + 1.2 - 2;
    expect(s.z).toBe(2);
    expect(s.x).toBeCloseTo(10.5 + lift * slope[0]);
    expect(s.y).toBeCloseTo(4.5 + lift * slope[1]);
    // kleiner als das Ding und blasser als ein Schatten am Boden, je höher, desto mehr
    expect(s.r).toBeCloseTo(airRadius(0.6, 5));
    expect(s.a).toBeCloseTo(airAlpha(5));
    const higher = airSpot({ ...ballon, z: 10 }, slope, () => 2)!;
    expect(higher.r).toBeLessThan(s.r);
    expect(higher.a).toBeLessThan(s.a);
    expect(Math.hypot(higher.x - 10.5, higher.y - 4.5)).toBeGreaterThan(Math.hypot(s.x - 10.5, s.y - 4.5));
  });

  it('kein gemalter Schatten am Boden, über dem Himmel und für winzige Dinge; Glitzi im Flug bekommt einen', () => {
    const near = { x: 0.5, y: 0.5, z: 2 + AIR_FROM, mid: 1, half: 0.6 };
    expect(airSpot(near, slope, () => 2)).toBeNull();
    expect(airSpot({ ...near, z: 2 + AIR_FROM + 0.1 }, slope, () => 2)).not.toBeNull();
    expect(airSpot({ ...near, z: 6 }, slope, () => null)).toBeNull();
    expect(airSpot({ ...near, z: 6, half: AIR_MIN - 0.01 }, slope, () => 2)).toBeNull();
    // Glitzis Flugmodell: halbe Breite 0,7 mit den Flügeln (`dracheFly`, gemessen); Funken der Glitzerspur höchstens 0,06
    expect(airSpot({ ...near, z: 6, half: 0.7 }, slope, () => 2)).not.toBeNull();
  });

  it('blendet beim Abheben stufenlos ein: Deckkraft ohne Sprung ab dem Boden, der echte Schatten erst danach aus', () => {
    const body = { x: 0.5, y: 0.5, z: 2, mid: 1, half: 0.6 };
    let last = 0;
    for (let lift = 0; lift <= 4; lift += 0.01) {
      const s = airSpot({ ...body, z: 2 + lift }, slope, () => 2);
      const a = s?.a ?? 0;
      expect(Math.abs(a - last), `Höhe ${lift.toFixed(2)}`).toBeLessThan(0.02);
      last = a;
      // der echte Schatten geht erst aus, wenn der gemalte voll da ist
      if (s?.solo) expect(a).toBeCloseTo(airAlpha(lift), 5);
      expect(!!s?.solo).toBe(lift >= AIR_SOLO);
    }
  });

  it('liegt auf dem, was am Boden steht (Block, Busch), nicht darunter versteckt', () => {
    const ballon = { x: 10.5, y: 4.5, z: 7, mid: 1.2, half: 0.6 };
    const free = airSpot(ballon, slope, () => 2)!;
    // ein Block genau dort, wo der Schatten am Boden läge: Der Schatten liegt auf ihm, etwas früher auf dem Strahl
    const on = airSpot(ballon, slope, (x, y) =>
      Math.floor(x) === Math.floor(free.x) && Math.floor(y) === Math.floor(free.y) ? 3 : 2,
    )!;
    expect(on.z).toBe(3);
    expect(Math.hypot(on.x - 10.5, on.y - 4.5)).toBeLessThan(Math.hypot(free.x - 10.5, free.y - 4.5));
  });

  it('Farbe wie in 2D (#1d2838) auch im Bild: linear je Ecke, Three.js gibt sRGB aus', () => {
    const { rgba } = spotQuads([{ x: 3, y: 4, z: 2, r: 0.5, a: 0.4 }]);
    expect(new Color(rgba[0]!, rgba[1]!, rgba[2]!).getHexString()).toBe('1d2838');
  });

  it('weicher Verlauf ohne Knick (`airFall`) im eigenen Netz', () => {
    const n = 32;
    const d = airDisc(n);
    const alpha = (x: number) => d[(15 * n + x) * 4 + 3]! / 255;
    expect(alpha(15)).toBeGreaterThan(0.95);
    expect(alpha(0)).toBeLessThan(0.02);
    expect(alpha(26)).toBeCloseTo(airFall(Math.hypot(26.5 / n - 0.5, 15.5 / n - 0.5) * 2), 2);
    const c = new Contacts(airDisc);
    c.fill([{ x: 3, y: 4, z: 2, r: 0.5, a: 0.4 }]);
    expect(c.mesh.geometry.drawRange.count).toBe(6);
    expect(c.mesh.castShadow).toBe(false);
    c.dispose();
  });

  it('senkrecht darunter, wenn der Körper den Boden selbst kennt (#352 F6 Review): groß und blass nach der Höhe wie airSpot', () => {
    const b = { x: 3.5, y: 4.5, z: 6, half: 0.6 };
    const s = shadeSpot(b, 1)!;
    expect([s.x, s.y, s.z]).toEqual([3.5, 4.5, 1]);
    expect(s.r).toBeCloseTo(airRadius(0.6, 5), 9);
    expect(s.a).toBeCloseTo(airAlpha(5), 9);
    expect(s.solo).toBe(true);
    // knapp über dem Boden noch ausgeblendet (dort wirft er seinen echten Schatten), höher kleiner
    const low = shadeSpot({ ...b, z: 1 + AIR_FROM / 2 }, 1)!;
    expect([low.a, low.solo]).toEqual([0, false]);
    expect(shadeSpot({ ...b, z: 9 }, 1)!.r).toBeLessThan(s.r);
    expect(shadeSpot({ ...b, half: AIR_MIN - 0.01 }, 1)).toBeNull();
    expect(shadeSpot({ ...b, z: 1 + AIR_SOLO }, 1)!.solo).toBe(true);
  });
});

describe('Leuchten an Modellen', () => {
  it('dreht und vergrößert mit dem Körper (Blick nach Osten = ohne Drehung)', () => {
    const halos = [{ x: 0.3, y: 0.1, z: 0.5, size: 0.2, color: '#ffe08a' }];
    const [east] = placeHalos(halos, { x: 5, y: 7, z: 1 }, 0, 1, 'player');
    expect(east).toMatchObject({ id: 'player#0', x: 5.3, y: 7.1, z: 1.5, size: 0.2, color: '#ffe08a' });
    const [south] = placeHalos(halos, { x: 5, y: 7, z: 1 }, -Math.PI / 2, 2, 'a');
    // Blick nach Süden (+y, zur Kamera): vorn liegt dann bei +y, rechts bei −x
    expect(south!.x).toBeCloseTo(5 - 0.2);
    expect(south!.y).toBeCloseTo(7 + 0.6);
    expect(south!.z).toBeCloseTo(2);
    expect(south!.size).toBeCloseTo(0.4);
  });
});
