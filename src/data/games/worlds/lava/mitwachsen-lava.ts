// Lava-Welt: Maße, Gegenden, Glutsee mit der Insel des Kochtopfbergs, Rundweg, Lava-Rand mit Dampfbank, Ring des
// Stapftopfs und freigehaltene Plätze (Plan docs/games/lavawelt.md, Aufgabe 1 „Grundriss“, #96; seit #125 Aufgabe 2 ein
// runder Krater). Nur das Welt-Paket der Lava-Welt (src/scripts/games/worlds/lava/) liest diese Daten; es wird
// nachgeladen. Alle Lagen [quer, vom Tor weg] ab der Mündung des Gangs (quer: links negativ), wie in der Wolkenwelt. Lava
// liegt eine Stufe tiefer als der begehbare Krustensaum davor und ist nie begehbar.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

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
/**
 * Kennung einer Gegend der Lava-Welt: am Rundweg wie Stücke einer Torte, vorn Bucht und Dampftal mit dem Bett, links der
 * Terrassenberg, rechts das Säulenfeld, hinten der Farnhain (#125 Aufgabe 2)
 */
export type ZoneId = 'bucht' | 'dampftal' | 'terrassen' | 'saeulen' | 'farnhain';

/**
 * Die Lava-Welt hinter dem Lavator (#125 Aufgabe 2, Leitidee B „Runder Krater mit Lava-See in der Mitte“): fast rund, in
 * der Mitte der Glutsee mit der Insel des Kochtopfbergs (von überall zu sehen; ein kurzer Lavafall fällt von ihm in den
 * See), darum der Rundweg aus hellen Basaltplatten (Wege C) und an ihm die Gegenden: vorn die Bucht an der Mündung und
 * das Dampftal mit dem Zuhause, links der Terrassenberg, rechts das Säulenfeld, hinten der Farnhain; jede mit einem hohen
 * Wegzeichen (Wege D). Ringsum ein Rand (Rand A und Wand A als ein Rand): Krustensaum, `margin` − 1 Felder Lava, ganz
 * außen eine feste Dampfbank, hinter der nichts aufgedeckt wird. Es gibt keinen Fluss und keine Brücke mehr: Nichts
 * teilt die Welt, links oder rechts herum ist man bald wieder am Bett. Ankunft über einen kurzen Lava-Damm vom Gang
 */
