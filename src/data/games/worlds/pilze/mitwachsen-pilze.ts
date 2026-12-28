// Pilzwald: Maße und Raum (Plan docs/games/pilzwelt.md, PZ0 „Platz und Schalter“, #298). Was hier steht, legt nur den
// Platz fest, den der Pilzwald auf der gemeinsamen Karte belegt (`PILZE_ROOM`, gleich `PILZE_REGION.room` in
// src/data/games/mitwachsen-pilze.ts): die Fläche mit Ringweg, Weltenpilz und Tauteich, der Pilzwall mit Moosbank als
// Rand. Keine freie Fläche: Der Geheimort Lichternetz (X7) liegt an der Stelle weit weg (`FERNE`), nicht im Raum der
// Welt. Den Grundriss (`pilzPlan`) baut PZ1, den Pilzwall PZ2; bis dahin lesen nur die Tests diese Zahlen. Alle Lagen
// [quer, nach Norden] relativ zur Mitte des Raums (quer: links negativ; das Tor liegt im Süden, bei negativen Werten).
// Muster: der Raum der Wasserwelt (src/data/games/worlds/wasser/mitwachsen-wasser.ts, `WASSER.plain`); eigene kleine
// Helfer, weil Pakete einander nicht importieren (`world-packs-stay-apart`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

/** Eine Lage [quer, nach Norden] relativ zur Mitte des Raums */
export type Spot = readonly [number, number];

/**
 * Der Pilzwald hinter dem Pilztor (Konzept „Pilzwelt öffnen“, Teil B „Größe“): begehbar etwa so viel wie die Wüste
 * (3 000 bis 3 500 Felder), der Tauteich kommt dazu. Eine Ellipse 32 × 37 (Halbachsen) hat 3 720 Felder; der Tauteich
 * (geplant 11 × 8, knapp 280 Felder, nicht begehbar) geht davon ab, es bleiben gut 3 440. Ringsum der Pilzwall:
 * Riesenpilze Stiel an Stiel, davor eine niedrige Moosbank (PZ2), im Norden tiefer, weil dort die Hüte überlappen.
 */
export const PILZE = {
  /** Mitte der Fläche (Pilzbett im Süden an der Mündung, der Weltenpilz in der Mitte) */
  centre: [0, -1] as Spot,
  /** Halbachsen der Fläche (ohne Rand) */
  shape: { rx: 32, ry: 37 },
  /** Pilzwall mit Moosbank außerhalb der Fläche: im Norden tiefer, im Süden am Tor schmal */
  rim: { north: 5, south: 3, side: 4 },
  /** Tauteich (Konzept Nr. 6), geplante Halbachsen; wo er liegt, legt PZ1 fest. Nicht begehbar */
  pond: { rx: 11, ry: 8 },
  /** so viele Felder Abstand hält der Pilzwald vom Felsring, von anderen Gängen und Welten */
  gap: 2,
} as const;

/**
 * Der Raum des Pilzwalds (`Region.room` der Gegend `pilze`): Fläche und Pilzwall, Halbachsen 37 × 42, Abstand 2 (Test
 * hält ihn gleich `PILZE_REGION.room`)
 */
export const PILZE_ROOM = { rx: 37, ry: 42, gap: PILZE.gap } as const;

/** Liegt (x, y) in der Ellipse mit den Halbachsen `rx` × `ry` um `centre`? */
const inEllipse = ([cx, cy]: Spot, rx: number, ry: number, x: number, y: number) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

/** Liegt (x, y) auf dem Pilzwald samt Pilzwall, um `grow` Felder vergrößert? */
export function inPilzwald(x: number, y: number, grow = 0): boolean {
  const { centre, shape, rim } = PILZE;
  const north = y > centre[1];
  return inEllipse(centre, shape.rx + rim.side + grow, shape.ry + (north ? rim.north : rim.south) + grow, x, y);
}

/** Liegt (x, y) im Raum des Pilzwalds (ohne Abstand)? */
export const inPilzeRoom = (x: number, y: number) => inEllipse([0, 0], PILZE_ROOM.rx, PILZE_ROOM.ry, x, y);
