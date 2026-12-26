// Garten oben von innen (#255 X1, Schritt a „Pläne mit Prüfungen“; Plan docs/games/garten-oben.md, Hub-Seite
// „Geheimorte für alle Welten“, Abschnitt „Der Garten oben“): der Geheimort der Grotte, die hellste Stelle der dunkelsten
// Welt. Vier Zonen als Text-Pläne von Hand, jede eine eigene Karte wie eine Etage der Pyramide, verbunden über
// Wurzeltreppen (Treppen-Paare mit kurzem Abblenden): Wurzeltunnel, Moosstufen, Kristall-Glashaus, Garten im
// Lichtschacht. Es geht Zone für Zone hinauf. Die Tests prüfen die Pläne mit den neutralen Prüfungen aus
// mitwachsen-inside.ts (erreichbar, Gänge 2 breit, Rückweg höchstens 30 Schritte, Rampen je eine Stufe hoch,
// Sackgassen mit Fund, Treppen-Paare), dazu die Größe (2 000 bis 3 000 begehbare Felder), Bett und Tür, den Hauptweg
// 1 bis 9 und den Geheimweg.
// Kein Bett drinnen (#255 K1, `bed: 'draussen'`): Das Höhlenbett unten an der Wurzeltreppe ist das Bett. Der Geheimweg ist
// Toks Korb-Aufzug am Rand des Gartens; er sinkt zurück ans Höhlenbett, also zum Eingang.
// Schritt a sind nur Daten: noch keine Gegend, keine Tür in der Grotte, kein Paket in der Welt, nichts zu sehen. Gegend,
// Tür, Paket und Zone 1 kommen mit Schritt b, hinter dem Schalter `GARTEN_LIVE` (aus).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Pläne (#255 X1a)“)

import type { InsideFloor, InsideStair } from '../../mitwachsen-inside';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';

/** Abstand der Zonen voneinander im Platz weit weg (Mauerwerk dazwischen), wie bei den Etagen der Pyramide */
export const ZONE_GAP = 3;

/**
 * Lage und Größe der vier Zonen [quer, nach Norden] im Platz des Gartens an der Stelle weit weg (`FAR_SLOTS.garten`,
 * 120 × 100): unten Wurzeltunnel und Moosstufen, darüber Glashaus und Garten, je 3 Felder Mauerwerk dazwischen
 */
export const GARTEN_ZONES = {
  wurzeltunnel: { at: [2, 2], w: 36, h: 30 },
  moosstufen: { at: [41, 2], w: 44, h: 28 },
  glashaus: { at: [2, 35], w: 40, h: 23 },
  garten: { at: [45, 35], w: 39, h: 37 },
} as const;

/**
 * Zeichen der Pläne: `#` Wand, `.` Boden, `T` Innenseite der Tür (die Wurzeltreppe am Höhlenbett), `U`, `V`, `W`
 * Wurzeltreppen zwischen den Zonen (Paare in `GARTEN_STAIRS`), `1` bis `9` die Mitte der Räume am Hauptweg (Boden, nur
 * Merkfeld; Hub-Seite, Skizze 8b: „Gold 1 bis 9: der Hauptweg“), Funde am Ende der Nebenräume (`FINDS`), `K` Toks
 * Korb-Aufzug (`GARTEN_KORB`). Fest, nicht begehbar: `m` niedrige Mauer (`LOW_WALL`), `h` Erdhügel mit einer Knospi,
 * `L` Lichtfänger, `O` die Sonnenblume, `~` der Teich der Tropfis
 */
export const WALK = new Set(['.', 'T', 'U', 'V', 'W', 'K', 'Q', 'P', 'C', '1', '2', '3', '4', '5', '6', '7', '8', '9']);

/**
 * Die festen Stücke der Zonen (nicht begehbar, aber kein Fels): niedrige Mauer `m`, Erdhügel `h`, Lichtfänger `L`,
 * Sonnenblume `O`, Teich `~`. Seit Schritt c (#255 X1c) baut der Garten sie fest in die Gegend auf die Höhe des Bodens
 * daneben, die Ansicht zeichnet sie als Dinge
 */
export const FIXED = new Set(['m', 'h', 'L', 'O', '~']);

