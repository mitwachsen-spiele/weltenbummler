// Der Biberbau von innen (#255 X6, Schritt a „Pläne mit Prüfungen“; Plan docs/games/biberbau.md, Hub-Seite „Geheimorte
// für alle Welten“, Abschnitt „Der Biberbau“, Skizzen 9a und 9b): der Geheimort der Wald-Welt, unter Damm und Burg am
// Biberteich. Vier Zonen als Text-Pläne von Hand, jede eine eigene Karte wie eine Etage der Pyramide, verbunden über
// kurze Rampen aus Ästen mit Abblenden (Treppen-Paare): der Dammtunnel mit dem Blätterbett gleich hinter dem Eingang,
// Vorrat und Werkstatt, der Teichfenster-Gang unter dem Wasser und der runde Wohnkessel mit dem großen Blätternest. Der
// Bau geht erst hinab unter den Damm, am tiefsten ist der Gang mit den Fenstern in den Teich, dann wieder hinauf in den
// trockenen Wohnkessel: Auf dem Hauptweg jeder Zone geht es je eine Stufe, in den ersten beiden hinab, in den letzten
// beiden hinauf.
// Die Tests prüfen die Pläne mit den neutralen Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und dem
// Werkzeug test-inside-plans.ts (erreichbar, Gänge 2 breit, Rückweg höchstens 30 Schritte, Rampen je eine Stufe hoch,
// Sackgassen mit Fund, Treppen-Paare, das nächste Ziel in Sicht), dazu die Größe (2 000 bis 3 000 begehbare Felder), Bett
// und Tür, den Hauptweg 1 bis 9, Fenster und Löcher, Nest, Nagebank, Moosregale und den Geheimweg.
// Bett drinnen (#255, Entscheidung vom 24.12.2026: „Bettkammer gleich hinter der Tür“; Hub-Seite: „Gleich hinter dem
// Eingang liegt ein Blätterbett (A) in einer warmen Nische. Der Mond-Knopf bringt Jonas dorthin“). Der Geheimweg ist die
// Hintertür im Wohnkessel; durch eine kurze Röhre kommt Jonas gleich neben dem Eingang wieder heraus (`toFloor`, neutral
// in mitwachsen-inside-geheim.ts, wie die Durchreiche der Glutküche).
// Schritt a sind die Daten hier; seit Schritt b (#255 X6b) Gegend, Eingang an der Biberburg (worlds/wald/
// mitwachsen-biberbau-tuer.ts), Paket und Zone 1 (mitwachsen-biberbau-bau.ts, -look.ts, -wesen.ts), alles hinter dem
// Schalter `BIBERBAU_LIVE` (aus). Die Damm-Aufgabe draußen (Stufe 3, Wald-Paket) kommt spätestens mit Schritt e.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Pläne (#255 X6a)“ und „Biberbau: Tür und Zone 1
// (#255 X6b)“)

import type { InsideFloor, InsideStair } from '../../mitwachsen-inside';
import type { GeheimPlan } from '../../mitwachsen-inside-geheim';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';
import { DAMMTUNNEL, TEICHGANG, VORRAT, WOHNKESSEL } from './mitwachsen-biberbau-zonen';

/** Abstand der Zonen voneinander im Platz weit weg (Erde dazwischen), wie bei den Etagen der Pyramide */
export const ZONE_GAP = 3;

