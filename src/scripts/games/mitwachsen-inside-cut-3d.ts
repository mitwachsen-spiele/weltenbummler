// Durchsichtige Wände drinnen (#234 P6, Spieltest vom 24.12.2026, verbindlich: „Wände zwischen Kamera und Figur werden
// durchscheinend oder ausgeblendet“). Die Kamera über der Schulter steht an Ecken nie steiler als 60° über dem Kopf der
// Figur (mitwachsen-inside-camera.ts); reicht das nicht, um über die Wand dahinter zu sehen, blendet die Ansicht drinnen
// genau die Wand-Felder zwischen Auge und Figur aus (`cutOf`, in Ruhe höchstens zwei). Neutral, ohne Ort; nur die Szene
// drinnen (mitwachsen-inside-3d.ts) nutzt es (Architektur-Regel `inside-body-is-for-inside-views`).
// Im Shader: Ein Bildpunkt gehört zu dem Feld, aus dem seine Fläche zeigt (ein Stück gegen ihre Normale zurück, die Normale
// aus der Fläche selbst im Bild, nicht aus den Ecken des Modells, dort ist sie gemittelt); gehört er
// zu einem ausgeblendeten Feld, fällt er weg. So bleiben die Flächen der Nachbarwände stehen, auch wo sie an das Feld
// grenzen. Was flach an einer ausgeblendeten Wand hängt (Band, Laterne), fällt mit ihr weg (`margin`), aber nur an den
// Seiten zum Gang (`open`; an den Seiten zu Nachbarwänden bliebe sonst ein Schlitz in deren Fläche). Hinein sofort
// (keine Wand schneidet die Figur, auch nicht für ein Bild), wieder herein sanft über ein feines Raster (ruhig, ohne Ruck).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

import { Vector4, type Material } from 'three';
import { CUT_SLOTS } from './mitwachsen-inside-camera';

/** So schnell kommt eine Wand wieder (s, zwei Drittel des Wegs) */
const BACK_S = 0.18;

/** Wie ein Material ausblendet: `normal` Fläche gegen ihre Normale zurück (Wände; sonst nach Lage), `margin` so weit vor
 * den Seiten des Felds zum Gang fällt auch weg, was tiefer als `low` über dem Boden der Figur liegt */
export type CutStyle = { normal: boolean; margin: number; low: number };

const n = (v: number) => v.toFixed(2);

/** Ausblenden im Fragment-Shader, nach den Schnittebenen; braucht `vMwWorld` (composeShader) */
const fragment = (s: CutStyle) => `
  if (mwCutN > 0) {
    vec3 mwN = normalize(cross(dFdx(vMwWorld), dFdy(vMwWorld))); // die Fläche selbst, zur Kamera hin
    if (dot(mwN, cameraPosition - vMwWorld) < 0.0) mwN = -mwN;
    vec2 mwOwn = vMwWorld.xz${s.normal ? ' - mwN.xz * 0.06' : ''};
    float mwStep = mod(floor(gl_FragCoord.x), 2.0) * 0.5 + mod(floor(gl_FragCoord.y), 2.0) * 0.25 + 0.125;
    for (int i = 0; i < ${CUT_SLOTS}; i++) {
      if (i >= mwCutN) break;
      vec4 mwC = mwCut[i];
      vec2 mwR = mwOwn - mwC.xy; // im Feld 0 … 1
      bool mwX = mwR.x >= 0.0 && mwR.x <= 1.0;
      bool mwY = mwR.y >= 0.0 && mwR.y <= 1.0;
      bool mwIn = mwX && mwY;
      // vor einer Seite zum Gang (Bits: Norden 1, Osten 2, Süden 4, Westen 8), flach an ihr
      float mwS = mwSide[i];
      bool mwBy = vMwWorld.y < mwC.z + ${n(s.low)} && (
        (mod(mwS, 2.0) > 0.5 && mwX && mwR.y < 0.0 && mwR.y >= -${n(s.margin)}) ||
        (mod(floor(mwS / 2.0), 2.0) > 0.5 && mwY && mwR.x > 1.0 && mwR.x <= ${n(1 + s.margin)}) ||
        (mod(floor(mwS / 4.0), 2.0) > 0.5 && mwX && mwR.y > 1.0 && mwR.y <= ${n(1 + s.margin)}) ||
        (mod(floor(mwS / 8.0), 2.0) > 0.5 && mwY && mwR.x < 0.0 && mwR.x >= -${n(s.margin)}));
      if ((mwIn || mwBy) && mwStep < mwC.w) discard;
    }
  }`;

