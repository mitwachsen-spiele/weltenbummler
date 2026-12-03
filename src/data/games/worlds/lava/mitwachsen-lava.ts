// Lava-Welt: Maße, Gegenden, Glutsee mit Insel, Glutfluss, Brücken, Ring des Stapftopfs und freigehaltene Plätze (Plan
// docs/games/lavawelt.md, Aufgabe 1 „Grundriss“, #96). Nur das Welt-Paket der Lava-Welt (src/scripts/games/worlds/lava/)
// liest diese Daten; es wird nachgeladen. Alle Lagen [quer, vom Tor weg] ab der Mündung des Gangs (quer: links negativ),
// wie in der Wolkenwelt. Lava liegt eine Stufe tiefer als der begehbare Krustensaum davor und ist nie begehbar.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { ACTION_GOLD } from '../../mitwachsen';

/** Eine Lage [quer, vom Tor weg] */
export type Spot = readonly [number, number];

/**
 * Eine begehbare Gegend als Kreis: Mitte, Radius, Boden und Höhe der Fläche; `peak`: ein Terrassenberg, Gipfel in der Mitte
 * auf Höhe `peak.h`, je `peak.run` Felder Abstand eine Stufe tiefer, nie unter `h` (Ringe, Stufen höchstens eins)
 */
export type Zone = {
  at: Spot;
  r: number;
  h: number;
  ground: 'basalt' | 'moss' | 'sand';
  peak?: { h: number; run: number };
};
/** Kennung einer Gegend der Lava-Welt (Plan, „Plan von oben“ 1 bis 5) */
export type ZoneId = 'bucht' | 'dampftal' | 'terrassen' | 'saeulen';

/**
 * Kennungen der Basaltbrücken, fest wie die der Regenbogenbrücken (`BRIDGE_IDS` der Wolkenwelt): Spielstand
 * `packs.lava.bruecken` (Aufgabe 4) und Nummer `note` an ihren Feldern; die Stelle hier ist ihre Nummer
 */
export const LAVA_BRIDGE_IDS = ['a', 'b', 'c'] as const;
/** Kennung einer Basaltbrücke */
export type LavaBridgeId = (typeof LAVA_BRIDGE_IDS)[number];
/**
 * Basaltbrücke über Lava: von `from` (Seite zum Bett hin, dort ihr Brückenkopf) nach `to`, `LAVA.wide` Felder breit; auf
 * Lava wird sie Basaltboden auf Höhe des Saums, daneben ein Geländer aus runden Steinknubbeln (fest, nie betretbar)
 */
export type LavaBridge = { id: LavaBridgeId; from: Spot; to: Spot };

/**
 * Die Lava-Welt hinter dem Lavator (Plan von oben): an der Mündung die Bucht, links das Dampftal mit dem Zuhause, in der
 * Mitte der Glutsee mit der Muschelinsel (Brücke A), oben links der Terrassenberg (vier Stufen, Brücke B über den
 * Glutfluss, Landweg hinten herum durchs Dampftal), oben rechts das Säulenfeld (zu Fuß erreichbar, Brücke C über den
 * Fluss ist eine Abkürzung). Der Glutfluss kommt vom Kochtopfberg (hinter der oberen Klippe, nur Bild) im Bogen herunter
 * und endet in einer runden Glutpfütze; er berührt den See nie, so läuft der Ring des Stapftopfs ganz herum, ohne Brücke.
 */
