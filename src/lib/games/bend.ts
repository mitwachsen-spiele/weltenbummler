// Das gemeinsame Bogen-Modul (#175 Aufgabe D1, aus dem Traktor der Wald-Welt, #147 Aufgabe 7) – rein, generisch, läuft im
// Browser. Jedes Fahrzeug, Flugzeug und Reittier, mit dem die Figur reist, fährt darauf so natürlich wie der Traktor:
// - Wegsuche über die acht Nachbarn (`treeFrom`, Kosten je Feld vom Aufrufer, schräg nur ohne Ecke zu schneiden);
// - die Treppe der Felder zweimal gleitend gemittelt (`smoothLine`, Fenster `WINDOW`), wo es eng wird, weich schmaler
//   (`bendLine`, Schritte `STEP`, über `EASE_WIN` Punkte), die Ecken als Kreisbögen (`roundPath` in curve.ts, Halbmesser
//   `BEND`, zuletzt `LAST_BEND`) und auf Felder gelegt (`cellsAlong`);
// - in engen Kurven langsamer (`sharpAt` für `RideRoute.slow`, `paced` für `RideRoute.seen`, an sehr engen Stellen
//   `lowsAt` oder, Bild für Bild abgetastet, `settleSlow` in bend-settle.ts), so dreht es sich je Bild höchstens um `TURN`;
// - Anhänger und Wagen folgen auf dem Bogen an einer Deichsel (`hitchAt`);
// - je Strecke der Bogen, dem das Bild folgt (`rememberBend`, `bendFor`, `arcOfBend`): Wer hier eingetragen ist, fährt
//   auf dem gemeinsamen Bogen; der Guard (src/scripts/games/mitwachsen-bogen-guard.test.ts) prüft das für jede `RideId`
//   und misst, ob es natürlich fährt (`motionOf`: kein Knick, Krümmung, Drehung und Höhe je Bild begrenzt).
// Inhalte (welche Felder befahrbar sind, was ein Feld kostet, wann eine Linie nicht passt) kommen als Parameter.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Fahren auf dem Bogen“)

import { arcAt, cellsAlong, isRound, radiusOf, roundPath, type Curve, type CurvePoint, type Spot } from './curve';
import { wrap } from './facing';
import { Heap } from './heap';
import { GAIT, SLOW, brake, dip, ramp } from './ramp';

/** Ein Feld (x, y) */
export type Square = readonly [x: number, y: number];

// ── Wegsuche ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Die acht Nachbarn: Die Wegsuche geht auch schräg, so liegt die Linie auf freiem Feld schon fast gerade */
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

/** Rechteck [x0, x1, y0, y1], in dem eine Wegsuche bleibt */
export type Box = readonly [number, number, number, number];
/** Rechteck um die Felder `ps`, `pad` Felder weiter */
export const boxOf = (ps: readonly Square[], pad: number): Box => [
  Math.min(...ps.map((p) => p[0])) - pad,
  Math.max(...ps.map((p) => p[0])) + pad,
  Math.min(...ps.map((p) => p[1])) - pad,
  Math.max(...ps.map((p) => p[1])) + pad,
];

/**
 * Was die Wegsuche über die Felder wissen muss: ob ein Schritt von `a` nach `b` geht (hin und zurück gleich) und was
 * das Betreten von (x, y) kostet (ganze Zahlen, etwa Zehntel eines Felds; schräg zählt es √2-mal, gerundet)
 */
export type Grid = { step(a: Square, b: Square): boolean; cost(x: number, y: number): number };

/** Günstigste Wege ab einem Feld: wie weit (Kosten) und welcher Weg von dort zu `p` führt (leer ohne Weg) */
export type Tree = { cost(p: Square): number; to(p: Square): [number, number][] };

/**
 * Günstigste Wege ab `root` über die Felder von `grid` (je Schritt einer der acht Nachbarn, schräg nur, wo beide Felder
 * daneben auch gehen: Er schneidet keine Ecke), innerhalb `box`; mit `goal` nur bis dorthin
 */
export function treeFrom(root: Square, box: Box, grid: Grid, goal?: Square): Tree {
  const [x0, x1, y0, y1] = box;
  const w = x1 - x0 + 1;
  const inside = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const id = (x: number, y: number) => (y - y0) * w + (x - x0);
  const n = w * (y1 - y0 + 1);
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const heap = new Heap();
  dist[id(...root)] = 0;
  heap.push(id(...root));
  const stop = goal && inside(...goal) ? id(...goal) : -1;
  while (heap.size) {
    const top = heap.pop();
    const i = top % n;
    const d = (top - i) / n;
    if (d > dist[i]!) continue;
    if (i === stop) break;
    const [x, y] = [x0 + (i % w), y0 + Math.floor(i / w)];
    for (const [dx, dy] of AROUND) {
      const [nx, ny] = [x + dx, y + dy];
      if (!inside(nx, ny) || !grid.step([x, y], [nx, ny])) continue;
      if (dx && dy && !(grid.step([x, y], [nx, y]) && grid.step([x, y], [x, ny]))) continue;
      const j = id(nx, ny);
      const nd = d + Math.round(grid.cost(nx, ny) * (dx && dy ? Math.SQRT2 : 1));
      if (nd >= dist[j]!) continue;
      dist[j] = nd;
      prev[j] = i;
      heap.push(nd * n + j);
    }
  }
  const cost = (p: Square) => (inside(...p) ? dist[id(...p)]! : Infinity);
  return {
    cost,
    to(p) {
      if (cost(p) === Infinity) return [];
      const out: [number, number][] = [];
      for (let i = id(...p); i >= 0; i = prev[i]!) out.push([x0 + (i % w), y0 + Math.floor(i / w)]);
      return out.reverse();
    },
  };
}

