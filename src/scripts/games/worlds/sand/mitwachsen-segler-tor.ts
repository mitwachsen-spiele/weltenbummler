// Mit dem Sandsegler zum Sandsteinbogen (#217 Aufgabe 9, die Öffnung seit Aufgabe 10) – rein, ohne DOM: der Weg der
// Fahrt der Öffnung von jedem Bett. Am Morgen der Öffnung steht der Sandsegler neben dem Bett, in dem das Kind
// eingeschlafen ist, in jeder Welt mit Bett vor der Wüste (`BEDS`, `bedsBefore('sand')`: Lichtung, Schneebett,
// Grottenbett, Kachelofen-Bett, Wolkenbett und Waldbett; `seatAt`: gleich neben dem Bett, höchstens 3 Felder, sonst die
// Regel des Traktors; am Wolkenbett am Fuß der Treppe, `footSeat`). Er fährt auf dem Boden (`torRoad`) aus der Welt des
// Betts durch Gang und Tür ihres Tors hinaus, quer über die Lichtung und gerade auf seine Spur durch den Sandsteinbogen
// neben der Torplatte; `HOLD_GAP` Reihen vor der Platte hält er (`holdOf`: dort wartet das Kamel an der trockenen
// Mulde), dann fährt er weiter durch den Bogen, den Gang und die Sandspur bis an seinen Halt in der Oase. Nur hin,
// geschwungen und geglättet wie das Pendel, Tempo `pace` 0,8 wie Schlitten und Zug, ohne feste Dauer.
// Die Regel selbst liegt seit #235 W10a im gemeinsamen Modul für Pakete mitwachsen-ride-tor.ts (`torOf`), damit das
// Muschelboot der Wasserwelt sie ohne Kopie nutzt; hier steht nur, was den Segler unterscheidet (sein Weg `GROUND`, sein
// Eintrag in `RIDES`, `EASE`). Geprüft von jedem Bett über die Seeds (Test „Wegsuche von jedem Bett“) und im
// Bogen-Guard.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import type { RegionId } from '../../../../data/games/mitwachsen';
import { torOf } from '../../mitwachsen-ride-tor';
import { EASE, SEGLER_SPEC } from './mitwachsen-segler';
import { GROUND } from './mitwachsen-segler-weg';

export { APPROACH, HOLD_GAP, HOLD_NEAR, HOLD_ROW, NEAR_BED, holdOf } from '../../mitwachsen-ride-tor';

/** Seine Fahrt der Öffnung (`torOf`, je Welt und Bett gemerkt) */
const TOR = torOf({ ground: GROUND, spec: SEGLER_SPEC, ease: EASE });

/** Betten, an denen er am Morgen der Öffnung wartet: die aller Welten vor der Wüste (`bedsBefore`), dazu das Waldbett */
export const BEDS: readonly RegionId[] = TOR.beds;
/** Wo er auf der Fahrt der Öffnung vom Bett `bett` fährt (`torRoad` in mitwachsen-ride-tor.ts) */
export const torRoad = TOR.torRoad;
/** Sein Platz am Bett für den Morgen der Öffnung (`seatAt` in mitwachsen-ride-tor.ts). Null ohne Platz */
export const seatAt = TOR.seatAt;
/** Sein Platz am Fuß der Treppe (Sonderfall Wolkenbett). Null ohne Platz */
export const footSeat = TOR.footSeat;
/**
 * Die Fahrt der Öffnung vom Bett `bett` (je Welt und Bett einmal): vom Platz am Bett (`seatAt`) bis an seinen Halt in
 * der Oase (`halt`, der Halt des Pendels), mit Halt vor dem Sandtor (`holdOf`). Undefined ohne Platz, Tor, Halt oder Weg
 */
export const seglerTor = TOR.route;
