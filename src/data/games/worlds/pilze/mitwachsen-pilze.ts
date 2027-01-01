// Pilzwald: Maße, Raum und Grundriss (Plan docs/games/pilzwelt.md, #298). PZ0 („Platz und Schalter“) legt den Platz
// fest, den der Pilzwald auf der gemeinsamen Karte belegt (`PILZE_ROOM`, gleich `PILZE_REGION.room` in
// src/data/games/mitwachsen-pilze.ts): die Fläche mit Ringweg, Weltenpilz und Tauteich, der Pilzwall mit Moosbank als
// Rand. Keine freie Fläche: Der Geheimort Lichternetz (X7) liegt an der Stelle weit weg (`FERNE`), nicht im Raum der
// Welt. PZ1 („Grundriss“) legt hier die Maße des Grundrisses fest (`pilzPlan` in
// src/scripts/games/worlds/pilze/mitwachsen-pilze.ts): Vorplatz mit Bett und Schnirkels Halt, Hauptweg, Ringweg um die
// Mitte mit dem Weltenpilz, die Plätze der späteren Lieferungen (Zonen) und den Tauteich. Alle Lagen [quer, nach Norden]
// relativ zur Mitte des Raums (quer: links negativ; das Tor liegt im Süden, bei negativen Werten).
// Muster: der Raum der Wasserwelt (src/data/games/worlds/wasser/mitwachsen-wasser.ts, `WASSER.plain`); eigene kleine
// Helfer, weil Pakete einander nicht importieren (`world-packs-stay-apart`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { GateTheme } from '../../mitwachsen';
import type { PilzeSpeciesId } from '../../mitwachsen-pilze';

/** Eine Lage [quer, nach Norden] relativ zur Mitte des Raums */
export type Spot = readonly [number, number];
/** Ein Kreis um `at` mit Halbmesser `r` */
export type Round = { at: Spot; r: number };

/**
 * Der Pilzwald hinter dem Pilztor (Konzept „Pilzwelt öffnen“, Teil B „Größe“): begehbar etwa so viel wie die Wüste
 * (3 000 bis 3 500 Felder), der Tauteich kommt dazu. Eine Ellipse 32 × 37 (Halbachsen) hat 3 720 Felder; davon gehen
 * der Tauteich, der Stiel des Weltenpilzes und die hinteren Ecken ab (`corner`, für die Grenze von 80 Schritten), es
 * bleiben knapp 3 500 (gemessen im Grundriss, Test). Ringsum der Pilzwall: Riesenpilze Stiel an Stiel, davor eine
 * niedrige Moosbank (PZ2), im Norden tiefer, weil dort die Hüte überlappen.
 */
