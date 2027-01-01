// Bau der Orte des Pilzwalds, die antworten (#298 PZ7, Plan docs/games/pilzwelt.md) – rein und deterministisch: Hüpfhüte
// auf der Hüpfhutwiese, Pustepilze im Pustepilzhain, der Tanzkreis aus Glockenpilzen und der Krötenstein am Tauteich
// (Lagen `PILZE.orte`). Gebaut beim Bau der Welt nach dem Grundriss und vor den Wohnplätzen der Tiere (`buildPilze`), nur
// auf Moos des Grundrisses, nie auf dem Lieblingsort einer Art; der Grundriss selbst (`pilzPlan`) bleibt, wie er war.
// Seerosen-Pilze und Schnirkels Glitzerspur sind nur Bild (mitwachsen-pilze-orte-bild.ts). Teil des Welt-Pakets.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Orte)

import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE, type Spot } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';

const key = (x: number, y: number) => `${x},${y}`;

/**
 * Die Glockenpilze des Tanzkreises [quer, nach Norden], der Reihe nach gegen den Uhrzeiger, der erste `phase` Schritte
 * nach Osten (Ton 0 … n−1; seit #352 F2 ein halber Schritt: die Lücke im Süden führt zum Einstieg des Karussells)
 */
export function glockenSpots(): Spot[] {
  const { at, r, n, phase } = PILZE.orte.glocken;
  return Array.from({ length: n }, (_, k) => {
    const a = ((k + phase) / n) * Math.PI * 2;
    return [Math.round(at[0] + Math.cos(a) * r), Math.round(at[1] + Math.sin(a) * r)] as Spot;
  });
}

/** Ein Ort, der gebaut wird: Lage [quer, nach Norden] und wie aus dem Moos dort sein Feld wird */
export type OrtCell = { at: Spot; make: (moss: Cell) => Cell };

/** Die Orte, die gebaut werden: Hüpfhüte, Pustepilze, Glockenpilze und der Krötenstein */
export function orteCells(): OrtCell[] {
  const floor = PILZE.floor;
  const out: OrtCell[] = [];
  for (const [u, v, size] of PILZE.orte.huepfhuete)
    out.push({ at: [u, v], make: (m) => ({ ...m, h: floor + 1, swell: floor, deco: 'huepfhut', note: size }) });
  for (const [u, v, size] of PILZE.orte.pustepilze)
    out.push({ at: [u, v], make: (m) => ({ ...m, deco: 'pustepilz', solid: true, note: size }) });
  glockenSpots().forEach((at, k) =>
    out.push({ at, make: (m) => ({ ...m, deco: 'glockenpilz', solid: true, note: k }) }),
  );
  out.push({ at: PILZE.orte.stein, make: (m) => ({ ...m, h: floor + 1, swell: floor, deco: 'kroetenstein' }) });
  return out;
}

/**
 * Die Orte in die Karte legen: nur auf freies Moos des Pilzwalds (kein Weg, kein Ding, nicht die Wiese am Bett, nicht
 * der Weg vom Gang). `at` bildet [quer, nach Norden] auf ein Feld der Karte ab
 */
export function placeOrte(
  map: ReadonlyMap<string, Cell>,
  at: (u: number, v: number) => Point,
  way: ReadonlySet<string>,
  put: (p: Point, c: Cell) => void,
) {
  for (const o of orteCells()) {
    const p = at(...o.at);
    const c = map.get(key(...p));
    if (!c || c.region !== 'pilze' || c.deco || c.solid || c.garden || c.ground !== 'moss' || way.has(key(...p)))
      continue;
    put(p, o.make(c));
  }
}
