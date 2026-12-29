// Wüstenwelt „Sandwelt“: Maße und Raum (Plan docs/games/wuestenwelt.md, Aufgabe 0 „Schalter, Raum und Messung“, #217).
// Was hier steht, legt nur den Platz fest, den die Wüste auf der gemeinsamen Karte belegt (`SAND_ROOM`, gleich
// `SAND_REGION.room` in src/data/games/mitwachsen-sand.ts): die Fläche der Wüste mit Oase und Pyramide, die Sandberge
// als Rand und die freie Stelle für das spätere Innere der Pyramide (Stufe 2, eigenes Gebiet hinter einem Port,
// Einzelheiten später). Den Grundriss (`sandPlan`) baut Aufgabe 2, den Rand Aufgabe 2b; bis dahin liest nur der Test
// diese Zahlen. Alle Lagen [quer, nach Norden] relativ zur Mitte des Raums (quer: links negativ; das Tor liegt im
// Süden, bei negativen Werten).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { SandSpeciesId } from '../../mitwachsen-sand';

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
   * Höhe der Sandberge über dem Boden in Blöcken (Aufgabe 2b, `bergHeights` in
   * src/scripts/games/worlds/sand/mitwachsen-sand-berg.ts): Die innerste Reihe liegt mindestens `foot` über jedem
   * begehbaren Nachbarn (Regel „Kante statt Treppe“); nach `rise` Reihen ist ein Sandberg voll hoch, im Süden `south`,
   * im Norden hinter der Pyramide `north`, dazwischen weich; die Kämme sind geschwungen (bis `wave` niedriger: Sättel).
   * Nach außen fällt der Wall wieder ab wie eine Düne (die äußerste Reihe `back` mal so hoch wie der Kamm).
   * Zur Kamera hin (vor einem Feld, auf dem man steht) höchstens `foot` + `slope` je Reihe, so hoch wie die anderen Ränder
   * vorn; zwei Nachbarn liegen höchstens `step` auseinander (runde Formen, keine Stufen)
   */
  berg: { foot: 2, south: 3.6, north: 6, rise: 3, wave: 0.16, slope: 1.1, step: 0.75, back: 0.75 },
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
  // ——— Grundriss (Aufgabe 2, `sandPlan` in src/scripts/games/worlds/sand/mitwachsen-sand.ts) ———
  /** Höhe des Sandbodens; Dünen liegen eine Stufe höher, das Wasserloch eine tiefer (0) */
  floor: 1,
  /**
   * Die beiden hinteren Ecken der Fläche abgeschnitten: |quer| + (nach Norden − Mitte) ≤ `corner`. Bis dorthin wären es
   * vom Zeltbett aus über 80 Schritte (Entwurf: „kein Feld weiter als 80 Schritte vom Zeltbett“), wie beim Wald
   */
  corner: 45,
  /**
   * Das Zeltbett in der Oase, ebenerdig, so nah an der Mündung, wie der Kreis des Zuhauses (`home`, Wiese + 0,5) in der
   * Fläche bleibt: gerade hinter dem Gang höchstens 20 Schritte vom Ende des Gangs (Test). Zelt, Brunnen, Datteln und
   * Kaktusfeigen baut Aufgabe 3; bis dahin stehen dort nur Bett, Futtertrog und Wassertrog
   */
  bed: [-3, -83] as Spot,
  home: 6.5,
  /** Sandspur von der Mündung an der Oase vorbei an den Ringweg (`from` → `to`, `wide` Felder breit) */
  arrival: { from: [1, -88] as Spot, to: [5, -76] as Spot, wide: 3 },
  /**
   * Ringweg, eine Sandspur rund um die Mitte (Entwurf B, Nr. 4: „damit Jonas immer zurückfindet“): Ellipse um `at` mit
   * den Halbachsen `rx` × `ry`, `wide` Felder breit. Im Süden trifft ihn die Sandspur von der Oase, im Norden endet er am
   * Pyramiden-Vorplatz
   */
  ring: { at: [0, -56] as Spot, rx: 19, ry: 20, wide: 3 },
  /** Das Wasserloch der Oase, rund, eine Stufe tiefer, nie begehbar und so klein, dass es die Welt nie teilt (#125) */
  water: { at: [-13, -80] as Spot, r: 2.6 },
  /**
   * Dünen, eine Stufe höher als der Sand, begehbar (Ellipsen um `at`, Halbachsen `rx` × `ry`): die große Düne mit der
   * Rutsche östlich des Rings (Lieblingsort des Straußes), dazu kleine Dünen. Die singende Düne ist ein langer Kamm
   * (`ridge`)
   */
  dunes: [
    { at: [25, -58] as Spot, rx: 4, ry: 8 }, // die große Düne mit der Rutsche
    { at: [-9, -66] as Spot, rx: 4, ry: 2.5 },
    { at: [11, -56] as Spot, rx: 3, ry: 4 },
    { at: [14, -79] as Spot, rx: 3, ry: 2 },
    { at: [-21, -76] as Spot, rx: 3, ry: 2 },
  ],
  /**
   * Die singende Düne: ein langer Kamm von `from` bis `to`, `half` Felder zu jeder Seite, eine Stufe hoch; seit #217
   * Review B trägt er in der Mitte (bis `crest` Felder neben der Linie) einen Grat eine Stufe höher (eine Düne mit Kamm
   * statt einer flachen Stufe)
   */
  ridge: { from: [-26, -48] as Spot, to: [-17, -32] as Spot, half: 1.5, crest: 0.5 },
  /**
   * Die kleinen Dünen (alle außer der großen) tragen seit #217 Review B innen (Halbmesser ihrer Ellipse unter `duneCrest`)
   * einen Buckel eine Stufe höher: rund wie eine Düne, keine flache Terrasse
   */
  duneCrest: 0.5,
  /**
   * Türnische der Pyramide (frei und begehbar, Stufe 1: die schlafende Tür, später der Port ins Innere): in der Mitte
   * ihrer Südseite, Felder quer `x0` … `x1`, `depth` Reihen tief in die Pyramide
   */
  door: { x0: -1, x1: 0, depth: 2 },
  /**
   * Pyramiden-Vorplatz vor der Tür, mit Steinplatten (Halt 3 der Dattelbahn, Weg aus sechs Feuerschalen): ein Rechteck,
   * Grenzen eingeschlossen; im Süden trifft ihn der Ringweg
   */
  forecourt: { x0: -9, y0: -38, x1: 8, y1: -23 },
  /**
   * Die sechs Feuerschalen (Aufgabe 11 zündet sie an; bis dahin Platzhalter): zwei große links und rechts der Tür, vier
   * kleinere am Weg zur Tür. Ihre Felder sind nie begehbar. Der Weg zur Tür (`walk`: quer `x0` … `x1`) bleibt frei
   */
  bowls: {
    door: [
      [-3, -23],
      [2, -23],
    ] as readonly Spot[],
    way: [
      [-4, -27],
      [3, -27],
      [-4, -31],
      [3, -31],
    ] as readonly Spot[],
    walk: { x0: -1, x1: 0 },
  },
  /**
   * Pyramidenplatte und Eingang (Aufgabe 11c, Wunsch des Vaters vom 24.12.2026): die goldene Platte mitten auf dem
   * Vorplatz zwischen den vier Feuerschalen am Weg, mit Blick auf die Tür (`plate`, begehbar: Steht die Figur darauf,
   * dreht die Kamera in 3D zum Eingang); die breite Treppe aus drei flachen Stufen vor der Türnische (`stairs`, die
   * oberste an der Pyramide, begehbar wie die Nische dahinter, die ihr Absatz ist); die Sockel der liegenden und der
   * sitzenden Katze links und rechts der Treppe (`socles`, fest; ihr hinteres Feld ist Pyramide); die Felder der Pyramide
   * in ihren beiden vorderen Reihen, die Vorhalle und Fassade des Eingangs werden (`facade`: quer `x0` … `x1`). Alles
   * spiegelgleich zur Mittellinie des Wegs (quer −1 und 0)
   */
  entrance: {
    plate: { x0: -1, x1: 0, v: -29 },
    stairs: { x0: -2, x1: 1, y0: -25, y1: -23 },
    socles: [
      [-5, -23],
      [-4, -23],
      [3, -23],
      [4, -23],
    ] as readonly Spot[],
    facade: { x0: -6, x1: 5 },
  },
  /**
   * Die drei Halte der Dattelbahn (Aufgabe 8, Rundfahrt „Schleife mit Halten“): an der Oase, an der Dünenrutsche und auf
   * dem Pyramiden-Vorplatz; je `stopPad` Felder ringsum eben und frei. Hier liegt die Bohle mit dem Schild (`dattelhalt`,
   * begehbar), gleich daneben auf dem Gleis der Sitz (`bahn.seats`). Seit Aufgabe 8 liegt der Halt an der Rutsche ein Feld
   * weiter östlich (vorher (21, −72)): So läuft das Gleis zwischen Ringweg und großer Düne hindurch, ohne den Ringweg
   * entlangzufahren
   */
  stops: { oase: [9, -82] as Spot, rutsche: [22, -72] as Spot, vorplatz: [-4, -36] as Spot },
  stopPad: 1,
  /**
   * Die Dattelbahn (Aufgabe 8, Entwurf „Rundfahrt: die Dattelbahn“): ein niedriges Bohlengleis einmal rund durch die
   * Wüste, durch die Wegpunkte `loop` (der erste und der letzte der Sitz an der Oase), jede Ecke ein Bogen mit Halbmesser
   * `bend` (mindestens 3). Von der Oase nach Osten, an der Dünenrutsche zwischen Ringweg und großer Düne nach Norden, am
   * Sandsteinfelsen vorbei auf den Pyramiden-Vorplatz, über ihn nach Westen (Blick auf die Pyramidenspitze), über den
   * Kamm der singenden Düne, am Kakteengarten vorbei nach Süden, nördlich der Palmen durch den Palmenhain und über Ringweg
   * und Sandspur zurück zur Oase. Die Sitze der drei Halte liegen je auf einem geraden Stück, gleich neben der Bohle ihres
   * Halts (`stops`), in der Reihe Oase, Rutsche, Vorplatz. Das Gleis bleibt begehbar: Man geht darüber wie über einen Weg
   */
  bahn: {
    loop: [
      [9, -81],
      [21, -81],
      [21, -46],
      [14, -37],
      [-21, -37],
      [-21, -73],
      [-1, -73],
      [6, -81],
      [9, -81],
    ] as readonly Spot[],
    bend: 5,
    seats: { oase: [9, -81] as Spot, rutsche: [21, -72] as Spot, vorplatz: [-4, -37] as Spot },
  },
  /**
   * Die Dünenrutsche (Aufgabe 6, Entwurf Teil C „Rutsche“, Skizze 6): vom Startplatz mit der Palmblatt-Schale mitten auf
   * dem Gipfel der großen Düne (`from`) in zwei weiten Bögen über die Wegpunkte `via` hinab bis ins Sandkissen im Sand
   * (`to`), nur bergab, mindestens 3 Felder Halbmesser. Im Grundriss bleiben die Felder der Linie und ihre Nachbarn
   * frei (`keep`); die Felder unter dem Bogen setzt der Bau (worlds/sand/mitwachsen-sand-rutsche-place.ts)
   */
  slide: {
    from: [25, -57] as Spot,
    via: [
      [25, -60],
      [23, -66],
    ] as readonly Spot[],
    to: [23, -69] as Spot,
  },
  /**
   * Die große Düne ist ein runder Hügel (Aufgabe 6, damit die Rutsche hinabgleitet): je Ring eine Stufe höher, innen
   * (Halbmesser ihrer Ellipse unter `tiers[0]`) zwei, auf dem Gipfel (unter `tiers[1]`) drei Stufen über dem Sand.
   * Stufen höchstens eins, rundum begehbar. Auf der Rückseite führt eine Treppe aus Sandsteinplatten (`stair`, begehbar,
   * `duenenstufe`) gerade hinauf bis an den Startplatz
   */
  hill: { tiers: [0.72, 0.42] as const, stair: { from: [25, -51] as Spot, to: [25, -56] as Spot } },
  /**
   * Die Orte der Wüste (Entwurf B, Plan von oben, und C, Lieblingsorte der Arten): Kreise um `at` mit Halbmesser `r`.
   * Das erste Tier jeder Art wohnt später an seinem (Aufgabe 4): Kamel am Wasserloch, Fennek auf dem Spurenfeld,
   * Springmaus im Kakteengarten, Strauß am großen Dünenkamm, Sandflughuhn am Rand des Wasserlochs, Oryx an der singenden
   * Düne, Klippschliefer am Sandsteinfelsen, Chamäleon bei den Klangkrügen. Dazu Sandburg-Platz und Erdmännchenbau
   */
  places: {
    oase: { at: [-8, -80] as Spot, r: 9 },
    wasserloch: { at: [-13, -80] as Spot, r: 5 },
    spurenfeld: { at: [0, -60] as Spot, r: 6 },
    kakteengarten: { at: [-25, -60] as Spot, r: 4 },
    duenenkamm: { at: [25, -58] as Spot, r: 5 },
    singende: { at: [-22, -40] as Spot, r: 5 },
    felsen: { at: [20, -38] as Spot, r: 4 },
    kruege: { at: [-8, -48] as Spot, r: 3 },
    sandburg: { at: [8, -48] as Spot, r: 3 },
    erdmaennchen: { at: [-18, -70] as Spot, r: 2 },
  },
  /**
   * Lieblingsorte der acht Arten (Aufgabe 4, Entwurf Teil C, „wohnt …“): Das erste Tier jeder Art wohnt dort, die anderen
   * drei verteilt der Seed über die ganze Wüste (`spawnsOf` in src/scripts/games/worlds/sand/mitwachsen-sand-tiere.ts).
   * `place` ist der Ort (`places`), `at` der Platz darin [quer, nach Norden]; mit `near` zählt das Ding dieser Art, das
   * dem Platz am nächsten liegt, und dort der nächste freie Wohnplatz. Das Kamel am Wasserloch der Oase (Nordufer, wo es
   * nach dem Ritual liegt), der Fennek auf dem Spurenfeld, die Springmaus im Kakteengarten, der Strauß am großen
   * Dünenkamm, das Sandflughuhn am Rand des Wasserlochs (Westufer), der Oryx an der singenden Düne, der Klippschliefer am
   * Sandsteinfelsen, das Chamäleon bei den Klangkrügen
   */
  animals: [
    { species: 'kamel', place: 'wasserloch', at: [-14, -77] },
    { species: 'fennek', place: 'spurenfeld', at: [0, -60] },
    { species: 'springmaus', place: 'kakteengarten', at: [-25, -60] },
    { species: 'strauss', place: 'duenenkamm', at: [25, -58] },
    { species: 'sandflughuhn', place: 'wasserloch', at: [-16, -82] },
    { species: 'oryx', place: 'singende', at: [-22, -40] },
    { species: 'klippschliefer', place: 'felsen', at: [20, -37], near: 'sandfels' },
    { species: 'chamaeleon', place: 'kruege', at: [-8, -48] },
  ] satisfies readonly SandHaunt[],
  /** Der Sandsteinfelsen (fest, Entwurf B Nr. 8; Bogen-Echo mit Aufgabe 5) */
  rocks: [
    [19, -38],
    [20, -38],
    [21, -38],
    [20, -37],
    [21, -39],
  ] as readonly Spot[],
  /**
   * Platz des Klangsteins des Sandtors (zweite Fassung `sand-offen`, Aufgabe 10): an der Sandspur gleich hinter der
   * Mündung, links von ihr (seit Aufgabe 10; vorher rechts bei [6, −87]: Dort engte er die Mündung ein, und der
   * Sandsegler aus Aufgabe 9 fand mit dem Stein in keinem Seed mehr eine Strecke; links liegt er neben keiner Strecke,
   * gemessen: kein Halt des Seglers rückt)
   */
  gateStone: [-2, -88] as Spot,
  /**
   * Die Oase ums Zeltbett (Aufgabe 3, Zuhause; Entwurf B „Ankunft: die kleine Oase“ und C „Futter und Wasser“): der
   * Schöpfrad-Brunnen gleich am Ostufer des Wasserlochs (`well`), vier Dattelpalmen rund ums Wasserloch (`palms`) und drei
   * runde Kakteen mit Kaktusfeigen (`cacti`) südlich und westlich davon. Alle im Ort `oase`, auf Sand, außerhalb des
   * Kreises des Zuhauses (`home`): So liegen sie in jeder Lage der Wüste gleich und treffen nie Bett, Tröge oder Zelt,
   * die im Raster der Karte ans Bett gelegt werden (`HOMES.sand`). Je ein Feld, fest; ringsum bleibt Platz zum Gehen
   */
  oasis: {
    well: [-10, -81] as Spot,
    palms: [
      [-12, -85],
      [-17, -80],
      [-13, -76],
      [-9, -77],
    ] as readonly Spot[],
    cacti: [
      [-10, -87],
      [-15, -85],
      [-17, -82],
    ] as readonly Spot[],
  },
  /**
   * Orte, die antworten (Aufgabe 5, Entwurf Teil C „Orte, die antworten“), je Feld fest, ringsum Platz zum Gehen:
   * - `kruege`: die fünf Klangkrüge in einer Reihe mit Lücken nördlich vom Platz des Chamäleons (C4 D4 E4 G4 A4 von links,
   *   `note` 0 … 4);
   * - `burg`: die Sandburg mit dem Förmchen auf dem Sandburg-Platz;
   * - `garten`: vier runde Kakteen im Kakteengarten über Eck um den Platz der Springmaus, mit einer Knospe (gießen: sie
   *   blüht bis zum Abend);
   * - `bau`: der Erdmännchenbau bei der Oase, ein Sandhügel mit drei Löchern (`near` Felder um ihn: die Köpfe ploppen);
   * - `gipfel`: der Kamm der großen Düne, so weit innen in ihrer Ellipse (`r` ihres Maßes), Glitzerspur zur Pyramide
   */
  orte: {
    kruege: [
      [-12, -45],
      [-10, -45],
      [-8, -45],
      [-6, -45],
      [-4, -45],
    ] as readonly Spot[],
    burg: [8, -47] as Spot,
    garten: [
      [-27, -62],
      [-23, -62],
      [-27, -58],
      [-23, -58],
    ] as readonly Spot[],
    bau: [-18, -70] as Spot,
    near: 2,
    gipfel: 0.3,
  },
  /**
   * Buddelstellen (Aufgabe 11b, Wunsch von Jonas, entschieden am 24.12.2026): sechs feste Stellen mit weichem, gewelltem
   * Sand, je ein Feld auf freiem Sand (nicht auf Weg, Düne, Pflaster oder Gleis, nicht im Wasser, nicht an der Pyramide
   * und nicht in der freien Stelle für ihr Inneres), über die ganze Wüste verteilt und mindestens `gap` Felder
   * auseinander: zwei innen im Ring (westlich vom Spurenfeld, südöstlich davon), eine außen zwischen Kakteengarten und
   * singender Düne, zwei links und rechts vor dem Pyramiden-Vorplatz, eine östlich der Oase. Die Nummer der Stelle ist
   * auch die ihres Funds (`FUNDE` in mitwachsen-sand-buddel.ts)
   */
  buddel: [
    [-12, -56],
    [6, -68],
    [-28, -52],
    [-16, -28],
    [14, -28],
    [16, -74],
  ] as readonly Spot[],
  /** so viele Felder liegen zwei Buddelstellen mindestens auseinander (Schachbrett) */
  buddelGap: 8,
  /**
   * Boden lebendiger (#336 R2, Rückmeldung vom 28.12.2026, Vorschlag A): Gut drei Viertel der Wüste waren gleicher, flacher
   * Sand. Jetzt liegen auf freiem Sand (`floor` im Grundriss, nicht in einem Ort, nicht an einer Buddelstelle) flache
   * Zeichen, je Feld fest (`Cell.floor`, src/scripts/games/worlds/sand/mitwachsen-sand-boden.ts):
   * - `riffel`: Windrippeln in großen weichen Flecken (Ellipsen um `at`, Halbachsen `rx` × `ry`, am Rand ausgefranst);
   * - `ton`: eine helle Tonpfanne mit Rissen wie Puzzleteile zwischen Oase und Dünenkamm (eine Ellipse);
   * - `kies`: Kiesflecken am Fuß der Sandberge (Felder gleich neben dem Rand, wo ein weiches Rauschen mit `scale` Feldern
   *   über `cut` liegt).
   * Alles flach und begehbar, keine Körper, keine Töne; der Boden bleibt Sand (Fußspuren bleiben sichtbar)
   */
  boden: {
    riffel: [
      { at: [-30, -46], rx: 4.5, ry: 6 },
      { at: [-15, -52], rx: 3.5, ry: 3 },
      { at: [-22, -27], rx: 4.5, ry: 3.5 },
      { at: [17, -27], rx: 4, ry: 3 },
      { at: [29, -45], rx: 4, ry: 5 },
      { at: [3, -51], rx: 3.5, ry: 3 },
      { at: [-28, -68], rx: 3.5, ry: 4 },
    ] as readonly { at: Spot; rx: number; ry: number }[],
    ton: { at: [11, -64] as Spot, rx: 3.8, ry: 2.4 },
    kies: { scale: 3.5, cut: 0.55 },
  },
  /**
   * Sechs bis acht kleine feste Gruppen (#336 R2, Vorschlag B; vom Vater am 29.12.2026 entschieden): je eine in jeder
   * großen leeren Fläche zwischen den Orten, an festen Stellen [quer, nach Norden], gleich in jeder Welt wie die Orte; sie
   * rufen nicht, Glitzi führt nicht hin (nur schön anzusehen, keine Sehenswürdigkeit). Hohes nur weit weg von der Oase
   * (dort ist die Bildrate am kleinsten):
   * - `akazien`: drei Schirmakazien (Stamm fest, flache Krone ohne Schatten, über der Figur durchscheinend); unter jeder
   *   wohnt ein weiteres Tier der Art `gast` (Oryx oder Strauß) und ruht dort zu Beginn jedes Spiels (`gaeste`), bis es
   *   umherläuft;
   * - `saeule`: die umgefallene Sandsteinsäule, drei Felder lang von West nach Ost um die Mitte, halb im Sand, mit eigener
   *   Hieroglyphe; neben ihr wohnt ein weiterer Klippschliefer;
   * - `gras`: zwei Mal Gras und Steine: drei Büschel Wüstengras in Ocker (begehbar, wiegt sich beim Hineinlaufen) und zwei
   *   runde Steine (fest), je Stück relativ zur Mitte (`grasAt`, `steinAt`);
   * - `kakteen`: drei schlanke Säulenkakteen mit runden Armen, ohne Stacheln (je Stück relativ zur Mitte, `kaktusAt`)
   */
  gruppen: {
    akazien: [
      { at: [-24, -33] as Spot, gast: 'oryx', shade: [1, -1] as Spot },
      { at: [20, -31] as Spot, gast: 'strauss', shade: [-1, -1] as Spot },
      { at: [27, -45] as Spot, gast: 'strauss', shade: [1, -1] as Spot },
    ],
    saeule: { at: [12, -33] as Spot, gast: [0, -1] as Spot },
    gras: [[-1, -50] as Spot, [0, -69] as Spot],
    grasAt: [
      [-1, 0],
      [1, 0],
      [0, -1],
    ] as readonly Spot[],
    steinAt: [
      [0, 0],
      [2, -1],
    ] as readonly Spot[],
    kakteen: [-26, -67] as Spot,
    kaktusAt: [
      [-1, 0],
      [1, 0],
      [0, 2],
    ] as readonly Spot[],
  },
} as const;

