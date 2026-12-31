// Das Lichternetz (#255 X7, Schritt a „Pläne mit Prüfungen“; Plan docs/games/lichternetz.md, Hub-Seite „Pilzwelt
// öffnen“, Teil H „Das Lichternetz“, Skizzen 8 und 9): der Geheimort des Pilzwalds, unter dem Wald. Ein Netz aus feinen
// Fäden, durch das sich die Pilze Gute Nacht sagen; heute schläft sein Herz. Jonas folgt dem kleinen Licht Glimmer zu drei
// schlafenden Knoten und weckt das Netz Knoten für Knoten. Vier Zonen als Text-Pläne von Hand, jede eine eigene Karte wie
// eine Etage der Pyramide, verbunden über kurze Löcher mit Abblenden (Treppen-Paare): die Fadengänge mit dem Moosnest
// gleich hinter der Hutklappe, der Knollenkeller, der Lamellensaal und das Herz des Netzes. Erst geht es hinab unter den
// Wald und in den Keller, dann hinauf unter den Hut und ins Herz: auf dem Hauptweg jeder Zone genau eine Stufe.
// Die Tests prüfen die Pläne mit den neutralen Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und dem
// Werkzeug test-inside-plans.ts (erreichbar, Gänge 2 breit, Rückweg höchstens 30 Schritte, Rampen je eine Stufe hoch,
// Sackgassen mit Fund, Treppen-Paare, das nächste Ziel in Sicht), dazu die Größe (2 000 bis 2 400 begehbare Felder), Bett
// und Tür, den Hauptweg 1 bis 9, die Knoten, Glimmers Weg, Mulden der Knollos, Lamellen, Herzknoten, Schleierdame und
// den Geheimweg.
// Bett drinnen (Hub-Seite, „Bett und Rast“: „Gleich hinter dem Eingang ein Moosnest (A). Der Mond-Knopf bringt Jonas
// dorthin, Aufwachen und Neustart sind dort“). Der Geheimweg ist der Fadenvorhang im Herz; durch eine kurze Fadenröhre
// kommt Jonas gleich neben der Hutklappe wieder heraus (`toFloor`, neutral in mitwachsen-inside-geheim.ts, wie die
// Hintertür des Biberbaus).
// Schritt a sind die Daten hier und der Platz weit weg (`FAR_SLOTS.lichternetz`, die vierte Spalte der Stelle weit weg).
// Keine Gegend, keine Hutklappe am Weltenpilz, kein Schalter, nichts zu sehen: Mit Schritt b kommen die Hutklappe
// (verschlossen sichtbar wie jede Tür seit #330), der eigene Schalter `LICHTERNETZ_LIVE` (aus), Gegend, Paket und Zone 1.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Pläne und Platz (#255 X7a)“)

import type { InsideFloor, InsideStair } from '../../mitwachsen-inside';
import type { GeheimPlan } from '../../mitwachsen-inside-geheim';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';
import { FADENGAENGE, HERZ, KNOLLENKELLER, LAMELLENSAAL } from './mitwachsen-lichternetz-zonen';

/** Abstand der Zonen voneinander im Platz weit weg (Erde dazwischen), wie bei den Etagen der Pyramide */
export const ZONE_GAP = 3;

/**
 * Zeichen der Pläne, begehbar: `.` Boden (Erde, Moos), `T` Innenseite der Hutklappe (dort geht es hinaus), `U`, `V`, `W`
 * die Löcher zwischen den Zonen (Paare in `LICHTERNETZ_STAIRS`, ein kurzes Abblenden), `1` bis `9` die Mitte der Räume am
 * Hauptweg (Boden, nur Merkfeld; Skizze 8: „Gold 1 bis 9: Hauptweg“), `k` ein schlafender Knoten (2 × 2 Boden, Jonas
 * läuft hinein), die Funde am Ende der Nebenräume (`FINDS`), `B` das Moosnest (fest gebaut, wie in der Pyramide). Nicht
 * begehbar: `#` Wand aus Erde, dazu die festen Stücke (`FIXED`)
 */
