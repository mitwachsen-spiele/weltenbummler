// Ufer und Übergänge im Grundriss der Lava-Welt (#125, Aufgabe 1): Am Rand des Dampftals mischen sich Bernstein und
// Basalt (`mixGround`, Farbkonzept „Schoko und Honig“ mit gemischten Übergängen statt einer geraden Kante), und an den
// Orten liegen einzelne fest gesetzte Basaltbrocken gleich hinter dem Krustensaum (`boulderSpot`, Ufer C). Rein und
// deterministisch, hängt nicht vom Seed ab; Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Block-Lava“)

import { rand01 } from '../../../../lib/games/rng';
import { LAVA, type Spot } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Ground } from '../../mitwachsen-cell';

/** Was `boulderSpot` von einem Feld des Grundrisses braucht (`PlanCell` in mitwachsen-lava.ts) */
type UferCell = {
  u: number;
  o: number;
  kind: 'floor' | 'crust' | 'lava' | 'deck' | 'knob' | 'switch' | 'cliff';
  keep?: true;
  lane?: number;
  deco?: string;
};

const key = (x: number, y: number) => `${x},${y}`;
const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** So viele Felder breit mischen sich Dampftal und Basalt an ihrer Grenze (zu jeder Seite die Hälfte) */
export const MIX = 3;

/**
 * Boden an der Grenze des Dampftals (#125, Farbkonzept: gemischte Übergänge statt einer geraden Kante): in einem Streifen
 * von `MIX` Feldern mischen sich Bernstein und Basalt, innen mehr Bernstein, außen mehr Basalt (fest, nicht je Seed)
 */
export function mixGround(u: number, o: number, ground: Ground): Ground {
  if (ground !== 'basalt' && ground !== 'ochre') return ground;
  const z = LAVA.zones.dampftal;
  const d = Math.hypot(u - z.at[0], o - z.at[1]) - z.r;
  if (Math.abs(d) >= MIX / 2) return ground;
  return rand01(125, u, o) < 0.5 - d / MIX ? 'ochre' : 'basalt';
}

/**
 * Platz eines Basaltbrockens nahe `at`: freier Boden gleich hinter dem Krustensaum (ein Nachbar ist Saum, keiner Lava),
 * nicht frei zu halten, nicht im Ring des Stapftopfs, ohne Ding, und ringsum (auch schräg) nur begehbarer Boden ohne Ding:
 * So versperrt er nie einen schmalen Weg. Der nächste solche Platz, sonst keiner
 */
export function boulderSpot<C extends UferCell>(out: ReadonlyMap<string, C>, at: Spot): C | undefined {
  const near = (c: C, kind: UferCell['kind']) =>
    AROUND.some(([du, dv]) => out.get(key(c.u + du, c.o + dv))?.kind === kind);
  const open = (c: C) =>
    AROUND.every(([du, dv]) => {
      const n = out.get(key(c.u + du, c.o + dv));
      return !!n && (n.kind === 'floor' || n.kind === 'crust') && !n.deco;
    });
  let best: C | undefined;
  for (let dv = -4; dv <= 4; dv++)
    for (let du = -4; du <= 4; du++) {
      const c = out.get(key(at[0] + du, at[1] + dv));
      if (c?.kind !== 'floor' || c.keep || c.lane !== undefined || c.deco || near(c, 'lava') || !near(c, 'crust'))
        continue;
      if (!open(c)) continue;
      const d = (c: C) => Math.hypot(c.u - at[0], c.o - at[1]);
      if (!best || d(c) < d(best)) best = c;
    }
  return best;
}
