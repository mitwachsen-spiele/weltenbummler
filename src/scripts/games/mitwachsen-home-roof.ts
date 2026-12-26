// Gemeinsame Zeichenteile der Zuhause in den Welten (#235 W4, aus dem Zelt der Wüste gezogen, damit das Pfahlhaus der
// Wasserwelt es ohne Kopie nutzt), gleich für 2D und 3D (Quader `Box`):
// - `steppedRoof`: ein offenes Giebeldach in Stufen zum First, quer in Bahnen auf einem festen Raster, vorn hängende
//   Fransen bzw. ein Volant. Je Stufe nur der Streifen, den die nächste nicht deckt: Von oben liegt keine Fläche über
//   einer anderen (Füllrate in 3D), von vorn ein gestufter Giebel, darunter hohl. Das Zelt der Wüste (Bahnen in Creme
//   und Apricot) und das Pfahlhaus der Wasserwelt (Schilf) geben Maße und Farben; Knauf, Rollen und Wulst geben die
//   Pakete dazu.
// - `palmCrown`: die Krone einer Palme aus Schopf, Wedeln im Kreuz und schräg und hängenden Spitzen (`see`, ohne
//   Schattenwurf in 3D: `WEDEL`). Dattelpalme und Kokospalme geben die Lage der Wedel; Früchte bleiben in ihren Paketen.
// Nur Welt-Pakete und Tests importieren es (Regel `home-roof-is-for-packs`), so landet es nie im Kern der Spielseite.
// Rein (ohne DOM und Three.js).

import type { Fine } from '../../lib/games/front';
import type { sketch } from './mitwachsen-tree-look';
import type { Box } from './mitwachsen-view';

/** Farben eines Quaders: Seite und Oberseite */
type Tone = readonly [string, string];

/* ---------- Dach in Stufen ---------- */

/** Maße und Farben eines Dachs in Stufen (Blöcke, Felder) */
export interface RoofSpec {
  /** Mitte des Dachs quer (x) */
  readonly mid: number;
  /** hintere und vordere Kante (y) */
  readonly back: number;
  readonly front: number;
  /** Unterkante des Dachs über dem Boden des Hauses (Boden + Traufe) */
  readonly base: number;
  /** Höhe einer Stufe und Dicke einer Lage */
  readonly rise: number;
  readonly layer: number;
  /** halbe Breite der Stufen vom Rand zum First, um `mid` */
  readonly steps: readonly number[];
  /** Breite einer Bahn auf dem festen Raster */
  readonly band: number;
  /** Farbe der Bahn i */
  readonly colorOf: (i: number) => Tone;
  readonly fine: Fine;
  /** Schmuck auf dem First (Knauf, Wulst), aus der Höhe des Firsts; kommt vor den Fransen */
  readonly ridge: (top: number) => Box;
  /** vorn hängende Fransen: Tiefe, Höhe, wie weit Franse i unter die Traufe reicht (Oberkante); Farbe wie Bahn i + 1 */
  readonly fringe: { readonly d: number; readonly h: number; readonly drop: (i: number) => number };
}

/** Ein durchscheinender Quader des Dachs (`see`, solange die Figur zu Hause ist: `openRoof`) */
const see = (x: number, y: number, z: number, w: number, d: number, h: number, [s, t]: Tone, fine: Fine): Box => [
  x,
  y,
  z,
  w,
  d,
  h,
  s,
  t,
  'see',
  fine,
];

/** Das Dach in Stufen, der Schmuck auf dem First (`ridge`) und die Fransen vorn, in dieser Folge in `out` */
export function steppedRoof(out: Box[], r: RoofSpec): void {
  const { mid, back, front, base, rise, layer, steps, band, colorOf, fine } = r;
  const deep = front - back;
  const first = steps[0] ?? 0;
  const grid = mid - first; // Bahnen auf einem festen Raster: von vorn laufen sie über alle Stufen durch
  const span = (a0: number, b0: number, z: number) => {
    for (let i = 0; grid + i * band < b0; i++) {
      const a = Math.max(a0, grid + i * band);
      const b = Math.min(b0, grid + (i + 1) * band);
      if (b - a > 0.01) out.push(see(a, back, z, b - a, deep, layer, colorOf(i), fine));
    }
  };
  steps.forEach((half, k) => {
    const z = base + k * rise;
    const inner = steps[k + 1];
    if (inner === undefined) return span(mid - half, mid + half, z);
    span(mid - half, mid - inner, z);
    span(mid + inner, mid + half, z);
  });
  out.push(r.ridge(base + steps.length * rise));
  const { d, h, drop } = r.fringe;
  for (let i = 0; grid + i * band < mid + first - 0.05; i++)
    out.push(see(grid + i * band + 0.05, front - d, base - drop(i), 0.4, d, h, colorOf(i + 1), fine));
}

/* ---------- Krone einer Palme ---------- */

/**
 * Wedel einer Palme am Haus: Laub ohne echten Schattenwurf in 3D (`noShadow`). Man pflückt direkt unter der Krone; ihr
 * Schatten läge als dunkler Fleck auf Figur und Korb, während die Krone darüber durchscheint (die Schattenkarte kennt
 * das Durchscheinen nicht). So bleibt das Pflücken wie in 2D gut lesbar; der Stamm wirft weiter seinen Schatten
 */
export const WEDEL: Fine = { skin: 'blatt', noShadow: true };

/** Lage einer Krone (in den Maßen von `sketch`: quer, hoch, nach hinten) */
export interface CrownSpec {
  /** Mitte der Krone quer */
  readonly x: number;
  /** Schopf obenauf: Höhe, Breite (quadratisch), Dicke */
  readonly tuft: { readonly z: number; readonly w: number; readonly h: number };
  /** Wedel: Höhe und je Wedel wie weit er quer und nach hinten reicht (negativ: nach links bzw. vorn) */
  readonly fronds: { readonly z: number; readonly at: readonly (readonly [number, number])[] };
  /** hängende Wedelspitzen: Höhe und je Spitze quer, nach hinten, Breite, Tiefe */
  readonly tips: { readonly z: number; readonly at: readonly (readonly [number, number, number, number])[] };
  readonly colors: Tone;
}

/** Krone einer Palme: Schopf, Wedel im Kreuz und schräg, hängende Spitzen; alles `see` und ohne Schatten (`WEDEL`) */
export function palmCrown(add: ReturnType<typeof sketch>['add'], c: CrownSpec): void {
  const [side, top] = c.colors;
  const { x, tuft } = c;
  add(x - tuft.w / 2, tuft.z, -tuft.w / 2, tuft.w, tuft.h, tuft.w, side, top, WEDEL, true); // Schopf
  for (const [dx, dz] of c.fronds.at)
    add(
      x + Math.min(0, dx) - 0.1,
      c.fronds.z,
      Math.min(0, dz) - 0.1,
      Math.abs(dx) + 0.2,
      0.12,
      Math.abs(dz) + 0.2,
      side,
      top,
      WEDEL,
      true,
    );
  for (const [tx, tz, w, d] of c.tips.at) add(x + tx, c.tips.z, tz, w, 0.3, d, side, top, WEDEL, true); // Spitzen hängen
}
