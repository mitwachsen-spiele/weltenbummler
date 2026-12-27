// Die Glutküche von innen (#255 X4, Schritt a „Pläne mit Prüfungen“; Plan docs/games/glutkueche.md, Hub-Seite
// „Geheimorte für alle Welten“, Abschnitt „Die Glutküche“, Skizze 7b): der Geheimort der Lava-Welt im Kochtopfberg. Der
// Berg ist innen ein großes Haus mit Stockwerken: vier Zonen als Text-Pläne von Hand, jede eine eigene Karte wie eine
// Etage der Pyramide, verbunden über kurze Treppen (Treppen-Paare mit kurzem Abblenden): Warmer Gang, Backstube (eine
// Treppe tiefer), Speisesaal (oben) und Küchenhalle mit dem Kessel. Die Tests prüfen die Pläne mit den neutralen
// Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und dem Werkzeug test-inside-plans.ts (erreichbar,
// Gänge 2 breit, Rückweg höchstens 30 Schritte, Rampen je eine Stufe hoch, Sackgassen mit Fund, Treppen-Paare, das
// nächste Ziel in Sicht), dazu die Größe (2 000 bis 3 000 begehbare Felder), Bett und Tür, den Hauptweg 1 bis 9, den
// Kochplatz ohne Weg um den Kessel, die Tafel, die Topf-Orgel und den Geheimweg.
// Bett drinnen (#255, Entscheidung vom 24.12.2026: „Bettkammer gleich hinter der Tür“): die Gästestube (A) mit Oma Glimms
// Ofenbett gleich neben der Ofenklappe. Der Geheimweg ist die Durchreiche in der Küchenhalle; hindurch steht Jonas wieder
// im warmen Gang, also nah am Eingang (`toFloor`, neutral in mitwachsen-inside-geheim.ts, wie die Schmelzwand der
// Eisgrotte).
// Schritt a sind nur Daten: noch keine Gegend, keine Ofenklappe am Berg, kein Paket in der Welt, nichts zu sehen. Gegend,
// Tür, Paket und Zone 1 kommen mit Schritt b, hinter dem Schalter `GLUTKUECHE_LIVE` (aus).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Pläne (#255 X4a)“)

import type { InsideFloor, InsideStair } from '../../mitwachsen-inside';
import type { GeheimPlan } from '../../mitwachsen-inside-geheim';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';

/** Abstand der Zonen voneinander im Platz weit weg (Mauerwerk dazwischen), wie bei den Etagen der Pyramide */
export const ZONE_GAP = 3;

/**
 * Lage und Größe der vier Zonen [quer, nach Norden] im Platz der Glutküche an der Stelle weit weg
 * (`FAR_SLOTS.glutkueche`, 120 × 100): unten Warmer Gang und Backstube, darüber Speisesaal und Küchenhalle, mindestens 3
 * Felder Mauerwerk dazwischen
 */
export const GLUTKUECHE_ZONES = {
  warmgang: { at: [2, 2], w: 28, h: 30 },
  backstube: { at: [33, 2], w: 38, h: 32 },
  speisesaal: { at: [2, 37], w: 41, h: 35 },
  kuechenhalle: { at: [46, 37], w: 42, h: 28 },
} as const;

/**
 * Zeichen der Pläne, begehbar: `.` Boden, `T` Innenseite der Tür (die runde Ofenklappe am Fuß des Bergs), `U`, `V`, `W`
 * Treppen zwischen den Zonen (Paare in `GLUTKUECHE_STAIRS`), `1` bis `9` die Mitte der Räume am Hauptweg (Boden, nur
 * Merkfeld; Hub-Seite, Skizze 7b: „Gold 1 bis 9: der Hauptweg“), die Funde am Ende der Nebenräume (`FINDS`), `o` Boden
 * unter einem Topf der Topf-Orgel (`TOPF`), `p` die Trittplatte vor dem Plätzchen-Ofen (`TRITT`), `k` der goldene
 * Kochplatz vor dem Kessel (`KOCHPLATZ`), `B` Oma Glimms Ofenbett (fest gebaut, wie in der Pyramide). Nicht begehbar: `#`
 * Wand, dazu die Stücke in der Wand und in den Räumen (`FIXED`)
 */
