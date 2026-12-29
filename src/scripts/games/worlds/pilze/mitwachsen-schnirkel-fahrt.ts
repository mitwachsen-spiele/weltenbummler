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
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel und Öffnung)

import { bendFor, pointAt } from '../../../../lib/games/bend';
import { keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import type { Ride } from '../../mitwachsen-pack-types';
import { besideStop } from '../../mitwachsen-ride-pendel';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { handsFree, notDuring, torSightOf } from '../../mitwachsen-ride-tor';
import type { Rider, Vehicle } from '../../mitwachsen-rider';
import { SCHNIRKEL_GATE, boteBett, boteOf, withBote } from '../../mitwachsen-schnirkel-save';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { SCHNIRKEL, SCHNIRKEL_SPEC, schnirkelRoute } from './mitwachsen-schnirkel';
import { BEDS, holdOf, schnirkelTor } from './mitwachsen-schnirkel-tor';
import { GATE } from './mitwachsen-schnirkel-weg';

type Tor = Pick<Rider, 'packs' | 'openGates'> & { ride?: Ride };

/**
 * Neben dem Blattwägelchen aussteigen: so viele Felder längs des Kurses versetzt, die besten zuerst (`besideStop`):
 * ein Feld hinter der Mitte (dort sitzt das Kind), daneben vorn, weiter hinten
 */
const BESIDE = [-1, 0, -2] as const;

/**
 * Gilt das Ereignis der Öffnung? Schnirkel ist als Bote fällig, ihr Schlüssel im Spiel (nur mit dem Schalter, nach der
 * Wasserwelt) und das Pilztor zu; oder es ging gerade auf, während das Kind noch im Blattwägelchen sitzt (die Fahrt der
 * Öffnung gleitet dann durch das Tor bis an den Halt am Pilzbett zu Ende)
 */
export function torOn(s: Tor): boolean {
  if (boteOf(s.packs)?.stage !== 'faellig' || !keyInPlay(SCHNIRKEL_GATE, s.openGates)) return false;
  return !s.openGates.includes(SCHNIRKEL_GATE) || s.ride?.id === SCHNIRKEL;
}

/** Hat sie sich seit dem Abend ins Haus zurückgezogen (wartet bis zum nächsten Spieltag)? */
export const torAsleep = (s: Tor): boolean => torOn(s) && !!boteOf(s.packs)?.schlaeft;

/** Das Bett, an dem sie wartet bzw. von dem sie losfuhr: das, in dem das Kind zuletzt einschlief (`packs.pilze.bett`) */
export const torBed = (s: Pick<Rider, 'packs'>): RegionId | undefined => {
  const bett = boteBett(s.packs);
  return bett && BEDS.includes(bett) ? bett : undefined;
};

/**
 * Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`, die besten zuerst; die Engine nimmt das erste freie,
 * sonst das nächste freie Feld): quer zur Richtung, in der Schnirkel am Halt steht (die der nächsten Fahrt), neben dem
 * Blattwägelchen (ein Feld hinter der Mitte, dort sitzt das Kind), auf der Seite mehr nach Osten oder Westen in der Karte
 * (bei Gleichstand Osten), dann daneben vorn und weiter hinten; erst dann die andere Seite (`besideStop` im gemeinsamen
 * Pendel, wie das Muschelboot). Am Ende der Fahrt der Öffnung zählt die Richtung des Pendels am Pilzbett
 */
export function besideOf(s: Tor, world: World, end: 'home' | 'out'): Point[] {
  const r = schnirkel.route(world, s);
  const rest = torOn(s) ? schnirkelRoute(world) : r;
  const b = rest && bendFor(rest);
  if (!r || !b) return [];
  return besideStop(r.stops[end], pointAt(b.curve, torOn(s) || end === 'home' ? 0 : b.curve.length).yaw, BESIDE);
}

/**
 * Schnirkel für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Pilztor, vom ersten Besuch an da; solange
 * sie als Bote fällig ist, die Fahrt der Öffnung vom Bett (PZ11)
 */
export const schnirkel: Vehicle = {
  spec: SCHNIRKEL_SPEC,
  // verbunden (#187 E2): bei offenem Pilztor, sobald die Fahrt der Öffnung am Pilzbett angekommen ist
  links: (s) => s.openGates.includes(GATE) && boteOf(s.packs)?.stage !== 'faellig',
  route(world, s) {
    if (torOn(s)) {
      const r = s as Partial<Rider> & Pick<Rider, 'packs'>;
      const bett = torBed(r);
      if (!bett || (r.sleeping && r.ride?.id !== SCHNIRKEL)) return undefined;
      return schnirkelTor(world, bett, schnirkelRoute(world)?.stops.home);
    }
    return s.openGates.includes(GATE) ? schnirkelRoute(world) : undefined;
  },
  // die Fahrt der Öffnung hält unterwegs einmal: vor dem Pilztor, bis das Ritual vorbei ist; die Hände werden frei
  depart(s, world) {
    const r = torOn(s) ? schnirkel.route(world, s) : undefined;
    if (!r || holdOf(r) === undefined) return false;
    handsFree(s);
    return true;
  },
  hold(s, world) {
    const r = schnirkel.route(world, s);
    const at = r && holdOf(r);
    return at !== undefined && (!s.openGates.includes(GATE) || s.heave?.gate === GATE) ? at : undefined;
  },
  asleep: (s) => torAsleep(s),
  exit: (s, world, end) => besideOf(s, world, end),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, SCHNIRKEL);
    // die Fahrt der Öffnung (Schnirkel war fällig, das Tor ging unterwegs auf; die Figur ist schon ausgestiegen)
    const o = boteOf(s.packs);
    if (o?.stage !== 'faellig' || !s.openGates.includes(GATE)) return;
    // angekommen am Pilzbett: Der Pilzwald ist offen, Schnirkel pendelt ab jetzt
    s.packs = withBote(s.packs, { stage: 'offen', ...(o.blubbte && { blubbte: true as const }) });
    s.docked = { ...s.docked, [SCHNIRKEL]: 'home' };
  },
};

/** Das Ereignis der Öffnung, wie Glitzi es braucht (`torSightOf` im gemeinsamen Modul) */
const TOR_EVENT = { id: 'pilze:schnirkel-tor', gate: GATE, on: torOn, asleep: torAsleep } as const;

/**
 * Glitzi (der Funkelfreund, wenn sie nicht da ist) führt zu Schnirkel am Bett, solange das Ereignis gilt, sie wach dort
 * steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend (wie Segler und Muschelboot)
 */
export const torSight = (v: Vehicle): Sight => torSightOf(v, TOR_EVENT);

/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSight`) */
export const notDuringTor = (sight: Sight): Sight => notDuring(sight, torOn);
