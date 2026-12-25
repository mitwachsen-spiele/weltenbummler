// Pyramidenplatte und Eingang der Pyramide (#217 Aufgabe 11c, Wunsch des Vaters vom 24.12.2026: im Spieltest lag die
// Pyramide im Bild unten, und den Eingang sah man nicht) – reine Daten: Maße und Farben des prächtigen Eingangs (Treppe,
// Säulenvorhalle mit geflügelter Sonnenscheibe, Fassade mit Bildstreifen aus eigenen Hieroglyphen), der drei
// Pharaonenkatzen aus Sandstein (Bastet, Sekhmet, Mafdet) und der goldenen Platte auf dem Vorplatz. Lagen der Felder
// stehen in `SAND` (mitwachsen-sand.ts: `entrance`); hier steht nur, wie es aussieht und wie lange es dauert.
// Alle Maße im Rahmen des Eingangs (src/scripts/games/worlds/sand/mitwachsen-sand-eingang-look.ts): `r` nach rechts, wie
// es ein Kind vor der Tür sieht, `f` von der Vorderseite des Steinflügels in die Pyramide hinein (davor negativ), `z` über
// dem Sand. Gold nur an der Tür und auf der Platte (Aktion); Schmuck in blasser Vanille (Creme), tiefem Bernstein und Türkis, nichts Rotes.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramidenplatte und Eingang)

/**
 * Der Eingang: eine breite Treppe aus drei flachen Stufen (`step` je Stufe; der Absatz oben so hoch wie die nahen
 * Wurzeln der Wald-Welt, 0,18 Blöcke: Die Felder behalten die Höhe des Sands, es verschwinden nur die Sohlen) hinauf auf den Absatz der Türnische, davor die Säulenvorhalle
 * (zwei Säulen, Sturz mit der geflügelten Sonnenscheibe, darauf Bastet), dahinter die Fassade (`facade` Felder zu jeder
 * Seite, `tall` hoch, mit Gesims) mit den Bildstreifen. Die Tür im Grund der Nische ist hoch (`door`), mit goldenem
 * Rahmen (`gold` breit)
 */
