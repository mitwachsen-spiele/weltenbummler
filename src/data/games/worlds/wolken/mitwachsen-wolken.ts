// Wolkenwelt: Maße, Inseln, Brücken, Wohnorte der Tiere und Farben (Plan docs/games/wolkenwelt.md, Teile B und C). Nur
// das Welt-Paket der Wolkenwelt (src/scripts/games/worlds/wolken/) liest diese Daten; es wird nachgeladen. Lieferung 1
// (Grundriss): Ankunftswolke und Kuschelwolke mit Brücke A; Lieferung 2 (erster Teil): Hüpfwolke und Blütenwolke mit den
// Brücken B und C, Regenbogenbüsche, Schleife der Glitzerblase; Regenbogenberg, Sternwolke, D und E mit Lieferung 5.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { RAINBOW_SOFT } from '../../mitwachsen-wolken';

import type { WolkenSpeciesId } from '../../mitwachsen-wolken';

/**
 * Eine Wolkeninsel: Mitte [quer, vom Tor weg] ab der Mündung, Radius samt Wolkenwulst am Rand, Höhe der Oberfläche;
 * `rim`: der innerste Ring des Bodens (ein Feld breit, gleich innen am Wulst) liegt so hoch (Blütenwolke: Rand 3)
 */
export type Isle = { at: readonly [number, number]; r: number; h: number; rim?: number };
/** Kennung einer Insel */
export type IsleId = 'ankunft' | 'kuschel' | 'huepf' | 'blueten';
/**
 * Regenbogenbrücke von Insel zu Insel; `top`: Höhe ihrer Mitte (`peak` der Länge, mittig), sonst vorn die Höhe der
 * ersten, ab der Mitte die der zweiten Insel (Brücke A 1→2, B eben 1 mit Buckel 2, C 2→3→2); `shift`: so viele Felder
 * liegt sie quer neben der Linie zwischen den Mitten (negativ: zur Seite mit kleinerem `across`)
 */
export type Bridge = { from: IsleId; to: IsleId; top?: number; shift?: number };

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
   * Die Inseln des ersten Teils: Ankunftswolke an der Mündung, Kuschelwolke mit dem Zuhause, Hüpfwolke (später mit dem
   * Trampolin), Blütenwolke mit den Regenbogenbüschen, ihr Rand eine Stufe höher als ihr Boden
   */
  isles: {
    ankunft: { at: [0, 6], r: 6, h: 1 },
    kuschel: { at: [-13, 20], r: 9, h: 2 },
    huepf: { at: [14, 19], r: 7, h: 1 },
    blueten: { at: [-15, 42], r: 8, h: 2, rim: 3 },
  } satisfies Record<IsleId, Isle>,
  /**
   * Regenbogenbrücken: von Insel zu Insel, `wide` Felder breit, Geländer aus Wolkenwulst. A Ankunft–Kuschel (1→2),
   * B Ankunft–Hüpf (eben 1, in der Mitte ein Buckel auf 2), C Kuschel–Blüten (2→3→2). C liegt fünf Felder außen neben
   * der Linie der Mitten: Das Zuhause liegt im Raster der Karte (das Regenbogendach immer nördlich vom Bett), die Welt im
   * Raster des Gangs; zeigt „vom Tor weg“ nach Norden, landete C sonst hinter der Rückwand des Dachs. Außen, weil innen
   * die Schleife der Glitzerblase liegt
   */
  bridges: [
    { from: 'ankunft', to: 'kuschel' },
    { from: 'ankunft', to: 'huepf', top: 2 },
    { from: 'kuschel', to: 'blueten', top: 3, shift: -5 },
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
   * Regenbogenbüschen (Plan, Teil C)
   */
  animals: [
    { species: 'wolkenalpaka', isle: 'kuschel', at: [0, 7] },
    { species: 'flamingo', isle: 'kuschel', at: 'rain' },
    { species: 'ara', isle: 'huepf', at: [0, 0] },
    { species: 'einhornfohlen', isle: 'blueten', at: [0, 0] },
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
  rainbow: RAINBOW_SOFT,
};
