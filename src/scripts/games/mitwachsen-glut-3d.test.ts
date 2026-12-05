// Block-Lava in 3D (#125, Aufgabe 1): ein Viereck je Feld mit der Kachel seines Takts und Rings, eine kleine Textur, die
// nur neu geschrieben wird, wenn sich ein Bild, ein Atemzug oder das Abkühlen ändert; gleiche Bildpunkte wie in 2D.
import { describe, expect, it } from 'vitest';
import { GLUT_RINGS, GLUT_SLOTS, breathOf, frameOf, glutPixels, ringOf, slotOf } from './mitwachsen-glut-block';
import { GLUT_H, GLUT_W, GlutTexture, glutQuad, glutUV, lavaCool } from './mitwachsen-glut-3d';
import { Geo } from './mitwachsen-geo';

const lake = {
  cell: (x: number, y: number) => ({ ground: x >= 0 && x < 7 && y >= 0 && y < 7 ? 'lava' : 'basalt' }),
} as never;

describe('Block-Lava in 3D', () => {
  it('ein flaches Viereck je Feld eine Stufe unter dem Saum, mit der Kachel seines Takts und Rings', () => {
    const g = new Geo();
    glutQuad(g, lake, 3, 3);
    const b = g.build();
    const pos = Array.from(b.getAttribute('position').array);
    expect(pos.filter((_, i) => i % 3 === 1)).toEqual(new Array(4).fill(Math.fround(0.6)));
    expect(b.getIndex()!.count).toBe(6); // zwei Dreiecke, kein feines Gitter
    const [u0, v0, u1, v1] = glutUV(slotOf(3, 3), ringOf(lake, 3, 3));
    expect(ringOf(lake, 3, 3)).toBe(GLUT_RINGS - 1); // mitten im See: das Herz
    const uv = Array.from(b.getAttribute('uv').array);
    expect(uv).toEqual([u0, v0, u1, v0, u1, v1, u0, v1].map((v) => Math.fround(v)));
  });

  it('die Textur zeigt je Takt und Ring die Kachel wie in 2D und wird nur bei einer Änderung neu geschrieben', () => {
    const t = new GlutTexture();
    expect(t.data).toHaveLength(GLUT_W * GLUT_H * 4);
    expect(t.update(0, true, 0)).toBe(false); // gebaut wie mit reduzierter Bewegung, nichts Neues
    expect(t.update(1800, false, 0)).toBe(true); // bewegt: die Takte stehen woanders
    // danach nur, wenn ein Takt wechselt: in einer Minute so oft, wie es Wechsel gibt, nie je Bild
    let writes = 0;
    for (let now = 1800; now < 60_010; now += 16) if (t.update(now, false, 0)) writes++;
    expect(writes).toBeGreaterThan(300); // zwölf Takte, je etwa jede Sekunde
    expect(writes).toBeLessThan(800); // nicht in jedem der 3750 Bilder
    t.update(1800, false, 0);
    // die Kachel von Takt s, Ring r: oben (v1) ihre hinterste Zeile, wie in 2D
    const now = 1800;
    for (const [s, r] of [
      [0, 0],
      [5, 1],
      [GLUT_SLOTS - 1, GLUT_RINGS - 1],
    ] as const) {
      const px = glutPixels(frameOf(s, now, false), r, breathOf(r, now, false), 0); // das Herz atmet gerade
      const at = (i: number, j: number) => ((r * 8 + (7 - j)) * GLUT_W + s * 8 + i) * 4;
      for (const [i, j] of [
        [0, 0],
        [3, 4],
        [7, 7],
      ] as const)
        expect(Array.from(t.data.subarray(at(i, j), at(i, j) + 4))).toEqual(
          Array.from(px.subarray((j * 8 + i) * 4, (j * 8 + i) * 4 + 4)),
        );
    }
    expect(t.update(1800, false, 1)).toBe(true); // die Herdplatten-Nacht schreibt neu
    t.dispose();
  });

  it('bei reduzierter Bewegung schreibt die Textur nie neu', () => {
    const t = new GlutTexture();
    for (let now = 0; now < 30_000; now += 97) expect(t.update(now, true, 0)).toBe(false);
    t.dispose();
  });

  it('kühlt nur in der Lava-Welt ab, wie in 2D: Lava draußen in der Landschaft bleibt auch nachts am Tag', () => {
    const views = { cool: (sc: { evening: number; night: number }) => Math.max(sc.evening, sc.night) };
    const night = { evening: 1, night: 1 };
    expect(lavaCool({ realm: 'lava', ...night }, views)).toBe(1);
    for (const realm of ['lichtung', 'eis', 'hoehle']) expect(lavaCool({ realm, ...night }, views)).toBe(0);
  });
});
