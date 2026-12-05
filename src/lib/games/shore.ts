// Runde Ufer für einen Boden, der eine Stufe unter seinem Rand liegt (Lava der Lava-Welt, #96 Aufgabe 16 „Feinere
// Lava“), rein gerechnet für 2D und 3D: Wo zwei Nachbarn eines Felds am selben Eck gleich hoher Rand sind, wird die
// innere Ecke mit einem Viertelbogen aus Rand gefüllt (`fillets`), so wird aus der Treppe der Felder ein rundes Ufer.
// Dazu der Abstand eines Punkts im Feld zum Ufer (`shoreDistance`, für den weichen Verlauf zum Rand). Nur Ecken werden
// gefüllt, nie wird Rand weggenommen: Alles Begehbare sieht begehbar aus, kein Stück Lava liegt auf einem begehbaren
// Feld. Der Bogen liegt im Eck des Lavafelds, schräg zwischen zwei Randfeldern, wohin die Figur nie tritt (sie geht nur
// gerade); geht sie doch gegen das Feld, bleibt es bei warmen Händen wie überall an der Lava.

/** Halbmesser des Viertelbogens in Feldern */
export const FILLET_R = 0.5;

/** Seite eines Ecks: −1 links bzw. hinten, 1 rechts bzw. vorn */
export type Sign = -1 | 1;

/**
 * Gefülltes Eck eines Felds: Eck `k` (x, y in der Welt), `s` die Richtung vom Feld zum Eck, Halbmesser `r`; Mitte des
 * Bogens `k − r · s`. Gefüllt ist die Ecke zwischen `k` und dem Bogen
 */
export type Fillet = { k: readonly [number, number]; s: readonly [Sign, Sign]; r: number };

/**
 * Nachbarn eines Felds: Ist (dx, dy) auch Boden (offen, kein Rand)? Und welcher Rand ist dort (gleich heißt gleich hoch
 * und gleich aussehend; null: keiner, an dem gefüllt wird)
 */
export type Around = { open: (dx: number, dy: number) => boolean; rim: (dx: number, dy: number) => string | null };

const SIGNS: readonly (readonly [Sign, Sign])[] = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

/**
 * Gefüllte Ecken des Felds (x, y): je Eck, an dem beide Nachbarn daneben derselbe Rand sind (`rim`), und auch das
 * Feld schräg dahinter kein Boden ist
 */
export function fillets(x: number, y: number, around: Around, r = FILLET_R): Fillet[] {
  const out: Fillet[] = [];
  for (const [sx, sy] of SIGNS) {
    const a = around.rim(sx, 0);
    const b = around.rim(0, sy);
    if (a === null || a !== b || around.open(sx, sy)) continue;
    out.push({ k: [x + (sx > 0 ? 1 : 0), y + (sy > 0 ? 1 : 0)], s: [sx, sy], r });
  }
  return out;
}

/** Mitte des Bogens eines gefüllten Ecks */
export const filletCentre = (f: Fillet): [number, number] => [f.k[0] - f.r * f.s[0], f.k[1] - f.r * f.s[1]];

/**
 * Punkte des Bogens (n + 1 Stück) vom Rand an der Kante zum Nachbarn hinten bzw. vorn (`k − r · (s.x, 0)`) zum Rand
 * an der Kante zum Nachbarn links bzw. rechts (`k − r · (0, s.y)`); dazwischen buchtet er zum Eck hin aus
 */
export function filletArc(f: Fillet, n = 6): [number, number][] {
  const [ox, oy] = filletCentre(f);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (Math.PI / 2) * (i / n);
    return [ox + f.r * f.s[0] * Math.sin(t), oy + f.r * f.s[1] * Math.cos(t)];
  });
}

/**
 * Abstand des Punkts (u, v) im Feld (0 … 1, von links hinten) zum nächsten Rand: zu den Nachbarfeldern, die kein Boden
 * sind (gerade: bis zur Kante, schräg: bis zum Eck), und zu den gefüllten Ecken des Felds (`fs`, Lagen relativ zum Feld).
 * Höchstens 1: weiter weg zählt nicht. Gleich an der Kante zweier Böden, egal von welchem Feld aus gerechnet
 */
export function shoreDistance(u: number, v: number, open: Around['open'], fs: readonly Fillet[] = []): number {
  let d = 1;
  if (!open(-1, 0)) d = Math.min(d, u);
  if (!open(1, 0)) d = Math.min(d, 1 - u);
  if (!open(0, -1)) d = Math.min(d, v);
  if (!open(0, 1)) d = Math.min(d, 1 - v);
  for (const [sx, sy] of SIGNS) {
    if (open(sx, sy)) continue;
    const cx = sx > 0 ? 1 : 0;
    const cy = sy > 0 ? 1 : 0;
    d = Math.min(d, Math.hypot(u - cx, v - cy));
  }
  for (const f of fs) {
    const [ox, oy] = filletCentre(f);
    const [dx, dy] = [u - ox, v - oy];
    // nur im Viertel zum Eck hin; daneben liegen die Kanten der Rand-Nachbarn näher
    if (dx * f.s[0] < 0 || dy * f.s[1] < 0) continue;
    d = Math.min(d, Math.max(0, f.r - Math.hypot(dx, dy)));
  }
  return Math.max(0, d);
}

/** Lagen gefüllter Ecken relativ zum Feld (x, y), für `shoreDistance` */
export const localFillets = (fs: readonly Fillet[], x: number, y: number): Fillet[] =>
  fs.map((f) => ({ ...f, k: [f.k[0] - x, f.k[1] - y] as const }));