export const WALK = new Set([
  '.',
  'T',
  'U',
  'V',
  'W',
  'B',
  'R',
  'C',
  'D',
  'E',
  'F',
  'G',
  'o',
  'p',
  'k',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
]);

/** Boden unter einem der sieben Töpfe der Topf-Orgel im Gang (3): Geht Jonas darunter, klingt der Topf tief und warm */
export const TOPF = 'o';
/** Die Trittplatte vor dem Plätzchen-Ofen in der Backstube (5): Steht Jonas darauf, backt der Ofen einen Keks */
export const TRITT = 'p';
/** Der Plätzchen-Ofen in der Wand der Backstube, 2 Felder, hinter Ofenglas */
export const OFEN = 'O';
/** Der goldene Kochplatz vor dem Kessel (2 × 2, Gold ist hier Aktion): Darauf schaut die Kamera ruhig auf den Topf */
export const KOCHPLATZ = 'k';
/** Der große Kessel in der Küchenhalle (4 × 3, fest), an der Rückwand: Es führt kein Weg um ihn herum */
export const KESSEL = 'X';
/** Oma Glimms Ofenbank neben dem Kessel (fest, an der Rückwand): Dort döst sie */
export const OFENBANK = 'S';
/** Die lange Tafel im Speisesaal (fest, an der Wand): Der Weg geht an ihr entlang, nicht um sie herum */
export const TAFEL = 'L';
/** Die Bänke an der Tafel (fest): Dort dösen die Fünkchen */
export const BANK = 'n';
/** Die Durchreiche in der Küchenhalle (`H`, der Geheimweg) und ihr Bild drüben im warmen Gang (`h`) */
export const DURCH = { wall: 'H', back: 'h' } as const;

/** Was in der Wand steckt oder im Raum steht (fest, nicht begehbar, aber keine schlichte Wand) */
export const FIXED = new Set([OFEN, KESSEL, OFENBANK, TAFEL, BANK, DURCH.wall, DURCH.back]);

/**
 * Was am Ende eines Nebenraums wartet (Hub-Seite: „Vorratskammer (B) mit Beeren und Glutpilzen, Gewürzstube (C) mit
 * bunten Gläsern, Mühlenkammer (D), deren kleine Mühle sich dreht, wenn Jonas hineinläuft, Aschenest der Fünkchen (E),
 * Teestube (F), Blasebalgkammer (G)“); die Zeichen sind die Buchstaben der Skizze, nur die Vorratskammer heißt `R`
 * (Regal), weil `B` das Bett ist
 */
export const FINDS = {
  R: 'Vorratskammer',
  C: 'Gewürzstube',
  D: 'Mühlenkammer',
  E: 'Aschenest',
  F: 'Teestube',
  G: 'Blasebalgkammer',
} as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Tür, Treppen, Bett, die Küchenhalle mit der 9) */
export const GOALS = new Set(['T', 'U', 'V', 'W', 'B', '9']);

/**
 * Was Jonas für die Geburtstagssuppe aus jeder Zone holt (Hub-Seite, Die Geschichte: „Beeren aus der Vorratskammer,
 * einen Keks aus der Backstube, ein Glas aus der Gewürzstube oder der Teestube“), und wo es in den Kessel kommt: Die
 * Gewürzstube liegt wie in Skizze 7b im warmen Gang, das Glas für den Saal kommt aus der Teestube; die Geschichte selbst
 * baut Schritt d
 */
export const ZUTATEN = {
  warmgang: ['R', 'C'],
  backstube: [TRITT],
  speisesaal: ['F'],
  kuechenhalle: [KOCHPLATZ],
} as const;