// ── Glätten und Runden ──────────────────────────────────────────────────────────────────────────────────────────────

/** Halbmesser, mit dem die Ecken der geglätteten Linie zu Bögen werden (Felder); geht es so nicht, enger (`LAST_BEND`) */
export const BEND = 4;
/** So eng rundet `bendLine` die Ecken zuletzt, wenn das Fenster überall schon so schmal wie nötig ist */
export const LAST_BEND = 0.35;
/** Halbe Breite des Fensters, mit dem die Treppe der Felder geglättet wird (zweimal das gleitende Mittel) */
export const WINDOW = 8;
/**
 * Wird das Fenster an einer Stelle schmaler, dann um so viel (Punkte), und weich bis `EASE_WIN` Punkte daneben: in
 * kleinen Schritten, so bleibt es an engen Stellen so breit wie möglich und die Kurve weit
 */
export const STEP = 0.25;
export const EASE_WIN = 14;
/** So eng (Halbmesser, Felder) darf der Bogen aus `bendLine` nirgends werden; enger ist ein Haken (`kinksOf`) */
export const KINK = 0.3;
/**
 * Mindesthalbmesser einer sichtbaren Spur (Gleis, Seil, Rinne, Piste; #188 F1, Wunsch des Vaters vom 14.12.2026): etwa
 * drei Felder, gemessen wie `tightest`. Passt das nicht, rückt die Welt (Felder werden frei oder eben, feste Stücke
 * drehen oder verschieben sich); in engen Gängen begründet weniger, nie unter `ROUND_NARROW`
 */
export const ROUND = 3;
export const ROUND_NARROW = 2;

/**
 * Die Treppe `g` geglättet: je Punkt zweimal das Mittel über `w` Punkte davor und danach; jenseits der Enden ist die
 * Treppe am Ende gespiegelt (punktsymmetrisch), so bleiben Anfang und Ende genau, und es fährt dort gerade an
 */
export function smoothLine(g: readonly Spot[], w: number): [number, number][] {
  const pass = (p: readonly Spot[]): [number, number][] => {
    const n = p.length - 1;
    const at = (k: number): Spot => {
      if (k >= 0 && k <= n) return p[k]!;
      const [a, b] = k < 0 ? [p[0]!, p[Math.min(n, -k)]!] : [p[n]!, p[Math.max(0, 2 * n - k)]!];
      return [2 * a[0] - b[0], 2 * a[1] - b[1]];
    };
    return p.map((_, i) => {
      let [sx, sy] = [0, 0];
      for (let k = i - w; k <= i + w; k++) [sx, sy] = [sx + at(k)[0], sy + at(k)[1]];
      return [sx / (2 * w + 1), sy / (2 * w + 1)];
    });
  };
  return pass(pass(g));
}

/**
 * Die Treppe je Punkt so stark geglättet, wie `win` sagt (0 … `WINDOW`, auch gebrochen: zwischen den beiden Glättungen
 * daneben gemischt); `levels[w]` ist die Treppe mit Fenster w
 */
