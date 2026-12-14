// Wald-Welt „Der Baumwald“: Maße, Gegenden, Riesenbaum mit Hügel, Ringweg, Bach mit Trittsteinen und Biberdamm,
// Biberteich, Baumgruppen und freigehaltene Plätze (Plan docs/games/waldwelt.md, Aufgabe 1 „Gegend, Grundriss und
// Bäume“, #147). Nur das Welt-Paket der Wald-Welt (src/scripts/games/worlds/wald/) liest diese Daten; es wird
// nachgeladen. Alle Lagen [quer, vom Riesenbaum weg] relativ zur Mitte der Welt, dem Riesenbaum (quer: links negativ;
// das Tor liegt im Süden, bei negativen Werten), wie die Koordinaten des Entwurfs (Abschnitt D).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { WaldSpeciesId } from '../../mitwachsen-wald';

/** Eine Lage [quer, vom Riesenbaum weg zum Norden] */
export type Spot = readonly [number, number];

/**
 * Lieblingsort einer Art (`WALD.animals`, Aufgabe 4): Platz und, wenn es eins gibt, das Ding, an dem sie wohnt
 * (Biberburg, hohler Weidenstumpf)
 */
export type WaldHaunt = { species: WaldSpeciesId; at: Spot; near?: 'biberburg' | 'weidenstumpf' };

/** Baumart einer Gruppe im Wald: nur die feinen Modelle aus mitwachsen-tree-look.ts, nie der rote Herbstbaum */
export type WaldTree = 'oak' | 'birch' | 'pine' | 'autumn';

/**
 * Eine Baumgruppe an einem Ort (Entwurf Abschnitt D, „Bäume als Hauptdarsteller“, Regel 7: Gruppen statt Streu): um
 * `at` im Umkreis `r` stehen bis zu `count` Bäume der Arten `kinds` (abwechselnd), fest gesetzt (unabhängig vom Seed);
 * `first` steht genau auf `at` (der Kauzbaum, die größte Tanne)
 */
export type Grove = { at: Spot; r: number; count: number; kinds: readonly WaldTree[]; first?: true };

/** Kennung einer Gegend des Waldes (Plan von oben, Orte 2 bis 9) */
export type ZoneId = 'lichtung' | 'eichenhain' | 'kauzbaum' | 'tannenecke';

/**
 * Der Baumwald hinter dem Tor im Spechtbaum (Entwurf Abschnitt D, Leitidee „Rund um den Riesenbaum“): ein fast runder
 * Waldkessel, in der Mitte der Riesenbaum auf einem flachen Hügel (eine Stufe), darum der Ringweg; vorn links das
 * Waldbett im hohlen Fuß eines dicken Baums, links die Blätterlichtung, links hinten der Eichenhain, hinten der
 * Kauzbaum, rechts hinten die Tannenecke mit der Quelle, rechts außerhalb des Rings der kurze Bach mit Trittsteinen und
 * Biberdamm bis in den Biberteich. Ringsum das Tannendickicht als Rand (Aufgabe 2 baut es aus). Nichts teilt die Welt:
 * Der Bach berührt weder den Rand noch die Mitte, um Quelle und Teich herum kommt man auch.
 */
