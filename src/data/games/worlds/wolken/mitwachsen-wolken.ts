// Wolkenwelt: Maße, Inseln, Brücken, Wohnorte der Tiere und Farben (Plan docs/games/wolkenwelt.md, Teile B und C). Nur
// das Welt-Paket der Wolkenwelt (src/scripts/games/worlds/wolken/) liest diese Daten; es wird nachgeladen. Lieferung 1
// (Grundriss): Ankunftswolke und Kuschelwolke mit Brücke A; Lieferung 2 (erster Teil): Hüpfwolke und Blütenwolke mit den
// Brücken B und C, Regenbogenbüsche, Schleife der Glitzerblase; zweiter Teil (Lieferung 5, #25): Regenbogenberg und
// Sternwolke, Brücken D und E, die zwei Trage-Wölkchen und die Wohnorte der übrigen vier Arten. Umbau U5 (#49, Variante
// V2): Ankunft und Kuschelwolke eine Fläche (Bettwolke), größere Hüpf- und Blütenwolke, nur noch die Brücken B, C, D;
// dazu die flache Füllung (`fill`).
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { RAINBOW_SOFT } from '../../mitwachsen-wolken';

import type { WolkenSpeciesId } from '../../mitwachsen-wolken';

/**
 * Eine Wolkeninsel: Mitte [quer, vom Tor weg] ab der Mündung, Radius samt Wolkenwulst am Rand, Höhe der Oberfläche;
 * `rim`: der innerste Ring des Bodens (ein Feld breit, gleich innen am Wulst) liegt so hoch (Blütenwolke: Rand 3);
 * `peak`: ein Berg (Regenbogenberg): Gipfel an `at` auf Höhe `h`, je `run` Felder Abstand vom Gipfel eine Stufe tiefer,
 * nie unter `Isle.h` (Ringe um den Gipfel, Stufen höchstens eins)
 */
export type Isle = {
  at: readonly [number, number];
  r: number;
  h: number;
  rim?: number;
  peak?: { at: readonly [number, number]; h: number; run: number };
};
/** Kennung einer Insel */
export type IsleId = 'ankunft' | 'kuschel' | 'huepf' | 'blueten' | 'berg' | 'stern';
/**
 * Kennungen aller Regenbogenbrücken, die es je gab (Spielstand `packs.wolken.bruecken`, #34): fest, auch wenn eine Brücke
 * wegfällt, damit alte Stände lesbar bleiben (#46). Die Stelle einer Kennung hier ist ihre Nummer `note` an Feldern und
 * Schalter und ihr Band (Farbe der Sehenswürdigkeit), so klingt und leuchtet jede Brücke immer gleich
 */
export const BRIDGE_IDS = ['a', 'b', 'c', 'd', 'e'] as const;
/** Kennung einer Regenbogenbrücke */
export type BridgeId = (typeof BRIDGE_IDS)[number];
/**
 * Regenbogenbrücke von Insel zu Insel, `id` ihre feste Kennung (`BRIDGE_IDS`), `from` ist die Seite zum Bett hin (dort ist ihr Brückenkopf); `top`: Höhe ihrer
 * Mitte (`peak` der Länge, mittig), sonst vorn die Höhe der ersten, ab der Mitte die der zweiten Insel (Brücke A 1→2, B
 * eben 1 mit Buckel 2, C 2→3→2, D 1→2→1, E 2→3→2); `ends`: Höhe an beiden Enden statt der Höhe der Inseln (am Berg die
 * Höhe seines Hangs dort); `shift`: so viele Felder liegt sie quer neben der Linie zwischen den Mitten (negativ: zur Seite
 * mit kleinerem `across`)
 */
export type Bridge = {
  id: BridgeId;
  from: IsleId;
  to: IsleId;
  top?: number;
  shift?: number;
  ends?: readonly [number, number];
};
/**
 * Thema eines Lieblingsorts (U7 #51): Wolkentrog, Pfütze des Gieß-Wölkchens, Trampolin, Regenbogenbüsche, Hang des
 * Regenbogenbergs (ab Höhe `WOLKEN.slope`)
 */
