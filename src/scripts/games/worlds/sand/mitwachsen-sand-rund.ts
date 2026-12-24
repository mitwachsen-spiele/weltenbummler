// Rund aus wenigen Quadern (#217 Aufgabe 11d) – rein, ohne DOM: `n` Quader über Kreuz, deren Ecken gleichmäßig auf
// einem Kreis liegen, ergeben ein 4n-Eck (drei: ein Zwölfeck für Kleines, fünf: rund genug für Großes). Gebraucht von
// der Sonnenscheibe am Sturz, den Köpfen der Katzen und den Buddelstellen; jede Stelle legt die halben Maße in ihre
// eigenen Quader. Wenige Quader, weil jeder in 3D Bildrate kostet. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

/** Halbe Maße [a, b] der `n` Quader über Kreuz für einen Kreis mit Halbmesser `r` (Winkel (i + ½) · 90° / n) */
export function roundQuads(r: number, n = 3): [number, number][] {
  return Array.from({ length: n }, (_, i) => (((i + 0.5) * 90) / n) * (Math.PI / 180)).map((t): [number, number] => [
    r * Math.cos(t),
    r * Math.sin(t),
  ]);
}