/**
 * Die Wesen der Glutküche und wo sie bleiben (Hub-Seite, Wesen: „Zwei: Oma Glimm, die Salamanderfrau am Kessel, und die
 * Fünkchen. Sie antworten, wenn Jonas kommt, und bleiben an ihrem Platz“): Oma Glimm auf der Ofenbank, die Fünkchen auf
 * den Bänken im Speisesaal und im Aschenest. Gesammelt wird keins; Pünktchen wartet draußen
 */
export const WESEN = {
  glimm: { name: 'Oma Glimm', at: [OFENBANK] },
  fuenkchen: { name: 'Die Fünkchen', at: [BANK, 'E'] },
} as const;

/** Die Tür nach draußen: im warmen Gang, Zeichen `T` (die Ofenklappe) */
export const GLUTKUECHE_DOOR = { floor: 'warmgang', ch: 'T' } as const;

/**
 * Treppen zwischen den Zonen (Treppen-Paare); die erste Zone liegt näher an der Tür. Der Berg ist ein Haus mit
 * Stockwerken: die Backstube eine Treppe tiefer, der Speisesaal oben, dann die Küchenhalle
 */
export const GLUTKUECHE_STAIRS: readonly InsideStair[] = [
  { ch: 'U', floors: ['warmgang', 'backstube'] },
  { ch: 'V', floors: ['backstube', 'speisesaal'] },
  { ch: 'W', floors: ['speisesaal', 'kuechenhalle'] },
];

/**
 * Grenzen der Pläne (Hub-Seite „Größe und Risiken“: „zusammen etwa 2 000 bis 2 600 begehbare Felder“; Issue #255, X4:
 * 2 000 bis 3 000): von jedem Feld höchstens 30 Schritte bis zum Übergang zurück, Nebenräume höchstens 6 Felder tief,
 * Höhen bis 1 (je Zone eine Stufe), die Gästestube höchstens 5 Schritte hinter der Ofenklappe
 */
export const PLAN_LIMITS = { wayBack: 30, deadEnd: 6, level: 1, size: [2000, 3000], bed: 5 } as const;

/**
 * Zone 1, der Warme Gang (Hub-Seite: „Ofenklappe (1), Gang (2), Gang mit Topf-Orgel (3)“, dazu wie in Skizze 7b die
 * Gästestube A, die Vorratskammer B und die Gewürzstube C): 28 × 30, eben. Unten die Ofenklappe `T`, gleich dahinter der Raum an der Klappe (1); rechts daneben,
 * unten offen, die Gästestube mit Oma Glimms Ofenbett `B` (ringsum Boden, so wacht die Figur in jeder Lage auf freiem
 * Feld auf); links hinter einem kurzen Gang die Vorratskammer `R`. Nach Norden der Gang (2), 3 Felder breit mit einem
 * Versatz; rechts davon die Gewürzstube `C` am Ende einer kurzen Kammer, weiter unten in seiner Ostwand das Bild der
 * Durchreiche `h`, wo der Geheimweg ankommt; dann der Gang mit der Topf-Orgel (3), 4 breit, sieben Töpfe `o` an der Stange
 * über der Ostseite (rechts, wenn Jonas nach Norden geht, wie Skizze 7a), in ungleichen Abständen. Oben die Treppe `U` hinab in die
 * Backstube; von der Ofenklappe sieht man geradeaus bis zu ihr
 */
