// Feine Spur auf einem Bogen (#175 Aufgabe D4: Rodelbahn, Piste der Schneeraupe, Kufenspur des Schlittens; D5 die Rinne
// der Baumrutsche) – rein, generisch, läuft im Browser: Streifen quer zur Mittellinie eines Bogens (etwa die Eisrinne mit
// zwei Schneewällen, die gewalzte Piste, zwei Kufen) genau längs des Bogens, auch schräg und über den Rand eines Felds
// (wie das feine Gleis, rail-fine.ts). Seit #188 Aufgabe F2 als glatte Bänder (src/lib/games/ribbon.ts) statt als Quader
// im Raster von einem Achtel Feld. Der Boden bleibt aus Blöcken.
// - `bandProbes`: Proben des Bogens (Lage und Kurs), daraus die Punkte der Mittellinie;
// - `bandSheets`: je Feld, das die Spur trägt, die glatten Bänder (Streifen, Ecken relativ zum Feld).
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“, „Glatte Feinteile“; „Der Schlitten“, „Der
// Rodelberg“, „Die Schneeraupe“)

import type { Curve } from './curve';
import { curveProbes, stripSheets, type Sheet, type Strip } from './ribbon';

export type { Sheet, Strip };

/** So fein (Felder längs des Bogens) wird der Bogen abgetastet; die Bänder dazwischen sind gerade (unter einem Bildpunkt) */
export const BAND_PROBE = 1 / 8;

/** Eine Probe des Bogens: Lage und Kurs */
export type BandProbe = { x: number; y: number; yaw: number };

/** Proben des Bogens alle `step` Felder (Anfang und Ende genau) */
export function bandProbes(curve: Curve, step = BAND_PROBE): BandProbe[] {
  return curveProbes(curve, step).map(({ x, y, yaw }) => ({ x, y, yaw }));
}

/**
 * Die feine Spur längs des Bogens `curve` aus den Streifen `strips` als glatte Bänder, je Feld von `cells` (die Felder,
 * die die Spur tragen, etwa die mit `Cell.ride`) die Stücke (`stripSheets`). Ein Stück über einem Feld außerhalb von
 * `cells` zeichnet das nächste Feld aus `cells` bis drei Felder weit, von dem aus es dort liegen darf: `clip`: Darf es
 * über dem Feld (x, y) liegen, wenn es von Feld `own` aus gezeichnet wird (zu anders hoch, etwas darauf)? Darf es das
 * von keinem, fehlt es dort (der Streifen endet genau an der Kante des Felds). `height`: Höhe eines Felds; über einem
 * Nachbarn anderer Höhe liegt das Stück dann auf ihm. `rise`: Höhe an der Stelle s längs des Bogens (für eine Spur, die
 * in die Höhe läuft, die Rinne der Baumrutsche, #175 Aufgabe D5), kommt dazu, je Ecke glatt
 */
export function bandSheets(
  curve: Curve,
  strips: readonly Strip[],
  cells: readonly (readonly [number, number])[],
  clip?: (x: number, y: number, own: readonly [number, number]) => boolean,
  height?: (x: number, y: number) => number,
  rise?: (s: number) => number,
): Sheet[][] {
  return stripSheets(curveProbes(curve, BAND_PROBE), strips, cells, {
    ...(clip && { clip }),
    ...(height && { height }),
    ...(rise && { rise }),
  });
}
