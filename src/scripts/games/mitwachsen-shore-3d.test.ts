// Feine Flächen und runde Ufer in 3D (#96, Aufgabe 16 „Feinere Lava“): Die feine Fläche liegt als Gitter von n × n
// Vierecken nach oben auf ihrer Höhe, mit einer Farbe je Ecke und Texturkoordinaten aus der Lage in der Welt (nahtlos
// über Feldgrenzen); die runden Bögen schauen nach oben bzw. mit der Wand zur Fläche hin; die Textur des Fließens
// wiederholt sich. Dazu der Weg durch die 3D-Ansicht: Ein Lavafeld der Lava-Welt baut die feine Fläche statt der Kachel.
import { Color, RepeatWrapping, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { FILLET_R, type Fillet } from '../../lib/games/shore';
import { World3D } from './mitwachsen-3d';
import { Geo, tileUV, type V3 } from './mitwachsen-geo';
import { ARC_STEPS, facing, filletParts, flowTexture, sheetQuads } from './mitwachsen-shore-3d';
import { Views3D, type Flow, type Sheet } from './mitwachsen-view-3d';
import type { Cell, World } from './mitwachsen-world';
import { GLUT_FLOW, view3d } from './worlds/lava/view-3d';

const attr = (geo: Geo, name: string) => Array.from(geo.build().getAttribute(name).array);
/** Dreiecke einer Geometrie als Punkte samt Normale aus der Reihenfolge der Ecken */
function triangles(geo: Geo): { p: Vector3[]; n: Vector3 }[] {
  const b = geo.build();
  const pos = b.getAttribute('position');
  const idx = Array.from(b.getIndex()!.array);
  const out: { p: Vector3[]; n: Vector3 }[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const p = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(pos, idx[i + k]!));
    const n = new Vector3().subVectors(p[1]!, p[0]!).cross(new Vector3().subVectors(p[2]!, p[0]!));
    out.push({ p, n });
  }
  return out;
}

describe('Feine Fläche', () => {
  const sheet = (n: number): Sheet => ({
    n,
    z: 0.6,
    colors: Array.from({ length: (n + 1) ** 2 }, (_, i) => [i, 100, 200] as const),
    fillets: [],
  });

  it('n × n Vierecke nach oben auf ihrer Höhe, im Feld, eine Farbe je Ecke aus dem Gitter', () => {
    const g = new Geo();
    sheetQuads(g, sheet(3), 5, 7, 4);
    const pos = attr(g, 'position');
    expect(pos.length / 3).toBe(9 * 4);
    for (let i = 0; i < pos.length; i += 3) {
      expect(pos[i + 1]).toBeCloseTo(0.6);
      expect(pos[i]! >= 5 && pos[i]! <= 6 && pos[i + 2]! >= 7 && pos[i + 2]! <= 8).toBe(true);
    }
    for (const t of triangles(g)) expect(t.n.y).toBeGreaterThan(0); // von oben sichtbar
    // Ecke vorn links des ersten Vierecks: Gitterpunkt (0, 1)
    const rgb = attr(g, 'color');
    expect(rgb[0]).toBeCloseTo(new Color().setRGB(4 / 255, 0, 0, 'srgb').r, 5);
    expect(attr(g, 'normal').every((v, i) => v === [0, 1, 0][i % 3])).toBe(true);
  });

  it('Texturkoordinaten aus der Lage in der Welt: über die Feldgrenze ohne Naht, je `per` Felder einmal', () => {
    const left = new Geo();
    const right = new Geo();
    sheetQuads(left, sheet(1), 2, 0, 4);
    sheetQuads(right, sheet(1), 3, 0, 4);
    const uv = (g: Geo) => attr(g, 'uv');
    // rechte Kante links (Ecke b) = linke Kante rechts (Ecke a), je u
    expect(uv(left)[2]).toBeCloseTo(uv(right)[0]!);
    expect(uv(left)[2]).toBeCloseTo(3 / 4);
    expect(uv(right)[1]).toBeCloseTo(1 / 4); // v vorn: y + 1
  });

  it('Geo.paint in einer feinen Geometrie füllt die feinen Angaben mit nichts auf', () => {
    const g = new Geo();
    g.box(0, 0, 0, 1, 1, 1, '#888888', '#999999', 'white', undefined, {});
    sheetQuads(g, sheet(1), 0, 0, 1);
    const b = g.build();
    expect(b.getAttribute('aFine').count).toBe(b.getAttribute('position').count);
    expect(b.getAttribute('aSkin').count).toBe(b.getAttribute('position').count);
  });
});

