// Pyramidenplatte und Eingang der Pyramide (#217 Aufgabe 11c, Wunsch des Vaters vom 24.12.2026: im Spieltest lag die
// Pyramide im Bild unten, und den Eingang sah man nicht) – reine Daten: Maße und Farben des prächtigen Eingangs (Treppe,
// Säulenvorhalle mit geflügelter Sonnenscheibe, Fassade mit Bildstreifen aus eigenen Hieroglyphen), der drei
// Pharaonenkatzen aus Sandstein (Bastet, Sekhmet, Mafdet) und der goldenen Platte auf dem Vorplatz. Lagen der Felder
// stehen in `SAND` (mitwachsen-sand.ts: `entrance`); hier steht nur, wie es aussieht und wie lange es dauert.
// Alle Maße im Rahmen des Eingangs (src/scripts/games/worlds/sand/mitwachsen-sand-eingang-look.ts): `r` nach rechts, wie
// es ein Kind vor der Tür sieht, `f` von der Vorderseite des Steinflügels in die Pyramide hinein (davor negativ), `z` über
// dem Sand. Gold nur an der Tür und auf der Platte (Aktion); Schmuck in Vanille, Bernstein und Türkis, nichts Rotes.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramidenplatte und Eingang)

/**
 * Der Eingang: eine breite Treppe aus drei flachen Stufen (`step` je Stufe, so hoch wie die Wurzeln der Wald-Welt
 * zusammen, `ROOT_TOP`: es verschwinden nur die Sohlen) hinauf auf den Absatz der Türnische, davor die Säulenvorhalle
 * (zwei Säulen, Sturz mit der geflügelten Sonnenscheibe, darauf Bastet), dahinter die Fassade (`facade` Felder zu jeder
 * Seite, `tall` hoch, mit Gesims) mit den Bildstreifen. Die Tür im Grund der Nische ist hoch (`door`), mit goldenem
 * Rahmen (`gold` breit)
 */
export const EINGANG = {
  /** Höhe je Stufe (drei Stufen und der Absatz in der Nische auf der Höhe der obersten) */
  step: 0.1,
  /** Fassade: so weit zu jeder Seite der Mitte (Felder), so hoch (Blöcke), Gesims obenauf */
  facade: { half: 6, tall: 4.4, cornice: 0.16, lip: 0.08 },
  /** Säulen: Mitte so weit von der Mitte, Halbmesser, Höhe des Schafts über dem Absatz, Kapitell */
  column: { at: 1.5, r: 0.3, tall: 2.45, capital: 0.3 },
  /** Sturz der Vorhalle über den Säulen: halbe Breite, Unterkante, Höhe; Gesims darauf */
  lintel: { half: 2.15, z: 2.75, tall: 0.7, cornice: 0.14 },
  /** Die Tür: Steinflügel so hoch über dem Absatz, goldener Rahmen so breit; der Flügel lässt zu jeder Seite `side` frei */
  door: { tall: 2.35, gold: 0.09, side: 0.12 },
  /**
   * Geflügelte Sonnenscheibe vorn am Sturz (Bernstein und Vanille): Scheibe mit Halbmesser `sun`, Flügel bis `wing` zur
   * Seite, in `feathers` Lagen
   */
  sun: { r: 0.34, wing: 2.1, feathers: 3 },
  /** Sockel der Statuen links und rechts der Treppe: Mitte so weit zur Seite, halbe Breite, Höhe */
  socle: { at: 4, half: 0.92, tall: 0.45 },
  /**
   * Bildstreifen: senkrecht außen an der Fassade (Mitte `outer` zur Seite, `wide` breit, von `z0` bis `z1`), dazu ein
   * Fries über den Statuen (`frieze`, Höhe). Zeichen aus `px` großen Steinchen
   */
  bands: { outer: 5.35, wide: 0.72, z0: 0.6, z1: 3.9, frieze: [2.85, 3.5] as const, px: 0.085 },
} as const;

/**
 * Die drei Pharaonenkatzen aus Sandstein, freundlich (runde Gesichter, verschlafene Augen, keine Waffen): Bastet sitzt
 * groß und aufrecht mittig auf dem Sturz über dem Tor (Halsband und Ohrring in Bernstein), Sekhmet liegt als Löwin mit
 * kleiner Sonnenscheibe links der Treppe, Mafdet sitzt schlank und gefleckt rechts davon (`side`: −1 links, 1 rechts, 0
 * Mitte; `scale` Größe). Steht das Kind auf der Platte, drehen sie in `turnMs` die Köpfe zu ihm und blinzeln
 * (`blinkMs` lang, eins nach dem anderen ab `blinkAfter`, dann selten, nie im Takt); brennen alle Feuerschalen, glühen
 * ihre Augen warm, und Bastet gähnt einmal je Besuch (`yawn`: ab, Dauer). Bei reduzierter Bewegung dreht und blinzelt
 * nichts, die Augen sind gleich offen
 */
