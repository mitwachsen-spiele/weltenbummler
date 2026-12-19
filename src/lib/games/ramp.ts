// Sanft anfahren und ankommen (#96, Aufgabe 19 „Ballon geschmeidig“) – rein, generisch, läuft im Browser: der Anteil
// des Tempos je Fortschritt (`ramp`), die Dauer einer Fahrt in Takten (`rampTicks`) und, für eine Strecke, deren Bild
// nicht Feld für Feld gleich lang ist (ein Bogen über einer Treppe), die sichtbare Restlänge (`seenRest`) und der
// Anteil des Tempos je Feld, mit dem es im Bild gleichmäßig fährt (`gait`), dazu die Dauer einer Fahrt der Fahr-Engine
// (`rideTicks`, `LONG`; eine Quelle für die Engine und für `settleSlow` im Bogen-Modul, #175 D7). Eigene Datei, damit
// die Fahr-Engine (Paket der Fahrzeuge) nur das hier lädt, nicht den Bogen aus curve.ts.

/** So schnell (Anteil des Tempos) fährt es am Start und am Ziel noch */
export const CRAWL = 0.15;

/**
 * Sanftes Anfahren und Ankommen: Anteil des Tempos bei Fortschritt `pos` auf einer Strecke der Länge `len`, wenn es
 * über die ersten und letzten `ease` Felder weich (wie `smoothstep`) von `CRAWL` auf das volle Tempo kommt und wieder
 * darauf sinkt. Mit `even` (#210 J1, der Zug) bremst es über die letzten `ease` Felder gleichmäßig (`arriveRamp`).
 * Ohne `ease` immer 1
 */
export function ramp(pos: number, len: number, ease: number | undefined, even = false): number {
  if (!ease || ease <= 0) return 1;
  if (even && len - pos < pos) return arriveRamp(len - pos, ease);
  const d = Math.max(0, Math.min(pos, len - pos)) / ease;
  if (d >= 1) return 1;
  return CRAWL + (1 - CRAWL) * d * d * (3 - 2 * d);
}

/**
 * Sanft ankommen (#210 J1): Anteil des Tempos `rest` Felder vor dem Ziel, wenn es über die letzten `ease` Felder
 * gleichmäßig bremst wie ein Zug mit fester Bremse (das Tempo fällt je Zeit gleich stark: Tempo² sinkt mit dem Weg
 * gleichmäßig, bis `CRAWL` am Ziel). Vorher sank es wie `smoothstep` über den Weg: Nah am Ziel blieb es lange fast bei
 * `CRAWL`, der Zug kroch über eine Sekunde mit 1,2 bis 2 Feldern je s in den Bahnhof (im echten Spiel gemessen 0,9 bis
 * 1,5 s unter halbem Tempo, das letzte Feld 0,8 s). Ohne `ease` immer 1. Nur mit `RideRoute.even` (der Zug); die
 * anderen Fahrten bremsen weiter wie `smoothstep`, ihre Tests halten ihr sanftes Landen und Aufsetzen fest
 */
export function arriveRamp(rest: number, ease: number | undefined): number {
  if (!ease || ease <= 0) return 1;
  const d = Math.max(0, rest) / ease;
  if (d >= 1) return 1;
  return Math.sqrt(CRAWL * CRAWL + (1 - CRAWL * CRAWL) * d);
}

/**
 * So viele Takte dauert eine Fahrt über `len` Felder bei Grundtempo `speed` (Felder je Takt) mit weichem Anfahren und
 * Ankommen über `ease` Felder (`ramp`), gezählt wie die Fahr-Engine fährt: je Takt `speed · ramp(pos)` weiter, der
 * letzte Schritt genau ans Ziel
 */
export function rampTicks(len: number, speed: number, ease: number | undefined): number {
  let [pos, n] = [0, 0];
  while (pos < len) {
    const v = speed * ramp(pos, len, ease);
    pos = len - pos - v < 1e-6 ? len : pos + v;
    n++;
  }
  return n;
}

/** So weit (Faktor) darf eine lange Strecke in 20 s über das Tempo gehen; noch länger, dauert die Fahrt länger (Seed 221) */
export const LONG = 1.1;

/**
 * Dauer einer Fahrt in Takten, in `ticks` gehalten (15–20 s): mit Tempo (`pace`, der Zug) Länge / Tempo, das Tempo ist
 * also die Höchstgeschwindigkeit (eine kurze Strecke, etwa bis zum Prellbock in der Bucht, fährt langsamer; eine lange
 * darf in 20 s bis `LONG` darüber, eine noch längere, wenn die Grotte sehr weit weg liegt wie in Seed 221, dauert länger
 * als 20 s, schneller fährt sie nie); sonst Länge × 1,5 (der Schlitten). Die Fahr-Engine teilt damit die Restlänge
 * (`speedOf` in worlds/fahrt/mitwachsen-ride-pace.ts), `settleSlow` im Bogen-Modul rechnet ihr Tempo genauso
 */
