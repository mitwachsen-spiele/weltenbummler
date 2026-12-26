// Die Runde des Glasbodenboots und der Möwenfelsen im Bau der Wasserwelt (#235 W8; das Boot selbst:
// mitwachsen-wasser-boot.ts) – rein, eigene Datei, damit der Bau (mitwachsen-wasser.ts) die Regeln des Boots nicht
// importiert (wie die Muschelrutsche). Die Runde liegt im Grundriss fest (`WASSER.boot`: durch ihre Wegpunkte, jede Ecke
// ein Bogen mit Halbmesser `bend`, gemeinsames Bogen-Modul: `roundPath`, `cellsAlong`) und nur auf dem See: Ihre Felder
// bleiben Wasser, der Bau setzt dort nichts. Er setzt nur den Möwenfelsen (`moewenfels`, fest) auf die Felder des Sees um
// `WASSER.boot.rock`, um den die Runde fährt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Glasbodenboot)

import type { Point } from '../../../../data/games/mitwachsen';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Laid } from '../../../../lib/games/bend';
import { cellsAlong, roundPath } from '../../../../lib/games/curve';
import type { Cell } from '../../mitwachsen-cell';

/** Kennung des Glasbodenboots (`RideId`) */
export const GLASBOOT = 'glasboot';

const key = (x: number, y: number) => `${x},${y}`;

/**
 * Die Runde auf dem Bogen in Feldern der Welt (`at`: Lage [quer, nach Norden] → Feld): der Weg durch die Wegpunkte
 * (`WASSER.boot.loop`, der erste und der letzte vor dem Ende des langen Stegs), die Felder darunter (`path`, das erste
 * und das letzte der Sitz dort) und je Feld die Stelle auf dem Bogen (`arcs`). Hängt nur an der Lage
 */
export function bootLaid(at: (u: number, v: number) => Point): Laid {
  const curve = roundPath(
    WASSER.boot.loop.map(([u, v]) => at(u, v)),
    WASSER.boot.bend,
  );
  return { curve, ...cellsAlong(curve) };
}

/** Höhe des Möwenfelsens im Bild über dem Grund des Sees (Blöcke): in der Mitte, an den Seiten, an den Ecken (eine Kuppe) */
export const ROCK_H = { top: 1.75, side: 1.4, corner: 1.1 } as const;

/** Die Felder des Möwenfelsens [quer, nach Norden]: der Kreis um `WASSER.boot.rock` */
export function rockSpots(): [number, number][] {
  const { at, r } = WASSER.boot.rock;
  const out: [number, number][] = [];
  for (let v = Math.floor(at[1] - r); v <= Math.ceil(at[1] + r); v++)
    for (let u = Math.floor(at[0] - r); u <= Math.ceil(at[0] + r); u++)
      if (Math.hypot(u - at[0], v - at[1]) < r) out.push([u, v]);
  return out;
}

/**
 * Den Möwenfelsen setzen (aus `buildWasser`): jedes seiner Felder, das See ist, wird fester Fels im Wasser (der Grund
 * bleibt Wasser, `moewenfels`; Höhe im Bild in `note`, Zehntel eines Blocks, in der Mitte am höchsten)
 */
export function placeBoot(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const [cu, cv] = WASSER.boot.rock.at;
  for (const [u, v] of rockSpots()) {
    const p = at(u, v);
    const c = map.get(key(...p));
    if (!c || c.ground !== 'water' || c.deco || c.region !== 'wasser') continue;
    const h = u === cu && v === cv ? ROCK_H.top : u === cu || v === cv ? ROCK_H.side : ROCK_H.corner;
    put(p, { ...c, deco: 'moewenfels', solid: true, note: Math.round(h * 10) });
  }
}
