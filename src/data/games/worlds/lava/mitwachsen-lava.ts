// Lava-Welt: Maße, Gegenden, Glutsee mit Insel, Glutfluss, Brücken, Ring des Stapftopfs und freigehaltene Plätze (Plan
// docs/games/lavawelt.md, Aufgabe 1 „Grundriss“, #96). Nur das Welt-Paket der Lava-Welt (src/scripts/games/worlds/lava/)
// liest diese Daten; es wird nachgeladen. Alle Lagen [quer, vom Tor weg] ab der Mündung des Gangs (quer: links negativ),
// wie in der Wolkenwelt. Lava liegt eine Stufe tiefer als der begehbare Krustensaum davor und ist nie begehbar.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { ACTION_GOLD } from '../../mitwachsen';
import type { LavaSpeciesId } from '../../mitwachsen-lava';

/** Eine Lage [quer, vom Tor weg] */
export type Spot = readonly [number, number];

/** Lieblingsort einer Art (`LAVA.animals`): Platz und, wenn es eins gibt, das Ding, an dem sie wohnt */
export type LavaHaunt = {
  species: LavaSpeciesId;
  at: Spot;
  near?: 'warmspring' | 'stonebowl' | 'lavamud' | 'glutbaum';
};

/**
 * Eine begehbare Gegend als Kreis: Mitte, Radius, Boden und Höhe der Fläche; `peak`: ein Terrassenberg, Gipfel in der Mitte
 * auf Höhe `peak.h`, je `peak.run` Felder Abstand eine Stufe tiefer, nie unter `h` (Ringe, Stufen höchstens eins)
 */