export function rideTicks(
  spec: { readonly ticks: readonly [number, number]; readonly pace?: number },
  len: number,
): number {
  const [lo, hi] = spec.ticks;
  const cap = spec.pace ? Math.max(hi, Math.ceil(len / (spec.pace * LONG))) : hi;
  return Math.min(cap, Math.max(lo, Math.round(spec.pace ? len / spec.pace : len * 1.5)));
}

/**
 * Tempo (Felder je Takt) einer Fahrt über `len` Felder ab Fortschritt `pos`, wie die Fahr-Engine es nimmt (`speedOf`):
 * die Restlänge geteilt durch die Dauer aus `rideTicks`, die Dauer aus der sichtbaren Restlänge, wenn es `seen` gibt
 */
export function speedFrom(
  spec: { readonly ticks: readonly [number, number]; readonly pace?: number },
  len: number,
  seen: readonly number[] | undefined,
  pos = 0,
): number {
  const rest = len - pos;
  return rest / rideTicks(spec, seen ? seenRest(seen, pos) : rest);
}

/** So langsam (Anteil des Tempos) fährt es mitten an einer langsamen Stelle (`dip`): nie ganz still */
export const SLOW = 0.4;

/**
 * Langsamere Stellen unterwegs (#125 Aufgabe 3, das Topfboot an seinen Höhepunkten): Anteil des Tempos bei Fortschritt
 * `pos`, wenn es an jeder Stelle in `at` (Fortschritt) über `width` Felder davor und danach weich (wie `smoothstep`) auf
 * `SLOW` sinkt und wieder auf das volle Tempo kommt; mit `low` je Stelle so tief (#175 Aufgabe D4: ein sehr enger Bogen
 * des Schlittens). Ohne Stellen oder ohne Breite immer 1; die langsamste Stelle zählt
 */
export function dip(pos: number, at: readonly number[] | undefined, width: number, low?: readonly number[]): number {
  if (!at?.length || width <= 0) return 1;
  let v = 1;
  at.forEach((m, i) => {
    const d = Math.abs(pos - m) / width;
    const l = low?.[i] ?? SLOW;
    if (d < 1) v = Math.min(v, l + (1 - l) * d * d * (3 - 2 * d));
  });
  return v;
}

/**
 * Sanft ankommen und langsamer an engen Stellen zählen nicht doppelt (#187 E1): Anteil des Tempos aus dem sanften An-
 * und Abfahren (`arrive`: `ramp`, auch vor einem Halt unterwegs) und dem Langsamer an engen Stellen (`slow`: `dip`) –
 * es gilt das Langsamere, nicht beides malgenommen. Sonst kröche ein Fahrzeug nach einer engen Kurve kurz vor dem Halt
 * (der Zug vor dem Bahnsteig) mit einem Bruchteil von `CRAWL` ein. Die Fahr-Engine und `settleSlow` rechnen beide damit
 */
export const brake = (arrive: number, slow: number): number => Math.min(arrive, slow);

/** Stelle im Bild bei Fortschritt `pos` auf einer Strecke mit je Feld der Stelle `seen` (linear zwischen den Feldern) */
function seenAt(seen: readonly number[], pos: number): number {
  const n = seen.length - 1;
  if (n < 1) return seen[0] ?? 0;
  const q = Math.max(0, Math.min(n, pos));
  const i = Math.min(n - 1, Math.floor(q));
  return seen[i]! + (seen[i + 1]! - seen[i]!) * (q - i);
}

/** Sichtbare Restlänge ab Fortschritt `pos` auf einer Strecke mit je Feld der Stelle im Bild `seen` (nie abnehmend) */
export const seenRest = (seen: readonly number[], pos: number): number => (seen.at(-1) ?? 0) - seenAt(seen, pos);

/** So weit regelt `gait` das Tempo je Feld höchstens herauf oder herab (Faktor) */
export const GAIT = 2;

/**
 * Anteil des Tempos bei Fortschritt `pos`, mit dem eine Strecke mit je Feld der Stelle im Bild `seen` im Bild
 * gleichmäßig fährt: Ist das Feld im Bild kürzer als im Mittel (schräg über eine Treppe), fährt es schneller über die
 * Felder, ist es länger, langsamer; höchstens um `GAIT`. Ohne `seen` immer 1
 */
export function gait(seen: readonly number[] | undefined, pos: number): number {
  const n = (seen?.length ?? 0) - 1;
  if (!seen || n < 1) return 1;
  const i = Math.max(0, Math.min(n - 1, Math.floor(pos + 1e-6)));
  const here = seen[i + 1]! - seen[i]!;
  const mean = (seen[n]! - seen[0]!) / n;
  if (!(here > 0) || !(mean > 0)) return 1;
  return Math.min(GAIT, Math.max(1 / GAIT, mean / here));
}
