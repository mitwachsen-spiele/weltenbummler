// Wasserwelt: Maße und Raum (Plan docs/games/wasserwelt.md, W0 „Platz und Schalter“, #235). Was hier steht, legt nur
// den Platz fest, den die Wasserwelt auf der gemeinsamen Karte belegt (`WASSER_ROOM`, gleich `WASSER_REGION.room` in
// src/data/games/mitwachsen-wasser.ts): die Fläche mit Strand, See und Insel, das Riff als Rand und die freie Fläche
// für den späteren Teil unter Wasser (eigenes Issue nach der Pyramide, eine Gegend in der Gegend wie die Pyramide von
// innen, #234 P3a). Den Grundriss baut W1, das Riff W2. Alle Lagen
// [quer, nach Norden] relativ zur Mitte des Raums (quer: links negativ; das Tor liegt im Süden, bei negativen Werten).
// Muster: der Raum der Wüste (src/data/games/worlds/sand/mitwachsen-sand.ts, `SAND_ROOM`); eigene kleine Helfer, weil
// Pakete einander nicht importieren (`world-packs-stay-apart`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { WASSER_SWIMMERS, WasserSpeciesId } from '../../mitwachsen-wasser';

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
  // ——— Grundriss (W1, `wasserPlan` in src/scripts/games/worlds/wasser/mitwachsen-wasser.ts) ———
  /** Höhe des Landes (Strand, Wiese, Insel, Stege und Brücke); das Wasser des Sees liegt eine Stufe tiefer (0) */
  floor: 1,
  /**
   * Die hinteren Ecken der Fläche abgeschnitten wie in der Wüste: |quer − `at`| + (nach Norden − Mitte) ≤ `k`, um die
   * Lage des Betts (`at` = quer des Betts). Weiter wären es vom Pfahlhaus aus über 80 Schritte (Konzept: „Längster Weg zu
   * Fuß höchstens 80 Schritte, gemessen wie in der Wüste“). Was abgeschnitten ist, wird Riff; im Norden reicht der See an
   * die Klippe
   */
  corner: { at: 3, k: 43 },
  /**
   * Das Bett im Pfahlhaus am Strand, rechts der Mündung (Konzept: 8 bis 10 Schritte hinter dem Gang, höchstens 20; Test).
   * Näher an die Mündung geht nicht, ohne die Grenze von 80 Schritten zu reißen: Jede Reihe näher an die Mündung macht
   * den Weg in die hinteren Ecken länger (schlechteste Seite des Betts, an der man aufwacht, gemessen im Grundriss: hier
   * 80, bei [3, −64] 81, [2, −64] 82, [1, −64] 83). Die Ecken weiter abzuschneiden (`corner`) kostet Land unter 2 700
   * Felder und legt Klippe in den Kreis des Wasserfalls (#235 W1 Review, docs/games/wasserwelt.md). Pfahlhaus und Tröge
   * stehen seit W4 im Raster der Karte ums Bett (`HOMES.wasser`), Kokospalmen und Seegras in `shore`
   */
  bed: [3, -63] as Spot,
  home: 6.5,
  /**
   * Der See (Konzept „Die Welt: See, Insel und Strand“): eine Ellipse um `at`, im Norden bis an die Klippe (dort fällt
   * später der Wasserfall, W6), dazu die Bucht vor dem Pfahlhaus (`bay`), in die der lange Steg führt. Tiefes Wasser, nie
   * begehbar; etwa ein Drittel der Fläche (Test)
   */
  lake: { at: [0, -12] as Spot, rx: 20, ry: 28 },
  bay: { at: [7, -44] as Spot, rx: 6, ry: 9 },
  /** Die Insel mitten im See (Kreis), mit dem Leuchtturm in der Mitte; Sand am Ufer, innen Wiese */
  island: { at: [0, -24] as Spot, r: 7, beach: 2 },
  /** Fußfelder des Leuchtturms (fest, ein Sockel aus hellem Stein; den Turm darauf zeichnet seit W6 das Paket als Körper) */
  tower: { x0: -1, y0: -25, x1: 1, y1: -23 },
  /**
   * Die Plankenbrücke vom Strand im Südwesten zur Insel, zwei Felder breit (Konzept Nr. 4): Planken nur über dem Wasser,
   * Rechteck mit Grenzen eingeschlossen. Sie kreuzt keine Runde des Glasbodenboots (die liegt im Osten, W8)
   */
  bridge: { x0: -6, y0: -40, x1: -5, y1: -28 },
  /**
   * Die Stege (`'steg'`, zwei Felder breit, Planken nur über dem Wasser; Konzept: „Stege sind mindestens zwei Felder
   * breit, wo ein Halt liegt“): der lange Steg vom Pfahlhaus durch die Bucht in den See (Halt 1 des Glasbodenboots, der
   * Fischschwarm an seinem Ende), der Inselsteg im Osten der Insel (Halt 2), der Steg in der Bucht unter dem Wasserfall
   * (Halt 3) und der Tauchsteg an der Nordspitze der Insel (schläft bis zum Teil unter Wasser)
   */
  stegs: {
    lang: { x0: 6, y0: -56, x1: 7, y1: -36 },
    insel: { x0: 6, y0: -25, x1: 12, y1: -24 },
    bucht: { x0: 14, y0: -9, x1: 21, y1: -8 },
    tauch: { x0: -1, y0: -18, x1: 0, y1: -14 },
  },
  /**
   * Die Orte der Wasserwelt (Konzept, Plan von oben; Kreise um `at` mit Halbmesser `r`), Plätze für spätere Lieferungen:
   * Rutschfelsen und Planschbecken am Weststrand (W7), Gezeitenbecken im Westen (W6), Schilf und Lagune im Osten (W6),
   * der Wasserfall in der Nordostbucht (W6), der Möwenfelsen im See östlich der Insel (die Runde des Glasbodenboots
   * fährt um ihn, W8), das Ende des langen Stegs (Fischschwarm, W6). Der Grundriss hält sie frei: Land bleibt Land, Wasser
   * bleibt Wasser (Test)
   */
  places: {
    strand: { at: [-8, -60] as Spot, r: 6 },
    rutschfelsen: { at: [-20, -52] as Spot, r: 4 },
    planschbecken: { at: [-9.5, -58.5] as Spot, r: 3 },
    gezeitenbecken: { at: [-27, -32] as Spot, r: 4 },
    schilf: { at: [25, -30] as Spot, r: 4 },
    wasserfall: { at: [21, -4] as Spot, r: 3 },
    moewenfelsen: { at: [13, -18] as Spot, r: 2 },
    fischschwarm: { at: [6.5, -35] as Spot, r: 2 },
    insel: { at: [0, -24] as Spot, r: 7 },
  },
  /**
   * Platz des Klangsteins des Muscheltors (zweite Fassung der Tor-Geschichte, W11): am Strand gleich hinter der Mündung,
   * rechts vom Weg zum Pfahlhaus, außerhalb des freien Platzes ums Bett. Mit `wasser-offen` steht er zum ersten Mal in der Welt (bis W10b war sein Platz nur
   * frei gehalten); am alten Platz links `[-5, -66]` lag er so dicht an der Strecke des Muschelboots, dass es ihm in
   * jedem Seed mit einem engeren Bogen auswich (gemessen in docs/games/wasserwelt.md, W11)
   */
  gateStone: [10, -67] as Spot,
  /**
   * Futter am Strand (W4, Zuhause; Konzept „Futter und Wasser“): vier Kokospalmen, zwei am Strand zwischen Pfahlhaus und
   * Bucht, zwei auf der Insel (`palms`, je ein Feld, fest; auf der Insel auf der Wiese, nicht am schmalen Strand: dort
   * machten sie Sackgassen, die der Grundriss zu Riff macht), und drei Büschel Seegras im Wasser an den Ufern der Bucht
   * vor dem Pfahlhaus (`seegras`, Felder des Sees mit Land daneben). Alle außerhalb des Kreises des Zuhauses (`home`):
   * So liegen sie in jeder Lage gleich und treffen nie Bett, Tröge oder Pfahlhaus, die im Raster der Karte ans Bett gelegt
   * werden (`HOMES.wasser`); nicht in den Orten späterer Lieferungen. Sie wachsen langsam nach wie die Datteln der Wüste
   * (`packs.wasser.fruechte`, mitwachsen-apfel-zeit.ts)
   */
  shore: {
    palms: [
      [-2, -54],
      [13, -56],
      [-3, -21],
      [3, -27],
    ] as readonly Spot[],
    seegras: [
      [4, -51],
      [2, -47],
      [10, -51],
    ] as readonly Spot[],
  },
  // ——— Tiere (W5) ———
  /**
   * Lieblingsorte der sechs Arten an Land (Konzept „Tiere: 8 Arten zu je 4“, Spalte „Wo“): Das erste Tier jeder Art
   * wohnt dort (`spawnsOf` in worlds/wasser/mitwachsen-wasser-tiere.ts), die anderen drei verteilt der Seed über die ganze
   * Welt. Reiher und Zwergflusspferd am Schilf der Lagune im Osten, Krabbe und Seestern am Gezeitenbecken im Westen, der
   * Pelikan am Fuß der Plankenbrücke (dort sitzt er später auf den Pfosten), die Möwe auf der Insel am Leuchtturm. Alle
   * auf dem Land; das flache Wasser der Becken kam mit W6 und W7 (die Lieblingsorte bleiben frei)
   */
  animals: [
    { species: 'reiher', place: 'schilf', at: [23, -29] },
    { species: 'pelikan', place: 'bruecke', at: [-5, -42] },
    { species: 'krabbe', place: 'gezeitenbecken', at: [-26, -31] },
    { species: 'seestern', place: 'gezeitenbecken', at: [-28, -34] },
    { species: 'zwergflusspferd', place: 'schilf', at: [26, -32] },
    { species: 'moewe', place: 'insel', at: [3, -21] },
  ],
  /**
   * Die festen Stellen der beiden Schwimmer im See (Konzept: „Seekuh treibt an einer festen Stelle neben der Brücke …
   * Delfin springt in einem ruhigen Bogen vor der Inselspitze und am Ende des langen Stegs“), je vier, wie alle Arten.
   * Jede liegt auf tiefem Wasser in Treffweite (`swimReach`) eines Felds, auf dem das Kind steht: Brücke, Steg oder Ufer
   * (Plan-Test). So trifft ein Kind jede Art zu Fuß, auch ohne Boot (Konzept). Die Seekühe zu beiden Seiten der
   * Plankenbrücke (die erste seit #336 R3a bei [−9, −27] statt [−9, −35]: dort liegt der Steg des Tretboots), die Delfine
   * vor der Nordspitze der Insel am Tauchsteg und am Ende des langen Stegs. Jeder bleibt beim
   * Treiben mit dem ganzen Körper (Kreis `DRIFT` plus Länge des Modells plus ein halbes Feld) über freiem Wasser, nie
   * über Sand, Planken oder Seegras (Test; #235 W5 Review: der Delfin bei [10, −35] schwamm mit dem Schwanz über den
   * Strand, die beiden am Tauchsteg streiften seine Planken)
   */
  swimmers: {
    seekuh: [
      [-9, -27],
      [-2, -33],
      [-9, -30],
      [-2, -38],
    ] as readonly Spot[],
    delfin: [
      [1, -11],
      [-2, -11],
      [3, -38],
      [3, -35],
    ] as readonly Spot[],
  },
  /** So nah (Felder, von Mitte zu Mitte) muss das Kind einem Schwimmer kommen, um ihn zu treffen */
  swimReach: 3.2,
  // ——— Riff am Rand (W2, mitwachsen-wasser-riff.ts und mitwachsen-wasser-riff-look.ts) ———
  /**
   * Das Riff aus hellen, runden Felsen (Konzept „Der Rand“): Höhe im Bild über dem Boden in Blöcken. Die innerste Reihe
   * liegt `foot` über jedem begehbaren Nachbarn (Regel am Rand wie bei den Sandbergen der Wüste: „mindestens zwei Stufen
   * über dem Boden“), dahinter steigt es bis zum Kamm: im Süden `south`, im Norden hinter dem See als hohe Klippe `north`
   * (dort fällt mit W6 der Wasserfall), dazwischen weich ab der Mitte der Fläche. Je Feld bis `bump` höher (runde Felsen
   * statt einer Mauer). Vor einem Feld, auf dem man steht (bis `front` Reihen in seiner Spalte nach Norden, die Kamera
   * schaut aus Süden), steigt es nur so steil wie die Sichtlinie in 2D (`slope` je Reihe) und ist durchscheinend
   */
  riff: { foot: 2, south: 2.6, north: 5.4, bump: 0.35, slope: 1.1, front: 6 },
  // ——— Muschelrutsche (W7, worlds/wasser/mitwachsen-wasser-rutsche*.ts) ———
  /**
   * Die Muschelrutsche am Weststrand (Konzept Teil B „Die Muschelrutsche“, Skizze 5: „Eine Spirale aus Muschelplatten
   * windet sich um den Rutschfelsen am westlichen Strand und endet mit einem großen Platsch im Planschbecken“). Der
   * Rutschfelsen steht um `rock` (alles, was die Spirale umschließt, Höhe im Bild `crag` bis `peak` Blöcke über dem
   * Strand, je Feld bis `bump` höher: runde Felsen wie im Riff, doppelt so unruhig, damit keine glatte Fläche entsteht;
   * auch die Kuppe bleibt unter dem Startplatz). Oben am Startplatz `start` (begehbar, `top` Blöcke über dem Strand; dort liegt die Muschelschale) geht es
   * nach Norden los, dann einmal fast ganz links herum um den Felsen bis in den Süden (je Ecke `corners` [quer, nach
   * Norden, Halbmesser des Bogens]: von 4,6 auf 6 Felder, nie enger als 4 wie die Dünenrutsche) und gerade nach Osten
   * ins Planschbecken (`splash`, das letzte Feld der Bahn). Hinauf führt vom Feld hinter dem Startplatz eine Treppe aus
   * Felsstufen nach Osten (`stair`, je Stufe eins tiefer). Das Planschbecken (`pool`, Kreis): flaches, begehbares Wasser
   * auf dem Strand (`Cell.bath` wie das warme Becken der Lava-Welt), füllt den Eimer nie
   */
  slide: {
    rock: [-20, -52] as Spot,
    start: [-15, -55] as Spot,
    corners: [
      [-15, -52, 4.6],
      [-16.3, -48.3, 4.8],
      [-20, -46.5, 5.1],
      [-24.1, -47.9, 5.3],
      [-26, -52, 5.5],
      [-24.4, -56.4, 5.8],
      [-20, -58, 6],
    ] as readonly (readonly [number, number, number])[],
    splash: [-11, -58] as Spot,
    top: 4,
    stair: { from: [-15, -56] as Spot, step: [1, 0] as Spot },
    crag: 1.8,
    peak: 3.2,
    bump: 0.7,
    pool: { at: [-9.5, -58.5] as Spot, r: 2.6 },
  },
  // ——— Glasbodenboot (W8, worlds/wasser/mitwachsen-wasser-boot*.ts) ———
  /**
   * Das Glasbodenboot (Konzept Teil B „Boote: die Runde mit dem Glasbodenboot“, Skizze 6): eine Schleife mit drei Halten
   * um den Möwenfelsen (`rock`, ein kleiner Fels im See östlich der Insel, Kreis um `at` mit Halbmesser `r`), an den
   * Enden der Stege (`halts`, je der Sitz auf dem Wasser gleich vor dem Ende: am langen Steg vor dem Pfahlhaus, der
   * erste, am Inselsteg, am Buchtsteg unter dem Wasserfall). Sie kreuzt die Brücke nie (sie liegt ganz östlich der
   * Insel). Die Runde geht durch die Wegpunkte `loop` (der erste und der letzte der Sitz am langen Steg, dort gerade),
   * jede Ecke ein Kreisbogen mit Halbmesser `bend` (gemeinsames Bogen-Modul: `roundPath`, `cellsAlong`): vom langen Steg
   * nach Westen in einem Halbkreis um die Stelle vor dem Steg herum nach Norden, am Inselsteg vorbei, westlich um den
   * Möwenfelsen, unter dem Buchtsteg nach Osten und am Ostufer zurück. Jedes Feld darunter ist See (Test), das Boot
   * bleibt mindestens ein halbes Feld vom Ufer (außer am Halt, dort legt es am Steg an). Das Fenster unter Wasser zeigt
   * an festen Stellen die Seekuh am Grund (`cow`), das leuchtende Wesen an der Wasserfallbucht (`being`) und kleine
   * Fischschwärme (`fish`)
   */
  boot: {
    loop: [
      [7.4, -35],
      [4.4, -35],
      [4.4, -29],
      [13, -29],
      [13, -22],
      [9.2, -18],
      [9.2, -10],
      [17.3, -10],
      [17, -23.5],
      [10.5, -35],
      [7.4, -35],
    ] as readonly Spot[],
    bend: 3,
    halts: { lang: [7, -35] as Spot, insel: [13, -24] as Spot, bucht: [14, -10] as Spot },
    rock: { at: [13, -18] as Spot, r: 1.5 },
    cow: [16, -14.5] as Spot,
    being: [12.6, -11.6] as Spot,
    fish: [
      [6.5, -33.6],
      [11, -27.4],
      [11.2, -14],
      [15.4, -28.4],
    ] as readonly Spot[],
  },
  // ——— Orte, die antworten (W6, worlds/wasser/mitwachsen-wasser-orte*.ts) ———
  /**
   * Die Orte, die antworten (Konzept Teil B „Orte, die antworten“: „Kein stummer Platz: Jeder Ort tut etwas, wenn Jonas
   * hinkommt. Viele antworten nur mit Bewegung, damit die Welt ruhig klingt“):
   * - `pools`: die Gezeitenbecken im Westen, je ein Rechteck flaches, begehbares Wasser (`Cell.bath` wie das
   *   Planschbecken), zwei Felder neben den Lieblingsorten von Krabbe und Seestern (die bleiben Land);
   * - `lagoon`: die kleine Lagune im Schilf im Osten (flaches Wasser mit Seerosen, darin taucht das Ohr des
   *   Zwergflusspferds auf), `reeds` der Kreis des Schilfs um sie (Halbmesser; nur jedes Feld, das `reedAt` nimmt, und
   *   nie ein Lieblingsort);
   * - `fall`: der Wasserfall an der Klippe in der Nordostbucht. Hinter seinem Vorhang liegt die Nische `niche` (die
   *   Felder an der Klippe, auf denen man steht); der Vorhang fällt an ihrer Kante zum See (`out`, eine Reihe nach Süden)
   *   über `curtain` (quer, auch über das Wasser daneben) von der Felskante `top` Blöcke über dem Land; in `near` Feldern um
   *   die Mitte `at` rauscht er leise, wenn das Kind herankommt;
   * - `end`: das Ende des langen Stegs (seine letzte Reihe), dort springt der Fischschwarm über die Planken;
   * - `post`: der Platz am Strand, an dem nach `nights` Nächten morgens die Flaschenpost liegt.
   */
  orte: {
    pools: [
      { x0: -29, y0: -31, x1: -28, y1: -30 },
      { x0: -26, y0: -34, x1: -25, y1: -33 },
    ] as readonly Block[],
    lagoon: { x0: 24, y0: -31, x1: 25, y1: -29 },
    reeds: { at: [24.5, -30] as Spot, r: 4 },
    fall: {
      niche: [
        [19, -2],
        [20, -2],
      ] as readonly Spot[],
      out: [0, -1] as Spot,
      curtain: { u0: 18, u1: 20 },
      at: [19.5, -2.5] as Spot,
      top: 3,
      near: 5,
    },
    end: { x0: 6, y0: -36, x1: 7, y1: -36 },
    post: [-5, -61] as Spot,
    nights: 3,
  },
  // ——— Tretboot „Plitsch“ (#336 R3a, worlds/wasser/mitwachsen-tretboot*.ts) ———
  /**
   * Das Tretboot (Rückmeldung vom 28.12.2026, Punkt 4, entschieden am 29.12.2026): die erste Ausnahme von „gelenkt wird
   * nie“, nur dieses Boot und nur auf dem Wasser. `steg`: ein kleiner Steg am Weststrand links am Brückenkopf, an die
   * Brücke gelegt (Rechteck mit Grenzen eingeschlossen, Planken nur über dem Wasser wie bei den anderen Stegen, hier drei,
   * das vierte Feld ist Strand; Entscheidung des Vaters vom 29.12.2026 „Näher, Seekuh versetzen“, im PR „etwa 30 Schritte
   * vom Bett“: 35 Schritte, näher geht es nicht, ohne das Land zu ändern; die Seekuh, die hier trieb, treibt jetzt weiter
   * nördlich an der Brücke); `home`: Dort liegt das Boot, wenn niemand fährt, gleich vor dem Ende des Stegs (Mitte des Boots, Lage im Grundriss, auch zwischen Feldern; mitten in der Spalte u −7, so fährt es geradeaus nach Norden zwischen Brücke und Seekühen hindurch). Gebiet (`tretGebiet` in
   * mitwachsen-tretboot.ts): freies Wasser des Sees im Westteil, an der Brücke entlang, um die Westseite der Insel bis an
   * die Klippe; südlich der Insel (`south.v`, nach Norden höchstens) nur bis `south.u` quer, nördlich bis `north.u`. So
   * liegt kein Feld des Gebiets auf der Runde des Glasbodenboots (Test). Um jeden Schwimmer bleibt es weniger als `keep`
   * Felder weg (Mitte zu Mitte), so streift das Boot keine Seekuh. Unter der
   * Plankenbrücke fährt es durch den Bogen (`arch`: diese Reihen der Brücke liegen eine Stufe höher, darunter ist Wasser,
   * oben geht man eine Stufe hinauf). `buoys`: helle Bojen auf Feldern des Sees gleich außerhalb des Gebiets, eine Kette
   * von der Brücke zur Inselspitze im Süden und eine von der Inselspitze im Norden bis an die Klippe
   */
  tretboot: {
    steg: { x0: -8, y0: -38, x1: -7, y1: -37 },
    home: [-7, -36] as Spot,
    arch: { y0: -32, y1: -31 },
    south: { v: -24, u: 0 },
    north: { u: -5 },
    keep: 2,
    buoys: [
      [1, -39],
      [1, -37],
      [1, -35],
      [1, -33],
      [1, -31],
      [-4, -16],
      [-4, -12],
      [-4, -8],
      [-4, -4],
      [-4, 0],
      [-4, 3],
    ] as readonly Spot[],
    /**
     * Das Seerosenfeld im Westteil des Sees (#336 R3b, Hub-Seite „Rückmeldung 28.12.“, Punkt 4): feste Stellen (auch
     * zwischen Feldern), gleich in jeder Welt, alle auf Feldern des Gebiets, fern der Schwimmer und der Bojen. `roses`
     * tragen eine Knospe, die aufgeht, wenn das Boot hindurchfährt; `leaves` sind nur Blätter dazwischen
     */
    seerosen: {
      roses: [
        [-13.6, -11.2],
        [-12.1, -9.5],
        [-10.5, -11.7],
        [-11.3, -7.7],
        [-13.8, -8.1],
        [-9.6, -9.1],
        [-12.4, -13.1],
        [-10.1, -6.2],
        [-14.9, -9.9],
        [-11.6, -10.6],
      ] as readonly Spot[],
      leaves: [
        [-12.8, -12.2],
        [-14.4, -11.9],
        [-10.4, -8.4],
        [-12.6, -6.9],
        [-13.0, -10.3],
        [-9.2, -10.6],
        [-11.4, -12.6],
        [-14.6, -7.4],
      ] as readonly Spot[],
    },
  },
} as const;

