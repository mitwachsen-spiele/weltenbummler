// Blickplatte – rein, ohne DOM: eine Trittplatte vor einem Ort aus einem Welt-Paket (kein Tor), auf der die Kamera wie
// an den Torplatten zur Front dreht (Drehung zur Torfront, mitwachsen-turn-3d.ts) und in 2D, bei reduzierter Bewegung
// und mit „Kamera bewegen: aus“ die Postkarte der Front kommt (mitwachsen-card.ts). Die erste ist die goldene
// Pyramidenplatte der Wüste (#217 Aufgabe 11c, `View2D.fronts`). Ein Paket meldet seine Fronten; der Kern merkt sich nur
// in der Ansicht (nie gespeichert), wann die Figur eine Platte betreten oder verlassen hat (`frontToy`), wie bei den
// Torplatten (`plateToy` in mitwachsen-plate-toy.ts), und wann die Postkarte kommt (`frontCard`, wie `postcard` in
// mitwachsen-plate.ts). Die Spiellogik liest nichts davon.
// Spezifikation: docs/specs/mitwachsen.md (Begriff „Drehung zur Torfront“, „Was angezeigt wird“: Postkarte der Torfront)

import type { Point } from '../../data/games/mitwachsen';
import { POSTCARD_MS } from './mitwachsen-plate';

/** Heranrücken am Ziel der Drehung statt der Werte der Torplatten (mitwachsen-camera.ts): Blickpunkt, Blickhöhe, Neigung, Abstand */
export type Reach = { shift: number; lookY: number; tilt: number; dist: number };
/** Kamera der Postkarte in 3D statt der Werte der Tore (mitwachsen-card-3d.ts): Abstand vor der Front, Augenhöhe, Blickhöhe */
export type CardView = { dist: number; eye: number; look: number };

/**
 * Eine Front mit Platte aus einem Welt-Paket: Kennung (mit dem Paket davor, `sand:pyramide`), Feld am Boden der Front
 * (`mid`, die Höhe dort), ihre Mitte in Feldern (`at`, Bruchteile), Richtung von der Platte weg zur Front (`out`, wie
 * `GatePlace.out`: die Lage der Drehung folgt daraus), die Felder der Platte und, wenn die Front größer ist als ein Tor,
 * wie weit die Kamera am Ziel rückt (`reach`) und wo die Kamera der Postkarte steht (`card`)
 */
export type Front = {
  id: string;
  mid: Point;
  at: readonly [number, number];
  out: Point;
  plate: readonly Point[];
  reach?: Reach;
  card?: CardView;
};

/** Betreten oder Verlassen der Platte der Front `id` zur Zeit `since` (ms); `on`: die Figur steht darauf */
export type FrontFx = { id: string; since: number; on: boolean };

/** Die Front, deren Platte auf (x, y) liegt, sonst undefined */
export const frontAt = (fronts: readonly Front[], x: number, y: number): Front | undefined =>
  fronts.find((f) => f.plate.some((p) => p[0] === x && p[1] === y));

/**
 * Merkt sich je Bild (flüchtig), welche Blickplatte die Figur zuletzt betreten oder verlassen hat; `at`: wo ihr Körper
 * gerade ist (gerundet aufs Feld). In einer neuen Welt merkt sie nur, wo die Figur steht (`since` −∞: gleich da). Im
 * Schlaf und im Fahrzeug steht niemand darauf. Still: Die Antwort der Platte ist das Bild (die Pyramidenplatte: die
 * Katzen schauen her)
 */
export function frontToy() {
  let fx: FrontFx | null = null;
  let seen: unknown = null;
  return (fronts: readonly Front[], world: unknown, at: { x: number; y: number }, away: boolean, now: number) => {
    const id = away ? undefined : frontAt(fronts, Math.round(at.x), Math.round(at.y))?.id;
    const was = fx?.on ? fx.id : undefined;
    const fresh = world !== seen;
    seen = world;
    if (id === was && !fresh) return fx;
    if (id) fx = { id, since: fresh ? -Infinity : now, on: true };
    else fx = was && !fresh ? { id: was, since: now, on: false } : null;
    return fx;
  };
}

/**
 * Front, deren Postkarte gerade kommt: seit `POSTCARD_MS` steht die Figur auf ihrer Platte, sonst null. Anders als vor
 * den Toren im Norden auch, wenn die Front nach Süden schaut: Sie liegt weiter weg und ist höher als ein Tor (die
 * Pyramidenplatte liegt neun Reihen vor der Tür), die Kamera von Süden zeigt sie in 2D nicht ganz
 */
export const frontCard = (fx: FrontFx | null, now: number, fronts: readonly Front[]): Front | null => {
  if (!fx?.on || now - fx.since < POSTCARD_MS) return null;
  return fronts.find((g) => g.id === fx.id) ?? null;
};
