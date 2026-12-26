// Nur für Tests: die Grenzen des Bogen-Guards für das Bild einer Fahrt (mitwachsen-bogen-guard.test.ts), an einer
// Stelle, damit jede Prüfung im Bild dieselben nimmt (auch die Schleife mit Halten, mitwachsen-ride-halts.test.ts, #217
// Aufgabe 7): Wird der Guard enger, wird es jede Prüfung mit ihm.
// Dazu das Bild einer Schleife mit Halten Bild für Bild (`haltLoopPicture`, `haltLoopProblems`), gleich für Dattelbahn
// und Glasbodenboot.

import type { RideId } from '../../data/games/mitwachsen-rides';
import { arcOfBend, bendFor, motionOf } from '../../lib/games/bend';
import { glide, glideFrac, ridePos, type Glide } from '../../lib/games/glide-clock';
import type { Ride, RideEvent } from './mitwachsen-pack-types';
import type { RideRoute, RideRules } from './mitwachsen-rider';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';

/**
 * So weit (Bogenmaß) dreht sich ein Fahrzeug von einem Bild (50 ms) zum nächsten höchstens: wie der Traktor (`TURN`
 * 0,085 im Bogen-Modul, gemessen beim Pendel 0,094) mit Rand
 */
export const MAX_TURN = 0.12;
/** So weit (Felder) springt es von einem Bild zum nächsten höchstens (8 Felder je Sekunde wären 0,4) */
export const MAX_JUMP = 0.6;
/**
 * Einfahrt (#187 E1, Wunsch des Vaters vom 14.12.2026): So lange (Bilder zu 50 ms, also 3 s) kriecht es am Ende einer
 * Fahrt nach der letzten Kurve höchstens in den Halt, langsamer als halb so schnell wie gewöhnlich (`Motion.arrive`):
 * Es rollt kurz und sanft ein wie der Traktor am Ziel, „höchstens wenige Sekunden“. Gemessen über alle Fahrten in Seeds
 * 1–20 und den Regressions-Seeds: vor #187 E1 bis 106 Bilder beim Zug (5,3 s), 98 beim Traktor, 294 bei der Festfahrt
 * des Glutballons; seit E1 höchstens 52 (der Glutballon landet über `EASE` 10 Felder), der Zug höchstens 20
 */
export const MAX_ARRIVE = 60;
/**
 * So viel (Felder je Bild, je Bild) darf sich der Weg im Bild von einem Bild zum nächsten höchstens ändern (`Picture.jerk`):
 * kein Ruck. Vor #210 J1 hielt der Zug vor einem Tier aus vollem Tempo (0,108 im Bild), und geradlinig von Takt zu Takt
 * änderte sich das Tempo im Bild je Takt mit einem Sprung (beim sanften Ankommen bis 0,066 je Bild, Glitzi; Schlitten
 * 0,049, Zug 0,023); seit J1 (B-Spline in `shownPos`) gemessen höchstens 0,0200 über alle Fahrten in Seeds 1–20 und den
 * Regressions-Seeds, mit Tieren und späten Takten, + 10 %
 */
export const MAX_JERK = 0.022;

// ── Bild für Bild wie die Spielseite: eine Rundfahrt mit Halten (Dattelbahn, Glasbodenboot) ─────────────────────────────

/** Bilder je Sekunde der Spielseite und Länge eines Takts (ms) */
const FPS = 60;
const TICK_MS = 100;

/**
 * Eine Fahrt einer Schleife mit Halten mit der echten Fahr-Engine `engine` (`rideRules` des Fahrzeugs `id`), ab dem
 * Stand `s` (die Figur am Halt, an dem das Fahrzeug steht), gelesen wie die Spielseite (glatte Uhr, 60 Bilder je s, jeder
 * dritte Takt ein Bild zu spät): je Bild die Stelle, über das Ende der Runde fortgezählt, und ob es am Halt steht
 */
