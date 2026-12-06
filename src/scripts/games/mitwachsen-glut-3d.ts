// Block-Lava in 3D (#125, Aufgabe 1): jedes Lavafeld ein flaches Viereck eine Stufe unter dem Saum, mit einer Kachel aus
// einer kleinen eigenen Textur (`GlutTexture`): je Takt des Bildwechsels eine Spalte, je Ring eine Zeile, je 8 × 8
// Bildpunkte, scharf wie der Atlas. Die Textur zeigt immer das aktuelle Bild jedes Takts, das Atmen jedes Rings und das
// Abkühlen; sie wird nur neu geschrieben, wenn sich davon etwas ändert (etwa zehnmal je Sekunde, 96 × 24 Bildpunkte). So
// bleibt die Geometrie fest und ein Feld je Viereck: keine feinen Gitter, keine runden Ufer. Rechnen tut
// mitwachsen-glut-block.ts, gleich wie 2D. Gehört zur 3D-Ansicht und wird nur mit ihr nachgeladen (Three.js).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Block-Lava“)

import { Color, DataTexture, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three';
import {
  GLUT_RINGS,
  GLUT_SLOTS,
  breathOf,
  coolStep,
  frameOf,
  glutPixels,
  ringOf,
  slotOf,
} from './mitwachsen-glut-block';
import type { Geo } from './mitwachsen-geo';
import { LAVA_TOP, type World } from './mitwachsen-world';

/** Größe der Textur in Bildpunkten */
export const GLUT_W = GLUT_SLOTS * 8;
export const GLUT_H = GLUT_RINGS * 8;
/** Höhe der Lava: eine Stufe unter dem Saum (wie in 2D, `LAVA_TOP`) */
const Z = LAVA_TOP;
const WHITE = new Color('#ffffff');

/** Was `lavaCool` von der Szene und den 3D-Teilen der Welt-Pakete braucht */
type CoolScene = { realm: string; evening: number; night: number };
type CoolViews = { cool(sc: Pick<CoolScene, 'evening' | 'night'>): number };

/**
 * Wie weit die Lava in 3D abgekühlt ist: nur in der Lava-Welt (`View3D.cool` ihres Pakets), sonst 0. Wie in 2D, wo nur
 * Lava mit der Welt `lava` abkühlt: Die Lava draußen in der Landschaft und vor dem Lavator bleibt auch nachts am Tag.
 * Eine Textur zeigt alle Lava; in der Lava-Welt ist keine Lava ohne Welt zu sehen
 */
export const lavaCool = (sc: CoolScene, views: CoolViews) => (sc.realm === 'lava' ? views.cool(sc) : 0);

/** Ausschnitt der Kachel von Takt `slot` und Ring `ring`: u0, v0 (vorn links), u1, v1 (hinten rechts) */
export function glutUV(slot: number, ring: number): [number, number, number, number] {
  return [slot / GLUT_SLOTS, ring / GLUT_RINGS, (slot + 1) / GLUT_SLOTS, (ring + 1) / GLUT_RINGS];
}

/** Lava auf dem Feld (x, y) als Viereck mit der Kachel seines Takts und Rings */
export function glutQuad(g: Geo, world: Pick<World, 'cell'>, x: number, y: number) {
  const [u0, v0, u1, v1] = glutUV(slotOf(x, y), ringOf(world, x, y));
  g.paint(
    [x, Z, y + 1],
    [x + 1, Z, y + 1],
    [x + 1, Z, y],
    [x, Z, y],
    [0, 1, 0],
    [WHITE],
    [u0, v0, u1, v0, u1, v1, u0, v1],
  );
}

/** Die Textur der Block-Lava, die je Bild nachgeführt wird (`update`) */
export class GlutTexture {
  readonly data = new Uint8Array(GLUT_W * GLUT_H * 4);
  readonly texture = new DataTexture(this.data, GLUT_W, GLUT_H, RGBAFormat, UnsignedByteType);
  /** was die Textur gerade zeigt: Bild je Takt, Atmen je Ring, Stufe des Abkühlens */
  private shown = '';

  constructor() {
    const t = this.texture;
    t.magFilter = NearestFilter;
    t.minFilter = NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = SRGBColorSpace;
    this.update(0, true, 0);
  }

  /** Zur Zeit `now` (ms), reduzierte Bewegung, Abkühlen `cool` (0 … 1); true, wenn neu geschrieben */
  update(now: number, reduced: boolean, cool: number): boolean {
    const frames = Array.from({ length: GLUT_SLOTS }, (_, s) => frameOf(s, now, reduced));
    const breaths = Array.from({ length: GLUT_RINGS }, (_, r) => breathOf(r, now, reduced));
    const step = coolStep(cool);
    const key = `${frames.join('')}|${breaths.join('')}|${step}`;
    if (key === this.shown) return false;
    this.shown = key;
    for (let r = 0; r < GLUT_RINGS; r++)
      for (let s = 0; s < GLUT_SLOTS; s++) {
        const px = glutPixels(frames[s]!, r, breaths[r]!, step);
        // Zeile 0 der Kachel liegt hinten (oben im Bild), in der Textur also oben in ihrer Zeile (v1)
        for (let j = 0; j < 8; j++) {
          const row = r * 8 + (7 - j);
          this.data.set(px.subarray(j * 32, j * 32 + 32), (row * GLUT_W + s * 8) * 4);
        }
      }
    this.texture.needsUpdate = true;
    return true;
  }

  dispose() {
    this.texture.dispose();
  }
}