export const WALD = {
  /**
   * Halbachsen der Fläche um den Riesenbaum (ohne Rand): etwa 70 × 72 Felder, fast rund (Entwurf: „etwa 80 × 84 Felder
   * samt Rand“, mit `ry` 36 statt 40, dem Ausweg des Entwurfs, wenn die Wege zu lang werden). Hinten links und rechts schneidet `corner` die Ecken ab: Bis dorthin wären es vom Bett aus über 80
   * Schritte (Entwurf: „kein Feld weiter als 80 Schritte vom Bett“)
   */
  shape: { rx: 35, ry: 36 },
  /** quer plus vom Riesenbaum weg höchstens so viel (|quer| + Norden ≤ `corner`): die beiden hinteren Ecken abgerundet */
  corner: 44,
  /** so viele Felder Tannendickicht ringsum außerhalb der Fläche (gezählt wie ein Schritt, auch schräg) */
  margin: 3,
  /** so viele Felder Abstand hält der Wald vom Felsring, von anderen Gängen und Welten */
  gap: 2,
  /** Höhe des Waldbodens; der Hügel des Riesenbaums liegt eine Stufe höher, Bach und Teich eine tiefer (0) */
  floor: 1,
  /**
   * Der Riesenbaum in der Mitte: Stamm `trunk` × `trunk` Felder (fest, Rinde), auf einem flachen Hügel (Radius `hill`,
   * eine Stufe hoch). Wurzeln `roots` laufen vom Stamm schräg nach außen; die große Wurzel nach Westen `arch` hebt sich
   * auf drei Feldern vom Boden: der Wurzelbogen, ein offener Durchgang, drei Felder breit (Entwurf D). Seit Aufgabe 5
   * (Rückmeldung des Vaters vom 11.12.2026: „man kann nicht über die Wurzeln gehen“) sind alle Wurzeln flache Buckel,
   * über die man läuft; fest sind nur die beiden Füße des Bogens gleich neben dem Durchgang
   */
  tree: {
    trunk: 6,
    hill: 10,
    roots: [
      [
        [-4, -4],
        [-5, -5],
        [-6, -6],
      ],
      [
        [3, -4],
        [4, -5],
        [5, -6],
      ],
      [
        [3, 3],
        [4, 4],
        [5, 5],
      ],
      [
        [-4, 3],
        [-5, 4],
        [-6, 5],
      ],
    ] as readonly (readonly Spot[])[],
    /** die große Wurzel nach Westen: fest von quer −4 bis `to`, außer im Bogen (`from` … `from` − 2), dort begehbar */
    arch: { v: 0, to: -10, from: -6 },
    /**
     * Die Krone (seit #161 Aufgabe B1, Rückmeldung des Vaters vom 12.12.2026 „flacher, aber breiter … schön grün“): ein
     * breites, flaches Blätterdach in Grüntönen über dem ganzen Hügel, wie ein Schirm. Ihre Unterseite liegt `base`
     * Blöcke über dem Hügel (Figur und Tiere laufen darunter, wie unter den kleinen Bäumen wird das Laub über ihnen
     * durchscheinend), ihre Oberseite ist ganz eben auf `top` Blöcken: Dort soll man mit dem Seilzug hinauf und
     * herumlaufen (#161 Aufgabe B3). Sie deckt jedes Feld, dessen Mitte höchstens `r` Felder von der Mitte des Stamms
     * liegt (20 Felder breit, bis an den Rand des Hügels), außer zum Tor hin: Felder, deren Mitte mehr als `cut` Felder vom Stamm zum Tor hin liegt,
     * bleiben frei, dort stehen die Station der Eichelgondel unter freiem Himmel und ihre Gerade beim Ab- und Aufsetzen.
     * Sie bleibt das Größte der Welt (mehr Fläche als alles andere, höher als jeder feine Baum) und liegt ganz über dem
     * Hügel, weg vom Ringweg. Bis #161 war sie golden und hoch (zuletzt 2,4 bis 6,4 Blöcke, zwölf Felder breit), die
     * Kamera rückte dafür zurück; das Zoomen ist wieder heraus. Die Spechtlöcher (`holes`, ein Loch je junger Specht,
     * Aufgabe 4) sitzen am Stamm auf `holeAt` Blöcken, unter der Krone
     */
    crown: { r: 9.6, cut: 6, base: 2.5, top: 3.6 },
    holes: 4,
    holeAt: 0.8,
  },
  /**
   * Station der Eichelgondel am Südfuß des Riesenbaums, am Boden (Aufgabe 6): `r` Felder ringsum eben und frei, auf dem
   * Hügel
   */
  station: { at: [0, -8] as Spot, r: 1 },
  /**
   * Die Eichelgondel (Aufgabe 6, Entwurf E „Rundfahrt: die Eichelgondel“; Regeln in
   * worlds/wald/mitwachsen-gondel.ts): Sie steht auf der Station (`station.at`), davor zur Ankunft hin die drei
   * Baumscheiben der Runden `stones` (1 bis 3, auf der Station). Die Runde `loop` als Wegpunkte, gerundet zu Bögen: vom
   * Halt nach rechts zum Biberdamm, den Bach hinauf, im Bogen hinter der Krone des Riesenbaums herum (fast 10 Felder
   * von der Mitte des Stamms, am Rand des Blätterdachs vorbei, #161 Aufgabe B1), über die Blätterlichtung und von links
   * zurück auf die Station; geschlossen, ohne Kreuzung, an der Station ohne Knick (sie kommt auf derselben Geraden an,
   * auf der sie losfährt: zwischen zwei Runden dreht sie nicht). Diese Gerade läuft quer zum Stamm in der Reihe der
   * Station: So bleibt die Gondel beim Ab- und Aufsetzen vor der Krone, die zum Tor hin nur bis `tree.crown.cut` reicht.
   * Darum liegt die Krone in der Mitte der drei Höhepunkte `marks` (1 Biberdamm, 2 Riesenkrone, 3 Blätterlichtung; der
   * Entwurf zählt die Krone zuerst, doch jede Runde, die mit ihr beginnt und zum Damm geht, kreuzt sich oder wendet an
   * der Station): je die Stelle, an deren nächstem Feld der Runde die Gondel langsamer wird, wer dort antwortet (`who`,
   * im Umkreis `r` Felder; die jungen Spechte sitzen vorn am Stamm, darum weiter), `slow` Felder davor und danach
   */
  gondel: {
    stones: [
      [-1, -9],
      [0, -9],
      [1, -9],
    ] as readonly Spot[],
    loop: [
      [0, -8],
      [12, -8],
      [26, -6],
      [22, 6],
      [7, 10],
      [-8, 10],
      [-17, 2],
      [-20, -5],
      [-14, -8],
      [0, -8],
    ] as readonly Spot[],
    marks: [
      { at: [26, -6] as Spot, who: ['biber', 'waschbaer'] as readonly WaldSpeciesId[], r: 8 },
      { at: [0, 10] as Spot, who: ['jungspecht'] as readonly WaldSpeciesId[], r: 16 },
      { at: [-19, -3] as Spot, who: ['rehkitz', 'frischling'] as readonly WaldSpeciesId[], r: 10 },
    ],
    slow: 6,
    /**
     * Masten des Seils (#168 Aufgabe C2, Rückmeldung des Vaters vom 13.12.2026: „da fehlt das Seil rundherum“): je das
     * Feld eines Masts, neben der Runde (nie unter ihr), außen an der Runde oder zwischen ihr und dem Ringweg, auf freiem
     * Boden, nie auf einem Weg (Ringweg, Waldweg), nie unter der Krone und nie am Seilzug. Der erste steht an der Station
     * (gleich neben der dritten Baumscheibe). Ein Mast ist fest (`gondelmast`, wie ein Baumstamm), man geht um ihn herum;
     * sein Arm reicht über das Seil, das darunter durch eine kleine Rolle läuft (mitwachsen-gondel-seil-look.ts)
     */
    masts: [
      [2, -9],
      [8, -9],
      [23, 0],
      [4, 11],
      [-13, 7],
      [-17, -2],
      [-8, -9],
    ] as readonly Spot[],
  },
  /**
   * Baumrutsche (#168 Aufgabe C4, Rückmeldung des Vaters vom 13.12.2026: „es fehlt noch eine rutsche. vielleicht auch am
   * baum als zweite möglichkeit, runterzukommen“; Regeln in worlds/wald/mitwachsen-rutsche.ts): eine hölzerne Rinne
   * vom Rand der Krone nach außen, rechts des Riesenbaums zwischen Hügel und Ringweg, wo keine Baumgruppe steht und
   * weder Gondel noch Seil noch Seilzug sind; seit #175 Aufgabe D5 im weiten Bogen zur Seite (auf dem gemeinsamen
   * Bogen-Modul durch die Wegpunkte `via`, die ersten zwei Felder gerade). `from` ist das Startbrett gleich vor dem
   * Randfeld der Krone (in jeder Lage des Tors liegt das Feld davor, eins weiter innen, noch unter der Krone), `to` das
   * Laubkissen auf dem Boden, gut zwei Felder vor dem Ringweg. Startbrett und Rinne sind fest (man geht um sie herum),
   * das Laubkissen ist begehbar
   */
  rutsche: {
    from: [10, 0] as Spot,
    via: [
      [13, 0],
      [15, 1],
    ] as readonly Spot[],
    to: [17, 2] as Spot,
  },
  /** Ringweg um den Riesenbaum: Mittellinie mit Halbmesser `r`, `wide` Felder breit (Weg aus Laub und Sand) */
  ring: { r: 20, wide: 3 },
  /**
   * Waldweg von der Mündung bis an den Ringweg (`from` → `to`, `wide` Felder breit): an der Wiese des Betts vorbei, der
   * Blick geht geradeaus auf den Riesenbaum
   */
  arrival: { from: [2, -36] as Spot, to: [8, -19] as Spot, wide: 3 },
  /**
   * Waldbett im hohlen Fuß eines dicken Baums, ebenerdig (Entwurf D, „Waldbett unter dem Baumhaus“); ringsum bleibt
   * alles in `home` Feldern eben und frei, so weit wie die Wiese (`HOMES.wald.meadow` + 0,5). So nah an der Mündung, wie
   * dieser Kreis in der Fläche bleibt: höchstens 20 Schritte hinter dem Ende des Gangs, wenn der Wald gerade dahinter
   * liegt (Test). Die Höhlung liegt immer im Norden des Betts (`HOMES.wald.shelter`, vorn offen nach Süden)
   */
  bed: [-3, -29] as Spot,
  /**
   * Das Bett, wenn die Höhlung zur Mündung hin liegt (der Wald liegt im Süden seines Tors, die Mündung im Norden): links
   * gleich an der Mündung, die Rinde der Höhlung lehnt am Tannendickicht. Man geht an ihr vorbei ans Bett statt um sie
   * herum (an `bed` wären es 4 Schritte mehr); vom Kreis `home` liegt dann nur der Teil in der Fläche frei
   */
  bedTurned: [-6, -31] as Spot,
  home: 6.5,
  /**
   * Der Bach (Entwurf D, „Der Bach teilt die Welt nicht“): von der Quelle `spring` am Moosfelsen (fest) durch die Punkte
   * `path` nach Süden bis in den Biberteich, `half` Felder zu jeder Seite der Linie, eine Stufe tiefer als der Boden,
   * nie begehbar. Ganz im Osten außerhalb des Ringwegs; um Quelle und Teich herum ist Boden
   */
  brook: {
    spring: [23, 15] as Spot,
    path: [
      [23, 13],
      [24, 8],
      [25, 3],
      [26, -2],
      [26, -6],
    ] as readonly Spot[],
    half: 1.1,
  },
  /** Biberteich am Ende des Bachs: Ellipse um `at`, eine Stufe tiefer, nie begehbar */
  pond: { at: [25, -11] as Spot, rx: 4.2, ry: 3.6 },
  /** Trittsteine über den Bach (begehbar, quer über das Wasser in Reihe `v`) */
  stones: { v: 5 },
  /**
   * Hohler Weidenstumpf am Westufer gleich neben den Trittsteinen (fest, Aufgabe 4): Dort wohnt der erste Waschbär und
   * wäscht sich im Bach die Pfoten
   */
  stump: [23, 7] as Spot,
  /** Biberdamm über den Bach gleich vor dem Teich (begehbar, in Reihe `v`) */
  dam: { v: -6 },
  /**
   * Biberburg im Biberteich (Aufgabe 4): ein runder Haufen aus Ästen, 2 × 2 Felder ab `at` (quer und nach Norden), ganz
   * im Wasser, fest. Am Ufer davor wohnt der erste Biber
   */
  burg: { at: [27, -13] as Spot, size: 2 },
  /**
   * Die Gegenden (Entwurf D, Plan von oben): Blätterlichtung links (offen, ohne Bäume: Farninsel und Laubhaufen kommen
   * mit Aufgabe 5), Eichenhain links hinten, Kauzbaum hinten, Tannenecke rechts hinten. Kreise: Mitte und Halbmesser
   */
  zones: {
    lichtung: { at: [-23, -6] as Spot, r: 8 },
    eichenhain: { at: [-15, 23] as Spot, r: 7 },
    kauzbaum: { at: [0, 30] as Spot, r: 5 },
    tannenecke: { at: [17, 24] as Spot, r: 7 },
  } satisfies Record<ZoneId, { at: Spot; r: number }>,
  /**
   * Baumgruppen (Entwurf D: gemischt aus Eiche, Birke, Tanne und Herbstbaum, in Gruppen an den Orten statt gleichmäßig
   * gestreut; höchstens etwa 110 feine Bäume). Jeder Baum hält mindestens `pathGap` Felder Abstand zum Weg (der
   * Ringweg bleibt frei) und `apart` Felder (Schachbrett) zum nächsten Baum, nie auf Wasser, Hügel, Plätzen oder dem
   * Zuhause
   */
  groves: [
    { at: [0, 30], r: 0, count: 1, kinds: ['oak'], first: true }, // der Kauzbaum, alt und dick
    { at: [17, 24], r: 0, count: 1, kinds: ['pine'], first: true }, // die größte Tanne der Tannenecke
    { at: [17, 24], r: 7, count: 14, kinds: ['pine'] }, // Tannenecke
    { at: [-15, 23], r: 7, count: 12, kinds: ['oak', 'oak', 'autumn'] }, // Eichenhain
    { at: [-5, 31], r: 5, count: 4, kinds: ['birch', 'oak'] }, // am Kauzbaum
    { at: [7, 31], r: 5, count: 4, kinds: ['birch', 'autumn'] },
    { at: [-29, 8], r: 5, count: 6, kinds: ['birch', 'birch', 'autumn'] }, // Birken am Rand der Blätterlichtung
    { at: [-29, -17], r: 5, count: 5, kinds: ['birch', 'autumn'] },
    { at: [-17, -23], r: 4, count: 4, kinds: ['oak', 'autumn'] }, // zwischen Lichtung und Bett
    { at: [10, -30], r: 4, count: 4, kinds: ['oak', 'birch'] }, // rechts der Ankunft
    { at: [16, -24], r: 3, count: 3, kinds: ['autumn', 'oak'] },
    { at: [31, -2], r: 4, count: 4, kinds: ['pine'] }, // schmaler Tannensaum hinter dem Bach
    { at: [31, 9], r: 3, count: 3, kinds: ['pine'] },
    { at: [-11, -9], r: 3, count: 3, kinds: ['autumn', 'birch'] }, // im Ring, zwischen Hügel und Weg
    { at: [12, -10], r: 3, count: 3, kinds: ['birch', 'autumn'] },
    { at: [-12, 11], r: 3, count: 3, kinds: ['oak', 'autumn'] },
    { at: [12, 11], r: 3, count: 3, kinds: ['autumn', 'birch'] },
    { at: [-31, -3], r: 2, count: 2, kinds: ['pine'] },
    { at: [-23, 15], r: 3, count: 3, kinds: ['oak', 'birch'] },
    { at: [25, 21], r: 3, count: 3, kinds: ['pine'] },
    { at: [-27, 22], r: 4, count: 4, kinds: ['oak', 'birch'] }, // hinter dem Eichenhain
    { at: [-8, 18], r: 3, count: 2, kinds: ['autumn'] },
    { at: [6, 17], r: 3, count: 2, kinds: ['birch'] },
    { at: [-24, -26], r: 3, count: 3, kinds: ['oak', 'autumn'] }, // links vorn
    { at: [22, -24], r: 4, count: 4, kinds: ['oak', 'birch', 'autumn'] }, // rechts vorn, vor dem Teich
    { at: [-33, 0], r: 2, count: 2, kinds: ['pine'] },
    { at: [14, 32], r: 3, count: 3, kinds: ['pine', 'birch'] },
    { at: [-12, 32], r: 3, count: 3, kinds: ['birch', 'oak'] },
  ] satisfies readonly Grove[],
  /**
   * Höchstens so viele feine Bäume hat die Wald-Welt (Entwurf D und I, Leistung): die Baumgruppen, der Riesenbaum und
   * der hohle Baum am Waldbett (Aufgabe 3). Das Tannendickicht am Rand zählt nicht: Es sind einfache Quader (Aufgabe 2)
   */
  fineMax: 110,
  /** Baumabstand (Schachbrett) zum Weg, mindestens zwei Felder dazwischen, und zum nächsten Baum, eins dazwischen */
  pathGap: 3,
  apart: 2,
  /**
   * Orte, die antworten (Aufgabe 5, Entwurf E „Orte, die antworten“; Regeln in worlds/wald/mitwachsen-wald-orte.ts):
   * - `stapel`: Stapel Rindenschiffchen gleich links neben dem ersten Wasser der Quelle (fest); `anleger`: Landeplatz am
   *   Westufer des Biberteichs (begehbar), dort stupst der Biber das Schiffchen ans Ufer
   * - `laub`: Laubhaufen am Rand der Blätterlichtung, beim Lieblingsort des Frischlings (begehbar)
   * - `klang`: Klanghölzer zwischen Bett und Ringweg in Reihe `v`: Pfosten bei `from` und `to` (fest), dazwischen fünf
   *   hängende Hölzer (begehbar darunter, Töne 0 … 4 von `from` aus)
   * - `zahlen`: Zahlenpfad 1–5 auf dem Westbogen des Ringwegs, von Süden nach Norden, je ein Feld Weg dazwischen
   * - `beeren`: Beerenhecken im Eichenhain, je zwei Büsche nebeneinander (die gebauten Beerenbüsche)
   */
  orte: {
    stapel: [21, 13] as Spot,
    anleger: [20, -11] as Spot,
    laub: [
      [-20, -13],
      [-23, -11],
    ] as readonly Spot[],
    klang: { v: -22, from: -6, to: 0 },
    zahlen: [
      [-20, -4],
      [-20, -2],
      [-20, 0],
      [-20, 2],
      [-20, 4],
    ] as readonly Spot[],
    beeren: [
      [-12, 25],
      [-11, 25],
      [-18, 20],
      [-18, 19],
    ] as readonly Spot[],
  },
  /**
   * Platz des Klangsteins des Tors (zweite Fassung `wald-offen`, Aufgabe 10): rechts vorn an der Ankunft, acht Felder
   * neben dem Waldweg, damit der Traktor dort in der Mitte des Wegs bleibt (er hält drei Felder Abstand zu allem Festen)
   */
  gateStone: [14, -29] as Spot,
  /**
   * Lieblingsorte der acht Arten (Aufgabe 4, Entwurf Abschnitt A, Spalte „Wohnt“): Das erste Tier jeder Art wohnt dort,
   * die anderen drei verteilt der Seed über die ganze Welt (`spawnsOf` in worlds/wald/mitwachsen-wald-tiere.ts). `at` ist
   * der Platz [quer, vom Riesenbaum weg]; mit `near` zählt das Ding dieser Art, das dem Platz am nächsten liegt, und dort
   * der nächste freie Wohnplatz. Das Rehkitz auf der Blätterlichtung (die Farninsel kommt mit Aufgabe 5), die jungen
   * Spechte in ihren Löchern im Riesenbaum (Sitzplätze vor den Löchern, `Cell.perch`; ihr Wohnort am Fuß des Stamms), der
   * Frischling am Rand der Blätterlichtung (dort kommt mit Aufgabe 5 der Laubhaufen hin), der Biber an der Biberburg, der
   * Eichelhäher im Eichenhain, das Waldkauz-Küken am Fuß des Kauzbaums, der Waschbär am Weidenstumpf an den
   * Trittsteinen, der Zapfling in der Tannenecke unter der größten Tanne
   */
  animals: [
    { species: 'rehkitz', at: [-22, -3] },
    { species: 'jungspecht', at: [0, -5] },
    { species: 'frischling', at: [-18, -13] },
    { species: 'biber', at: [27, -13], near: 'biberburg' },
    { species: 'eichelhaeher', at: [-15, 23] },
    { species: 'waldkauz', at: [0, 28] },
    { species: 'waschbaer', at: [23, 7], near: 'weidenstumpf' },
    { species: 'zapfling', at: [17, 22] },
  ] satisfies readonly WaldHaunt[],
} as const;