function blend(levels: readonly (readonly Spot[])[], win: readonly number[]): [number, number][] {
  return win.map((w, i) => {
    const lo = Math.floor(w);
    const t = w - lo;
    const a = levels[lo]![i]!;
    const b = levels[Math.min(WINDOW, lo + 1)]![i]!;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
}

/** Ein geschwungener Weg samt den Feldern darunter und je Feld der Stelle darauf (wie `cellsAlong`) */
export type Laid = { curve: Curve; path: [number, number][]; arcs: number[] };

/**
 * Wo die Linie aus den geglätteten Punkten `pts`, ihr Bogen `curve` oder die Felder darunter `path` nicht passen: je
 * Fehler der Index des Punkts in `pts`, an dem es klemmt (leer, wenn alles geht). Vom Aufrufer: befahrbarer Boden,
 * Breite, Stufen
 */
export type Faults = (pts: readonly Spot[], curve: Curve, path: readonly Square[]) => number[];

/**
 * Geschwungene Linie aus der Treppe `g` (Felder, je eins neben dem vorigen, auch schräg): geglättet (`smoothLine`,
 * `WINDOW`), zu Bögen gerundet (`BEND`) und auf Felder gelegt (`cellsAlong`). Wo `faults` eine Stelle meldet oder die
 * Felder nicht genau an den Enden der Treppe beginnen und enden, wird das Fenster dort Schritt für Schritt (`STEP`)
 * schmaler (bis auf die Treppe selbst), zuletzt werden die Ecken enger (`LAST_BEND`). `pin`: Um diesen Punkt ist das
 * Fenster schmal (je zwei Punkte eins mehr), dort bleibt die Linie auf der Treppe. `cap`: je Punkt das breiteste
 * Fenster (0: Die Linie bleibt dort genau auf der Treppe, etwa auf einem festen geraden Stück wie dem Gleis eines
 * Bahnsteigs, `capsOf`). `local` (#175 D7, der Traktor): Die Ecken werden nur um die Stellen enger, an denen es mit
 * schmalem Fenster noch klemmt (je `EASE_WIN` Punkte davor und danach), sonst bleiben sie weit (`BEND`): Ein enger Gang
 * an einem Ende macht die Strecke anderswo nicht zur Zickzack-Linie, die er nur kriechend fahren könnte. Undefined, wenn
 * es nicht geht
 */
export function bendLine(
  g: readonly Square[],
  faults: Faults,
  pin?: number,
  cap?: readonly number[],
  local = false,
): Laid | undefined {
  const levels = Array.from({ length: WINDOW + 1 }, (_, w) => smoothLine(g, w));
  const win = g.map((_, i) =>
    Math.max(0, Math.min(WINDOW, pin === undefined ? WINDOW : Math.abs(i - pin) / 2, cap?.[i] ?? WINDOW)),
  );
  const same = (a: Square, b: Square) => a[0] === b[0] && a[1] === b[1];
  let radius = BEND;
  const radii = local ? g.map(() => BEND) : undefined;
  for (;;) {
    const pts = blend(levels, win);
    const curve = roundPath(pts, radii ?? radius);
    const { path, arcs } = cellsAlong(curve);
    const bad = [...faults(pts, curve, path), ...kinksOf(pts, curve)];
    if (!bad.length && same(path[0]!, g[0]!) && same(path.at(-1)!, g.at(-1)!)) return { curve, path, arcs };
    // um jede schlechte Stelle herum das Fenster weich schmaler: dort am meisten, nach `EASE_WIN` Punkten nicht mehr
    let changed = false;
    for (const i of new Set(bad))
      for (let j = Math.max(0, i - EASE_WIN); j <= Math.min(win.length - 1, i + 1 + EASE_WIN); j++) {
        const cut = STEP * Math.max(0, 1 - Math.abs(j - i) / (EASE_WIN + 1));
        if (win[j]! > 0 && cut > 0) {
          win[j] = Math.max(0, win[j]! - cut);
          changed = true;
        }
      }
    if (changed) continue;
    if (radii) {
      if (tightenNear(radii, bad)) continue; // nur um die Stellen, an denen es noch klemmt, die Ecken enger runden
      return undefined;
    }
    if (radius <= LAST_BEND) return undefined;
    radius = LAST_BEND; // schon überall so schmal wie nötig: die Ecken enger runden
  }
}

/** Halbmesser je Punkt (`radii`) je `EASE_WIN` Punkte um jede Stelle in `bad` auf `LAST_BEND`; true, wenn sich was ändert */
function tightenNear(radii: number[], bad: readonly number[]): boolean {
  let changed = false;
  for (const i of new Set(bad))
    for (let j = Math.max(0, i - EASE_WIN); j <= Math.min(radii.length - 1, i + 1 + EASE_WIN); j++) {
      changed ||= radii[j]! > LAST_BEND;
      radii[j] = Math.min(radii[j]!, LAST_BEND);
    }
  return changed;
}

/**
 * Breiteste Fenster je Punkt einer Treppe aus `n` Punkten (für `bendLine`), deren Punkte `fixed` fest liegen sollen
 * (etwa gerade Stücke an Bahnsteigen): dort 0, daneben je `1 / rate` Punkte eins mehr, so löst sich die Linie weich
 */
export function capsOf(n: number, fixed: (i: number) => boolean, rate = 0.5): number[] {
  const far = Array.from({ length: n }, (_, i) => (fixed(i) ? 0 : Infinity));
  for (let i = 1; i < n; i++) far[i] = Math.min(far[i]!, far[i - 1]! + 1);
  for (let i = n - 2; i >= 0; i--) far[i] = Math.min(far[i]!, far[i + 1]! + 1);
  return far.map((d) => Math.min(WINDOW, d * rate));
}

/**
 * Haken im Bogen: Stellen, an denen er sich auf `PROBE` Feldern stärker dreht als ein Bogen mit Halbmesser `KINK`
 * (dicht gedrängte Punkte nach dem Mischen der Fenster werden sonst zu Bögen von Hundertsteln eines Felds, ein Knick
 * im Bild); je Stelle der nächste Punkt in `pts`
 */
export function kinksOf(pts: readonly Spot[], curve: Curve): number[] {
  const bad: number[] = [];
  // ohne einen Kreisbogen enger als `KINK` gibt es keinen Haken (`radiusOf`): dann nicht abtasten, das kostete bei langen
  // Wegen und vielen Runden von `bendLine` spürbar Zeit beim Laden der Welt (gemessen in docs/games/waldwelt.md)
  if (radiusOf(curve) > KINK * (1 + 1e-6)) return bad;
  for (let s = PROBE; s <= curve.length; s += PROBE) {
    const p = curve.at(s);
    if (Math.abs(wrap(p.yaw - curve.at(s - PROBE).yaw)) > PROBE / KINK) bad.push(nearestOf(pts, p.x, p.y));
  }
  return bad;
}

/** Index des Punkts von `pts`, der (x, y) am nächsten liegt (für `Faults`) */
export function nearestOf(pts: readonly Spot[], x: number, y: number): number {
  let best = 0;
  pts.forEach((p, i) => {
    if (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(pts[best]![0] - x, pts[best]![1] - y)) best = i;
  });
  return best;
}

// ── Tempo in Kurven ─────────────────────────────────────────────────────────────────────────────────────────────────

/** So weit (Felder längs des Bogens) wird gemessen, wie stark der Bogen dreht: etwa ein Bild der Fahrt (50 ms bei 8 Feldern je s) */
export const SPAN = 0.4;
/** Kurven mindestens so weit (Halbmesser, Felder) fährt es ohne langsamer zu werden */
export const WIDE = 4;
/**
 * Grenze für Fahrzeuge, die in weiten Bögen nicht bremsen sollen (Halbmesser, Felder): Erst Bögen enger als so viel fahren
 * mit dem weichen Langsamer (`sharpAt`), weitere hält das Tempo je Feld unter `TURN` (`paced`). Der Schlitten
 * (`SLED_WIDE`) und Schnirkel im Pilzwald (#352 F1) nehmen sie
 */
export const SNUG_WIDE = 2.4;
/** Vor und hinter einer engen Kurve wird es über so viele Felder weich langsamer und wieder schneller (`RideRoute.slow`) */
export const SLOW_WIDTH = 5;
/** So weit (Bogenmaß) dreht es sich je Bild höchstens; so weit fährt es je Bild bei vollem Tempo (8 Felder je s, 20 Bilder) */
export const TURN = 0.085;
export const FRAME_STEP = 0.4;
/** Über so viele Felder um eine enge Stelle herum wird es weich langsamer (`paced`) */
const PACE_REACH = 6;

/** Drehung des Bogens über `SPAN` Felder bis zur Stelle `s` (Bogenmaß) */
export function turnAt(c: Curve, s: number): number {
  const [p, q] = [c.at(s), c.at(Math.max(0, s - SPAN))];
  return Math.abs(Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw)));
}

