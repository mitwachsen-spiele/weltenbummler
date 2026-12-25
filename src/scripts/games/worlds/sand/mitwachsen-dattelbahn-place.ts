// Das Bohlengleis der Dattelbahn in den Bau der Wüstenwelt setzen (#217 Aufgabe 8; die Bahn selbst:
// mitwachsen-dattelbahn.ts) – rein, eigene Datei, damit der Bau (mitwachsen-sand.ts) die Regeln der Bahn nicht importiert
// (wie die Dünenrutsche). Die Runde liegt im Grundriss fest (`SAND.bahn`: durch ihre Wegpunkte, jede Ecke ein Bogen mit
// Halbmesser `bend`, gemeinsames Bogen-Modul: `roundPath`, `cellsAlong`); ihre Felder bekommen die Strecke
// (`Cell.ride` `'dattelbahn'`) und bleiben, was sie waren: Sand, Weg, Düne oder Pflaster, begehbar wie ein Weg. Man geht
// über das Gleis, nichts wird abgeschnitten. Nur auf freien Feldern; ist eins nicht frei, gibt es keine Bahn (die Tests
// prüfen, dass sie in jeder Lage liegt und alles ringsum erreichbar bleibt).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dattelbahn)

import type { Point } from '../../../../data/games/mitwachsen';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Laid } from '../../../../lib/games/bend';
import { cellsAlong, roundPath } from '../../../../lib/games/curve';
import type { Cell } from '../../mitwachsen-cell';

/** Kennung der Dattelbahn (`RideId`, `Cell.ride`) */
export const DATTELBAHN = 'dattelbahn';

const key = (x: number, y: number) => `${x},${y}`;
/** So viele Stufen liegt eine Düne gleich neben dem Gleis höchstens über dem Sand (Böschung am Durchstich) */
export const BANK = 1;
/** Die acht Nachbarn eines Felds (auch schräg) */
export const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/**
 * Die Runde auf dem Bogen in Feldern der Welt (`at`: Lage [quer, nach Norden] → Feld): der Weg durch die Wegpunkte
 * (`SAND.bahn.loop`, der erste und der letzte der Sitz an der Oase), die Felder darunter (`path`, das erste und das
 * letzte der Sitz) und je Feld die Stelle auf dem Bogen (`arcs`). Hängt nur an der Lage: Der Bau legt das Gleis auf
 * dieselben Felder, auf denen später die Bahn fährt
 */
export function bahnLaid(at: (u: number, v: number) => Point): Laid {
  const curve = roundPath(
    SAND.bahn.loop.map(([u, v]) => at(u, v)),
    SAND.bahn.bend,
  );
  return { curve, ...cellsAlong(curve) };
}

/** Darf das Gleis auf diesem Feld liegen? Begehbarer Boden der Wüste ohne Ding (Sand, Weg, Düne, Pflaster) */
export const free = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'sand' && !c.deco && !c.solid && !c.garden && !c.ride && c.ground !== 'water';

/**
 * Legt der Bau das Gleis? Immer, nur der Test der Seed-Verschiebung (mitwachsen-dattelbahn-seeds.test.ts) schaltet es
 * aus, um dieselbe Welt ohne Gleis zu vergleichen (ein Schalter statt `vi.mock`: Der tiefe Lauf teilt die Module)
 */
export const BAHN_LAY = { on: true };

/**
 * Das Gleis setzen (aus `buildSand`, vor der Suche, was man erreicht: Dort wohnt niemand): jedes Feld der Runde bekommt
 * die Strecke (`Cell.ride`), sonst bleibt es, wie es ist; nur, wenn alle Felder frei sind (sonst gibt es keine Bahn).
 * Quer durch eine Düne liegt es seit #217 Review B im Sand (ein Durchstich, `h` = Boden der Wüste): Das Gleis liegt
 * überall eben, und die weiche Düne fällt zu beiden Seiten bis an die Bohlen ab (kein Damm aus Blöcken); gleich neben
 * dem Gleis ist sie höchstens eine Stufe hoch (`BANK`, kein Grat an den Bohlen: so fällt ihr Hang nie steiler ab)
 */
export function placeBahn(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  if (!BAHN_LAY.on) return;
  const { path } = bahnLaid(at);
  if (!path.every((p) => free(map.get(key(...p))))) return;
  const track = path.slice(0, -1);
  for (const p of track) {
    const c = map.get(key(...p))!;
    put(p, { ...c, ride: DATTELBAHN, h: Math.min(c.h, SAND.floor) });
  }
  for (const [x, y] of track)
    for (const [dx, dy] of AROUND) {
      const c = map.get(key(x + dx, y + dy));
      if (c && !c.ride && c.region === 'sand' && c.ground === 'sand' && !c.deco && c.h > SAND.floor + BANK)
        put([x + dx, y + dy], { ...c, h: SAND.floor + BANK });
    }
}