/** Platz der Wald-Welt hinter ihrem Tor (`Region.room` der Gegend `wald`): Fläche samt Rand, Abstand ringsum */
export const WALD_ROOM = {
  rx: WALD.shape.rx + WALD.margin,
  ry: WALD.shape.ry + WALD.margin,
  gap: WALD.gap,
};

/**
 * Farben der Wald-Welt (Entwurf D, „Grundton: Waldgrün mit Sonnengold“): Rinde von Riesenbaum, Wurzeln und hohlem
 * Baumfuß (Seite, oben, dunkle Fuge), Trittsteine grau mit Moos, Biberdamm aus hellen Ästen. Kein Lila, kein neues Rot.
 * Das Tannendickicht am Rand (Aufgabe 2, Entwurf D „Rand: das Tannendickicht“): fast schwarze Tannen (`fir`, Seite und
 * oben), darüber die flache dunkle Dachplatte (`roof`), am Boden dunkle Nadeln (`needles`), an der Seite zur Welt helle
 * Moospolster (`mossSeam`) und davor ein Schleier aus Nebel (`mist`). Der Ringweg aus Laub und Sand steht im Kern
 * (`WALD_RING` in mitwachsen-ground-2d.ts), weil 2D-Ansicht und Karte ihn ohne das Paket zeichnen
 */