/** Engster Halbmesser des Bogens (Felder), gemessen über je `SPAN` Felder */
export function tightest(c: Curve): number {
  let turn = 0;
  for (let s = SPAN; s <= c.length; s += 0.1) turn = Math.max(turn, turnAt(c, s));
  return turn > 0 ? SPAN / turn : Infinity;
}

/**
 * Enge Kurven (Halbmesser unter `wide`, sonst `WIDE`) als Fortschritt auf der Strecke: jedes Feld, auf dem der Bogen
 * dort liegt, auch `hitch` davor und dahinter (dort dreht das Zugfahrzeug vor dem Anhänger), je zwei Felder eine Stelle;
 * so bleibt es durch die ganze Kurve langsam (`dip` nimmt die langsamste Stelle)
 */
export function sharpAt(c: Curve, arcs: readonly number[], hitch = 0, wide = WIDE): number[] {
  const index = (s: number) => {
    let i = 0;
    while (i + 1 < arcs.length && arcs[i + 1]! <= s) i++;
    return i;
  };
  const tight = new Set<number>();
  for (let s = SPAN; s <= c.length; s += 0.1)
    if (turnAt(c, s) > SPAN / wide)
      for (const d of [-hitch, 0, hitch]) tight.add(index(Math.max(0, Math.min(c.length, s + d))));
  const out: number[] = [];
  for (const i of [...tight].sort((a, b) => a - b)) if (!out.length || i - out.at(-1)! >= 2) out.push(i);
  return out;
}

