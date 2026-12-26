// Wasserwelt: Maße und Raum (Plan docs/games/wasserwelt.md, W0 „Platz und Schalter“, #235). Was hier steht, legt nur
// den Platz fest, den die Wasserwelt auf der gemeinsamen Karte belegt (`WASSER_ROOM`, gleich `WASSER_REGION.room` in
// src/data/games/mitwachsen-wasser.ts): die Fläche mit Strand, See und Insel, das Riff als Rand und die freie Fläche
// für den späteren Teil unter Wasser (eigenes Issue nach der Pyramide, eine Gegend in der Gegend wie die Pyramide von
// innen, #234 P3a). Den Grundriss baut W1, das Riff W2; bis dahin lesen nur die Tests diese Zahlen. Alle Lagen
// [quer, nach Norden] relativ zur Mitte des Raums (quer: links negativ; das Tor liegt im Süden, bei negativen Werten).
// Muster: der Raum der Wüste (src/data/games/worlds/sand/mitwachsen-sand.ts, `SAND_ROOM`); eigene kleine Helfer, weil
// Pakete einander nicht importieren (`world-packs-stay-apart`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

/** Eine Lage [quer, nach Norden] relativ zur Mitte des Raums */
export type Spot = readonly [number, number];
/** Ein Rechteck aus Feldern, Grenzen eingeschlossen */
export type Block = { x0: number; y0: number; x1: number; y1: number };

/**
 * Die Wasserwelt hinter dem Muscheltor (Konzept „Wasserwelt öffnen“, Abschnitt „Größe und Lage“): begehbares Land etwa
 * so viel wie in der Wüste (3 000 bis 3 500 Felder), der See kommt obendrauf, etwa ein Drittel der Fläche ist Wasser.
 * Eine Ellipse 36 × 42 (Halbachsen) hat 4 750 Felder: ein Drittel See (gut 1 580), bleiben etwa 3 170 Land. Ringsum das
 * Riff aus hellen Felsen (W2), im Norden als hohe Klippe mit dem Wasserfall. Hinter der Klippe liegt die freie Fläche
 * für unter Wasser (`inner`).
 */
export const WASSER = {
  /** Mitte der Fläche (Strand und Pfahlhaus im Süden an der Mündung, die Insel weiter im Norden) */
  centre: [0, -28] as Spot,
  /** Halbachsen der Fläche (ohne Rand) */
  shape: { rx: 36, ry: 42 },
  /** Riff außerhalb der Fläche: im Norden die hohe Klippe mit dem Wasserfall, im Süden am Tor schmal */
  rim: { north: 6, south: 3, side: 4 },
  /**
   * Freie Fläche für unter Wasser (Konzept Nr. 13, „schon in W0 freigehalten“): ein eigenes Gebiet hinter einer Tür
   * (dem Tauchsteg an der Nordspitze der Insel), im Raum der Wasserwelt, aber getrennt von ihr durch die Klippe. 64 × 32
   * = 2 048 Felder: Platz für zwei bis drei kleine Räume des Konzepts (etwa Korallengarten 24 × 24 und Muschelfeld
   * 28 × 26 nebeneinander, dazwischen die Senke mit dem Segelboot), gelegt wie die Etagen der Pyramide in ihrer Stelle
   * (#234 P3b); die genaue Form klärt das Issue „Unter Wasser“. Bleibt bis dahin frei (mitwachsen-wasser-live.test.ts):
   * Sie liegt ganz im Land der Wasserwelt, keine andere Welt liegt dort, und mit allen Paketen des Kindes ist jedes Feld
   * dort dasselbe wie ganz ohne Pakete
   */
  inner: { x0: -32, y0: 24, x1: 31, y1: 55 },
  /** so viele Felder hält die freie Fläche mindestens von der Wasserwelt samt Riff (Test) */
  innerGap: 4,
  /** so viele Felder Abstand hält die Wasserwelt vom Felsring, von anderen Gängen und Welten */
  gap: 2,
  /**
   * Der Raum ohne die freie Fläche (die andere Variante der Messung in W0, docs/games/wasserwelt.md): nur Fläche und Riff,
   * Mitte der Fläche dann bei `centre`. Gebaut ist der Raum mit der Fläche (Empfehlung des Konzepts); entscheidet der
   * Vater anders, wird `WASSER_ROOM` dieser Raum und `WASSER.centre` diese Mitte
   */
  plain: { rx: 41, ry: 47, centre: [0, -1] as Spot },
} as const;

/**
 * Der Raum der Wasserwelt (`Region.room` der Gegend `wasser`): Fläche, Riff und freie Fläche für unter Wasser,
 * Halbachsen 48 × 74, Abstand 2 (Test hält ihn gleich `WASSER_REGION.room`)
 */
export const WASSER_ROOM = { rx: 48, ry: 74, gap: WASSER.gap } as const;

/** Liegt (x, y) in der Ellipse mit den Halbachsen `rx` × `ry` um `centre`? */
const inEllipse = ([cx, cy]: Spot, rx: number, ry: number, x: number, y: number) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

/** Liegt (x, y) im Rechteck `b`, um `grow` Felder vergrößert? */
export const inBlock = (b: Block, x: number, y: number, grow = 0) =>
  x >= b.x0 - grow && x <= b.x1 + grow && y >= b.y0 - grow && y <= b.y1 + grow;

/**
 * Liegt (x, y) auf der Wasserwelt samt Riff, um `grow` Felder vergrößert? Die Mitte `centre` (ohne die freie Fläche:
 * `WASSER.plain.centre`)
 */
export function inWasserwelt(x: number, y: number, grow = 0, centre: Spot = WASSER.centre): boolean {
  const { shape, rim } = WASSER;
  const north = y > centre[1];
  return inEllipse(centre, shape.rx + rim.side + grow, shape.ry + (north ? rim.north : rim.south) + grow, x, y);
}

/** Liegt (x, y) im Raum `room` (ohne Abstand; sonst `WASSER_ROOM`)? */
export const inWasserRoom = (x: number, y: number, room: { rx: number; ry: number } = WASSER_ROOM) =>
  inEllipse([0, 0], room.rx, room.ry, x, y);
