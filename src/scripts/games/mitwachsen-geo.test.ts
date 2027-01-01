import { describe, expect, it } from 'vitest';
import { Color, Matrix4, Vector3 } from 'three';
import { edgeAlpha, vertexShade } from '../../lib/games/shade';
import { SKINS, SKIN_PERIOD } from '../../lib/games/skins';
import { Geo, snapToShadowTexel, topCorners } from './mitwachsen-geo';
import { drawModel, type Part } from '../../lib/games/front';
import type { Ribbon } from '../../lib/games/ribbon';
import { YAW, modelGeometry } from './mitwachsen-3d';

describe('Schatten rasten ein', () => {
  const offset = new Vector3(-9, 22, 7);
  const texel = 36 / 2048;
  const basis = new Matrix4().lookAt(offset, new Vector3(), new Vector3(0, 1, 0));
  const axis = (i: number) => new Vector3().setFromMatrixColumn(basis, i);

  it('legt das Ziel quer zum Licht auf ganze Pixel der Schattenkarte, entlang des Lichts bleibt es', () => {
    for (const t of [new Vector3(0.3, 1, 0.7), new Vector3(-41.23, 2, 17.9), new Vector3(5.004, 1.5, -3.33)]) {
      const s = snapToShadowTexel(t, offset, texel);
      for (const i of [0, 1]) {
        const k = s.dot(axis(i)) / texel;
        expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6);
      }
      expect(s.dot(axis(2))).toBeCloseTo(t.dot(axis(2)), 9);
      expect(s.distanceTo(t)).toBeLessThan(texel); // höchstens ein Pixel daneben
    }
  });

  it('bleibt bei kleinen Bewegungen der Figur quer zum Licht stehen und springt dann um ein Pixel', () => {
    // quer zum Licht zählt (entlang des Lichts verschiebt sich das Raster nicht)
    const across = (v: Vector3) => new Vector3(v.dot(axis(0)), v.dot(axis(1)), 0);
    const steps = Array.from({ length: 200 }, (_, i) =>
      across(snapToShadowTexel(new Vector3(i * 0.0005, 1, 0), offset, texel)),
    );
    const jumps = steps.slice(1).filter((s, i) => s.distanceTo(steps[i]!) > 1e-9);
    expect(jumps.length).toBeLessThan(10);
    expect(jumps.length).toBeGreaterThan(0);
  });

  it('mit der Kamera gedrehte Sonne: eingerastet im Lichtraum der gedrehten Sonne, gleiche Pixel bei kleinem Schritt', () => {
    for (const deg of [25, -65, 65, -155]) {
      const turned = offset.clone().applyAxisAngle(new Vector3(0, 1, 0), (deg * Math.PI) / 180);
      const b = new Matrix4().lookAt(turned, new Vector3(), new Vector3(0, 1, 0)); // so schaut die Schattenkamera
      const ax = (i: number) => new Vector3().setFromMatrixColumn(b, i);
      const s = snapToShadowTexel(new Vector3(12.34, 1, -7.89), turned, texel);
      for (const i of [0, 1]) {
        const k = s.dot(ax(i)) / texel;
        expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6);
      }
      // ein kleiner Schritt der Kamera (ein Zehntel Pixel quer zum Licht, von der Mitte eines Pixels aus): dieselben
      // Pixel, das Raster steht
      const near = snapToShadowTexel(s.clone().addScaledVector(ax(0), texel / 10), turned, texel);
      const across = (v: Vector3) => [v.dot(ax(0)), v.dot(ax(1))].map((c) => Math.round(c / texel));
      expect(across(near)).toEqual(across(s));
    }
  });
});