export type Zone = {
  at: Spot;
  r: number;
  h: number;
  ground: 'basalt' | 'ochre' | 'sand';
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
  /**
   * Halbachsen der Fläche (Mitte `ry` hinter der Mündung): etwa 58 × 180 Felder, dreimal so viel Boden wie vorher (Aufgabe
   * 15, #96: „Die Lava-Welt soll größer werden“; vorher 24 × 36 Halbachsen wie im Entwurf und in Aufgabe 0 gemessen).
   * Schmal und tief statt breit: Hinter den Toren ist nach außen Platz, zur Seite stehen die Nachbarwelten; so rückt die
   * Grotte selten (gemessen, docs/games/lavawelt.md)
   */
  shape: { rx: 29, ry: 90 },
  /** so viele Felder Basaltklippen ringsum (wie die Klippen von Gletschertal und Grotte) */
  margin: 5,
  /** so viele Felder Abstand hält die Lava-Welt vom Felsring, von anderen Gängen und Welten */
  gap: 2,
  /** Höhe des Bodens ringsum und des Krustensaums; die Lava liegt eine Stufe tiefer (0) */
  floor: 1,
  /**
   * Die Gegenden: Bucht an der Mündung (dort hält der Glutballon, an ihrem Rand beginnt der Zahlenpfad), Dampftal mit dem
   * Zuhause (flach, dunkles Bernstein ohne grüne Polster, am Rand gemischt mit dem Basalt ringsum, #125), Terrassenberg
   * (Gipfel auf Höhe 5: vier Terrassen über dem Boden, je eine Stufe), Säulenfeld (eine Stufe hoch, Basalt wie ringsum:
   * Farbkonzept „Schoko und Honig“ ohne Sand, #125). Was keine Gegend ist, ist Basaltboden auf Höhe 1
   */
  zones: {
    bucht: { at: [7, 10], r: 5, h: 1, ground: 'basalt' },
    dampftal: { at: [-4, 26], r: 19, h: 1, ground: 'ochre' },
    terrassen: { at: [-16, 72], r: 13, h: 1, ground: 'basalt', peak: { h: 5, run: 3 } },
    saeulen: { at: [12, 103], r: 10, h: 2, ground: 'basalt' },
  } satisfies Record<ZoneId, Zone>,
  /**
   * Bett am vorderen Ende des Dampftals, gleich hinter der Mündung (Aufgabe 15, #96: vorher bei (−13, 22), 33 Schritte
   * von der Mündung; jetzt 7, so nah es geht: Wiese und Säulendach brauchen ringsum `home` Felder Boden, und die Fläche
   * ist an der Mündung schmal). Das Zuhause darum baut Aufgabe 2 aus, ringsum bleibt alles in `home` Feldern flach und
   * frei: so weit wie die Wiese (`HOMES.lava.meadow` + 0,5, `homeGround`). See und Sehenswürdigkeiten liegen weiter
   * hinten, Glitzi führt hin
   */
  bed: [0, 8] as Spot,
  home: 6.5,
  /**
   * Glutsee: Ellipse um `at` (etwa 14 × 12 Felder), in der Mitte die Muschelinsel (Radius `island`, Krustenboden). Er blieb
   * mit Aufgabe 15 so groß: Eine Runde des Stapftopfs auf dem Ring darum dauert schon 39 s, ein größerer Ring über 45 s
   */
  lake: { at: [6, 56] as Spot, rx: 7, ry: 6, island: 2.6 },
  /**
   * Glutfluss: Feldweg durch diese Punkte, `half` Felder zu jeder Seite der Linie (gut 3 Felder breit); er beginnt hinter
   * der oberen Klippe (Lavafall des Kochtopfbergs), schlängelt sich durch die hintere Welt am Säulenfeld vorbei und am
   * Terrassenberg entlang herunter und endet in der Glutpfütze `pool`. In der Klippe liegt er nur in
   * einer Kerbe, die äußeren zwei Reihen der Klippe bleiben geschlossen (die Welt hat kein Loch nach draußen)
   */
  river: {
    path: [
      [2, 188],
      [4, 168],
      [10, 152],
      [6, 138],
      [0, 124],
      [-4, 108],
      [-7, 96],
      [1, 88],
      [1, 74],
      [-3, 69],
    ] as readonly Spot[],
    half: 1.6,
    pool: { at: [-4, 68] as Spot, r: 3.2 },
  },
  /**
   * Glutteiche (Aufgabe 15, #96: die größere Welt bekommt mehr vom Gleichen): drei kleine runde Teiche ohne Insel in den
   * weiten Ebenen rechts zwischen See und Säulenfeld und zweimal hinten links, je mit Krustensaum wie See und Fluss; nur zum Ansehen
   */
  ponds: [
    { at: [18, 80] as Spot, r: 3.4 },
    { at: [-18, 130] as Spot, r: 3.4 },
    { at: [-12, 158] as Spot, r: 3.4 },
  ],
  /** Kochtopfberg: hinter der oberen Klippe, nur Bild (zeichnet Aufgabe 9); hier nur seine Lage */
  berg: [2, 188] as Spot,
  /**
   * Basaltbrücken: A vom Südufer des Sees auf die Insel, B vom Ufer über den Glutfluss hinauf zum Terrassenberg, C vom
   * Terrassenberg über den Fluss ins Säulenfeld (Abkürzung). Blass, aber begehbar, bis ihr Glutstein sie anschaltet
   * (Aufgabe 4: der Glutstein liegt am Brückenkopf auf dem Boden neben dem Geländer, `switchSpot`); die Erreichbarkeit
   * hängt nie am Schalter
   */
  bridges: [
    { id: 'a', from: [6, 48], to: [6, 55] },
    { id: 'b', from: [7, 80], to: [-6, 80] },
    { id: 'c', from: [-10, 82], to: [5, 97] },
  ] satisfies readonly LavaBridge[],
  /** Breite einer Brücke (Platz für den Gänsemarsch); das Geländer liegt ein Feld außen daneben */
  wide: 3,
  /**
   * Ring des Stapftopfs (Rundfahrt, Aufgabe 7): eine Ellipse um den See außerhalb des Saums, auf Basalt; seine Felder und
   * ihre Nachbarn bleiben frei und eben (`Cell.lane`, `RideId` `'topf'`). `start`: dort beginnt die Runde, beim Dampftal
   */
  lane: { at: [6, 56] as Spot, rx: 10, ry: 9, start: [-4, 56] as Spot },
  /**
   * Der Stapftopf (Aufgabe 7): Halt auf einem Basaltkreis `halt` gleich westlich neben dem Anfang des Rings (beim
   * Dampftal), daneben drei Zahlensteine `stones` 1 bis 3 in einer Reihe (dunkler Basalt, begehbar: so viele Runden).
   * Höhepunkte unterwegs `marks` 1 bis 3, je das Feld des Rings am nächsten bei der Lage: 1 am Südwestufer (eine große
   * Blase steigt im See bei `bubble`), 2 am Ostufer (Geysire, Aufgabe 9), 3 am Nordufer mit Blick zum Kochtopfberg, der
   * an seiner Klippe `answer` zurückpustet
   */
  topf: {
    halt: [-5, 56] as Spot,
    stones: [
      [-7, 54],
      [-7, 56],
      [-7, 58],
    ] as readonly Spot[],
    marks: [
      [-1, 49],
      [16, 56],
      [6, 65],
    ] as readonly Spot[],
    bubble: [2, 52] as Spot,
    answer: [2, 181] as Spot,
  },
  /**
   * Drehkran (Aufgabe 8) am Ostufer, außerhalb des Rings: `r` Felder ringsum eben und frei. Mast bei `at`, sein Halt
   * (Basaltkreis) `halt` gleich davor zum See hin. Der Arm reicht `arm` Felder weit bis über die Mitte des Sees; auf der
   * Runde zieht er sich hinter dem Mast bis auf `back` Felder ein (Radius `back` + (`arm` − `back`) · (1 + cos Winkel) / 2,
   * Winkel 0 zum See), so bleibt der Topf über der Lava-Welt und nie über den Klippen
   */
  crane: { at: [20, 56] as Spot, r: 1, arm: 14, back: 5, halt: [19, 56] as Spot },
  /** Halt des Glutballons in der Bucht (Basaltkreis, Aufgabe 6): `r` Felder ringsum eben und frei, rechts neben dem Zuhause */
  balloon: { at: [8, 11] as Spot, r: 1 },
  /** Platz des Klangsteins des Tors (zweite Fassung, sobald es die Geschichte gibt): rechts der Mündung, fern vom Zuhause */
  gateStone: [5, 3] as Spot,
  /**
   * Zuhause im Dampftal (Aufgabe 2), Lagen relativ zum Bett im Raster der Karte wie `HOMES` (dort Futterkrippe, Steinschale
   * und Säulendach): Kürbisbeet links hinten am Rand der Wiese (`patch`, vier Kürbisse), Warmquelle rechts neben dem
   * Säulendach (`spring`), Pünktchens warmer Stein links neben dem Bett (`warm`, der Platz des Gasts; rechts liegt Glitzis
   * Kissen, `GUEST` der Wolkenwelt). Alles bleibt in `home` Feldern vom Bett, wo der Grundriss eben und frei ist (seit
   * Aufgabe 15 Beet und Quelle je ein Feld näher am Bett: Das Zuhause liegt gleich an der schmalen Mündung)
   */
  yard: {
    patch: [
      [-6, -2],
      [-5, -2],
      [-6, -1],
      [-5, -1],
    ] as readonly Spot[],
    spring: [5, -3] as Spot,
    warm: [-3, -1] as Spot,
  },
  /**
   * Wetter und Licht (Aufgabe 9): drei Geysirsteine mit den Ziffern 1, 2, 3 am Rand des Dampftals, außerhalb des
   * Zuhauses (in der Dampfzeit pusten sie nacheinander große weiße Wolken, Hineinlaufen lässt einen pusten); fünf
   * Glutbäume vom Glutsee zum Bett (abends gehen sie einer nach dem anderen an, die Reihenfolge der Liste: wie Laternen
   * heim; seit Aufgabe 15 liegt das Bett gleich an der Mündung, darum nicht mehr von der Bucht aus); ein
   * Blubberschlamm im Säulenfeld. Alles fest, auf ebenem Boden, nie im Ring des Stapftopfs
   */
  geysers: [
    [-14, 30],
    [-10, 34],
    [-5, 37],
  ] as readonly Spot[],
  trees: [
    [-2, 47],
    [-5, 40],
    [-6, 33],
    [-6, 25],
    [-4, 17],
  ] as readonly Spot[],
  /** Der große Glutbaum oben auf dem Terrassenberg, gleich neben dem Gipfel (Aufgabe 3): dort wohnen Kleiner Panda und Glutküken */
  nest: [-17, 73] as Spot,
  mud: [16, 108] as Spot,
  /**
   * Basaltbrocken (#125 Aufgabe 1, Ufer C): einzelne fest gesetzte Brocken am Ufer der Orte, je am freien Boden gleich
   * hinter dem Krustensaum am nächsten bei der Lage (`boulderSpot`): an der Glutpfütze und an den drei Glutteichen. Der
   * Saum selbst bleibt geschlossen; am Glutsee liegt der Ring des Stapftopfs gleich hinter dem Saum, dort keiner
   */
  boulders: [
    [-9, 66],
    [23, 82],
    [14, 76],
    [-23, 128],
    [-14, 134],
    [-7, 160],
  ] as readonly Spot[],
  /**
   * Spielorte (Aufgabe 10, Entwurf Teil G „Feine Dinge“), alle vom ersten Besuch an, alle Sehenswürdigkeiten, zu denen
   * Glitzi führt. `numpath`: neun runde, dunkle Zahlensteine 1 bis 9 vom Rand der Bucht rechts am Zuhause vorbei zum
   * Glutsee (flach, begehbar; die Ziffer leuchtet beim Betreten in Vanille). `organ`: die Säulenorgel im Säulenfeld, fünf Basaltsäulen als Treppe
   * `steps` (je eine Stufe über dem Sand) in einer Reihe quer ab `at`, davor und dahinter feste Orgelpfeifen (so trennt
   * keine Stufe über eins zwei begehbare Felder). `slide`: Wegpunkte der Obsidianrutsche vom obersten Terrassenrand hinab
   * bis an den Rand des Dampftals (nie bergauf). `kuller`: Kullerglut, kleine runde warme Steine in zwei Grüppchen im
   * Säulenfeld (begehbar, kullern beim Hineinlaufen zwei Felder zur Seite). `cairns`: das Steinmännchen und Platz für zwei
   * weitere Türme auf der obersten Terrasse (fest; jedes Hineinlaufen setzt einen Stein obendrauf, bis zu drei)
   */
  play: {
    numpath: [
      [7, 14],
      [7, 15],
      [7, 16],
      [7, 17],
      [6, 18],
      [6, 19],
      [6, 20],
      [5, 21],
      [5, 22],
    ] as readonly Spot[],
    organ: { at: [11, 105] as Spot, steps: [1, 2, 3, 2, 1] as readonly number[] },
    slide: [
      [-16, 70],
      [-19, 67],
      [-21, 62],
      [-19, 52],
      [-15, 44],
    ] as readonly Spot[],
    kuller: [
      [8, 101],
      [9, 102],
      [8, 103],
      [17, 101],
      [18, 102],
      [17, 103],
    ] as readonly Spot[],
    cairns: [
      [-14, 74],
      [-18, 74],
      [-14, 70],
    ] as readonly Spot[],
  },
  /**
   * Lieblingsorte der acht Tiere (Aufgabe 3, Entwurf Teil C): Das erste Tier jeder Art wohnt dort, die anderen drei verteilt
   * der Seed über die ganze Welt (`spawnsOf` in worlds/lava/mitwachsen-lava-tiere.ts). `at` ist der Platz [quer, vom Tor
   * weg]; mit `near` zählt das Ding dieser Art, das dem Platz am nächsten liegt, und dort der nächste freie Wohnplatz.
   * Wasserschwein an der Warmquelle und Badeäffchen an der Steinschale (die warmen Becken im Dampftal), Glutschnecke und
   * Kiwi auf der Muschelinsel (Brücke A), Kleiner Panda und Glutküken am großen Glutbaum oben auf dem Terrassenberg
   * (`nest`; Belohnung fürs Klettern), Gürteltier zwischen den Säulen, Langhals-Dino am Blubberschlamm im Säulenfeld
   */
  animals: [
    { species: 'wasserschwein', at: [0, 8], near: 'warmspring' },
    { species: 'guerteltier', at: [11, 104] },
    { species: 'glutschnecke', at: [5, 56] },
    { species: 'panda', at: [-16, 72], near: 'glutbaum' },
    { species: 'glutkueken', at: [-13, 68], near: 'glutbaum' },
    { species: 'badeaeffchen', at: [0, 8], near: 'stonebowl' },
    { species: 'kiwi', at: [7, 57] },
    { species: 'dino', at: [16, 108], near: 'lavamud' },
  ] satisfies readonly LavaHaunt[],
  /**
   * Fülle am Boden (Aufgabe 18 „Rand sichtbar, Boden lebendig“, worlds/lava/mitwachsen-lava-fill.ts): Was weich leuchtet,
   * steht fest neben den Wegen (`solid`: Glutblumen, Bernsteinsteine, kleine Dampflöcher; bis `count`, je `apart` Felder
   * voneinander, ringsum frei, nie im Streifen von `band` Feldern an den Wegen des Kinds), was flach ist, liegt begehbar
   * darunter (`flat`: Farn, Grasbüschel, Moospolster, Basaltkiesel; ein Anteil `share` der freien Felder, an Wegen und
   * Seeufer `near`-mal so dicht, am Bett `bed`-mal, in weichen Flecken `patch`). Frei bleiben (Radius in Feldern,
   * `keep`): Garten ums Bett, Mündung, Halte und Brückenköpfe, Spielorte und die Dinge von Wetter und Licht,
   * Lieblingsorte der Tiere; nie auf Krustensaum, Lava, Brücke, Ring des Stapftopfs, Moospolster oder einem
   * freigehaltenen Platz
   */
  fill: {
    solid: { count: 150, apart: 4, band: 2, vents: 24 },
    flat: { share: 0.075, near: 2.4, bed: 3.6, patch: 5 },
    keep: { garden: 6.5, mouth: 3, halt: 2.5, head: 2.5, play: 1.5, thing: 1.5, haunt: 1.5 },
  },
} as const;