export const WARMGANG: InsideFloor = {
  id: 'warmgang',
  at: GLUTKUECHE_ZONES.warmgang.at,
  rows: [
    '############################',
    '###############UU###########',
    '##############...o##########',
    '##############...o##########',
    '##############....##########',
    '##############...o##########',
    '##############..3o##########',
    '##############....##########',
    '##############...o##########',
    '##############....##########',
    '##############...o##########',
    '##############...o##########',
    '##############...###########',
    '##############.......C######',
    '##############........######',
    '##############...###########',
    '###############...h#########',
    '###############...h#########',
    '###############.2.##########',
    '###############...##########',
    '####..............#........#',
    '####..............#........#',
    '####..............#........#',
    '#R................#........#',
    '#..........1......#........#',
    '####..............#........#',
    '####................B......#',
    '####.......................#',
    '###############TT##........#',
    '############################',
  ],
};

/**
 * Zone 2, die Backstube, eine Treppe tiefer (Hub-Seite: „Mehlgang (4) und Backstube mit dem Plätzchen-Ofen (5)“, dazu die
 * Mühlenkammer D und das Aschenest E): 38 × 32. Unten kommt die Treppe `U` an, der Mehlgang (4) auf Höhe 1 mit einem
 * Versatz und links der Mühlenkammer `D`. Dann eine Stufe hinab in die Backstube (5), rund gewölbt, auf Höhe 0; hinten
 * links der Plätzchen-Ofen `O` in der Wand mit der Trittplatte `p` davor, unten rechts das Aschenest `E`. Oben die Treppe
 * `V` hinauf zum Speisesaal
 */
export const BACKSTUBE: InsideFloor = {
  id: 'backstube',
  at: GLUTKUECHE_ZONES.backstube.at,
  rows: [
    '######################################',
    '##################VV##################',
    '###############OO#..##################',
    '###############pp......###############',
    '##############..........##############',
    '#############............#############',
    '############..............############',
    '###########................###########',
    '##########..................##########',
    '#########....................#########',
    '########......................########',
    '#######........................#######',
    '######............5.............######',
    '#####............................#####',
    '####..............................####',
    '###................................###',
    '##..................................##',
    '#...................................##',
    '#...................................##',
    '#...................................##',
    '##.................................###',
    '###...............................####',
    '####.............................#####',
    '#####...........................######',
    '#################.4.#######..#########',
    '#################...#######..#########',
    '##################...######E.#########',
    '#############D.......#################',
    '#############........#################',
    '##################...#################',
    '##################UU##################',
    '######################################',
  ],
  levels: [
    '######################################',
    '##################00##################',
    '##################00##################',
    '###############00000000###############',
    '##############0000000000##############',
    '#############000000000000#############',
    '############00000000000000############',
    '###########0000000000000000###########',
    '##########000000000000000000##########',
    '#########00000000000000000000#########',
    '########0000000000000000000000########',
    '#######000000000000000000000000#######',
    '######00000000000000000000000000######',
    '#####0000000000000000000000000000#####',
    '####000000000000000000000000000000####',
    '###00000000000000000000000000000000###',
    '##0000000000000000000000000000000000##',
    '#00000000000000000000000000000000000##',
    '#00000000000000000000000000000000000##',
    '#00000000000000000000000000000000000##',
    '##000000000000000000000000000000000###',
    '###0000000000000000000000000000000####',
    '####00000000000000000000000000000#####',
    '#####000000000000000000000000000######',
    '#################111#######00#########',
    '#################111#######00#########',
    '##################111######00#########',
    '#############11111111#################',
    '#############11111111#################',
    '##################111#################',
    '##################11##################',
    '######################################',
  ],
};

/**
 * Zone 3, der Speisesaal, oben (Hub-Seite: „Treppe (6) und der Saal mit der langen Tafel (7)“, dazu die Teestube F): 41 × 35. Die Treppe `V` kommt in einem Block unter der Mitte an, der Aufgang (6) führt auf Höhe 0 nach
 * Norden und eine Stufe hinauf in den Saal (7) auf Höhe 1, der rings um den Block liegt. Links die lange Tafel `L` mit
 * den Bänken `n`, an der Nordwand befestigt: Der Weg geht an ihr entlang, nicht um sie herum. Rechts die Teestube `F`. Oben die Treppe `W` zur Küchenhalle
 */