/**
 * Farben der Wasserwelt, Platzhalter bis zu ihren Lieferungen (Konzept: helle Felsen, Holz, Sand; Gold nur für Aktion):
 * seit W2 das Riff am Rand aus hellen Felsen mit nassem Fuß und Schaum, die Planken der Stege und der Brücke (`planks`),
 * der Sockel des Leuchtturms in Weiß (`tower`; W6); seit W4 das Zuhause. Oben gleich der Karte (`WASSER_MAP` in
 * mitwachsen-map.ts, Test); das Riff auf der Karte im Ton seines nassen Fußes (klein wäre der helle Fels vom Sand kaum
 * zu unterscheiden, wie die Sandberge der Wüste)
 */
export const WASSER_COLORS = {
  /**
   * Riff (W2, Konzept: helle, runde Felsen mit Schaum am Fuß): Felsen hell und warmgrau (Seite, Oberseite), je Feld
   * abwechselnd `riff` und `riffZwei`; oben auf der Kuppe am hellsten (`riffKuppe`). Den Kontrast 3 : 1 zu Sand, Gras und
   * Weg trägt der nasse, dunkle Fuß (`riffNass`, an jeder Seite zu einem Feld, auf dem man steht, und zum See), darauf
   * weißer Schaum (`schaum`); die hellen Felsen allein hätten ihn nicht (Test)
   */
  riff: ['#bdb6a8', '#d6d0c2'] as const,
  riffZwei: ['#ada698', '#cdc7b9'] as const,
  riffKuppe: ['#c9c3b5', '#e4dfd3'] as const,
  riffNass: ['#2a3437', '#253033'] as const,
  schaum: '#f4fbfb',
  /**
   * Möwenfelsen (W8): ein Fels, wärmer als die hellen Kuppen des Riffs, damit er sich auf dem See nicht weiß liest; von
   * unten nach oben etwas heller (Seite, Oberseite), oben die Kuppe
   */
  moewe: [
    ['#8e8170', '#a89a86'],
    ['#9b8d7a', '#b5a690'],
    ['#a6977f', '#bfae95'],
  ] as const,
  moeweKuppe: ['#b09f86', '#c8b79c'] as const,
  planks: ['#9a6a3e', '#c08a55'] as const,
  tower: ['#d9d4cc', '#f2efe8'] as const,
  // ——— Zuhause (W4): Pfahlhaus aus Holz mit Schilfdach, Tröge aus Treibholz, Kokospalmen ———
  /** Schilfdach und geflochtene Rückwand des Pfahlhauses (Seite, Oberseite; deutlich kein Gold, Test), Fransen dunkler */
  schilf: ['#b9a675', '#cdbb8a'] as const,
  schilfDunkel: ['#9c8a5c', '#b09d6c'] as const,
  /** Pfähle, Balken und Rahmen des Pfahlhauses: Holz, unten am Fuß dunkel und nass */
  holz: ['#8f7356', '#a88a6a'] as const,
  pfahl: ['#5f4c3a', '#735e4a'] as const,
  /** Tröge aus Treibholz: silbrig grau ausgeblichen */
  treibholz: ['#a39c90', '#bdb6a9'] as const,
  /** Wasser im Trog, Fenster und Schwimmer am Netz */
  wasser: ['#4fb3c9', '#7fd3e0'] as const,
  fenster: ['#8fcfe0', '#bfe6ef'] as const,
  netz: '#d8ccaa',
  schwimmer: ['#7fc9c0', '#f4efe4'] as const,
  /** Kokospalme: Stamm in grau-braunen Ringen, Wedel in sattem Grün (oben gleich der Karte, `WASSER_MAP.palm`) */
  stamm: ['#8c7258', '#a08568', '#b39a7c'] as const,
  wedel: ['#4f9a4a', '#69b45e'] as const,
  // ——— Orte, die antworten (W6) ———
  /**
   * Leuchtturm: weiß mit Bändern in Meertürkis (nie Rot, nie Gold), Sockel aus hellem Stein, Umgang mit Geländer in
   * Treibholzgrau, Laterne aus hellem Glas, Dach in dunklem Schiefer. Sein Licht (`licht`) ist warmweiß, nie Aktionsgold
   */
  turm: ['#e6e2da', '#f6f3ec'] as const,
  turmBand: ['#4f9fae', '#6cb7c4'] as const,
  sockel: ['#bdb6a8', '#d6d0c2'] as const,
  umgang: ['#8f8a80', '#a7a297'] as const,
  glas: ['#cfe9ee', '#e8f6f8'] as const,
  dach: ['#4a5a63', '#5d6e77'] as const,
  licht: '#fff6dc',
  /** Tür in dunklem Meertürkis, Fenster schiefergrau, die Lampe aus (am Tag) blass */
  turmTuer: '#3d6f78',
  turmFenster: '#46616b',
  lampeAus: ['#e2ddd0', '#ece8dd'] as const,
  /** Wasserfall: Vorhang in zwei Blautönen (Streifen im Wechsel), Streifen und Schaum weiß, das Licht dahinter warmweiß */
  fall: ['#6fbfd4', '#a3dceb'] as const,
  fallHell: ['#8fd0e2', '#bde8f2'] as const,
  gischt: '#f4fbfb',
  hell: '#fffbe8',
  /** Fischschwarm: silbriger Leib, Schwanz- und Rückenflosse dunkler in Meerblau */
  fisch: ['#a9c4d2', '#d3e3ea'] as const,
  fischFlosse: ['#5f86ab', '#7a9fc2'] as const,
  /** Schilf: Halme grün, Kolben braun; Seerosen in der Lagune mit Blüte in hellem Rosa (kein Rot) */
  halm: ['#6f9a4a', '#88b25c'] as const,
  kolben: ['#7a5a3c', '#8c6a48'] as const,
  seerose: ['#4f8f4a', '#62a45a'] as const,
  bluete: '#f6d2dc',
  /** Gezeitenbecken: Kiesel und kleine Muscheln am Grund */
  kiesel: ['#b4ab9c', '#cfc7b8'] as const,
  muschel: '#f3e2d2',
  /** Flaschenpost: Glas hell meergrün, Korken, Papier; die Postkarte in Creme mit Rand in Meertürkis */
  flasche: ['#5f9f8a', '#8cc4b0'] as const,
  korken: ['#a07850', '#b88e62'] as const,
  papier: '#f6efdf',
  karte: ['#efe6d2', '#f8f2e4'] as const,
  karteRand: '#5fb3c2',
  marke: '#f0c0a4',
};