/**
 * Stelle im Bild je Feld für die Fahr-Engine (`RideRoute.seen`): die Länge längs des Bogens (`arcs`), in engen Kurven
 * gestreckt, so fährt es dort langsamer (die Engine regelt das Tempo je Feld nach `seen`, `gait`, höchstens um `GAIT`).
 * Je Feld so viel, dass es sich je Bild höchstens um `TURN` dreht, mit dem Langsamer an den engen Stellen (`slow`,
 * `dip`) zusammen; weich über `PACE_REACH` Felder ringsum. `hitch`: So weit fährt das Zugfahrzeug vor dem Anhänger,
 * auch wo es gerade dreht, hin wie zurück, fährt das Gespann langsam. `step`: so weit fährt es je Bild bei vollem Tempo
 * (sonst `FRAME_STEP`; der Rodelreifen mit 6 Feldern je s weniger, #175 D4). Das Bild liest die Lage weiter aus `arcs`.
 * `ease`: über so viele Felder fährt es an Start und Ziel sanft an und ab (`RideRoute.ease`, `ramp`). Dort zählt vom
 * sanften Ankommen und dem Langsamer der Kurve nur das Langsamere (#187 E1, wie `brake` in der Engine): Das weiche
 * Langsamer um eine enge Kurve kurz vor dem Halt reicht nicht mehr malgenommen bis an den Halt (der Zug kroch so nach
 * der letzten Kurve vor dem Bahnsteig mit einem Bruchteil von `CRAWL` ein); je Feld bleibt es so langsam, wie die Kurve
 * dort verlangt. `lead`: so viele Felder liegen in der Strecke noch vor dem Bogen (Glitzis senkrechter Aufstieg, `flyLine`)
 */
export function paced(
  c: Curve,
  arcs: readonly number[],
  slow: readonly number[],
  hitch = 0,
  step = FRAME_STEP,
  ease?: number,
  lead = 0,
  even = false,
): number[] {
  const n = arcs.length - 1;
  // Anteil des Tempos aus dem sanften An- und Abfahren auf dem Feld `i`: das größte von einem Feld davor bis ans Ende des
  // Felds danach (die Engine nimmt `ramp` am Anfang eines Takts, so weit fährt sie je Takt höchstens; nah am Halt fällt
  // `ramp` auf einem Feld schnell, die Mitte des Felds allein versprach dort zu wenig)
  const arrive = (i: number) =>
    Math.max(ramp(lead + i - 1, lead + n, ease, even), ramp(lead + i + 2, lead + n, ease, even));
  // je Feld: wie viel langsamer im Bild, wenn die Engine schon `slow` (das Langsamere mit `arrive`, `own`) bremst
  const wanted = (own: boolean) =>
    Array.from({ length: n }, (_, i) => {
      let turn = 0;
      for (
        let s = Math.max(SPAN, arcs[i]! - SPAN - hitch);
        s <= Math.min(c.length, arcs[i + 1]! + SPAN + hitch);
        s += 0.1
      )
        turn = Math.max(turn, turnAt(c, s));
      const need = turn > 0 ? Math.min(1, TURN / ((turn / SPAN) * step)) : 1; // Anteil des Tempos, den die Kurve erlaubt
      const d = dip(i + 0.5, slow, SLOW_WIDTH);
      const g = Math.max(1 / GAIT, Math.min(1, need / (own ? brake(arrive(i), d) : d)));
      return 1 / g;
    });
  const want = wanted(false);
  const near = want.map((_, i) => Math.max(...want.slice(Math.max(0, i - PACE_REACH), i + PACE_REACH + 1)));
  const soft = near.map((_, i) => {
    const part = near.slice(Math.max(0, i - PACE_REACH), i + PACE_REACH + 1);
    return part.reduce((a, b) => a + b, 0) / part.length;
  });
  // nah an Start und Ziel: im Bild Tempo `arrive / max(1, arrive · soft)`, also das Langsamere von sanftem Ankommen und
  // weichem Langsamer der Kurve; je Feld mindestens so langsam, wie die Kurve dort mit der Engine zusammen verlangt
  const own = ease ? wanted(true) : want;
  const kept = ease ? soft.map((v, i) => Math.max(1, own[i]!, v * arrive(i))) : soft;
  const out = [0];
  for (let i = 0; i < n; i++) out.push(out[i]! + (arcs[i + 1]! - arcs[i]!) * kept[i]!);
  return out;
}

// ── Flüge ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Ein Flug auf dem Bogen (#175 Aufgabe D6): die Felder (`path`, mit `hover` Mal dem ersten Feld davor), der Bogen
 * (`curve`, `arcs`: je Feld die Stelle darauf, beim senkrechten Aufstieg 0), Tempo je Feld (`seen`, `paced`), die
 * engen Kurven (`slow`, `sharpAt`, als Fortschritt auf `path`) und je enge Kurve, wie langsam es dort fährt (`low`,
 * `lowsAt`; für `RideRoute.slow.low`)
 */
export type Flown = Laid & { seen: number[]; slow: number[]; low: number[] };

/** So langsam (Anteil des Tempos) fliegt es an einer sehr engen Stelle höchstens (eine Kehre im engen Gang): nie still */
export const LOWEST = 0.08;
/** Rand für `lowsAt`: `gait` regelt relativ zum Mittel der Strecke, nicht ganz bis `GAIT` */
const LOW_MARGIN = 0.8;