/**
 * Farben der Wüste (Entwurf: Sandgelb, Ocker, Sandstein; Gold nur für Aktion, Schmuck in Vanille, Hellgelb, Bernstein):
 * die Sandberge am Rand (seit der Nachbesserung „heller und runder“ von Aufgabe 2b helle, warme Sandtöne: oben je Fläche
 * nach Neigung zur Sonne und Höhe aus `bergHang`, die Seiten `berg`, der Kamm `kamm`; den Kontrast 3 : 1 zum begehbaren
 * Sand, `PAL_SAND`, trägt seit „Sockel abschwächen“ nur ein dünner Saum am Fuß, `bergFuss`, an jeder Kante eines
 * Sandbergs zu einem Feld, auf dem man steht; am Weg noch dunkler, `bergPfad`, gegen jeden Ton des Wegs,
 * `PAL_PATH`; gemessen, wie 2D es zeichnet, Test in worlds/sand/mitwachsen-sand-berg.test.ts), bis zu ihren Aufgaben als
 * Platzhalter die Fußfelder der Pyramide als niedrige Stufe aus Sandstein (`pyramid`; Aufgabe 11), die Plätze der
 * Feuerschalen als flacher Stein (`bowl`; Aufgabe 11), der Sandsteinfelsen (`rock`). Auf der Karte die Sandberge im Ton
 * des Saums (`SAND_MAP` in mitwachsen-map.ts, Test): klein ist der helle Hang vom Sand kaum zu unterscheiden
 */
