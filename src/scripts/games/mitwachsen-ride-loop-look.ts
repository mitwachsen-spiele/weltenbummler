// Das Bild einer Rundfahrt mit Halten auf einer Spur am Boden (#352 F5, aus der Dattelbahn der Wüste gezogen, #217
// Aufgabe 8) – rein, ohne DOM und Three.js, für Pakete: wo ein Wagen bei einem Fortschritt der Runde steht, ein Stück
// längs des Bogens vor oder hinter dem Sitz, genau auf dem Bogen, auch über das Ende der Runde hinweg (`loopSpot`), und
// die Spur der Runde je Feld als glatte Stücke genau längs des Bogens (`loopTrack`: Querstücke und zwei Leisten, wie das
// Gleis von Funkel, `railSheets`). Pakete importieren einander nicht, darum liegt das hier: das Bohlengleis der
// Dattelbahn (worlds/sand/mitwachsen-dattelbahn-look.ts) und die Moosbahn der Schneckenbahn des Pilzwalds
// (worlds/pilze/mitwachsen-schneckenbahn-look.ts) zeichnen sich damit, ihre Wagen stehen damit auf dem Bogen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Schleife mit Halten“, „Die Wüstenwelt“, Dattelbahn, und „Der
// Pilzwald“, Schneckenbahn)

import { arcOfBend, bendFor } from '../../lib/games/bend';
import { heightUnder, poseOnBend } from '../../lib/games/bend-pose';
import { TEXEL, along, railSheets, type RailGauge } from '../../lib/games/rail-fine';
import { key } from './mitwachsen-ride-kit';
import type { RideRoute } from './mitwachsen-rider';
import { sheetBox } from './mitwachsen-sheet';
import type { Box } from './mitwachsen-view';
import type { World } from './mitwachsen-world';

/** Höhe des Bodens unter dem Feld (x, y), auf dem Spur und Wagen liegen */
export type GroundAt = (x: number, y: number) => number;

/**
 * Lage bei Fortschritt `p` der Runde `r`, `d` Felder längs des Bogens weiter (ein Wagen voraus positiv, zurück
 * negativ), genau auf dem Bogen, auch über das Ende der Runde hinweg (sie schließt sich am Sitz des ersten Halts); Kurs
 * stufenlos für 3D (`glide`), Blick in 2D mit Hysterese, Höhe weich über Stufen (`ground`)
 */
export function loopSpot(r: RideRoute, p: number, d: number, ground: GroundAt, glide: boolean) {
  const q = poseOnBend(bendFor(r)!, 0, false, loopArc(r, p, d));
  const z = heightUnder(ground, q.x, q.y);
  return { x: q.x, y: q.y, z, dir: q.dir, ...(glide && { yaw: q.yaw }) };
}

/** Stelle auf dem Bogen der Runde `r` (Felder ab dem Sitz am ersten Halt) bei Fortschritt `p`, `d` Felder weiter */
export function loopArc(r: RideRoute, p: number, d: number): number {
  const b = bendFor(r)!;
  const n = r.path.length - 1;
  const len = b.curve.length;
  return (((arcOfBend(b, ((p % n) + n) % n) + d) % len) + len) % len;
}

/** Wie eine Spur aussieht: Spur (`gauge`), Farben und Dicke der Querstücke (`plank`) und der Leisten (`rail`) */
export type LoopTrackLook = {
  gauge: RailGauge;
  plank: { color: readonly [string, string]; h: number };
  rail: { color: readonly [string, string]; h: number };
};

const tracks = new WeakMap<RideRoute, Map<string, Box[]>>();
/**
 * Die Spur der Runde `r` je Feld der Runde (als "x,y"): Querstücke und Leisten als glatte Stücke genau längs des Bogens
 * (`railSheets` aus den Punkten der Mittellinie je Feld, eine geschlossene Runde), die Leisten auf den Querstücken, über
 * einen Nachbarn anderer Höhe auf dessen Höhe (`ground`), nie über ein Feld, das `clip` nicht zulässt; je Strecke einmal.
 * Ohne Bogen leer
 */
export function loopTrack(
  world: World,
  r: RideRoute,
  look: LoopTrackLook,
  ground: GroundAt,
  clip: (x: number, y: number) => boolean,
): Map<string, Box[]> {
  const b = bendFor(r);
  if (!b) return new Map();
  const known = tracks.get(r);
  if (known) return known;
  const path = r.path;
  const spots: [number, number][][] = path.map(() => []);
  for (const q of along(b.curve, path, TEXEL)) spots[q.k]!.push([q.x, q.y]);
  // das letzte Feld ist wieder der Sitz am ersten Halt: Seine Punkte trägt das Feld davor (jeder Punkt genau einmal)
  const cells = path.slice(0, -1);
  const own = [...spots.slice(0, -2), [...spots.at(-2)!, ...spots.at(-1)!]];
  const sheets = railSheets(cells, own, ground, look.gauge, true, clip);
  const made = new Map<string, Box[]>();
  sheets.forEach((list, i) => {
    const [x, y] = cells[i]!;
    const h = world.cell(x, y).h;
    made.set(
      key(x, y),
      list.map(({ kind, pts, caps }): Box => {
        const [side, top] = kind ? look.rail.color : look.plank.color;
        return sheetBox(
          x,
          y,
          h + (kind ? look.plank.h : 0),
          { pts, caps },
          kind ? look.rail.h : look.plank.h,
          side,
          top,
          undefined,
          {},
        );
      }),
    );
  });
  tracks.set(r, made);
  return made;
}
