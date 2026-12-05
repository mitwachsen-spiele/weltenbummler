// Glatter Verlauf einer Zahlenfolge (#96, Aufgabe 17 „Kran ohne Ruckeln“) – rein, generisch, läuft im Browser: Werte, die
// je Feld eines Feldwegs stehen (etwa der Winkel des Drehkrans je Feld seiner Runde), springen von Feld zu Feld
// ungleich weit (die Treppe der Felder gegen den glatten Bogen: mal kaum, mal doppelt so weit). Linear dazwischen gelesen
// steht das Bild dann fast still und ruckt wieder an. `smoothRamp` glättet die Folge zweimal mit dem gleitenden Mittel
// (zusammen ein Dreieck), genau gerechnet über Stammfunktionen, ohne Proben: Die Geschwindigkeit ändert sich stetig.

/**
 * Glatter Verlauf durch die Werte `v` (einer je ganzzahligem Fortschritt 0 … n): die stückweise lineare Linie durch sie,
 * zweimal mit dem gleitenden Mittel der Breite `w` geglättet. Jenseits der Enden ist sie punktgespiegelt, so trifft die
 * Kurve Anfang und Ende genau, und die Neigung läuft dort ungebrochen weiter. Steigt die Folge nie ab, steigt auch die
 * Kurve nie ab. `w` höchstens n (sonst n), ohne Breite die Linie selbst; außerhalb von 0 … n der Wert am nächsten Ende;
 * mit einem Wert dieser, ohne Werte 0
 */
export function smoothRamp(v: readonly number[], w: number): (t: number) => number {
  const n = v.length - 1;
  if (n < 1) return () => v[0] ?? 0;
  if (!(w > 0))
    return (t) => {
      const i = Math.max(0, Math.min(n - 1, Math.floor(t)));
      const s = Math.max(0, Math.min(1, t - i));
      return v[i]! + (v[i + 1]! - v[i]!) * s;
    };
  const width = Math.min(w, n);
  const m = Math.ceil(width) + 1; // so weit über die Enden hinaus gespiegelt
  const [first, last] = [v[0]!, v[n]!];
  // Werte von −m bis n + m: jenseits der Enden punktgespiegelt
  const at = (k: number) => (k < 0 ? 2 * first - v[-k]! : k > n ? 2 * last - v[2 * n - k]! : v[k]!);
  const e = Array.from({ length: n + 2 * m + 1 }, (_, i) => at(Math.max(-n, Math.min(2 * n, i - m))));
  // Stammfunktion P der Linie und R von P an den Knoten (ab −m)
  const P = [0];
  const R = [0];
  for (let i = 0; i + 1 < e.length; i++) {
    const [a, b] = [e[i]!, e[i + 1]! - e[i]!];
    P.push(P[i]! + a + b / 2);
    R.push(R[i]! + P[i]! + a / 2 + b / 6);
  }
  /** R an der Stelle x (Fortschritt), genau: auf jedem Stück ein Polynom dritten Grades */
  const r = (x: number) => {
    const s0 = x + m;
    const i = Math.max(0, Math.min(e.length - 2, Math.floor(s0)));
    const s = s0 - i;
    const [a, b] = [e[i]!, e[i + 1]! - e[i]!];
    return R[i]! + P[i]! * s + (a * s * s) / 2 + (b * s * s * s) / 6;
  };
  return (t: number) => {
    if (t <= 0) return first;
    if (t >= n) return last;
    return (r(t + width) - 2 * r(t) + r(t - width)) / (width * width);
  };
}