export const SAND_COLORS = {
  /** Sandberg: Seite (tiefer im Wall, wo sie zu sehen ist) und oben der mittlere Ton des Hangs */
  berg: ['#d2a368', '#d6aa70'] as const,
  /**
   * Oben je Fläche (Viertel eines Felds) vom Schatten zum Licht: nach der Neigung zur Sonne (Sonne links oben vorn wie in
   * 3D) und etwas nach der Höhe; warm und ein wenig tiefer als der begehbare Sand, kein Braun
   */
  bergHang: ['#c99a5e', '#d1a468', '#d6aa70', '#dcb37b', '#e2bc86', '#e8c691'] as const,
  /**
   * Kammlinie: ein schmaler Grat flach auf den Kämmen, nur wenig heller als der hellste Ton des Hangs; so liest man die
   * runde Form auch von weitem
   */
  kamm: '#eed3a2',
  /**
   * Dünner dunkler Saum am Fuß (Seiten, oben): wo ein Sandberg an ein Feld grenzt, auf dem man steht, an dieser Kante auf
   * dem Hang (davor läuft der Hang bis auf den Boden aus, kein Sockel); mindestens 3 : 1 gegen jeden Ton des Sands, so wie
   * 2D und 3D es zeichnen
   */
  bergFuss: ['#a26b37', '#7a4d27'] as const,
  /**
   * Dunkler Saum am Weg (Sandspur, Ringweg): noch dunkler, damit der Weg auch neben ihm 3 : 1
   * hat (der Weg ist dunkler als der Sand)
   */
  bergPfad: ['#56371c', '#4e3118'] as const,
  /**
   * Sandfahne auf einem Gipfel: Ocker, tiefer als der helle Hang (so sieht man sie vor ihm wie vor dem Himmel), und heller
   * Sand im Wechsel, durchscheinend (`RideBody.veil`), nie Gold
   */
  fahne: ['#d39f5e', '#ecd09c'] as const,
  pyramid: ['#a87b45', '#b98a52'] as const,
  // ——— Oase (Aufgabe 3): Zelt in Creme und Orange (Apricot, deutlich kein Gold), Palmen, Kakteen, Brunnen, Tröge ———
  /** Bahnen des Zeltdachs und der Rückwand im Wechsel: Creme und Apricot (Seite, Oberseite) */
  zeltCreme: ['#e9d9b8', '#f6ead0'] as const,
  zeltApricot: ['#d88b5c', '#e39a64'] as const,
  /** Stangen, Rahmen des Zeltbetts und Futtertrog: helles Palmholz */
  palmholz: ['#b08a5a', '#c9a36e'] as const,
  /** Gebundene Seitenbahn, Knauf: Vanille (Schmuck, nie Gold) */
  vanille: '#fbe9a6',
  /** Dattelpalme: Stamm in Ringen, Wedel in Grün etwas olivig wie in der Wüste */
  stamm: ['#a8804e', '#b88f58', '#c9a066'] as const,
  wedel: ['#4f8f3a', '#6aae4c'] as const,
  /** Runder Kaktus ohne Stacheln: weiches Salbeigrün, Blüten Vanille */
  kaktus: ['#5f9a5a', '#7db872'] as const,
  /** Schöpfrad-Brunnen: heller Sandstein, Rad und Schöpfkästen aus Holz, Wasser */
  brunnenStein: ['#b8a68a', '#cdbd9f'] as const,
  rad: ['#9a7448', '#b08a5a'] as const,
  wasser: ['#4fb3c9', '#7fd3e0'] as const,
  /** Wasserbecken aus Ton und sein Fuß */
  ton: ['#c99a62', '#dcb47e'] as const,
  bowl: ['#665849', '#7a6a5c'] as const,
  /**
   * Der Sandsteinfelsen (seit #217 Review B rund und geschichtet statt aus Kisten): Seiten der Schichten im Wechsel
   * dunkel und hell (so liest man die Schichten), oben der helle Ton
   */
  rock: ['#93603d', '#a8714a'] as const,
  /** Helles Band zwischen den Schichten des Sandsteinfelsens (Seite, oben) */
  rockBand: ['#b9844f', '#c8935c'] as const,
  /**
   * Weiche Dünen im Inneren (#217 Review B, in der Bauart des Rands, mitwachsen-sand-duene-look.ts): oben je Viertel vom
   * Schatten zum Licht nach der Neigung zur Sonne (`hangTone`, dieselbe Stelle wie am Rand); der mittlere Ton (Stelle 3,
   * ein ebenes Viertel) ist der Sand, auf dem man steht (`PAL_SAND` im Mittel), so geht die Düne ohne Kante in den Sand
   * über; die Seiten im Ton des Sands im Schatten
   */
  duene: ['#cdb57c', '#d5be85', '#dbc58b', '#e1cc92', '#e8d59f', '#eedcab'] as const,
  // ——— Orte, die antworten (Aufgabe 5) ———
  /**
   * Klangkrüge aus Ton, je in einem Farbton des Chamäleons (Salbeigrün, Blattgrün, Gelbgrün, Sandgelb, helles Apricot:
   * Nummern in `CHAMAELEON_HUES`, mitwachsen-sand-models.ts); tippt das Kind einen Krug, nimmt das Chamäleon in der Nähe
   * diesen Ton an (`CHAMAELEON_TINTS` hat dieselben Nummern)
   */
  krug: [0, 1, 3, 4, 5] as const,
  /** Rand und Hals der Krüge: heller Ton */
  krugRand: '#ead2a8',
  /** Sandburg und ihre Türme: feuchter, etwas dunklerer Sand; Förmchen aus Palmholz, Fähnchen aus Palmblatt */
  burg: ['#c89a62', '#d8ae76'] as const,
  /** Kakteen des Kakteengartens: etwas blauer als die der Oase; Knospe Salbei, Blüte Rosa mit Vanille in der Mitte */
  garten: ['#5a9488', '#74b0a0'] as const,
  knospe: '#9ec48a',
  bluete: ['#f2b6c6', '#f8d2dc'] as const,
  /** Erdmännchenbau: ein Hügel aus dunklerem Sand, die Löcher fast schwarz-braun; Köpfe sandfarben mit dunklen Augenflecken */
  bau: ['#b98d58', '#c99d66'] as const,
  loch: '#4a3523',
  erdmaennchen: ['#d0aa72', '#e2c08c'] as const,
  augenfleck: '#5a4030',
  /** Halt der Dattelbahn (Platzhalter bis Aufgabe 8): Bohle aus Palmholz, Schild in Vanille mit einer Dattel */
  dattel: '#7a4a26',
  /** Sandkörner, die bei den Antworten hüpfen, rieseln und tanzen: dunkler Ocker, Bernstein und fast Weiß, damit man sie auf dem Sand sieht */
  korn: ['#a8743a', '#d49a52', '#fff2d0'] as const,
  /** Glitzerspur vom Gipfel der großen Düne zur Pyramide: Vanille, Rosa und Himmelblau wie Glitzis Funken (kein Gold) */
  glitzer: ['#fbe9a6', '#f29ab8', '#9fd8f0'] as const,
  /** Tropfen am Brunnen und am Wasserloch */
  tropfen: '#9fdcec',
  /** Fußspuren im Sand (Spurenfeld und überall auf dem Sand): warmer Schatten, halb durchsichtig gezeichnet, kein Gold */
  spur: '#8a5a2e',
  // ——— Boden lebendiger (#336 R2): alles heller als die Fußspur und dunkler als der helle Pfad, mit Abstand (Test) ———
  /** Windrippeln: heller Kamm und schmaler Schatten dahinter, nah am Sand (`PAL_SAND`) */
  riffel: ['#eddca8', '#d6bf86'] as const,
  /**
   * Tonpfanne: hell und glatt (Seite, oben), Risse wie Puzzleteile. Oben so dunkel wie der Sand gegen den Pfad (etwa
   * 1,2:1), damit die große flache Fläche nicht als Pfad oder Platz gelesen wird
   */
  tonpfanne: ['#d8c19c', '#e2cba4'] as const,
  tonRiss: '#b8996c',
  /** Kiesel am Fuß der Sandberge: grau-braun und hell */
  kies: ['#a99474', '#8f7c62', '#cbb994'] as const,
  // ——— Feste Gruppen (#336 R2) ———
  /** Schirmakazie: Rinde (Seite, oben) und die flache Krone in Olivgrün (zwei Töne) */
  akazieStamm: ['#7d5a3c', '#93704c'] as const,
  akazieKrone: ['#66793c', '#7f934b'] as const,
  /** Umgefallene Säule aus hellem Sandstein, Bänder am Kapitell, die eigene Hieroglyphe in Umbra und Türkis */
  saeule: ['#d4b47c', '#e4c895'] as const,
  saeuleBand: ['#c49a62', '#d2a96f'] as const,
  glyphe: ['#6b4a2e', '#3d8c8a'] as const,
  /** Schlanke Säulenkakteen ohne Stacheln: kühles Grün, Rippen etwas dunkler */
  saeulenkaktus: ['#5c9a6a', '#78b582'] as const,
  /** Wüstengras in Ocker (drei Töne) und die runden Steine daneben */
  gras: ['#b0863c', '#c99e4c', '#dcb666'] as const,
  rundstein: ['#a49783', '#bcae99'] as const,
  // ——— Kleines, das sich bewegt (#336 R2, Vorschlag C) ———
  /** Steppenläufer: Zweige in Braun bis hellem Stroh */
  steppenlaeufer: ['#94723f', '#b38f58', '#d0ad75'] as const,
  /**
   * Sandrose: Blätter in zartem Rosa, innen etwas kräftiger; beim Finden funkeln Himmelblau und Rosa wie Glitzis Funken
   * (kein Gold; Vanille verschwand auf dem hellen Sand)
   */
  sandrose: ['#e3a59a', '#f2c6ba', '#d28b80'] as const,
  funkeln: ['#9fd8f0', '#f29ab8'] as const,
};

