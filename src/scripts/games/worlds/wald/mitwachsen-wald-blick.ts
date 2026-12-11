// Blick auf den Riesenbaum (#147 Aufgabe 5, Rückmeldung des Vaters vom 11.12.2026: „man sieht auch nichts vom Baum“):
// Die Kamera des Spiels zeigt vor der Figur nur 8 bis 12 Reihen, vom Waldbett bis zur Front des Stamms sind es 26, vom
// Ringweg 15. Darum nimmt die Kamera in der Wald-Welt den Riesenbaum mit ins Bild (`View2D.frame`, mitwachsen-frame.ts):
// Wurzeln, Stamm und die ganze Krone samt Spitze, im Ring bis `FRAME_FULL` Felder um die Mitte des Stamms (bis
// `FRAME_TO` weich ausgeblendet) und am Waldbett (bis `BED_FULL` Felder, bis `BED_TO` ausgeblendet). Am Rand der Welt
// weit weg vom Bett nicht: Dort stünde die Figur klein am Bildrand. Sie rückt nur so weit zurück, wie es nötig ist; auf
// dem Hügel bleibt sie fast wie immer. Was sie zeigt, holt sie aus dem Nebel (der Hügel). Rein, Teil des Welt-Pakets.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { FrameWish, P3 } from '../../mitwachsen-frame';
import type { World } from '../../mitwachsen-world';
import { FRONT, TRUNK_H, riesenCentre } from './mitwachsen-wald-baum-look';
import { ROOT_TOP } from './mitwachsen-wald-look';

/** Bis so weit (Felder von der Mitte des Stamms) ganz im Bild: Hügel und Ringweg (bis 21,5) samt etwas Luft … */
export const FRAME_FULL = 24;
/**
 * … bis hierher weich ausgeblendet. Gefragt wird nur der Abstand, nicht die Gegend: So endet der Rahmen nie mit einem
 * Sprung, auch wo der Gang zu einer anderen Gegend gehört
 */
export const FRAME_TO = 30;
/** Um das Waldbett (Felder vom Bett) ganz im Bild, so weit wie seine Wiese, … */
export const BED_FULL = 5;
/** … bis hierher weich ausgeblendet; dazwischen, auf dem Weg zum Ring, reicht der Rahmen des Rings herein */
export const BED_TO = 10;

/**
 * Punkte des Riesenbaums, die die Kamera zeigt (Mitte des Stamms cx, cy; Hügel h): die Enden der vorderen Wurzeln (in
 * jeder Lage des Walds liegen Wurzeln auf den Diagonalen), die Front des Stamms an Fuß und Oberkante, die Krone an den
 * Seiten und an der Spitze (die Krone hinten nicht: Sie läge über der Spitze und kostete vom Bett aus etwa ein Zehntel mehr
 * Abstand)
 */
export function riesenPts(cx: number, cy: number, h: number): P3[] {
  const half = WALD.tree.trunk / 2;
  const { base, top } = WALD.tree.crown;
  return [
    [cx - 5.5, cy + 5.5, h + ROOT_TOP],
    [cx + 5.5, cy + 5.5, h + ROOT_TOP],
    [cx - half, cy + half, h],
    [cx + half, cy + half, h],
    [cx - half, cy + half, h + TRUNK_H],
    [cx + half, cy + half, h + TRUNK_H],
    [cx, cy + half + FRONT, base + h + 1.4],
    [cx - 5.4, cy, h + base + 1.4],
    [cx + 5.4, cy, h + base + 1.4],
    [cx, cy, h + top],
  ];
}

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** Blickrahmen der Wald-Welt bei der Figur auf (x, y) (gleitend): der Riesenbaum, sonst null */
export function waldFrame(world: World, x: number, y: number): FrameWish | null {
  const c = riesenCentre(world);
  if (!c) return null;
  const [cx, cy, h] = c;
  const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
  const [bx, by] = world.homes.wald.bed;
  const bed = Math.hypot(x - bx, y - by);
  const w = Math.max(smooth((FRAME_TO - d) / (FRAME_TO - FRAME_FULL)), smooth((BED_TO - bed) / (BED_TO - BED_FULL)));
  if (w <= 0) return null;
  return {
    pts: riesenPts(cx, cy, h),
    w,
    reveal: [Math.floor(cx), Math.floor(cy), WALD.tree.hill + 1],
  };
}
