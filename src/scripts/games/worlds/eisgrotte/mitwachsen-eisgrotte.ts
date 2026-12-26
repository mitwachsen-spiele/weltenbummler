// Die Eisgrotte von innen (#255 X3, Schritt a „Pläne mit Prüfungen“; Plan docs/games/eisgrotte.md, Hub-Seite
// „Geheimorte für alle Welten“, Abschnitt „Die Eisgrotte“): der Geheimort der Eis-Welt hinter dem gefrorenen Eisfall am
// Talende. Vier Zonen als Text-Pläne von Hand, jede eine eigene Karte wie eine Etage der Pyramide, verbunden über breite
// Eistreppen (Treppen-Paare mit kurzem Abblenden): Eisgang, Klingende Halle, Stiller Eissee, Flockensaal. Es geht Zone
// für Zone tiefer in den Berg. Die Tests prüfen die Pläne mit den neutralen Prüfungen aus mitwachsen-inside.ts und
// mitwachsen-inside-zonen.ts (erreichbar, Gänge 2 breit, Rückweg höchstens 30 Schritte, Rampen je eine Stufe hoch,
// Sackgassen mit Fund, Treppen-Paare, das nächste Ziel in Sicht), dazu die Größe (2 000 bis 3 000 begehbare Felder),
// Bett und Tür, den Hauptweg 1 bis 9, die acht Fenster und den Geheimweg.
// Bett drinnen (#255, Entscheidung vom 24.12.2026: „Bettkammer gleich hinter der Tür“): die Iglu-Bettkammer (A) mit dem
// Schneebett gleich neben dem Spalt. Der Geheimweg ist die Schmelzwand im Flockensaal; dahinter führt ein kurzer Gang
// zurück in die Bettkammer, also zum Eingang (`toFloor`, #255 X3a, neutral in mitwachsen-inside-geheim.ts).
// Schritt a sind nur Daten: noch keine Gegend, keine Tür im Eisfall, kein Paket in der Welt, nichts zu sehen. Gegend,
// Tür, Paket und Zone 1 kommen mit Schritt b, hinter dem Schalter `EISGROTTE_LIVE` (aus).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Pläne (#255 X3a)“)

import type { InsideFloor, InsideStair } from '../../mitwachsen-inside';
import type { GeheimPlan } from '../../mitwachsen-inside-geheim';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';

/** Abstand der Zonen voneinander im Platz weit weg (Mauerwerk dazwischen), wie bei den Etagen der Pyramide */
export const ZONE_GAP = 3;

/**
 * Lage und Größe der vier Zonen [quer, nach Norden] im Platz der Eisgrotte an der Stelle weit weg
 * (`FAR_SLOTS.eisgrotte`, 120 × 100): unten Eisgang und Klingende Halle, darüber Eissee und Flockensaal, mindestens 3
 * Felder Mauerwerk dazwischen
 */
export const EISGROTTE_ZONES = {
  eisgang: { at: [2, 2], w: 32, h: 28 },
  klanghalle: { at: [37, 2], w: 42, h: 30 },
  eissee: { at: [2, 35], w: 40, h: 32 },
  flockensaal: { at: [45, 35], w: 36, h: 35 },
} as const;

/**
 * Zeichen der Pläne, begehbar: `.` Boden, `T` Innenseite der Tür (der Spalt im Eisfall), `U`, `V`, `W` Eistreppen
 * zwischen den Zonen (Paare in `EISGROTTE_STAIRS`), `1` bis `9` die Mitte der Räume am Hauptweg (Boden, nur Merkfeld;
 * Hub-Seite, Skizze 5b: „Gold 1 bis 9: der Hauptweg“), die Funde am Ende der Nebenräume (`FINDS`), `e` das dicke Eis des
 * Sees (`EIS`), `z` Boden unter einem klingenden Eiszapfen (`ZAPFEN`), `B` das Schneebett (fest gebaut, wie in der
 * Pyramide). Nicht begehbar: `#` Eiswand, dazu die Stücke in der Wand und im Saal (`FIXED`)
 */
