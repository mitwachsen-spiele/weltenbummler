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
  const opts = { speed, ease, seen, width };
  return settle(seeded(slow), (at, low) => scan(c, arcs, at, low, opts)).slow;
}

/** Die engen Stellen aus `sharpAt` samt einer in der Mitte zwischen zwei nahen, alle mit dem Tempo `SLOW` */
function seeded(slow: readonly number[]): { at: number[]; low: number[] } {
  const at: number[] = [];
  slow.forEach((i, k) => {
    const prev = slow[k - 1];
    if (prev !== undefined && i - prev <= 2) at.push((prev + i) / 2);
    at.push(i);
  });
  return { at, low: at.map(() => SLOW) };
}

type Scan = { hot: Set<number>; fresh: number[] };

/**
 * Stimmt das Tempo an den engen Stellen `start` nach, bis `scanOf` (eine Runde abtasten) nirgends mehr zu starke Drehung
 * findet: je Runde an jeder `hot` Stelle um `SETTLE_CUT` langsamer (nie unter `LOWEST`), `fresh` kommt als neue Stelle
 * dazu. `changed`: ob es etwas nachstimmen musste
 */
function settle(
  start: { at: number[]; low: number[] },
  scanOf: (at: readonly number[], low: readonly number[]) => Scan,
): { slow: { at: number[]; low: number[] }; changed: boolean } {
  let { at, low } = start;
  let changed = false;
  // je Runde die Fahrt abtasten: wo dreht es sich je Bild zu stark? Dort (an der nächsten engen Stelle) langsamer
  for (let round = 0; round < SETTLE_ROUNDS; round++) {
    const { hot, fresh } = scanOf(at, low);
    if (!hot.size && !fresh.length) break;
    changed = true;
    for (const k of hot) low[k] = Math.max(LOWEST, low[k]! * SETTLE_CUT);
    if (fresh.length) {
      const all = [...at.map((p, k) => [p, low[k]!] as const), ...fresh.map((p) => [p, SLOW] as const)];
      all.sort((a, b) => a[0] - b[0]);
      at = all.map(([p]) => p);
      low = all.map(([, l]) => l);
    }
  }
  return { slow: { at, low }, changed };
}

/** Der Weg `c` rückwärts: Lage bei `s` wie vorwärts bei Länge − `s`, Kurs umgekehrt */
const backOf = (c: Curve): Curve => ({
  length: c.length,
  at: (s) => {
    const p = c.at(c.length - s);
    return { x: p.x, y: p.y, yaw: p.yaw + Math.PI };
  },
});
/** Stellen je Feld (`arcs`, `seen`) rückwärts gezählt, vom letzten Feld aus */
const flip = (v: readonly number[]) => v.map((a) => (v.at(-1) ?? 0) - a).reverse();

/**
 * Wie `settleSlow`, aber für ein Pendel, das dieselben engen Stellen hin und heim fährt (`RideRoute.both`, der Traktor:
 * heim zählen `seen` und `slow` vom anderen Ende, `stepAt`): Je Runde wird die Fahrt in beide Richtungen abgetastet,
 * eine zu starke Drehung in einer davon macht die Stelle langsamer. Undefined, wenn es in keiner Richtung zu stark dreht
 * (dann bleibt `slow`, wie es ist: Strecken, die schon sanft genug fahren, ändern sich nicht)
 */
export function settleBoth(
  c: Curve,
  arcs: readonly number[],
  slow: readonly number[],
  { speed, ease, seen, width = SLOW_WIDTH }: { speed: number; ease?: number; seen?: readonly number[]; width?: number },
): { at: number[]; low: number[] } | undefined {
  const len = arcs.length - 1;
  const out = { speed, ease, seen, width };
  const [backC, backArcs, home] = [backOf(c), flip(arcs), { ...out, seen: seen && flip(seen) }];
  const { slow: settled, changed } = settle(seeded(slow), (at, low) => {
    const there = scan(c, arcs, at, low, out);
    const back = scan(backC, backArcs, at.map((p) => len - p).reverse(), [...low].reverse(), home);
    const hot = new Set([...there.hot, ...[...back.hot].map((k) => at.length - 1 - k)]);
    const fresh = [...there.fresh];
    for (const p of back.fresh.map((q) => len - q)) if (!fresh.some((q) => Math.abs(q - p) <= 0.5)) fresh.push(p);
    return { hot, fresh };
  });
  return changed ? settled : undefined;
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
): Scan {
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
