// Mit Schnirkel zum Pilztor (#298 PZ11) – rein, ohne DOM: der Weg der Fahrt der Öffnung von jedem Bett. Am Morgen der
// Öffnung wartet Schnirkel mit dem Blattwägelchen neben dem Bett, in dem das Kind eingeschlafen ist, in jeder Welt mit
// Bett vor dem Pilzwald (`BEDS`, `bedsBefore('pilze')`: Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Wolkenbett,
// Waldbett, Zeltbett der Wüste und das Bett im Pfahlhaus der Wasserwelt; `seatAt`: gleich neben dem Bett, höchstens 3
// Felder, sonst die Regel des Traktors; am Wolkenbett am Fuß der Treppe, `footSeat`: Sie kommt nicht über die
// Regenbogentreppe, Glitzi fliegt das Kind dorthin). Sie gleitet auf dem Boden (`torRoad`) aus der Welt des Betts durch
// Gang und Tür ihres Tors hinaus (aus der Grotte durch den Gang wie Segler und Muschelboot), quer über die Lichtung und
// gerade auf ihre Spur durch das Pilztor neben der Torplatte (dem blauen Pilzhut); vor dem Hut hält sie (`holdOf`: dort
// tritt das Kind auf den Hut, mitwachsen-pilz-ritual.ts), nie im Schatten des Torhauses mit den zwei Riesenpilzen
// (`avoid`: `shaded` in mitwachsen-gate-shade.ts, wie das Muschelboot), dann gleitet sie durch das Tor, den Gang und über
// den Vorplatz bis an ihren Halt neben dem Pilzbett. Nur hin, geschwungen und geglättet wie das Pendel, Tempo `pace` 0,8
// wie Schlitten und Zug, ohne feste Dauer. Die Regel liegt im gemeinsamen Modul für Pakete mitwachsen-ride-tor.ts
// (`torOf`, #235 W10a); hier steht nur, was Schnirkel unterscheidet (ihr Weg `GROUND`, ihr Eintrag in `RIDES`, `EASE`).
// Geprüft von jedem der acht Betten über die Seeds (Test „Fahrt der Öffnung von jedem Bett“).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Öffnung)

import type { RegionId } from '../../../../data/games/mitwachsen';
import { shaded } from '../../mitwachsen-gate-shade';
import { torOf } from '../../mitwachsen-ride-tor';
import { EASE, SCHNIRKEL_SPEC } from './mitwachsen-schnirkel';
import { GROUND } from './mitwachsen-schnirkel-weg';

export { holdOf } from '../../mitwachsen-ride-tor';

/**
 * So viele Felder gerade vor dem Halt am Pilztor sucht sie auf jeder Reihe und Seite (`TorSpec.straight`, wie das
 * Muschelboot): Gleich hinter dem Pilztor liegen oft Teiche und Felsen (PZ10, Messung der engen Stellen); ohne bog sie
 * dort eng in den Halt und kroch hinein
 */
export const STRAIGHT = 5;

/** Ihre Fahrt der Öffnung (`torOf`, je Welt und Bett gemerkt), nie mit Halt im Schatten des Torhauses (`avoid`) */
const TOR = torOf({ ground: GROUND, spec: SCHNIRKEL_SPEC, ease: EASE, straight: STRAIGHT, avoid: shaded });

/** Betten, an denen sie am Morgen der Öffnung wartet: die aller acht Welten vor dem Pilzwald (`bedsBefore`) */
export const BEDS: readonly RegionId[] = TOR.beds;
/** Wo sie auf der Fahrt der Öffnung vom Bett `bett` gleitet (`torRoad` in mitwachsen-ride-tor.ts) */
export const torRoad = TOR.torRoad;
/** Ihr Platz am Bett für den Morgen der Öffnung (`seatAt` in mitwachsen-ride-tor.ts). Null ohne Platz */
export const seatAt = TOR.seatAt;
/** Ihr Platz am Fuß der Treppe (Sonderfall Wolkenbett). Null ohne Platz */
export const footSeat = TOR.footSeat;
/**
 * Die Fahrt der Öffnung vom Bett `bett` (je Welt und Bett einmal): vom Platz am Bett (`seatAt`) bis an ihren Halt am
 * Pilzbett (`halt`, der Halt des Pendels), mit Halt vor dem Pilztor (`holdOf`). Undefined ohne Platz, Tor, Halt oder Weg
 */
export const schnirkelTor = TOR.route;