export const WALK = new Set([
  '.',
  'T',
  'U',
  'V',
  'W',
  'B',
  'S',
  'C',
  'D',
  'E',
  'K',
  'e',
  'z',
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

/** Ein beschlagenes Fenster in der Eiswand (Hub-Seite: „In jeder Zone sitzen zwei beschlagene Fenster, acht im ganzen Berg“), je 2 Felder */
export const FENSTER = 'F';
/** Die Spiegelwand der Krümel-Kammer (3): glattes Eis, das die Figur zeigt */
export const SPIEGEL = 'Y';
/** Die Schmelzwand im Flockensaal (`G`, der Geheimweg) und ihr Bild drüben in der Bettkammer (`g`) */
export const SCHMELZ = { wall: 'G', back: 'g' } as const;
/** Die große Flocke im Flockensaal (2 × 2, fest): Sie leuchtet erst, wenn alle Fenster frei sind */
export const FLOCKE = 'X';
/** Das dicke Eis des Sees (7): begehbar wie Boden, eben, nichts bricht, nichts rutscht; darunter ziehen Fische */
export const EIS = 'e';
/** Boden unter einem Eiszapfen der Klingenden Halle (5): Geht Jonas darunter, klingt ein leiser Ton */
export const ZAPFEN = 'z';

/** Was in der Wand steckt oder im Saal steht (fest, nicht begehbar, aber keine schlichte Eiswand) */
export const FIXED = new Set([FENSTER, SPIEGEL, SCHMELZ.wall, SCHMELZ.back, FLOCKE]);

/**
 * Was am Ende eines Nebenraums wartet (Hub-Seite: „Spiegel-Nische (B), Schal-Nische (C), Silberfisch-Becken (D),
 * Schlitten-Höhle (E), Krümel-Kinderzimmer (F), jede mit einem Fenster oder einem Fund“); eigene Zeichen, weil `B` das
 * Bett und `F` das Fenster ist. Schal, Silberfisch und Schlitten stecken hinter dem Fenster am Ende ihres Nebenraums
 */
export const FINDS = {
  S: 'Spiegel-Nische',
  C: 'Schal-Nische',
  D: 'Silberfisch-Becken',
  E: 'Schlitten-Höhle',
  K: 'Krümel-Kinderzimmer',
} as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Tür, Eistreppen, Bett, der Flockensaal mit der großen Flocke) */
export const GOALS = new Set(['T', 'U', 'V', 'W', 'B', '9']);

/** Die Tür nach draußen: im Eisgang, Zeichen `T` (der Spalt im gefrorenen Eisfall) */
export const EISGROTTE_DOOR = { floor: 'eisgang', ch: 'T' } as const;

/** Eistreppen zwischen den Zonen (Treppen-Paare), es geht Zone für Zone tiefer; die erste Zone liegt näher an der Tür */
export const EISGROTTE_STAIRS: readonly InsideStair[] = [
  { ch: 'U', floors: ['eisgang', 'klanghalle'] },
  { ch: 'V', floors: ['klanghalle', 'eissee'] },
  { ch: 'W', floors: ['eissee', 'flockensaal'] },
];

/**
 * Grenzen der Pläne (Hub-Seite „Größe und Risiken“: „zusammen etwa 2 000 bis 2 600 begehbare Felder“; Issue #255, X3:
 * 2 000 bis 3 000): von jedem Feld höchstens 30 Schritte bis zum Übergang zurück, Nebenräume höchstens 6 Felder tief,
 * Höhen bis 2, die Bettkammer höchstens 6 Schritte hinter der Tür
 */
export const PLAN_LIMITS = { wayBack: 30, deadEnd: 6, level: 2, size: [2000, 3000], bed: 6 } as const;

/**
 * Zone 1, der Eisgang (Hub-Seite: „Spalt (1), Eisgang mit erstem Fenster (2), Krümel-Kammer mit Spiegelwand (3)“, dazu
 * die Iglu-Bettkammer A und die Spiegel-Nische B): 32 × 28. Unten der Spalt `T`, gleich dahinter der Raum am Spalt (1)
 * auf Höhe 1; rechts daneben, unten offen, die Iglu-Bettkammer mit dem Schneebett `B` (ringsum Boden, so wacht die Figur
 * in jeder Lage auf freiem Feld auf), in ihrer Ostwand das Bild der Schmelzwand `g`, wo der Geheimweg ankommt; links
 * hinter einem kurzen Gang die Spiegel-Nische `S`. Aus dem Raum führt der Eisgang (2) nach Norden, 3 Felder breit, mit dem
 * ersten Fenster `F` und einem Versatz von einem Feld, dabei eine Stufe hinab auf Höhe 0, in die runde Krümel-Kammer (3)
 * mit der Spiegelwand `Y` und dem zweiten Fenster. Oben die Eistreppe `U` hinab in die Klingende Halle; von der Tür sieht
 * man geradeaus bis zu ihr
 */
export const EISGANG: InsideFloor = {
  id: 'eisgang',
  at: EISGROTTE_ZONES.eisgang.at,
  rows: [
    '################################',
    '###############UU###############',
    '#########.............##########',
    '########...............#########',
    '#######.................########',
    '######...................#######',
    '####Y..........3.........F######',
    '####Y....................F######',
    '#####....................#######',
    '#####....................#######',
    '######..................########',
    '#######................#########',
    '###############...##############',
    '###############...##############',
    '###############...##############',
    '###############...##############',
    '#############F...###############',
    '#############F.2.###############',
    '##############...###############',
    '#######............#........####',
    '##S................#........####',
    '##.................#........####',
    '#######.....................g###',
    '#######........1............g###',
    '#######..............B......####',
    '#######.....................####',
    '###############TT###........####',
    '################################',
  ],
  levels: [
    '################################',
    '###############00###############',
    '#########0000000000000##########',
    '########000000000000000#########',
    '#######00000000000000000########',
    '######0000000000000000000#######',
    '#####00000000000000000000#######',
    '#####00000000000000000000#######',
    '#####00000000000000000000#######',
    '#####00000000000000000000#######',
    '######000000000000000000########',
    '#######0000000000000000#########',
    '###############000##############',
    '###############000##############',
    '###############000##############',
    '###############000##############',
    '##############111###############',
    '##############111###############',
    '##############111###############',
    '#######111111111111#11111111####',
    '##11111111111111111#11111111####',
    '##11111111111111111#11111111####',
    '#######111111111111111111111####',
    '#######111111111111111111111####',
    '#######111111111111111111111####',
    '#######111111111111111111111####',
    '###############11###11111111####',
    '################################',
  ],
};

/**
 * Zone 2, die Klingende Halle (Hub-Seite: „Eisröhre (4) in eine hohe Halle (5), unter deren Eiszapfen jeder Schritt leise
 * klingt“, dazu Schal-Nische C und Silberfisch-Becken D): 42 × 30. Unten kommt die Eistreppe `U` an. Die Eisröhre (4) ist
 * ein Gang von 3 Feldern mit einem Versatz auf Höhe 1, links die Schal-Nische `C`, rechts das Silberfisch-Becken `D`,
 * beide mit ihrem Fenster am Ende. Dann eine Stufe hinab in die Halle (5), rund gewölbt, auf Höhe 0, mit sieben Eiszapfen
 * `z` in unregelmäßigen Abständen (nie im Takt). Oben die Eistreppe `V` hinab zum Eissee
 */
export const KLANGHALLE: InsideFloor = {
  id: 'klanghalle',
  at: EISGROTTE_ZONES.klanghalle.at,
  rows: [
    '##########################################',
    '####################VV####################',
    '################..........################',
    '###############............###############',
    '##############..............##############',
    '#############.......z........#############',
    '############..................############',
    '###########....................###########',
    '##########...........5..........##########',
    '#########........................#########',
    '########.................z........########',
    '#######.........z..................#######',
    '######..............................######',
    '#####................................#####',
    '####.........................z........####',
    '###.........z..........................###',
    '###....................................###',
    '###.....z........................z.....###',
    '###....................................###',
    '####################...###################',
    '####################...###################',
    '####################...###################',
    '###################.4.####################',
    '###################...####################',
    '###################...####################',
    '############FC.........###################',
    '############F................F############',
    '###################.........DF############',
    '####################UU####################',
    '##########################################',
  ],
  levels: [
    '##########################################',
    '####################00####################',
    '################0000000000################',
    '###############000000000000###############',
    '##############00000000000000##############',
    '#############0000000000000000#############',
    '############000000000000000000############',
    '###########00000000000000000000###########',
    '##########0000000000000000000000##########',
    '#########000000000000000000000000#########',
    '########00000000000000000000000000########',
    '#######0000000000000000000000000000#######',
    '######000000000000000000000000000000######',
    '#####00000000000000000000000000000000#####',
    '####0000000000000000000000000000000000####',
    '###000000000000000000000000000000000000###',
    '###000000000000000000000000000000000000###',
    '###000000000000000000000000000000000000###',
    '###000000000000000000000000000000000000###',
    '####################111###################',
    '####################111###################',
    '####################111###################',
    '###################111####################',
    '###################111####################',
    '###################111####################',
    '#############1111111111###################',
    '#############1111111111111111#############',
    '###################1111111111#############',
    '####################11####################',
    '##########################################',
  ],
};

/**
 * Zone 3, der Stille Eissee (Hub-Seite: „Eisgang (6), der zugefrorene See (7), ein Gang hinab (8). Das Eis ist dick,
 * nichts bricht, nichts rutscht. Unter dem Eis ziehen Fische langsam vorbei“, dazu Schlitten-Höhle E und
 * Krümel-Kinderzimmer F): 40 × 32. Unten kommt die Eistreppe `V` an, der Eisgang (6) auf Höhe 2 mit der Schlitten-Höhle
 * `E` (ihr Fenster am Ende) links und dem Krümel-Kinderzimmer `K` rechts. Eine Stufe hinab liegt der runde Raum des Sees
 * (7) auf Höhe 1: in der Mitte das dicke Eis `e`, eben und auf derselben Höhe wie das Ufer, ringsum Ufer aus Schnee; an
 * der Südwand das zweite Fenster (Eisblumen). Hinten der Gang hinab (8) eine Stufe tiefer auf Höhe 0 zur Eistreppe `W`
 */
export const EISSEE: InsideFloor = {
  id: 'eissee',
  at: EISGROTTE_ZONES.eissee.at,
  rows: [
    '########################################',
    '###################WW###################',
    '###################...##################',
    '###################.8.##################',
    '###################...##################',
    '##############............##############',
    '#############..............#############',
    '############................############',
    '###########...eeeeeeeeeeee...###########',
    '##########..eeeeeeeeeeeeeeee..##########',
    '#########.eeeeeeeeeeeeeeeeeeee.#########',
    '########.eeeeeeeeeeeeeeeeeeeeee.########',
    '#######..eeeeeeeeeeeeeeeeeeeeee..#######',
    '######...eeeeeeeeeee7eeeeeeeeee...######',
    '#####....eeeeeeeeeeeeeeeeeeeeee....#####',
    '#####.....eeeeeeeeeeeeeeeeeeee.....#####',
    '#####.......eeeeeeeeeeeeeeee.......#####',
    '######........eeeeeeeeeeee........######',
    '#######..........................#######',
    '#########......................#########',
    '############................############',
    '##############FF###...##################',
    '###################...##################',
    '##################.6.###################',
    '###########FE..............#############',
    '###########F..............K#############',
    '##################...###################',
    '##################....##################',
    '##################....##################',
    '##################....##################',
    '###################VV###################',
    '########################################',
  ],
  levels: [
    '########################################',
    '###################00###################',
    '###################000##################',
    '###################000##################',
    '###################000##################',
    '##############111111111111##############',
    '#############11111111111111#############',
    '############1111111111111111############',
    '###########111111111111111111###########',
    '##########11111111111111111111##########',
    '#########1111111111111111111111#########',
    '########111111111111111111111111########',
    '#######11111111111111111111111111#######',
    '######1111111111111111111111111111######',
    '#####111111111111111111111111111111#####',
    '#####111111111111111111111111111111#####',
    '#####111111111111111111111111111111#####',
    '######1111111111111111111111111111######',
    '#######11111111111111111111111111#######',
    '#########1111111111111111111111#########',
    '############1111111111111111############',
    '###################222##################',
    '###################222##################',
    '##################222###################',
    '############222222222222222#############',
    '############222222222222222#############',
    '##################222###################',
    '##################2222##################',
    '##################2222##################',
    '##################2222##################',
    '###################22###################',
    '########################################',
  ],
};

/**
 * Zone 4, der Flockensaal (9), der große Schlussraum (Hub-Seite: „oben offen“; Skizze 5b: „Flockensaal (9) mit der
 * Schmelzwand (G), einem Geheimweg zurück zur Bettkammer“): 36 × 35, eben, rund. Die Eistreppe `W` kommt in einem
 * Eisblock etwas unter der Mitte an (so liegt jedes Feld des Saals höchstens 30 Schritte von ihr), Jonas schaut nach
 * Norden geradeaus zur großen Flocke `X` (2 × 2, fest), hinter ihr in der Rückwand zwei Fenster. In der geraden Ostwand
 * die Schmelzwand `G` (2 Felder), davor Boden und gleich daneben Platz für den Wegweiser mit dem Bett (#255 K3)
 */
export const FLOCKENSAAL: InsideFloor = {
  id: 'flockensaal',
  at: EISGROTTE_ZONES.flockensaal.at,
  rows: [
    '####################################',
    '############FF########FF############',
    '###########..............###########',
    '#########..................#########',
    '#######......................#######',
    '######........................######',
    '#####............XX............#####',
    '####.............XX.............####',
    '###..............................###',
    '###..............................###',
    '##................................##',
    '##................................##',
    '#.................9...............##',
    '#.................................##',
    '#.................................##',
    '#.................................##',
    '#.................................G#',
    '#.................................G#',
    '#.................................##',
    '#.................................##',
    '#.................................##',
    '#.................................##',
    '#...............#WW#..............##',
    '##..............####..............##',
    '##..............####..............##',
    '###..............................###',
    '###..............................###',
    '####............................####',
    '#####..........................#####',
    '######........................######',
    '#######......................#######',
    '#########..................#########',
    '###########..............###########',
    '#############..........#############',
    '####################################',
  ],
};

/** Alle Zonen, der Eisgang zuerst, in der Reihe des Hauptwegs */
export const EISGROTTE_PLANS: readonly InsideFloor[] = [EISGANG, KLANGHALLE, EISSEE, FLOCKENSAAL];

/**
 * Der Geheimweg (Hub-Seite, G: „Eine Milchglas-Wand im Flockensaal schmilzt, wenn Jonas hineinläuft. Dahinter führt ein
 * kurzer Gang zurück zur Bettkammer am Spalt“): die Schmelzwand `G` in der Ostwand des Flockensaals, davor zwei Felder
 * Boden; drüben kommt Jonas in der Iglu-Bettkammer im Eisgang heraus, vor dem Bild der Schmelzwand `g`, den Blick in die
 * Kammer nach Westen. Eine neutrale Geheimwand wie die Käferwand der Pyramide, nur über zwei Zonen (`toFloor`): Der kurze
 * Gang ist das Abblenden beim Hindurchschlüpfen, die Zonen bleiben, wie sie sind. Zurück Richtung Eingang, nie tiefer
 * hinein, nötig nie
 */
export const SCHMELZWAND: GeheimPlan = {
  id: 'schmelzwand',
  floor: 'flockensaal',
  wall: [
    [34, 16],
    [34, 17],
  ],
  from: [
    [33, 16],
    [33, 17],
  ],
  toFloor: 'eisgang',
  to: [
    [27, 22],
    [27, 23],
  ],
  back: [
    [28, 22],
    [28, 23],
  ],
  look: [-1, 0],
};

/**
 * Die Zonen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Geheimwand, Wegweiser, Wesen und Glitzi ab Schritt b vom Plan auf die Karte wie in der Pyramide
 */
export const EISGROTTE_PLACE: InsidePlace = {
  floors: EISGROTTE_PLANS,
  door: EISGROTTE_DOOR,
  walk: (ch) => WALK.has(ch),
};