/**
 * Takt von Wetter und Licht der Lava-Welt (Aufgabe 9), in ms des Bilds: Die Geysire pusten in der Dampfzeit alle
 * `geyser` ms nacheinander (eins, zwei, drei, je `step` ms später), eine Wolke wächst `puff` ms lang und steigt; der
 * Kochtopfberg pustet am Tag alle 30 bis 40 s einen Dampfring (`ring`: Abstand und Streuung), am Abend langsamer
 * (`evening`-fach), nachts nie; ein Ring steigt `rise` ms lang. Blasen im Glutsee kommen je Stelle alle `bubble` ms
 * (plus Streuung), im Blubberschlamm alle `mud` ms; Glutbäume gehen am Abend je `tree` ms nacheinander an
 */
export const LAVA_TIMES = {
  geyser: 9000,
  step: 1500,
  puff: 4000,
  ring: [30_000, 10_000] as const,
  evening: 1.5,
  rise: 6000,
  bubble: [7000, 3000] as const,
  mud: 2600,
  tree: 900,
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
  /**
   * Glutstein am Brückenkopf: runder Basalt, oben die Glut wie Honig (schlafend gedämpft, wach hell). Wach in den Farben
   * der Block-Lava (#125: tiefes Orange des äußeren Rings, heller Fleck des Honigrings), nie Rot; gleich gehalten durch
   * den Test
   */
  ember: { sleep: ['#c98a4a', '#d9a066'] as const, awake: ['#f7942c', '#ffd35e'] as const },
  /** Aktionsgold (wie überall im Spiel): Rand am Glutstein, solange seine Brücke aus ist („hier kannst du etwas tun“) */
  gold: ACTION_GOLD,
  /**
   * Lava der Lava-Dinge (Mulde und Lavafall des Kochtopfbergs, Blasen): dieselben Farben wie die Ringe der Block-Lava am
   * Boden (#125, `GLUT_DAY` in src/scripts/games/mitwachsen-glut-block.ts: außen tiefes Orange, Honig, Herz in Vanille),
   * so sieht jede Lava gleich aus; gleich gehalten durch den Test
   */
  glut: { orange: '#f7942c', yellow: '#ffbf3c', glint: '#ffdf86' },
  /**
   * Herdplatten-Nacht (Aufgabe 9): So dunkel wird die Lava zur Bettzeit und nachts, tiefer Bernstein wie eine
   * ausgeschaltete Herdplatte, nie Rot und nie Schwarz; wie die Ringe der Block-Lava (`GLUT_NIGHT`)
   */
  cool: { orange: '#c46c14', yellow: '#d8952c', glint: '#e8b458' },
  /** Dampf: Wolken, Ringe und Blasenhauch immer weiß (der Bernsteinabend tönt das ganze Bild, nicht den Dampf) */
  steam: { white: '#ffffff', shade: '#e8eef4' },
  /** Kochtopfberg: Basalt schokobraun, Moospolster in Oliv, die Mulde oben glimmt wie unter einem Topfdeckel */
  berg: { side: '#5a4336', top: '#6e5444', moss: '#7d8a3a' },
  /** Geysirstein: heller runder Stein, dunkles Loch, Ziffer in Vanille (nie Orange) */
  geysir: { side: '#8a7666', top: '#a8927e', hole: '#3a2d26', digit: '#fff3c4' },
  /** Glutbaum: Stamm dunkel, Krone aus Glut wie eine Laterne: am Tag gedämpft, am Abend hell (keine Flamme) */
  tree: {
    bark: '#4a352a',
    barkTop: '#5c4434',
    crown: '#b06a26',
    crownTop: '#c98234',
    lit: '#ffc24a',
    litTop: '#ffe9a8',
  },
  /** Blubberschlamm: Topf aus Basalt, Schlamm in warmem Braun, Blasen hellbraun */
  mud: { rim: '#5a4336', rimTop: '#6e5444', mud: '#7a5638', bubble: '#a37a52' },
  /** Bernsteinabend: das warme Licht über der Lava-Welt am Abend (RGB), statt des goldenen Abends */
  amber: [255, 176, 64] as const,
  /** Basaltkreis am Halt des Stapftopfs und Zahlensteine (dunkel, nie glühend; die Ziffer in Vanille) */
  stop: ['#3e302a', '#5a4840'] as const,
  digit: '#ffe9a8',
  /**
   * Zuhause im Dampftal (Aufgabe 2): Basalt von Futterkrippe, Steinschale, Warmquelle und Säulendach (Seite, oben, dunkle
   * Fuge), warme Vulkanerde im Kürbisbeet, runde orange Kürbisse mit grünem Stiel und Blatt, lauwarmes Wasser (Dampf
   * weiß aus `steam`), Pünktchens warmer Stein (dunkel, oben ein gedämpft warmer Fleck, er glüht nie offen)
   */
  basalt: ['#55443a', '#6e5a4c'] as const,
  seam: '#3a2e28',
  soil: ['#5c4030', '#73523c'] as const,
  pumpkin: ['#e9822a', '#f7a144'] as const,
  stalk: ['#4f7a2e', '#6a9a3c'] as const,
  water: ['#5fb4dc', '#8fd0ec'] as const,
  warm: ['#5e4a3e', '#b9824a'] as const,
  shine: '#ffe9c2',
  /**
   * Spielorte (Aufgabe 10): Zahlenstein dunkel, die Ziffer gedämpft und beim Betreten hell in Vanille (nie Orange);
   * Basaltsäulen der Orgel (Seite, oben) mit hellem Klangring; Obsidian der Rutsche dunkel mit Glanz in Vanille; Kullerglut
   * rund, warmer Stein mit gedämpft glimmendem Kern (glüht nie offen); Steinmännchen aus runden grauen Basaltkieseln
   */
  numstone: ['#3e302a', '#54443a'] as const,
  numdim: '#b7a17a',
  numlit: '#fff3c4',
  column: ['#4a3a32', '#62503f'] as const,
  ring: '#d9c7a0',
  obsidian: ['#2a2230', '#3a3242'] as const,
  gloss: '#ffe9c2',
  kuller: ['#6e5444', '#8a6a52'] as const,
  core: '#e8a54a',
  pebble: ['#7d6e64', '#978677'] as const,
  /**
   * Fülle am Boden (Aufgabe 18): Glutblumen mit Kelchen in Bernstein und Honig (weicher Schein, nie Rot, keine Flamme),
   * Bernsteinsteine (dunkler runder Basalt, darin ein Bernstein mit sanftem Leuchten von innen), Dampflöcher (heller
   * Steinring, dunkles Loch, Dampf weiß aus `steam`); flach und ohne Leuchten: Farn in Oliv, Grasbüschel in warmem Gelb,
   * Moospolster in Oliv mit Honigtupfen, Basaltkiesel (`pebble`)
   */
  fill: {
    stem: ['#4f6a2a', '#62803a'] as const,
    cup: ['#f0a640', '#ffd27a'] as const,
    heart: '#fff1c4',
    amber: ['#e8a54a', '#ffd27a'] as const,
    vent: ['#6e5e52', '#8a786a'] as const,
    hole: '#3a2d26',
    fern: ['#5f7a2e', '#7d9a3c'] as const,
    grass: ['#b99a3a', '#d8bc56'] as const,
    moss: ['#6f7d34', '#8e9c44'] as const,
    dot: '#e9c46a',
  },
};

/**
 * Das Kachelofen-Bett im Dampftal (Aufgabe 2, `BedFrame` in mitwachsen-yard-look.ts): eine warme Steinbank aus
 * cremefarbenen Kacheln (Muster wie Eisblöcke, grob) statt eines Bettgestells, mit dicker Decke in Bernstein
 */
export const LAVA_BED = ['#e9d6b4', '#f5e8cf', 'eisblock', '#e7a23e', 'bank'] as const;