export type WolkenHaunt = 'trough' | 'rain' | 'trampoline' | 'bushes' | 'slope';
/** Platz einer Sternlaterne (U5 #49): am Kopf einer Brücke (`far`: an ihrem anderen Ende) oder an [quer, vom Tor weg] */
export type Lantern = { bridge: BridgeId; far?: boolean } | { at: readonly [number, number] };
/**
 * Trage-Wölkchen (Lieferung 5): ein Spielgerät zwischen zwei Inseln, Halt `home` auf der Insel, die man zu Fuß erreicht,
 * Halt `out` auf der Sternwolke [quer, vom Tor weg]; seine Kennung in `RIDES`
 */
export type Ferry = {
  id: 'trage-berg' | 'trage-bluete';
  home: readonly [number, number];
  out: readonly [number, number];
};

/**
 * Die Wolkenwelt hinter dem Wolkentor: Wolkeninseln im Himmel, im Ring um eine freie Himmelsmitte (seit U5 fünf
 * Flächen: Bettwolke aus Ankunft und Kuschelwolke, Hüpfwolke, Blütenwolke, Regenbogenberg, Sternwolke). Lagen quer
 * zum Gang (`across`, links negativ) und vom Tor weg (`out`), gemessen von der Mündung des Gangs auf der Ankunftswolke.
 */
