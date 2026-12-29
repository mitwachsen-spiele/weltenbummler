// Fahrart „drehen am Ort“ (#298 PZ9, das Pilzkarussell im Tanzkreis des Pilzwalds) – rein, ohne DOM, für Pakete: ein
// Fahrzeug, das nirgendwo hinfährt, sondern sich als Ganzes langsam um seine Mitte dreht. Für die Fahr-Engine ist es
// eine Rundfahrt (`RideRoute.loop`) mit einem Halt: Der Sitz der Figur läuft auf einem kleinen Kreis um die Mitte
// (`spinLaid`: genau ein Kreis aus `roundPath`, vier Viertelkreise um ein Quadrat, auf dem gemeinsamen Bogen-Modul), die
// Felder darunter (`cellsAlong`) liegen ringsum um das Feld der Mitte, und nach einer Runde ist er wieder am Halt. Zum
// Einsteigen sind nur der Halt und seine beiden Nachbarn im Ring da (`RideRoute.cars`): Wer dort auf das Karussell läuft,
// setzt sich auf den Sitz am Halt, ohne Sprung quer über den Hut; von den anderen Seiten ist es fest wie eine Wand. Was
// neu ist, sagt `RideRoute.spin` (Mitte und Halbmesser): Das Bild dreht danach das ganze Fahrzeug um
// die Mitte, so weit, wie der Sitz auf dem Kreis gekommen ist (`spinTurn`, `spinAngle`), und stellt jeden anderen Teil
// (Sitze, Tupfen, die Spitze) um denselben Winkel weiter. Tempo, sanftes An- und Ankommen, Aussteigen per Antippen
// (`ride-off`) und das Halten vor Tieren macht die Fahr-Engine wie bei jeder Rundfahrt; die Glätte prüft der Guard „Alle
// Fahrzeuge so natürlich wie der Traktor“ wie bei allen Fahrten. Pakete importieren einander nicht, darum liegt das hier.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Pilzkarussell)

import { bendFor, rememberBend, type Laid } from '../../lib/games/bend';
import { arcAt, cellsAlong, roundPath } from '../../lib/games/curve';
import type { Point } from '../../data/games/mitwachsen';
import { key } from './mitwachsen-ride-kit';
import type { RideRoute } from './mitwachsen-rider';

/** Ein Punkt in Feldern (Mitte eines Felds bei ganzen Zahlen) */
export type SpinSpot = readonly [x: number, y: number];

/**
 * Der Kreis des Sitzes in Feldern der Welt: um `at` (Mitte des Felds in der Mitte) mit Halbmesser `r`, Beginn auf dem
 * Halt (`from`: Einheitsschritt von der Mitte zum Halt), zuerst in Richtung `side` (Einheitsschritt quer dazu). Genau ein
 * Kreis: vier Viertelkreise mit Halbmesser `r` um die Ecken eines Quadrats der Seite 2 `r` (`roundPath` rundet jede Ecke
 * so weit, dass die Bögen einander berühren), dazu die Felder darunter (`cellsAlong`, Start und Ziel auf dem Halt)
 */
export function spinLaid(at: SpinSpot, from: SpinSpot, side: SpinSpot, r: number): Laid {
  const p = (f: number, s: number): [number, number] => [
    at[0] + r * (f * from[0] + s * side[0]),
    at[1] + r * (f * from[1] + s * side[1]),
  ];
  const curve = roundPath([p(1, 0), p(1, 1), p(-1, 1), p(-1, -1), p(1, -1), p(1, 0)], r);
  const { path, arcs } = cellsAlong(curve);
  return { curve, path, arcs };
}

/** Was ein Paket über sein Karussell sagt (`spinRoute`) */
export type SpinSpec = {
  /** Mitte (Feld der Mitte), Halt (Nachbarfeld), Richtung des ersten Stücks (Nachbarfeld daneben) */
  at: Point;
  halt: Point;
  toward: Point;
  /** Halbmesser des Kreises, auf dem der Sitz läuft (Felder; unter 1,5: die Felder bleiben die acht um die Mitte) */
  r: number;
  /** Warteplätze der folgenden Tiere und sanftes An- und Ankommen (Felder, `RideRoute.ease`) */
  seats: readonly Point[];
  ease: number;
};