export const WALK = new Set([
  '.',
  'T',
  'U',
  'V',
  'W',
  'B',
  'k',
  'S',
  'C',
  'D',
  'E',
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

/** Ein schlafender Knoten (2 × 2 Boden): Läuft Jonas hinein, wacht er auf, und ein Faden leuchtet bis ins Herz (Schritt d) */
export const KNOTEN = 'k';
/** Eine Mulde in der Wand einer runden Kammer des Knollenkellers: Darin döst ein Knollo */
export const MULDE = 'o';
/** Eine Lamelle im Lamellensaal: eine hohe, dünne Wand frei im Saal, durch deren Lücken das Licht in Streifen fällt */
export const LAMELLE = 'l';
/** Der große Fadenknoten im Herz (4 × 4, fest, frei im Raum): Er leuchtet am Ende der Geschichte */
export const HERZKNOTEN = 'G';
/** Die alte Schleierdame (2 × 2, fest, frei im Raum hinter dem Herzknoten): ein großer, alter Pilz mit einem Schleier */
export const SCHLEIERDAME = 'Q';
/** Der Fadenvorhang im Herz (`F`, der Geheimweg) und das Ende der Fadenröhre drüben an der Hutklappe (`f`) */
export const VORHANG = { wall: 'F', back: 'f' } as const;

/** Was in der Wand steckt oder im Raum steht (fest, nicht begehbar, aber keine schlichte Wand) */
export const FIXED = new Set([MULDE, LAMELLE, HERZKNOTEN, SCHLEIERDAME, VORHANG.wall, VORHANG.back]);

/**
 * Was am Ende eines Nebenraums wartet (Hub-Seite: „Wurzelkammer (B) mit einem Schneckenhaus, Knollenlager (C),
 * Lichtfenster (D), durch das man den Tauteich von unten sieht, Sporenkammer (E) mit schwebenden Sporen“); die Zeichen
 * sind die Buchstaben der Skizze, nur die Wurzelkammer heißt `S` (das Schneckenhaus), weil `B` das Bett ist
 */
export const FINDS = {
  S: 'Wurzelkammer',
  C: 'Knollenlager',
  D: 'Lichtfenster',
  E: 'Sporenkammer',
} as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Hutklappe, Löcher, Moosnest, das Herz mit der 9) */
export const GOALS = new Set(['T', 'U', 'V', 'W', 'B', '9']);

/**
 * Die drei schlafenden Knoten, je Zone der Raum am Hauptweg, in dem einer liegt (Hub-Seite: „der erste schlafende Knoten
 * (3)“, „der zweite Knoten zwischen ihnen (5)“, „der dritte Knoten (7)“); im Herz statt eines Knotens der große
 * Fadenknoten (`HERZKNOTEN`) an der 9
 */
export const KNOTEN_RAUM = { fadengaenge: '3', knollenkeller: '5', lamellensaal: '7' } as const;

/**
 * Wo Glimmer auf Jonas wartet, je Zone der Reihe nach (Hub-Seite, Wesen: „hüpft auf den Fäden voraus und wartet. Jonas
 * folgt ihm, nie umgekehrt“): an jedem Raum des Hauptwegs, vom Eingang der Zone bis zum Raum mit dem Knoten und im Herz
 * bis zur 9. Von jedem Halt sieht man den nächsten, vom letzten das Loch tiefer hinein; so ist Glimmer immer in Sicht
 */
export const GLIMMER_HALTE = {
  fadengaenge: ['1', '2', '3'],
  knollenkeller: ['4', '5'],
  lamellensaal: ['6', '7'],
  herz: ['8', '9'],
} as const;

/**
 * Wie es auf dem Hauptweg jeder Zone geht, in Stufen (Hub-Seite: „Treppe hinab (1)“, unter dem Wald): in den Fadengängen
 * und in den Knollenkeller je eine Stufe hinab, in den Lamellensaal unter den Hut und ins Herz je eine hinauf
 */
export const HAUPTWEG_STUFEN = [-1, -1, 1, 1] as const;

/**
 * Die Wesen des Lichternetzes und wo sie sind (Hub-Seite, Wesen: „Drei, die es nur hier gibt“): Glimmer, eine kleine,
 * warme Lichtperle mit Augen, hüpft voraus und wartet an seinen Halten (`GLIMMER_HALTE`), Jonas folgt ihm; die Knollos,
 * runde Knollen-Wesen, dösen in ihren Mulden im Knollenkeller, rollen sich um, wenn Jonas vorbeigeht, und kichern; die
 * Schleierdame, ein großer, alter Pilz, nickt, gähnt und bleibt an ihrem Platz hinter dem Herzknoten. Gesammelt wird
 * keins. Die Tiere des Pilzwalds und Schnirkel bleiben draußen an der Klappe
 */
export const WESEN = {
  glimmer: { name: 'Glimmer', at: [...new Set(Object.values(GLIMMER_HALTE).flat())], folgt: true },
  knollos: { name: 'Die Knollos', at: [MULDE], folgt: false },
  schleierdame: { name: 'Die Schleierdame', at: [SCHLEIERDAME], folgt: false },
} as const;

/** Die Tür nach draußen: in den Fadengängen, Zeichen `T` (die Hutklappe am Fuß des Weltenpilzes) */
export const LICHTERNETZ_DOOR = { floor: 'fadengaenge', ch: 'T' } as const;

/**
 * Löcher zwischen den Zonen (Treppen-Paare, je ein kurzes Abblenden; Skizze 8: „Pfeil: Übergang in die nächste Zone,
 * kurzes Abblenden“); die erste Zone liegt näher an der Tür
 */
export const LICHTERNETZ_STAIRS: readonly InsideStair[] = [
  { ch: 'U', floors: ['fadengaenge', 'knollenkeller'] },
  { ch: 'V', floors: ['knollenkeller', 'lamellensaal'] },
  { ch: 'W', floors: ['lamellensaal', 'herz'] },
];

/**
 * Grenzen der Pläne (Hub-Seite, „Platz und Speicher“: „zusammen etwa 1 800 bis 2 400 begehbare Felder“; Issue #255:
 * 2 000 bis 3 000; beides zugleich: 2 000 bis 2 400): von jedem Feld höchstens 30 Schritte bis zum Übergang zurück,
 * Nebenräume höchstens 6 Felder tief, Höhen bis 1 (je Zone eine Stufe), das Moosnest höchstens 5 Schritte hinter der
 * Hutklappe
 */
export const PLAN_LIMITS = { wayBack: 30, deadEnd: 6, level: 1, size: [2000, 2400], bed: 5 } as const;

/** Alle Zonen, die Fadengänge zuerst, in der Reihe des Hauptwegs */
export const LICHTERNETZ_PLANS: readonly InsideFloor[] = [FADENGAENGE, KNOLLENKELLER, LAMELLENSAAL, HERZ];

/**
 * Der Geheimweg (Hub-Seite, F: „Im Herz rollt sich ein Vorhang aus Fäden zur Seite. Dahinter führt eine kurze Fadenröhre
 * zurück zur Hutklappe. Am Anfang steht derselbe Wegweiser wie auf der Lichtung, mit dem Bild des Betts“): der
 * Fadenvorhang `F` in der geraden Westwand des Herzens, davor zwei Felder Boden, daneben Boden für den Wegweiser; drüben
 * kommt Jonas im Raum an der Hutklappe heraus, vor dem Ende der Röhre `f` in der Südwand gleich links neben der Klappe,
 * den Blick nach Norden in den Raum. Eine neutrale Geheimwand über zwei Zonen (`toFloor`) wie die Hintertür des
 * Biberbaus: Das Aufrollen des Vorhangs, die Röhre und das Abblenden sind der Weg, die Zonen bleiben, wie sie sind.
 * Zurück Richtung Eingang, nie tiefer hinein, nötig nie
 */
export const FADENVORHANG: GeheimPlan = {
  id: 'fadenvorhang',
  floor: 'herz',
  wall: [
    [1, 12],
    [1, 13],
  ],
  from: [
    [2, 12],
    [2, 13],
  ],
  toFloor: 'fadengaenge',
  to: [
    [5, 29],
    [6, 29],
  ],
  back: [
    [5, 30],
    [6, 30],
  ],
  look: [0, -1],
};

/**
 * Die Zonen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Geheimwand, Wegweiser, Wesen und Glitzi ab Schritt b vom Plan auf die Karte wie in der Pyramide
 */
export const LICHTERNETZ_PLACE: InsidePlace = {
  floors: LICHTERNETZ_PLANS,
  door: LICHTERNETZ_DOOR,
  walk: (ch) => WALK.has(ch),
};
