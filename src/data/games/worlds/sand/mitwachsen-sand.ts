// Wüstenwelt „Sandwelt“: Maße und Raum (Plan docs/games/wuestenwelt.md, Aufgabe 0 „Schalter, Raum und Messung“, #217).
// Was hier steht, legt nur den Platz fest, den die Wüste auf der gemeinsamen Karte belegt (`SAND_ROOM`, gleich
// `SAND_REGION.room` in src/data/games/mitwachsen-sand.ts): die Fläche der Wüste mit Oase und Pyramide, die Sandberge
// als Rand und die freie Stelle für das spätere Innere der Pyramide (Stufe 2, eigenes Gebiet hinter einem Port,
// Einzelheiten später). Den Grundriss (`sandPlan`) baut Aufgabe 2, den Rand Aufgabe 2b; bis dahin liest nur der Test
// diese Zahlen. Alle Lagen [quer, nach Norden] relativ zur Mitte des Raums (quer: links negativ; das Tor liegt im
// Süden, bei negativen Werten).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

/** Eine Lage [quer, nach Norden] relativ zur Mitte des Raums */
export type Spot = readonly [number, number];
/** Ein Rechteck aus Feldern, Grenzen eingeschlossen */
export type Block = { x0: number; y0: number; x1: number; y1: number };

/**
 * Die Wüste hinter dem Sandtor (Entwurf „Wüstenwelt öffnen“, Abschnitt „Größe und Lage“): eine Fläche von etwa 32 × 40
 * Felder Halbachsen (zwischen Lava 29 × 36 und Wald 35 × 36), die Oase im Süden nah an der Mündung, die Pyramide im
 * Norden gegenüber, halb in den Sandbergen. Ringsum hohe, runde Sandberge (im Norden bis 6 Felder, im Süden 4, an den
 * Seiten 5). Hinter der Pyramide und den Sandbergen liegt die freie Stelle für das Innere (`inner`).
 */
export const SAND = {
  /** Mitte der Fläche der Wüste (Oase im Süden, Pyramide im Norden) */
  centre: [0, -50] as Spot,
  /** Halbachsen der Fläche (ohne Rand) */
  shape: { rx: 32, ry: 40 },
  /** Sandberge ringsum außerhalb der Fläche: im Norden höher und breiter als im Süden (Entwurf: 3 bis 6 Blöcke) */
  rim: { north: 6, south: 4, side: 5 },
  /**
   * Die Pyramide, 24 × 24 Felder (Stufe 1, nicht begehbar außer der Türnische), relativ zum Nordrand der Fläche an der
   * Mittellinie: im Norden gegenüber dem Tor, die vordere Hälfte (13 Reihen bis zum Nordrand) frei auf der Fläche, die hintere (11) in den
   * Sandbergen. Gegenüber der Wüste ohne Pyramide wächst die Welt dadurch um `north` Reihen nach Norden (Entscheidung:
   * 10 bis 12)
   */
  pyramid: { x0: -12, y0: -12, x1: 11, y1: 11 },
  /** so viele Reihen wächst die Welt der Pyramide wegen nach Norden (Sandberge hinter ihr eingeschlossen) */
  north: 12,
  /**
   * Freie Stelle für das Innere der Pyramide (Stufe 2, #217 „Nicht in diesem Issue“): ein eigenes Gebiet hinter einem
   * Port an der Pyramidentür, im Raum der Wüste, aber getrennt von ihr durch Sandberge. 72 × 55 = 3 960 Felder, so viel
   * wie die drei Karten des Ausblicks samt Wänden (Eingangshalle 30 × 30, Irrgarten 44 × 44, Grabkammer 30 × 36, zusammen
   * 3 916); ihre genaue Form klärt Stufe 2. Bleibt bis dahin frei (mitwachsen-sand-live.test.ts, mit dem Schalter in
   * den Seeds 1, 2, 28 und 367): Sie liegt ganz im Land der Wüste, keine andere Welt liegt dort, und mit allen Paketen
   * des Kindes ist jedes Feld dort dasselbe wie ganz ohne Pakete. Bringt Aufgabe 2 den Grundriss, gilt das auch mit dem
   * Paket der Wüste
   */
  inner: { x0: -36, y0: 13, x1: 35, y1: 67 },
  /** so viele Felder hält die freie Stelle mindestens von der Wüste samt Sandbergen und Pyramide (Test) */
  innerGap: 4,
  /** so viele Felder Abstand hält die Wüste vom Felsring, von anderen Gängen und Welten */
  gap: 2,
} as const;

/**
 * Platz der Wüste auf der gemeinsamen Karte (`Region.room`): Halbachsen der Ellipse um alles, was zur Gegend gehört
 * (Fläche, Sandberge, Pyramide, freie Stelle für das Innere), dazu der Abstand `gap`. Gemessen in Aufgabe 0: ohne das
 * Innere reichten 40 × 55 (die Wüste ohne Pyramide braucht 38 × 46; die Ellipse wächst stärker als die 12 Reihen der
 * Welt, weil sie oben schmal wird); mit ihm 51 × 95, damit Stufe 2 die Welten nicht noch einmal verschiebt (Entwurf,
 * „Teil E“). Vom Vater bestätigt am 20.12.2026 (#217): Die Wüste wird nicht kleiner, die freie Stelle bleibt
 */
export const SAND_ROOM = { rx: 51, ry: 95, gap: SAND.gap } as const;

/** Liegt (x, y) in der Ellipse mit den Halbachsen `rx` × `ry` um `centre`? */
const inEllipse = ([cx, cy]: Spot, rx: number, ry: number, x: number, y: number) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

/** Liegt (x, y) im Rechteck `b`, um `grow` Felder vergrößert? */
export const inBlock = (b: Block, x: number, y: number, grow = 0) =>
  x >= b.x0 - grow && x <= b.x1 + grow && y >= b.y0 - grow && y <= b.y1 + grow;

/** Pyramide in Lagen des Raums (`SAND.pyramid` gilt relativ zum Nordrand der Fläche, an der Mittellinie) */
export const pyramidBlock = (): Block => {
  const north = SAND.centre[1] + SAND.shape.ry;
  const { x0, y0, x1, y1 } = SAND.pyramid;
  return { x0, x1, y0: north + y0, y1: north + y1 };
};

/**
 * Gehört (x, y) zur Wüste samt Sandbergen, um `grow` Felder vergrößert? Die Fläche als Ellipse mit Rand (im Norden
 * `rim.north`, im Süden `rim.south`, an den Seiten `rim.side`), dazu die Pyramide mit ihren Sandbergen ringsum
 */
export function inDesert(x: number, y: number, grow = 0): boolean {
  const { centre, shape, rim } = SAND;
  const north = y > centre[1];
  if (inEllipse(centre, shape.rx + rim.side + grow, shape.ry + (north ? rim.north : rim.south) + grow, x, y))
    return true;
  return inBlock(pyramidBlock(), x, y, rim.north + grow);
}

/** Liegt (x, y) im Raum der Wüste (`SAND_ROOM` ohne Abstand)? */
export const inSandRoom = (x: number, y: number) => inEllipse([0, 0], SAND_ROOM.rx, SAND_ROOM.ry, x, y);