export const WOLKEN = {
  /**
   * Halbachsen der Fläche, in der alle sechs Inseln des Plans liegen (Mitte `out` = `ry` hinter der Mündung): Die
   * Inseln reichen quer bis ±23 und vom Tor weg bis 63 (Plan, Teil B)
   */
  shape: { rx: 25, ry: 32 },
  /** so viel Himmel bleibt ringsum frei (wie die Klippen der Grotte) */
  margin: 5,
  /** so viele Felder Abstand hält die Wolkenwelt vom Felsring, von anderen Gängen und Welten */
  gap: 2,
  /**
   * Die Inseln: Ankunftswolke an der Mündung, Kuschelwolke mit dem Zuhause, Hüpfwolke (später mit dem Trampolin),
   * Blütenwolke mit den Regenbogenbüschen, ihr Rand eine Stufe höher als ihr Boden; seit Lieferung 5 der Regenbogenberg
   * (Ringe um den Gipfel bei [14, 49] von 1 bis 5, Stufen höchstens eins; dort später die Rutsche) und die Sternwolke auf
   * Höhe 6, nur mit den Trage-Wölkchen zu erreichen. Die Sternwolke ist eine Stufe größer als im Plan (Radius 6, Mitte
   * eins näher): Auf ihr ist Platz für Glitzerbrunnen und Sternenteich (#26) und den Sternchenpfad 1–9 (#35); bis dahin
   * steht auf ihr nichts außer den beiden Halten
   */
  isles: {
    ankunft: { at: [0, 7], r: 7, h: 1 },
    kuschel: { at: [-9, 14], r: 9, h: 2 },
    huepf: { at: [15, 21], r: 8, h: 1 },
    blueten: { at: [-16, 34], r: 8, h: 2, rim: 3 },
    berg: { at: [14, 44], r: 8, h: 1, peak: { at: [14, 49], h: 5, run: 2 } },
    stern: { at: [0, 57], r: 6, h: 6 },
  } satisfies Record<IsleId, Isle>,
  /**
   * Regenbogenbrücken: von Insel zu Insel, `wide` Felder breit, Geländer aus Wolkenwulst (seit U5 ohne A und E, Ankunft
   * und Kuschelwolke überlappen: eine Fläche mit einer Stufe an der Naht, `groundAt`). B Ankunft–Hüpf (eben 1, in der Mitte ein Buckel auf 2), C Kuschel–Blüten (2→3→2). C liegt fünf Felder außen neben
   * der Linie der Mitten: Das Zuhause liegt im Raster der Karte (das Regenbogendach immer nördlich vom Bett), die Welt im
   * Raster des Gangs; zeigt „vom Tor weg“ nach Norden, landete C sonst hinter der Rückwand des Dachs. Außen, weil innen
   * die Schleife der Glitzerblase liegt. Die erste Brücke der Liste ist das erste Ziel beim Hinführen (`first`,
   * mitwachsen-bruecken.ts): heute A, nach dem Umbau (U5, A und E fallen weg) B
   */
  bridges: [
    { id: 'b', from: 'ankunft', to: 'huepf', top: 2 },
    { id: 'c', from: 'kuschel', to: 'blueten', top: 3, shift: -5 },
    // D Hüpf–Berg, 1 → 2 → 1, am Südfuß des Bergs
    { id: 'd', from: 'huepf', to: 'berg', top: 2 },
  ] satisfies readonly Bridge[],
  wide: 3,
  /** So viel der Länge einer Brücke mit `top` liegt mittig auf dieser Höhe */
  peak: 0.4,
  /**
   * Schleife der Glitzerblase (Rundfahrt, Lieferung 7): eine Ellipse um die freie Himmelsmitte, Halbachsen quer und vom
   * Tor weg; ihre Felder bleiben Himmel (`Cell.lane`), nichts wird darauf gebaut. Kleiner als im Plan (11 × 10): So
   * bleibt sie frei von Kuschel- und Blütenwolke und von der künftigen Brücke D (quer ≈ 10). `start`: dort beginnt die
   * Runde, am künftigen Blasensteg der Kuschelwolke
   */
  lane: { at: [0, 31] as const, rx: 7, ry: 8, start: [-5, 25] as const },
  /**
   * Glitzerblase (#27): ihr Halt, der Blasenring (`halt`), auf dem Rand der Bettwolke, der der Schleife am nächsten ist
   * (fünf Felder vor `lane.start`, dazwischen Wulst und Himmel: die Blase fliegt hinüber, ein Steg braucht es nicht);
   * daneben der kleine Pfad der Zahlensteine 1 bis 3 (`stones`, in dieser Reihe vom Ring weg; bis #76 auch 4 bei (−3, 18)). Liegt in allen vier Lagen
   * auf freiem Boden, den man erreicht, fern von Garten, Gieß-Wölkchen, Kissen und dem Weg Mündung → Bett (Test)
   */
  blase: {
    halt: [-5, 20] as const,
    stones: [
      [-4, 20],
      [-4, 19],
      [-3, 19],
    ] as const,
    /**
     * Bild: Reisehöhe über dem Himmel (dazu der Bogen von `flightZ`), so viel höher zur Sternwolke hin, so viel tiefer an
     * der Hüpfwolke vorbei; zusammen gut 3 bis 6,5 (Plan: 4 bis 8; höher schwebte sie in 2D unter den oberen Rand)
     */
    top: 4,
    up: 1.5,
    down: 1.5,
  },
  /**
   * Regenbogenbüsche auf der Blütenwolke, Lage relativ zu ihrer Mitte [quer, vom Tor weg]: Hineinlaufen pflückt
   * Regenbogenbeeren in den Korb, die in den Wolkentrog kommen (mitwachsen-chores.ts)
   */
  bushes: [
    [-3, -1],
    [2, -3],
    [3, 2],
    [-1, 3],
  ] as const,
  /**
   * Wohnorte der Tiere: je Art ihre Insel; das erste Tier wohnt an seinem Lieblingsort (U7 #51, nach dem Muster
   * `IceHaunt` im Gletschertal): auf seiner Insel das Feld mit dem Thema `near`, das dem Platz `at` (relativ zur Mitte der
   * Insel) am nächsten liegt, und dort das nächste freie Feld, das nicht im Streifen an den Wegen liegt
   * (mitwachsen-wolken-fill.ts, `waysOf`). Das Wolkenalpaka am Wolkentrog, der Flamingo an der Pfütze des Gieß-Wölkchens
   * (sein Teich; sie liegt je Lage woanders, `rainAt`), Ara und Pfau am Trampolin, Einhornfohlen und Regenbogenfalter an
   * den Regenbogenbüschen, Wolkenkätzchen und Sternkäfer oben am Hang des Regenbogenbergs. Die anderen drei verteilt der
   * Seed über dieselbe Insel, ab dem nächsten Morgen laufen sie durch die ganze Gegend (`SCATTER.wolken`, nur das erste
   * bleibt nah, `haunt`). Auf der Sternwolke wohnt niemand
   */
  animals: [
    { species: 'wolkenalpaka', isle: 'kuschel', near: 'trough', at: [0, 0] },
    { species: 'flamingo', isle: 'kuschel', near: 'rain', at: [0, 0] },
    { species: 'ara', isle: 'huepf', near: 'trampoline', at: [0, 0] },
    { species: 'einhornfohlen', isle: 'blueten', near: 'bushes', at: [0, 0] },
    { species: 'pfau', isle: 'huepf', near: 'trampoline', at: [-3, 3] },
    { species: 'regenbogenfalter', isle: 'blueten', near: 'bushes', at: [0, -5] },
    { species: 'wolkenkaetzchen', isle: 'berg', near: 'slope', at: [3, -2] },
    { species: 'sternkaefer', isle: 'berg', near: 'slope', at: [-3, 1] },
  ] satisfies readonly { species: WolkenSpeciesId; isle: IsleId; near: WolkenHaunt; at: readonly [number, number] }[],
  /**
   * Portal der Wolkenwelt (Lieferung 4): eine Plattform auf der Ankunftswolke (`portal`, links vor Brücke B)
   * und ihr Partner im Kreis um das Wolkenbett (`HOMES.wolken.portalRing` = 9) auf einer kleinen Ausbuchtung der
   * Kuschelwolke (`nook`, Radius und Höhe; ihr Boden reicht sonst nur 8 Felder vom Bett): außen quer zum Gang neben der
   * Kuschelwolke, sonst zum Tor hin (seit U6 #50, bis dahin innen quer: das lag seit U5 vier Felder vor dem Portal am
   * Tor), je nachdem, welche Seite nicht hinter dem Regenbogendach liegt (das Zuhause liegt im Raster der Karte, dahinter
   * käme niemand hin). Fern von Brücke C (sie beginnt weiter vom Tor weg), vom Weg Mündung → Bett und der Schleife der
   * Glitzerblase
   */
  portal: [0, 8] as const,
  nook: { r: 4, h: 2 },
  /**
   * Trage-Wölkchen (Lieferung 5): T1 vom Gipfel des Regenbogenbergs (Höhe 5) und T2 vom Nordrand der Blütenwolke (Höhe 3)
   * auf die Sternwolke (Höhe 6), hin und zurück. T2 beginnt seit U5 am Nordrand der näher gerückten Blütenwolke (bis
   * dahin bei (−12, 48))
   */
  ferries: [
    { id: 'trage-berg', home: [14, 49], out: [4, 57] },
    { id: 'trage-bluete', home: [-13, 40], out: [-4, 56] },
  ] satisfies readonly Ferry[],
  /**
   * Wolkenhaufen auf der Hüpfwolke (#35), Lage relativ zu ihrer Mitte [quer, vom Tor weg]: dreimal hineinlaufen, dann
   * steht ein Wolkenschaf. Auf der Außenseite der Insel, fern der Brückenköpfe von B und D, der Plätze von Ara und Pfau
   * und ihrer Mitte (dort bleibt Platz für das Trampolin); ist ein Platz belegt, gilt das nächste freie Feld daneben.
   * Seit U6 (#50) geprüft und geblieben: jeder ≥ 4 von jedem Brückenkopf (der dritte 4,2 vom Kopf von D), nie neben
   * Schalter oder Laterne, frei von der Mitte des Trampolins (Test „Plätze (U6 #50)“)
   */
  heaps: [
    [4, -2],
    [5, 1],
    [3, 4],
  ] as const,
  /**
   * Sternchen-Pfad 1–9 auf der Sternwolke (#35), Lage relativ zu ihrer Mitte [quer, vom Tor weg]: ein Bogen über ihre
   * hintere Hälfte (vom Tor weg), von der Seite des Halts von T2 (1) zur Seite des Halts von T1 (9), mindestens zwei
   * Felder fern beider Halte; die vordere Hälfte bleibt frei für Glitzerbrunnen und Sternenteich (#26)
   */
  stars: [
    [-3, 2],
    [-3, 3],
    [-2, 4],
    [-1, 4],
    [0, 4],
    [1, 4],
    [2, 4],
    [3, 3],
    [3, 2],
  ] as const,
  /**
   * Spielorte (#26), Lagen [quer, vom Tor weg]: das Wolken-Trampolin (3 × 3) in der freien Mitte der Hüpfwolke (relativ
   * zu ihr); die Regenbogenrutsche als Wegpunkte relativ zum Gipfel des Regenbogenbergs (`peak.at`): drei Felder neben dem Gipfel (neben dem Halt von T1),
   * seit #188 F1 in einem weiten Bogen um den Gipfel (Osthang, Hang zum Tor, Westhang; Halbmesser über 3 Felder, die
   * Bahn darf dafür von Ring zu Ring) und hinab zum Südfuß nahe Brücke D (bis dahin eine Spirale mit engen Ecken); auf der Sternwolke (relativ zu ihr, in ihrer vorderen Hälfte, fern der Sternchen und der Halte,
   * zwischen denen der Weg frei bleibt) der Glitzerbrunnen und der Sternenteich (2 × 2); Pusteblumen auf der Blütenwolke
   * (relativ zu ihr, zwischen den Regenbogenbüschen, nie auf ihrem hohen Rand)
   */
  trampoline: [0, 0] as const,
  slide: [
    [3, 0],
    [2, -4],
    [-2, -5],
    [-4, -3],
    [-5, -7],
    [-2, -11],
  ] as const,
  fountain: [2, -2] as const,
  pond: [
    [-2, -3],
    [-1, -3],
    [-2, -2],
    [-1, -2],
  ] as const,
  dandelions: [
    [-4, 1],
    [-2, -4],
    [4, -1],
    [1, 5],
    [-5, -2],
  ] as const,
  /** Klangstein des Tors auf der Ankunftswolke (zweite Fassung `wolken-offen`, seit Lieferung 4) */
  gateStone: [3, 4] as const,
  /**
   * Gieß-Wölkchen über seiner Pfütze gleich neben der Wiese der Kuschelwolke: so weit vom Bett (Felder, wie `HOMES`,
   * nicht gedreht), seitlich vorn neben dem Regenbogendach; links oder rechts, je nachdem, welche Seite weiter von der
   * Ankunftswolke und (seit U6 #50) vom Brückenkopf von C weg liegt. So steht es nie hinter der Rückwand des Dachs
   */
  rain: [6, -3] as const,
  /** Wolkenklee: so viele der freien Felder der Wiese tragen ein Kleeblatt */
  clover: 0.16,
  /**
   * Flache Füllung (Umbau U5 #49, nach dem Muster `SNOW_FILL`, mitwachsen-wolken-fill.ts): je Kästchen von `every` ×
   * `every` Feldern [quer, vom Tor weg] höchstens eine Stelle, die Kästchen in gewürfelter Reihenfolge, bis `count`
   * Felder gefüllt sind (mit Klee und Laternen mindestens 7 Kulisse je 100 begehbare Felder); auf den Inseln Wolkenblumen
   * (`cloudflower`, ein kleines Feld von `flowers` Feldern in einer Farbe aus `blooms` je Insel), auf der Sternwolke und
   * am Regenbogenberg ab Höhe `dust` Sternstaub (`stardust`, ab und zu zwei, `twin`). Alles flach und begehbar. Frei bleiben (Radius in
   * Feldern, `keep`): Garten ums Bett, Brückenköpfe beider Enden samt Schalter, Mündung, Klangstein des Tors, Plattformen
   * des Portals, Gieß-Wölkchen, Wolkenhaufen, Trampolin, Anfang und Ende der Rutsche, Halte der Trage-Wölkchen
   */
  fill: {
    every: 3,
    count: 52,
    flowers: [1, 3] as const,
    twin: 0.4,
    dust: 3,
    keep: { garden: 6.5, head: 2.5, mouth: 2, stone: 1, portal: 2.5, rain: 1.5, heap: 1.5, play: 2.5, halt: 1.5 },
    /** Farben der Wolkenblumen je Insel (Stellen in `WOLKEN_COLORS.blooms`) */
    blooms: { ankunft: [0, 2], kuschel: [0, 1], huepf: [2, 4], blueten: [0, 1, 3, 5], berg: [1, 5] },
    /**
     * Sternlaternen (fest, Vanille und Hellgelb, nie Aktionsgold): an den Brückenköpfen (`bridge`, gegenüber dem Schalter;
     * `far`: am anderen Ende, beim Weg auf die Brücke), neben dem Portal am Tor (auf der Seite des Klangsteins; seit
     * U6 #50, dahinter lag sie ein Feld neben dem Weg vom Bett zu Brücke B) und am Blasenring der Glitzerblase (`at`
     * [quer, vom Tor weg], bis zwei Felder daneben); je das erste freie Feld der Plätze dort, nie neben einem anderen festen Ding
     * oder einer Plattform
     */
    lanterns: [
      { bridge: 'b' },
      { bridge: 'c' },
      { bridge: 'd' },
      { bridge: 'b', far: true },
      { bridge: 'c', far: true },
      { bridge: 'd', far: true },
      { at: [3, 7] },
      { at: [-6, 21] },
    ] as readonly Lantern[],
  },
  /**
   * Wolkentürmchen (U7 #51, fest, nur Zierde): bis `count` je Welt, höchstens `per` je Insel aus `isles` (nie auf der
   * Bettwolke, nie auf der Sternwolke), je `apart` Felder voneinander; gesetzt vor der Suche, was man erreicht, wie die
   * Laternen: nur auf freiem Wolkenboden fern der Sperrliste (`fill.keep`), ringsum nichts Festes, keine Plattform, kein
   * Regenbogenboden, und nie im Streifen von zwei Feldern an den Wegen (Mündung → Bett → Brückenköpfe, über die Inseln
   * zu den Halten). Jedes Türmchen nimmt der flachen Füllung ein Feld: Die Kulisse bleibt bei ≈ 8 je 100 Feldern
   */
  towers: {
    count: 12,
    per: 4,
    apart: 4,
    isles: ['huepf', 'blueten', 'berg'] as readonly IsleId[],
  },
  /**
   * Papierdrache am Pfahl (#71, Kulisse): Wunschplatz des Pfahls relativ zur Mitte der Blütenwolke, abseits des Wegs vom
   * Kopf von C zum Halt von T2; frei wie ein Türmchen, sonst das nächste freie Feld (mitwachsen-wolken-fill.ts, `placeKite`)
   */
  kite: [-5, 2] as const,
  /** Ab dieser Höhe ist der Regenbogenberg Hang (Lieblingsort von Wolkenkätzchen und Sternkäfer, U7 #51) */
  slope: 3,
  /**
   * Treibende Wölkchen über dem Himmel (U7 #51, nur Bild): `count` je Welt (der Seed wählt 6 bis 8), über Himmel in
   * der Fläche, je Spur `swing` Felder hin und her (in `period` ms einmal), `z` über dem Himmel; jedes Feld ihrer Spur
   * ist Himmel, nicht die Schleife der Glitzerblase und `gap` Felder fern von ihr, fern von Inseln und Brücken, nie über
   * Mündung und Steg (o ≤ 1); je `apart` Felder voneinander. Still bei reduzierter Bewegung und „Kamera bewegen: aus“
   */
  drift: { count: [6, 8] as const, swing: 1.5, period: 7000, z: 0.3, gap: 2, apart: 7 },
};