export const PILZE = {
  /** Mitte der Fläche (Pilzbett im Süden an der Mündung, der Weltenpilz in der Mitte) */
  centre: [0, -1] as Spot,
  /** Halbachsen der Fläche (ohne Rand) */
  shape: { rx: 32, ry: 37 },
  /** Pilzwall mit Moosbank außerhalb der Fläche: im Norden tiefer, im Süden am Tor schmal */
  rim: { north: 5, south: 3, side: 4 },
  /**
   * Der Tauteich (Konzept Nr. 6): rechts der Mitte gleich außen am Ringweg, wie in der Skizze des Plans (dort etwa 10 × 13
   * Felder). Ellipse um `at`, nicht begehbar, eine Stufe tiefer als das Moos. In PZ0 war er grob mit 11 × 8 Halbachsen
   * gerechnet (knapp 280 Felder); so groß passt er zwischen Ringweg und Pilzwall nicht, ohne den Ringweg zu schneiden oder
   * den Weg ums Wasser zu verlieren (#298 PZ1, docs/games/pilzwelt.md). Wasser schöpft man an seinem Ufer (PZ7)
   */
  pond: { at: [25, 1] as Spot, rx: 5, ry: 8 },
  /** so viele Felder Abstand hält der Pilzwald vom Felsring, von anderen Gängen und Welten */
  gap: 2,
  // ——— Grundriss (PZ1, `pilzPlan` in src/scripts/games/worlds/pilze/mitwachsen-pilze.ts) ———
  /** Höhe des Mooses (Vorplatz, Wege, Zonen); der Tauteich liegt eine Stufe tiefer (0). Keine Stufe höher als eins */
  floor: 1,
  /**
   * Die hinteren Ecken der Fläche abgeschnitten wie in Wüste und Wasserwelt: |quer − `at`| + (nach Norden − Mitte) ≤ `k`,
   * um die Lage des Betts (`at` = quer des Betts). Weiter wären es vom Pilzbett aus über 80 Schritte (Konzept: „Kein Ort
   * weiter als etwa 80 Schritte vom Bett“); gemessen 78 von der ungünstigsten Seite des Betts, zwei Schritte Luft für die
   * Stiele der Riesenpilze (PZ4). Was abgeschnitten ist, wird Pilzwall
   */
  corner: { at: -5, k: 46 },
  /**
   * Das Pilzbett unter dem Schirmpilz am Vorplatz, links des Hauptwegs (Skizze Nr. 1; Konzept: 8 bis 12 Schritte gerade
   * hinter dem Gang). Von der Mündung 9 Schritte bis neben das Bett (Test), vom Ende des Gangs gerade dahinter 17 bis 20
   * (mitwachsen-pilze-weg.test.ts); näher an die Mündung geht nicht, ohne dass in einer Lage des Gangs ein Trog auf dem
   * Hauptweg oder in der Mündung oder Stiel und Hut des Schirmpilzes am Pilzwall stehen. Schirmpilz und Tröge liegen im
   * Raster der Karte ums Bett (`HOMES.pilze`, PZ3), die Erdbeerbüsche im Grundriss (`berries`)
   */
  bed: [-5, -32] as Spot,
  home: 6.5,
  /**
   * Der Ringweg aus hellem Erdpfad um die Mitte (Skizze: Ellipse um den Weltenpilz): zwei Felder breit, zwischen den
   * Ellipsen mit `rx ± 1` und `ry ± 1` um `at`
   */
  ring: { at: [0, 2] as Spot, rx: 19, ry: 21 },
  /**
   * Der Hauptweg von der Mündung (Pilztor) über den Vorplatz und den Ringweg bis an den Fuß des Weltenpilzes, zwei Felder
   * breit wie der Ringweg (quer `x0` … `x1`, rechts der Mitte, so bleiben die Tröge am Bett in jeder Lage des Gangs auf dem
   * Moos), bis zur Reihe `y1` vor der Hutklappe
   */
  way: { x0: 0, x1: 1, y1: -7 },
  /**
   * Der Stiel des Weltenpilzes in der Mitte (Kreis): bis PZ5 ein heller Block als Platzhalter; seit PZ5 steht er unter
   * dem begehbaren Hut (`weltenpilz`), seine Felder sind Felder des Huts
   */
  stem: { at: [0, 2] as Spot, r: 2.5 },
  /**
   * Der Weltenpilz (PZ5, Konzept Nr. 3: „Weltenpilz mit der Rampe außen um den Stiel, oben der Hut mit den acht Flecken.
   * Wahrzeichen der Welt“), um die Mitte des Stiels (`stem.at`, Halbmesser von Feldmitte zu Feldmitte):
   * - `hut`: der begehbare Hut, alle Felder näher als `hut.r`, oben auf Höhe `hut.top` (vier Stufen über dem Moos, das
   *   Höchste des Pilzwalds); in der Mitte die Kuppe (`hut.kuppe`) eine Stufe höher. Unter dem Rand des Huts ist Luft,
   *   der Stiel trägt ihn (nur Bild: Die Felder unter dem Hut sind Felder des Huts, die Welt kennt je Feld eine Höhe).
   * - `rampe`: die Rampe aus hellem Erdpfad außen um den Stiel, zwei Felder breit (Halbmesser `inner` bis `outer`), vom
   *   Fuß im Südwesten (`from`, Grad gegen den Uhrzeiger, Osten 0°, Norden 90°) über Süden – gerade vor dem Ende des
   *   Hauptwegs –, Osten und Norden bis Nordwesten (`to`); sie steigt in drei gleich langen Stücken je eine Stufe
   *   (`levels`: Süden, Osten, Norden), vom obersten Stück tritt man auf den Hut. Im Westen liegt der Hut frei über dem
   *   Moos, dort kommt man ohne Rampe nicht hinauf. Keine Stufe höher als eins.
   * - `flecken`: die acht matten Flecken auf dem Hut, einer je Welt in der Reihenfolge der Reise (`FLECKEN`), je auf
   *   einem Feld des Huts, gegen den Uhrzeiger wie die Rampe, alle 45° ab ihrem Fuß: Die ersten sieben liegen neben der
   *   Rampe, an deren Stücken sie mit dem Rückblick (PZ13) aufleuchten; der letzte, der Pilzwald, über dem freien Westen.
   *   Noch ohne Rückblick (PZ5): Sie leuchten nicht.
   * - `antritt` (#352 F3, Rückmeldung „Auf den Pilz mit der Rutsche kommen ist nicht einfach. Man sieht den Weg nicht“):
   *   Erdpfad vom Ende des Hauptwegs zu beiden Seiten um die Hutklappe herum bis an das unterste Stück der Rampe; so läuft
   *   der Weg sichtbar weiter, statt vor der Klappe im Moos zu enden.
   * - `frei`: So weit (Felder von der Mitte des Stiels) steht kein Riesenpilz: Kein Hut verdeckt Rampe und Antritt, vom
   *   Ringweg und von der Lichtung um den Weltenpilz aus sieht man sie (#352 F3; vorher stand ein Riesenpilz gleich neben
   *   dem Ende des Hauptwegs).
   * - `glitzer`: die Glitzerspur hinauf (#352 F3, „Die Rampe muss vom Ringweg und von der Lichtung aus zu sehen sein […]
   *   Zur Not zeigt eine Spur, etwa Glitzerpilze, hinauf“), in Silber und Rosa wie Schnirkels Glitzerspur (kein Gold, sie
   *   ist keine Aktion), nur Bild:
   *   - Glitzerpilze auf dem Moos, je einer zu beiden Seiten des Antritts (`an`) und alle `schritt` Felder entlang der
   *     `wege`: vom Ringweg im Süden zu beiden Seiten des Hauptwegs, im Westen, Norden und Osten quer über das Moos bis an
   *     den Antritt oder an das unterste Stück der Rampe. Jeder Weg beginnt gleich am Ringweg; wer dort steht, hat seinen
   *     Anfang im Bild (vom Ringweg aus liegt der Weltenpilz selbst außerhalb, 19 bis 21 Felder weit). Die Felder der
   *     Wege bleiben freies Moos (`keep`): kein Riesenpilz, kein kleiner Pilz auf der Spur. Im Osten führt die Spur
   *     südlich um Hutrutsche und Moospolster herum, ihre Rinne ist fest.
   *   - Auf der Rampe flache Glanzpunkte wie Schnirkels Glitzerspur alle `every` Grad auf ihrem äußeren Rand (Halbmesser
   *     `r`, ab `from`) bis hinauf zum Hut: Die Rampe ist zwei Felder breit, ein Pilz darauf stünde im Weg; über die
   *     Glanzpunkte geht man hinweg.
   */
  weltenpilz: {
    hut: { r: 4.5, top: 5, kuppe: 1.8 },
    rampe: { inner: 4.5, outer: 6.5, from: -135, to: 135, levels: [2, 3, 4] },
    antritt: [
      [-1, -7],
      [2, -7],
      [-1, -6],
      [2, -6],
      [-2, -5],
      [-1, -5],
      [0, -5],
      [1, -5],
      [2, -5],
      [3, -5],
    ] as readonly Spot[],
    frei: 11.5,
    glitzer: {
      an: [
        [-2, -6],
        [3, -6],
      ] as readonly Spot[],
      wege: [
        // Süden: zu beiden Seiten des Hauptwegs vom Ringweg bis an den Antritt
        [
          [-1, -17],
          [-1, -8],
        ],
        [
          [2, -17],
          [2, -8],
        ],
        // Westen: vom Ringweg zwischen den Riesenpilzen hindurch an das unterste Stück der Rampe im Südwesten
        [
          [-17, -3],
          [-11, -4],
          [-5, -3],
        ],
        // Norden: östlich an der Hüpfhutwiese vorbei (ihre roten Riesenpilze bleiben) an das unterste Stück der Rampe
        [
          [-1, 21],
          [-3, 14],
          [-5, 8],
          [-7, 2],
          [-5, -3],
        ],
        // Osten: südlich um Hutrutsche und Moospolster an den Antritt
        [
          [17, 1],
          [15, -5],
          [13, -11],
          [6, -12],
          [3, -7],
        ],
      ] as readonly (readonly Spot[])[],
      schritt: 2.5,
      r: 5.9,
      from: -110,
      every: 30,
    },
    flecken: [
      [-2, 0],
      [0, -1],
      [2, 0],
      [3, 2],
      [2, 4],
      [0, 5],
      [-2, 4],
      [-3, 2],
    ] as readonly Spot[],
  },
  /**
   * Die Plätze der späteren Lieferungen (Zonen; Skizze 5 des Plans, Kreise um `at` mit Halbmesser `r`). Der Grundriss hält
   * sie frei: Moos und Weg bleiben, was sie sind, kein Wasser und kein Pilzwall (Test). `mitte`: Weltenpilz mit Rampe
   * (PZ5); `hutklappe`: die Tür zum Lichternetz an seinem Fuß (X7); `moospolster`: das Ende der Hutrutsche (PZ8);
   * `halt`: Schnirkels Halt neben dem Bett (PZ10); `huepfhuete`: die Hüpfhutwiese, `pustepilze`: der Pustepilzhain,
   * `tanzkreis`: der Tanzkreis mit dem Pilzkarussell (PZ7, PZ9); `beerenwest`, `beerenost`: Walderdbeeren (PZ3)
   */
  places: {
    mitte: { at: [0, 2] as Spot, r: 7 },
    hutklappe: { at: [0, -6] as Spot, r: 1.5 },
    moospolster: { at: [10, -8] as Spot, r: 3 },
    halt: { at: [6, -31] as Spot, r: 2.5 },
    huepfhuete: { at: [-11, 8] as Spot, r: 5 },
    pustepilze: { at: [-15, 24] as Spot, r: 5 },
    tanzkreis: { at: [4, 27] as Spot, r: 4 },
    beerenwest: { at: [-20, -20] as Spot, r: 3 },
    beerenost: { at: [19, -20] as Spot, r: 3 },
  },
  /**
   * Die Erdbeerbüsche (PZ3, Konzept Nr. 10: „Walderdbeeren an mehreren Stellen: das Futter der Welt“; Skizze Nr. 1:
   * „Tröge, Erdbeerbüsche“ am Pilzbett): zwei auf dem Vorplatz links vom Pilzbett, gleich außerhalb des Kreises des
   * Zuhauses, und je drei in den Plätzen `beerenwest` und `beerenost`. Fest wie ein Busch der Lichtung; Hineinlaufen legt
   * Walderdbeeren in den Korb, sie wachsen langsam nach wie Äpfel, Datteln und Kokosnüsse (eine Schlange,
   * `packs.pilze.fruechte`). Keine zwei nebeneinander: Zwischen ihnen bleibt Moos, keine Sackgasse (Test)
   */
  berries: [
    [-13, -30],
    [-12, -25],
    [-21, -19],
    [-18, -21],
    [-21, -22],
    [21, -19],
    [18, -21],
    [21, -22],
  ] as readonly Spot[],
  /**
   * Platz des Klangsteins des Pilztors (zweite Fassung der Tor-Geschichte „Am offenen Pilztor“, PZ11): am Vorplatz links
   * am Hauptweg, gleich außerhalb des Zuhauses. Bis PZ10 frei gehalten bei (4, −35) gleich hinter der Mündung; dort hielt
   * der Stein mit seinen Nachbarn Schnirkels Pendel von seinem Halt fern (engere Bögen), darum hier, wo kein Fahrzeug fährt
   */
  gateStone: [-2, -25] as Spot,
  // ——— Tiere (PZ6, worlds/pilze/mitwachsen-pilze-tiere.ts) ———
  /**
   * Lieblingsorte der acht Arten (Konzept „Tiere: 8 Arten zu je 4“, was jede Art gern tut): Das erste Tier jeder Art
   * wohnt dort (`spawnsOf`), die anderen drei verteilt der Seed über die ganze Welt. Die Kristallschnecke am Ringweg
   * („kriecht am Ringweg“), die Spitzmaus zwischen den Stielen der Erdbeerbüsche im Westen, der Marienkäfer auf der
   * Hüpfhutwiese („sitzt gern auf den Hüpfhüten“), das Rotkehlchen bei den Walderdbeeren im Osten, die Kröte am Ufer
   * des Tauteichs („wohnt am Tauteich“), der Hirschkäfer am Moospolster („schiebt gern einen kleinen Moosball“), das
   * Hütchen am Tanzkreis (dort drehen sich die Hütchen, PZ7), der Pustling im Pustepilzhain. `place`: ein Platz
   * (`places`), der Ringweg (`ringweg`) oder das Ufer des Tauteichs (`tauteich`); `at`: der Platz darin
   */
  animals: [
    { species: 'kristallschnecke', place: 'ringweg', at: [-19, 2] },
    { species: 'spitzmaus', place: 'beerenwest', at: [-18, -18] },
    { species: 'marienkaefer', place: 'huepfhuete', at: [-10, 7] },
    { species: 'rotkehlchen', place: 'beerenost', at: [18, -18] },
    { species: 'kroete', place: 'tauteich', at: [25, -8] },
    { species: 'hirschkaefer', place: 'moospolster', at: [10, -8] },
    { species: 'huetchen', place: 'tanzkreis', at: [2, 26] },
    { species: 'pustling', place: 'pustepilze', at: [-15, 24] },
  ],
  // ——— Pilzwall am Rand (PZ2, worlds/pilze/mitwachsen-pilzwall.ts und mitwachsen-pilzwall-look.ts) ———
  /**
   * Der Pilzwall (Konzept, Teil B „Rand“: „Riesenpilze, Stiel an Stiel, die Hüte überlappen wie ein Dach. Davor eine
   * niedrige Moosbank“). Höhen in Blöcken über dem Boden, bis zur Oberkante des Huts. `foot`: die innerste Reihe liegt
   * mindestens so hoch über jedem Feld, auf dem man steht (Regel am Rand, wie Sandberge und Riff); dort stehen die Pilze
   * `inner` hoch, dahinter steigt es zum Kamm (`south` am Tor und bis zur Mitte, nach Norden weich bis `north`: dort ist
   * der Pilzwall am tiefsten und die Hüte überlappen am meisten); je Feld bis `bump` höher (kein Pilz wie der andere).
   * Vor einem Feld, auf dem man steht (bis `front` Reihen in seiner Spalte nach Norden; die Kamera schaut aus Süden),
   * steigt er nur so steil wie die Sichtlinie in 2D (`foot` + `slope` je Reihe). `bank`, `bankDepth`: die niedrige
   * Moosbank an jeder Seite zu einem Feld, auf dem man steht (hoch, tief ins Feld); `cap`: so hoch ist ein Hut (drei
   * gestufte Lagen); `stalk`: so breit ist ein Stiel
   */
  wall: {
    foot: 2,
    inner: 2.3,
    south: 3.2,
    north: 4.4,
    bump: 0.8,
    slope: 1.1,
    front: 6,
    bank: 0.45,
    bankDepth: 0.3,
    cap: 0.8,
    stalk: 0.4,
  },
  // ——— Riesenpilze und kleine Pilze auf der Fläche (PZ4, worlds/pilze/mitwachsen-pilze-riesen.ts und -riesen-look.ts) ———
  /**
   * Die Riesenpilze der Fläche (Konzept, Teil B: „Keine Bäume: Die Pilze sind die Bäume“; Teil I „Leistung“: die Dichte
   * der Pilz-Probe aus PZ0, ein Riesenpilz auf etwa 36 Feldern, „nicht dichter“). Je Block von `every` × `every` Feldern
   * höchstens einer, an einer gewürfelten Stelle des Blocks; ein Stiel steht dort nur, wenn ringsum bis `free` Felder (auch schräg) Moos
   * liegt: kein Weg, kein Wasser, kein Pilzwall, kein Busch, nichts aus dem Zuhause, keiner der Plätze späterer
   * Lieferungen (Konzept, Teil I „Risiken“: „Mitte und Wege frei“). So reicht kein Hut über einen Weg, und kein Stiel
   * stellt einen Durchgang zu. Zwei Stiele stehen mindestens `apart` Felder auseinander (auch schräg): Die Hüte
   * berühren einander nie. Bis `bed` Felder ums Pilzbett keiner: Dort ist der Schirmpilz der Riesenpilz, und das 3D hält
   * am Pilzbett die Bildrate des Zeltbetts der Wüste (gemessen in PZ4, docs/games/pilzwelt.md). Drei Größen (`sizes`):
   * Unterkante des Huts über dem Boden (die Figur ist 1,5 hoch und geht darunter durch), halbe Breite des Huts in Feldern um die Mitte des Stiels (unter `free`: Der Hut bleibt über dem
   * freien Moos) und Breite des Stiels
   */
  riesen: {
    every: 6,
    free: 2,
    apart: 4,
    /**
     * So weit (Felder) bleibt die Mittellinie der Schneckenbahn (#352 F5) mindestens von einem Stiel: sein halber Stiel
     * (bis 0,29) und das halbe Blattwägelchen samt Rädern (0,48), dazu Luft; näher steht keiner an ihr
     */
    bahn: 1,
    bed: 12,
    sizes: [
      { base: 1.9, half: 1.25, stalk: 0.42 },
      { base: 2.2, half: 1.55, stalk: 0.5 },
      { base: 2.5, half: 1.85, stalk: 0.58 },
    ],
  },
  /**
   * Die kleinen Pilze (Konzept: „viele kleine Pilze“; Probe PZ0: „kleine Pilze nur als Füllung und sparsam“): flach und
   * begehbar, ein bis drei je Feld, auf freiem Moos. Ein Anteil `share` der Felder, am Fuß eines Riesenpilzes (bis
   * `near` Felder um seinen Stiel) `giant`, vor dem Pilzwall (Nachbar ein Feld des Pilzwalls) `wall`; nie auf Weg,
   * Zuhause, Klangstein oder in den Plätzen späterer Lieferungen, nie neben einem Erdbeerbusch. In der Zone `bare` keine:
   * Der Vorplatz liegt im Bild am Pilzbett, dort hält das 3D die Bildrate des Zeltbetts der Wüste (Konzept, Teil I
   * „Leistung“; gemessen in PZ4, docs/games/pilzwelt.md)
   */
  klein: { share: 0.03, giant: 0.14, wall: 0.1, near: 2, bare: 'vorplatz' },
  // ——— Orte, die antworten (PZ7, worlds/pilze/mitwachsen-pilze-orte*.ts) ———
  /**
   * Die Orte, die antworten (Konzept, Teil D: „Jeder Ort antwortet nur, wenn Jonas hingeht. Einmal, sanft, ohne
   * Wiederholung im Leerlauf“), in den Plätzen des Grundrisses (`places`, PZ1); gebaut erst beim Bau der Welt
   * (`placeOrte`), der Grundriss bleibt, wie er war:
   * - `huepfhuete`: die Hüpfhüte auf der Hüpfhutwiese (Konzept Nr. 5: „flache, federnde Pilzhüte, eine Stufe hoch. Drauf
   *   laufen heißt hüpfen“), je [quer, nach Norden, Größe 0 … 2]; nie auf dem Lieblingsort des Marienkäfers, keiner neben
   *   dem anderen
   * - `pustepilze`: die runden, weißen Pustepilze im Pustepilzhain (Nr. 8: „Hineinlaufen macht eine Sporenwolke“), je
   *   [quer, nach Norden, Größe 0 … 1]; fest wie ein Busch, ringsum Moos, nie auf dem Lieblingsort des Pustlings.
   *   `regrow`: so viele Takte (0,1 s) wächst ein Pustepilz nach, der gepustet hat (Konzept: „wächst über Minuten nach“)
   * - `glocken`: der Tanzkreis aus Glockenpilzen (Nr. 7) um `at`, `n` Glockenpilze im Abstand `r` (fest, je einer alle
   *   360°/n gegen den Uhrzeiger, der erste `phase` Schritte nach Osten, dazwischen Lücken zum Hineingehen); die Mitte
   *   bleibt frei für das Pilzkarussell (PZ9). Seit #352 F2 um einen halben Schritt gedreht: Gerade im Süden, zwischen
   *   dem Ringweg und dem Einstieg vor dem Halt des Karussells, liegt eine Lücke (vorher stand dort ein Glockenpilz, und
   *   man fand den Einstieg nicht)
   * - `stein`: der Krötenstein am Südufer des Tauteichs (Nr. 6), eine Stufe hoch, gleich neben dem Lieblingsort der Kröte;
   *   `seerosen`: die Seerosen-Pilze auf dem Wasser davor (nur Bild, Konzept: „Seerosen-Pilze am Ufer sind nur Bild“)
   * - `spur`: Schnirkels Glitzerspur vom Ende des Gangs über den Hauptweg bis zu seinem Halt (`places.halt`): Dort
   *   kommt er mit PZ10 an. Nur Bild, die Felder bleiben, was sie sind
   * - `greet`: so weit (Felder, Schachbrett) darf ein Tier weg sein, um zu antworten (der Marienkäfer fliegt auf, die
   *   Hütchen drehen sich, die Kröte blinzelt oder bläst die Backen auf)
   */
  orte: {
    huepfhuete: [
      [-14, 8, 2],
      [-12, 10, 1],
      [-12, 6, 0],
      [-9, 10, 2],
      [-8, 7, 1],
      [-10, 4, 0],
      [-14, 11, 0],
    ] as readonly (readonly [number, number, number])[],
    pustepilze: [
      [-18, 26, 1],
      [-15, 27, 0],
      [-12, 25, 1],
      [-18, 22, 0],
      [-13, 21, 1],
      [-16, 20, 0],
    ] as readonly (readonly [number, number, number])[],
    regrow: 1800,
    glocken: { at: [4, 27] as Spot, r: 3, n: 8, phase: 0.5 },
    stein: [24, -7] as Spot,
    seerosen: [
      [23, -5],
      [25, -4],
      [27, -5],
    ] as readonly Spot[],
    spur: [
      [1, -37],
      [1, -36],
      [2, -35],
      [3, -34],
      [4, -33],
      [5, -32],
      [6, -31],
    ] as readonly Spot[],
    greet: 6,
  },
  // ——— Hutrutsche (PZ8, worlds/pilze/mitwachsen-hutrutsche*.ts) ———
  /**
   * Die Hutrutsche (Konzept, „Rutsche und Rundfahrt“: „Vom Rand des Weltenpilz-Huts geht eine breite, orange Rinne in
   * einem weiten Bogen hinunter ins weiche Moospolster. […] Bogen-Halbmesser mindestens 4, etwa 4 bis 5 Sekunden“; Skizze 5:
   * vom Hut nach Osten, dann nach Süden ins Moospolster `places.moospolster`). Lagen [quer, nach Norden] wie alles hier:
   * - `start`: der Startplatz, ein Feld am Ostrand des Huts (auf der Höhe des Huts, kein Fleck, nicht die Kuppe); dort liegt
   *   das Blatt auf einem kleinen Moospolster (`seat` hoch), ein Schritt darauf steigt ein
   * - `corner`: die Ecke des Bogens [quer, nach Norden, Halbmesser]: Die Rinne läuft vom Startplatz gerade nach Osten, über
   *   die Rampe (dort als Brücke, die Rampe bleibt begehbar) und biegt im Kreisbogen nach Süden
   * - `end`: der Landeplatz im Moospolster; ringsum bis `kissen` Felder weiches Moospolster (begehbar)
   * - `band`: so weit (Felder) um die Bahn hält der Grundriss das Moos frei (kein Riesenpilz, keine kleinen Pilze, `keep`)
   * - `seat`, `cushion`: so hoch liegt das Blatt oben auf dem Moospolster des Startplatzes und unten auf dem Moospolster
   */
  rutsche: {
    start: [4, 1] as Spot,
    corner: [10, 1, 4.5] as readonly [number, number, number],
    end: [10, -8] as Spot, // mitten im Moospolster der Skizze (`places.moospolster`)
    kissen: 2.3,
    band: 2,
    seat: 0.3,
    cushion: 0.15,
  },
  // ——— Pilzkarussell (PZ9, worlds/pilze/mitwachsen-karussell*.ts) ———
  /**
   * Das Pilzkarussell mitten im Tanzkreis (Konzept, „Die Rundfahrt: das Pilzkarussell“: „Ein großer, flacher Pilz, dessen
   * Hut sich langsam dreht. Darauf sitzen kleine Pilzsitze. Jonas läuft hinein und sitzt“; Skizze 5 Nr. 7). Lagen [quer,
   * nach Norden] wie alles hier, mitten im Kreis der Glockenpilze (`orte.glocken`, Halbmesser 3):
   * - `at`: das Feld des Stiels (fest), ringsum die acht Felder unter dem Hut (der Ring, alle zum Einsteigen)
   * - `halt`: der Sitz am Halt, im Süden zum Ringweg hin (dort kommt man in den Tanzkreis); `toward`: dorthin dreht er
   *   zuerst (nach Osten, gegen den Uhrzeiger von oben gesehen)
   * - `r`: auf diesem Kreis läuft der Sitz um die Mitte (Felder); `ease`: so sanft (Felder) an und in den Halt
   * - `exit`: dort steigt die Figur nach der Runde aus (vor dem Halt, außerhalb des Rings), die besten zuerst
   * - `seats`: hier warten folgende Tiere am Rand des Tanzkreises (zwischen den Glockenpilzen, nie auf dem Lieblingsort
   *   des Hütchens)
   */
  karussell: {
    at: [4, 27] as Spot,
    halt: [4, 26] as Spot,
    toward: [5, 27] as Spot,
    r: 1.05,
    ease: 1.2,
    exit: [
      [4, 25],
      [3, 25],
      [5, 25],
    ] as readonly Spot[],
    seats: [
      [6, 26],
      [2, 28],
      [6, 28],
      [3, 29],
      [5, 29],
    ] as readonly Spot[],
  },
  // ——— Schneckenbahn (#352 F5, worlds/pilze/mitwachsen-schneckenbahn*.ts) ———
  /**
   * Die Schneckenbahn (#352 F5, Entscheidung des Vaters vom 31.12.2026: „eher lahm“ ohne Bahn): Schnirkel zieht das
   * Blattwägelchen auf einer festen Rundbahn durch den Pilzwald, eine Schleife mit Halten wie Dattelbahn und
   * Glasbodenboot (gemeinsam: mitwachsen-ride-loop.ts). Die Moosbahn läuft durch die Wegpunkte `loop` (der erste und der
   * letzte der Sitz am Pilzbett), jede Ecke ein Bogen mit Halbmesser `bend` je Wegpunkt: 3 nur an den drei Ecken vor dem
   * Weltenpilz (zwischen Antritt, Hauptweg und Glitzerspur ist kein Platz für mehr), sonst 6 (`paceOf`: erst Bögen enger
   * als `WIDE` 4 bremsen). Vom Halt am Pilzbett (links vom Hauptweg, Schnirkels Pendel steht rechts davon) nach Norden
   * über den Ringweg, quer über den Hauptweg gleich südlich des Antritts (Halt Weltenpilz), südlich um Hutrutsche,
   * Moospolster und die östliche Glitzerspur herum ans Westufer des Tauteichs (Halt Tauteich), nach Norden, über den
   * Ringweg und innen an ihm entlang bis an seinen Scheitel vor dem Tanzkreis (Halt Tanzkreis: gleich nördlich über den
   * Ringweg liegt der Einstieg des Karussells), im Nordwesten über den Ringweg, außen dicht am Ringweg nach Süden, im
   * Südwesten zwischen Ringweg und Erdbeeren hinunter und zurück ans Pilzbett. Riesenpilze stehen bis dicht an ihr
   * (`riesen.bahn`, ihr Hut ragt hoch über sie): Es bleiben 50 wie ohne Bahn (die erste Fassung mit zwei Feldern Abstand
   * ließ nur 45). Sie kreuzt Karussell, Rampe, Rutsche, Glitzerspur und Wohnorte der Tiere nie; die Moosbahn bleibt
   * begehbar wie ein Weg. `seats`: die Sitze der Halte je auf einem geraden Stück, in der Reihe der Runde. Die vier
   * schrägen Stücke (45°) liegen 0,01 Felder neben der Diagonale durch die Feldmitten: Genau auf ihr träfe der Bogen
   * jede Ecke zwischen zwei Feldern, und welches Feld dort zur Runde gehört (`cellsAlong`), entschiede die letzte Stelle
   * hinter dem Komma; die ist nicht auf jedem Rechner gleich (Pipeline x64 gegen arm64 gaben verschiedene Felder)
   */
  bahn: {
    loop: [
      [-8, -23],
      [-5, -23],
      [-5, -10],
      [2, -10.01],
      [6, -14.01],
      [13, -13.99],
      [20, -6.99],
      [20, 10.99],
      [14, 16.99],
      [7, 21],
      [2, 21],
      [-8, 19],
      [-14, 17.99],
      [-21, 10.99],
      [-21, -6],
      [-16, -12],
      [-17, -23],
      [-8, -23],
    ] as readonly Spot[],
    bend: [4, 3, 3, 3, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 4] as readonly number[],
    seats: {
      pilzbett: [-8, -23] as Spot,
      weltenpilz: [-2, -10] as Spot,
      tauteich: [20, 1] as Spot,
      tanzkreis: [4, 21] as Spot,
    },
    /**
     * Wohin man an jedem Halt am liebsten aussteigt (das Feld neben dem Sitz, das diesem Ziel am nächsten ist): zum
     * Pilzbett, zum Antritt des Weltenpilzes, ans Ufer des Tauteichs, zum Trittpilz vor dem Karussell
     */
    toward: {
      pilzbett: [-5, -32] as Spot,
      weltenpilz: [-1, -7] as Spot,
      tauteich: [25, 1] as Spot,
      tanzkreis: [4, 25] as Spot,
    },
  },
  // ——— Schirmchenflug (#352 F6, worlds/pilze/mitwachsen-schirmchen*.ts) ———
  /**
   * Der Schirmchenflug (Rückmeldung vom 31.12.2026, Entscheidung des Vaters: „Jonas schwebt an einem Schirmchen von einem
   * großen Pustepilz über die Hüte zum Weltenpilz und zurück. Er lenkt nicht.“). Lagen [quer, nach Norden] wie alles hier:
   * - `pilz`: der große Pustepilz am Südostrand des Pustepilzhains, gleich neben dem Ringweg (fest); auf ihm stecken die
   *   Schirmchen wie bei einer Pusteblume. Schräg neben dem Halt (ein Feld quer und eins nach Norden, #352 F6 Review):
   *   Je nach Seed liegt der Pilzwald gedreht, so steht er in 2D von vorn nie genau hinter dem Schirmchen (weiße Fasern vor
   *   cremeweißer Kugel lasen sich als ein Fleck), immer daneben
   * - `halt`: der Halt unten, das Feld neben ihm zum Weltenpilz hin (Moos, im Platz des Hains: dort sprießt nichts); dort
   *   steht das Schirmchen, ein Schritt hinein oder Antippen hängt das Kind daran
   * - `hut`: der Halt oben auf dem Hut des Weltenpilzes, im Nordwesten zwischen Fleck und Rand (kein Fleck, nicht die
   *   Kuppe; vom Hut geht es weiter über die Rampe oder die Hutrutsche hinab)
   * - `exit`: dort steigt das Kind aus, je Halt die besten zuerst (unten neben dem Halt zum Ringweg hin, oben auf den Hut
   *   zur Mitte hin)
   * - `ueber`: so hoch (Blöcke) schwebt es über dem Hut des Weltenpilzes (dem höchsten des Pilzwalds; die Riesenpilze
   *   unter dem Bogen bleiben darunter, Test); `vorn`, `hinten`: über diesen Anteil der Länge seines Bogens steigt es am
   *   Anfang und sinkt es am Ende
   */
  schirmchen: {
    pilz: [-14, 21] as Spot,
    halt: [-13, 20] as Spot,
    hut: [-3, 4] as Spot,
    exit: {
      home: [
        [-12, 20],
        [-13, 19],
        [-12, 21],
      ] as readonly Spot[],
      out: [
        [-3, 3],
        [-2, 3],
        [-4, 3],
      ] as readonly Spot[],
    },
    ueber: 1.2,
    vorn: 0.55,
    hinten: 0.3,
  },
} as const;

