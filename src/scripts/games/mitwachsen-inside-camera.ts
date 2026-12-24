// Kamera drinnen – rein, ohne Three.js, nur für Welt-Pakete und den Test-Gang (#234 P6, Architektur-Regel
// `inside-is-for-packs`): wo das Auge ist und wohin es schaut, über die Schulter, in Ich-Sicht und von oben. Aus dem
// Test-Gang (P0, gang/gang-camera.ts nutzt sie von hier) in das neutrale Modul gezogen, damit die Pyramide und später der
// Unterwasser-Teil der Wasserwelt (#235) dieselbe Kamera haben. In den Typen kommt kein bestimmter Ort vor: Die Kamera
// sieht nur ein Gitter aus Feldern (`InsideGrid`, Oberkante je Feld).
//
// Über die Schulter (P1, Spieltest vom 24.12.2026, verbindlich): Die Kamera blickt immer in Blickrichtung der Figur, auch
// an Ecken, in Sackgassen und an Treppenabsätzen. Sie steht genau hinter der Figur und über ihr und weicht nie zur Seite
// aus (im Test-Gang schwenkte sie an Ecken schräg hinter die Figur; Jonas fand dann die Richtung nicht, und die Wand schnitt
// die Figur schräg ab). Fehlt hinten der Platz, geht sie steiler nach oben, direkt hinter und über die Figur: so hoch, dass
// die Linie vom Auge zur Figur über jede Wand dazwischen geht (eine Decke gibt es nicht). Erst wenn sie dafür höher als
// `SHOULDER.cap` müsste, rückt sie näher heran. So steht nie eine Wand zwischen Auge und Figur (`blockers`).
// Etwas weiter weg als im Test-Gang (die Figur füllte dort viel vom Bild).
// Koordinaten wie in Three.js: x nach Osten, y nach oben, z nach Süden; Feld (x, y) hat seine Mitte bei x + 0,5, y + 0,5.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

export type V3 = [number, number, number];
/** Was ein Auge sieht: Lage, Ziel, Blickwinkel (Grad) */
export type InsideView = { eye: V3; look: V3; fov: number };
/** Die drei Ansichten drinnen: über die Schulter (Standard), Ich-Sicht (später als Elternschalter), von oben */
export type InsideViewKind = 'schulter' | 'ich' | 'oben';

/** Ein Feld für die Kamera: Wand (über ihr bleibt Abstand) oder nicht, und seine Oberkante (Boden: Höhe des Bodens) */
export type InsideCell = { readonly wall: boolean; readonly h: number };
/** Felder um die Figur; außerhalb des Bekannten liefert es eine Wand */
export type InsideGrid = (x: number, y: number) => InsideCell;
/** Lage der Figur im Bild: Feld (Mitte ganzzahlig, gleitend), Höhe des Bodens, Blick in Vierteln (0 = Norden, rechts +1) */
export type InsidePose = { x: number; y: number; z: number; quarter: number };

/**
 * Maße über die Schulter (Felder): `back` hinter der Figur, `up` über ihrem Boden, höchstens `cap` hoch (dann rückt sie
 * näher, bis `near`); die Linie zu den Füßen der Figur (`body` über dem Boden: die ganze Figur ist zu
 * sehen, keine Wandkante schneidet sie ab) bleibt `clear` über jeder Oberkante; Ziel `ahead` vor der Figur auf Höhe
 * `aim`; Blickwinkel `fov`
 */
export const SHOULDER = {
  back: 2.8,
  up: 2.15,
  cap: 4.6,
  near: 0.9,
  body: 0.05,
  clear: 0.1,
  ahead: 3,
  aim: 0.9,
  fov: 62,
} as const;
/** Ziel der Schulter-Kamera, wenn sie steil über der Figur steht: kurz vor ihr, tief (so bleibt die Figur im Bild) */
export const CLOSE_LOOK = { ahead: 1.1, aim: 0.35 } as const;
export const FIRST = { eye: 0.95, back: 0.3, fov: 70, dip: 0.12 } as const;
export const ABOVE = { up: 9, south: 5.5, fov: 40 } as const;
/** Abstand der Proben entlang der Linie nach hinten (Felder) */
const PROBE = 0.05;

/** Blickrichtung (x, z) zu einer Drehung in Vierteln (0 = Norden, 1 = Osten) */
export const forward = (quarter: number): [number, number] => {
  const a = (quarter * Math.PI) / 2;
  return [Math.sin(a), -Math.cos(a)];
};

/** Wie die Schulter-Kamera steht: Abstand hinter der Figur und Höhe über ihrem Boden (Felder) */
export type Shoulder = { back: number; up: number };

/**
 * Wie hoch das Auge `d` Felder hinter der Figur mindestens stehen muss (über ihrem Boden, wenigstens `base`), damit die
 * Linie zu den Füßen der Figur über jede Oberkante dazwischen geht (auch über Boden und Stufen; über einer Wand hinter der
 * Figur steht es dann über ihr)
 */
function needUp(grid: InsideGrid, pose: InsidePose, d: number, base: number): number {
  const [fx, fz] = forward(pose.quarter);
  const mid = SHOULDER.body;
  let up = base;
  for (let s = PROBE; s <= d + 1e-9; s += PROBE) {
    const c = grid(Math.round(pose.x - fx * s), Math.round(pose.y - fz * s));
    const top = c.h + (c.wall ? SHOULDER.clear : 0) - pose.z;
    // das Feld kann schon eine Probe früher beginnen: mit dem kürzeren Abstand rechnen (lieber etwas zu hoch)
    if (top > mid) up = Math.max(up, mid + ((top - mid) * d) / Math.max(PROBE / 2, s - PROBE));
  }
  return up;
}