/**
 * Je enge Stelle `slow` (Feld der Strecke) des Bogens `c` so langsam (Anteil des Tempos, für `dip` mit `low`), dass es
 * sich bei `step` Feldern je Bild zusammen mit dem Langsamer aus `paced` (höchstens `GAIT`) je Bild höchstens um `TURN`
 * dreht: Wo der Bogen enger ist, als `paced` und das gewöhnliche Langsamer (`SLOW`) erlauben (eine Kehre), tiefer, nie
 * unter `LOWEST`
 */
export function lowsAt(c: Curve, arcs: readonly number[], slow: readonly number[], step = FRAME_STEP): number[] {
  return slow.map((i) => {
    let turn = 0;
    const [a, b] = [arcs[Math.max(0, i - 1)] ?? 0, arcs[Math.min(arcs.length - 1, i + 1)] ?? c.length];
    for (let s = Math.max(SPAN, a - SPAN); s <= Math.min(c.length, b + SPAN); s += 0.1)
      turn = Math.max(turn, turnAt(c, s));
    const need = turn > 0 ? Math.min(1, TURN / ((turn / SPAN) * step)) : 1;
    return Math.max(LOWEST, Math.min(SLOW, need * GAIT * LOW_MARGIN));
  });
}

/** Bilder je Takt der Fahr-Engine (100 ms je Takt, 50 ms je Bild wie `TURN`) */
export const FRAMES = 2;

/**
 * Flug über die Treppe `g` (Felder je eins neben dem vorigen, etwa `flightPath` durch Wegpunkte) wie der Traktor fährt
 * (#175 Aufgabe D6: Glitzis Flüge, Trage-Wölkchen, Glitzerblase): geschwungen (`bendLine`, `faults` und `cap` wie dort),
 * in engen Kurven langsamer (`sharpAt` mit Halbmesser bis `step / TURN`, höchstens `WIDE`; `paced` und `lowsAt` mit
 * `step` Feldern je Bild bei vollem Tempo), die Felder darunter für
 * die Regeln. `hover`: So viele Felder steigt er am Anfang senkrecht auf, ohne vom Fleck zu kommen (das erste Feld so
 * oft mehr, die Stelle auf dem Bogen bleibt 0, im Tempo je ein Feld). `ease`: sanft an und ab über so viele Felder
 * (`RideRoute.ease` des Flugs, für `paced`). Undefined, wenn `bendLine` keine Linie findet
 */
export function flyLine(
  g: readonly Square[],
  faults: Faults,
  {
    hover = 0,
    step = FRAME_STEP,
    cap,
    ease,
  }: { hover?: number; step?: number; cap?: readonly number[]; ease?: number } = {},
): Flown | undefined {
  const laid = bendLine(g, faults, undefined, cap);
  if (!laid) return undefined;
  const { curve, path, arcs } = laid;
  // eng ist eine Kurve, in der es sich bei vollem Tempo je Bild mehr als `TURN` drehte (höchstens `WIDE`): Die langsame
  // Glitzerblase fährt um Bögen, vor denen Glitzi bremst, ohne langsamer zu werden
  const slow = sharpAt(curve, arcs, 0, Math.min(WIDE, step / TURN));
  const n = Math.max(0, Math.round(hover));
  const seen = paced(curve, arcs, slow, 0, step, ease, n);
  const low = lowsAt(curve, arcs, slow, step);
  if (!n) return { curve, path, arcs, seen, slow, low };
  const [x, y] = path[0]!;
  return {
    curve,
    path: [...Array.from({ length: n }, (): [number, number] => [x, y]), ...path],
    arcs: [...Array.from({ length: n }, () => 0), ...arcs],
    seen: [...Array.from({ length: n }, (_, i) => i), ...seen.map((v) => v + n)],
    slow: slow.map((i) => i + n),
    low,
  };
}

// ── Anhänger ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Lage auf dem Bogen bei der Stelle `s` (Felder ab dem Anfang); jenseits der Enden geradeaus weiter */
export function pointAt(c: Curve, s: number): CurvePoint {
  const len = c.length;
  if (s >= 0 && s <= len) return c.at(s);
  const end = c.at(s < 0 ? 0 : len);
  const d = s < 0 ? s : s - len;
  return { x: end.x + Math.cos(end.yaw) * d, y: end.y + Math.sin(end.yaw) * d, yaw: end.yaw };
}

/**
 * Wie weit (Felder längs des Bogens) das Zugfahrzeug vor dem Anhänger an der Stelle `s` fährt: so weit, dass die
 * Deichsel genau `hitch` lang bleibt (in der Kurve ist die Sehne kürzer als der Bogen, dort fährt es etwas weiter voraus)
 */
