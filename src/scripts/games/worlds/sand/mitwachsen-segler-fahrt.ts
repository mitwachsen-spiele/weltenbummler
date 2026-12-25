// Der Sandsegler für die Fahr-Engine (#217 Aufgabe 9 und 10) – rein, ohne DOM: das Pendel zwischen Oase und Lichtung
// (Strecke `seglerRoute` in mitwachsen-segler.ts) und, solange die Erdmännchen fällig sind, die Fahrt der Öffnung von
// jedem Bett (`seglerTor` in mitwachsen-segler-tor.ts), nach dem Muster des Traktors der Wald-Welt
// (worlds/wald/mitwachsen-traktor.ts, mitwachsen-traktor-tor.ts). Ist das Ereignis an (`torOn`: Erdmännchen fällig,
// Sandtor zu, ihr Schlüssel im Spiel), steht er morgens neben dem Bett, in dem das Kind einschlief (`torBed`), mit den
// drei Erdmännchen; nachts steht er nicht da (dort liegt die Sandrose). Er fährt nur hin, hält zwei Reihen vor der
// Torplatte (`holdOf`, `hold`: bis das Ritual vorbei ist, mitwachsen-sand-ritual.ts) und fährt dann durch den
// Sandsteinbogen bis an seinen Halt in der Oase. Beim Einsteigen in die Fahrt der Öffnung legt das Kind ab, was es
// trägt (Korb, Netz, Eimer, Früchte: in den Segler, die Hände werden frei für die Kanne). Am Abend schläft er mit den
// Erdmännchen (`asleep`). Angekommen ist die Wüste offen (Stufe `offen`), das Kamel aus der Tor-Geschichte trottet zum
// Wasserloch (`kamel`), und er pendelt. Verbunden (`links`) ist die Wüste erst nach der Fahrt der Öffnung.
// Aussteigen (#217 Review, Vorschlag 9): seitlich neben den Wagen, auf die Seite gegenüber dem Segel (`besideOf`); vorher
// stand die Figur dort, wo gerade frei war, auf der Lichtung oft unter dem Tuch oder vor dem Wagen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import { bendFor } from '../../../../lib/games/bend';
import { keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { ERD_GATE, erdBett, erdOf, withErd } from '../../mitwachsen-erdmaennchen-save';
import type { Ride } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { Rider, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { SEGLER, SEGLER_SPEC, seglerRoute } from './mitwachsen-segler';
import { BEDS, holdOf, seglerTor } from './mitwachsen-segler-tor';
import { GATE } from './mitwachsen-segler-weg';
import { boomSide } from './mitwachsen-segler-segel';

type Tor = Pick<Rider, 'packs' | 'openGates'> & { ride?: Ride };

/**
 * Gilt das Ereignis? Die Erdmännchen sind fällig, ihr Schlüssel im Spiel (nur mit dem Schalter, nach der Wald-Welt) und
 * das Sandtor zu; oder es ging gerade auf, während das Kind noch im Segler sitzt (die Fahrt der Öffnung fährt dann durch
 * den Bogen bis in die Oase zu Ende)
 */
export function torOn(s: Tor): boolean {
  if (erdOf(s.packs)?.stage !== 'faellig' || !keyInPlay(ERD_GATE, s.openGates)) return false;
  return !s.openGates.includes(ERD_GATE) || s.ride?.id === SEGLER;
}

/** Schläft der Segler mit den Erdmännchen seit dem Abend (wartet bis zum nächsten Spieltag)? */
export const torAsleep = (s: Tor): boolean => torOn(s) && !!erdOf(s.packs)?.schlaeft;

/** Das Bett, an dem er wartet bzw. von dem er losfuhr: das, in dem das Kind zuletzt einschlief (`packs.sand.bett`) */
export const torBed = (s: Pick<Rider, 'packs'>): RegionId | undefined => {
  const bett = erdBett(s.packs);
  return bett && BEDS.includes(bett) ? bett : undefined;
};

/** Was die Figur tragen kann (wie `State`): Auf der Fahrt der Öffnung legt sie es in den Segler, die Hände werden frei */
type Hands = {
  basket?: boolean;
  shrooms?: boolean;
  apples?: boolean;
  bucket?: boolean;
  fish?: boolean;
  fruit?: unknown;
};

/** Die Hände frei: Korb, Pilze, Äpfel, Eimer, Netz und Früchte liegen jetzt im Segler (nicht gespeichert, wie das Tragen) */
export function handsFree(s: Hands) {
  if (s.basket) s.basket = false;
  if (s.shrooms) s.shrooms = false;
  if (s.bucket) s.bucket = false;
  if (s.fish) s.fish = false;
  delete s.apples;
  delete s.fruit;
}

/**
 * Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`, die besten zuerst; die Engine nimmt das erste freie,
 * sonst das nächste freie Feld): seitlich neben dem Wagen, in der Karte östlich oder westlich, gegenüber dem Segel (der
 * Baum steht am Halt quer im Bild nach Osten oder Westen aus, `boomSide`), dann schräg dahinter und davor; erst dann die
 * andere Seite. So verdeckt die Figur den Wagen nicht (die Kamera schaut aus Süden) und steht nicht unter dem Tuch. Am
 * Ende der Fahrt der Öffnung ruht er danach als Pendel in der Oase: Dessen Segel zählt
 */
export function besideOf(s: Tor, world: World, end: 'home' | 'out'): Point[] {
  const r = segler.route(world, s);
  const rest = torOn(s) ? seglerRoute(world) : r;
  const b = rest && bendFor(rest);
  if (!r || !b) return [];
  const [x, y] = r.stops[end];
  const away = -boomSide(b, torOn(s) ? 'home' : end) || 1;
  return [away, -away].flatMap((dx) => [0, -1, 1].map((dy): Point => [x + dx, y + dy]));
}

/**
 * Der Sandsegler für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Sandtor, vom ersten Besuch an da
 * (`always`), nach der ersten Fahrt gemerkt (`gefahren`, `withRiddenAlways`); solange die Erdmännchen fällig sind, die
 * Fahrt der Öffnung vom Bett (Aufgabe 10)
 */
export const segler: Vehicle = {
  spec: SEGLER_SPEC,
  // verbunden (#187 E2): bei offenem Sandtor, sobald die Fahrt der Öffnung in der Oase angekommen ist
  links: (s) => s.openGates.includes(GATE) && erdOf(s.packs)?.stage !== 'faellig',
  route(world, s) {
    if (torOn(s)) {
      const r = s as Partial<Rider> & Pick<Rider, 'packs'>;
      const bett = torBed(r);
      if (!bett || (r.sleeping && r.ride?.id !== SEGLER)) return undefined;
      return seglerTor(world, bett, seglerRoute(world)?.stops.home);
    }
    return s.openGates.includes(GATE) ? seglerRoute(world) : undefined;
  },
  // die Fahrt der Öffnung hält unterwegs einmal: vor dem Sandtor, bis das Ritual vorbei ist; die Hände werden frei
  depart(s, world) {
    const r = torOn(s) ? segler.route(world, s) : undefined;
    if (!r || holdOf(r) === undefined) return false;
    handsFree(s);
    return true;
  },
  hold(s, world) {
    const r = segler.route(world, s);
    const at = r && holdOf(r);
    return at !== undefined && (!s.openGates.includes(GATE) || s.heave?.gate === GATE) ? at : undefined;
  },
  asleep: (s) => torAsleep(s),
  exit: (s, world, end) => besideOf(s, world, end),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, SEGLER);
    // die Fahrt der Öffnung (die Erdmännchen waren fällig, das Tor ging unterwegs auf; die Figur ist schon ausgestiegen)
    if (erdOf(s.packs)?.stage !== 'faellig' || !s.openGates.includes(GATE)) return;
    // angekommen in der Oase: Die Wüste ist offen, das Kamel trottet zum Wasserloch, der Segler pendelt ab jetzt
    s.packs = withErd(s.packs, { stage: 'offen', kamel: 'kommt' });
    s.docked = { ...s.docked, [SEGLER]: 'home' };
  },
};

/**
 * Glitzi (der Funkelfreund, wenn sie nicht da ist) führt zum Sandsegler am Bett, solange das Ereignis gilt, er wach dort
 * steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend: Er ist der nächste Schritt. Der
 * Ruf ist sein Anstoß-Ton. Kein Zeichen auf der Karte (wie der Traktor, worlds/wald/mitwachsen-traktor-tor.ts)
 */
export function torSight(v: Vehicle): Sight {
  const id = v.spec.id;
  return {
    id: 'sand:segler-tor',
    cells: (world, s) => {
      if (!torOn(s) || torAsleep(s) || s.openGates.includes(GATE)) return [];
      const r = v.route(world, s);
      const at = r && !s.dozing?.includes(id) && parked(v.spec, r, s, world);
      return at ? [at.seat] : [];
    },
    done: (s) => !torOn(s),
    call: (_, [x, y]) => ({ type: 'ride', what: 'nudge', id, x, y }),
    color: v.spec.color,
    marks: () => [],
    first: true,
  };
}

/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSight`) */
export const notDuringTor = (sight: Sight): Sight => ({
  ...sight,
  cells: (world, s) => (torOn(s) ? [] : sight.cells(world, s)),
});
