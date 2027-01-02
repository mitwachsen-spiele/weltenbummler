// Das Riff (#255 X2, Schritt a „Pläne mit Prüfungen“; Plan docs/games/riff.md, Hub-Seite „Geheimorte für alle Welten“,
// Abschnitt „Das Riff“, Skizzen 4a und 4b): der Geheimort der Wasserwelt, unter dem See. Mit Tauchermaske und einer
// klaren Luftblase um den Kopf schwebt Jonas durch ein helles Riff, immer etwas tiefer und etwas blauer. Die kleine
// Blubberkrake hat ihre drei Leuchtperlen verloren; bringt Jonas sie zurück, geht die große Muschel im Perlensaal auf.
// Vier Zonen als Text-Pläne von Hand, jede eine eigene Karte wie eine Etage der Pyramide, verbunden über eine
// Korallenrampe oder eine Ankerkette mit kurzem Abblenden (Treppen-Paare): das Flachriff am Tauchsteg, der Seetangwald,
// das Wrack und die Tiefe Senke mit dem Perlensaal. In jeder Zone geht es auf dem Hauptweg genau eine Stufe hinab.
// Die Tests prüfen die Pläne mit den neutralen Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und dem
// Werkzeug test-inside-plans.ts (erreichbar, Wege 3 breit, Rückweg höchstens 30 Schritte, Rampen je eine Stufe hoch,
// Sackgassen mit Fund, Treppen-Paare, das nächste Ziel in Sicht), dazu die Größe (2 000 bis 2 800 begehbare Felder),
// Tür und Raus ohne Bett drinnen, die Rast in der Luftglocke, den Hauptweg 1 bis 9, Bögen, Tang, Wrack, Perlen, die
// Wesen und den Geheimweg.
// Kein Bett unter Wasser (Entscheidung vom 24.12.2026, Hub-Seite „Bett und Rast“): Die Luftglocke in der Kajüte des Wracks
// ist nur zum Ausruhen und Schauen; ist Jonas müde, fliegt Glitzi ihn mit dem Mond-Knopf hinauf ins Bett im Pfahlhaus,
// und wer das Spiel im Riff schließt, wacht dort auf (`bed: 'draussen'` wie im Garten oben). Der Geheimweg ist der
// Blasenlift im Perlensaal; er trägt Jonas sanft zurück auf den Lichterfisch-Platz (`toFloor`, neutral in
// mitwachsen-inside-geheim.ts, wie der Fadenvorhang des Lichternetzes).
// Schritt a sind die Daten hier; der Platz weit weg steht seit K0 bereit (`FAR_SLOTS.riff`, zweiter Platz der Reihe).
// Keine Gegend, kein Tauchsteg in der Wasserwelt, nichts zu sehen, `RIFF_LIVE` bleibt aus: Mit Schritt b kommen der
// Tauchsteg am Pfahlhaus (verschlossen sichtbar wie jede Tür seit #330), Gegend, Paket und Zone 1.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Pläne (#255 X2a)“)

import type { InsideFloor, InsideStair } from '../../mitwachsen-inside';
import type { GeheimPlan } from '../../mitwachsen-inside-geheim';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';
import { FLACHRIFF, SEETANGWALD, SENKE, WRACK } from './mitwachsen-riff-zonen';

/** Abstand der Zonen voneinander im Platz weit weg (Fels dazwischen), wie bei den Etagen der Pyramide */
export const ZONE_GAP = 3;

/** Ein Korallenbogen über der Allee (begehbar, Jonas schwebt darunter durch; jeder Bogen klingt dabei leise, Schritt c) */
export const BOGEN = 'a';
/** Hoher Tang im Seetangwald (begehbar: er wiegt sich zur Seite, wenn Jonas hineinschwebt, und schließt sich hinter ihm) */
export const TANG = 'g';
/** Eine Leuchtperle der Blubberkrake, ein Feld Boden (Jonas schwebt hin; die Geschichte kommt mit Schritt d) */
export const PERLE = 'p';
/** Eine Rippe des Wracks quer über dem Rumpf (begehbar: Rippen statt Decke, Licht fällt hindurch) */
export const RIPPE = 'r';
/** Die Blasenringe der Blubberkrake quer über dem Weg (begehbar: Jonas schwebt hindurch, es kitzelt mit einem Ton) */
export const RINGE = 'q';
/** Die kleine Blubberkrake (2 × 2, fest, frei auf dem Krakenplatz): Sie bleibt klein und rund, nie ein Arm zur Figur */
export const KRAKE = 'K';
/** Die große Muschel im Perlensaal (4 × 2, fest, an der Nordwand): zu, bis die drei Perlen da sind */
export const MUSCHEL = 'M';
/** Eine Planke des Wracks: die Wände des Schiffs aus Holz (fest, nicht begehbar) */
export const PLANKE = 'h';
/** Ein Bullauge in den Planken des Wracks: nur von innen zu sehen, es glimmt (fest) */
export const BULLAUGE = 'o';
/** Der Blasenlift im Perlensaal (`G`, der Geheimweg) und sein Ende drüben in der Südwand des Lichterfisch-Platzes (`L`) */
export const LIFT = { wall: 'G', back: 'L' } as const;
/** Die Luftglocke in der Kajüte des Wracks: Rast zum Ausruhen und Schauen, kein Bett (Hub-Seite, D) */
export const RAST = 'D';