export const SPEISESAAL: InsideFloor = {
  id: 'speisesaal',
  at: GLUTKUECHE_ZONES.speisesaal.at,
  rows: [
    '#########################################',
    '###################WW####################',
    '###################..####################',
    '#################......##################',
    '################........#################',
    '###############..........################',
    '###############...........###############',
    '############LLn............##############',
    '############LLn.............#############',
    '############LLn..............############',
    '############LLn...............###########',
    '############LLn.....7..........##########',
    '########...nLLn.................#########',
    '#######....nLLn..................########',
    '######.....nLLn...................#######',
    '#####......nLLn....................######',
    '####.......nLLn.....................#####',
    '####.................................####',
    '####.................................####',
    '####.................................####',
    '####...................................F#',
    '####....................................#',
    '####............###...####...........####',
    '####............###...####...........####',
    '####............###...####...........####',
    '####............###...####...........####',
    '####............###.6.####..........#####',
    '#####...........###...####.........######',
    '######..........###...####........#######',
    '#######.........###...####.......########',
    '########........###...####......#########',
    '#########.......###VV#####.....##########',
    '##########......##########....###########',
    '###########.....##########...############',
    '#########################################',
  ],
  levels: [
    '#########################################',
    '###################11####################',
    '###################11####################',
    '#################111111##################',
    '################11111111#################',
    '###############1111111111################',
    '###############11111111111###############',
    '###############111111111111##############',
    '###############1111111111111#############',
    '###############11111111111111############',
    '###############111111111111111###########',
    '###############1111111111111111##########',
    '########111####11111111111111111#########',
    '#######1111####111111111111111111########',
    '######11111####1111111111111111111#######',
    '#####111111####11111111111111111111######',
    '####1111111####111111111111111111111#####',
    '####111111111111111111111111111111111####',
    '####111111111111111111111111111111111####',
    '####111111111111111111111111111111111####',
    '####111111111111111111111111111111111111#',
    '####111111111111111111111111111111111111#',
    '####111111111111###000####11111111111####',
    '####111111111111###000####11111111111####',
    '####111111111111###000####11111111111####',
    '####111111111111###000####11111111111####',
    '####111111111111###000####1111111111#####',
    '#####11111111111###000####111111111######',
    '######1111111111###000####11111111#######',
    '#######111111111###000####1111111########',
    '########11111111###000####111111#########',
    '#########1111111###00#####11111##########',
    '##########111111##########1111###########',
    '###########11111##########111############',
    '#########################################',
  ],
};

/**
 * Zone 4, die Küchenhalle (9), der große Schlussraum (Hub-Seite: „Gang (8) und der goldene Kochplatz am Kessel (9)“, „Den
 * Kessel sieht Jonas schon vom Gang aus“, „Darum führt kein Weg um den Kessel“): 42 × 28. Die Treppe `W` kommt in einem
 * Block unter der Mitte an, der Gang (8) auf Höhe 1 führt gerade nach Norden und eine Stufe hinab in die Halle auf Höhe
 * 0, geradeaus auf den goldenen Kochplatz `k` vor dem Kessel `X` an der Rückwand, daneben Oma Glimms Ofenbank `S`. Links
 * die Blasebalgkammer `G`, in der geraden Ostwand die Durchreiche `H` (der Geheimweg), davor Boden und gleich daneben
 * Platz für den Wegweiser mit dem Bett (#255 K3)
 */
