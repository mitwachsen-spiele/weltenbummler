// Wolkenwelt: Maße, Inseln, Brücken, Wohnorte der Tiere und Farben (Plan docs/games/wolkenwelt.md, Teile B und C). Nur
// das Welt-Paket der Wolkenwelt (src/scripts/games/worlds/wolken/) liest diese Daten; es wird nachgeladen. Lieferung 1
// (Grundriss): Ankunftswolke und Kuschelwolke mit Brücke A; Lieferung 2 (erster Teil): Hüpfwolke und Blütenwolke mit den
// Brücken B und C, Regenbogenbüsche, Schleife der Glitzerblase; zweiter Teil (Lieferung 5, #25): Regenbogenberg und
// Sternwolke, Brücken D und E, die zwei Trage-Wölkchen und die Wohnorte der übrigen vier Arten.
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
 * Trage-Wölkchen (Lieferung 5): ein Spielgerät zwischen zwei Inseln, Halt `home` auf der Insel, die man zu Fuß erreicht,
 * Halt `out` auf der Sternwolke [quer, vom Tor weg]; seine Kennung in `RIDES`
 */
export type Ferry = {
  id: 'trage-berg' | 'trage-bluete';
  home: readonly [number, number];
  out: readonly [number, number];
};

/**
 * Die Wolkenwelt hinter dem Wolkentor: einzelne Wolkeninseln im Himmel, im Ring um eine freie Himmelsmitte. Lagen quer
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
    ankunft: { at: [0, 6], r: 6, h: 1 },
    kuschel: { at: [-13, 20], r: 9, h: 2 },
    huepf: { at: [14, 19], r: 7, h: 1 },
    blueten: { at: [-15, 42], r: 8, h: 2, rim: 3 },
    berg: { at: [14, 44], r: 8, h: 1, peak: { at: [14, 49], h: 5, run: 2 } },
    stern: { at: [0, 57], r: 6, h: 6 },
  } satisfies Record<IsleId, Isle>,
  /**
   * Regenbogenbrücken: von Insel zu Insel, `wide` Felder breit, Geländer aus Wolkenwulst. A Ankunft–Kuschel (1→2),
   * B Ankunft–Hüpf (eben 1, in der Mitte ein Buckel auf 2), C Kuschel–Blüten (2→3→2). C liegt fünf Felder außen neben
   * der Linie der Mitten: Das Zuhause liegt im Raster der Karte (das Regenbogendach immer nördlich vom Bett), die Welt im
   * Raster des Gangs; zeigt „vom Tor weg“ nach Norden, landete C sonst hinter der Rückwand des Dachs. Außen, weil innen
   * die Schleife der Glitzerblase liegt. Die erste Brücke der Liste ist das erste Ziel beim Hinführen (`first`,
   * mitwachsen-bruecken.ts): heute A, nach dem Umbau (U5, A und E fallen weg) B
   */
  bridges: [
    { id: 'a', from: 'ankunft', to: 'kuschel' },
    { id: 'b', from: 'ankunft', to: 'huepf', top: 2 },
    { id: 'c', from: 'kuschel', to: 'blueten', top: 3, shift: -5 },
    // D Hüpf–Berg an der Innenseite (quer 10, eins neben der Schleife der Glitzerblase), 1 → 2 → 1, am Südfuß des Bergs
    { id: 'd', from: 'huepf', to: 'berg', top: 2, shift: -4 },
    // E Blüten–Berg quer bei etwa 46 vom Tor weg, nördlich der Schleife, 2 → 3 → 2 (am Hang des Bergs liegt dort Höhe 2)
    { id: 'e', from: 'blueten', to: 'berg', top: 3, shift: -3, ends: [2, 2] },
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
   * Wohnorte der Tiere: je Art ihre Insel und dort der Platz des ersten Tiers relativ zur Mitte der Insel; die anderen
   * drei verteilt der Seed über dieselbe Insel. Der Flamingo wohnt an der Pfütze des Gieß-Wölkchens (`rain`), das
   * Wolkenalpaka auf der anderen Seite der Kuschelwolke, der Ara auf der Hüpfwolke, das Einhornfohlen zwischen den
   * Regenbogenbüschen (Plan, Teil C); seit Lieferung 5 der Pfau auf der Hüpfwolke neben dem Ara, der Regenbogenfalter
   * über den Blüten, Wolkenkätzchen und Sternkäfer am Hang des Regenbogenbergs. Auf der Sternwolke wohnt niemand
   */
  animals: [
    { species: 'wolkenalpaka', isle: 'kuschel', at: [0, 7] },
    { species: 'flamingo', isle: 'kuschel', at: 'rain' },
    { species: 'ara', isle: 'huepf', at: [0, 0] },
    { species: 'einhornfohlen', isle: 'blueten', at: [0, 0] },
    { species: 'pfau', isle: 'huepf', at: [-3, 3] },
    { species: 'regenbogenfalter', isle: 'blueten', at: [0, -5] },
    { species: 'wolkenkaetzchen', isle: 'berg', at: [3, -2] },
    { species: 'sternkaefer', isle: 'berg', at: [-3, 1] },
  ] satisfies readonly { species: WolkenSpeciesId; isle: IsleId; at: readonly [number, number] | 'rain' }[],
  /**
   * Portal der Wolkenwelt (Lieferung 4): eine Plattform auf der Ankunftswolke (`portal`, zwischen den Brücken A und B)
   * und ihr Partner im Kreis um das Wolkenbett (`HOMES.wolken.portalRing` = 9) auf einer kleinen Ausbuchtung der
   * Kuschelwolke (`nook`, Radius und Höhe; ihr Boden reicht sonst nur 8 Felder vom Bett), quer zum Gang neben der
   * Kuschelwolke: außen, sonst innen, je nachdem, welche Seite nicht hinter dem Regenbogendach liegt (das Zuhause liegt im
   * Raster der Karte, dahinter käme niemand hin). Fern von Brücke A, Brücke C (sie beginnt weiter vom Tor weg) und der
   * Schleife der Glitzerblase
   */
  portal: [0, 8] as const,
  nook: { r: 4, h: 2 },
  /**
   * Trage-Wölkchen (Lieferung 5): T1 vom Gipfel des Regenbogenbergs (Höhe 5) und T2 vom Nordrand der Blütenwolke (Höhe 3)
   * auf die Sternwolke (Höhe 6), hin und zurück. T2 beginnt zwei Felder weiter außen als im Plan (−10, 47): So fliegt es
   * nicht über den Brückenkopf von E
   */
  ferries: [
    { id: 'trage-berg', home: [14, 49], out: [4, 57] },
    { id: 'trage-bluete', home: [-12, 48], out: [-4, 56] },
  ] satisfies readonly Ferry[],
  /**
   * Wolkenhaufen auf der Hüpfwolke (#35), Lage relativ zu ihrer Mitte [quer, vom Tor weg]: dreimal hineinlaufen, dann
   * steht ein Wolkenschaf. Auf der Außenseite der Insel, fern der Brückenköpfe von B und D, der Plätze von Ara und Pfau
   * und ihrer Mitte (dort bleibt Platz für das Trampolin); ist ein Platz belegt, gilt das nächste freie Feld daneben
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
   * zu ihr); die Regenbogenrutsche als Wegpunkte relativ zum Gipfel des Regenbogenbergs (`peak.at`): neben dem Gipfel des Regenbogenbergs (zwei Felder
   * neben dem Halt von T1), in einer Dreiviertel-Spirale um den Gipfel (Westhang, Südhang, Osthang) und hinab zum Südfuß
   * nahe Brücke D; auf der Sternwolke (relativ zu ihr, in ihrer vorderen Hälfte, fern der Sternchen und der Halte,
   * zwischen denen der Weg frei bleibt) der Glitzerbrunnen und der Sternenteich (2 × 2); Pusteblumen auf der Blütenwolke
   * (relativ zu ihr, zwischen den Regenbogenbüschen, nie auf ihrem hohen Rand)
   */
  trampoline: [0, 0] as const,
  slide: [
    [-2, -1],
    [-3, -3],
    [-2, -5],
    [1, -6],
    [4, -6],
    [5, -7],
    [3, -10],
    [0, -11],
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
   * Ankunftswolke (und so von Brücke A) weg liegt. So steht es nie hinter der Rückwand des Dachs
   */
  rain: [6, -3] as const,
  /** Wolkenklee: so viele der freien Felder der Wiese tragen ein Kleeblatt */
  clover: 0.16,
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
  rainbow: RAINBOW_SOFT,
};
