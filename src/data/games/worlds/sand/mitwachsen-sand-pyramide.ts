// Pyramide außen, Stufe 1 der Wüstenwelt (#217 Aufgabe 11, Plan docs/games/wuestenwelt.md; Entwurf Teil D „Die
// Pyramide, Stufe 1“) – reine Daten: Maße und Farben der großen Stufenpyramide, der schlafenden Tür, der sechs
// Feuerschalen mit echtem Feuer, der Sturmglocke und ihres Abzugs. Lagen und Grundriss stehen in `SAND`
// (mitwachsen-sand.ts: `pyramid`, `door`, `bowls`); hier steht nur, wie es aussieht und wie lange es dauert.
// Gold nur für Aktion (der Rand einer kalten Schale, der Skarabäus der wachen Tür); Schmuck in Vanille und Bernstein.
// Eigene Grafik: eine glatte Stufenpyramide ohne Türme, ohne Streifen, ohne Terrakotta-Muster.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramide außen)

/**
 * Die Pyramide (24 × 24 Felder, `SAND.pyramid`): sechs Stufen, je `wide` Felder breit und `tall` Blöcke hoch, oben in
 * der Mitte der Deckstein (`cap` Blöcke, 2 × 2 Felder). Zusammen 6 · 1,8 + 1 = 11,8 Blöcke über dem Sand (Entwurf:
 * „11 bis 12 Blöcke, 6 Stufen zu je etwa 1,8 Blöcken, darauf der Deckstein“), das Höchste im Spiel
 */
export const PYRAMIDE = {
  steps: 6,
  wide: 2,
  tall: 1.8,
  cap: 1,
  /**
   * Die schlafende Tür in der Rückwand der Türnische: so hoch (`tall`), so weit in die Stufe zurück (`inset`, darin der
   * Steinflügel), Rahmen so breit (`frame`); Sonne (Halbmesser `sun`) und Skarabäus darunter atmen in `breath` ms einmal
   * hell und wieder dunkel (4 Stufen), bei reduzierter Bewegung leuchten sie gleichmäßig
   */
  door: { tall: 1.7, inset: 0.16, frame: 0.12, sun: 0.34, breath: 3200 },
} as const;

/**
 * Die sechs Feuerschalen: zwei große an der Tür auf Säulen von 1,5 Blöcken, vier kleinere am Weg auf Säulen von 1 Block
 * (Entwurf). `bowl`: Breite der Bronzeschale, `flame`: Höhe der Flamme, `wide` ihre Breite
 */
export const FEUERSCHALEN = {
  door: { pillar: 1.5, bowl: 0.9, flame: 1.15, wide: 0.6 },
  way: { pillar: 1, bowl: 0.72, flame: 0.9, wide: 0.5 },
  /** so viele Schalen gibt es; brennen alle, zieht der Sturm ab */
  count: 6,
  /** die Flammen wiegen sich alle `every` ms eine Stufe weiter (etwas ruhiger als in der Lava-Welt) */
  every: 360,
  /** Glitzi pustet den Funken hinein: so viele Takte (0,1 s) fliegt er, dann springt die Flamme auf (`grow` Takte) */
  puff: 6,
  grow: 4,
  /**
   * so lange (Takte) hält Glitzi vor einer brennenden Schale die Hände warm; so lange (`wind`) muss das Kind aufgehört
   * haben, gegen den Sturm in der Türnische zu drücken, bevor er wieder rauscht (einmal je Annäherung)
   */
  warm: 12,
  wind: 15,
  /** ein Funke steigt je Schale höchstens alle `spark[0]` ms (dazu bis `spark[1]` ms Versatz je Schale), `spark[2]` ms lang */
  spark: [2600, 900, 1500] as const,
} as const;

/**
 * Die Sturmglocke (Entwurf: „Bänder aus Sand in drei Tönen liegen schräg und kreisen sichtbar um die Pyramide, oben
 * schließt eine dunklere, runde Staubwolke die Glocke ab wie eine Haube“): ein Objekt, Halbmesser `r` Felder (34 Felder
 * Durchmesser), `tall` Blöcke hoch, ihre Mitte `back` Felder hinter der Mitte der Pyramide (ihr Rand liegt gleich hinter
 * den beiden Türschalen, so erreicht das Kind alle sechs Schalen auch im Sturm). `layers` Lagen zu je `bands` Bändern
 * (jedes aus `pieces` dünnen, kurzen Strichen am Kreis entlang, die schräg ansteigen, mit Lücken dazwischen und einem
 * losen Fetzen am Ende: Wind, keine Bretter), `grains` Körnchen als kurze Windstriche rundum, vor dem Vorplatz in
 * Kopfhöhe des Kindes `near` Windlinien und `curls` Wirbel: zusammen 60 Bänder und Teilchen (Entwurf: 40 bis 60), dazu die Haube als Ring aus `caps` runden
 * Wolken mit einem Loch über dem Deckstein und ihr Saum (`skirt` Wolken am Rand der Glocke, tiefer, so sieht man die
 * Haube auch vom Vorplatz aus; flach, ohne echten Schatten: Bildrate, gemessen in Aufgabe 0). Sie dreht in `stages`
 * Stufen je `stepMs` ms; mit jeder brennenden Schale langsamer (`slow`: Faktor je Zahl brennender Schalen), die Haube
 * heller. Bei reduzierter Bewegung steht sie still
 */