export const KUECHENHALLE: InsideFloor = {
  id: 'kuechenhalle',
  at: GLUTKUECHE_ZONES.kuechenhalle.at,
  rows: [
    '##########################################',
    '#####################XXXXSS###############',
    '###############......XXXX......###########',
    '##############.......XXXX.......##########',
    '#############.........kk.........#########',
    '############..........kk..........########',
    '###########........................#######',
    '##########..........................######',
    '#########............................#####',
    '########..............................####',
    '#######...............9................###',
    '######..................................##',
    '#####...................................H#',
    '#####...................................H#',
    '#####...................................##',
    '#####...................................##',
    '#####...................................##',
    '#####...................................##',
    '#G......................................##',
    '#.......................................##',
    '######............###...####...........###',
    '#######...........###.8.####..........####',
    '########..........###...####.........#####',
    '#########.........###...####........######',
    '##########........###...####.......#######',
    '###########.......####WW####......########',
    '############......##########.....#########',
    '##########################################',
  ],
  levels: [
    '##########################################',
    '##########################################',
    '###############000000####000000###########',
    '##############0000000####0000000##########',
    '#############00000000000000000000#########',
    '############0000000000000000000000########',
    '###########000000000000000000000000#######',
    '##########00000000000000000000000000######',
    '#########0000000000000000000000000000#####',
    '########000000000000000000000000000000####',
    '#######00000000000000000000000000000000###',
    '######0000000000000000000000000000000000##',
    '#####00000000000000000000000000000000000##',
    '#####00000000000000000000000000000000000##',
    '#####00000000000000000000000000000000000##',
    '#####00000000000000000000000000000000000##',
    '#####00000000000000000000000000000000000##',
    '#####00000000000000000000000000000000000##',
    '#000000000000000000000000000000000000000##',
    '#000000000000000000000000000000000000000##',
    '######000000000000###111####00000000000###',
    '#######00000000000###111####0000000000####',
    '########0000000000###111####000000000#####',
    '#########000000000###111####00000000######',
    '##########00000000###111####0000000#######',
    '###########0000000####11####000000########',
    '############000000##########00000#########',
    '##########################################',
  ],
};

/** Alle Zonen, der warme Gang zuerst, in der Reihe des Hauptwegs */
export const GLUTKUECHE_PLANS: readonly InsideFloor[] = [WARMGANG, BACKSTUBE, SPEISESAAL, KUECHENHALLE];

/**
 * Der Geheimweg (Hub-Seite, H: „die Durchreiche in der Küchenhalle. Jonas läuft hinein, eine Klappe schwingt auf, und er
 * steht wieder im warmen Gang“): die Durchreiche `H` in der Ostwand der Küchenhalle, davor zwei Felder Boden; drüben
 * kommt Jonas im Gang (2) des warmen Gangs heraus, vor dem Bild der Durchreiche `h`, den Blick den Gang hinab nach Süden
 * zur Ofenklappe (seit Schritt d; vorher nach Westen).
 * Eine neutrale Geheimwand über zwei Zonen (`toFloor`) wie die Schmelzwand der Eisgrotte: Das Aufschwingen der Klappe
 * und das Abblenden sind der Weg, die Zonen bleiben, wie sie sind. Zurück Richtung Eingang, nie tiefer hinein, nötig nie
 */
export const DURCHREICHE: GeheimPlan = {
  id: 'durchreiche',
  floor: 'kuechenhalle',
  wall: [
    [40, 12],
    [40, 13],
  ],
  from: [
    [39, 12],
    [39, 13],
  ],
  toFloor: 'warmgang',
  to: [
    [17, 16],
    [17, 17],
  ],
  back: [
    [18, 16],
    [18, 17],
  ],
  // #255 X4d: Blick den Gang hinab zur Ofenklappe und zur Gästestube (zurück Richtung Eingang); mit dem Blick nach Westen
  // stünde die Kamera über der Schulter in der Wand mit dem Bild der Durchreiche
  look: [0, 1],
};

/**
 * Die Zonen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Geheimwand, Wegweiser, Wesen und Glitzi ab Schritt b vom Plan auf die Karte wie in der Pyramide
 */
export const GLUTKUECHE_PLACE: InsidePlace = {
  floors: GLUTKUECHE_PLANS,
  door: GLUTKUECHE_DOOR,
  walk: (ch) => WALK.has(ch),
};
