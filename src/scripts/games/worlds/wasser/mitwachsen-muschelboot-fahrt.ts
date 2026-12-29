// Das Muschelboot für die Fahr-Engine (#235 W10b und W11) – rein, ohne DOM: das Pendel zwischen dem Strand am Pfahlhaus
// und der Lichtung (Strecke `muschelbootRoute` in mitwachsen-muschelboot.ts) und, solange die Otter fällig sind, die
// Fahrt der Öffnung von jedem Bett (`muschelTor` in mitwachsen-muschelboot-tor.ts), nach dem Muster des Sandseglers
// (worlds/sand/mitwachsen-segler-fahrt.ts). Es pendelt, sobald das Muscheltor offen ist, vom ersten Besuch an
// (`RideSpec.always`); nach der ersten Fahrt merkt der Spielstand `gefahren` (`withRiddenAlways`), der goldene Rand am
// Tritt lockt nicht mehr. Aussteigen seitlich neben der Schale, quer zur Fahrtrichtung, lieber nach Osten oder Westen
// (`besideOf`): So verdeckt die Figur das Boot nicht (die Kamera schaut aus Süden).
// Seit W11 die Fahrt der Öffnung: Ist das Ereignis an (`torOn`: Otter fällig, Muscheltor zu, ihr Schlüssel im Spiel),
// steht es morgens neben dem Bett, in dem das Kind einschlief (`torBed`), mit den drei Ottern; nachts steht es nicht da
// (dort liegt die rosa Muschel auf der Decke). Es fährt nur hin, hält vor dem Muscheltor (`holdOf`, `hold`: bis das
// Ritual mit den Wellensteinen vorbei ist, mitwachsen-wasser-ritual.ts) und fährt dann durch das Tor bis an seinen Halt
// neben dem Pfahlhaus. Beim Einsteigen in die Fahrt der Öffnung legt das Kind ab, was es trägt (`handsFree`). Am Abend
// schläft es mit den Ottern (`asleep`). Angekommen ist die Wasserwelt offen (Stufe `offen`), und es pendelt. Verbunden
// (`links`) ist die Wasserwelt erst nach der Fahrt der Öffnung.
// Die Regeln selbst liegen im gemeinsamen Modul für Pakete mitwachsen-ride-tor-vehicle.ts (`torVehicle`, #298 PZ11 Review);
// hier steht nur, was das Muschelboot unterscheidet (Spielstand der Otter, Strecken, Aussteigen neben der Schale).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot und Öffnung)

import { OTTER_SAVE } from '../../mitwachsen-otter-save';
import { torVehicle } from '../../mitwachsen-ride-tor-vehicle';
import type { Vehicle } from '../../mitwachsen-rider';
import { MUSCHELBOOT_SPEC, muschelbootRoute } from './mitwachsen-muschelboot';
import { BEDS, muschelTor } from './mitwachsen-muschelboot-tor';
import { GATE } from './mitwachsen-muschelboot-weg';

/** Das Muschelboot als Fahrzeug der Öffnung mit den Ottern (`torVehicle`) */
const TOR = torVehicle({
  spec: MUSCHELBOOT_SPEC,
  gate: GATE,
  save: OTTER_SAVE,
  tor: { beds: BEDS, route: muschelTor },
  pendel: muschelbootRoute,
  // neben der Schale aussteigen: mittig, dann schräg dahinter und davor
  beside: [0, -1, 1],
  event: 'wasser:muschelboot-tor',
});

/**
 * Gilt das Ereignis der Öffnung? Die Otter sind fällig, ihr Schlüssel im Spiel (nur mit dem Schalter, nach der Wüste)
 * und das Muscheltor zu; oder es ging gerade auf, während das Kind noch im Muschelboot sitzt (die Fahrt der Öffnung
 * fährt dann durch das Tor bis an den Halt am Pfahlhaus zu Ende)
 */
export const torOn = TOR.torOn;
/** Schläft das Muschelboot mit den Ottern seit dem Abend (wartet bis zum nächsten Spieltag)? */
export const torAsleep = TOR.torAsleep;
/** Das Bett, an dem es wartet bzw. von dem es losfuhr: das, in dem das Kind zuletzt einschlief (`packs.wasser.bett`) */
export const torBed = TOR.torBed;
/** Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`): neben der Schale, lieber nach Osten oder Westen */
export const besideOf = TOR.besideOf;
/**
 * Das Muschelboot für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Muscheltor, vom ersten Besuch an da;
 * solange die Otter fällig sind, die Fahrt der Öffnung vom Bett (W11)
 */
export const muschelboot: Vehicle = TOR.vehicle;
/**
 * Glitzi (der Funkelfreund, wenn sie nicht da ist) führt zum Muschelboot am Bett, solange das Ereignis gilt, es wach dort
 * steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend (wie der Sandsegler)
 */
export const torSight = TOR.torSight;
/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSight`) */
export const notDuringTor = TOR.notDuringTor;
