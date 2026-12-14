// Eine Treppe auf dem Bogen (#175 Aufgabe D4, für Schlitten, Schneeraupe und Rodelreifen der Eis-Welt) – rein, generisch,
// läuft im Browser: Aus der Treppe einer Strecke (Feld für Feld, auch schräg) wird mit dem gemeinsamen Bogen-Modul
// (bend.ts: zweimal gleitend gemittelt, Ecken als Kreisbögen, `bendLine`) eine geschwungene Linie. Feste Stücke (etwa
// die Tür eines Tors) bleiben genau auf ihren Feldern (`capsOf`); wo der Bogen über ein Feld führte, das nicht frei ist,
// oder ein Schritt zwischen zwei Feldern unter ihm nicht geht, wird das Fenster dort schmaler und zuletzt der Bogen
// enger. Für die Regeln zählen die Felder unter dem Bogen (`path`, je Feld ein Schritt in x oder y); dazu das Tempo je
// Feld aus dem Bogen (`paceOf`). Welche Felder frei sind, sagt der Aufrufer (`StairGround`).
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“)

import {
  FRAME_STEP,
  SLOW_WIDTH,
  SPAN,
  TURN,
  bendLine,
  capsOf,
  kinksOf,
  nearestOf,
  paced,
  sharpAt,
  turnAt,
  type Faults,
  type Laid,
  type Square,
} from './bend';
import { GAIT, SLOW } from './ramp';

/** Ein Feld (x, y) */
type Point = Square;
const key = (x: number, y: number) => `${x},${y}`;

/** Was ein Bogen über die Felder wissen muss */
export type StairGround = {
  /** liegt der Punkt `i` der Treppe fest (ein gerades Stück, das bleibt, wo es ist: Gang, Halt)? */
  fixed(i: number): boolean;
  /** darf der Bogen über das Feld (x, y) führen, das nicht in der Treppe ist (`near`: das nächste Feld der Treppe)? */
  free(x: number, y: number, near: Point): boolean;
  /** geht der Schritt von `a` nach `b` (zwei Felder unter dem Bogen, nacheinander)? */
  step(a: Point, b: Point): boolean;
  /**
   * Die Treppe ist eine Runde dieser Länge, mehr als einmal gelegt (mit Überhang an beiden Enden, die Schneeraupe): Felder
   * dürfen sich wiederholen, und jede schlechte Stelle zählt in jeder Runde, so wird jede Runde gleich geglättet
   */
  period?: number;
  /** was sonst nicht passt (wie `Faults`, Index in `pts`) */
  more?: Faults;
};

/** Vom festen Stück an wird das Fenster je Punkt der Treppe um so viel breiter (`capsOf`): weich, aber bald weit */
export const CAP_RATE = 1;

/**
 * Wo die Linie aus der Treppe `g` nicht passt (für `bendLine`, Index in `pts`): ein Feld unter dem Bogen außerhalb der
 * Treppe, das nicht frei ist, ein Schritt, der nicht geht, ein Feld doppelt (außer Anfang und Ende einer Runde, oder
 * mit `period`), was `more` meldet; mit `period` jede Stelle in jeder Runde
 */
function faultsOf(g: readonly Point[], ground: StairGround): Faults {
  const inG = new Set(g.map((p) => key(...p)));
  return (pts, curve, path) => {
    const bad: number[] = [...(ground.more?.(pts, curve, path) ?? [])];
    const seen = new Set<string>();
    path.forEach((p, i) => {
      const k = key(...p);
      if (!ground.period && i < path.length - 1 && seen.has(k)) bad.push(nearestOf(pts, ...p));
      seen.add(k);
      const before = path[i - 1];
      if (before && !ground.step(before, p)) bad.push(nearestOf(pts, ...p));
      if (inG.has(k)) return;
      const j = nearestOf(pts, ...p);
      if (!ground.free(...p, g[j]!)) bad.push(j);
    });
    const n = ground.period;
    if (!n) return bad;
    // in jeder Runde dieselbe Stelle (`nearestOf` fände sie nur in einer), auch jeder Haken (`kinksOf`, den `bendLine`
    // sonst nur in einer Runde meldete)
    const every = new Set<number>();
    for (const k of [...bad, ...kinksOf(pts, curve)]) for (let j = k % n; j < pts.length; j += n) every.add(j);
    return [...every];
  };
}

/**
 * Die Treppe `g` (Felder, je eins neben dem vorigen; für eine Runde das letzte wieder das erste) auf dem Bogen: zuerst
 * so weit wie möglich (`bendLine` mit den festen Stücken, `capsOf`), sonst genau auf der Treppe mit engen Bögen an den
 * Ecken. Undefined nur ohne Treppe
 */
export function bendStair(g: readonly Point[], ground: StairGround): Laid | undefined {
  if (g.length < 2) return undefined;
  const faults = faultsOf(g, ground);
  const caps = capsOf(g.length, (i) => ground.fixed(i), CAP_RATE);
  return (
    bendLine(g, faults, undefined, caps) ??
    bendLine(
      g,
      faults,
      undefined,
      g.map(() => 0),
    )
  );
}