export function leadAt(c: Curve, s: number, hitch: number, back: boolean): number {
  const at = pointAt(c, s);
  let d = hitch;
  for (let k = 0; k < 6; k++) {
    const t = pointAt(c, back ? s - d : s + d);
    const chord = Math.hypot(t.x - at.x, t.y - at.y);
    if (chord < 1e-6 || Math.abs(chord - hitch) < 1e-4) break;
    d = Math.min(2 * hitch, d * (hitch / chord));
  }
  return d;
}

/**
 * Gespann an der Stelle `s` des Bogens: der Anhänger dort, das Zugfahrzeug voraus in Fahrtrichtung (Deichsel `hitch`,
 * `leadAt`, rückwärts mit `back` und dann zum Ende hin gewendet); der Anhänger schaut zum Zugfahrzeug (`trailerYaw`)
 */
export function hitchAt(c: Curve, s: number, hitch: number, back: boolean) {
  const trailer = pointAt(c, s);
  const lead = leadAt(c, s, hitch, back);
  const t = pointAt(c, back ? s - lead : s + lead);
  const front = { ...t, yaw: back ? wrap(t.yaw + Math.PI) : t.yaw };
  return { trailer, front, lead, trailerYaw: Math.atan2(front.y - trailer.y, front.x - trailer.x) };
}

// ── Der Bogen je Strecke ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Der Bogen, dem das Bild einer Strecke folgt: der Weg (`roundPath`) und je Feld der Strecke die Stelle darauf (`arcs`,
 * wie `cellsAlong`). `arcOf`: Liest das Bild die Stelle anders (der Hebekran längs seiner sichtbaren Länge samt Heben),
 * die Stelle bei Fortschritt `p` einer Fahrt, rückwärts mit `back`. `lift`: Der Weg steht still und das Fahrzeug fährt
 * nur in die Höhe (der Seilzug am Stamm, `heightOfBend`), so weit (Blöcke)
 */
export type Bend = {
  curve: Curve;
  arcs: readonly number[];
  arcOf?: (p: number, back: boolean) => number;
  lift?: number;
};
const bends = new WeakMap<object, Bend>();

/**
 * Trägt den Bogen `b` für die Strecke `owner` ein (für das Bild und den Guard). Nur ein Bogen aus `roundPath` (sonst
 * ein Fehler: Wer hier steht, fährt auf dem gemeinsamen Bogen-Modul)
 */
export function rememberBend<T extends object>(owner: T, b: Bend): T {
  if (!isRound(b.curve)) throw new Error('rememberBend: Der Bogen kommt nicht aus roundPath');
  bends.set(owner, b);
  return owner;
}

/** Der Bogen, dem die Strecke `owner` folgt (undefined: nicht auf dem gemeinsamen Bogen-Modul) */
export const bendFor = (owner: object): Bend | undefined => bends.get(owner);

/** Stelle auf dem Bogen `b` bei Fortschritt `p` einer Fahrt (Felder der Strecke), rückwärts mit `back` (vom Ende her) */
export function arcOfBend(b: Bend, p: number, back = false): number {
  if (b.arcOf) return b.arcOf(p, back);
  const n = b.arcs.length - 1;
  return arcAt(b.arcs, back ? n - p : p);
}

/**
 * Höhe (Blöcke) über dem Anfang auf dem Bogen `b` bei Fortschritt `p` einer Fahrt, rückwärts mit `back`: beim Weg in die
 * Höhe (`lift`) gleichmäßig je Feld der Strecke von 0 bis `lift`, sonst 0
 */
export function heightOfBend(b: Bend, p: number, back = false): number {
  if (!b.lift) return 0;
  const n = b.arcs.length - 1;
  return n > 0 ? (b.lift * Math.max(0, Math.min(n, back ? n - p : p))) / n : 0;
}

/** Vom Bogen-Modul geführter Weg in die Höhe: ein stiller Punkt (`roundPath` aus einem Punkt), Höhe `lift` */
export function liftBend(at: Spot, steps: number, lift: number): Bend {
  return { curve: roundPath([at], 0), arcs: Array.from({ length: steps + 1 }, () => 0), lift };
}

// ── Messen: fährt es natürlich? ─────────────────────────────────────────────────────────────────────────────────────

/** So fein (Felder längs des Bogens) misst `motionOf` Knicke und Krümmung */
export const PROBE = 0.05;