describe('Baukasten: feine Dinge', () => {
  /** Werte eines Merkmals je Ecke */
  const rows = (g: Geo, name: string) => {
    const a = g.build().getAttribute(name);
    return Array.from({ length: a.count }, (_, i) =>
      Array.from({ length: a.itemSize }, (_, k) => +a.getComponent(i, k).toFixed(4)),
    );
  };

  it('Gelände bleibt, wie es ist: ohne Feinheit keine zusätzlichen Merkmale, eine Farbe je Fläche', () => {
    const g = new Geo();
    g.quad([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], [0, 1, 0], 'grassTop', new Color('#808080'));
    g.box(0, 0, 0, 1, 1, 1, '#808080');
    const built = g.build();
    expect(built.getAttribute('aFine')).toBeUndefined();
    expect(built.getAttribute('aSkin')).toBeUndefined();
    expect(new Set(rows(g, 'color').map((c) => c.join())).size).toBe(1);
  });

  it('dunkelt Ecken einer Fläche einzeln ab (weicher Schatten am Boden), die Kachel bleibt', () => {
    const plain = new Geo(),
      shaded = new Geo();
    const quad = (g: Geo, k?: readonly [number, number, number, number]) =>
      g.quad([0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], [0, 1, 0], 'grassTop', new Color(1, 1, 1), k);
    quad(plain);
    quad(shaded, [1, 0.7, 1, 0.865]);
    expect(rows(shaded, 'uv')).toEqual(rows(plain, 'uv'));
    expect(rows(shaded, 'color').map((c) => c[0])).toEqual([1, 0.7, 1, 0.865]);
    expect(topCorners({ x0y0: 1, x1y0: 2, x1y1: 3, x0y1: 4 })).toEqual([4, 3, 2, 1]);
  });

  it('gibt einem feinen Quader Seitenverlauf, Oberseite hinten heller, Muster und Kante nur oben', () => {
    const g = new Geo();
    g.box(0, 0, 0, 0.5, 0.75, 0.25, '#ffffff', null, 'white', undefined, { skin: 'holz' });
    const color = rows(g, 'color').map((c) => c[0]!);
    const v = vertexShade();
    // Oberseite: vorn, vorn, hinten, hinten; dann vier Seiten: unten, unten, oben, oben
    expect(color.slice(0, 4)).toEqual([v.topFront, v.topFront, v.topBack, v.topBack].map((x) => +x.toFixed(4)));
    expect(color.slice(4, 8)).toEqual([v.sideBottom, v.sideBottom, v.sideTop, v.sideTop].map((x) => +x.toFixed(4)));
    const skin = rows(g, 'aSkin');
    const holz = SKINS.indexOf('holz') + 1;
    expect(skin[0]).toEqual([holz, edgeAlpha(), +(1 / SKIN_PERIOD.holz).toFixed(4)]); // oben mit Kante
    expect(skin[4]).toEqual([holz, 0, +(1 / SKIN_PERIOD.holz).toFixed(4)]); // Seite ohne Kante
    // Lage in der Fläche (Felder) und ihre Größe: oben 0,5 × 0,25, vorn 0,5 × 0,75
    const fine = rows(g, 'aFine');
    expect(fine.slice(0, 4)).toEqual([
      [0, 0, 0.5, 0.25],
      [0.5, 0, 0.5, 0.25],
      [0.5, 0.25, 0.5, 0.25],
      [0, 0.25, 0.5, 0.25],
    ]);
    expect(fine[6]).toEqual([0.5, 0.75, 0.5, 0.75]);
  });

  it('leuchtende Teile: halbe Schattierung, hellere Kante, Leuchten an der Mitte (nur kompakte)', () => {
    const g = new Geo();
    g.box(2, 1, 3, 0.2, 0.4, 0.2, '#ffe08a', null, 'white', undefined, { halo: true });
    g.box(0, 0, 0, 2, 0.2, 0.2, '#ffe08a', null, 'white', undefined, { halo: true }); // langer Streifen
    expect(g.halos).toEqual([{ x: 2.1, y: 3.1, z: 1.2, size: 0.4, color: '#ffe08a' }]);
    const color = rows(g, 'color').map((c) => c[0]!);
    expect(color[4]).toBeCloseTo(vertexShade(true).sideBottom, 3);
    expect(rows(g, 'aSkin')[0]![1]).toBeCloseTo(edgeAlpha(true));
  });

  it('kleine Teile ohne Kante; Modelle in ihrer Größe (Kante und Muster wie bei voller Größe)', () => {
    const g = new Geo();
    g.box(0, 0, 0, 0.1, 0.1, 0.1, '#ffffff', null, 'white', undefined, {});
    expect(rows(g, 'aSkin')[0]).toEqual([0, 0, 0]);
    const small = new Geo();
    small.box(0, 0, 0, 0.2, 0.2, 0.2, '#ffffff', null, 'white', undefined, { skin: 'fell' }, 0.5);
    expect(rows(small, 'aSkin')[0]![1]).toBe(0); // 0,1 groß gezeigt: keine Kante
    expect(rows(small, 'aFine')[1]).toEqual([0.1, 0, 0.1, 0.1]); // Fläche in gezeigter Größe
  });

  it('füllt Flächen vor dem ersten feinen Quader mit 0 auf (Gelände und Dinge in einer Geometrie)', () => {
    const g = new Geo();
    g.box(0, 0, 0, 1, 1, 1, '#808080');
    g.box(0, 1, 0, 0.5, 0.5, 0.5, '#808080', null, 'white', undefined, { skin: 'fell' });
    g.box(0, 2, 0, 1, 1, 1, '#808080');
    const skin = rows(g, 'aSkin');
    expect(skin).toHaveLength(60);
    expect(skin[0]).toEqual([0, 0, 0]);
    expect(skin[20]![0]).toBe(SKINS.indexOf('fell') + 1);
    expect(skin[59]).toEqual([0, 0, 0]);
    expect(rows(g, 'aFine')).toHaveLength(60);
  });
});

