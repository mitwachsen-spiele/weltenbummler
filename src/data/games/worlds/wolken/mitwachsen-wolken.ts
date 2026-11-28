// Wolkenwelt: Maße, Inseln, Brücken und Farben (Plan docs/games/wolkenwelt.md, Teil B). Nur das Welt-Paket der
// Wolkenwelt (src/scripts/games/worlds/wolken/) liest diese Daten; es wird nachgeladen. Lieferung 1 (Grundriss):
// Ankunftswolke und Kuschelwolke mit Brücke A; die übrigen Inseln und Brücken kommen mit den Lieferungen 2 und 5.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { RAINBOW_SOFT } from '../../mitwachsen-wolken';

/** Eine Wolkeninsel: Mitte [quer, vom Tor weg] ab der Mündung, Radius samt Wolkenwulst am Rand, Höhe der Oberfläche */
export type Isle = { at: readonly [number, number]; r: number; h: number };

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
  /** Die Inseln der ersten Lieferung: Ankunftswolke an der Mündung, Kuschelwolke mit dem Zuhause */
  isles: {
    ankunft: { at: [0, 6], r: 6, h: 1 },
    kuschel: { at: [-13, 20], r: 9, h: 2 },
  } satisfies Record<string, Isle>,
  /** Regenbogenbrücken: von Insel zu Insel, `wide` Felder breit, Geländer aus Wolkenwulst (Brücke A: Ankunft–Kuschel) */
  bridges: [{ from: 'ankunft', to: 'kuschel' }] as const,
  wide: 3,
  /** Platz des künftigen Klangsteins des Tors auf der Ankunftswolke (Fassung „offen“ kommt mit Lieferung 4) */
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
  rainbow: RAINBOW_SOFT,
};