export const WALD_COLORS = {
  bark: ['#6b4a2b', '#7d5836'] as const,
  seam: '#4a3220',
  stone: ['#8f949b', '#a9aeb4'] as const,
  moss: '#6f9a3a',
  log: ['#8a6a45', '#b08a5a'] as const,
  fir: ['#1f3d1c', '#2f5e2a'] as const,
  roof: ['#18301a', '#22451f'] as const,
  needles: '#1b3418',
  mossSeam: '#8fbf5a',
  mist: '#dfe8d9',
  /**
   * Krone des Riesenbaums (seit #161 Aufgabe B1 grün statt golden): Unterseite und Fransen dunkel (`crownUnder`), Seite
   * (`crownSide`), oben in drei Tönen gewürfelt (`crown`) mit Blätterbüscheln und hellen Lichtflecken (`crownLight`),
   * satter und kühler als der Waldboden (sonst sah sie von oben aus wie Wiese). Gold und Orange bleiben
   * für fallende Blätter (Blätterwind, das goldene Blatt der Nacht). Dazu das Dunkel der Spechtlöcher mit hellerem Rand,
   * das Baumhaus über dem Waldbett (Holz, Dach aus Rinde, Fenster und Laterne in warmem Licht `#fff2a8`, Entwurf D) und
   * seine grüne Krone, die Blätterdecke auf dem Bett
   */
  crown: ['#2f7a36', '#38863c', '#429343'] as const, // satter und kühler als der helle Waldboden, damit sie sich abhebt
  crownSide: '#286b2f',
  crownUnder: '#1d4e23',
  crownLight: '#5fae4f',
  gold: ['#c9962a', '#e0b23c', '#f0cc5a', '#f8e08a'] as const,
  orange: ['#c98f30', '#e2a843'] as const, // Bernstein-Orange: Rot überwiegt nie deutlich vor Grün
  hole: '#2e2116',
  holeRim: '#8f6a42',
  house: ['#9a7448', '#b88d5a'] as const,
  window: '#fff2a8',
  homeCrown: ['#4f8f3a', '#6aab48', '#8cc463'] as const,
  quilt: '#d9a441',
  /**
   * Bunte Lichterketten am Riesenbaum (#161 Aufgabe B2, Wunsch des Sohnes „schöne bunte Lichterketten“): die Birnen
   * reihum in Rot, Gelb, Grün, Blau, Rosa und Violett, hell und freundlich (Rot ist hier seit #161 erlaubt; das Gelb ist
   * Zitronengelb, nicht das Aktionsgold, das Grün heller als jedes Laub), dazu das dunkle Kabel
   */
  lights: ['#ff5a5a', '#fff06a', '#8dff7a', '#5aa8ff', '#ff8fd0', '#b88cff'] as const,
  lightCord: '#1f3a24',
};
