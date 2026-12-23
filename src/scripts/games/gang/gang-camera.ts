// Test-Gang der Pyramide (#234 P0) – Kamera, rein, ohne Three.js: wo das Auge ist und wohin es schaut, je Ansicht.
// Über die Schulter (Empfehlung für den Anfang): 2 Felder hinter der Figur und etwas über ihr, Jonas sieht sich von
// hinten. Steht hinter ihr eine Wand, rückt die Kamera sanft näher heran (nie in die Wand, nie durch die Decke).
// Ich-Sicht: Augenhöhe eines kleinen Kindes, leicht hinter der Feldmitte, weiter Blick (70°), keine Hand, kein
// Fadenkreuz, kein Wackeln. Von oben: schräg von oben wie draußen, die Kamera dreht nicht mit.
// Koordinaten wie in Three.js: x nach Osten, y nach oben, z nach Süden; Feld (x, y) hat seine Mitte bei x + 0,5, y + 0,5.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import { cellAt, ceilingOf, type GangPlan } from './gang-plan';
import type { GangPose } from './gang-walk';
import type { GangSettings } from './gang-meter';

export type V3 = [number, number, number];
export type GangView = { eye: V3; look: V3; fov: number };

/** Maße der Ansichten (Felder): Abstand hinter der Figur, Höhe, Ziel vor ihr; Blickwinkel in Grad */
export const SHOULDER = {
  back: 2,
  up: 1.75,
  ahead: 3,
  aim: 1.05,
  fov: 62,
  near: 0.45,
  margin: 0.22,
  /** so weit zur Seite (über die rechte oder linke Schulter, zur offenen Seite des Gangs) */
  side: 0.25,
} as const;
/** Ziel der Schulter-Kamera, wenn sie ganz nah an der Figur ist: kurz vor ihr, tief */
export const CLOSE_LOOK = { ahead: 0.7, aim: 0.35 } as const;
export const FIRST = { eye: 0.95, back: 0.3, fov: 70, dip: 0.12 } as const;
export const ABOVE = { up: 9, south: 5.5, fov: 40 } as const;

/** Blickrichtung (x, z) zu einer Drehung in Vierteln (0 = Norden, 1 = Osten) */
export const forward = (quarter: number): [number, number] => {
  const a = (quarter * Math.PI) / 2;
  return [Math.sin(a), -Math.cos(a)];
};

/** Rechts von der Blickrichtung (x, z) */
export const rightOf = (quarter: number): [number, number] => {
  const [fx, fz] = forward(quarter);
  return [-fz, fx];
};

/**
 * Über welche Schulter die Kamera schaut: zur Seite, auf der neben der Figur Gang ist (zuerst rechts), sonst mittig.
 * So rückt die Figur etwas aus der Mitte, und der Blick in den Gang bleibt frei
 */
export function shoulderSide(p: GangPlan, pose: GangPose): number {
  const [rx, rz] = rightOf(Math.round(pose.quarter)).map(Math.round) as [number, number];
  const [cx, cy] = [Math.round(pose.x), Math.round(pose.y)];
  if (!cellAt(p, cx + rx, cy + rz).wall) return 1;
  return cellAt(p, cx - rx, cy - rz).wall ? 0 : -1;
}

/**
 * Wie weit hinter der Figur (x, y in Feldern, Blick `fx`, `fz`) frei ist, höchstens `max`: entlang der Linie nach hinten
 * in kleinen Schritten, bis ein Punkt in einer Wand liegt (abzüglich `margin`, damit die Kamera nicht an ihr klebt)
 */
export function freeBehind(p: GangPlan, x: number, y: number, fx: number, fz: number, max: number, margin: number) {
  for (let d = 0.05; d <= max + margin; d += 0.05) {
    const [px, py] = [x - fx * d, y - fz * d];
    if (cellAt(p, Math.round(px), Math.round(py)).wall) return Math.max(0, d - 0.05 - margin);
  }
  return max;
}

/**
 * Abstand der Schulter-Kamera hinter der Figur in diesem Bild (ohne Glätten): mit Versatz `side` zur Seite und um
 * `swing` Viertel aus der Richtung genau hinter der Figur geschwenkt
 */
export const shoulderReach = (p: GangPlan, pose: GangPose, side = 0, swing = 0) => {
  const [fx, fz] = forward(pose.quarter + swing);
  const [rx, rz] = rightOf(pose.quarter);
  const o = side * SHOULDER.side;
  const free = (x: number, y: number) => freeBehind(p, x, y, fx, fz, SHOULDER.back, SHOULDER.margin);
  return Math.max(SHOULDER.near, Math.min(free(pose.x, pose.y), free(pose.x + rx * o, pose.y + rz * o)));
};

/** Schwenks der Schulter-Kamera, wenn hinter der Figur eine Wand steht (Viertel: etwa 25°, 50°, 80°) */
export const SWINGS = [0.28, 0.56, 0.89] as const;
/** So viel Platz reicht hinter der Figur, damit die Kamera nicht schwenkt */
export const ROOM = 1.5;

