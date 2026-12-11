// Blickrahmen – rein, ohne DOM und ohne Three.js: Will ein Paket, dass die Kamera neben der Figur etwas Großes mit ins
// Bild nimmt (`View2D.frame`; Wald-Welt: der Riesenbaum vom Waldbett und vom Ringweg aus, #147 Aufgabe 5, Rückmeldung
// des Vaters „man sieht nichts vom Baum“), rückt die Kamera nur so weit zurück und zur Seite, wie es nötig ist, damit
// die Figur und alle Punkte des Wunschs im Bild liegen; liegen sie schon darin, bleibt sie, wie sie ist. Der Rahmen hängt
// nur an der Lage der gleitenden Figur und an der Größe des Bilds, nie an der Zeit: Er bewegt sich nie von selbst und
// stetig mit jedem Schritt (darum auch bei reduzierter Bewegung). `w` blendet ihn am Rand seines Bereichs weich ein.
// 2D (`fit2d`): Mitte und Zoom der Ansicht von vorn (lib/games/front.ts); 3D (`fit3d`): Blickpunkt und Abstand der
// Kamera in Ruhe (mitwachsen-camera.ts), mit der echten Perspektive gerechnet.
// Spezifikation: docs/specs/mitwachsen.md („Was angezeigt wird“: Kamera, Blickrahmen)

import { LEVEL_H, TILE_D, TILE_W } from '../../lib/games/front';
import { DIST, TILT_DEG } from './mitwachsen-camera';

/** Ein Punkt der Welt: [x, y, Höhe] (Feld-Koordinaten, die Mitte eines Felds bei + 0,5) */
export type P3 = readonly [number, number, number];

/**
 * Wunsch eines Pakets: diese Punkte mit ins Bild, so sehr wie `w` (0 … 1, am Rand des Bereichs weniger); `reveal`: diesen
 * Kreis [x, y, Halbmesser] aus dem Nebel holen, solange der Rahmen gilt (was man sieht, soll nicht im Nebel liegen)
 */
export type FrameWish = { pts: readonly P3[]; w: number; reveal?: readonly [number, number, number] };

/**
 * So weit (−1 … 1 je Achse) müssen die Punkte im Bild liegen: etwas Rand, oben und unten mehr für den Namen, die Leiste
 * der Arten und die Karte (gesehen in den Bildern aus der Kamera des Spiels)
 */
export const FRAME_IN = { x: 0.92, y: 0.84 } as const;
/** Höchstens so weit rückt die Kamera zurück (3D: Abstand × 4, 2D: Zoom ÷ 4) */
export const FRAME_MAX = 4;
/** Blickwinkel der 3D-Kamera (Grad, senkrecht; mitwachsen-3d.ts) */
export const FOV_DEG = 34;

/** Die Figur, bei (x, y) gleitend auf Höhe z: Füße, Kopf (mit Luft für ein Zeichen darüber) und eine halbe Reihe davor */
export const figurePts = (x: number, y: number, z: number): P3[] => [
  [x + 0.5, y + 0.5, z],
  [x + 0.5, y + 0.5, z + 2.2],
  [x + 0.5, y + 1.2, z],
];

const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

/** 2D: Mitte der Ansicht (wie `cam` der Szene, Feld-Koordinaten) und Zoom */
export type Fit2D = { x: number; y: number; zoom: number };

/**
 * Rahmen der 2D-Ansicht: Figur auf (x, y) (gleitend, wie `cam`), Bild `W` × `H`, Zoom ohne Rahmen `zoom`. Kleinerer Zoom
 * erst, wenn die Punkte sonst nicht ins Bild passen, die Mitte rückt nur so weit wie nötig
 */
