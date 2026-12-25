// Feuer-Bausteine (#217 Aufgabe 11, Plan docs/games/wuestenwelt.md: „tongue, sway und die Funken ziehen aus dem
// Lava-Paket in den Kern, weil Pakete einander nicht importieren“) – rein, ohne DOM und Three.js. Gleich für 2D und 3D:
// die Flammenzunge (`FireKit.tongue`, unten der Fuß, darüber zwei Töne, die Spitze hell, nach oben schmaler), der Funke
// (`FireKit.spark`), der vergehende Glutfunke (`FireKit.ember`) und das langsame Wiegen (`swayAt`); seit dem 24.12.2026
// dazu die echte Flammenzunge (`FireKit.flame`: wie ein Tropfen, Spitze flackert; die Feuerschalen der Wüste). Die Farben bringt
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
  /**
   * Eine echte Flammenzunge (#217, Wunsch des Vaters vom 24.12.2026: „Flammen nachziehen“, vorher las man die Zungen
   * als gestapelte Stäbe), `t` Blöcke hoch, unten `w` breit, Wiegen `f` (0 … 2), `out` die Neigung nach außen (−1 … 1,
   * in x): Lagen wie ein Tropfen (`FLAME_LAYERS`: unten rund, knapp über dem Fuß am breitesten, dann spitz zulaufend;
   * die unteren Lagen über Kreuz, so ist der Umriss rund statt eckig), im Ton von tiefem Orange über Honig zur hellen
   * Spitze, darauf (`lick`, sonst ohne) ein kleines Züngeln, das an der Spitze hängt (seit dem Review vom 24.12.2026:
   * vorher schwebte es als blasses Stäbchen darüber). Das Wiegen neigt die Lagen mit der Höhe immer mehr zur Seite
   * (unten fest, oben am meisten), die oberen Lagen springen ein wenig im Zickzack (`ZIG`, jede bleibt auf der darunter)
   * und das Züngeln hebt und senkt sich: So flackert die Spitze, der Fuß bleibt ruhig. Nur die Spitze und das Züngeln
   * leuchten weich (`halo`). Mitte unten bei (0, 0, 0); je Art einmal gebaut
   */
  flame(t: number, f: number, w: number, out?: number, lick?: boolean): readonly Part[];
  /** Ein Funke: ein Würfelchen mit heller Oberseite */
  spark: readonly Part[];
  /** Ein Glutfunke, der vergeht (Stufe 0 hell … 2 klein und dunkel; außerhalb an den Rand gerückt) */
  ember(stage: number): readonly Part[];
};

/**
 * Lagen der Flammenzunge (`FireKit.flame`), unten zuerst: Unterkante und Höhe (Anteile von `t`), Breite (Anteil von
 * `w`), Ton der Seiten und der Oberseite, über Kreuz (rund) oder ein Quader. Wie ein Tropfen: unten etwas schmaler,
 * knapp über dem Fuß am breitesten, dann spitz. Oberseiten im Ton der Seiten: Von oben liest man keine Ringe (sonst
 * eine Stufenpyramide), der Ton geht von unten nach oben ins Gelbe
 */
type Tone = 'foot' | 'ember' | 'honey' | 'tip';
export const FLAME_LAYERS: readonly (readonly [number, number, number, Tone, Tone, boolean])[] = [
  [0, 0.2, 0.74, 'foot', 'foot', true],
  [0.12, 0.24, 1, 'foot', 'foot', true],
  [0.32, 0.2, 0.8, 'ember', 'ember', true],
  [0.48, 0.18, 0.56, 'ember', 'ember', true],
  [0.62, 0.24, 0.3, 'honey', 'honey', false],
  [0.82, 0.12, 0.18, 'tip', 'tip', false],
];
/**
 * Das Züngeln über der Spitze: Unterkante je Wiegen (`f` 0 … 2; immer unter der Oberkante der Spitze, so hängt es an
 * ihr und schwebt nie als Stäbchen darüber), Höhe (Anteile von `t`), Breite `wide` · `w` + `add` (bei den Zungen der
 * Feuerschalen nicht breiter als die Spitze, auf deren Mitte es sitzt). Seiten in Honig, nur oben die helle Spitze
 */
export const LICK = { at: [0.9, 0.93, 0.88] as const, tall: 0.09, wide: 0.08, add: 0.03 };
/** So weit springen die oberen Lagen im Zickzack (Anteil von `w`): klein genug, dass jede auf der darunter bleibt */
export const ZIG = 0.03;

/** Das Züngeln leuchtet weich wie die Spitze */
const GLOW = { halo: true } as const;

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
  const flames = new Map<string, readonly Part[]>();
  const flame = (t: number, f: number, w: number, out = 0, lick = true): readonly Part[] => {
    const k = `${t.toFixed(3)}:${f}:${w.toFixed(3)}:${out}:${lick}`;
    let parts = flames.get(k);
    if (parts) return parts;
    /** Neigung auf der Höhe `z` (Anteil): unten fest, oben am meisten */
    const lean = (z: number) => ((f - 1) * 0.2 + out * 0.35) * w * z * z;
    const n = FLAME_LAYERS.length;
    /** Versatz der Lage `i` (Mitte in x): die Neigung, die oberen drei Lagen dazu im Zickzack, je Wiegen anders */
    const shift = (i: number) => {
      const [z, h] = FLAME_LAYERS[i]!;
      return lean(z + h / 2) + (i >= n - 3 ? ZIG * w * [1, -1, 0][(i + f) % 3]! : 0);
    };
    parts = dress(
      [
        ...FLAME_LAYERS.flatMap(([z, h, k, side, top, round], i): Part[] => {
          const a = k * w;
          const dx = shift(i);
          const [z0, hh, s, u] = [z * t, h * t + 0.01, c[side], c[top]];
          if (!round) return [[-a / 2 + dx, -a / 2, z0, a, a, hh, s, u]];
          const b = a * 0.72;
          return [
            [-a / 2 + dx, -b / 2, z0, a, b, hh, s, u],
            [-b / 2 + dx, -a / 2, z0, b, a, hh, s, u],
          ];
        }),
        // das Züngeln sitzt mitten auf der Spitze und hebt und senkt sich mit dem Wiegen
        ...(lick
          ? [
              ((): Part => {
                const a = LICK.wide * w + LICK.add;
                const z = LICK.at[f] ?? LICK.at[1];
                return [-a / 2 + shift(n - 1), -a / 2, z * t, a, a, LICK.tall * t, c.honey, c.tip, undefined, GLOW];
              })(),
            ]
          : []),
      ],
      { [c.tip]: { halo: true } },
    );
    flames.set(k, parts);
    return parts;
  };
  const spark: readonly Part[] = [[-0.035, -0.035, 0, 0.07, 0.07, 0.07, c.spark[0], c.spark[1]]];
  const embers: readonly (readonly Part[])[] = [
    spark,
    [[-0.03, -0.03, 0, 0.06, 0.06, 0.06, c.glow[0], c.glow[1]]],
    [[-0.025, -0.025, 0, 0.05, 0.05, 0.05, c.foot, c.glow[0]]],
  ];
  return { tongue, flame, spark, ember: (stage) => embers[Math.max(0, Math.min(2, stage))]! };
}