/**
 * Die Welten der Reise in ihrer Reihenfolge (Konzept, „Das Besondere“: „Eis, Höhle, Wolken, Lava, Wald, Wüste, Wasser,
 * zuletzt Pilze“): je ein Fleck auf dem Hut des Weltenpilzes (`PILZE.weltenpilz.flecken`, PZ5), in der Farbe ihrer Welt
 */
export const FLECKEN: readonly GateTheme[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'];

/** Kennung eines Platzes im Pilzwald (`PILZE.places`) */
export type PilzPlace = keyof typeof PILZE.places;
/**
 * Lieblingsort einer Art (`PILZE.animals`, PZ6): ihr Platz (`PILZE.places`), der Ringweg oder das Ufer des Tauteichs, und
 * die Stelle darin
 */
export type PilzHaunt = { species: PilzeSpeciesId; place: PilzPlace | 'ringweg' | 'tauteich'; at: Spot };

/**
 * Farben des Pilzwalds (Konzept, Teil „Farben“: lila Moos, Hüte in Rot, Blau und Orange; Gold nur für Aktion). Je
 * [Seite, oben]. Der Pilzwall (PZ2): die niedrige Moosbank (`bank`, dunkles Lila wie Moos im Schatten der Hüte; sie
 * trägt den Kontrast 3 : 1 zu Moos und Erdpfad, Test), Stiele (`stalk`, Konzept „Stiele #f3efe6 / #e6dccb“) und Hüte in
 * drei Farben (`hut`: Rot, Blau, Orange zum Rot hin; die Kuppe oben `kuppe`, beim roten Hut cremeweiß wie ein großer
 * Tupfen). Der Stiel des Weltenpilzes (`stem`, bis PZ5 der Platzhalter, seit PZ5 der Stiel unter dem Hut). Auf der Karte der Pilzwall im Ton der Moosbank
 * (`PILZE_MAP` in mitwachsen-map.ts, Test)
 */
export const PILZE_COLORS = {
  bank: ['#1c1428', '#241a38'] as const,
  stalk: ['#e6dccb', '#f3efe6'] as const,
  hut: {
    rot: { cap: ['#c8323a', '#d4434a'] as const, kuppe: ['#c8323a', '#f3efe6'] as const },
    blau: { cap: ['#4f7fd6', '#5b8be0'] as const, kuppe: ['#4f7fd6', '#86aee8'] as const },
    orange: { cap: ['#e2702e', '#e97f3e'] as const, kuppe: ['#e2702e', '#f3a676'] as const },
  },
  stem: ['#d8cfc0', '#f3efe6'] as const,
  /**
   * Der Weltenpilz (PZ5; Skizze 3: „ein sehr großer Pilz mit hellem Stiel und lila Hut“): der Hut in hellem Lila, heller
   * als das Moos (`hut`, die Kuppe noch heller `kuppe`), darunter cremeweiße Lamellen (wie die Riesenpilze), der Stiel
   * hell wie die Stiele (`stem`) mit einem Ring (`ring`) und einer Knolle am Fuß (wie die Riesenpilze). Die acht Flecken
   * matt: die Farbe ihrer Welt (die Blumen der Welten, `MEADOW_FLOWERS`) zur Hälfte im Lila des Huts (`matt`), bis der
   * Rückblick sie anmacht (PZ13). Kein Gold, kein Rot
   */
  weltenpilz: {
    hut: ['#a28cd6', '#c4b3ee'] as const,
    kuppe: ['#b3a1e2', '#d4c7f5'] as const,
    ring: ['#efe6d6', '#faf5ec'] as const,
    matt: 0.5,
  },
  /**
   * Das Zuhause am Pilzbett (PZ3): der Schirmpilz (Konzept: „cremeweißer Hut mit braunen Schuppen“): Hut cremeweiß
   * (`hut`), Lamellen darunter (`lamellen`), Schuppen und Buckel braun (`schuppe`, `buckel`), der schlanke Stiel mit
   * hellbrauner Natterung (`stiel`, `natter`) und Ring (`ring`); die hohlen Hüte der Tröge (Futtertrog orange wie die Hüte
   * am Tanzkreis, Wasserschale cremeweiß wie der Schirmpilz; innen dunkler, `innen`), das Wasser darin (`wasser`)
   */
  schirm: {
    hut: ['#ece2cf', '#f6f0e4'] as const,
    lamellen: ['#dccfb6', '#e6dbc5'] as const,
    schuppe: ['#7e5a3c', '#8e6848'] as const,
    buckel: ['#8f6a4a', '#a27a58'] as const,
    stiel: ['#e6dccb', '#f3efe6'] as const,
    natter: ['#c7b294', '#d4c0a4'] as const,
    ring: ['#efe6d6', '#faf5ec'] as const,
  },
  /**
   * Riesenpilze der Fläche (PZ4): die Lamellen unter dem Hut cremeweiß wie beim Schirmpilz, die Tupfen auf den roten
   * Hüten (Konzept, Teil G: „Hut rot #c8323a, Tupfen #f3efe6“), die Knolle am Fuß des Stiels etwas dunkler als der Stiel
   */
  riese: {
    lamellen: ['#dccfb6', '#e6dbc5'] as const,
    tupfen: ['#f3efe6', '#f3efe6'] as const,
    knolle: ['#d8cbb4', '#e6dccb'] as const,
  },
  /**
   * Orte, die antworten (PZ7): die Pustepilze rund und cremeweiß (`puste`, mit zarten Warzen `warze`) und ihre
   * Sporenwolke (`sporen`, Creme und helles Lila wie Seifenblasen); die Glockenpilze im Tanzkreis orange wie die Hüte am
   * Tanzkreis, mit heller Spitze (`glocke`, `spitze`); der Krötenstein grau mit lila Moos obenauf (`stein`, `moos`); die
   * Seerosen-Pilze: grünes Blatt (`blatt`), darauf ein kleiner Pilz in Rosa (`rose`); Ringe auf dem Tauteich (`ring`);
   * Schnirkels Glitzerspur in Silber und Rosa (`silber`, `rosa`; Konzept: „Silber und Rosa, kein Gold“). Die Hüpfhüte
   * sind rote Hüte mit Tupfen wie die Riesenpilze (`hut.rot`, `riese.tupfen`). Kein Gold
   */
  orte: {
    puste: ['#e9e3d8', '#f7f4ee'] as const,
    warze: ['#d8d0c2', '#e4ddd0'] as const,
    sporen: ['#f3efe6', '#e6dcf7'] as const,
    glocke: ['#e2702e', '#ec8a4c'] as const,
    spitze: ['#e97f3e', '#f6b688'] as const,
    stein: ['#86838f', '#a3a0ad'] as const,
    moos: ['#8f74c4', '#a48ad6'] as const,
    blatt: ['#4f8a4a', '#64a35c'] as const,
    rose: ['#e7b3cd', '#f5d4e4'] as const,
    ring: ['#bfe3f2', '#e3f4fb'] as const,
    silber: ['#cfd4df', '#eef0f6'] as const,
    rosa: ['#eab8d0', '#f8dbe8'] as const,
  },
  /**
   * Die Hutrutsche (PZ8; Konzept: „eine breite, orange Rinne […] ins weiche Moospolster“): die Rinne im Orange der Hüte, im
   * Wechsel heller (`rinne`, `rinneHell`), die Ränder dunkler (`rand`), darunter ein Rücken aus Moos (`ruecken`, dunkler
   * als das Moos, damit man ihn vom Weg unterscheidet); das Moospolster unten und auf dem Startplatz hell und weich
   * (`polster`, dazu Bällchen `bausch`; die Bäusche des Moospolsters unten breit in `kissen`, kaum heller als das Polster,
   * obenauf eine hellere Kuppe `kuppe`, je die Seite etwas heller als die Oberseite, damit kein dunkler Saum bleibt,
   * Review PZ14); die Flocken, die beim „pluff“ aufstieben (`flocke`). Kein Gold, kein Rot
   */
  rutsche: {
    rinne: ['#e2702e', '#ec8a4c'] as const,
    rinneHell: ['#ec8a4c', '#f3a676'] as const,
    rand: ['#c45e24', '#d46a2c'] as const,
    ruecken: ['#7a62ad', '#8f74c4'] as const,
    polster: ['#9e86d2', '#b9a4e6'] as const,
    bausch: ['#b9a4e6', '#d2c3f2'] as const,
    kissen: ['#cbb9f1', '#c4b1ed'] as const,
    kuppe: ['#dacdf6', '#d2c3f2'] as const,
    flocke: ['#e6dcf7', '#f3efe6'] as const,
  },
  /**
   * Das Pilzkarussell (PZ9): der flache Hut orange wie die Hüte am Tanzkreis (`hut`, der Rand dunkler `rand`, oben eine
   * hellere Kuppe `kuppe`), darauf cremeweiße Tupfen (`tupfen`, wie die Riesenpilze); Stiel und Mast cremeweiß wie die
   * Stiele (`stiel`); die Spitze oben ein kleiner orange Hut (`spitze`); die Pilzsitze mit kleinen Hüten in Rot, Blau
   * und Orange (die Hutfarben, `PILZE_COLORS.hut`) auf hellen Stielchen. Kein Gold außer dem Rand des Sitzes am Halt bis
   * zur ersten Fahrt
   */
  karussell: {
    hut: ['#e2702e', '#ec8a4c'] as const,
    rand: ['#c45e24', '#d46a2c'] as const,
    kuppe: ['#ec8a4c', '#f3a676'] as const,
    tupfen: ['#f3efe6', '#f3efe6'] as const,
    stiel: ['#e6dccb', '#f3efe6'] as const,
    spitze: ['#e97f3e', '#f6b688'] as const,
  },
  /**
   * Die Moosbahn der Schneckenbahn (#352 F5): Blättchen quer (`blatt`, Waldgrün wie das Blatt des Wägelchens) und zwei
   * Moosstränge längs darauf (`moos`, dunkles Lila wie der Moosrücken der Hutrutsche). Kein Gold, kein Rot
   */
  bahn: {
    blatt: ['#4f8a4a', '#64a35c'] as const,
    moos: ['#7a62ad', '#8f74c4'] as const,
  },
  /**
   * Der Schirmchenflug (#352 F6): der große Pustepilz rund und cremeweiß wie die kleinen (`orte.puste`, `orte.warze`),
   * obenauf die Schirmchen wie bei einer Pusteblume; ein Schirmchen aus feinen weißen Fasern (`schirm`, fein mit dem
   * Muster `haar`), in der Mitte ein hellerer Knopf (`knopf`), ein dünner heller Stiel (`stiel`) und unten das Samenkorn
   * in Hellbraun (`korn`), an dem sich das Kind festhält. Kein Gold außer dem Ring am Halt bis zum ersten Flug
   */
  schirmchen: {
    schirm: ['#ece8f3', '#ffffff'] as const,
    knopf: ['#f3efe6', '#faf7f1'] as const,
    stiel: ['#e6dccb', '#f3efe6'] as const,
    korn: ['#a07a52', '#b88d60'] as const,
  },
  /**
   * Tag, Abend und Nacht (PZ12, Konzept Teil G): Leuchten der Hüte blau (`blau`, „nachts Leuchten #7fb0ff“) und lila
   * (`lila`, „Leuchten lila #e08cff“), Sporen in der Nacht blass lila (`spore`), Tau weiß (`tau`), der Dunst am Morgen
   * ein helles Lila (`dunst`), die Tropfen des Nieselregens hell (`tropfen`, oben heller). Kein Gold, kein Rot. Mitten in
   * jedem Leuchtfleck ein heller Kern in seiner Farbe (`kernBlau`, `kernLila`, Review PZ14): Blau auf der hellblauen
   * Kuppe (#86aee8) und Lila auf der orangen (#f3a676) stachen kaum ab (Kontrast 1,04 und 1,12), am Abend sah der Hut nur
   * blasser aus; der Kern hat auf jedem Hut mindestens 1,6
   */
  licht: {
    blau: '#7fb0ff',
    lila: '#e08cff',
    kernBlau: '#e3eeff',
    kernLila: '#f7e6ff',
    spore: '#e3c4ff',
    tau: '#ffffff',
    dunst: '#dccff5',
    dunstRand: '#bfb0e7', // Rand eines Schleiers: zu zwei Dritteln Dunst, ein Drittel Moos (#8a76cc), wirkt blasser
    tropfen: ['#cfe0f2', '#f3f8fd'] as const,
  },
  trog: {
    futter: ['#e2702e', '#e97f3e'] as const,
    schale: ['#e6dccb', '#f3efe6'] as const,
    innen: ['#6e5a48', '#7c6754'] as const,
    fuss: ['#d8cbb4', '#e6dccb'] as const,
    wasser: ['#5ea8d8', '#8fcbee'] as const,
  },
};

/**
 * Das Pilzbett (`bedFrame`, PZ3): Rahmen hell wie ein Pilzstiel mit Holzmuster, die Decke moosgrün (auf ihr sitzt in der
 * Nacht vor dem Öffnen die kleine Schnecke, PZ11); kein Rot, kein Gold
 */
export const PILZ_BED = ['#cbb898', '#e2d4ba', 'holz', '#6f9f5c'] as const;

/** Hutfarbe eines Riesenpilzes */
export type HutFarbe = keyof typeof PILZE_COLORS.hut;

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
