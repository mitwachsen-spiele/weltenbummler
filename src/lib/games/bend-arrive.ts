// Gerader Anlauf auf einen Halt (#197 H1, runde Schneespur) – rein, generisch, läuft im Browser: Ein Weg über die acht
// Nachbarn (`AROUND` im Bogen-Modul) biegt oft erst auf dem letzten Feld in seinen Halt, der Bogen darüber wird dort zum
// Haken. `arriveStraight` legt die letzten Felder gerade (auch schräg), aus der Richtung, aus der der Weg ohnehin kommt;
// so hat der Bogen vor dem Anlauf Platz zum Abbiegen. Welche Felder gehen, sagt der Aufrufer.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“)

import { AROUND, type Square } from './bend';

/** So gut muss eine Richtung zur Richtung passen, aus der der Weg kommt (Kosinus), damit der Anlauf aus ihr kommt */
export const ARRIVE_FIT = 0.5;

/**
 * Weg zum Halt `to` mit `n` Feldern geradem Anlauf: `way(goal)` liefert den Weg bis `goal` (leer ohne Weg), `ok(a, b)`
 * sagt, ob der Schritt von `a` nach `b` auf dem Anlauf geht (`a` undefined: nur, ob das erste Feld frei ist); schräg
 * auch über beide Ecken daneben. Die Richtung der acht, die am besten zur Richtung der letzten `look` Felder des Wegs
 * passt (mindestens `ARRIVE_FIT`), mit freiem Anlauf zuerst; leer, wenn es so nicht geht
 */
export function arriveStraight(
  way: (goal: Square) => Square[],
  to: Square,
  n: number,
  look: number,
  ok: (a: Square | undefined, b: Square) => boolean,
): Square[] {
  const plain = way(to);
  if (plain.length <= n + 1) return [];
  const from = plain[Math.max(0, plain.length - 1 - look)]!;
  const [vx, vy] = [to[0] - from[0], to[1] - from[1]];
  const len = Math.hypot(vx, vy) || 1;
  const dirs = AROUND.map(([dx, dy]) => ({
    d: [dx, dy] as const,
    fit: (dx * vx + dy * vy) / (Math.hypot(dx, dy) * len),
  }))
    .filter((o) => o.fit >= ARRIVE_FIT)
    .sort((a, b) => b.fit - a.fit);
  for (const { d } of dirs) {
    const lane = Array.from({ length: n }, (_, k): Square => [to[0] - d[0] * (n - k), to[1] - d[1] * (n - k)]);
    const steps = [...lane, to];
    const fine = steps.every((p, k) => {
      const q = steps[k - 1];
      if (!q) return ok(undefined, p);
      return ok(q, p) && (!(d[0] && d[1]) || (ok(q, [p[0], q[1]]) && ok(q, [q[0], p[1]])));
    });
    if (!fine) continue;
    const head = way(lane[0]!);
    if (head.length) return [...head, ...lane.slice(1), to];
  }
  return [];
}