describe('Runde Ufer in 3D', () => {
  const f: Fillet = { k: [4, 9], s: [-1, -1], r: FILLET_R };

  it('Viereck so herum, dass es zur Normale schaut', () => {
    const a: V3 = [0, 0, 0];
    const b: V3 = [1, 0, 0];
    const c: V3 = [1, 0, 1];
    const d: V3 = [0, 0, 1];
    expect(facing(a, b, c, d, [0, -1, 0])).toEqual([a, b, c, d]);
    expect(facing(a, b, c, d, [0, 1, 0])).toEqual([b, a, d, c]);
  });

  it('oben eine Fläche, zur Lava eine runde Wand von der Lava bis zum Rand, je Stück eines Bogens', () => {
    const g = new Geo();
    filletParts(g, f, 0.5, 1, 'basalt', 'basalt', new Color('#555555'));
    const tris = triangles(g);
    expect(tris).toHaveLength(ARC_STEPS * 4);
    const tops = tris.filter((t) => t.p.every((p) => Math.abs(p.y - 1) < 1e-9));
    const walls = tris.filter((t) => !tops.includes(t));
    expect(tops.filter((t) => t.n.length() > 1e-9).every((t) => t.n.y > 0)).toBe(true); // von oben sichtbar
    const [ox, oy] = [f.k[0] + FILLET_R, f.k[1] + FILLET_R]; // Mitte des Bogens: dorthin, zur Lava, schaut die Wand
    for (const t of walls) {
      const m = t.p.reduce((s, p) => s.add(p), new Vector3()).divideScalar(3);
      expect(t.n.dot(new Vector3(ox - m.x, 0, oy - m.z))).toBeGreaterThan(0);
      expect(Math.min(...t.p.map((p) => p.y))).toBeCloseTo(0.5);
    }
    // alles im Eck des Felds
    for (const t of tris)
      for (const p of t.p)
        expect(p.x >= 4 - 1e-9 && p.x <= 4.5 + 1e-9 && p.z >= 9 - 1e-9 && p.z <= 9.5 + 1e-9).toBe(true);
  });

  it('Texturkoordinaten aus der Lage: im Ausschnitt der Kachel, je Stück nur ein Teil davon, oben wie beim Nachbarn', () => {
    const g = new Geo();
    filletParts(g, f, 0.5, 1, 'basalt', 'stone', new Color('#555555'));
    const uv = attr(g, 'uv');
    const pos = attr(g, 'position');
    const quads = uv.length / 8;
    expect(quads).toBe(ARC_STEPS * 2);
    for (let q = 0; q < quads; q++) {
      // Stücke abwechselnd: Fläche oben (Kachel `basalt`), Wand (Kachel `stone`)
      const [u0, v0, u1, v1] = tileUV(q % 2 ? 'stone' : 'basalt');
      const us = [0, 2, 4, 6].map((i) => uv[q * 8 + i]!);
      const vs = [1, 3, 5, 7].map((i) => uv[q * 8 + i]!);
      for (const u of us) expect(u >= u0 - 1e-9 && u <= u1 + 1e-9).toBe(true);
      for (const v of vs) expect(v >= v0 - 1e-9 && v <= v1 + 1e-9).toBe(true);
      // nie die ganze Kachel auf ein schmales Stück gequetscht
      expect(Math.max(...us) - Math.min(...us)).toBeLessThan(0.6 * (u1 - u0));
    }
    // oben: u, v aus der Lage im Feld (4, 9) wie auf der Oberseite eines Bodens (u nach rechts, v von vorn nach hinten)
    const [u0, v0, u1, v1] = tileUV('basalt');
    for (let i = 0; i < 4; i++) {
      const [x, z] = [pos[i * 3]!, pos[i * 3 + 2]!];
      expect(uv[i * 2]).toBeCloseTo(u0 + (x - 4) * (u1 - u0));
      expect(uv[i * 2 + 1]).toBeCloseTo(v0 + (10 - z) * (v1 - v0));
    }
  });

  it('Textur des Fließens wiederholt sich in beiden Richtungen', () => {
    const flow: Flow = { pixels: new Uint8Array(4 * 4 * 4), size: 4, per: 4, at: () => [0, 0] };
    const t = flowTexture(flow);
    expect([t.wrapS, t.wrapT]).toEqual([RepeatWrapping, RepeatWrapping]);
    expect([t.image.width, t.image.height]).toEqual([4, 4]);
    t.dispose();
  });
});

describe('Lava der Lava-Welt in der 3D-Ansicht', () => {
  /** Kleine Welt: Lava der Lava-Welt in einem Ring aus Basalt (Höhe 1) */
  const rows = ['####', '#~~#', '#~~#', '####'];
  const world = {
    seed: 1,
    cell: (x: number, y: number) =>
      ({
        ground: rows[y]?.[x] === '~' ? 'lava' : 'basalt',
        region: 'lava',
        biome: 'lava',
        h: rows[y]?.[x] === '~' ? 0 : 1,
        solid: false,
      }) as Cell,
  } as unknown as World;

  it('ein Lavafeld baut Basalt am Grund, die feine Fläche in die Lava und runde Ecken in den Boden', async () => {
    const views = new Views3D();
    await views.use({ id: 'lava', view3d: () => Promise.resolve(view3d) }, () => {});
    const view = Object.assign(Object.create(World3D.prototype) as object, { views, opened: [] });
    const terrain = (World3D.prototype as unknown as Record<string, (...a: unknown[]) => void>).terrain!;
    const [g, water, lava] = [new Geo(), new Geo(), new Geo()];
    const glows: (string | undefined)[] = [];
    const lavaOf = (glow?: string) => (glows.push(glow), lava);
    terrain.call(view, g, water, lavaOf, world, world.cell(1, 1), 1, 1);
    expect(glows).toEqual([view3d.ground(world.cell(1, 1), [], 1, 1)!.glow]);
    expect(attr(lava, 'position').length / 3).toBe(4 * 4 * 4); // 4 × 4 Vierecke
    // Grund plus ein Bogen (Fläche und Wand je Stück)
    expect(attr(g, 'position').length / 3).toBe(4 + ARC_STEPS * 8);
    expect(water.empty).toBe(true);
    expect(views.flow()).toBe(GLUT_FLOW);
  });
});
