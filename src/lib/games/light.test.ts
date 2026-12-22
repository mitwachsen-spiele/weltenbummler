// Tageslicht der 3D-Ansicht (#217 Aufgabe 2b, Nachbesserung „heller und runder“): `litColor` rechnet wie die Szene
import { describe, expect, it } from 'vitest';
import { DAY_LIGHT, litColor } from './light';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

describe('Tageslicht der 3D-Ansicht', () => {
  it('trifft die Farbe, die im Bild gemessen wurde: Fuß der Sandberge #a26b37 nach Süden als #664621 (±3)', () => {
    const got = rgb(litColor('#a26b37', [0, 0, 1]));
    rgb('#664621').forEach((v, i) => expect(Math.abs(got[i]! - v)).toBeLessThanOrEqual(3));
  });

  it('oben fast die eigene Farbe, die Seite zur Sonne heller als die abgewandte, Schwarz bleibt Schwarz', () => {
    const top = rgb(litColor('#d4bd7d', [0, 1, 0]));
    rgb('#d4bd7d').forEach((v, i) => expect(Math.abs(top[i]! - v)).toBeLessThanOrEqual(12));
    const [west, east] = [litColor('#d4bd7d', [-1, 0, 0]), litColor('#d4bd7d', [1, 0, 0])];
    expect(rgb(west)[0]).toBeGreaterThan(rgb(east)[0]!);
    expect(litColor('#000000', [0, 1, 0])).toBe('#000000');
    expect(rgb(litColor('#d4bd7d', [0, 0, 1], 0.86))[1]).toBeLessThan(rgb(litColor('#d4bd7d', [0, 0, 1]))[1]!);
    expect(litColor('#ffffff', [0, 1, 0], 4)).toBe('#ffffff');
    expect(litColor('#020202', [0, -1, 0], 0.01)).toBe('#000000');
    expect(DAY_LIGHT.sun[1]).toBeGreaterThan(0);
  });
});
