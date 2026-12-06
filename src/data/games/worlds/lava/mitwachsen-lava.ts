// Lava-Welt: Maße, Gegenden, Glutsee mit der Insel des Kochtopfbergs, Rundweg, Lava-Rand mit Dampfbank, Ring des
// Stapftopfs und freigehaltene Plätze (Plan docs/games/lavawelt.md, Aufgabe 1 „Grundriss“, #96; seit #125 Aufgabe 2 ein
// runder Krater). Nur das Welt-Paket der Lava-Welt (src/scripts/games/worlds/lava/) liest diese Daten; es wird
// nachgeladen. Alle Lagen [quer, vom Tor weg] ab der Mündung des Gangs (quer: links negativ), wie in der Wolkenwelt. Lava
// liegt eine Stufe tiefer als der begehbare Krustensaum davor und ist nie begehbar.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { LavaSpeciesId } from '../../mitwachsen-lava';

/** Eine Lage [quer, vom Tor weg] */
export type Spot = readonly [number, number];

/**
 * Lieblingsort einer Art (`LAVA.animals`): Platz und, wenn es eins gibt, das Ding, an dem sie wohnt (`pfuetze`: die
 * Glutpfütze im Hof des Betts, deren Lage mit der Richtung des Tors wechselt)
 */
