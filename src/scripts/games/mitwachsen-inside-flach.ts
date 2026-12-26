// Flaches am Boden drinnen – rein, nur für Welt-Pakete (#255 X1d, gebaut für die Pyramide in #234 P11, dort bis X1d
// im Paket; Architektur-Regel `inside-is-for-packs`): Was flach am Boden liegt (das Lichtband der Spiegel, der
// Lichtschacht der Pyramide, das Licht unter dem Schacht im Garten oben), wird als ein Körper je Reihe gezeichnet
// (`RideBody.flat`). So zeichnet 2D jede Reihe erst ihren Boden, dann was in ihr steht, dann die Figur; ein Körper über
// mehrere Reihen läge sonst unter dem Boden der späteren Reihen oder über einer Figur weiter nördlich.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Geheimgänge und die Geschichte des Pharaos (#234 P11)“ und
// „Garten oben: Zone 4 und die Geschichte (#255 X1d)“)

import type { Part } from '../../lib/games/front';
import type { RideBody } from './mitwachsen-ride-view';

/** Ein Rechteck flach am Boden, auf der Karte in Kanten der Felder (ein Feld (x, y) reicht von x bis x + 1) */
export type Flach = {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly h: number;
  readonly color: string;
  readonly top: string;
};

/**
 * Was flach am Boden liegt, als ein Körper je Reihe (`flat`, leuchtet selbst: `shine`), Blick nach Osten (vorn ist
 * Osten, rechts Süden), auf dem westlichsten Feld der Reihe. Die Teile bleiben dieselben wie in einem Stück, nur auf
 * die Reihen verteilt. `beacon`: Der erste Körper glimmt (ein kleines Loch im Dunkel von oben)
 */
export function flatRows(id: string, key: string, rects: readonly Flach[], z: number, beacon = false): RideBody[] {
  const y0 = Math.floor(Math.min(...rects.map((q) => q.y0)));
  const y1 = Math.ceil(Math.max(...rects.map((q) => q.y1)));
  const x0 = Math.floor(Math.min(...rects.map((q) => q.x0)));
  const out: RideBody[] = [];
  for (let y = y0; y < y1; y++) {
    const parts = rects.flatMap((q): Part[] => {
      const [a, b] = [Math.max(q.y0, y), Math.min(q.y1, y + 1)];
      if (b <= a) return [];
      return [[q.x0 - (x0 + 0.5), a - (y + 0.5), 0, q.x1 - q.x0, b - a, q.h, q.color, q.top]];
    });
    if (!parts.length) continue;
    const first = y === y0;
    out.push({
      id: `innen:${first ? id : `${id}:reihe${y - y0}`}`,
      key: `innen:${key}:${JSON.stringify(parts)}`,
      x: x0,
      y,
      z,
      dir: 'e',
      parts,
      landmark: true,
      foot: 0,
      ...(beacon && first ? { beacon: true as const } : {}),
      shine: true,
      flat: true,
    });
  }
  return out;
}

/**
 * Ein runder Fleck flach am Boden um die Mitte (`cx`, `cy`, auf der Karte) mit Halbmesser `r`, als Rechtecke je halbe
 * Reihe (so wirkt er rund, auch von oben in 2D); `hole`: Felder, die frei bleiben (dort steht etwas, das man sehen soll,
 * etwa ein Bett). Für `flatRows`
 */
export function roundFlach(
  cx: number,
  cy: number,
  r: number,
  z: number,
  color: string,
  top: string,
  hole: readonly (readonly [number, number])[] = [],
): Flach[] {
  const out: Flach[] = [];
  const step = 0.5;
  for (let y = Math.floor((cy - r) / step) * step; y < cy + r; y += step) {
    const mid = y + step / 2 - cy;
    if (Math.abs(mid) >= r) continue;
    const half = Math.round((Math.sqrt(r * r - mid * mid) * 2) / step) * (step / 2);
    if (half <= 0) continue;
    let spans: [number, number][] = [[cx - half, cx + half]];
    for (const [hx, hy] of hole) {
      if (y + step <= hy || y >= hy + 1) continue;
      spans = spans.flatMap(([a, b]): [number, number][] =>
        b <= hx || a >= hx + 1
          ? [[a, b]]
          : (
              [
                [a, Math.min(b, hx)],
                [Math.max(a, hx + 1), b],
              ] as [number, number][]
            ).filter(([u, v]) => v > u),
      );
    }
    for (const [a, b] of spans) out.push({ x0: a, x1: b, y0: y, y1: y + step, h: z, color, top });
  }
  return out;
}