/**
 * Zeichen der Pläne, begehbar: `.` Sand, `T` der Tauchsteg (dort geht es hinauf und hinaus), `U`, `V`, `W` die
 * Übergänge zwischen den Zonen (Korallenrampe oder Ankerkette, Paare in `RIFF_STAIRS`, ein kurzes Abblenden), `1` bis `9`
 * die Mitte der Räume am Hauptweg (Boden, nur Merkfeld; Skizze 4b: „Gold 1 bis 9: der Hauptweg“), die Bögen, der Tang,
 * die Perlen, die Rippen, die Blasenringe und die Funde am Ende der Nebenräume (`FINDS`). Nicht begehbar: `#` Fels und
 * Korallen, dazu die festen Stücke (`FIXED`). Kein Bett (`B`): Das Bett ist draußen im Pfahlhaus
 */
export const WALK = new Set([
  '.',
  'T',
  'U',
  'V',
  'W',
  BOGEN,
  TANG,
  PERLE,
  RIPPE,
  RINGE,
  'A',
  'S',
  'C',
  RAST,
  'E',
  'F',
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

/** Was im Raum steht oder in der Wand steckt (fest, nicht begehbar, aber kein schlichter Fels) */
export const FIXED = new Set([KRAKE, MUSCHEL, PLANKE, BULLAUGE, LIFT.wall, LIFT.back]);

/**
 * Was am Ende eines Nebenraums wartet (Hub-Seite: „Glockenblüten-Nische (A), Schneckengarten (B), zwei
 * Guckpuschel-Höhlen (C), Kapitänskiste (E), Perlschnecken-Nische (F). Jeder Nebenraum ist kurz und hat einen Fund“,
 * dazu die Kajüte mit der Luftglocke D als Rast); die Zeichen sind die Buchstaben der Skizze, nur der Schneckengarten
 * heißt `S`, weil `B` das Bett ist
 */
export const FINDS = {
  A: 'Glockenblüten-Nische',
  S: 'Schneckengarten',
  C: 'Guckpuschel-Höhle',
  D: 'Kajüte mit der Luftglocke',
  E: 'Kapitänskiste',
  F: 'Perlschnecken-Nische',
} as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Tauchsteg, Übergänge, der Perlensaal mit der 9) */
export const GOALS = new Set(['T', 'U', 'V', 'W', '9']);

/**
 * Die drei Leuchtperlen, je Zone der Raum am Hauptweg, in dem eine liegt (Hub-Seite: „Eine Perle liegt bei den
 * Lichterfischen, eine im Tangwald, eine im Laderaum“); in der Senke keine, dort wartet die Muschel
 */
export const PERLEN_RAUM = { flachriff: '3', seetangwald: '5', wrack: '6' } as const;

/**
 * Wo der Guckpuschel auftaucht, je Zone der Reihe nach (Hub-Seite: „Der Guckpuschel versteckt sich kichernd und taucht
 * zwei Korallen weiter wieder auf“, „folgt dem Guckpuschel“): an den Räumen des Hauptwegs im Seetangwald und im Wrack.
 * Von jedem Halt sieht man den nächsten, vom letzten den Übergang tiefer hinein; so kann Jonas ihm folgen
 */
export const GUCK_HALTE = {
  seetangwald: ['4', '5'],
  wrack: ['6', '7'],
} as const;

/** Wie es auf dem Hauptweg jeder Zone geht, in Stufen (Hub-Seite: „Jede Zone liegt etwas tiefer“): immer eine hinab */
export const HAUPTWEG_STUFEN = [-1, -1, -1, -1] as const;

/**
 * Die Wesen des Riffs und wo sie sind (Hub-Seite, Wesen: „Vier: die Blubberkrake, die Lichterfische, der Guckpuschel
 * und der Sternenrochen. Jonas schaut sie an, folgt dem Guckpuschel oder läuft durch die Blasenringe. Gesammelt wird
 * keins“): die Lichterfische schon auf dem Lichterfisch-Platz (bleibt Jonas stehen, leuchten sie heller; sie kommen nicht
 * zu ihm), der Guckpuschel in seinen Höhlen und an seinen Halten (`GUCK_HALTE`), die Blubberkrake auf dem Krakenplatz mit
 * ihren Blasenringen, der Sternenrochen hoch über dem Perlensaal (einmal je Besuch, ausgelöst von Jonas). Die Tiere der
 * Wasserwelt bleiben draußen am See
 */
export const WESEN = {
  lichterfische: { name: 'Die Lichterfische', at: ['3'], folgt: false },
  guckpuschel: { name: 'Der Guckpuschel', at: ['C', ...new Set(Object.values(GUCK_HALTE).flat())], folgt: true },
  blubberkrake: { name: 'Die Blubberkrake', at: [KRAKE, RINGE], folgt: false },
  sternenrochen: { name: 'Der Sternenrochen', at: ['9'], folgt: false },
} as const;

/** Die Tür nach draußen: im Flachriff, Zeichen `T` (der Tauchsteg am Pfahlhaus, Schritt b) */
export const RIFF_DOOR = { floor: 'flachriff', ch: 'T' } as const;

/**
 * Kein Bett drinnen (Entscheidung vom 24.12.2026: „Im Riff kein Bett, Glitzi fliegt Jonas ins Pfahlhaus“): so baut
 * `buildInside` das Riff ab Schritt b, Zuhause, Mond-Knopf und Neustart im Bett der Wasserwelt draußen
 */
export const RIFF_BED = 'draussen' as const;

/**
 * Übergänge zwischen den Zonen (Treppen-Paare, je ein kurzes Abblenden; Hub-Seite: „Zwischen zwei Zonen sinkt Jonas an
 * einer Ankerkette oder über eine Korallenrampe ab“): `U` Korallenrampe, `V` Ankerkette hinab zum Wrack, `W`
 * Korallenrampe in die Senke; die erste Zone liegt näher an der Tür
 */
export const RIFF_STAIRS: readonly InsideStair[] = [
  { ch: 'U', floors: ['flachriff', 'seetangwald'] },
  { ch: 'V', floors: ['seetangwald', 'wrack'] },
  { ch: 'W', floors: ['wrack', 'senke'] },
];

/**
 * Grenzen der Pläne (Hub-Seite, „Kamera und Steuern“: „Wege 3 Felder breit … In jeder Zone höchstens 30 Schritte zurück
 * zum Übergang“, „Größe und Risiken“: „zusammen etwa 2 000 bis 2 800“; Issue #255: 2 000 bis 3 000; beides zugleich:
 * 2 000 bis 2 800): von jedem Feld höchstens 30 Schritte bis zum Übergang zurück, Nebenräume höchstens 6 Felder tief,
 * Höhen bis 1 (je Zone eine Stufe), die Wege am Hauptweg (`weg`) 3 Felder breit
 */
export const PLAN_LIMITS = { wayBack: 30, deadEnd: 6, level: 1, size: [2000, 2800], weg: 3 } as const;

/** Alle Zonen, das Flachriff zuerst, in der Reihe des Hauptwegs */
export const RIFF_PLANS: readonly InsideFloor[] = [FLACHRIFF, SEETANGWALD, WRACK, SENKE];

/**
 * Der Geheimweg (Hub-Seite, G: „Im Perlensaal steigt ein Blasenlift. Er trägt Jonas sanft zurück auf den
 * Lichterfisch-Platz. So ist der Rückweg vom Ende kurz“; Issue: „derselbe Wegweiser wie auf der Lichtung“): der
 * Blasenlift `G` in der geraden Südwand des Perlensaals, davor zwei Felder Sand, daneben Sand für den Wegweiser; drüben
 * kommt Jonas auf dem Lichterfisch-Platz vor dem Ende des Lifts `L` in dessen gerader Südwand heraus, den Blick nach
 * Norden über den Platz. Eine neutrale Geheimwand über zwei Zonen (`toFloor`) wie der Fadenvorhang des Lichternetzes:
 * Das Aufsteigen der Blasen und das Abblenden sind der Weg, die Zonen bleiben, wie sie sind. Zurück Richtung Eingang,
 * nie tiefer hinein, nötig nie
 */
export const BLASENLIFT: GeheimPlan = {
  id: 'blasenlift',
  floor: 'senke',
  wall: [
    [12, 19],
    [13, 19],
  ],
  from: [
    [12, 18],
    [13, 18],
  ],
  toFloor: 'flachriff',
  to: [
    [12, 18],
    [13, 18],
  ],
  back: [
    [12, 19],
    [13, 19],
  ],
  look: [0, -1],
};

/**
 * Die Zonen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Geheimwand, Wegweiser, Wesen und Glitzi ab Schritt b vom Plan auf die Karte wie in der Pyramide
 */
export const RIFF_PLACE: InsidePlace = {
  floors: RIFF_PLANS,
  door: RIFF_DOOR,
  walk: (ch) => WALK.has(ch),
};