/**
 * Schulter-Kamera für die Lage der Figur, ohne Glätten: genau hinter ihr in Blickrichtung, so weit wie `SHOULDER.back`
 * und so hoch, wie es die Wände dahinter verlangen; nur wenn das höher als `cap` wäre, näher heran (bis `near`).
 * `roof`: Höhe einer Decke über dem Boden der Figur (Test-Gang mit Decke), sonst keine
 */
export function shoulderOf(grid: InsideGrid, pose: InsidePose, roof = Infinity): Shoulder {
  const cap = Math.min(SHOULDER.cap, roof - 0.15);
  const base = Math.min(SHOULDER.up, cap);
  for (let d = SHOULDER.back; d >= SHOULDER.near - 1e-9; d -= 0.1) {
    const up = needUp(grid, pose, d, base);
    if (up <= cap) return { back: d, up };
  }
  // ganz eng: so nah wie möglich; ohne Decke so hoch wie nötig, unter einer Decke höchstens bis zu ihr
  const up = needUp(grid, pose, SHOULDER.near, base);
  return { back: SHOULDER.near, up: roof === Infinity ? up : Math.min(up, cap) };
}

/** Glätten eines Werts zum Ziel: in `tau` Sekunden etwa zwei Drittel des Wegs, nie über das Ziel hinaus */
export const ease = (from: number, to: number, dt: number, tau: number) =>
  from + (to - from) * (1 - Math.exp(-Math.max(0, dt) / tau));

/**
 * Schulter-Kamera von Bild zu Bild: Muss sie näher heran oder höher hinauf (eine Wand käme sonst zwischen Auge und
 * Figur), sofort; zurück in die gewohnte Lage sanft. Beim Drehen wächst das Ziel mit dem Winkel, so steigt sie ohne Sprung
 */
export const follow = (cam: Shoulder, aim: Shoulder, dt: number): Shoulder => ({
  back: aim.back < cam.back ? aim.back : ease(cam.back, aim.back, dt, 0.3),
  up: aim.up > cam.up ? aim.up : ease(cam.up, aim.up, dt, 0.35),
});

/**
 * Kamera einer Ansicht für die Lage der Figur; `cam`: die Schulter-Kamera (geglättet vom Aufrufer mit `follow`, sonst
 * `shoulderOf`). Über die Schulter liegen Auge, Figur und Ziel auf einer Linie in Blickrichtung
 */
export function viewOf(
  grid: InsideGrid,
  pose: InsidePose,
  view: InsideViewKind = 'schulter',
  cam: Shoulder = shoulderOf(grid, pose),
): InsideView {
  const [fx, fz] = forward(pose.quarter);
  const [cx, cz] = [pose.x + 0.5, pose.y + 0.5];
  const floor = pose.z;
  if (view === 'oben')
    return { eye: [cx, floor + ABOVE.up, cz + ABOVE.south], look: [cx, floor + 0.5, cz], fov: ABOVE.fov };
  if (view === 'ich') {
    const eye: V3 = [cx - fx * FIRST.back, floor + FIRST.eye, cz - fz * FIRST.back];
    return { eye, look: [eye[0] + fx * 4, eye[1] - FIRST.dip * 4, eye[2] + fz * 4], fov: FIRST.fov };
  }
  // steil über der Figur (wenig Platz hinten, hoch): Ziel näher vor ihr und tiefer, damit Jonas sich im Bild sieht
  const near = Math.max(0, Math.min(1, (cam.back - SHOULDER.near) / (SHOULDER.back - SHOULDER.near)));
  const low = Math.max(0, Math.min(1, (SHOULDER.cap - cam.up) / (SHOULDER.cap - SHOULDER.up)));
  const k = Math.min(near, low);
  const ahead = CLOSE_LOOK.ahead + (SHOULDER.ahead - CLOSE_LOOK.ahead) * k;
  const aim = CLOSE_LOOK.aim + (SHOULDER.aim - CLOSE_LOOK.aim) * k;
  return {
    eye: [cx - fx * cam.back, floor + cam.up, cz - fz * cam.back],
    look: [cx + fx * ahead, floor + aim, cz + fz * ahead],
    fov: SHOULDER.fov,
  };
}

/**
 * Felder, durch die die Linie vom Auge zum Punkt `to` unter ihrer Oberkante geht (Wände, die die Figur verdecken
 * würden); leer, wenn der Punkt frei zu sehen ist. Für Tests und die Messung
 */
export function blockers(grid: InsideGrid, eye: V3, to: V3): [number, number][] {
  const out: [number, number][] = [];
  const len = Math.hypot(to[0] - eye[0], to[2] - eye[2]);
  const n = Math.max(1, Math.ceil(len / PROBE));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const [x, y, z] = [eye[0] + (to[0] - eye[0]) * t, eye[1] + (to[1] - eye[1]) * t, eye[2] + (to[2] - eye[2]) * t];
    const [cx, cy] = [Math.floor(x), Math.floor(z)];
    if (grid(cx, cy).h > y && !out.some(([a, b]) => a === cx && b === cy)) out.push([cx, cy]);
  }
  return out;
}