/**
 * Zeichen der Pläne, begehbar: `.` Boden (Holz und Erde), `T` Innenseite des runden Eingangs aus Stöcken, `U`, `V`, `W`
 * die Rampen aus Ästen zwischen den Zonen (Paare in `BIBERBAU_STAIRS`), `1` bis `9` die Mitte der Räume am Hauptweg
 * (Boden, nur Merkfeld; Hub-Seite, Skizze 9b: „Gold 1 bis 9: der Hauptweg“), die Funde am Ende der Nebenräume (`FINDS`),
 * `m` das Moos in der Vorratskammer (`MOOS`), `s` die Stöckchen vor der Nagebank (`STOECKCHEN`), `B` das Blätterbett
 * (fest gebaut, wie in der Pyramide). Nicht begehbar: `#` Wand aus Holz und Erde, dazu die festen Stücke (`FIXED`)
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
  'm',
  's',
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

/** Das Moos in der Vorratskammer (2 × 2, Boden): Dort nimmt Jonas ein Büschel für die Löcher (Schritt d) */
export const MOOS = 'm';
/** Die Stöckchen vor der Nagebank in der Werkstatt (2 × 2, Boden): Dort nimmt Jonas ein Stöckchen (Schritt d) */
export const STOECKCHEN = 's';
/** Ein Moosregal in der Wand der Vorratskammer: Darauf schlafen die Moospuschel */
export const REGAL = 'R';
/** Die Nagebank in der Werkstatt (fest, an der Wand): Dort sitzt der große Biber */
export const NAGEBANK = 'n';
/** Ein Fenster in den Teich (in der Wand, nur von einer Seite): Dahinter schwimmen die Teichfische */
export const FENSTER = 'O';
/** Ein Loch in der Wand, durch das es zieht; Jonas stopft es mit Moos oder einem Stöckchen (Schritt d) */
export const LOCH = 'L';
/** Das große Blätternest im Wohnkessel (4 × 4, fest, frei im Raum): Darin dösen die Biberkinder */
export const NEST = 'N';
/** Die Hintertür im Wohnkessel (`H`, der Geheimweg) und das Ende der Röhre drüben am Eingang (`h`) */
export const HINTER = { wall: 'H', back: 'h' } as const;

/** Was in der Wand steckt oder im Raum steht (fest, nicht begehbar, aber keine schlichte Wand) */
export const FIXED = new Set([REGAL, NAGEBANK, FENSTER, LOCH, NEST, HINTER.wall, HINTER.back]);

/**
 * Was am Ende eines Nebenraums wartet (Hub-Seite: „Stockkammer (B), Rindenlager (C), Seerosen-Erker (D) mit dem größten
 * Fenster, Spielecke (E) mit Tannenzapfen“); die Zeichen sind die Buchstaben der Skizze, nur die Stockkammer heißt `S`,
 * weil `B` das Bett ist
 */
export const FINDS = {
  S: 'Stockkammer',
  C: 'Rindenlager',
  D: 'Seerosen-Erker',
  E: 'Spielecke',
} as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Tür, Rampen, Bett, der Wohnkessel mit der 9) */
export const GOALS = new Set(['T', 'U', 'V', 'W', 'B', '9']);

/**
 * Die drei Löcher, durch die es zieht, je Zone (Hub-Seite, Die Geschichte: „eins im Fenstergang, zwei im Wohnkessel“);
 * die Geschichte selbst baut Schritt d
 */
export const LOECHER = { dammtunnel: 0, vorrat: 0, teichgang: 1, wohnkessel: 2 } as const;

/**
 * Was Jonas für die Löcher holt und wo (Hub-Seite: „Jonas holt Moos aus der Vorratskammer und Stöckchen aus der
 * Werkstatt“): beides in der Zone Vorrat und Werkstatt
 */
export const HOLEN = { vorrat: [MOOS, STOECKCHEN] } as const;

/**
 * Wie es auf dem Hauptweg jeder Zone geht, in Stufen (Hub-Seite, Skizze 9b: die Zonen liegen auf 0, −0,3, −0,6 und
 * −0,3): im Dammtunnel und zur Werkstatt je eine Stufe hinab, im Teichfenster-Gang (Aufgang) und zum Wohnkessel je eine
 * hinauf
 */
export const HAUPTWEG_STUFEN = [-1, -1, 1, 1] as const;

/**
 * Die Wesen des Biberbaus und wo sie bleiben (Hub-Seite, Wesen: „Hier wohnt die Biberfamilie: zwei Biberkinder im Nest,
 * ein großer Biber in der Werkstatt … Dazu zwei Wesen, die es nur hier gibt: die Moospuschel … und die Teichfische
 * hinter den Fenstern, nur zum Schauen“): die Biberfamilie am Nest und an der Nagebank (die einzige Ausnahme von „Tiere
 * der Welten bleiben draußen“, der Bau ist ihr Zuhause), die Moospuschel auf den Moosregalen, die Teichfische hinter den
 * Fenstern. Gesammelt wird keins. Folgen gibt es hier nicht: Das Issue erlaubt es („Jonas darf ihnen folgen“), die
 * Hub-Seite lässt alle drei an ihrem Platz (die Fische hinter Glas); nächstliegend an der Hub-Seite bleiben sie, wo sie
 * sind, und antworten nur (docs/games/biberbau.md, „Wo der Plan offen war“)
 */