/**
 * Die niedrige Mauer an den Kanten der Moosstufen (Hub-Seite: „mit niedriger Mauer an jeder Kante“; Kamera: „das helle
 * Ende bleibt immer im Bild“): fest wie eine Wand, aber so niedrig, dass man über sie auf die nächste Stufe sieht. Ein
 * eigenes Zeichen, damit die Gestalt ab Schritt b sie niedrig baut und nicht als volle Wand `#`
 */
export const LOW_WALL = 'm';

/**
 * Was am Ende eines Nebenraums wartet (Hub-Seite: „Tropfquelle (A), Pilzecke (B) mit Leuchtpilzen, Tropfi-Teich (C)“);
 * eigene Zeichen, weil `B` das Bett ist
 */
export const FINDS = { Q: 'Tropfquelle', P: 'Pilzecke', C: 'Tropfi-Teich' } as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Tür, Wurzeltreppen, Korb-Aufzug) */
export const GOALS = new Set(['T', 'U', 'V', 'W', 'K']);

/** Die Tür nach draußen: im Wurzeltunnel, Zeichen `T` (die Wurzeltreppe hinab ans Höhlenbett) */
export const GARTEN_DOOR = { floor: 'wurzeltunnel', ch: 'T' } as const;

/** Wurzeltreppen zwischen den Zonen (Treppen-Paare), es geht Zone für Zone hinauf; die erste Zone liegt näher an der Tür */
export const GARTEN_STAIRS: readonly InsideStair[] = [
  { ch: 'U', floors: ['wurzeltunnel', 'moosstufen'] },
  { ch: 'V', floors: ['moosstufen', 'glashaus'] },
  { ch: 'W', floors: ['glashaus', 'garten'] },
];

/**
 * Der Geheimweg (Hub-Seite, D: „Toks Korb-Aufzug am Rand des Gartens. Jonas steigt ein, der Korb sinkt langsam, und er
 * steht wieder am Höhlenbett“): zwei Felder `K` in einer Nische am Rand des Gartens, davor eine Reihe Boden, daneben
 * Platz für den Wegweiser mit dem Bett (#255 K3). Er führt nicht durch eine Wand wie die Käferwand der Pyramide, sondern
 * hinaus ans Bett der Grotte draußen (`to: 'bett'`), gleich an der Tür: zurück Richtung Eingang, nie tiefer hinein
 */
export const GARTEN_KORB = { floor: 'garten', ch: 'K', to: 'bett' } as const;

/**
 * Grenzen der Pläne (Hub-Seite „Die Ansicht über die Schulter“ und „Größe XL“; Issue #255, X1): von jedem Feld höchstens
 * 30 Schritte bis zum Übergang zurück (die Pyramide: 40), Nebenräume höchstens 6 Felder tief, Höhen bis 3, zusammen
 * 2 000 bis 3 000 begehbare Felder
 */
export const PLAN_LIMITS = { wayBack: 30, deadEnd: 6, level: 3, size: [2000, 3000] } as const;

/**
 * Zone 1, der Wurzeltunnel (Hub-Seite: „Wurzeltreppe am Bett (1), Tunnel sanft bergauf mit leichtem Versatz (2),
 * Kristallgang (3)“, dazu die Tropfquelle A; „eine Folge aus Gängen und Räumen“): 36 × 30. Unten in der Mitte die
 * Tür `T`, die Wurzeltreppe am Höhlenbett; gleich dahinter die Halle (1), oben links hinter einem kurzen Gang von 2
 * Feldern die Tropfquelle `Q`. Aus der Halle führt ein Gang von 3 Feldern Breite hinauf: erst der Tunnel (2), der in zwei
 * Stücken je eine Stufe steigt (Höhe 1, dann 2) und sich dabei um ein Feld versetzt, dann der Kristallgang (3) auf Höhe
 * 3, wieder um ein Feld versetzt, an seinem Ende die Wurzeltreppe `U` zu den Moosstufen. Der Versatz ist nur ein Feld,
 * darum sieht man von der Tür aus geradeaus bis zur Treppe
 */