export const STURM = {
  r: 17,
  tall: 13,
  back: 5,
  layers: 5,
  bands: 6,
  pieces: 8,
  grains: 10,
  near: 17,
  curls: 3,
  caps: 12,
  skirt: 14,
  stages: 12,
  stepMs: 170,
  slow: [1, 1.35, 1.8, 2.4, 3.2, 4.3, 6] as const,
  /** so weit (Felder) um ihren Rand wird sie durchscheinend, wenn die Figur im Bild hinter ihr steht */
  sheer: 3,
  /** Der Sturm zieht ab (einmal im Spiel, Entwurf: etwa 10 s): so viele Takte (0,1 s) */
  leave: 100,
  /** Die Haufen aus Sand, die danach am Fuß der Pyramide liegen bleiben */
  heaps: 10,
} as const;

/**
 * Farben (Entwurf: Ocker, Sand und Rost für die Bänder, die Haube dunkler; Gold nur für Aktion, Schmuck in Vanille,
 * Hellgelb und Bernstein). Die Pyramide in warmem Sandstein, je Stufe etwas heller nach oben, die Seiten dunkler als
 * die Oberseiten, damit man die Stufen liest; deutlich tiefer als der helle Sand davor
 */
export const PYRAMIDE_COLORS = {
  /** je Stufe (unten zuerst): Seite, Oberseite */
  steps: [
    ['#b98648', '#d2a56a'],
    ['#bd8b4d', '#d6aa6f'],
    ['#c19052', '#daaf74'],
    ['#c59557', '#ddb479'],
    ['#c99a5c', '#e1b97e'],
    ['#cd9f61', '#e4be83'],
  ] as const,
  /** der Deckstein: Vanille, glänzt (kein Aktionsgold) */
  cap: ['#f3dc96', '#fbe9a6'] as const,
  /** Rahmen der Tür und der Steinflügel, etwas kühler und dunkler als die Stufen */
  frame: ['#9c7445', '#b08654'] as const,
  leaf: ['#8a6a4a', '#9c7a56'] as const,
  /** die schlafende Sonne auf der Tür: Bernstein, die geschlossenen Augen dunkel; wach mit offenen Augen */
  sun: ['#d99a3e', '#e8b25a'] as const,
  lid: '#5a4030',
  /** der Skarabäus: atmet zwischen dunklem und hellem Bernstein; wach in Aktionsgold */
  scarab: ['#9a6428', '#c98a3a', '#e0a24c'] as const,
  /** Säule der Feuerschale (heller Sandstein), Bronzeschale, Glut darin, solange sie kalt ist */
  pillar: ['#c7a273', '#d9b787'] as const,
  bronze: ['#8a5a2e', '#a8743a'] as const,
  /** heller Rand oben an der Schale (Lippe), so liest man sie als Schale, die sich nach oben weitet */
  lip: '#c8925a',
  coal: '#4a3523',
  /** Glitzis Funke, wenn sie pustet: ihre Farben (Vanille, Rosa, Himmelblau, wie die Glitzerspur) */
  puff: ['#fbe9a6', '#f29ab8', '#9fd8f0'] as const,
  /**
   * Bänder der Sturmglocke in drei Tönen aus Sand und Ocher (durchscheinend gezeichnet, ein Schleier: kein Holzbraun),
   * Körnchen, Haube von dunkel (Sturm) bis hell (gleich fort)
   */
  storm: ['#d4a259', '#f0dcaa', '#c8914e'] as const,
  grain: '#f7ead0',
  hood: ['#8a6a4c', '#d2bc98'] as const,
  /** Haufen aus Sand, die nach dem Abzug am Fuß liegen bleiben */
  heap: ['#d6aa70', '#e2bc86'] as const,
} as const;

/**
 * Feuer der Wüste (Entwurf: „etwas gelber als die Glut“ der Lava-Welt): unten Orange statt Rot, darüber Bernstein und
 * Honig, die Spitze fast weiß; Funken in Honig, die Glut vergeht über Bernstein zu Orange (`FireColors` in
 * src/scripts/games/mitwachsen-fire.ts)
 */
export const SAND_FIRE = {
  foot: '#e8742c',
  ember: '#f59a34',
  honey: '#ffcf4a',
  tip: '#fff4cc',
  spark: ['#ffcf4a', '#fff4cc'] as const,
  glow: ['#f59a34', '#ffcf4a'] as const,
};
