// Lage im Bild auf dem Bogen einer Strecke (#175 Aufgabe D4, für Schlitten, Schneeraupe und Rodelreifen) – rein,
// generisch, läuft im Browser: Wo ein Fahrzeug bei Fortschritt `p` seiner Fahrt steht (genau auf dem Bogen, wie der
// Guard misst: `arcOfBend`), mit stufenlosem Kurs für 3D und der Blickrichtung in 2D mit Hysterese (`faces`, je Bogen und
// Richtung einmal), auch ein Stück voraus oder zurück (ein Zugtier vor dem Schlitten, `pointAt`: jenseits der Enden
// geradeaus weiter). Rückwärts (`back`, die Heimfahrt eines Pendels) schaut es zum Anfang des Bogens.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“)

import { arcOfBend, pointAt, type Bend } from './bend';
import type { Curve } from './curve';
import { PER, faceAt, faces, wrap } from './facing';
import type { Dir } from './front';

/** Lage und Ausrichtung im Bild: Lage (Felder), stufenloser Kurs (`Math.atan2(dy, dx)`), Blickrichtung in 2D */
export type BendPose = { x: number; y: number; yaw: number; dir: Dir };

const looks = new WeakMap<Curve, { out: Dir[]; home: Dir[] }>();
/** Blickrichtungen in 2D längs des Bogens (`PER` Proben je Feld, mit Hysterese), vorwärts und rückwärts, je Bogen einmal */
function facesOf(c: Curve): { out: Dir[]; home: Dir[] } {
  let l = looks.get(c);
  if (!l) {
    const n = Math.ceil(c.length * PER);
    const at = (s: number) => c.at(Math.max(0, Math.min(c.length, s))).yaw;
    l = {
      out: faces(Array.from({ length: n + 1 }, (_, i) => at(i / PER))),
      home: faces(Array.from({ length: n + 1 }, (_, i) => wrap(at(c.length - i / PER) + Math.PI))),
    };
    looks.set(c, l);
  }
  return l;
}

/**
 * Lage auf dem Bogen `b` bei Fortschritt `p` einer Fahrt (Felder der Strecke), rückwärts mit `back`, und `ahead` Felder
 * längs des Bogens in Fahrtrichtung weiter (negativ: zurück)
 */
export function poseOnBend(b: Bend, p: number, back = false, ahead = 0): BendPose {
  const c = b.curve;
  const s = arcOfBend(b, p, back) + (back ? -ahead : ahead);
  const q = pointAt(c, s);
  const f = facesOf(c);
  const dir = back ? faceAt(f.home, c.length - s) : faceAt(f.out, s);
  return { x: q.x, y: q.y, yaw: back ? wrap(q.yaw + Math.PI) : q.yaw, dir };
}

/** So weit (Felder) vor dem Rand eines Felds beginnt `heightUnder`, zur Höhe des Nachbarn hin zu gleiten */
export const EDGE = 0.2;

/**
 * Höhe (Blöcke) unter einem Punkt (x, y) auf dem Bogen (Felder, Mitte eines Felds bei ganzen Zahlen): die des Felds
 * darunter; ab `EDGE` vor seinem Rand gleitet sie weich zur Hälfte zwischen ihm und dem Nachbarn dahinter (am Rand
 * genau die Mitte; nur über eine Stufe von höchstens einem Block), so springt nichts über eine Stufe und schneidet nie
 * tiefer als die halbe Stufe ein
 */
export function heightUnder(h: (x: number, y: number) => number, x: number, y: number): number {
  const [cx, cy] = [Math.round(x), Math.round(y)];
  const z = h(cx, cy);
  let dz = 0;
  for (const [d, nx, ny] of [
    [x - cx, cx + Math.sign(x - cx), cy],
    [y - cy, cx, cy + Math.sign(y - cy)],
  ] as const) {
    const t = Math.abs(d) - (0.5 - EDGE);
    const step = t > 0 ? h(nx, ny) - z : 0;
    if (Math.abs(step) <= 1) dz += (step * t) / EDGE / 2; // nur über eine Stufe, nie an eine Wand hinauf
  }
  return z + dz;
}
