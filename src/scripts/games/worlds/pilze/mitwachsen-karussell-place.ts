// Bau des Pilzkarussells im Tanzkreis (#298 PZ9, Plan docs/games/pilzwelt.md) – rein und deterministisch: mitten im
// Kreis der Glockenpilze (`PILZE.karussell.at`) das Feld des Stiels und ringsum die acht Felder unter dem Hut, alle fest
// (`karussell`; niemand geht über den Hut, ein Tier läuft nie darauf, wer von außen hineinläuft, steigt ein: das sagt
// die Fahr-Engine am Halt). Gebaut nach den Orten (`placeOrte`) und vor den Wohnplätzen der Tiere (`buildPilze`), nur auf
// freies Moos des Grundrisses; der Grundriss selbst bleibt, wie er war (der Tanzkreis ist ein Platz, dort wachsen ohnehin
// keine Pilze). Teil des Welt-Pakets.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Pilzkarussell)

import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE, type Spot } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';

const key = (x: number, y: number) => `${x},${y}`;

/** Die Felder des Karussells [quer, nach Norden]: zuerst der Stiel, dann die acht Felder des Rings */
export function karussellSpots(): Spot[] {
  const [u, v] = PILZE.karussell.at;
  const out: Spot[] = [[u, v]];
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) if (du || dv) out.push([u + du, v + dv]);
  return out;
}

/**
 * Das Karussell in die Karte legen: nur, wenn alle neun Felder freies Moos des Pilzwalds sind (kein Weg, kein Ding); dann
 * alle fest mit dem Ding `karussell`, der Stiel mit `note` 0, der Ring mit 1. `at` bildet [quer, nach Norden] auf ein
 * Feld der Karte ab
 */
export function placeKarussell(
  map: ReadonlyMap<string, Cell>,
  at: (u: number, v: number) => Point,
  put: (p: Point, c: Cell) => void,
) {
  const cells = karussellSpots().map((s) => {
    const p = at(...s);
    return [p, map.get(key(...p))] as const;
  });
  const free = (c: Cell | undefined) =>
    !!c && c.region === 'pilze' && !c.deco && !c.solid && !c.garden && c.ground === 'moss';
  if (!cells.every(([, c]) => free(c))) return;
  cells.forEach(([p, c], i) => put(p, { ...c!, deco: 'karussell', solid: true, note: i === 0 ? 0 : 1 }));
}
