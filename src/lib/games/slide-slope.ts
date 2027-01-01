// Die Glätte der Rutschen (#352 F4, Rückmeldung des Vaters vom 31.12.2026: „Die Rutschen haben manchmal Zacken.
// Vermutlich wegen der Voxel. Das muss glatter werden.“) – rein, generisch, läuft im Browser: die Höhe einer Rutsche
// längs ihres Bogens als glatte Kurve, für jede Rutsche derselbe Baustein wie die gemeinsame Glättung der Fahrten.
// - `easeSlope`: die Rinne einer Rutsche auf eigenem Unterbau (Pfosten, Rücken, Felsen): oben fast eben, in der Mitte am
//   steilsten, unten flach auslaufend (Dünen-, Muschel-, Hut- und Baumrutsche);
// - `stairSlope`: die Bahn einer Rutsche über Stufen des Geländes (Rodelberg, Regenbogenberg, Terrassen der Lava-Welt):
//   Statt Stufe für Stufe hinabzufallen (eben, dann ein Block auf ein Drittel Feld), gleitet sie auf einer Rampe, die jede
//   Stufe an ihrer Kante berührt und nie in sie schneidet, zweimal gleitend gemittelt wie jede andere Fahrt (`smoothRamp`,
//   smooth-ramp.ts). Oben liegt sie auf dem Startfeld, unten auf dem Landeplatz, genau wie zuvor.
// Die Bildrate prüft `slopeSteps` Bild für Bild: Höhe ohne Sprung und ohne Ruck.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“, Glatte Rutschen)

import type { Curve } from './curve';
import { smoothRamp } from './smooth-ramp';

/** Weich von 0 nach 1, an beiden Enden flach */
const smooth = (t: number) => {
  const q = Math.max(0, Math.min(1, t));
  return q * q * (3 - 2 * q);
};

/**
 * Höhe einer Rinne (Blöcke) an der Stelle `s` eines Bogens der Länge `length`: oben `top`, unten `foot`, dazwischen
 * geschwungen (oben fast eben, in der Mitte am steilsten, unten flach auslaufend)
 */
export const easeSlope = (top: number, foot: number, length: number, s: number): number =>
  foot + (top - foot) * (1 - smooth(length > 0 ? s / length : 1));

/** So fein (Felder längs des Bogens) tastet `stairSlope` die Stufen ab */
export const SLOPE_PROBE = 1 / 16;
/** So weit (Felder längs des Bogens) mittelt `stairSlope` höchstens (halbe Breite des Dreiecks aus zwei Mitteln) */
export const SLOPE_WIDTH = 1.5;

/** Eine Höhe längs eines Bogens: an der Stelle `s` (0 … `length`), oben `top`, unten `foot` */
export type Slope = { readonly length: number; readonly top: number; readonly foot: number; at(s: number): number };

/**
 * Die glatte Bahn einer Rutsche über Stufen (`h`: Höhe des Felds, in dem ein Punkt liegt; Mitte eines Felds bei ganzen
 * Zahlen) längs des Bogens `curve`, nur bergab: Unter dem Bogen zählt je Stelle die höchste Stufe, die noch kommt (so
 * steigt sie nie). Die Rampe geht durch die Kanten der Stufen, um die Breite des Mittels nach vorn gerückt, und wird
 * zweimal gleitend gemittelt (`smoothRamp`): So liegt sie überall auf oder über den Stufen, nie darin, ändert Höhe und
 * Neigung stetig und steigt nie. Oben liegt sie genau auf dem Startfeld (`top`), unten genau auf dem Landeplatz (`foot`),
 * dazwischen gleitet sie ohne Stufe; vor dem Landeplatz (dessen Strecke `landing` lang ist) läuft sie flach aus. Die
 * Breite des Mittels ist `width`, höchstens ein Viertel der Länge des Landeplatzes auf dem Bogen
 */
export function stairSlope(curve: Curve, h: (x: number, y: number) => number, width = SLOPE_WIDTH): Slope {
  const length = curve.length;
  const n = Math.max(1, Math.ceil(length / SLOPE_PROBE));
  const step = length / n;
  const ground = Array.from({ length: n + 1 }, (_, i) => {
    const p = curve.at(Math.min(length, i * step));
    return h(Math.round(p.x), Math.round(p.y));
  });
  // die höchste Stufe, die noch kommt (nie bergauf)
  const under = ground.slice();
  for (let i = n - 1; i >= 0; i--) under[i] = Math.max(under[i]!, under[i + 1]!);
  const [top, foot] = [under[0]!, under[n]!];
  // die Kanten: wo die Stufe endet, ihre Höhe
  const edges: { s: number; z: number }[] = [];
  for (let i = 0; i < n; i++) if (under[i + 1]! < under[i]!) edges.push({ s: (i + 0.5) * step, z: under[i]! });
  if (!edges.length || !(top > foot)) return { length, top, foot, at: () => top };
  const landing = length - edges.at(-1)!.s;
  const w = Math.max(step, Math.min(width, landing / 4));
  // die Rampe: eben bis zur ersten Kante (um `w` gerückt), dann von Kante zu Kante, zuletzt flach auf den Landeplatz
  const knots: { s: number; z: number }[] = [{ s: 0, z: top }, ...edges.map((e) => ({ s: e.s + w, z: e.z }))];
  knots.push({ s: edges.at(-1)!.s + w + landing / 2, z: foot }, { s: length, z: foot });
  const ramp = (s: number) => {
    let k = 0;
    while (k < knots.length - 2 && knots[k + 1]!.s < s) k++;
    const [a, b] = [knots[k]!, knots[k + 1]!];
    return b.s > a.s ? a.z + (b.z - a.z) * Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : b.z;
  };
  const line = smoothRamp(
    Array.from({ length: n + 1 }, (_, i) => ramp(i * step)),
    w / step,
  );
  // das Mittel hält die Rampe über jeder Stufe (sie ist um seine Breite gerückt); die Grenze nur gegen Rundung
  const at = (s: number) => {
    const t = Math.max(0, Math.min(n, s / step));
    const i = Math.min(n, Math.floor(t + 1e-9));
    return Math.max(under[i]!, Math.min(top, line(t)));
  };
  return { length, top, foot, at };
}

/** Wie gleichmäßig sich ein Wert Bild für Bild ändert: größter Schritt und größte Änderung des Schritts */
export type Steps = { readonly step: number; readonly jerk: number };

/**
 * Bild für Bild (`values`, je Bild einer): der größte Schritt von einem Bild zum nächsten und die größte Änderung des
 * Schritts (zweite Differenz); `turn`: Werte sind Winkel (Bogenmaß, über ±π hinweg gezählt)
 */
export function slopeSteps(values: readonly number[], turn = false): Steps {
  const d = values.slice(1).map((v, i) => {
    const e = v - values[i]!;
    return turn ? Math.atan2(Math.sin(e), Math.cos(e)) : e;
  });
  const dd = d.slice(1).map((v, i) => v - d[i]!);
  return { step: Math.max(0, ...d.map(Math.abs)), jerk: Math.max(0, ...dd.map(Math.abs)) };
}