export const WURZELTUNNEL: InsideFloor = {
  id: 'wurzeltunnel',
  at: GARTEN_ZONES.wurzeltunnel.at,
  rows: [
    '####################################',
    '################UU##################',
    '################...#################',
    '################...#################',
    '################...#################',
    '###############.3.##################',
    '###############...##################',
    '###############...##################',
    '###############...##################',
    '################...#################',
    '################...#################',
    '################.2.#################',
    '################...#################',
    '###.Q..########...##################',
    '###....########...##################',
    '###....########...##################',
    '###....########...##################',
    '####..##..................##########',
    '####.........................#######',
    '###.............................####',
    '##...............................###',
    '##...............................###',
    '##...............................###',
    '##...............1...............###',
    '##...............................###',
    '###.............................####',
    '######.......................#######',
    '############..........##############',
    '################TT##################',
    '####################################',
  ],
  levels: [
    '####################################',
    '################33##################',
    '################333#################',
    '################333#################',
    '################333#################',
    '###############333##################',
    '###############333##################',
    '###############333##################',
    '###############333##################',
    '################222#################',
    '################222#################',
    '################222#################',
    '################222#################',
    '###0000########111##################',
    '###0000########111##################',
    '###0000########111##################',
    '###0000########111##################',
    '####00##000000000000000000##########',
    '####0000000000000000000000000#######',
    '###00000000000000000000000000000####',
    '##0000000000000000000000000000000###',
    '##0000000000000000000000000000000###',
    '##0000000000000000000000000000000###',
    '##0000000000000000000000000000000###',
    '##0000000000000000000000000000000###',
    '###00000000000000000000000000000####',
    '######00000000000000000000000#######',
    '############0000000000##############',
    '################00##################',
    '####################################',
  ],
};

/**
 * Zone 2, die Moosstufen (Hub-Seite: „drei breite Stufen übereinander (4, 5, 6), je eine Stufe hoch, mit niedriger Mauer
 * an jeder Kante. Auf jeder Stufe schlafen Knospis“, dazu die Pilzecke B): 44 × 28. Unten kommt die Wurzeltreppe `U`
 * aus dem Tunnel an. Die untere Stufe (4) auf Höhe 0, die mittlere (5) auf 1, die obere (6) auf 2, jede schmaler als die
 * darunter; zwischen ihnen eine niedrige Mauer `m` mit einer Öffnung von 4 Feldern in der Mitte, dort geht es eine Stufe
 * hinauf, über die Mauer sieht man auf die nächste Stufe. Auf jeder Stufe Erdhügel `h` mit schlafenden Knospis. Rechts
 * hinter einem kurzen Gang die Pilzecke `P`. Oben die Wurzeltreppe `V` ins Glashaus
 */
export const MOOSSTUFEN: InsideFloor = {
  id: 'moosstufen',
  at: GARTEN_ZONES.moosstufen.at,
  rows: [
    '############################################',
    '##################VV########################',
    '##################..########################',
    '#############..............#################',
    '############................################',
    '############................################',
    '############...h.......6.h..################',
    '############................################',
    '############................################',
    '############mmmmmm....mmmmmm################',
    '########........................############',
    '########........................############',
    '########...h.........5......h...############',
    '########......h.........h.......############',
    '########........................############',
    '########........................############',
    '########mmmmmmmmmm....mmmmmmmmmm############',
    '####................................########',
    '####................................########',
    '####...h.............4..........h...########',
    '####................................########',
    '####.......h..............h.........#...####',
    '####....................................####',
    '####...................................P####',
    '####................................#...####',
    '#######......................###############',
    '##################UU########################',
    '############################################',
  ],
  levels: [
    '############################################',
    '##################22########################',
    '##################22########################',
    '#############22222222222222#################',
    '############2222222222222222################',
    '############2222222222222222################',
    '############2222222222222222################',
    '############2222222222222222################',
    '############2222222222222222################',
    '##################2222######################',
    '########111111111111111111111111############',
    '########111111111111111111111111############',
    '########111111111111111111111111############',
    '########111111111111111111111111############',
    '########111111111111111111111111############',
    '########111111111111111111111111############',
    '##################1111######################',
    '####00000000000000000000000000000000########',
    '####00000000000000000000000000000000########',
    '####00000000000000000000000000000000########',
    '####00000000000000000000000000000000########',
    '####00000000000000000000000000000000#000####',
    '####000000000000000000000000000000000000####',
    '####000000000000000000000000000000000000####',
    '####00000000000000000000000000000000#000####',
    '#######0000000000000000000000###############',
    '##################00########################',
    '############################################',
  ],
};

