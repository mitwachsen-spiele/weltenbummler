// Das Wolkenschloss von innen (#255 X5, Schritt a „Pläne mit Prüfungen“; Plan docs/games/wolkenschloss.md, Hub-Seite
// „Geheimorte für alle Welten“, Abschnitt „Das Wolkenschloss“, Skizzen 6a und 6b): der Geheimort der Wolkenwelt, hoch
// über den Wolken. Vier Zonen als Text-Pläne von Hand, jede eine eigene Karte wie eine Etage der Pyramide, verbunden über
// kurze Übergänge mit Abblenden (Treppen-Paare): die Wolkenwege mit den zwei goldenen Hüpfkanten und der
// Regenbogenbrücke, der Schlosshof mit dem Gästezimmer gleich hinter dem Tor, die zwei Türme mit Sternenzimmer und
// Windharfe und der Glockensaal. Jede Zone liegt höher als die vorige: Auf dem Hauptweg jeder Zone geht es nur hinauf.
// Die Tests prüfen die Pläne mit den neutralen Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und dem
// Werkzeug test-inside-plans.ts (erreichbar, Gänge 2 breit, Rückweg höchstens 30 Schritte, Rampen je eine Stufe hoch,
// Sackgassen mit Fund, Treppen-Paare, das nächste Ziel in Sicht), dazu die Größe (2 000 bis 3 000 begehbare Felder),
// Bett und Tür, den Hauptweg 1 bis 8, die Hüpfkanten (nur geradeaus, jede genau ein Ziel und ein Rückweg, daneben je ein
// Pendel-Wölkchen für alle, die nicht springen mögen), den Wulst am Rand und den Geheimweg.
// Neu gegenüber den anderen Orten ist nur der Sprung: Zwei Felder Kante, eine Lücke aus Himmel, gegenüber das Ziel. Zu
// Fuß führt kein Weg über die Lücke; für die Prüfungen zählt ein Sprung wie ein Schritt (`links` in
// test-inside-plans.ts).
// Bett drinnen (#255, Entscheidung vom 24.12.2026: „Bettkammer gleich hinter der Tür“; Hub-Seite: „Gleich hinter dem Tor
// liegt das Gästezimmer mit dem Himmelbett (A). … So muss er nie über die Hüpfkanten zurück“): das Gästezimmer am Tor des
// Schlosshofs. Der Geheimweg ist die Kuschelwand im Glockensaal; hindurch bringt ein kleines Aufzug-Wölkchen Jonas
// hinunter in den Hof, nah an Tor und Bett (`toFloor`, neutral in mitwachsen-inside-geheim.ts, wie die Durchreiche der
// Glutküche).
// Schritt a sind nur Daten: noch keine Gegend, kein Aufzug-Wölkchen an der Kuschelwolke, kein Paket in der Welt, nichts
// zu sehen. Gegend, Tür, Paket und Zone 1 kommen mit Schritt b, hinter dem Schalter `WOLKENSCHLOSS_LIVE` (aus).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Pläne (#255 X5a)“)

import type { InsideFloor, InsideStair } from '../../mitwachsen-inside';
import type { GeheimPlan, PlanCell } from '../../mitwachsen-inside-geheim';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';
import { GLOCKENSAAL, SCHLOSSHOF, TUERME, WOLKENWEGE } from './mitwachsen-wolkenschloss-zonen';

/** Abstand der Zonen voneinander im Platz weit weg (Mauerwerk dazwischen), wie bei den Etagen der Pyramide */
export const ZONE_GAP = 3;

/**
 * Zeichen der Pläne, begehbar: `.` Boden (Wolke, im Schloss Stein), `T` die Stelle, an der das Aufzug-Wölkchen Jonas
 * absetzt (Innenseite der Tür), `U` das Tor am Ende der Regenbogenbrücke, `V` die breite Wendeltreppe hinauf zu den
 * Türmen, `W` die Treppe hinauf in den Glockensaal (Paare in `WOLKENSCHLOSS_STAIRS`), `1` bis `8` die Mitte der Räume am
 * Hauptweg (Boden, nur Merkfeld; Hub-Seite, Skizze 6b: „Gold 1 bis 9: der Hauptweg“, im Wolkenschloss acht), die Funde am
 * Ende der Nebenräume (`FINDS`), `k` die goldenen Hüpfkanten (`KANTE`), `P` die Halte der Pendel-Wölkchen (`PENDEL_HALT`),
 * `f` eine leuchtende Feder (`FEDER`), `g` ein Kissen unter einer Glocke (`KISSEN`), `m` die Mitte des Sternenzimmers
 * (`STERNMITTE`), `B` das Himmelbett (fest gebaut, wie in der Pyramide). Nicht begehbar: `#` Wand (in den Wolkenwegen
 * der weiche Wulst am Rand, im Schloss Mauer), `~` offener Himmel (`HIMMEL`), dazu die Stücke in der Wand (`FIXED`)
 */
export const WALK = new Set([
  '.',
  'T',
  'U',
  'V',
  'W',
  'B',
  'G',
  'C',
  'D',
  'E',
  'k',
  'P',
  'f',
  'g',
  'm',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
]);