/**
 * Die Strecke eines Karussells (einmal herum und zurück an den Halt, `loop`): Felder ringsum um die Mitte, zum
 * Einsteigen nur der Halt und seine beiden Nachbarn im Ring (`cars`: sonst spränge die Figur von der Gegenseite quer über
 * den Hut auf den Sitz am Halt), die Mitte fest dabei (`shed`: der Stiel, kein Tier steht dort), solo (kein Zugtier), sanft an
 * und gleichmäßig in den Halt (`ease`, `even`), im Bild gleichmäßig längs des Kreises (`seen`), mit `spin`. Undefined,
 * wenn ein Feld des Kreises nicht neben der Mitte läge
 */
export function spinRoute(s: SpinSpec): RideRoute | undefined {
  const unit = (p: Point): SpinSpot => [p[0] - s.at[0], p[1] - s.at[1]];
  const laid = spinLaid(s.at, unit(s.halt), unit(s.toward), s.r);
  const { path, arcs, curve } = laid;
  const ring = (p: Point) =>
    Math.max(Math.abs(p[0] - s.at[0]), Math.abs(p[1] - s.at[1])) === 1 && (p[0] !== s.at[0] || p[1] !== s.at[1]);
  if (!path.every(ring) || key(...path[0]!) !== key(...s.halt) || key(...path.at(-1)!) !== key(...s.halt))
    return undefined;
  const on = new Set(path.map((p) => key(...p)));
  const near = (p: Point) => Math.abs(p[0] - s.halt[0]) + Math.abs(p[1] - s.halt[1]) <= 1; // Halt und Nachbarn im Ring
  const cars = [...new Map(path.filter(near).map((p) => [key(...p), p] as const)).values()];
  const r: RideRoute = {
    path,
    stops: { home: s.halt, out: s.halt },
    shed: [s.at],
    seats: { home: s.seats, out: s.seats },
    on,
    cars: { home: cars, out: cars },
    solo: true,
    loop: true,
    ease: s.ease,
    even: true,
    seen: arcs,
    spin: { at: s.at, r: s.r },
  };
  return rememberBend(r, { curve, arcs });
}

/**
 * So weit (Bogenmaß, 0 … 2π) hat sich das Karussell der Strecke `r` bei Fortschritt `p` (Felder der Strecke) gedreht:
 * die Stelle auf dem Kreis (`arcAt`) durch seinen Halbmesser; ohne `spin` 0
 */
export function spinTurn(r: RideRoute, p: number): number {
  const b = bendFor(r);
  if (!r.spin || !b) return 0;
  return arcAt(b.arcs, Math.max(0, Math.min(r.path.length - 1, p))) / r.spin.r;
}

/**
 * Wo der Sitz bei Fortschritt `p` steht und wohin er schaut: Winkel um die Mitte (`angle`, wie `Math.atan2(dy, dx)`),
 * Lage (`x`, `y`, Felder) und Kurs (`yaw`, in Fahrtrichtung); `sense`: +1, wenn sich das Karussell mit wachsendem
 * Winkel dreht, sonst −1. Ohne `spin` oder Bogen undefined
 */
export function spinSeat(
  r: RideRoute,
  p: number,
): { angle: number; x: number; y: number; yaw: number; sense: 1 | -1 } | undefined {
  const b = bendFor(r);
  if (!r.spin || !b) return undefined;
  const q = b.curve.at(arcAt(b.arcs, Math.max(0, Math.min(r.path.length - 1, p))));
  const [cx, cy] = r.spin.at;
  const angle = Math.atan2(q.y - cy, q.x - cx);
  // der Kurs liegt eine Vierteldrehung vor dem Winkel (mit wachsendem Winkel) oder dahinter
  const ahead = Math.cos(q.yaw - angle - Math.PI / 2);
  return { angle, x: q.x, y: q.y, yaw: q.yaw, sense: ahead >= 0 ? 1 : -1 };
}

/**
 * Ein Punkt, der sich mit dem Karussell dreht: im Abstand `rad` von der Mitte, um `offset` (Bogenmaß, im Drehsinn)
 * hinter dem Sitz weitergestellt (`seat` aus `spinSeat`), samt seinem Kurs
 */
export function spinPoint(
  r: RideRoute,
  seat: { angle: number; yaw: number; sense: 1 | -1 },
  rad: number,
  offset: number,
): { x: number; y: number; yaw: number } {
  const [cx, cy] = r.spin!.at;
  const a = seat.angle + seat.sense * offset;
  return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a), yaw: seat.yaw + seat.sense * offset };
}
