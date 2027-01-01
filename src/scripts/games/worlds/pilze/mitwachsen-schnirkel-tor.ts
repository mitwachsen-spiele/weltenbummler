// Mit Schnirkel zum Pilztor (#298 PZ11) – rein, ohne DOM: der Weg der Fahrt der Öffnung von jedem Bett. Am Morgen der
// Öffnung wartet Schnirkel mit dem Blattwägelchen neben dem Bett, in dem das Kind eingeschlafen ist, in jeder Welt mit
// Bett vor dem Pilzwald (`BEDS`, `bedsBefore('pilze')`: Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Wolkenbett,
// Waldbett, Zeltbett der Wüste und das Bett im Pfahlhaus der Wasserwelt; `seatAt`: gleich neben dem Bett, höchstens 3
// Felder, sonst die Regel des Traktors; am Wolkenbett am Fuß der Treppe, `footSeat`: Sie kommt nicht über die
// Regenbogentreppe, Glitzi fliegt das Kind dorthin). Sie gleitet auf dem Boden (`torRoad`) aus der Welt des Betts durch
// Gang und Tür ihres Tors hinaus (aus der Grotte durch den Gang wie Segler und Muschelboot), quer über die Lichtung und
// gerade auf ihre Spur durch das Pilztor neben der Torplatte (dem blauen Pilzhut); vor dem Hut hält sie (`holdOf`: dort
// tritt das Kind auf den Hut, mitwachsen-pilz-ritual.ts), nie hinter dem Torhaus mit den zwei Riesenpilzen
// (`avoid`: `hidden`, der Schatten `shaded` aus mitwachsen-gate-shade.ts, bei Toren im Osten und Westen nur nördlich
// davon; zur Not hält sie bis `BACK` Felder früher, statt in den Halt zu kriechen, `TorSpec.back`), dann gleitet sie durch das Tor, den Gang und über
// den Vorplatz bis an ihren Halt neben dem Pilzbett. Nur hin, geschwungen und geglättet wie das Pendel, Tempo `pace` 0,8
// wie Schlitten und Zug, ohne feste Dauer. Die Regel liegt im gemeinsamen Modul für Pakete mitwachsen-ride-tor.ts
// (`torOf`, #235 W10a); hier steht nur, was Schnirkel unterscheidet (ihr Weg `GROUND`, ihr Eintrag in `RIDES`, `EASE`).
// Geprüft von jedem der acht Betten über die Seeds (Test „Fahrt der Öffnung von jedem Bett“).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Öffnung)

import type { Point, RegionId } from '../../../../data/games/mitwachsen';
import type { GatePlace } from '../../mitwachsen-world';
import { shaded } from '../../mitwachsen-gate-shade';
import { torOf } from '../../mitwachsen-ride-tor';
import { EASE, SCHNIRKEL_SPEC, SHARP } from './mitwachsen-schnirkel';
import { GROUND } from './mitwachsen-schnirkel-weg';

export { holdOf } from '../../mitwachsen-ride-tor';

/**
 * So viele Felder gerade vor dem Halt am Pilztor sucht sie auf jeder Reihe und Seite (`TorSpec.straight`, wie das
 * Muschelboot): Gleich hinter dem Pilztor liegen oft Teiche und Felsen (PZ10, Messung der engen Stellen); ohne bog sie
 * dort eng in den Halt und kroch hinein
 */
export const STRAIGHT = 5;

/**
 * So viele Felder früher hält sie zur Not (`TorSpec.back`), wenn sie sonst in den Halt kriecht (Review, Bogen-Guard:
 * Seed 8, Moosstufen gleich vor dem Pilztor). 5 statt 3, seit ihr Halt am Pilzbett wieder wie in PZ10 liegt (`MOUTH` in
 * mitwachsen-schnirkel.ts): Im tiefen Lauf kroch sie in Seed 2 sonst 90 Bilder in den Halt vor dem Pilzhut (mit 4 noch
 * 86, erlaubt 84); weiter vorn hält sie nur, wenn sie sonst kriecht
 */
export const BACK = 5;

/**
 * Wo sie vor dem Pilztor nicht hält (`TorSpec.avoid`): im Schatten des Torhauses (`shaded`, die Kamera schaut aus
 * Süden). Liegt der Pilzwald im Osten oder Westen, verdeckt das Haus nur, was nördlich von ihm liegt, nicht die Felder
 * neben der Tür (Review, Bogen-Guard: In Seed 24 kam sie zwischen Teich und Tor nur dort ohne Kriechen an); das
 * Muschelboot bleibt bei `shaded`, wie es in der Welt des Kindes fährt
 */
export function hidden(g: Pick<GatePlace, 'cells' | 'out'>, p: Point): boolean {
  if (g.out[1] !== 0) return shaded(g, p);
  return shaded(g, p) && p[1] < Math.min(...g.cells.map((c) => c[1]));
}

/** Ihre Fahrt der Öffnung (`torOf`, je Welt und Bett gemerkt), nie mit Halt hinter dem Torhaus (`avoid`) */
const TOR = torOf({
  ground: GROUND,
  spec: SCHNIRKEL_SPEC,
  ease: EASE,
  straight: STRAIGHT,
  avoid: hidden,
  back: BACK,
  sharp: SHARP, // so schnell wie ihr Pendel (#352 F1)
});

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