export const LAVA = {
  /**
   * Halbachsen der Fläche (Mitte `ry` hinter der Mündung): etwa 58 × 94 Felder, fast rund (#125 Aufgabe 2; vorher 29 × 90
   * seit Aufgabe 15, schmal und tief; davor 24 × 36). Breiter darf sie nicht werden, zur Seite stehen die Nachbarwelten
   */
  shape: { rx: 29, ry: 47 },
  /**
   * So viele Felder Rand ringsum außerhalb der Fläche (gezählt wie ein Schritt, auch schräg): `margin` − 1 Felder Lava der
   * Lava-Welt (`region: 'lava'`) und ganz außen die Dampfbank (#125 Aufgabe 2, „Saum, 3 bis 4 Felder Lava, Dampfbank“; der
   * Saum liegt innen auf der Fläche)
   */
  margin: 4,
  /** so viele Felder Abstand hält die Lava-Welt vom Felsring, von anderen Gängen und Welten */
  gap: 2,
  /** Höhe des Bodens ringsum und des Krustensaums; die Lava liegt eine Stufe tiefer (0) */
  floor: 1,
  /**
   * Buchten und Landzungen am Rand (Rand A: „unregelmäßig, nicht mehr glatt“): Die Fläche ist dort um bis zu `bay` ihres
   * Halbmessers kleiner, im Kreis herum `waves`-mal; vorn an der Mündung (bis `calm` Reihen) bleibt sie glatt, dort
   * kommt der Damm an
   */
  coast: { bay: 0.045, waves: 5, calm: 12 },
  /**
   * Die Gegenden: Bucht an der Mündung (dort hält der Glutballon, an ihrem Rand beginnt der Zahlenpfad), Dampftal mit dem
   * Zuhause (flach, dunkles Bernstein ohne grüne Polster, am Rand gemischt mit dem Basalt ringsum, #125), Terrassenberg
   * links am Rundweg (Gipfel auf Höhe 5: vier Terrassen über dem Boden, je eine Stufe; Platz für den Hebekran aus
   * Aufgabe 3), Säulenfeld rechts (eine Stufe hoch, Basalt wie ringsum), Farnhain hinten. Was keine Gegend ist, ist
   * Basaltboden auf Höhe 1
   */
  zones: {
    bucht: { at: [7, 10], r: 5, h: 1, ground: 'basalt' },
    dampftal: { at: [0, 18], r: 14, h: 1, ground: 'ochre' },
    terrassen: { at: [-19, 58], r: 9, h: 1, ground: 'basalt', peak: { h: 5, run: 2 } },
    saeulen: { at: [19, 58], r: 8, h: 2, ground: 'basalt' },
    farnhain: { at: [0, 77], r: 11, h: 1, ground: 'basalt' },
  } satisfies Record<ZoneId, Zone>,
  /**
   * Bett am vorderen Ende des Dampftals, gleich hinter der Mündung: 7 Schritte vom Ende des Damms (#125 Aufgabe 2: höchstens
   * 10). Ringsum bleibt alles in `home` Feldern flach und frei: so weit wie die Wiese (`HOMES.lava.meadow` + 0,5,
   * `homeGround`). Vom Bett aus sieht man den See mit dem Berg
   */
  bed: [0, 8] as Spot,
  home: 6.5,
  /**
   * Glutsee: Ellipse um `at` (etwa 15 × 13 Felder) mitten im Krater, in der Mitte die Insel des Kochtopfbergs (Radius
   * `island`). Zu Fuß kommt niemand hin (keine Brücke, #125): Das Topfboot aus Aufgabe 3 fährt auf dem See
   */
  lake: { at: [0, 50] as Spot, rx: 7.5, ry: 6.5, island: 3.2 },
  /** Kochtopfberg auf der Insel mitten im See (#125 Aufgabe 2: vorher hinter der oberen Klippe, nur Bild) */
  berg: [0, 50] as Spot,
  /**
   * Ring des Stapftopfs (Rundfahrt, Aufgabe 7): eine Ellipse um den See außerhalb des Saums, auf Basalt; seine Felder und
   * ihre Nachbarn bleiben frei und eben (`Cell.lane`, `RideId` `'topf'`) und sind zugleich der Rundweg aus hellen
   * Basaltplatten (`Cell.trail`, #125 Aufgabe 2, Wege C: drei Felder breit). `start`: dort beginnt die Runde, zum Bett hin
   */
  lane: { at: [0, 50] as Spot, rx: 10, ry: 9, start: [0, 41] as Spot },
  /**
   * Der Stapftopf (Aufgabe 7): Halt auf einem Basaltkreis `halt` am Anfang des Rings (zum Bett hin), davor drei
   * Zahlensteine `stones` 1 bis 3 in einer Reihe (dunkler Basalt, begehbar: so viele Runden). Höhepunkte unterwegs `marks`
   * 1 bis 3 in der Reihe der Runde (vom Bett aus erst nach rechts), je das Feld des Rings am nächsten bei der Lage: 1 am
   * Südostufer (eine große Blase steigt im See bei `bubble`), 2 am Nordufer, 3 am Westufer, wo der Kochtopfberg auf
   * seiner Insel `answer` zurückpustet
   */
  topf: {
    halt: [0, 40] as Spot,
    stones: [
      [-2, 38],
      [0, 38],
      [2, 38],
    ] as readonly Spot[],
    marks: [
      [8, 43],
      [0, 59],
      [-10, 50],
    ] as readonly Spot[],
    bubble: [3, 45] as Spot,
    answer: [0, 50] as Spot,
  },
  /**
   * Drehkran (Aufgabe 8) am Ostufer, außerhalb des Rings: `r` Felder ringsum eben und frei. Mast bei `at`, sein Halt
   * (Basaltkreis) `halt` gleich davor zum See hin. Der Arm reicht `arm` Felder weit bis über die Mitte des Sees; auf der
   * Runde zieht er sich hinter dem Mast bis auf `back` Felder ein (Radius `back` + (`arm` − `back`) · (1 + cos Winkel) / 2,
   * Winkel 0 zum See), so bleibt der Topf über der Lava-Welt. Aufgabe 3 macht ihn zum Hebekran auf den Terrassenberg
   */
  crane: { at: [14, 50] as Spot, r: 1, arm: 14, back: 5, halt: [13, 50] as Spot },
  /** Halt des Glutballons in der Bucht (Basaltkreis, Aufgabe 6): `r` Felder ringsum eben und frei, rechts neben dem Zuhause */
  balloon: { at: [8, 11] as Spot, r: 1 },
  /** Platz des Klangsteins des Tors (zweite Fassung, sobald es die Geschichte gibt): rechts der Mündung, fern vom Zuhause */
  gateStone: [5, 3] as Spot,
  /**
   * Zuhause im Dampftal (Aufgabe 2), Lagen relativ zum Bett im Raster der Karte wie `HOMES` (dort Futterkrippe, Steinschale
   * und Säulendach): die stumme Glutpfütze links hinten am Rand der Wiese (`puddle`, 2 × 2 Lava eine Stufe tief, ringsum
   * Krustensaum; darin hüpft ab und zu eine kleine Fontäne, #125 Aufgabe 2, Bett-Tor C statt des Kürbisbeets), zwei
   * Kürbisse links vorn (`patch`: das Futter für die Krippe bleibt), Warmquelle rechts neben dem Säulendach (`spring`),
   * Pünktchens warmer Stein links neben dem Bett (`warm`, der Platz des Gasts; rechts liegt Glitzis Kissen, `GUEST` der
   * Wolkenwelt). Alles bleibt nah am Bett, wo der Grundriss eben und frei ist
   */
  yard: {
    puddle: [
      [-6, -2],
      [-5, -2],
      [-6, -1],
      [-5, -1],
    ] as readonly Spot[],
    patch: [
      [-6, 2],
      [-5, 3],
    ] as readonly Spot[],
    spring: [5, -3] as Spot,
    warm: [-3, -1] as Spot,
  },
  /**
   * Wetter und Licht (Aufgabe 9): drei Geysirsteine mit den Ziffern 1, 2, 3 am Rand des Dampftals, außerhalb des
   * Zuhauses (in der Dampfzeit pusten sie nacheinander große weiße Wolken, Hineinlaufen lässt einen pusten); fünf
   * Glutbäume vom Rundweg am See zum Bett (abends gehen sie einer nach dem anderen an, die Reihenfolge der Liste: wie
   * Laternen heim); ein Blubberschlamm im Säulenfeld. Alles fest, auf ebenem Boden, nie im Ring des Stapftopfs
   */
  geysers: [
    [-11, 16],
    [-12, 21],
    [-10, 26],
  ] as readonly Spot[],
  trees: [
    [-4, 39],
    [-6, 31],
    [-6, 25],
    [-5, 19],
    [-4, 15],
  ] as readonly Spot[],
  /** Der große Glutbaum oben auf dem Terrassenberg, auf dem Gipfel (Aufgabe 3; zugleich sein Wegzeichen) */
  nest: [-19, 58] as Spot,
  mud: [22, 63] as Spot,
  /**
   * Hohe Wegzeichen (#125 Aufgabe 2, Wege D): je Gegend eins, das man von weitem sieht, auch über den Nebel hinweg (im
   * Bild immer gezeichnet): im Dampftal ein hoher Dampfstein mit weißem Wölkchen obenauf, im Säulenfeld die höchste
   * Säule mit einer Spitze in Vanille, im Farnhain ein großer Farn; am Terrassenberg ist es der große Glutbaum (`nest`),
   * in der Mitte der Kochtopfberg. Die Stelle in der Liste ist ihre Art (`note`)
   */
  marks: [
    [9, 28],
    [21, 57],
    [0, 77],
  ] as readonly Spot[],
  /**
   * Basaltbrocken (#125 Aufgabe 1, Ufer C): einzelne fest gesetzte Brocken am Ufer, je am freien Boden gleich hinter dem
   * Krustensaum am nächsten bei der Lage (`boulderSpot`): am Rand der Welt bei den Gegenden. Der Saum selbst bleibt
   * geschlossen; am Glutsee liegt der Rundweg gleich hinter dem Saum, dort keiner
   */
  boulders: [
    [-27, 40],
    [27, 42],
    [-15, 87],
    [15, 87],
    [-22, 24],
    [22, 26],
  ] as readonly Spot[],
  /**
   * Spielorte (Aufgabe 10, Entwurf Teil G „Feine Dinge“), alle vom ersten Besuch an, alle Sehenswürdigkeiten, zu denen
   * Glitzi führt. `numpath`: neun runde, dunkle Zahlensteine 1 bis 9 vom Rand der Bucht rechts am Zuhause vorbei Richtung
   * Glutsee (flach, begehbar; die Ziffer leuchtet beim Betreten in Vanille). `organ`: die Säulenorgel im Säulenfeld, fünf
   * Basaltsäulen als Treppe `steps` (je eine Stufe über dem Boden) in einer Reihe quer ab `at`, davor und dahinter feste
   * Orgelpfeifen (so trennt keine Stufe über eins zwei begehbare Felder). `slide`: Wegpunkte der Obsidianrutsche vom
   * obersten Terrassenrand hinab Richtung Dampftal (nie bergauf). `kuller`: Kullerglut, kleine runde warme Steine in zwei
   * Grüppchen im Säulenfeld (begehbar, kullern beim Hineinlaufen zwei Felder zur Seite). `cairns`: das Steinmännchen und
   * Platz für zwei weitere Türme oben auf dem Terrassenberg (fest; jedes Hineinlaufen setzt einen Stein obendrauf, bis zu drei)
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
    organ: { at: [15, 61] as Spot, steps: [1, 2, 3, 2, 1] as readonly number[] },
    slide: [
      [-19, 57],
      [-21, 48],
      [-17, 39],
      [-10, 31],
    ] as readonly Spot[],
    kuller: [
      [14, 54],
      [15, 55],
      [14, 56],
      [23, 53],
      [24, 54],
      [23, 55],
    ] as readonly Spot[],
    cairns: [
      [-16, 60],
      [-22, 60],
      [-16, 56],
    ] as readonly Spot[],
  },
  /**
   * Lieblingsorte der acht Tiere (Aufgabe 3, Entwurf Teil C): Das erste Tier jeder Art wohnt dort, die anderen drei verteilt
   * der Seed über die ganze Welt (`spawnsOf` in worlds/lava/mitwachsen-lava-tiere.ts). `at` ist der Platz [quer, vom Tor
   * weg]; mit `near` zählt das Ding dieser Art, das dem Platz am nächsten liegt, und dort der nächste freie Wohnplatz.
   * Wasserschwein an der Warmquelle und Badeäffchen an der Steinschale (die warmen Becken im Dampftal), Glutschnecke am
   * Westufer des Sees, Kiwi im Farnhain, Kleiner Panda und Glutküken am großen Glutbaum oben auf dem Terrassenberg
   * (`nest`; Belohnung fürs Klettern), Gürteltier zwischen den Säulen, Langhals-Dino am Blubberschlamm im Säulenfeld.
   * Aufgabe 5 von #125 gibt jedem Wesen sein Lava-Ding
   */
  animals: [
    { species: 'wasserschwein', at: [0, 8], near: 'warmspring' },
    { species: 'guerteltier', at: [19, 59] },
    { species: 'glutschnecke', at: [-13, 55] },
    { species: 'panda', at: [-19, 58], near: 'glutbaum' },
    { species: 'glutkueken', at: [-16, 54], near: 'glutbaum' },
    { species: 'badeaeffchen', at: [0, 8], near: 'stonebowl' },
    { species: 'kiwi', at: [3, 76] },
    { species: 'dino', at: [22, 63], near: 'lavamud' },
  ] satisfies readonly LavaHaunt[],
  /**
   * Fülle am Boden (Aufgabe 18 „Rand sichtbar, Boden lebendig“, worlds/lava/mitwachsen-lava-fill.ts; fällt mit Aufgabe 4
   * von #125 weg): Was weich leuchtet, steht fest neben den Wegen (`solid`: Glutblumen, Bernsteinsteine, kleine
   * Dampflöcher; bis `count`, je `apart` Felder voneinander, ringsum frei, nie im Streifen von `band` Feldern an den Wegen
   * des Kinds), was flach ist, liegt begehbar darunter (`flat`: Farn, Grasbüschel, Moospolster, Basaltkiesel; ein Anteil
   * `share` der freien Felder, an Wegen und Seeufer `near`-mal so dicht, am Bett `bed`-mal, in weichen Flecken `patch`).
   * Frei bleiben (Radius in Feldern, `keep`): Garten ums Bett, Mündung, Halte, Spielorte und die Dinge von Wetter und
   * Licht, Wegzeichen, Lieblingsorte der Tiere; nie auf Krustensaum, Lava, Rundweg, Moospolster oder einem freigehaltenen
   * Platz. Der Krater ist halb so groß wie die Welt davor, darum halb so viele feste Dinge
   */
  fill: {
    solid: { count: 80, apart: 4, band: 2, vents: 12 },
    flat: { share: 0.075, near: 2.4, bed: 3.6, patch: 5 },
    keep: { garden: 6.5, mouth: 3, halt: 2.5, play: 1.5, thing: 1.5, haunt: 1.5 },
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

/** Platz der Lava-Welt hinter ihrem Tor (`Region.room` der Gegend `lava`): Fläche samt Rand, Abstand ringsum */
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
  shade: '#2e241f',
  /** dunkler runder Basalt (Seite, oben): Bernsteinsteine der Fülle */
  knob: ['#4a3a32', '#6a5548'] as const,
  /**
   * Rand und Wege (#125 Aufgabe 2): Dampfbank warmweiß (Seite, oben), nie Grau; Spitze der höchsten Säule in Vanille;
   * Wedel des großen Farns (Stiel, Wedel) in Oliv
   */
  bank: ['#efe5d6', '#fdf9f2'] as const,
  tip: '#fff1c4',
  frond: ['#5a4a2c', '#7d9a3c'] as const,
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