/**
 * Wie natürlich eine Fahrt auf dem Bogen ist, gemessen am Bogen selbst und an den Bildern einer Fahrt:
 * - `kink`: größte Drehung des Bogens zwischen zwei Proben im Abstand `PROBE` (Bogenmaß; ein rechter Winkel wäre π/2);
 * - `radius`: engster Halbmesser des Bogens (Felder, aus `kink`);
 * - `turn`: größte Drehung des Kurses von einem Bild zum nächsten (Bogenmaß);
 * - `jump`: weitester Sprung der Lage von einem Bild zum nächsten (Felder);
 * - `back`: weitester Schritt zurück längs des Bogens (Felder; eine Fahrt geht nie zurück);
 * - `climb`: größte Änderung der Höhe von einem Bild zum nächsten (Blöcke, `heightOfBend`; 0 ohne Weg in die Höhe);
 * - `start`, `end`: Änderung der Höhe im ersten und im letzten Bild (sanft an und ab: deutlich unter `climb`);
 * - `arrive`: Einfahrt (#187 E1), so viele Bilder am Ende der Fahrt kommt es im Bild (Weg und Höhe je Bild) langsamer
 *   voran als halb so schnell wie gewöhnlich (der Median aller Bilder), ohne dass ein Bogen das verlangt (es dreht sich
 *   je Bild weniger als `ARRIVE_TURN`): wie lange es nach der letzten Kurve in den Halt kriecht. Langsam in einer engen
 *   Kurve (der Bogen, die Schleife einer Festfahrt) ist keine Einfahrt, das regelt `TURN`;
 * - `settle`: ganze Einfahrt (#187 E1), so viele Bilder am Ende der Fahrt kommt es im Bild langsamer voran als halb so
 *   schnell wie gewöhnlich, Kurven mitgezählt: vom Bremsen bis zum Stillstand, auch durch eine enge Kurve direkt vor
 *   dem Halt (wie beim Zug vor dem Bahnsteig); nie weniger als `arrive`
 */
export type Motion = {
  kink: number;
  radius: number;
  turn: number;
  jump: number;
  back: number;
  climb: number;
  start: number;
  end: number;
  arrive: number;
  settle: number;
};

/**
 * So langsam (Anteil des gewöhnlichen Tempos im Bild) und so wenig drehend (Bogenmaß je Bild, die Hälfte von `TURN`:
 * Der Bogen erlaubte doppelt so schnell) zählt ein Bild am Ende der Fahrt zur Einfahrt (`Motion.arrive`)
 */
export const ARRIVE_SLOW = 0.5;
export const ARRIVE_TURN = TURN / 2;

/**
 * Misst die Fahrt auf dem Bogen `b`, deren Bilder an den Fortschritten `frames` stehen (Felder der Strecke, je Bild
 * einer, in der Reihenfolge der Fahrt), rückwärts mit `back`. `upto`: Index des Bilds, an dem es hält (Einfahrt dorthin,
 * `arrive` und `settle`; ein Halt unterwegs), sonst das letzte; gewöhnlich bleibt das Tempo der ganzen Fahrt
 */
export function motionOf(b: Bend, frames: readonly number[], back = false, upto = frames.length - 1): Motion {
  const c = b.curve;
  let kink = 0;
  for (let s = PROBE; s <= c.length + 1e-9; s += PROBE)
    kink = Math.max(kink, Math.abs(wrap(c.at(Math.min(s, c.length)).yaw - c.at(s - PROBE).yaw)));
  let [turn, jump, behind] = [0, 0, 0];
  let last: (CurvePoint & { s: number }) | undefined;
  const moves: number[] = [];
  const turns: number[] = [];
  for (const p of frames) {
    const s = arcOfBend(b, p, back);
    const q = { ...c.at(s), s };
    if (last) {
      const moved = Math.hypot(q.x - last.x, q.y - last.y);
      const turned = moved > 1e-9 ? Math.abs(wrap(q.yaw - last.yaw)) : 0;
      moves.push(moved);
      turns.push(turned);
      jump = Math.max(jump, moved);
      turn = Math.max(turn, turned);
      behind = Math.max(behind, back ? q.s - last.s : last.s - q.s);
    }
    last = q;
  }
  const rise = frames.slice(1).map((p, i) => Math.abs(heightOfBend(b, p, back) - heightOfBend(b, frames[i]!, back)));
  // Einfahrt: im Bild voran je Bild (Weg und Höhe), vom Ende her die Bilder langsamer als halb so schnell wie gewöhnlich,
  // bis zum letzten, in dem ein Bogen das Langsamer verlangt
  const ahead = moves.map((m, i) => m + (rise[i] ?? 0));
  const usual = [...ahead].sort((x, y) => x - y)[Math.floor(ahead.length / 2)] ?? 0;
  let arrive = 0;
  const halt = Math.min(ahead.length, upto) - 1;
  for (let k = halt; k >= 0 && ahead[k]! < ARRIVE_SLOW * usual && turns[k]! < ARRIVE_TURN; k--) arrive++;
  // ganze Einfahrt: dieselben langsamen Bilder vom Ende her, auch in einer Kurve
  let settle = 0;
  for (let k = halt; k >= 0 && ahead[k]! < ARRIVE_SLOW * usual; k--) settle++;
  return {
    kink,
    radius: kink > 0 ? PROBE / kink : Infinity,
    turn,
    jump,
    back: behind,
    climb: Math.max(0, ...rise),
    start: rise[0] ?? 0,
    end: rise.at(-1) ?? 0,
    arrive,
    settle,
  };
}