export const KATZEN = {
  bastet: { side: 0, scale: 1.12 },
  sekhmet: { side: -1, scale: 1.15 },
  mafdet: { side: 1, scale: 1.15 },
  turnMs: 1400,
  blinkMs: 180,
  blinkAfter: [1500, 1900, 2300] as const,
  /** danach je Katze ein Blinzeln in jedem Fenster von `every` ms, an einer Stelle aus dem Fenster und der Katze */
  every: 4200,
  yawn: [2600, 1500] as const,
} as const;

/** Die goldene Platte auf dem Vorplatz (zwei Felder breit, Gold heißt Aktion): so dick, Rand so breit */
export const PLATTE = { thick: 0.08, rim: 0.12 } as const;

/**
 * Farben: Fassade und Stufen in hellem, warmem Sandstein (heller als die Pyramide, damit man den Eingang liest), Statuen
 * in cremigem Kalkstein, Säulen mit Bändern in Bernstein, Kapitell in Vanille; Hieroglyphen dunkelbraun eingelegt, dazu
 * Türkis und Bernstein (`ink`); Augen der Katzen in Bernstein, warm glühend wie die Feuerschalen; Gold nur an der Tür
 * und auf der Platte
 */
export const EINGANG_COLORS = {
  facade: ['#c9975a', '#e2bb82'] as const,
  cornice: ['#e9cf9c', '#f3e0b4'] as const,
  stair: ['#c8a272', '#e6cc9c'] as const,
  nose: '#f2e0b8',
  column: ['#e3caa0', '#f0dcb4'] as const,
  ring: '#d99a3e',
  capital: ['#f0d896', '#fbe9a6'] as const,
  band: ['#ead3a6', '#f2e0bc'] as const,
  ink: { d: '#6a4a2e', t: '#3f9e9a', a: '#d99a3e', v: '#fbe9a6' } as const,
  sun: ['#d9892c', '#eaa443'] as const,
  wing: ['#fbe9a6', '#e8b25a', '#f3dc96'] as const,
  /** dunklerer Grund des Sturzes hinter den Flügeln, damit Vanille und Bernstein davor leuchten */
  frieze: ['#a87842', '#b98a52'] as const,
  stone: ['#dcb77c', '#f0d7a4'] as const,
  shade: '#c39661',
  /** Mähne der Löwin: goldener Ocker, so liest man sie als Löwin */
  mane: '#cf9c58',
  dark: '#5a4030',
  spot: '#7a5434',
  collar: '#fbe9a6',
  amber: '#e09a36',
  eye: '#e8a23c',
  glow: '#ffd07a',
  mouth: '#6a4030',
  /** Platte: Rand und Fläche in Gold (Aktion), eingelegt eine Sonne in Bernstein */
  plate: ['#c99a2e', '#ffd45a'] as const,
  inlay: '#e0952e',
  /** Steinflügel der Tür etwas heller als bisher, damit der goldene Rahmen ihn fasst */
  leaf: ['#8f6e4c', '#a3805a'] as const,
} as const;

/**
 * Eigene, einfache Bildzeichen für die Bildstreifen (5 × 5 Steinchen, Zeilen von oben; `d` dunkelbraun, `t` Türkis, `a`
 * Bernstein, `v` Vanille, `.` frei): Sonne, Auge, Wasserwellen, Skarabäus, Katze, Vogel und Tiere der Wüste aus dem Spiel
 * (Kamel, Fennek, Strauß, Chamäleon), dazu eine Palme. Keine Schrift, nichts Gruseliges
 */
export const GLYPHS = {
  sonne: ['a.a.a', '.aaa.', 'aaaaa', '.aaa.', 'a.a.a'],
  auge: ['.....', '.ddd.', 'dtatd', '.ddd.', '..d..'],
  wasser: ['t.t.t', '.t.t.', '.....', 't.t.t', '.t.t.'],
  skarabaeus: ['.d.d.', '.ddd.', 'dadad', '.ddd.', 'd...d'],
  katze: ['d.d..', 'ddd..', '.dd..', '.ddd.', '.dddd'],
  vogel: ['...d.', '..ddd', '.ddd.', 'dddd.', '.d.d.'],
  kamel: ['d....', 'dd.d.', '.dddd', '.dddd', '.d..d'],
  fennek: ['d...d', 'dd.dd', 'ddddd', '.dad.', '..d..'],
  strauss: ['.dd..', '..d..', '..dd.', '.ddd.', '.d.d.'],
  chamaeleon: ['.....', '.ttt.', 'ttatt', 't.t.t', '..tt.'],
  palme: ['tt.tt', '.ttt.', '..d..', '..d..', '.ddd.'],
} as const;
export type Glyph = keyof typeof GLYPHS;

/**
 * Welche Zeichen wo stehen: die beiden senkrechten Streifen von oben nach unten (links, rechts, wie das Kind es sieht)
 * und die beiden Friese über den Statuen von innen nach außen
 */
export const STREIFEN = {
  left: ['sonne', 'auge', 'katze', 'wasser', 'skarabaeus'] as readonly Glyph[],
  right: ['palme', 'kamel', 'fennek', 'vogel', 'strauss'] as readonly Glyph[],
  friezeLeft: ['katze', 'sonne', 'chamaeleon'] as readonly Glyph[],
  friezeRight: ['katze', 'auge', 'vogel'] as readonly Glyph[],
} as const;
