// Die Moosbahn der Schneckenbahn in den Bau des Pilzwalds setzen (#352 F5; die Bahn selbst:
// mitwachsen-schneckenbahn.ts) – rein, eigene Datei, damit Grundriss und Bau (mitwachsen-pilze.ts) die Regeln der Bahn
// nicht importieren (wie Hutrutsche und Karussell; Muster: das Bohlengleis der Dattelbahn,
// worlds/sand/mitwachsen-dattelbahn-place.ts). Die Runde liegt im Grundriss fest (`PILZE.bahn`: durch ihre Wegpunkte, jede
// Ecke ein Bogen, gemeinsames Bogen-Modul: `roundPath`, `cellsAlong`); ihre Felder bekommen die Strecke (`Cell.ride`
// `'schneckenbahn'`) und bleiben, was sie waren: Moos oder Erdpfad, begehbar wie ein Weg. Man geht über die Moosbahn,
// nichts wird abgeschnitten. Im Grundriss bleiben die Felder der Runde freies Moos (`bahnBand`, `keep`): kein Riesenpilz
// näher als drei Felder, kein kleiner Pilz auf der Bahn, kein Hut darüber. Nur auf freien Feldern; ist eins nicht frei, gibt es
// keine Bahn (die Tests prüfen, dass sie in jeder Lage liegt und alles ringsum erreichbar bleibt).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schneckenbahn)

import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE, type Spot } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Laid } from '../../../../lib/games/bend';
import { cellsAlong, roundPath } from '../../../../lib/games/curve';
import type { Cell } from '../../mitwachsen-cell';

/** Kennung der Schneckenbahn (`RideId`, `Cell.ride`) */
export const SCHNECKENBAHN = 'schneckenbahn';

const key = (x: number, y: number) => `${x},${y}`;

/**
 * Die Runde auf dem Bogen in Feldern der Welt (`at`: Lage [quer, nach Norden] → Feld): der Weg durch die Wegpunkte
 * (`PILZE.bahn.loop`, der erste und der letzte der Sitz am Pilzbett), die Felder darunter (`path`, das erste und das
 * letzte der Sitz) und je Feld die Stelle auf dem Bogen (`arcs`). Hängt nur an der Lage: Der Bau legt die Moosbahn auf
 * dieselben Felder, auf denen später die Bahn fährt
 */
export function bahnLaid(at: (u: number, v: number) => Point): Laid {
  const curve = roundPath(
    PILZE.bahn.loop.map(([u, v]) => at(u, v)),
    PILZE.bahn.bend,
  );
  return { curve, ...cellsAlong(curve) };
}

/** Die Felder der Runde im Grundriss [quer, nach Norden] (ohne Welt), das erste und das letzte der Sitz am Pilzbett */
export const bahnSpots = (): Spot[] => bahnLaid((u, v) => [u, v]).path;

/**
 * Die Felder der Runde im Grundriss ("u,v"): Sie bleiben freies Moos (`keep` in `pilzPlan`), so steht kein Riesenpilz
 * näher als drei Felder an ihr (`roomy`, sein Hut ragt nicht über die Bahn) und kein kleiner Pilz auf ihr. Nur die Runde
 * selbst, nicht ihre Nachbarn: Mit ihnen fielen 20 der 57 Riesenpilze weg
 */
export const bahnBand = (): Set<string> => new Set(bahnSpots().map(([u, v]) => key(u, v)));

/** Darf die Moosbahn auf diesem Feld liegen? Begehbares Moos oder Erdpfad des Pilzwalds ohne Ding, nicht im Zuhause */
export const free = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'pilze' && !c.deco && !c.solid && !c.garden && !c.ride && c.ground !== 'water';

/**
 * Legt der Bau die Moosbahn? Immer, nur ein Test schaltet es aus, um dieselbe Welt ohne Bahn zu vergleichen (ein
 * Schalter statt `vi.mock`, wie `BAHN_LAY` der Dattelbahn)
 */
export const SCHNECKE_LAY = { on: true };

/**
 * Die Moosbahn setzen (aus `buildPilze`, nach Orten, Hutrutsche und Karussell, vor der Suche, was man erreicht, und vor
 * den Wohnplätzen der Tiere: Auf der Bahn wohnt niemand): jedes Feld der Runde bekommt die Strecke (`Cell.ride`), sonst
 * bleibt es, wie es ist; nur, wenn alle Felder frei sind (sonst gibt es keine Bahn)
 */
export function placeSchneckenbahn(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  if (!SCHNECKE_LAY.on) return;
  const { path } = bahnLaid(at);
  if (!path.every((p) => free(map.get(key(...p))))) return;
  for (const p of path.slice(0, -1)) put(p, { ...map.get(key(...p))!, ride: SCHNECKENBAHN });
}