export type LavaHaunt = {
  species: LavaSpeciesId;
  at: Spot;
  near?: 'glutbaum' | 'glutstern' | 'dampfloch' | 'glutblume' | 'splitter' | 'pfuetze';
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
 * Die Lava-Welt hinter dem Lavator (#125 Aufgabe 2, Leitidee B „Runder Krater mit Lava-See in der Mitte“): rund, der
 * Glutsee mit der Insel des Kochtopfbergs liegt etwas vor der Mitte, zum Tor hin (Kritik „Bett am See und Krater“: vom
 * Bett aus sieht man den See; ein kurzer Lavafall fällt vom Berg in den See), darum der Rundweg aus hellen Basaltplatten
 * (Wege C) und an ihm die Gegenden: vorn die Bucht an der Mündung und das Dampftal mit dem Zuhause, links der
 * Terrassenberg, rechts das Säulenfeld, hinten der Farnhain; jede mit einem hohen Wegzeichen (Wege D). Ringsum ein Rand
 * (Rand A und Wand A als ein Rand): Krustensaum, `margin` − 1 Felder Lava, ganz außen eine feste Dampfbank, hinter der
 * nichts aufgedeckt wird. Es gibt keinen Fluss und keine Brücke mehr: Nichts teilt die Welt, links oder rechts herum ist
 * man bald wieder am Bett. Ankunft über einen kurzen Lava-Damm vom Gang
 */
export const LAVA = {
  /**
   * Halbachsen der Fläche (Mitte `ry` hinter der Mündung): etwa 58 × 72 Felder, rund (#125 Aufgabe 2; vorher 29 × 90 seit
   * Aufgabe 15, schmal und tief; davor 24 × 36). Breiter darf sie nicht werden, zur Seite stehen die Nachbarwelten; so
   * tief, dass kein Feld weiter als 80 Schritte vom Bett liegt (Leitidee B: „etwa 70 bis 80“)
   */
  shape: { rx: 29, ry: 36 },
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
   * Die Gegenden: Bucht an der Mündung (dort hält der Glutballon, an ihrem Rand beginnen der Zahlenpfad und der Halt des
   * Stapftopfs), Dampftal mit dem Zuhause links vorn (flach, dunkles Bernstein ohne grüne Polster, am Rand gemischt mit
   * dem Basalt ringsum, #125), Terrassenberg links am Rundweg (Gipfel auf Höhe 5: vier Terrassen über dem Boden, je eine
   * Stufe; Platz für den Hebekran aus Aufgabe 3), Säulenfeld rechts (eine Stufe hoch, Basalt wie ringsum), Farnhain
   * hinten. Was keine Gegend ist, ist Basaltboden auf Höhe 1
   */
  zones: {
    bucht: { at: [7, 10], r: 5, h: 1, ground: 'basalt' },
    dampftal: { at: [-6, 9], r: 11, h: 1, ground: 'ochre' },
    terrassen: { at: [-18, 34], r: 9, h: 1, ground: 'basalt', peak: { h: 5, run: 2 } },
    saeulen: { at: [18, 34], r: 8, h: 2, ground: 'basalt' },
    farnhain: { at: [0, 54], r: 10, h: 1, ground: 'basalt' },
  } satisfies Record<ZoneId, Zone>,
  /**
   * Bett am vorderen Ende des Dampftals, gleich hinter der Mündung: 7 Schritte vom Ende des Damms (#125 Aufgabe 2: höchstens
   * 10). Ringsum bleibt alles in `home` Feldern flach und frei: so weit wie die Wiese (`HOMES.lava.meadow` + 0,5,
   * `homeGround`). Vom Bett aus sieht man das Ufer des Glutsees (10 Reihen, im Nebel schon beim Aufwachen offen,
   * `START_REVEAL`)
   */
  bed: [0, 8] as Spot,
  home: 6.5,
  /**
   * Glutsee: Ellipse um `at` (etwa 15 × 13 Felder) vor der Mitte des Kraters, zum Tor hin (#125 Aufgabe 2, Kritik „Bett am
   * See und Krater“: sein vorderes Ufer liegt 10 Reihen hinter dem Bett, so nah, wie der Ring des Stapftopfs zwischen
   * Zuhause und See es lässt), in der Mitte die Insel des Kochtopfbergs (Radius `island`). Zu Fuß kommt niemand hin
   * (keine Brücke, #125): Das Topfboot aus Aufgabe 3 fährt auf dem See
   */
  lake: { at: [0, 24] as Spot, rx: 7.5, ry: 6.5, island: 3.2 },
  /** Kochtopfberg auf der Insel mitten im See (#125 Aufgabe 2: vorher hinter der oberen Klippe, nur Bild) */
  berg: [0, 24] as Spot,
  /**
   * Ring des Stapftopfs (Rundfahrt, Aufgabe 7): eine Ellipse um den See außerhalb des Saums, auf Basalt; seine Felder und
   * ihre Nachbarn bleiben frei und eben (`Cell.lane`, `RideId` `'topf'`). Um ihn liegt der Rundweg aus hellen
   * Basaltplatten (`Cell.trail`, #125 Aufgabe 2, Wege C: der Ring und `trail` Felder nach außen; innen grenzt der Saum).
   * Vorn bleibt er 8 Reihen vom Bett weg, außerhalb von Wiese und Hof. `start`: dort beginnt die Runde, rechts vorn an
   * der Bucht
   */
  lane: { at: [0, 24] as Spot, rx: 10, ry: 8.5, start: [8, 18] as Spot, trail: 3 },
  /**
   * Das Topfboot (#125 Aufgabe 3, Topf A „Topfboot – Rundfahrt auf dem großen Lava-See“; bis dahin der Stapftopf aus
   * Aufgabe 7, der auf Beinen um den See stapfte). Am Vorderufer des Glutsees, zum Bett hin, liegt sein Steg `halt` auf
   * dem Krustensaum (ein dunkler Basaltsteg, begehbar); davor auf dem Rundweg drei Zahlensteine `stones` 1 bis 3 (so viele
   * Runden). Der Topf schwimmt gleich vor dem Steg auf der Lava und gleitet einmal um die Insel des Kochtopfbergs: eine
   * Ellipse `loop` um die Mitte des Sees (vorn genau vor dem Steg, so beginnt und endet die Runde dort, ohne zu wenden).
   * Höhepunkte `marks` 1 bis 3 in der Reihe der Runde (vom Steg aus erst nach rechts), je die Stelle der Runde am
   * nächsten bei der Lage: 1 am Ostufer an der kleinen Tierinsel `islet` (dort taucht seit #137 Aufgabe 5 der Lavawal
   * neben dem Boot auf und pustet seine Feuerfontäne; bis dahin saßen Glutschnecke und Glutklecks darauf), 2 hinten, wo eine große Blase im See bei
   * `bubble` steigt, 3 am Westufer, wo der Kochtopfberg auf seiner Insel `answer` zurückpustet. Unterwegs wird er an
   * jedem Höhepunkt langsamer (`slow` Felder davor und danach) und wieder schneller
   */
  topf: {
    halt: [0, 17] as Spot,
    stones: [
      [-2, 15],
      [0, 15],
      [2, 15],
    ] as readonly Spot[],
    loop: { rx: 4.8, ry: 5.8 },
    islet: [6, 24] as Spot,
    marks: [
      [5, 24],
      [0, 30],
      [-5, 24],
    ] as readonly Spot[],
    bubble: [0, 28] as Spot,
    answer: [0, 24] as Spot,
    slow: 5,
  },
  /**
   * Der Hebekran (#125 Aufgabe 3, Kran A „Hebekran auf den Terrassenberg“; bis dahin der Drehkran aus Aufgabe 8, ein
   * Karussell am See): Sein Mast `at` steht am Fuß des Terrassenbergs zum Rundweg hin (`r` Felder ringsum eben und frei),
   * sein Halt unten `halt` (Basaltkreis am Rundweg) und sein Halt oben `top` (Basaltkreis auf dem Gipfel, neben dem großen
   * Glutbaum) liegen gleich weit vom Mast, eine Viertelrunde voneinander: Der Arm hebt den Topf am Halt unten, schwenkt
   * eine Viertelrunde und setzt ihn oben ab. `clear`: so hoch hängt der Topf über dem Gipfel, wenn er schwenkt. Hinunter
   * geht es zu Fuß über die Terrassen oder mit der Obsidianrutsche; oben im großen Glutbaum nistet seit #137 Aufgabe 5
   * der Phönix
   */
  crane: { at: [-11, 38] as Spot, r: 1, halt: [-8, 32] as Spot, top: [-17, 35] as Spot, clear: 0.7 },
  /** Halt des Glutballons in der Bucht (Basaltkreis, Aufgabe 6): `r` Felder ringsum eben und frei, rechts neben dem Zuhause */
  balloon: { at: [8, 11] as Spot, r: 1 },
  /**
   * Platz des Klangsteins des Tors (zweite Fassung `lava-offen`, seit #125 Aufgabe 6): rechts der Mündung in der Bucht,
   * fern vom Zuhause
   */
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
   * Wetter und Licht (Aufgabe 9): drei Geysirsteine mit den Ziffern 1, 2, 3 am linken Rand des Dampftals, außerhalb des
   * Zuhauses (in der Dampfzeit pusten sie nacheinander große weiße Wolken, Hineinlaufen lässt einen pusten); fünf
   * Glutbäume vom Rundweg am See zum Bett (abends gehen sie einer nach dem anderen an, die Reihenfolge der Liste: wie
   * Laternen heim); ein Blubberschlamm im Säulenfeld. Alles fest, auf ebenem Boden, nie im Ring des Stapftopfs
   */
  geysers: [
    [-12, 6],
    [-14, 10],
    [-12, 14],
  ] as readonly Spot[],
  trees: [
    [-11, 20],
    [-10, 17],
    [-9, 14],
    [-9, 11],
    [-8, 8],
  ] as readonly Spot[],
  /** Der große Glutbaum oben auf dem Terrassenberg, auf dem Gipfel (Aufgabe 3; zugleich sein Wegzeichen) */
  nest: [-18, 34] as Spot,
  mud: [21, 38] as Spot,
  /**
   * Hohe Wegzeichen (#125 Aufgabe 2, Wege D): je Gegend eins, das man von weitem sieht, auch über den Nebel hinweg (im
   * Bild immer gezeichnet): im Dampftal ein hoher Dampfstein mit weißem Wölkchen obenauf, im Säulenfeld die höchste
   * Säule mit einer Spitze in Vanille, im Farnhain ein großer Farn; am Terrassenberg ist es der große Glutbaum (`nest`),
   * am See der Kochtopfberg auf seiner Insel. Die Stelle in der Liste ist ihre Art (`note`). Bewusst abweichend von Wege
   * D: am See keine kleine Lava-Fontäne als Wegzeichen (dort steht schon der Berg, und die große stumme Fontäne im See
   * kommt mit Schritt 4, „Der See als Herz“), dafür der Dampfstein im Dampftal
   */
  marks: [
    [-9, 4],
    [20, 33],
    [0, 54],
  ] as readonly Spot[],
  /**
   * Basaltbrocken (#125 Aufgabe 1, Ufer C): einzelne fest gesetzte Brocken am Ufer, je am freien Boden gleich hinter dem
   * Krustensaum am nächsten bei der Lage (`boulderSpot`): am Rand der Welt bei den Gegenden. Der Saum selbst bleibt
   * geschlossen; am Glutsee liegt der Rundweg gleich hinter dem Saum, dort keiner
   */
  boulders: [
    [-26, 28],
    [26, 30],
    [-14, 62],
    [14, 62],
    [-22, 17],
    [22, 18],
  ] as readonly Spot[],
  /**
   * Spielorte (Aufgabe 10, Entwurf Teil G „Feine Dinge“), alle vom ersten Besuch an, alle Sehenswürdigkeiten, zu denen
   * Glitzi führt. `numpath`: neun runde, dunkle Zahlensteine 1 bis 9 vom Rand der Bucht rechts am Ring vorbei Richtung
   * Säulenfeld (flach, begehbar; die Ziffer leuchtet beim Betreten in Vanille). `organ`: die Säulenorgel im Säulenfeld,
   * fünf Basaltsäulen als Treppe `steps` (je eine Stufe über dem Boden) in einer Reihe quer ab `at`, davor und dahinter
   * feste Orgelpfeifen (so trennt keine Stufe über eins zwei begehbare Felder). `slide`: Wegpunkte der Obsidianrutsche vom
   * obersten Terrassenrand hinab bis an den Rand des Dampftals (nie bergauf). `kuller`: Kullerglut, kleine runde warme
   * Steine in zwei Grüppchen im Säulenfeld (begehbar, kullern beim Hineinlaufen zwei Felder zur Seite). `cairns`: das
   * Steinmännchen und Platz für zwei weitere Türme oben auf dem Terrassenberg (fest; jedes Hineinlaufen setzt einen Stein
   * obendrauf, bis zu drei)
   */
  play: {
    numpath: [
      [12, 11],
      [13, 12],
      [14, 13],
      [14, 14],
      [15, 15],
      [15, 16],
      [16, 17],
      [16, 18],
      [17, 19],
    ] as readonly Spot[],
    organ: { at: [14, 37] as Spot, steps: [1, 2, 3, 2, 1] as readonly number[] },
    slide: [
      [-18, 33],
      [-23, 26],
      [-19, 20],
      [-14, 17],
    ] as readonly Spot[],
    kuller: [
      [13, 30],
      [14, 31],
      [13, 32],
      [22, 29],
      [23, 30],
      [22, 31],
    ] as readonly Spot[],
    cairns: [
      [-15, 36],
      [-21, 36],
      [-15, 32],
    ] as readonly Spot[],
  },
  /**
   * Lieblingsorte der acht Feuerwesen (Aufgabe 3, Entwurf Teil C; seit #137 Aufgabe 5 „Acht Feuerwesen“, jedes Wesen an
   * seinem Ort, jeder Ort mit einem Bewohner): Das erste Tier jeder Art wohnt dort, die anderen drei verteilt der Seed
   * über die ganze Welt (`spawnsOf` in worlds/lava/mitwachsen-lava-tiere.ts). `at` ist der Platz [quer, vom Tor weg]; mit
   * `near` zählt das Ding dieser Art, das dem Platz am nächsten liegt, und dort der nächste freie Wohnplatz. Der Phönix
   * am großen Glutbaum auf dem Gipfel (oberer Halt des Hebekrans), der Feuersalamander auf dem Glutriss-Platz am
   * Glutstern (er gibt dem Platz eine Aufgabe), das Flämmchen bei den Glutblumen am Rundweg, die Glutqualle im
   * Dampfgarten zwischen den Dampflöchern, die Glutraupe im Farnhain (die Farne kommen erst nach den Wohnorten, darum
   * ohne `near`), der Glutdino im Obsidianfeld an seiner Eierschale. Die beiden Lavaschwimmer (`LAVA_SWIMMERS`) haben
   * keine Tiere, die umherlaufen; ihr Platz zählt nur für die Reihe der Leiste: der Lavawal im Glutsee an der
   * Tierinsel (gezeichnet um die Insel des Kochtopfbergs), das Glutseepferdchen in der Glutpfütze am Bett
   */
  animals: [
    { species: 'phoenix', at: [-18, 34], near: 'glutbaum' },
    { species: 'feuersalamander', at: [-7, 63], near: 'glutstern' },
    { species: 'lavawal', at: [6, 24] },
    { species: 'glutseepferdchen', at: [0, 8], near: 'pfuetze' },
    { species: 'flaemmchen', at: [9, 20], near: 'glutblume' },
    { species: 'glutqualle', at: [-14, 51], near: 'dampfloch' },
    { species: 'glutraupe', at: [0, 53] },
    { species: 'glutdino', at: [10, 58], near: 'splitter' },
  ] satisfies readonly LavaHaunt[],
  /**
   * Das warme Becken (#125 Aufgabe 5, Tierleben A; Kritik „Zu viel am Bett“: das Becken kommt an den See): 2 × 2 Felder
   * am Ostufer des Glutsees vorn an der Bucht gleich hinter dem Rundweg, flach und begehbar, hellcremefarbenes Wasser in
   * einem niedrigen Steinrand, darüber weiße Dampffäden; tritt die Figur hinein, spritzt es (#137 Aufgabe 2). Jedes Feld
   * ist ein Sitzplatz (`Cell.perch` 0); bis #137 Aufgabe 5 saßen Wasserschwein und Badeäffchen darin, seitdem ist es der
   * einzige Ort ohne Bewohner
   */
  pool: [
    [13, 15],
    [14, 15],
    [13, 16],
    [14, 16],
  ] as readonly Spot[],
  /**
   * Orte statt Streu (#125 Aufgabe 4, Lava-Leben B mit den Regeln aus A; bis dahin die gewürfelte Fülle am Boden aus
   * Aufgabe 18): Die Welt hat feste Orte mit eigenem Gesicht, verteilt bis nach hinten, dazwischen ist der Boden ruhig.
   * Am Bett der Fontänenhof (die Glutpfütze, `yard.puddle`), auf der Insel der Kochtopfberg mit Lavafall, im Glutsee das
   * Herz (`LAVA_TIMES.herz`), dazu hier: `dampfgarten` links hinten, sechs Dampflöcher im Kreis (Radius `r`) um einen
   * freien Platz, die nacheinander pusten; `saeulen` der Säulenwald rechts hinter dem Säulenfeld, Basaltsäulen
   * verschieden hoch [quer, vom Tor weg, Höhe 0 … 3], je mindestens ein Feld frei dazwischen; `obsidian` das Obsidianfeld
   * rechts hinten, dunkle Splitter, die ab und zu glitzern; `glutriss` der Glutriss-Platz hinten links, ein Platz aus
   * dunkler Kruste mit dem Glutstern in der Mitte (fest: nichts Begehbares glüht); `farn` Farne rings um den großen Farn
   * im Farnhain (flach, begehbar, leuchten nie); `blumen`: Glutblumen am Rundweg, je `every` Felder des Rings eine,
   * `out` Felder (sonst eins mehr) außerhalb des Rings, gleich hinter den Platten. An der Lava (Regeln aus A):
   * `fontaenen` kleine Fontänen auf der Lava am Ufer des Glutsees (zwischen Ufer und Bahn des Topfboots, fern der
   * Tierinsel), `faeden` weiße Dampffäden über dem See. Alles fest gesetzt, unabhängig vom Seed, und stumm;
   * nichts davon ist eine Sehenswürdigkeit (nur schön anzusehen, ruft nie). Ein Ding steht nur auf freiem Boden mit
   * allen acht Nachbarn begehbar (so stellt es keinen Durchgang zu)
   */
  orte: {
    dampfgarten: { at: [-14, 51] as Spot, r: 2 },
    saeulen: [
      [19, 47, 3],
      [17, 45, 1],
      [21, 45, 2],
      [16, 48, 2],
      [22, 48, 1],
      [18, 50, 2],
      [21, 50, 3],
      [19, 43, 1],
    ] as readonly (readonly [number, number, number])[],
    obsidian: [
      [10, 58],
      [12, 59],
      [8, 59],
      [11, 56],
      [9, 61],
      [13, 57],
      [7, 57],
    ] as readonly Spot[],
    glutriss: [-7, 63] as Spot,
    farn: [
      [-3, 53],
      [-2, 56],
      [0, 57],
      [2, 56],
      [3, 53],
      [1, 51],
      [-1, 51],
      [-4, 56],
      [4, 56],
      [-2, 50],
      [2, 50],
      [0, 49],
    ] as readonly Spot[],
    blumen: { every: 4, out: 4 },
    fontaenen: [
      [-5, 20],
      [5, 20],
      [-7, 25],
      [5, 28],
    ] as readonly Spot[],
    faeden: [
      [-6, 22],
      [6, 26],
      [-2, 30],
    ] as readonly Spot[],
  },
} as const;

/**
 * Takt von Wetter und Licht der Lava-Welt (Aufgabe 9), in ms des Bilds: Die Geysire pusten in der Dampfzeit alle
 * `geyser` ms nacheinander (eins, zwei, drei, je `step` ms später), eine Wolke wächst `puff` ms lang und steigt; der
 * Kochtopfberg pustet am Tag alle 30 bis 40 s einen Dampfring (`ring`: Abstand und Streuung), am Abend langsamer
 * (`evening`-fach), nachts nie; ein Ring steigt `rise` ms lang. Blasen im Glutsee kommen je Stelle alle `bubble` ms
 * (plus Streuung), im Blubberschlamm alle `mud` ms; Glutbäume gehen am Abend je `tree` ms nacheinander an. Lava-Leben
 * (#125 Aufgabe 4): Die große Fontäne im Herz des Sees steigt etwa alle `herz[0]` ms (je Runde bis `herz[1]` früher oder
 * später, also alle 20 bis 30 s) und dauert `show` ms; im Dampfgarten pustet je Runde von `vent[0]` ms ein Dampfloch
 * nach dem anderen (je `vent[1]` ms später, ein Wölkchen steigt `vent[2]` ms); ein Obsidiansplitter glitzert alle
 * `glint[0]` ms (plus bis `glint[1]` je Splitter) für `glint[2]` ms; eine kleine Fontäne am Ufer hüpft etwa alle
 * `hop[0]` ms (je Fontäne und Runde bis `hop[1]` früher oder später), drei Würfelchen nacheinander, je `hop[3]` ms
 * später, jedes `hop[2]` ms lang; ein Dampffaden über dem See steigt je Runde von `thread[0]` ms einer nach dem anderen
 * (je `thread[1]` ms später), jeder `thread[2]` ms lang. Feuer (#137 Aufgabe 3): Aus dem Herz des Glutsterns stiebt etwa
 * alle `funken[0]` ms (je Runde bis `funken[1]` früher oder später) ein Funkenschauer, `funken[2]` ms lang; über der Lava
 * nah bei der Figur steigen Glutfunken einzeln auf, Funke k alle `glut[0]` + k · `glut[1]` ms, jeder `glut[2]` ms lang;
 * Flammen wiegen sich alle `flacker` ms eine Stufe weiter (langsam, kein Flackersturm). Kochtopfberg (#137 Aufgabe 4):
 * Aus dem Krater steigen drei Rauchwölkchen nacheinander, jedes `rauch[0]` ms lang, je Runde bis `rauch[1]` ms später
 * (nie im Takt)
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
  herz: [25_000, 2500] as const,
  show: 5000,
  vent: [12_000, 1200, 2400] as const,
  glint: [5200, 2600, 600] as const,
  hop: [9000, 2500, 1200, 450] as const,
  thread: [15_000, 5000, 6000] as const,
  funken: [13_000, 3000, 1800] as const,
  glut: [6000, 900, 2400] as const,
  flacker: 320,
  rauch: [7200, 1400] as const,
} as const;

/** Platz der Lava-Welt hinter ihrem Tor (`Region.room` der Gegend `lava`): Fläche samt Rand, Abstand ringsum */
export const LAVA_ROOM = {
  rx: LAVA.shape.rx + LAVA.margin,
  ry: LAVA.shape.ry + LAVA.margin,
  gap: LAVA.gap,
};

/**
 * Farben der Lava-Welt (Plan, „Das Grundbild“ und „Farben und Licht“): seit #137 Aufgabe 3 Farbkonzept „Feuer“ (dunkler
 * Basalt, Rot, Orange, Gelb): Glut in Rot bis Orangerot mit gelbweißem Herz (`glut`, `cool`), Flammen und Funken
 * (`orte.flame`), Glanz in Vanille; die Steinknubbel am Geländer dunkel, ihre Laternen (Aufgabe 4) in Vanille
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
   * Boden (`GLUT_DAY` in src/scripts/games/mitwachsen-glut-block.ts), so sieht jede Lava gleich aus; gleich gehalten
   * durch den Test. Die Namen sind die Stellen der Ringe von außen nach innen (#125: Orange, Honig, Vanille); seit #137
   * Aufgabe 3 Feuer: `orange` ist der rote Rand, `yellow` Orangerot, `glint` das gelbweiße Herz
   */
  glut: { orange: '#ec4a20', yellow: '#fa7a24', glint: '#ffe07a' },
  /**
   * Glut-Nacht (Aufgabe 9, vorher Herdplatten-Nacht): So wird die Lava zur Bettzeit und nachts, ruhigere Glut, der Rand
   * Rot, das Herz Orange, nie Schwarz; wie die Ringe der Block-Lava (`GLUT_NIGHT`)
   */
  cool: { orange: '#dc4820', yellow: '#ea6424', glint: '#f8a640' },
  /** Dampf: Wolken, Ringe und Blasenhauch immer weiß (der Bernsteinabend tönt das ganze Bild, nicht den Dampf) */
  steam: { white: '#ffffff', shade: '#e8eef4' },
  /**
   * Kochtopfberg (seit #137 Aufgabe 4 ein feines Modell): Basalt in fünf warmen Grautönen, unten dunkel, oben hell
   * (`under` … `top`, Tritte der Stufen in `top`), heller Kraterrand (`rim`, `rimTop`), glühend rote Risse (`crack`, wie
   * die Glutfugen der Kruste), Rauch in warmem Grau (`smoke`, `smokeTop`); die Lava auf ihm in den Farben der Ringe
   */
  berg: {
    under: '#4f4646',
    side: '#5e5554',
    main: '#6b605e',
    light: '#756a67',
    top: '#877b78',
    rim: '#6e6264',
    rimTop: '#988a85',
    crack: '#c23a1a',
    smoke: '#b3aaa6',
    smokeTop: '#d8d1cc',
  },
  /** Geysirstein: heller runder Stein, dunkles Loch, Ziffer in Vanille (nie Orange) */
  geysir: { side: '#8a7666', top: '#a8927e', hole: '#3a2d26', digit: '#fff3c4' },
  /**
   * Glutbaum: Stamm dunkel, Krone aus Glut wie eine Laterne: am Tag gedämpft, am Abend hell; auf der Krone brennen seit
   * #137 Aufgabe 3 drei Flammen (am Tag klein, am Abend groß; `treeFlameBoxes` in mitwachsen-lava-feuer-look.ts)
   */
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
   * Orte statt Streu (#125 Aufgabe 4): Glutblumen am Rundweg mit Kelchen in Bernstein und Honig (weicher Schein), Dampflöcher im Dampfgarten (heller Steinring, dunkles Loch, Dampf weiß aus `steam`), Farn im Farnhain
   * in Oliv (flach, leuchtet nie); Säulen des Säulenwalds dunkel aus `basalt` und `shade` (anders als die Orgel), Splitter des
   * Obsidianfelds wie die Rutsche (`obsidian`, Glitzern in `gloss`); der Glutstern: Risse in Honig mit hellem Herz auf
   * einer dunklen Basaltplatte (fest, weicher Schein nur an der Platte, nie auf dem Boden)
   */
  orte: {
    stem: ['#4f6a2a', '#62803a'] as const,
    cup: ['#f0a640', '#ffd27a'] as const,
    heart: '#fff1c4',
    vent: ['#6e5e52', '#8a786a'] as const,
    hole: '#3a2d26',
    fern: ['#5f7a2e', '#7d9a3c'] as const,
    crack: ['#f7942c', '#ffbf3c'] as const,
    /**
     * Kein stummer Platz (#137 Aufgabe 2): Der Glutstern antwortet mit einer kleinen Feuerfontäne (in der Lava-Welt seit
     * dem 06.12.2026 erlaubt): unten Rot, darüber Orangerot und Honig, oben eine Spitze in Vanille; Funken in Honig und
     * Vanille; die Risse glühen hell auf (`lit`)
     */
    flame: { red: '#d9381e', ember: '#f0602a', honey: '#ffbf3c', tip: '#fff1c4' },
    /** Feuer der Lava-Welt (#137 Aufgabe 3): Glutfunken und Funkenschauer, Seite und Oberseite (hell, nie Gold) */
    spark: ['#ffbf3c', '#fff1c4'] as const,
    ember: ['#f0602a', '#ffbf3c'] as const,
    lit: ['#ffbf3c', '#fff1c4'] as const,
  },
  /**
   * Das warme Becken (#125 Aufgabe 5): niedriger Steinrand wie die Dampflöcher (Seite, oben), lauwarmes Wasser in hellem
   * Creme (Seite, oben; nie Honig, das sähe nach Lava aus), Dampffäden weiß aus `steam`
   */
  pool: { rim: ['#6e5e52', '#8a786a'] as const, water: ['#e9dcc0', '#f6eedb'] as const },
};

/**
 * Das Kachelofen-Bett im Dampftal (Aufgabe 2, `BedFrame` in mitwachsen-yard-look.ts): eine warme Steinbank aus
 * cremefarbenen Kacheln (Muster wie Eisblöcke, grob) statt eines Bettgestells, mit dicker Decke in Bernstein
 */
export const LAVA_BED = ['#e9d6b4', '#f5e8cf', 'eisblock', '#e7a23e', 'bank'] as const;