/** Vierecke einer gebauten Geometrie: je vier Ecken (x, Höhe, z) und die Normale ihrer ersten Ecke */
function quadsOf(g: Geo) {
  const geo = g.build();
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const idx = geo.getIndex()!;
  const v = (i: number) => new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i));
  const out: { c: Vector3[]; n: Vector3; tris: Vector3[][] }[] = [];
  for (let q = 0; q < idx.count / 6; q++) {
    const k = [0, 1, 2, 3, 4, 5].map((j) => idx.getX(q * 6 + j));
    const base = Math.min(...k);
    out.push({
      c: [0, 1, 2, 3].map((j) => v(base + j)),
      n: new Vector3(nor.getX(base), nor.getY(base), nor.getZ(base)),
      tris: [k.slice(0, 3).map(v), k.slice(3).map(v)],
    });
  }
  return { out, count: pos.count };
}

/** Normale eines Dreiecks aus seiner Reihenfolge (so sieht Three.js, welche Seite vorn ist) */
const wind = ([a, b, c]: Vector3[]) => b!.clone().sub(a!).cross(c!.clone().sub(a!));

describe('glatte Bänder in 3D (`Geo.ribbon`, #188 F2)', () => {
  /** gerades Band längs x und ein Bogen (Viertelkreis, Paare innen und außen) */
  const straight: Ribbon = { pts: [0, 0.4, 0, 0, 0.6, 0, 1, 0.4, 0, 1, 0.6, 0], h: 0.05 };
  const bend: Ribbon = {
    pts: [0, 1, 2, 3, 4].flatMap((i) => {
      const a = (i / 4) * (Math.PI / 2);
      return [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0, Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0];
    }),
    h: 0.05,
  };

  it.each([
    ['gerade', straight],
    ['im Bogen', bend],
  ] as const)('%s: Oberseite nach oben, Seiten nach außen, jede Fläche von außen gegen den Uhrzeigersinn', (_, r) => {
    const g = new Geo();
    g.ribbon(1, 2, 3, r, '#808080', '#a0a0a0', { skin: 'metall' });
    const n = r.pts.length / 6;
    const { out, count } = quadsOf(g);
    // je Stück zwischen zwei Paaren oben eins und zwei Seiten, dazu Anfang und Ende
    expect(out).toHaveLength(3 * (n - 1) + 2);
    expect(count).toBe(4 * out.length);
    const [tops, walls] = [out.slice(0, n - 1), out.slice(n - 1)];
    for (const q of tops) expect(q.n.y).toBeGreaterThan(0.99);
    walls.forEach((q, i) => {
      expect(q.n.y).toBeCloseTo(0, 9);
      // Mitte des Stücks, zu dem die Seite gehört (links und rechts je Stück, zuletzt Anfang und Ende)
      const piece = i < 2 * (n - 1) ? Math.floor(i / 2) : i === 2 * (n - 1) ? 0 : n - 2;
      const k = [piece * 6, piece * 6 + 3, (piece + 1) * 6, (piece + 1) * 6 + 3];
      const mid = new Vector3(
        1 + k.reduce((a, j) => a + r.pts[j]!, 0) / 4,
        0,
        2 + k.reduce((a, j) => a + r.pts[j + 1]!, 0) / 4,
      );
      const centre = q.c.reduce((a, c) => a.add(c), new Vector3()).multiplyScalar(1 / 4);
      expect(q.n.dot(centre.setY(0).sub(mid)), `Seite ${i}`).toBeGreaterThan(0);
    });
    for (const q of out) for (const t of q.tris) expect(wind(t).dot(q.n)).toBeGreaterThan(0);
  });

  it('mit ebenem Boden (`base`, der Keil unter einer Rutsche, #352 F4): Seiten vom Boden bis zur Oberseite, auch ohne Dicke, oben offen', () => {
    const keil: Ribbon = { pts: [0, 0.4, 0.8, 0, 0.6, 0.8, 1, 0.4, 0.3, 1, 0.6, 0.3], h: 0, base: 0 };
    const g = new Geo();
    g.ribbon(1, 2, 3, keil, '#808080', '#a0a0a0', { skin: 'metall' });
    const { out } = quadsOf(g);
    // zwei Seiten, Anfang und Ende; keine Oberseite (sie liegt unter der Rinne, man sähe sie nie)
    expect(out).toHaveLength(4);
    const walls = out;
    for (const q of walls) {
      expect(q.n.y).toBeCloseTo(0, 9);
      // jede Seite reicht unten genau bis auf den Boden (3 + 0)
      expect(Math.min(...q.c.map((c) => c.y))).toBeCloseTo(3, 6);
    }
    // die Seiten längs steigen von 3,3 bis 3,8: oben genau an der schrägen Oberseite
    const long = walls.slice(0, 2);
    for (const q of long) expect(Math.max(...q.c.map((c) => c.y))).toBeCloseTo(3.8, 6);
    for (const q of out) for (const t of q.tris) expect(wind(t).dot(q.n)).toBeGreaterThan(0);
  });

  it('Muster so dicht wie bei einem Modell in seiner Größe (`scale`, wie `box`)', () => {
    const fineOf = (scale: number) => {
      const g = new Geo();
      g.ribbon(0, 0, 0, straight, '#808080', null, { skin: 'metall' }, scale);
      return g.build().getAttribute('aFine');
    };
    // erste Ecke oben: Breite und Tiefe der Fläche in Feldern (0, 0, w, h), mal der Größe
    expect(fineOf(2).getZ(0)).toBeCloseTo(2 * fineOf(1).getZ(0), 9);
    expect(fineOf(2).getW(0)).toBeCloseTo(2 * fineOf(1).getW(0), 9);
  });

  it('ein Band im Modell liegt in 2D und 3D an denselben Stellen, in jeder Richtung und Größe', () => {
    const band: Ribbon = { pts: [0, 0, 0, 0, 0.2, 0, 0.5, 0.1, 0.1, 0.5, 0.3, 0.1], h: 0.1 };
    const parts: Part[] = [[0.1, -0.1, 0.2, 0.5, 0.3, 0.2, '#444444', '#bbbbbb', undefined, undefined, band]];
    const key = (x: number, y: number, z: number) => [x, y, z].map((v) => v.toFixed(4)).join(',');
    for (const scale of [1, 1.5])
      for (const dir of ['e', 's', 'w', 'n'] as const) {
        // 2D: die Ecken der Oberseite in der Welt (zweimal gezeichnet: einmal x, y, einmal x, Höhe)
        const seen = (P: (x: number, y: number, z: number) => [number, number]) => {
          const pts: [number, number][] = [];
          let fill = '';
          const ctx = {
            set fillStyle(v: string) {
              fill = v;
            },
            get fillStyle() {
              return fill;
            },
            strokeStyle: '',
            lineWidth: 1,
            lineJoin: '',
            globalAlpha: 1,
            path: [] as [number, number][],
            beginPath() {
              this.path = [];
            },
            moveTo(x: number, y: number) {
              this.path.push([x, y]);
            },
            lineTo(x: number, y: number) {
              this.path.push([x, y]);
            },
            closePath() {},
            fill() {
              if (fill === '#bbbbbb') pts.push(...this.path);
            },
            stroke() {},
          };
          drawModel(ctx as unknown as CanvasRenderingContext2D, P, parts, 5, 7, 1, dir, scale, undefined, null);
          return pts;
        };
        const xy = seen((x, y) => [x, y]);
        const xz = seen((x, _y, z) => [x, z]);
        const flat = new Set(xy.map(([x, y], i) => key(x, y, xz[i]![1])));
        // 3D: Oberseiten des Modells, so gedreht, skaliert und gesetzt wie die Körper (`syncBodies`)
        const pos = modelGeometry(parts, scale).geo.getAttribute('position');
        const nor = modelGeometry(parts, scale).geo.getAttribute('normal');
        const yaw = YAW[dir];
        const solid = new Set<string>();
        for (let i = 0; i < pos.count; i++) {
          if (nor.getY(i) < 0.5) continue;
          const v = new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i))
            .applyAxisAngle(new Vector3(0, 1, 0), yaw)
            .multiplyScalar(scale);
          solid.add(key(5 + v.x, 7 + v.z, 1 + v.y));
        }
        expect(flat.size).toBe(4); // vier Ecken oben (das Band ist ein Viereck)
        expect(solid, `${dir} ${scale}`).toEqual(flat);
      }
  });
});