export const LAVA = {
  /** Halbachsen der Fläche (Mitte `ry` hinter der Mündung): etwa 48 × 72 Felder, wie im Entwurf und in Aufgabe 0 gemessen */
  shape: { rx: 24, ry: 36 },
  /** so viele Felder Basaltklippen ringsum (wie die Klippen von Gletschertal und Grotte) */
  margin: 5,
  /** so viele Felder Abstand hält die Lava-Welt vom Felsring, von anderen Gängen und Welten */
  gap: 2,
  /** Höhe des Bodens ringsum und des Krustensaums; die Lava liegt eine Stufe tiefer (0) */
  floor: 1,
  /**
   * Die Gegenden: Bucht an der Mündung (dort hält später der Glutballon, dort beginnt der Zahlenpfad), Dampftal mit dem
   * Zuhause (flach und grün, Moos), Terrassenberg (Gipfel auf Höhe 5: vier Terrassen über dem Boden, je eine Stufe),
   * Säulenfeld (eine Stufe hoch, Sand zwischen den Säulen). Was keine Gegend ist, ist Basaltboden auf Höhe 1
   */
  zones: {
    bucht: { at: [0, 6], r: 9, h: 1, ground: 'basalt' },
    dampftal: { at: [-12, 22], r: 10, h: 1, ground: 'moss' },
    terrassen: { at: [-11, 63], r: 12, h: 1, ground: 'basalt', peak: { h: 5, run: 3 } },
    saeulen: { at: [10, 60], r: 7, h: 2, ground: 'sand' },
  } satisfies Record<ZoneId, Zone>,
  /** Bett im Dampftal (das Zuhause darum baut Aufgabe 2 aus): ringsum bleibt alles in `home` Feldern flach und frei */
  bed: [-13, 22] as Spot,
  home: 8,
  /** Glutsee: Ellipse um `at` (etwa 14 × 12 Felder), in der Mitte die Muschelinsel (Radius `island`, Krustenboden) */
  lake: { at: [4, 38] as Spot, rx: 7, ry: 6, island: 2.6 },
  /**
   * Glutfluss: Feldweg durch diese Punkte, `half` Felder zu jeder Seite der Linie (gut 3 Felder breit); er beginnt hinter
   * der oberen Klippe (Lavafall des Kochtopfbergs) und endet in der Glutpfütze `pool`. In der Klippe liegt er nur in
   * einer Kerbe, die äußeren zwei Reihen der Klippe bleiben geschlossen (die Welt hat kein Loch nach draußen)
   */
  river: {
    path: [
      [2, 80],
      [1, 66],
      [-3, 59],
      [-7, 55],
    ] as readonly Spot[],
    half: 1.6,
    pool: { at: [-8, 54] as Spot, r: 2.6 },
  },
  /** Kochtopfberg: hinter der oberen Klippe, nur Bild (zeichnet Aufgabe 9); hier nur seine Lage */
  berg: [2, 82] as Spot,
  /**
   * Basaltbrücken: A vom Südufer des Sees auf die Insel, B vom Ufer über den Glutfluss hinauf zum Terrassenberg, C vom
   * Terrassenberg über den Fluss ins Säulenfeld (Abkürzung). Blass, aber begehbar, bis ihr Glutstein sie anschaltet
   * (Aufgabe 4: der Glutstein liegt am Brückenkopf auf dem Boden neben dem Geländer, `switchSpot`); die Erreichbarkeit
   * hängt nie am Schalter
   */
  bridges: [
    { id: 'a', from: [4, 30], to: [4, 37] },
    { id: 'b', from: [-1, 53], to: [-7, 60] },
    { id: 'c', from: [-5, 64], to: [5, 64] },
  ] satisfies readonly LavaBridge[],
  /** Breite einer Brücke (Platz für den Gänsemarsch); das Geländer liegt ein Feld außen daneben */
  wide: 3,
  /**
   * Ring des Stapftopfs (Rundfahrt, Aufgabe 7): eine Ellipse um den See außerhalb des Saums, auf Basalt; seine Felder und
   * ihre Nachbarn bleiben frei und eben (`Cell.lane`, `RideId` `'topf'`). `start`: dort beginnt die Runde, beim Dampftal
   */
  lane: { at: [4, 38] as Spot, rx: 10, ry: 9, start: [-6, 38] as Spot },
  /** Platz für den Drehkran (Aufgabe 8) am Ostufer, außerhalb des Rings: `r` Felder ringsum eben und frei, Arm über dem See */
  crane: { at: [17, 38] as Spot, r: 1, arm: 13 },
  /** Halt des Glutballons in der Bucht (Basaltkreis, Aufgabe 6): `r` Felder ringsum eben und frei */
  balloon: { at: [9, 7] as Spot, r: 1 },
  /** Platz des Klangsteins des Tors (zweite Fassung, sobald es die Geschichte gibt) */
  gateStone: [-4, 4] as Spot,
} as const;

/** Platz der Lava-Welt hinter ihrem Tor (`Region.room` der Gegend `lava`): Fläche samt Klippen, Abstand ringsum */
export const LAVA_ROOM = {
  rx: LAVA.shape.rx + LAVA.margin,
  ry: LAVA.shape.ry + LAVA.margin,
  gap: LAVA.gap,
};

/**
 * Farben der Lava-Welt (Plan, „Das Grundbild“ und „Farben und Licht“): Basalt schokobraun statt schwarz, Glut wie Honig
 * nur in Orange und Gelb (`THEME_COLORS.lava`), Glanz in Vanille, nie Rot; die Steinknubbel am Geländer dunkel, ihre
 * Laternen (Aufgabe 4) in Vanille
 */
export const LAVA_COLORS = {
  knob: ['#4a3a32', '#6a5548'] as const,
  shade: '#2e241f',
  /**
   * Laterne oben auf einem Knubbel (Aufgabe 4): aus, solange der Glutstein seiner Brücke schläft (blass, Stein mit
   * etwas Asche-Beige, leuchtet nicht), an in Vanille und Honig mit weichem Schein; nie Rot
   */
  lantern: { off: ['#8c7b6c', '#a8988a'] as const, on: ['#f2c27a', '#ffe9a8'] as const },
  /** Glutstein am Brückenkopf: runder Basalt, oben die Glut wie Honig (schlafend gedämpft, wach hell) */
  ember: { sleep: ['#c98a4a', '#d9a066'] as const, awake: ['#ff7a1a', '#ffd34d'] as const },
  /** Aktionsgold (wie überall im Spiel): Rand am Glutstein, solange seine Brücke aus ist („hier kannst du etwas tun“) */
  gold: ACTION_GOLD,
  /** Lava in See, Fluss und Pfütze: Seiten und Leuchten in Orange, oben Honig aus Gelb und Orange mit Vanille-Glanz */
  glut: { orange: '#ff7a1a', yellow: '#ffd34d', glint: '#ffe9a8' },
};