export const EINGANG = {
  /** Höhe je Stufe (drei Stufen und der Absatz in der Nische auf der Höhe der obersten) */
  step: 0.06,
  /** Fassade: so weit zu jeder Seite der Mitte (Felder), so hoch (Blöcke), Gesims obenauf */
  facade: { half: 6, tall: 4.4, cornice: 0.16, lip: 0.08 },
  /** Säulen: Mitte so weit von der Mitte, Halbmesser, Höhe des Schafts über dem Absatz, Kapitell */
  column: { at: 1.5, r: 0.3, tall: 2.45, capital: 0.3 },
  /**
   * Sturz der Vorhalle über den Säulen: halbe Breite, Unterkante, Höhe (seit #217 Aufgabe 11d höher, so hat die
   * geflügelte Sonnenscheibe davor Platz und liest sich auch von der Platte aus); Gesims darauf
   */
  lintel: { half: 2.15, z: 2.75, tall: 0.95, cornice: 0.14 },
  /** Die Tür: Steinflügel so hoch über dem Absatz, goldener Rahmen so breit; der Flügel lässt zu jeder Seite `side` frei */
  door: { tall: 2.35, gold: 0.09, side: 0.12 },
  /**
   * Geflügelte Sonnenscheibe vorn am Sturz (Bernstein und blasse Vanille, #217 Aufgabe 11d, seit dem Wunsch des Vaters
   * vom 24.12.2026 größer): eine runde Scheibe mit Halbmesser `r` in einem dunkleren Ring, zu jeder Seite ein langer,
   * breiter Flügel bis `wing` (kurz vor dem Ende des Sturzes: Der dunkle Fries rahmt den Umriss) aus `feathers` Federn
   * in drei Reihen, jede eine Stufe höher als die innere, die Schwungfedern nach außen kürzer, die Reihen schmaler: Der
   * Flügel schwingt nach oben aus
   */
  sun: { r: 0.45, wing: 1.82, feathers: 8 },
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
  /** Sekhmet liegt so lang wie ihr Sockel; ihr Kopf mit der Mähne ist größer (`head`), so wirkt sie wie Mafdet */
  sekhmet: { side: -1, scale: 1.15, head: 1.65 },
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
 * in cremigem Kalkstein, Säulen mit Bändern in tiefem Bernstein, Kapitell im Stein der Säule; Hieroglyphen dunkelbraun
 * eingelegt, dazu Türkis und Bernstein (`ink`); Augen der Katzen in Bernstein, warm glühend in Orange wie die
 * Feuerschalen. Gold nur an der Tür und auf der Platte: Schmuck bleibt deutlich weg vom Aktionsgold (tiefer Bernstein,
 * blasse Creme statt warmer Gelbtöne; geprüft in mitwachsen-sand-eingang.test.ts nach Farbton, Helligkeit und Buntheit)
 */
export const EINGANG_COLORS = {
  facade: ['#c9975a', '#e2bb82'] as const,
  cornice: ['#e9cf9c', '#f3e0b4'] as const,
  stair: ['#c8a272', '#e6cc9c'] as const,
  nose: '#f2e0b8',
  column: ['#e3caa0', '#f0dcb4'] as const,
  ring: '#c97a34',
  capital: ['#dcc29a', '#ecd9b4'] as const,
  band: ['#ead3a6', '#f2e0bc'] as const,
  ink: { d: '#6a4a2e', t: '#3f9e9a', a: '#c97a34', v: '#f4ead2' } as const,
  sun: ['#d9892c', '#e3953a'] as const,
  /** der dunklere Ring um die Sonnenscheibe und ihr heller Glanz (so liest man sie rund vor dem Sturz) */
  sunRim: '#9c5c22',
  sunGlint: '#f6dcae',
  /**
   * Flügel, in dieser Reihenfolge: Deckfedern in blasser Creme, Schwungfedern in hellem Bernstein, die Reihe zwischen
   * beiden in Vanille (kein Gelb wie das Gold der Tür; seit dem 24.12.2026 alle drei deutlich heller als der Fries
   * dahinter, vorher verschwanden die Schwungfedern in tiefem Bernstein vor ihm)
   */
  wing: ['#f4ead2', '#e2a660', '#f2d3a0'] as const,
  /** dunklere Seiten des Sturzes, damit Creme und Bernstein der Flügel davor leuchten */
  frieze: '#85603c',
  /**
   * Statuen in hellem, cremigem Kalkstein (#217 Aufgabe 11d: heller als Fassade und Treppe, damit sie sich von der Wand
   * abheben), auf Sockeln in dunklerem Sandstein (`plinth`, Seiten und Gesims)
   */
  stone: ['#ead0a6', '#f8e8c8'] as const,
  shade: '#c99f6a',
  plinth: ['#8f6440', '#a87a4e'] as const,
  plinthTop: ['#b08254', '#c99c68'] as const,
  /**
   * Mähne der Löwin: warmer Ocker, außen ein weicher Saum in tieferem Ocker (so liest man sie als Löwin; der Saum hebt
   * sich deutlich vom hellen Kalkstein ab)
   */
  mane: '#c08a4e',
  maneSoft: '#a86f3e',
  dark: '#5a4030',
  spot: '#7a5434',
  collar: '#f4ead2',
  amber: '#d9852c',
  eye: '#d98a3a',
  /** glühende Augen: warmes Orange wie die Flammen der Feuerschalen, nicht das Gold der Tür */
  glow: '#ffa95c',
  mouth: '#6a4030',
  /** Platte: Rand und Fläche in Gold (Aktion), eingelegt eine Sonne in Bernstein */
  plate: ['#c99a2e', '#ffd45a'] as const,
  inlay: '#e0952e',
  /** Steinflügel der Tür etwas heller als bisher, damit der goldene Rahmen ihn fasst */
  leaf: ['#8f6e4c', '#a3805a'] as const,
} as const;

/**
 * Eigene, einfache Bildzeichen für die Bildstreifen (5 × 5 Steinchen, Zeilen von oben; `d` dunkelbraun, `t` Türkis, `a`
 * Bernstein, `v` blasse Vanille, `.` frei): Sonne, Auge, Wasserwellen, Skarabäus, Katze, Vogel und Tiere der Wüste aus dem Spiel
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