export const WESEN = {
  biberfamilie: { name: 'Die Biberfamilie', at: [NEST, NAGEBANK] },
  moospuschel: { name: 'Die Moospuschel', at: [REGAL] },
  teichfische: { name: 'Die Teichfische', at: [FENSTER] },
} as const;

/** Die Tür nach draußen: im Dammtunnel, Zeichen `T` (der runde Eingang aus Stöcken) */
export const BIBERBAU_DOOR = { floor: 'dammtunnel', ch: 'T' } as const;

/**
 * Rampen aus Ästen zwischen den Zonen (Treppen-Paare, je ein kurzes Abblenden; Hub-Seite: „Zwischen den Zonen eine
 * kurze Rampe aus Ästen, ein Abblenden“); die erste Zone liegt näher an der Tür
 */
export const BIBERBAU_STAIRS: readonly InsideStair[] = [
  { ch: 'U', floors: ['dammtunnel', 'vorrat'] },
  { ch: 'V', floors: ['vorrat', 'teichgang'] },
  { ch: 'W', floors: ['teichgang', 'wohnkessel'] },
];

/**
 * Grenzen der Pläne (Hub-Seite „Größe und Risiken“: „zusammen etwa 1 800 bis 2 400 begehbare Felder“; Issue #255: 2 000
 * bis 3 000): von jedem Feld höchstens 30 Schritte bis zum Übergang zurück, Nebenräume höchstens 6 Felder tief, Höhen
 * bis 1 (je Zone eine Stufe), das Blätterbett höchstens 5 Schritte hinter dem Eingang
 */
export const PLAN_LIMITS = { wayBack: 30, deadEnd: 6, level: 1, size: [2000, 3000], bed: 5 } as const;

/** Alle Zonen, der Dammtunnel zuerst, in der Reihe des Hauptwegs */
export const BIBERBAU_PLANS: readonly InsideFloor[] = [DAMMTUNNEL, VORRAT, TEICHGANG, WOHNKESSEL];

/**
 * Der Geheimweg (Hub-Seite, F: „eine Hintertür im Wohnkessel. Sie führt durch eine kurze Röhre zurück zum Eingang“): die
 * Hintertür `H` in der geraden Westwand des Wohnkessels, davor zwei Felder Boden; drüben kommt Jonas im Raum am Eingang
 * heraus, vor dem Ende der Röhre `h` in der Südwand gleich neben dem Eingang, den Blick nach Norden in den Raum. Eine
 * neutrale Geheimwand über zwei Zonen (`toFloor`) wie die Durchreiche der Glutküche: Das Aufgehen der Tür, die Röhre und
 * das Abblenden sind der Weg, die Zonen bleiben, wie sie sind. Zurück Richtung Eingang, nie tiefer hinein, nötig nie
 */
export const HINTERTUER: GeheimPlan = {
  id: 'hintertuer',
  floor: 'wohnkessel',
  wall: [
    [3, 17],
    [3, 18],
  ],
  from: [
    [4, 17],
    [4, 18],
  ],
  toFloor: 'dammtunnel',
  to: [
    [6, 30],
    [7, 30],
  ],
  back: [
    [6, 31],
    [7, 31],
  ],
  look: [0, -1],
};

/**
 * Die Zonen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Geheimwand, Wegweiser, Wesen und Glitzi ab Schritt b vom Plan auf die Karte wie in der Pyramide
 */
export const BIBERBAU_PLACE: InsidePlace = {
  floors: BIBERBAU_PLANS,
  door: BIBERBAU_DOOR,
  walk: (ch) => WALK.has(ch),
};
