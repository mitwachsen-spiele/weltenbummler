// Tempo an den engsten Bögen, Bild für Bild abgetastet (#175 Aufgabe D7, die Fahrt der Öffnung des Traktors) – rein,
// generisch, läuft im Browser. Teil des Bogen-Moduls (bend.ts), eigene Datei wie bend-pose.ts und bend-stair.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Fahren auf dem Bogen“)

import { FRAMES, LOWEST, SLOW_WIDTH, TURN } from './bend';
import { arcAt, type Curve } from './curve';
import { wrap } from './facing';
import { SLOW, brake, dip, gait, ramp } from './ramp';

/** So oft stimmt `settleSlow` das Tempo an den engen Stellen höchstens nach */
const SETTLE_ROUNDS = 60;
/** Um diesen Faktor wird es an einer engen Stelle je Runde von `settleSlow` langsamer */
const SETTLE_CUT = 0.8;

/**
 * Enge Stellen samt Tempo je Stelle für `RideRoute.slow` (`at`, `low`; #175 Aufgabe D7, die Fahrt der Öffnung des
 * Traktors mit ihren engsten Bögen, `LAST_BEND`): Die Fahrt wird Bild für Bild abgetastet, wie die Fahr-Engine fährt
 * (Tempo `speed` Felder je Takt, wie die Engine es nimmt: `speedFrom` in ramp.ts; sanft an und ab über `ease`, im Bild
 * gleichmäßig nach `seen`, an den engen Stellen langsamer, `dip` mit Breite `width`, vom sanften An- und Abfahren nur
 * das Langsamere, `brake`; `FRAMES` Bilder je Takt). Dreht es
 * sich von einem Bild zum nächsten mehr als `TURN`, wird es an der engen Stelle dort langsamer (je Runde um
 * `SETTLE_CUT`, nie unter `LOWEST`), bis es nirgends mehr zu stark dreht: so langsam wie nötig, nicht langsamer. Liegt
 * keine enge Stelle höchstens ein Feld weit (oder die nächste schon bei `LOWEST` mehr als ein halbes Feld weit), kommt
 * dort eine neue dazu (nichts wird übergangen). Zwischen zwei engen
 * Stellen aus `sharpAt` (je zwei Felder eine) kommt eine in der Mitte dazu, damit das Tempo zwischen ihnen nicht
 * steigt. Nur hin (vom Anfang der Strecke)
 */
export function settleSlow(
  c: Curve,
  arcs: readonly number[],
  slow: readonly number[],
  { speed, ease, seen, width = SLOW_WIDTH }: { speed: number; ease?: number; seen?: readonly number[]; width?: number },
): { at: number[]; low: number[] } {
  let at: number[] = [];
  slow.forEach((i, k) => {
    const prev = slow[k - 1];
    if (prev !== undefined && i - prev <= 2) at.push((prev + i) / 2);
    at.push(i);
  });
  let low = at.map(() => SLOW);
  const len = arcs.length - 1;
  // je Runde die Fahrt abtasten: wo dreht es sich je Bild zu stark? Dort (an der nächsten engen Stelle) langsamer
  for (let round = 0; round < SETTLE_ROUNDS && len > 0; round++) {
    const { hot, fresh } = scan(c, arcs, at, low, { speed, ease, seen, width });
    if (!hot.size && !fresh.length) break;
    for (const k of hot) low[k] = Math.max(LOWEST, low[k]! * SETTLE_CUT);
    if (fresh.length) {
      const all = [...at.map((p, k) => [p, low[k]!] as const), ...fresh.map((p) => [p, SLOW] as const)];
      all.sort((a, b) => a[0] - b[0]);
      at = all.map(([p]) => p);
      low = all.map(([, l]) => l);
    }
  }
  return { at, low };
}

/**
 * Eine Runde von `settleSlow`: die Fahrt Bild für Bild wie die Fahr-Engine, mit den engen Stellen `at` und ihrem Tempo
 * `low`. `hot`: enge Stellen (Index), an denen es sich je Bild zu stark dreht und die noch langsamer werden können;
 * `fresh`: Fortschritt, an dem es sich zu stark dreht, ohne eine solche Stelle in der Nähe (dort kommt eine neue dazu)
 */
function scan(
  c: Curve,
  arcs: readonly number[],
  at: readonly number[],
  low: readonly number[],
  { speed, ease, seen, width }: { speed: number; ease?: number; seen?: readonly number[]; width: number },
): { hot: Set<number>; fresh: number[] } {
  const len = arcs.length - 1;
  const nearest = (p: number) => {
    let best = -1;
    at.forEach((q, k) => {
      if (Math.abs(q - p) <= 1 && (best < 0 || Math.abs(q - p) < Math.abs(at[best]! - p))) best = k;
    });
    return best;
  };
  const hot = new Set<number>();
  const fresh: number[] = [];
  const over = (pos: number) => {
    const k = nearest(pos);
    if (k >= 0 && low[k]! > LOWEST) hot.add(k);
    else if ((k < 0 || Math.abs(at[k]! - pos) > 0.5) && !fresh.some((p) => Math.abs(p - pos) <= 0.5)) fresh.push(pos);
  };
  let pos = 0;
  let last = c.at(arcAt(arcs, 0));
  for (let n = 0; pos < len && n < 50_000; n++) {
    const v = speed * gait(seen, pos) * brake(ramp(pos, len, ease), dip(pos, at, width, low));
    const next = len - pos - v < 1e-6 ? len : pos + v;
    for (let f = 1; f <= FRAMES; f++) {
      const q = c.at(arcAt(arcs, pos + ((next - pos) * f) / FRAMES));
      if (Math.abs(wrap(q.yaw - last.yaw)) > TURN && Math.hypot(q.x - last.x, q.y - last.y) > 1e-9) over(pos);
      last = q;
    }
    pos = next;
  }
  return { hot, fresh };
}