export function haltLoopPicture(engine: RideRules, id: RideId, s: State, w: World, r: RideRoute) {
  const len = r.path.length - 1;
  const events: RideEvent[] = [];
  const push = { push: (...e: unknown[]) => void events.push(...(e as RideEvent[])) };
  engine.move(s, w, { type: 'move', dir: s.player.dir, fresh: true, tap: true, ride: id }, push);
  const out: { p: number; stay: boolean }[] = [];
  let [count, tickAt, k, g, lap, last] = [0, 0, 1, undefined as Glide | undefined, 0, -1];
  for (let f = 1; f < FPS * 600 && s.ride; f++) {
    const t = (f * 1000) / FPS;
    for (let next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0); next <= t;) {
      s.tick++;
      engine.tick(s, w, push);
      [count, tickAt, k] = [count + 1, next, k + 1];
      next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0);
    }
    g = glide(g, t, count, tickAt, TICK_MS);
    const ride: Ride | undefined = s.ride;
    if (!ride || ride.phase === 'seated') continue;
    let p = ridePos(ride, { frac: Math.min(1, (t - tickAt) / TICK_MS), glide: glideFrac(g, count) });
    if (p >= len - 1e-9) p = len;
    if (last >= 0 && p + lap < last - len / 2) lap += len;
    if (ride.phase === 'arrive' && p + lap >= last && p + lap - last < 1e-9) break;
    last = p + lap;
    out.push({ p: p + lap, stay: !!ride.stay });
  }
  return { frames: out, events, s };
}

/**
 * Was am Bild einer Fahrt mit Halten (`haltLoopPicture`) nicht passt: zurück, Ruck, Stehen außer an den Halten, und je
 * Stück zwischen zwei Halten Drehung, Sprung und Einfahrt nach den Grenzen oben; dazu, wie viele Stücke es waren
 */
export function haltLoopProblems(r: RideRoute, frames: readonly { p: number; stay: boolean }[]) {
  const b = bendFor(r)!;
  const len = r.path.length - 1;
  const arc = (p: number) => {
    const total = arcOfBend(b, len);
    const laps = Math.floor(p / len + 1e-9);
    return laps * total + arcOfBend(b, p - laps * len);
  };
  const problems: string[] = [];
  const d = frames.slice(1).map((f, j) => arc(f.p) - arc(frames[j]!.p));
  d.forEach((x, j) => {
    if (x < -1e-9) problems.push(`zurück bei Bild ${j}: ${x.toFixed(4)}`);
    if (j > 0 && Math.abs(x - d[j - 1]!) > MAX_JERK) problems.push(`Ruck bei Bild ${j}: ${(x - d[j - 1]!).toFixed(4)}`);
  });
  const from = d.findIndex((x) => x > 1e-9);
  let still = 0;
  d.forEach((x, j) => {
    still = j > from && x < 1e-9 && !frames[j + 1]!.stay && !frames[j]!.stay ? still + 1 : 0;
    if (still > 2 && j < d.length - 2) problems.push(`steht im Bild bei ${j}`);
  });
  const parts: number[][] = [[]];
  frames.forEach((f) => (f.stay ? parts.at(-1)!.length && parts.push([]) : parts.at(-1)!.push(f.p)));
  const pieces = parts.filter((x) => x.length > 10);
  for (const piece of pieces) {
    const base = Math.floor(piece[0]! / len + 1e-9) * len;
    const m = motionOf(
      b,
      piece.filter((_, j) => j % 3 === 0 || j === piece.length - 1).map((p) => p - base),
    );
    if (m.turn > MAX_TURN) problems.push(`Drehung ${m.turn.toFixed(3)}`);
    if (m.jump > MAX_JUMP) problems.push(`Sprung ${m.jump.toFixed(3)}`);
    if (m.arrive > MAX_ARRIVE) problems.push(`Einfahrt ${m.arrive} Bilder`);
  }
  return { problems, pieces: pieces.length };
}
