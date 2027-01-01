// Bau des großen Pustepilzes für den Schirmchenflug (#352 F6, Plan docs/games/pilzwelt.md) – rein und deterministisch: am
// Südostrand des Pustepilzhains, gleich neben dem Ringweg (`PILZE.schirmchen.pilz`), ein Feld fest (`schirmchenpilz`);
// das Feld daneben zum Weltenpilz hin bleibt Moos, dort steht das Schirmchen (der Halt unten). Gebaut nach dem Karussell
// und vor den Wohnplätzen der Tiere (`buildPilze`), nur, wenn beide Felder freies Moos des Pilzwalds sind; der Grundriss
// selbst bleibt, wie er war (beide Felder liegen im Platz des Hains: dort wachsen keine Riesenpilze und keine kleinen
// Pilze, es sprießt nichts). Teil des Welt-Pakets.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schirmchenflug)

import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell } from '../../mitwachsen-cell';

const key = (x: number, y: number) => `${x},${y}`;

/** Freies Moos des Pilzwalds: kein Ding, nicht fest, nicht die Wiese am Bett */
const bare = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'pilze' && !c.deco && !c.solid && !c.garden && c.ground === 'moss';

/**
 * Den großen Pustepilz in die Karte legen: nur, wenn sein Feld und der Halt daneben freies Moos sind; dann sein Feld fest
 * mit dem Ding `schirmchenpilz`. `at` bildet [quer, nach Norden] auf ein Feld der Karte ab
 */
export function placeSchirmchen(
  map: ReadonlyMap<string, Cell>,
  at: (u: number, v: number) => Point,
  put: (p: Point, c: Cell) => void,
) {
  const [pilz, halt] = [at(...PILZE.schirmchen.pilz), at(...PILZE.schirmchen.halt)];
  const c = map.get(key(...pilz));
  if (!bare(c) || !bare(map.get(key(...halt)))) return;
  put(pilz, { ...c, deco: 'schirmchenpilz', solid: true });
}