export function fit2d(x: number, y: number, pts: readonly P3[], W: number, H: number, zoom: number, w = 1): Fit2D {
  if (!pts.length || w <= 0) return { x, y, zoom };
  const [mW, mH] = [(FRAME_IN.x * W) / 2, (FRAME_IN.y * H) / 2];
  const a = pts.map((p) => p[0] * TILE_W);
  const b = pts.map((p) => p[1] * TILE_D - p[2] * LEVEL_H);
  const [aLo, aHi, bLo, bHi] = [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)];
  const s = Math.max(
    zoom / FRAME_MAX,
    Math.min(zoom, (2 * mW) / Math.max(1e-6, aHi - aLo), (2 * mH) / (bHi - bLo || 1e-6)),
  );
  // Bildpunkt: W/2 + (a − A)·s und H/2 + 30·s + (b − B)·s (projection in lib/games/front.ts, Mitte A, B)
  const A = clamp((x + 0.5) * TILE_W, aHi - mW / s, aLo + mW / s);
  const B = clamp((y + 0.5) * TILE_D, bHi - mH / s + 30, bLo + mH / s + 30);
  const zw = zoom / (1 + (zoom / s - 1) * w);
  return { x: x + (A / TILE_W - 0.5 - x) * w, y: y + (B / TILE_D - 0.5 - y) * w, zoom: zw };
}

/** 3D: Abstandsfaktor der Kamera (≥ 1) und wie weit der Blickpunkt von der Figur rückt [x, y] (Felder) */
export type Fit3D = { out: number; shift: readonly [number, number] };

const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * Rahmen der 3D-Kamera in Ruhe (aus Süden, `TILT_DEG[0]`, Abstand `DIST[0]` × `k`): Figur bei `fig` [x, y, Höhe] (Mitte
 * des Körpers, wie der Blickpunkt), Seitenverhältnis `aspect`. Für jeden Abstand ist jeder Punkt eine Bedingung, die im
 * Blickpunkt (erst y, dann x) linear ist; gesucht wird der kleinste Abstand, bei dem alle zugleich gelten
 */
export function fit3d(fig: P3, pts: readonly P3[], aspect: number, k: number, w = 1): Fit3D {
  if (!pts.length || w <= 0) return { out: 1, shift: [0, 0] };
  const [s, c] = [Math.sin(rad(TILT_DEG[0])), Math.cos(rad(TILT_DEG[0]))];
  const [mX, mT] = [FRAME_IN.x, FRAME_IN.y].map((m) => m * Math.tan(rad(FOV_DEG / 2))) as [number, number];
  const [fx, fy, fh] = fig;
  const at = (D: number) => {
    let [zLo, zHi] = [-Infinity, Infinity];
    for (const [, py, ph] of pts) {
      const qh = ph - fh;
      // e = py − Blickpunkt y: oben im Bild e ≥ …, unten e ≤ … (mT·c − s < 0)
      const eLo = (mT * (D - qh * s) - qh * c) / (mT * c - s);
      const eHi = (mT * (D - qh * s) + qh * c) / (s + mT * c);
      zLo = Math.max(zLo, py - eHi);
      zHi = Math.min(zHi, py - eLo);
    }
    const lz = clamp(fy, zLo, zHi);
    let [xLo, xHi] = [-Infinity, Infinity];
    for (const [px, py, ph] of pts) {
      const r = mX * aspect * (D - (ph - fh) * s - (py - lz) * c);
      xLo = Math.max(xLo, px - r);
      xHi = Math.min(xHi, px + r);
    }
    return { ok: zLo <= zHi && xLo <= xHi, lz, lx: clamp(fx, xLo, xHi) };
  };
  const D0 = DIST[0] * k;
  let D = D0;
  if (!at(D0).ok) {
    let [lo, hi] = [D0, D0 * FRAME_MAX];
    if (at(hi).ok)
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        if (at(mid).ok) hi = mid;
        else lo = mid;
      }
    D = hi;
  }
  const { lx, lz } = at(D);
  return { out: 1 + (D / D0 - 1) * w, shift: [(lx - fx) * w, (lz - fy) * w] };
}