/**
 * Das Bett im Pfahlhaus (W4, über `bedFrame` in 2D und 3D): Rahmen aus Treibholz, Decke in Meertürkis (W11 legt nachts
 * die rosa Muschel darauf)
 */
export const WASSER_BED = ['#a39c90', '#bdb6a9', 'holz', '#5fb3c2'] as const;

/**
 * In `Cell.note` der Planken (Stege und Brücke): Man läuft auf ihnen längs x der Karte, die Bretter liegen dann längs y
 * (quer zur Laufrichtung). Bei Stegen steht darunter, welcher Steg es ist (0 … 3)
 */
export const RUN_X = 4;

/**
 * In `Cell.note` der Planken: Dieses Feld der Brücke ist ihr Bogen (#336 R3a, `WASSER.tretboot.arch`): eine Stufe höher,
 * darunter Wasser, unter ihm fährt das Tretboot hindurch
 */
export const ARCH = 8;

/**
 * In `Cell.note` eines Felds des Bogens: Auf dieser Seite (Richtung in der Karte) liegt die tiefere Brücke, dort zeigt
 * das Bild die Stufe als Wand aus Holz von den tieferen Planken bis unter den Bogen (so liest sich der Bogen als Buckel
 * der Brücke, nicht als Lücke; #336 R3a, Durchsicht)
 */
export const ARCH_EDGE = { n: 16, e: 32, s: 64, w: 128 } as const;

/** Kennung eines Orts der Wasserwelt (`WASSER.places`) */
export type WasserPlace = keyof typeof WASSER.places;
/** Kennung eines Stegs der Wasserwelt (`WASSER.stegs`) */
export type WasserSteg = keyof typeof WASSER.stegs;
/**
 * Lieblingsort einer Art an Land (`WASSER.animals`, W5): ihr Ort (`WASSER.places`, die Plankenbrücke `bruecke`) und der
 * Platz darin
 */
export type WasserHaunt = {
  species: Exclude<WasserSpeciesId, (typeof WASSER_SWIMMERS)[number]>;
  place: WasserPlace | 'bruecke';
  at: Spot;
};
/** Ein Schwimmer der Wasserwelt (Seekuh oder Delfin) */
export type WasserSwimmer = keyof typeof WASSER.swimmers;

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