/**
 * Zone 3, das Kristall-Glashaus (Hub-Seite: „Aufgang (7) und ein Saal aus klarem Kristall mit Lichtfängern (8)“, dazu
 * der Tropfi-Teich C): 40 × 23. Unten kommt die Wurzeltreppe `V` an. Der Aufgang (7) steigt eine Stufe in den Saal (8,
 * Höhe 1) mit drei Lichtfängern `L`. Links vom Aufgang hinter einem kurzen Gang der Teich `~` mit den Tropfis, davor
 * `C`. Oben die Wurzeltreppe `W` in den Garten
 */
export const GLASHAUS: InsideFloor = {
  id: 'glashaus',
  at: GARTEN_ZONES.glashaus.at,
  rows: [
    '########################################',
    '###################WW###################',
    '###################..###################',
    '##########....................##########',
    '#########......................#########',
    '#########......................#########',
    '#########....L..........L......#########',
    '######............8...............######',
    '###..................................###',
    '###..................................###',
    '###.............L....................###',
    '####................................####',
    '##############............##############',
    '##############............##############',
    '##############.....7......##############',
    '########~~~~##............##############',
    '########~~~~##............##############',
    '########C.................##############',
    '########..................##############',
    '##############............##############',
    '##############............##############',
    '###################VV###################',
    '########################################',
  ],
  levels: [
    '########################################',
    '###################11###################',
    '###################11###################',
    '##########11111111111111111111##########',
    '#########1111111111111111111111#########',
    '#########1111111111111111111111#########',
    '#########1111111111111111111111#########',
    '######1111111111111111111111111111######',
    '###1111111111111111111111111111111111###',
    '###1111111111111111111111111111111111###',
    '###1111111111111111111111111111111111###',
    '####11111111111111111111111111111111####',
    '##############111111111111##############',
    '##############111111111111##############',
    '##############111111111111##############',
    '########0000##000000000000##############',
    '########0000##000000000000##############',
    '########000000000000000000##############',
    '########000000000000000000##############',
    '##############000000000000##############',
    '##############000000000000##############',
    '###################00###################',
    '########################################',
  ],
};

/**
 * Zone 4, der Garten im Lichtschacht (9), der große Schlussraum (Hub-Seite: „rund, offen zum Himmel, hinten die große
 * Sonnenblume“): 39 × 37, eben. Die Wurzeltreppe `W` kommt in einem Wurzelstumpf etwas unter der Mitte an (so liegt
 * jedes Feld des runden Gartens höchstens 30 Schritte von ihr), Jonas schaut nach Norden geradeaus zur Sonnenblume `O`
 * (2 × 2, fest). Rechts am Rand in einer Nische Toks Korb-Aufzug `K`, der Geheimweg (D) zurück ans Höhlenbett
 */
export const GARTEN: InsideFloor = {
  id: 'garten',
  at: GARTEN_ZONES.garten.at,
  rows: [
    '#######################################',
    '#######################################',
    '#############.............#############',
    '###########.................###########',
    '##########...................##########',
    '########.......................########',
    '#######...........OO............#######',
    '######............OO.............######',
    '######...........................######',
    '#####.............................#####',
    '####...............................####',
    '####...............................####',
    '###.................................###',
    '###.................................###',
    '###...............9.................###',
    '###.................................###',
    '###.................................###',
    '##...................................K#',
    '##...................................K#',
    '##...................................##',
    '###.................................###',
    '###.................................###',
    '###.................................###',
    '###.................................###',
    '###..............#WW#...............###',
    '####.............####..............####',
    '####.............####..............####',
    '#####.............................#####',
    '######...........................######',
    '######...........................######',
    '#######.........................#######',
    '########.......................########',
    '##########...................##########',
    '###########.................###########',
    '#############.............#############',
    '#######################################',
    '#######################################',
  ],
};

/** Alle Zonen, der Wurzeltunnel zuerst, in der Reihe des Hauptwegs */
export const GARTEN_PLANS: readonly InsideFloor[] = [WURZELTUNNEL, MOOSSTUFEN, GLASHAUS, GARTEN];

/**
 * Die Zonen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Wegweiser, Wesen und Glitzi ab Schritt b vom Plan auf die Karte wie in der Pyramide
 */
export const GARTEN_PLACE: InsidePlace = { floors: GARTEN_PLANS, door: GARTEN_DOOR, walk: (ch) => WALK.has(ch) };
