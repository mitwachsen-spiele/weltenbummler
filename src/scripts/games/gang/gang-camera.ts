// Test-Gang der Pyramide (#234 P0) – Kamera, rein, ohne Three.js. Seit P6 liegt die Kamera im neutralen Modul
// (mitwachsen-inside-camera.ts), das auch die echte Pyramide nutzt: über die Schulter genau hinter der Figur in
// Blickrichtung, an Ecken steiler von oben statt seitlich geschwenkt (Spieltest vom 24.12.2026). Hier nur das Gitter des
// Test-Gangs für sie (`gangGrid`) und die Decke, die es nur im Test-Gang gibt (Schalter „Decke“).
// Koordinaten wie in Three.js: x nach Osten, y nach oben, z nach Süden; Feld (x, y) hat seine Mitte bei x + 0,5, y + 0,5.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import {
  shoulderOf as insideShoulder,
  viewOf as insideView,
  type InsideGrid,
  type InsideView,
  type Shoulder,
} from '../mitwachsen-inside-camera';
import { cellAt, ceilingOf, type GangPlan } from './gang-plan';
import { gangLook } from './gang-look';
import type { GangPose } from './gang-walk';
import type { GangSettings } from './gang-meter';

export {
  ABOVE,
  CLOSE_LOOK,
  FIRST,
  SHOULDER,
  blockers,
  ease,
  follow,
  forward,
  type Shoulder,
  type V3,
} from '../mitwachsen-inside-camera';
export type GangView = InsideView;

/** Der Test-Gang als Gitter für die Kamera: dasselbe wie für das Aussehen (Wände mit Oberkante, Böden mit Höhe) */
export const gangGrid = (p: GangPlan): InsideGrid => gangLook(p).cell;

/** Höhe der Decke über dem Boden der Figur (mit Schalter „Decke“), sonst keine */
const roofOf = (p: GangPlan, pose: GangPose, ceiling: boolean) =>
  ceiling ? ceilingOf(cellAt(p, Math.round(pose.x), Math.round(pose.y))) - pose.z : Infinity;

/**
 * Schulter-Kamera für die Lage der Figur, ohne Glätten (mit Decke bleibt sie unter ihr und rückt dafür näher heran). Der
 * Test-Gang macht keine Wand durchsichtig (`cut: 0`): An Ecken steht die Kamera steil über der Wand wie in P0 gemessen
 */
export const shoulderOf = (p: GangPlan, pose: GangPose, ceiling = false): Shoulder =>
  insideShoulder(gangGrid(p), pose, { roof: roofOf(p, pose, ceiling), cut: 0 });

/** Kamera einer Ansicht für die Lage der Figur; `cam`: die Schulter-Kamera (geglättet vom Aufrufer) */
export const viewOf = (
  p: GangPlan,
  pose: GangPose,
  view: GangSettings['view'] = 'schulter',
  cam: Shoulder = shoulderOf(p, pose),
): GangView => insideView(gangGrid(p), pose, view, cam);
