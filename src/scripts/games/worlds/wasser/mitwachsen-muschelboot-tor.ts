// Mit dem Muschelboot zum Muscheltor (#235 W10b, die Öffnung kommt mit W11) – rein, ohne DOM: der Weg der Fahrt der
// Öffnung von jedem Bett. Am Morgen der Öffnung steht das Muschelboot neben dem Bett, in dem das Kind eingeschlafen ist,
// in jeder Welt mit Bett vor der Wasserwelt (`BEDS`, `bedsBefore('wasser')`: Lichtung, Schneebett, Grottenbett,
// Kachelofen-Bett, Wolkenbett, Waldbett und Zeltbett der Wüste; `seatAt`: gleich neben dem Bett, höchstens 3 Felder,
// sonst die Regel des Traktors; am Wolkenbett am Fuß der Treppe, `footSeat`: Räder kommen nicht über die
// Regenbogentreppe, Glitzi fliegt das Kind dorthin). Es fährt auf dem Boden (`torRoad`) aus der Welt des Betts durch Gang
// und Tür ihres Tors hinaus (aus der Grotte durch den Gang, wie der Segler; aus der Wüste durch den Sandsteinbogen),
// quer über die Lichtung und gerade auf seine Spur durch das Muscheltor neben der Torplatte; `HOLD_GAP` Reihen vor der
// Platte hält es (`holdOf`: dort warten in W11 die vier Wellensteine), dann fährt es weiter durch das Tor, den Gang und
// über den Strand bis an seinen Halt neben dem Pfahlhaus. Nur hin, geschwungen und geglättet wie das Pendel, Tempo
// `pace` 0,8 wie Schlitten und Zug, ohne feste Dauer. Die Regel liegt im gemeinsamen Modul für Pakete
// mitwachsen-ride-tor.ts (`torOf`, #235 W10a); hier steht nur, was das Muschelboot unterscheidet (sein Weg `GROUND`, sein
// Eintrag in `RIDES`, `EASE`). Geprüft von jedem der sieben Betten über die Seeds (Test „Wegsuche von jedem Bett“) und
// im Bogen-Guard (`muschelboot-tor`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot)

import type { RegionId } from '../../../../data/games/mitwachsen';
import { torOf } from '../../mitwachsen-ride-tor';
import { EASE, MUSCHELBOOT_SPEC } from './mitwachsen-muschelboot';
import { GROUND } from './mitwachsen-muschelboot-weg';
import { shaded } from './mitwachsen-muscheltor-schatten';

export { HOLD_FAR, HOLD_GAP, HOLD_NEAR, HOLD_ROW, NEAR_BED, holdOf } from '../../mitwachsen-ride-tor';

/**
 * Nachbesserung für enge Kurven (W10b, Messung über Seeds 1–100 in docs/games/wasserwelt.md): so viele Felder gerade vor
 * dem Halt am Muscheltor sucht es auf jeder Reihe und Seite (`TorSpec.straight`). Vor dem Muscheltor liegen oft Teiche;
 * ohne bog es dort eng in den Halt und kroch hinein
 */
export const STRAIGHT = 5;

/**
 * Seine Fahrt der Öffnung (`torOf`, je Welt und Bett gemerkt). Nie mit Halt im Schatten des Muscheltors (`avoid`, #235
 * W11): Dort wartet das Kind mit den Ottern, bis die Wellensteine leuchten; liegt die Wasserwelt nach Süden, hält es
 * darum auf seiner Spur weiter draußen, wo die Kamera aus Süden Boot, Otter und Steine über dem Haus des Tors sieht
 */
const TOR = torOf({ ground: GROUND, spec: MUSCHELBOOT_SPEC, ease: EASE, straight: STRAIGHT, avoid: shaded });

/** Betten, an denen es am Morgen der Öffnung wartet: die aller sieben Welten vor der Wasserwelt (`bedsBefore`) */
export const BEDS: readonly RegionId[] = TOR.beds;
/** Wo es auf der Fahrt der Öffnung vom Bett `bett` fährt (`torRoad` in mitwachsen-ride-tor.ts) */
export const torRoad = TOR.torRoad;
/** Sein Platz am Bett für den Morgen der Öffnung (`seatAt` in mitwachsen-ride-tor.ts). Null ohne Platz */
export const seatAt = TOR.seatAt;
/** Sein Platz am Fuß der Treppe (Sonderfall Wolkenbett). Null ohne Platz */
export const footSeat = TOR.footSeat;
/**
 * Die Fahrt der Öffnung vom Bett `bett` (je Welt und Bett einmal): vom Platz am Bett (`seatAt`) bis an seinen Halt am
 * Strand (`halt`, der Halt des Pendels), mit Halt vor dem Muscheltor (`holdOf`). Undefined ohne Platz, Tor, Halt oder Weg
 */
export const muschelTor = TOR.route;
