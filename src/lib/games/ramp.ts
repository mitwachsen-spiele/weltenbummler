// Sanft anfahren und ankommen (#96, Aufgabe 19 „Ballon geschmeidig“) – rein, generisch, läuft im Browser: der Anteil
// des Tempos je Fortschritt (`ramp`), der Fortschritt einen Takt zuvor (`rampBack`, damit das Bild zwischen den Takten
// genau so weit gleitet, wie die Regeln fahren) und die Dauer einer Fahrt in Takten (`rampTicks`). Eigene Datei, damit
// die Fahr-Engine (Paket der Fahrzeuge) nur das hier lädt, nicht den Bogen aus curve.ts.

/** So schnell (Anteil des Tempos) fährt es am Start und am Ziel noch */
export const CRAWL = 0.15;

/**
 * Sanftes Anfahren und Ankommen: Anteil des Tempos bei Fortschritt `pos` auf einer Strecke der Länge `len`, wenn es
 * über die ersten und letzten `ease` Felder weich (wie `smoothstep`) von `CRAWL` auf das volle Tempo kommt und wieder
 * darauf sinkt. Ohne `ease` immer 1
 */
export function ramp(pos: number, len: number, ease: number | undefined): number {
  if (!ease || ease <= 0) return 1;
  const d = Math.max(0, Math.min(pos, len - pos)) / ease;
  if (d >= 1) return 1;
  return CRAWL + (1 - CRAWL) * d * d * (3 - 2 * d);
}

/**
 * Fortschritt einen Takt vor `pos` bei Grundtempo `speed` (Felder je Takt) und weichem Anfahren über `ease` Felder
 * (`ramp`): wo es war, als es mit `speed · ramp(dort)` hierher fuhr; nie unter 0. Das Bild gleitet so zwischen zwei
 * Takten genau vom einen Fortschritt zum nächsten
 */
export function rampBack(pos: number, len: number, speed: number, ease: number | undefined): number {
  let p = pos - speed * ramp(pos, len, ease);
  for (let k = 0; k < 4; k++) p = pos - speed * ramp(Math.max(0, p), len, ease);
  return Math.max(0, p);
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
