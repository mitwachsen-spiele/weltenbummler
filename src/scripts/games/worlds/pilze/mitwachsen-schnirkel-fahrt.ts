// Schnecke Schnirkel mit dem Blattwägelchen für die Fahr-Engine (#298 PZ10 und PZ11) – rein, ohne DOM: das Pendel
// zwischen dem Vorplatz am Pilzbett und der Lichtung (Strecke `schnirkelRoute` in mitwachsen-schnirkel.ts) und, solange
// sie als Bote fällig ist, die Fahrt der Öffnung von jedem Bett (`schnirkelTor` in mitwachsen-schnirkel-tor.ts), nach
// dem Muster des Muschelboots der Wasserwelt (worlds/wasser/mitwachsen-muschelboot-fahrt.ts). Sie pendelt, sobald das
// Pilztor offen ist, vom ersten Besuch an (`RideSpec.always`); nach der ersten Fahrt merkt der Spielstand `gefahren`
// (`withRiddenAlways`), der goldene Saum am Blatt lockt nicht mehr. Aussteigen seitlich neben dem Blattwägelchen, quer
// zur Fahrtrichtung, lieber nach Osten oder Westen (`besideOf`): So verdeckt die Figur Schnirkel nicht (die Kamera schaut
// aus Süden).
// Seit PZ11 die Fahrt der Öffnung: Ist das Ereignis an (`torOn`: Schnirkel fällig, Pilztor zu, ihr Schlüssel im Spiel),
// wartet sie morgens neben dem Bett, in dem das Kind einschlief (`torBed`); nachts steht sie nicht da (dort sitzt die
// kleine Schnecke auf der Decke). Sie gleitet nur hin, hält vor dem Pilztor (`holdOf`, `hold`: bis das Ritual am blauen
// Pilzhut vorbei ist, mitwachsen-pilz-ritual.ts) und gleitet dann durch das Tor bis an ihren Halt neben dem Pilzbett.
// Beim Einsteigen in die Fahrt der Öffnung legt das Kind ab, was es trägt (`handsFree`). Am Abend zieht sie sich ins Haus
// zurück (`asleep`). Angekommen ist der Pilzwald offen (Stufe `offen`), und sie pendelt. Verbunden (`links`) ist der
// Pilzwald erst nach der Fahrt der Öffnung.
// Die Regeln selbst liegen im gemeinsamen Modul für Pakete mitwachsen-ride-tor-vehicle.ts (`torVehicle`, Review), wie beim
// Muschelboot; hier steht nur, was Schnirkel unterscheidet (ihr Spielstand als Bote, Strecken, Aussteigen neben dem
// Blattwägelchen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel und Öffnung)

import { BOTE_SAVE } from '../../mitwachsen-schnirkel-save';
import { torVehicle } from '../../mitwachsen-ride-tor-vehicle';
import type { Vehicle } from '../../mitwachsen-rider';
import { SCHNIRKEL_SPEC, schnirkelRoute } from './mitwachsen-schnirkel';
import { BEDS, schnirkelTor } from './mitwachsen-schnirkel-tor';
import { GATE } from './mitwachsen-schnirkel-weg';

/** Schnirkel als Fahrzeug der Öffnung, ihr eigener Bote (`torVehicle`) */
const TOR = torVehicle({
  spec: SCHNIRKEL_SPEC,
  gate: GATE,
  save: BOTE_SAVE,
  tor: { beds: BEDS, route: schnirkelTor },
  pendel: schnirkelRoute,
  // neben dem Blattwägelchen aussteigen: ein Feld hinter der Mitte (dort sitzt das Kind), daneben vorn, weiter hinten
  beside: [-1, 0, -2],
  event: 'pilze:schnirkel-tor',
});

/**
 * Gilt das Ereignis der Öffnung? Schnirkel ist als Bote fällig, ihr Schlüssel im Spiel (nur mit dem Schalter, nach der
 * Wasserwelt) und das Pilztor zu; oder es ging gerade auf, während das Kind noch im Blattwägelchen sitzt (die Fahrt der
 * Öffnung gleitet dann durch das Tor bis an den Halt am Pilzbett zu Ende)
 */
export const torOn = TOR.torOn;
/** Hat sie sich seit dem Abend ins Haus zurückgezogen (wartet bis zum nächsten Spieltag)? */
export const torAsleep = TOR.torAsleep;
/** Das Bett, an dem sie wartet bzw. von dem sie losfuhr: das, in dem das Kind zuletzt einschlief (`packs.pilze.bett`) */
export const torBed = TOR.torBed;
/**
 * Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`): neben dem Blattwägelchen, lieber nach Osten oder
 * Westen; am Ende der Fahrt der Öffnung zählt die Richtung des Pendels am Pilzbett
 */
export const besideOf = TOR.besideOf;
/**
 * Schnirkel für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Pilztor, vom ersten Besuch an da; solange
 * sie als Bote fällig ist, die Fahrt der Öffnung vom Bett (PZ11)
 */
export const schnirkel: Vehicle = TOR.vehicle;
/**
 * Glitzi (der Funkelfreund, wenn sie nicht da ist) führt zu Schnirkel am Bett, solange das Ereignis gilt, sie wach dort
 * steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend (wie Segler und Muschelboot)
 */
export const torSight = TOR.torSight;
/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSight`) */
export const notDuringTor = TOR.notDuringTor;