/** Offener Himmel: in den Wolkenwegen rings um die Wege und in den Lücken, über die Jonas springt; dort ist kein Boden */
export const HIMMEL = '~';
/** Eine goldene Hüpfkante (Gold ist hier Aktion: dort tippt Jonas), immer 2 Felder, gegenüber über die Lücke ihr Ziel */
export const KANTE = 'k';
/** Ein Halt eines Pendel-Wölkchens neben einer Hüpfkante: Es bringt langsam über dieselbe Lücke, für alle, die nicht springen mögen */
export const PENDEL_HALT = 'P';
/** Eine der vier leuchtenden Federn, die Töne des Wolkenlieds: Jonas trägt jede zu ihrer Glocke (Schritt d) */
export const FEDER = 'f';
/** Ein Kissen unter einer der vier Glocken im Glockensaal (2 × 2): Draufstellen läutet */
export const KISSEN = 'g';
/** Die Mitte des Sternenzimmers im rosa Turm (2 × 2): Steht Jonas darauf, leuchtet das Sternbild auf */
export const STERNMITTE = 'm';
/** Die Windharfe im lila Turm, in der Wand an der Nordseite: Sie klingt einmal, wenn Jonas an ihr vorbeigeht */
export const HARFE = 'H';
/** Ein Sims im Schlosshof, auf dem eine Pustel sitzt (in der Wand, davor Boden) */
export const SIMS = 'p';
/** Die Kuschelwand im Glockensaal (`Q`, der Geheimweg) und der Halt des kleinen Aufzug-Wölkchens drüben im Hof (`q`) */
export const KUSCHEL = { wall: 'Q', back: 'q' } as const;

/** Was in der Wand steckt (fest, nicht begehbar, aber keine schlichte Wand) */
export const FIXED = new Set([HARFE, SIMS, KUSCHEL.wall, KUSCHEL.back]);

/**
 * Was am Ende eines Nebenraums wartet (Hub-Seite: „Kissengarten (B) am Wolkenweg, über einen festen Steg erreichbar,
 * ohne Sprung. Kissenkammer (C), Sternbild-Kammer (D), Balkon (E): Von dort sieht man tief unten winzig die eigene
 * Kuschelwolke mit Bett“); die Zeichen sind die Buchstaben der Skizze, nur der Kissengarten heißt `G`, weil `B` das Bett
 * ist
 */
export const FINDS = {
  G: 'Kissengarten',
  C: 'Kissenkammer',
  D: 'Sternbild-Kammer',
  E: 'Balkon',
} as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Tür, Übergänge, Bett, Hüpfkanten, Pendel-Halte, die Glocken) */
export const GOALS = new Set(['T', 'U', 'V', 'W', 'B', KANTE, PENDEL_HALT, KISSEN]);

/**
 * Wo die vier Federn liegen (Hub-Seite, Die Geschichte: „bei den Pusteln im Hof, im Sternenzimmer, in der Windharfe und
 * auf dem Balkon“), je Zone die Zahl; die Geschichte selbst baut Schritt d
 */
export const FEDERN = { wolkenwege: 0, schlosshof: 1, tuerme: 2, glockensaal: 1 } as const;

/**
 * Die Wesen des Wolkenschlosses und wo sie bleiben (Hub-Seite, Wesen: „Drei: die Pusteln auf den Simsen, die
 * Aufzug-Wölkchen mit Gesicht und das Federvögelchen, das von Feder zu Feder hüpft. Jonas kann ihm folgen“): die Pusteln
 * auf den Simsen im Hof, die Aufzug-Wölkchen an der Tür und am Geheimweg (drüben im Hof), das Federvögelchen bei den
 * Federn. Gesammelt wird keins
 */
export const WESEN = {
  pusteln: { name: 'Die Pusteln', at: [SIMS] },
  aufzug: { name: 'Die Aufzug-Wölkchen', at: ['T', KUSCHEL.back] },
  federvogel: { name: 'Das Federvögelchen', at: [FEDER] },
} as const;

/** Die Tür nach draußen: in den Wolkenwegen, Zeichen `T` (dort setzt das Aufzug-Wölkchen Jonas ab) */
export const WOLKENSCHLOSS_DOOR = { floor: 'wolkenwege', ch: 'T' } as const;

/**
 * Übergänge zwischen den Zonen (Treppen-Paare, je ein kurzes Abblenden); die erste Zone liegt näher an der Tür: das Tor
 * am Ende der Regenbogenbrücke, die breite Wendeltreppe in die Türme, die Treppe hinauf in den Glockensaal
 */
export const WOLKENSCHLOSS_STAIRS: readonly InsideStair[] = [
  { ch: 'U', floors: ['wolkenwege', 'schlosshof'] },
  { ch: 'V', floors: ['schlosshof', 'tuerme'] },
  { ch: 'W', floors: ['tuerme', 'glockensaal'] },
];