/**
 * Wohin die Schulter-Kamera schwenkt: gerade hinter die Figur, wenn dort Platz ist; sonst so wenig wie möglich zur Seite
 * (zuerst zur Seite des Versatzes), bis sie Platz hat, etwa an einer Ecke in den Gang, aus dem die Figur kam. So sieht
 * Jonas sich auch nach dem Drehen an einer Ecke schräg von hinten, statt von oben auf seinen Kopf
 */
export function shoulderSwing(p: GangPlan, pose: GangPose, side = 0): number {
  const s = side < 0 ? -1 : 1;
  let [best, far] = [0, shoulderReach(p, pose, side, 0)];
  if (far >= ROOM) return 0;
  for (const w of SWINGS)
    for (const c of [w * s, -w * s]) {
      const r = shoulderReach(p, pose, side, c);
      if (r >= ROOM) return c;
      if (r > far) [best, far] = [c, r];
    }
  return best;
}

/** Wie die Schulter-Kamera steht: Versatz zur Seite, Schwenk (Viertel), Abstand */
export type Shoulder = { side: number; swing: number; reach: number };

/** Schulter-Kamera für die Lage der Figur, ohne Glätten */
export function shoulderOf(p: GangPlan, pose: GangPose): Shoulder {
  const side = shoulderSide(p, pose);
  const swing = shoulderSwing(p, pose, side);
  return { side, swing, reach: shoulderReach(p, pose, side, swing) };
}

/**
 * Kamera einer Ansicht für die Lage der Figur; `cam`: die Schulter-Kamera (geglättet vom Aufrufer, sonst `shoulderOf`).
 * Die Höhe bleibt unter der Decke über der Figur und über der Kamera
 */
export function viewOf(
  p: GangPlan,
  pose: GangPose,
  view: GangSettings['view'],
  cam: Shoulder = shoulderOf(p, pose),
): GangView {
  const [fx, fz] = forward(pose.quarter);
  const [cx, cz] = [pose.x + 0.5, pose.y + 0.5];
  const floor = pose.z;
  if (view === 'oben')
    return { eye: [cx, floor + ABOVE.up, cz + ABOVE.south], look: [cx, floor + 0.5, cz], fov: ABOVE.fov };
  if (view === 'ich') {
    const eye: V3 = [cx - fx * FIRST.back, floor + FIRST.eye, cz - fz * FIRST.back];
    return { eye, look: [eye[0] + fx * 4, eye[1] - FIRST.dip * 4, eye[2] + fz * 4], fov: FIRST.fov };
  }
  // unter der Decke über der Figur und über der Kamera bleiben (hinter der Rampe ist sie niedriger)
  const ceil = (x: number, y: number) => {
    const c = cellAt(p, Math.round(x), Math.round(y));
    return c.wall ? Infinity : ceilingOf(c) - 0.15;
  };
  const [bx, bz] = forward(pose.quarter + cam.swing);
  const [rx, rz] = rightOf(pose.quarter);
  const o = cam.side * SHOULDER.side;
  let [ex, ez] = [pose.x - bx * cam.reach + rx * o, pose.y - bz * cam.reach + rz * o];
  // ganz nah an einer Ecke: im Feld der Figur bleiben (das ist nie Wand)
  if (cellAt(p, Math.round(ex), Math.round(ez)).wall) {
    const keep = (v: number, c: number) => Math.max(c - 0.45, Math.min(c + 0.45, v));
    [ex, ez] = [keep(ex, Math.round(pose.x)), keep(ez, Math.round(pose.y))];
  }
  const top = Math.min(floor + SHOULDER.up, ceil(pose.x, pose.y), ceil(ex, ez));
  // ganz nah an der Figur schaut die Kamera steiler hinab, damit Jonas sich weiter sieht
  const k = Math.max(0, Math.min(1, (cam.reach - SHOULDER.near) / (SHOULDER.back - SHOULDER.near)));
  // geschwenkt (an einer Ecke) schaut sie näher vor die Figur, sonst stünde Jonas am Rand des Bildes
  const ahead =
    (CLOSE_LOOK.ahead + (SHOULDER.ahead - CLOSE_LOOK.ahead) * k) * (1 - Math.min(1, Math.abs(cam.swing)) * 0.7);
  const aim = CLOSE_LOOK.aim + (SHOULDER.aim - CLOSE_LOOK.aim) * k;
  return {
    eye: [ex + 0.5, top, ez + 0.5],
    look: [cx + fx * ahead + rx * o * 0.5, floor + aim, cz + fz * ahead + rz * o * 0.5],
    fov: SHOULDER.fov,
  };
}

/** Glätten eines Werts zum Ziel: in `tau` Sekunden etwa zwei Drittel des Wegs, nie über das Ziel hinaus */
export const ease = (from: number, to: number, dt: number, tau: number) =>
  from + (to - from) * (1 - Math.exp(-Math.max(0, dt) / tau));