/** Platz der Wolkenwelt samt Rand und Abstand (`Region.room` der Wolkenwelt sagt dem Kern dasselbe, Test) */
export const WOLKEN_ROOM = {
  rx: WOLKEN.shape.rx + WOLKEN.margin,
  ry: WOLKEN.shape.ry + WOLKEN.margin,
  gap: WOLKEN.gap,
};

/**
 * Farben der Dinge der Wolkenwelt: Himmel (oben, hell), Wolke (Seite, oben), Lack der Tröge (Rosa, Hellblau), Beeren,
 * Wasser, Pfosten des Regenbogendachs (Holz), Klee. Kein Aktionsgold: Gold heißt „hier kannst du etwas tun“, das zeigen
 * hier nur Torplatte und später Sattel und Zahlensteine (Plan, Teil B)
 */
export const WOLKEN_COLORS = {
  sky: ['#9fd3f2', '#b6def5', '#cfe9f8'] as const,
  mist: '#dceffa',
  cloud: ['#e6eef7', '#ffffff'] as const,
  shade: '#d6e2ef',
  trough: ['#f2a7bd', '#f7c3d2'] as const,
  bowl: ['#8cc8ee', '#b5dcf5'] as const,
  berries: ['#e77fb3', '#f6b0dc'] as const,
  water: ['#5aa6e8', '#8cc6f0'] as const,
  shine: '#e8f5fe',
  wood: ['#c9a27a', '#dcbb95'] as const,
  clover: ['#8fd19a', '#b5e3bb'] as const,
  leaf: ['#9ad6a8', '#bfe8c6'] as const,
  /** Glitzern an den Regenbogenbeeren: Vanille, leuchtet weich (`halo`), kein Aktionsgold */
  glitter: '#ffe9a8',
  /** Wolkenschaf (#35): Wolle aus Wolke, Gesicht und Beinchen in sanftem Lila-Grau, Augen, rosa Bäckchen */
  wool: ['#eef3fa', '#ffffff'] as const,
  face: ['#b9adc9', '#cdc3da'] as const,
  eye: '#3a3550',
  cheek: '#f6b0dc',
  /** Sternchen des Pfads (#35): Vanille mit hellem Kern (kein Aktionsgold), Ziffer in dunklem Lila */
  star: ['#ffe9a8', '#fff6c2'] as const,
  ink: '#5b4a8a',
  /** Spielorte (#26): Tuch des Trampolins (Lavendel), Pusteblumen (Stiel, Schirmchen), Sternenteich (Himmel im Wasser) */
  canvas: ['#cdb8f0', '#e2d6f7'] as const,
  stem: ['#8fd19a', '#b5e3bb'] as const,
  fluff: ['#f4f7fb', '#ffffff'] as const,
  pond: ['#7cc0ec', '#a9d8f5'] as const,
  /** Füllung (U5 #49): Blüten der Wolkenblumen in Pastell (Rosa, Lavendel, Hellblau, Hellgelb, Mint, Pfirsich), ihre Mitte Vanille */
  blooms: ['#f6b0dc', '#cdb8f0', '#a9d8f5', '#fff6c2', '#b5e3bb', '#ffd1bd'] as const,
  /** Sternlaterne (U5 #49): Laterne in Vanille und Hellgelb (kein Aktionsgold, kein Leuchten), Pfosten Holz */
  lamp: ['#ffe9a8', '#fff6c2'] as const,
  rainbow: RAINBOW_SOFT,
};
