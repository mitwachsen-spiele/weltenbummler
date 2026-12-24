// Feuer-Bausteine (#217 Aufgabe 11, Plan docs/games/wuestenwelt.md: „tongue, sway und die Funken ziehen aus dem
// Lava-Paket in den Kern, weil Pakete einander nicht importieren“) – rein, ohne DOM und Three.js. Gleich für 2D und 3D:
// die Flammenzunge (`FireKit.tongue`, unten der Fuß, darüber zwei Töne, die Spitze hell, nach oben schmaler), der Funke
// (`FireKit.spark`), der vergehende Glutfunke (`FireKit.ember`) und das langsame Wiegen (`swayAt`). Die Farben bringt
// jede Welt als eigene Tokens mit (`FireColors`: die Lava-Welt ihr Rot, die Wüste ein etwas gelberes Feuer), ebenso den
// Takt des Wiegens. Es gelten die Regeln des Feuers aus der Spec: nur in Schalen oder auf Kronen, nichts tut weh, kein
// Rauch; bei reduzierter Bewegung und „Kamera bewegen: aus“ steht die Flamme still (`stillFire`). Bis Aufgabe 11 lagen
// diese Bausteine im Lava-Paket (worlds/lava/mitwachsen-lava-feuer-look.ts); die Lava-Welt baut sie jetzt hier mit
// denselben Zahlen, ihr Bild bleibt Teil für Teil gleich (Test worlds/lava/mitwachsen-lava-feuer-kern.test.ts). Nur Welt-Pakete und Tests
// importieren dieses Modul (Architektur-Regel `fire-is-for-packs`), so landet es nie im Kern der Spielseite.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Feuer“; Abschnitt „Die Wüstenwelt“, Feuerschalen)

import type { Part } from '../../lib/games/front';
import { dress } from '../../data/games/mitwachsen-fine';

/**
 * Farben eines Feuers (Tokens je Welt): Flamme von unten nach oben (`foot`, `ember`, `honey`, `tip`; nur die Spitze
 * leuchtet weich), Funke (Seite, Oberseite) und vergehender Glutfunke (`glow`: Seite, Oberseite der mittleren Stufe)
 */
export type FireColors = {
  foot: string;
  ember: string;
  honey: string;
  tip: string;
  spark: readonly [string, string];
  glow: readonly [string, string];
};

/** Was zur Zeit nur Bild ist (`RideAt`): reduzierte Bewegung und „Kamera bewegen: aus“ */
type Calm = { reduced: boolean; calm?: boolean };

/** Steht das Feuer still (reduzierte Bewegung, „Kamera bewegen: aus“)? Dann keine Teilchen, Flammen ohne Wiegen */
export const stillFire = (at: Calm) => at.reduced || !!at.calm;

/**
 * Stufe des Wiegens einer Flamme (0 … 2) zur Zeit `now`, alle `every` ms eine Stufe weiter, `shift`: eigener Versatz;
 * still immer die Mitte (1). Hin, Mitte, her, Mitte: weich, nie ein Sprung über zwei Stufen
 */
export function swayAt(now: number, still: boolean, every: number, shift = 0): number {
  if (still) return 1;
  const k = Math.floor((now + shift) / every);
  return [0, 1, 2, 1][((k % 4) + 4) % 4]!;
}

/** Bausteine eines Feuers in den Farben einer Welt (`fireKit`) */
export type FireKit = {
  /**
   * Flammenzunge, `t` Blöcke hoch, `w` breit, Wiegen `f` (0 … 2): unten ein breiter Fuß, darüber zwei Töne und eine
   * helle Spitze, nach oben schmaler; das Wiegen neigt die oberen Teile ein wenig. Nur die Spitze leuchtet weich
   * (`halo`, kompakt). Mitte unten bei (0, 0, 0); je Art einmal gebaut
   */
  tongue(t: number, f: number, w?: number): readonly Part[];
  /** Ein Funke: ein Würfelchen mit heller Oberseite */
  spark: readonly Part[];
  /** Ein Glutfunke, der vergeht (Stufe 0 hell … 2 klein und dunkel; außerhalb an den Rand gerückt) */
  ember(stage: number): readonly Part[];
};

/** Die Bausteine eines Feuers in den Farben `c` (je Welt einmal gebaut; die Zungen merkt sich jedes Feuer selbst) */
export function fireKit(c: FireColors): FireKit {
  const tongues = new Map<string, readonly Part[]>();
  const tongue = (t: number, f: number, w = 0.4): readonly Part[] => {
    const k = `${t.toFixed(3)}:${f}:${w}`;
    let parts = tongues.get(k);
    if (parts) return parts;
    const lean = (f - 1) * 0.06 * w;
    const h = w / 2;
    parts = dress(
      [
        [-h, -h, 0, w, w, t * 0.4, c.foot, c.ember],
        [-0.75 * h + lean, -0.75 * h, t * 0.3, 1.5 * h, 1.5 * h, t * 0.35, c.ember, c.honey],
        [-0.45 * h + 2 * lean, -0.45 * h, t * 0.6, 0.9 * h, 0.9 * h, t * 0.28, c.honey, c.tip],
        [-0.2 * h + 3 * lean, -0.2 * h, t * 0.85, 0.4 * h, 0.4 * h, t * 0.15 + 0.04, c.tip, c.tip],
      ],
      { [c.tip]: { halo: true } },
    );
    tongues.set(k, parts);
    return parts;
  };
  const spark: readonly Part[] = [[-0.035, -0.035, 0, 0.07, 0.07, 0.07, c.spark[0], c.spark[1]]];
  const embers: readonly (readonly Part[])[] = [
    spark,
    [[-0.03, -0.03, 0, 0.06, 0.06, 0.06, c.glow[0], c.glow[1]]],
    [[-0.025, -0.025, 0, 0.05, 0.05, 0.05, c.foot, c.glow[0]]],
  ];
  return { tongue, spark, ember: (stage) => embers[Math.max(0, Math.min(2, stage))]! };
}