/**
 * Eine Bahn nur bergab (#175 Aufgabe D5: die Rutschen) aus ihrer Treppe `g` auf dem Bogen (`bendStair`): über Felder
 * neben der Treppe nur, wo der Boden höchstens `RING_STEP` Stufe anders hoch ist als auf dem nächsten Feld der Treppe
 * (#188 F1: die Bahn darf von einem Ring eines Bergs in den nächsten, so bleibt ihr Bogen weit; bis dahin nur genau
 * gleich hoch, der Bogen folgte dem Ring und wurde an seinen Ecken eng), unter dem Bogen nie bergauf und nie mehr als
 * eine Stufe hinab. Hängt nur an den Höhen `h` (nicht an dem, was auf den Feldern steht): So legt der Bau dieselbe Linie
 * wie später die Strecke. `fixed` wie bei `bendStair`
 */
export function downhillStair(
  g: readonly Point[],
  h: (x: number, y: number) => number,
  fixed: (i: number) => boolean = () => false,
): Laid | undefined {
  return bendStair(g, {
    fixed,
    free: (x, y, near) => Math.abs(h(x, y) - h(...near)) <= RING_STEP,
    step: (a, b) => h(...b) <= h(...a) && h(...a) - h(...b) <= 1,
  });
}

/** So viele Stufen darf ein Feld neben der Treppe einer Bahn nur bergab anders hoch sein als ihr nächstes Feld (#188 F1) */
export const RING_STEP = 1;

/**
 * Tempo je Feld aus dem Bogen (wie Zug, Funkel und Traktor): `seen` (im Bild gleichmäßig, in engen Bögen langsamer,
 * `paced`) und die engen Stellen `slow` (`sharpAt`; weich langsamer über `width` Felder, sonst `SLOW_WIDTH`), `hitch`: so weit fährt
 * das Zugtier oder die Spitze vor dem Sitz, `wide`: Bögen mindestens so weit fährt es ohne Langsamer an engen Stellen;
 * die engen Stellen dichter (`denseAt`, wie Funkel), an sehr engen tiefer langsamer (`lowAt`); mit `ease` (sanft an und
 * ab über so viele Felder, `RideRoute.ease`) nah an den Halten nur so viel langsamer, wie dem sanften Anfahren fehlt
 * (seit #187 E1 für jede Fahrt im Bogen-Modul: `paced` mit `ease`, und die Engine nimmt vom sanften Ankommen und dem
 * Langsamer an engen Stellen das Langsamere, `brake` in ramp.ts); `step`: so weit fährt es je Bild bei vollem Tempo
 * (sein Tempo je Takt halb, sonst `FRAME_STEP`)
 */
export function paceOf(
  laid: Pick<Laid, 'curve' | 'arcs'>,
  hitch: number,
  wide: number,
  width = SLOW_WIDTH,
  ease?: number,
  step = FRAME_STEP,
) {
  const sharp = denseAt(sharpAt(laid.curve, laid.arcs, hitch, wide));
  const seen = paced(laid.curve, laid.arcs, sharp, hitch, step, ease);
  // nah an den Halten fährt es ohnehin sanft an und ab (`ramp`): Die Engine nimmt davon und vom Langsamer hier das
  // Langsamere (`brake`), so ist es dort nur so viel langsamer, wie noch fehlt
  const slow = sharp;
  const low = sharp.map((i) => lowAt(laid, i, hitch, step));
  return {
    seen,
    ...(slow.length && { slow: { at: slow, width, ...(low.some((l) => l < SLOW) && { low }) } }),
  };
}

/** So langsam (Anteil des Tempos) fährt es auch im engsten Bogen höchstens: nie ganz still */
export const CRAWL_LOW = 0.15;

/**
 * Wie langsam es an der engen Stelle `i` (Feld der Strecke) fahren muss, damit es sich je Bild höchstens um `TURN`
 * dreht, wenn `paced` das Tempo dort schon halbiert hat (`GAIT`): der engste Halbmesser über `SPAN` um das Feld samt
 * Deichsel `hitch`, daraus der Anteil des Tempos, höchstens `SLOW` (so tief sank es immer), mindestens `CRAWL_LOW`
 */
function lowAt(laid: Pick<Laid, 'curve' | 'arcs'>, i: number, hitch: number, step: number): number {
  const { curve, arcs } = laid;
  const [a, b] = [arcs[Math.max(0, i - 1)] ?? 0, arcs[Math.min(arcs.length - 1, i + 1)] ?? curve.length];
  let turn = 0;
  for (let s = Math.max(SPAN, a - hitch); s <= Math.min(curve.length, b + hitch); s += 0.1)
    turn = Math.max(turn, turnAt(curve, s));
  if (!(turn > 0)) return SLOW;
  return Math.max(CRAWL_LOW, Math.min(SLOW, (TURN * (SPAN / turn) * GAIT) / step));
}

/**
 * Die engen Stellen (`sharpAt`, je zwei Felder eine) dichter: zwischen zwei Nachbarn im Abstand von zwei Feldern eine
 * mehr, so bleibt es durch einen engen Bogen ganz langsam (`dip` sinkt dort nicht nur an jeder zweiten Stelle)
 */
export function denseAt(at: readonly number[]): number[] {
  const out: number[] = [];
  at.forEach((a, i) => {
    out.push(a);
    const b = at[i + 1];
    if (b !== undefined && b - a === 2) out.push(a + 1);
  });
  return out;
}