/**
 * Grenzen der Pläne (Hub-Seite „Größe und Risiken“: „zusammen etwa 2 000 bis 2 600 begehbare Felder (dazu viel
 * Himmel)“; Issue #255: 2 000 bis 3 000): von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (ein Sprung zählt
 * wie ein Schritt), Nebenräume höchstens 6 Felder tief, Höhen bis 1 (je Zone eine Stufe), das Himmelbett höchstens 5
 * Schritte hinter dem Tor, jede Lücke 2 Felder Himmel (ein Bogen von etwa 0,7 s)
 */
export const PLAN_LIMITS = { wayBack: 30, deadEnd: 6, level: 1, size: [2000, 3000], bed: 5, gap: 2 } as const;

/**
 * Ein Sprung (oder ein Pendel-Wölkchen) über eine Lücke: zwei Felder Kante `from` (Spalte, Zeile von oben, wie in
 * `GeheimPlan`), gegenüber geradeaus die zwei Felder Ziel `to`, `look` die Richtung von der Kante zum Ziel (Spalte, Zeile
 * von oben). Zurück geht es vom Ziel genauso, in die Gegenrichtung (Hub-Seite: „Zurück geht es mit dem Wendepfeil zur
 * Kante auf der anderen Seite“)
 */
export type Sprung = {
  readonly id: string;
  readonly floor: string;
  readonly from: readonly PlanCell[];
  readonly to: readonly PlanCell[];
  readonly look: PlanCell;
};

/**
 * Die zwei goldenen Hüpfkanten auf dem Hauptweg (#255, Entscheidung vom 24.12.2026: „zwei goldene Hüpfkanten auf dem
 * Hauptweg, nur geradeaus“; Hub-Seite: „Zweimal bricht der Weg ab, dort liegt eine goldene Hüpfkante (2, 3)“): beide
 * nach Norden, in Jonas' Blickrichtung, je über 2 Felder Himmel
 */
export const HUEPFKANTEN: readonly Sprung[] = [
  {
    id: 'erste',
    floor: 'wolkenwege',
    from: [
      [13, 20],
      [14, 20],
    ],
    to: [
      [13, 17],
      [14, 17],
    ],
    look: [0, -1],
  },
  {
    id: 'zweite',
    floor: 'wolkenwege',
    from: [
      [13, 11],
      [14, 11],
    ],
    to: [
      [13, 8],
      [14, 8],
    ],
    look: [0, -1],
  },
];

/**
 * Die Pendel-Wölkchen (Hub-Seite, Springen für 3,5 Jahre: „Wer nicht springen mag, nimmt ein langsames
 * Pendel-Wölkchen“): je eins neben jeder Hüpfkante, über dieselbe Lücke, mit einem Halt auf jeder Seite
 */
export const PENDEL: readonly Sprung[] = [
  {
    id: 'erstes',
    floor: 'wolkenwege',
    from: [
      [10, 20],
      [11, 20],
    ],
    to: [
      [10, 17],
      [11, 17],
    ],
    look: [0, -1],
  },
  {
    id: 'zweites',
    floor: 'wolkenwege',
    from: [
      [10, 11],
      [11, 11],
    ],
    to: [
      [10, 8],
      [11, 8],
    ],
    look: [0, -1],
  },
];

/** Alle Zonen, die Wolkenwege zuerst, in der Reihe des Hauptwegs */
export const WOLKENSCHLOSS_PLANS: readonly InsideFloor[] = [WOLKENWEGE, SCHLOSSHOF, TUERME, GLOCKENSAAL];

/**
 * Der Geheimweg (Hub-Seite, F: „die Kuschelwand im Glockensaal, ‚flupp‘. Dahinter wartet ein kleines Aufzug-Wölkchen und
 * bringt Jonas sanft hinunter in den Hof“): die Kuschelwand `Q` in der Westwand des Glockensaals, davor zwei Felder Boden;
 * drüben kommt Jonas in der Torhalle des Schlosshofs an, vor dem Halt des kleinen Aufzug-Wölkchens `q`, den Blick nach
 * Norden in den Hof. Eine neutrale Geheimwand über zwei Zonen (`toFloor`) wie die Durchreiche der Glutküche: Das
 * Hindurchschlüpfen, das Wölkchen und das Abblenden sind der Weg, die Zonen bleiben, wie sie sind. Zurück Richtung
 * Eingang, nie tiefer hinein, nötig nie
 */
export const KUSCHELWAND: GeheimPlan = {
  id: 'kuschelwand',
  floor: 'glockensaal',
  wall: [
    [1, 25],
    [1, 26],
  ],
  from: [
    [2, 25],
    [2, 26],
  ],
  toFloor: 'schlosshof',
  to: [
    [26, 30],
    [27, 30],
  ],
  back: [
    [26, 31],
    [27, 31],
  ],
  look: [0, -1],
};

/**
 * Die Zonen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Geheimwand, Wegweiser, Wesen und Glitzi ab Schritt b vom Plan auf die Karte wie in der Pyramide
 */
export const WOLKENSCHLOSS_PLACE: InsidePlace = {
  floors: WOLKENSCHLOSS_PLANS,
  door: WOLKENSCHLOSS_DOOR,
  walk: (ch) => WALK.has(ch),
};