/** Kennung eines Orts der Wüste (`SAND.places`) */
export type SandPlace = keyof typeof SAND.places;

/**
 * Lieblingsort einer Art (`SAND.animals`, Aufgabe 4): ihr Ort, der Platz darin und, wenn es eins gibt, das Ding, an dem
 * sie wohnt (der Sandsteinfelsen)
 */
export type SandHaunt = {
  species: SandSpeciesId;
  place: 'wasserloch' | 'spurenfeld' | 'kakteengarten' | 'duenenkamm' | 'singende' | 'felsen' | 'kruege';
  at: Spot;
  near?: 'sandfels';
};

/**
 * Platz der Wüste auf der gemeinsamen Karte (`Region.room`): Halbachsen der Ellipse um alles, was zur Gegend gehört
 * (Fläche, Sandberge, Pyramide, freie Stelle für das Innere), dazu der Abstand `gap`. Gemessen in Aufgabe 0: ohne das
 * Innere reichten 40 × 55 (die Wüste ohne Pyramide braucht 38 × 46; die Ellipse wächst stärker als die 12 Reihen der
 * Welt, weil sie oben schmal wird); mit ihm 51 × 95, damit Stufe 2 die Welten nicht noch einmal verschiebt (Entwurf,
 * „Teil E“). Vom Vater bestätigt am 20.12.2026 (#217): Die Wüste wird nicht kleiner, die freie Stelle bleibt
 */
export const SAND_ROOM = { rx: 51, ry: 95, gap: SAND.gap } as const;

/**
 * Das Zeltbett (Aufgabe 3, über `bedFrame` in 2D und 3D): niedrig (`low`, ein flaches Kopfteil ohne hohe Pfosten), Rahmen
 * aus hellem Palmholz, Decke in Apricot wie die Bahnen des Zelts
 */
export const SAND_BED = ['#b08a5a', '#c9a36e', 'holz', '#e39a64', 'low'] as const;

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
