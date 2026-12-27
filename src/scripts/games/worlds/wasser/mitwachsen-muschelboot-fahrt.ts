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
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot und Öffnung)

import { bendFor, pointAt } from '../../../../lib/games/bend';
import { keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { OTTER_GATE, otterBett, otterOf, withOtter } from '../../mitwachsen-otter-save';
import type { Ride } from '../../mitwachsen-pack-types';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { handsFree, notDuring, torSightOf } from '../../mitwachsen-ride-tor';
import type { Rider, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { MUSCHELBOOT, MUSCHELBOOT_SPEC, muschelbootRoute } from './mitwachsen-muschelboot';
import { BEDS, holdOf, muschelTor } from './mitwachsen-muschelboot-tor';
import { GATE } from './mitwachsen-muschelboot-weg';

type Tor = Pick<Rider, 'packs' | 'openGates'> & { ride?: Ride };

/**
 * Gilt das Ereignis der Öffnung? Die Otter sind fällig, ihr Schlüssel im Spiel (nur mit dem Schalter, nach der Wüste)
 * und das Muscheltor zu; oder es ging gerade auf, während das Kind noch im Muschelboot sitzt (die Fahrt der Öffnung
 * fährt dann durch das Tor bis an den Halt am Pfahlhaus zu Ende)
 */
export function torOn(s: Tor): boolean {
  if (otterOf(s.packs)?.stage !== 'faellig' || !keyInPlay(OTTER_GATE, s.openGates)) return false;
  return !s.openGates.includes(OTTER_GATE) || s.ride?.id === MUSCHELBOOT;
}

/** Schläft das Muschelboot mit den Ottern seit dem Abend (wartet bis zum nächsten Spieltag)? */
export const torAsleep = (s: Tor): boolean => torOn(s) && !!otterOf(s.packs)?.schlaeft;

/** Das Bett, an dem es wartet bzw. von dem es losfuhr: das, in dem das Kind zuletzt einschlief (`packs.wasser.bett`) */
export const torBed = (s: Pick<Rider, 'packs'>): RegionId | undefined => {
  const bett = otterBett(s.packs);
  return bett && BEDS.includes(bett) ? bett : undefined;
};

/**
 * Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`, die besten zuerst; die Engine nimmt das erste freie,
 * sonst das nächste freie Feld): quer zur Richtung, in der das Boot am Halt steht (die der nächsten Fahrt), auf der Seite
 * mehr nach Osten oder Westen in der Karte (bei Gleichstand Osten), dann schräg dahinter und davor; erst dann die andere
 * Seite
 */
export function besideOf(s: Tor, world: World, end: 'home' | 'out'): Point[] {
  const r = muschelboot.route(world, s);
  // am Ende der Fahrt der Öffnung ruht es danach als Pendel am Pfahlhaus: Dessen Richtung zählt
  const rest = torOn(s) ? muschelbootRoute(world) : r;
  const b = rest && bendFor(rest);
  if (!r || !b) return [];
  const [x, y] = r.stops[end];
  const yaw = pointAt(b.curve, torOn(s) || end === 'home' ? 0 : b.curve.length).yaw;
  const [fx, fy] = [Math.cos(yaw), Math.sin(yaw)];
  const sides = ([1, -1] as const).map((k): Point => [Math.round(-fy * k), Math.round(fx * k)]);
  sides.sort((a, c) => Math.abs(c[0]) - Math.abs(a[0]) || c[0] - a[0]);
  const ahead: Point = [Math.round(fx), Math.round(fy)];
  const out: Point[] = [];
  for (const [sx, sy] of sides) {
    if (!sx && !sy) continue;
    out.push([x + sx, y + sy], [x + sx - ahead[0], y + sy - ahead[1]], [x + sx + ahead[0], y + sy + ahead[1]]);
  }
  return out;
}

/**
 * Das Muschelboot für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Muscheltor, vom ersten Besuch an da;
 * solange die Otter fällig sind, die Fahrt der Öffnung vom Bett (W11)
 */
export const muschelboot: Vehicle = {
  spec: MUSCHELBOOT_SPEC,
  // verbunden (#187 E2): bei offenem Muscheltor, sobald die Fahrt der Öffnung am Pfahlhaus angekommen ist
  links: (s) => s.openGates.includes(GATE) && otterOf(s.packs)?.stage !== 'faellig',
  route(world, s) {
    if (torOn(s)) {
      const r = s as Partial<Rider> & Pick<Rider, 'packs'>;
      const bett = torBed(r);
      if (!bett || (r.sleeping && r.ride?.id !== MUSCHELBOOT)) return undefined;
      return muschelTor(world, bett, muschelbootRoute(world)?.stops.home);
    }
    return s.openGates.includes(GATE) ? muschelbootRoute(world) : undefined;
  },
  // die Fahrt der Öffnung hält unterwegs einmal: vor dem Muscheltor, bis das Ritual vorbei ist; die Hände werden frei
  depart(s, world) {
    const r = torOn(s) ? muschelboot.route(world, s) : undefined;
    if (!r || holdOf(r) === undefined) return false;
    handsFree(s);
    return true;
  },
  hold(s, world) {
    const r = muschelboot.route(world, s);
    const at = r && holdOf(r);
    return at !== undefined && (!s.openGates.includes(GATE) || s.heave?.gate === GATE) ? at : undefined;
  },
  asleep: (s) => torAsleep(s),
  exit: (s, world, end) => besideOf(s, world, end),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, MUSCHELBOOT);
    // die Fahrt der Öffnung (die Otter waren fällig, das Tor ging unterwegs auf; die Figur ist schon ausgestiegen)
    const o = otterOf(s.packs);
    if (o?.stage !== 'faellig' || !s.openGates.includes(GATE)) return;
    // angekommen am Pfahlhaus: Die Wasserwelt ist offen, die Otter wohnen am Strand, das Muschelboot pendelt ab jetzt
    s.packs = withOtter(s.packs, { stage: 'offen', ...(o.rauschte && { rauschte: true as const }) });
    s.docked = { ...s.docked, [MUSCHELBOOT]: 'home' };
  },
};

/** Das Ereignis der Öffnung, wie Glitzi es braucht (`torSightOf` im gemeinsamen Modul) */
const TOR_EVENT = { id: 'wasser:muschelboot-tor', gate: GATE, on: torOn, asleep: torAsleep } as const;

/**
 * Glitzi (der Funkelfreund, wenn sie nicht da ist) führt zum Muschelboot am Bett, solange das Ereignis gilt, es wach dort
 * steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend (wie der Sandsegler)
 */
export const torSight = (v: Vehicle): Sight => torSightOf(v, TOR_EVENT);

/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSight`) */
export const notDuringTor = (sight: Sight): Sight => notDuring(sight, torOn);