/** Die ausgeblendeten Wand-Felder einer Szene: Zustand je Feld, Uniforms für alle Materialien, die ausblenden */
export class WallCut {
  private cells = new Map<string, { x: number; y: number; a: number; side: number }>();
  private readonly uniforms = {
    mwCut: { value: Array.from({ length: CUT_SLOTS }, () => new Vector4()) },
    mwSide: { value: new Array<number>(CUT_SLOTS).fill(0) },
    mwCutN: { value: 0 },
  };

  /** Ein Material blendet die Felder aus (nach `composeShader`, das `vMwWorld` setzt) */
  apply(material: Material, s: CutStyle) {
    const prev = material.onBeforeCompile.bind(material);
    material.onBeforeCompile = (shader, renderer) => {
      prev(shader, renderer);
      Object.assign(shader.uniforms, this.uniforms);
      shader.fragmentShader =
        `uniform vec4 mwCut[${CUT_SLOTS}];\nuniform float mwSide[${CUT_SLOTS}];\nuniform int mwCutN;\n` +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>' + fragment(s),
        );
    };
    const key = material.customProgramCacheKey.bind(material);
    material.customProgramCacheKey = () => `${key()}-cut${s.normal ? 'n' : ''}${n(s.margin)}`;
  }

  /**
   * Ein Bild: `cells` (Wand-Felder zwischen Auge und Figur) blenden sofort aus, die übrigen kommen sanft wieder; `floor`
   * Boden der Figur; `open` ist ein Feld Gang (keine Wand); `now` sofort alle an Ort und Stelle (Sprung, reduzierte
   * Bewegung). `things` (#234 P10 Review): Felder mit hohen Dingen dazwischen (das Himmelbett), ohne Seiten zum Gang
   * (nichts an Nachbarwänden fällt mit ihnen weg)
   */
  frame(
    cells: readonly (readonly [number, number])[],
    floor: number,
    dt: number,
    now: boolean,
    open: (x: number, y: number) => boolean,
    things: readonly (readonly [number, number])[] = [],
  ) {
    const want = new Set([...cells, ...things].map(([x, y]) => `${x},${y}`));
    for (const [x, y] of cells) {
      const side = [open(x, y - 1), open(x + 1, y), open(x, y + 1), open(x - 1, y)].reduce(
        (m, o, i) => m + (o ? 1 << i : 0),
        0,
      );
      this.cells.set(`${x},${y}`, { x, y, a: 1, side });
    }
    for (const [x, y] of things) this.cells.set(`${x},${y}`, { x, y, a: 1, side: 0 });
    const k = now ? 1 : 1 - Math.exp(-Math.max(0, dt) / BACK_S);
    for (const [key, c] of this.cells) if (!want.has(key) && (c.a -= c.a * k) < 0.05) this.cells.delete(key);
    const shown = [...this.cells.values()].sort((a, b) => b.a - a.a).slice(0, CUT_SLOTS);
    shown.forEach((c, i) => {
      this.uniforms.mwCut.value[i]!.set(c.x, c.y, floor, c.a);
      this.uniforms.mwSide.value[i] = c.side;
    });
    this.uniforms.mwCutN.value = shown.length;
  }

  /** Wie weit das Feld (x, y) gerade ausgeblendet ist (0 … 1) */
  amount(x: number, y: number): number {
    return this.cells.get(`${x},${y}`)?.a ?? 0;
  }
}
