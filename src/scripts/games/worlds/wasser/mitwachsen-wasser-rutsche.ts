// Die Muschelrutsche am Rutschfelsen der Wasserwelt (#235 W7, Plan docs/games/wasserwelt.md, Konzept Teil B „Die
// Muschelrutsche“, Skizze 5) – rein, ohne DOM: was die Fahr-Engine über sie wissen muss (`muschelrutsche`,
// `WorldRules.more`). Vom ersten Besuch an da: Eine Treppe aus Felsstufen führt auf den Rutschfelsen am Weststrand, oben
// liegt auf einer Felsplatte eine rosa Muschelschale. Wer auf sie geht oder sie antippt, setzt sich hinein (Glitzi auf
// den Schoß des Kinds, `RideSpec.perch`) und gleitet auf einer Spirale aus Muschelplatten einmal fast ganz um den
// Felsen und gerade hinaus ins Planschbecken: ein Platsch, Blasen steigen auf, das Kind steht im knöcheltiefen Wasser
// und läuft heraus (kein Schwimmen, kein „hol mich hier raus“; den Schwimmring gibt es später). Die Schale liegt
// wieder oben. Nur bergab (`RideSpec.slide`); in der ersten Sekunde steigt ein Pfeil weg wieder aus. Aussteigen unterwegs
// per Antippen gibt es nicht: Rutschen halten nur an ihren Halten. Bahn, Höhe, Strecke und Plätze zum Aussteigen kommen
// aus dem gemeinsamen Weg der Rutschen (mitwachsen-ride-slide.ts, wie die Dünenrutsche): die Strecke zählt die Länge
// der Rinne samt Höhe als Weg (`RideRoute.seen`), sanft an- und auslaufen (`RideRoute.ease`), Tempo wie die
// Dünenrutsche, keine feste Dauer. Unten antwortet sie still: gegen die Rinne ein Hüpfer und ein Herz; im Planschbecken
// spritzt es um die Füße (nur Bild, mitwachsen-wasser-rutsche-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelrutsche)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { slideRun } from '../../mitwachsen-ride-slide';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideEvents, RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { wasserField } from './mitwachsen-wasser-schwimmer';
import { SLAB, WATER, slideLaid } from './mitwachsen-wasser-rutsche-place';

/** Kennung der Muschelrutsche in `RIDES` */
export const MUSCHELRUTSCHE = 'muschelrutsche';
/** Ihr Eintrag in `RIDES` */
export const MUSCHEL_SPEC = RIDES.find((r) => r.id === MUSCHELRUTSCHE)!;
/** Über so viele Felder läuft sie sanft an und aus: wie die Dünenrutsche seit dem Review der Wüste (#217) */
export const EASE = 2;
/** So viele Takte nach dem Einsteigen geht es los (`RideRoute.depart`): 1 s wie die Dünenrutsche */
export const DEPART_SLIDE = 10;

/**
 * Die Fahrt der Muschelrutsche auf dem gemeinsamen Weg der Rutschen: die Bahn unter dem Bogen (`slideLaid`), oben die
 * Felsplatte des Startplatzes (`SLAB`), unten das Wasser im Planschbecken (`WATER`); aussteigen im Becken oder daneben
 */
export const MUSCHEL_RUN = slideRun({
  id: MUSCHELRUTSCHE,
  realm: 'wasser',
  laid: (world) => {
    const at = wasserField(world);
    return at ? slideLaid(at) : undefined;
  },
  holds: (c, i, last) => (i < last ? c.deco === 'muschelrutsche' && c.note === i : c.deco === 'planschbecken'),
  top: SLAB,
  foot: WATER,
  seat: (c) => !c.deco || c.deco === 'planschbecken',
  ease: EASE,
  depart: DEPART_SLIDE,
});

/** Die Felder der Bahn in dieser Welt (unter ihrem Bogen), oben zuerst; leer ohne Wasserwelt oder Rutsche */
export const muschelCells = (world: World): readonly Point[] => MUSCHEL_RUN.cells(world);

/** Strecke der Muschelrutsche (je Welt einmal): vom Startplatz (`home`) bis ins Planschbecken (`out`); undefined ohne */
export const muschelRoute = (world: World): RideRoute | undefined => MUSCHEL_RUN.route(world);

/** Die Muschelrutsche für die Fahr-Engine (`pack.rules.more`): nach der ersten Fahrt gemerkt (`offen`, gespeichert) */
export const muschelrutsche: Vehicle = {
  spec: MUSCHEL_SPEC,
  route: muschelRoute,
  exit: (_, world, end) => (end === 'out' ? MUSCHEL_RUN.seats(world) : []),
  landed(s) {
    if (!stageOf(s.packs, MUSCHELRUTSCHE)) s.packs = withRide(s.packs, MUSCHELRUTSCHE, 'offen');
  },
  foot: muschelFoot,
};

/**
 * Unten antwortet sie sanft, ohne Fahrt (`Vehicle.foot`): Wer gegen die Rinne läuft, stupst sie an (`nudge`: ein Hüpfer
 * und ein Herz, still) und bleibt stehen. Ins Planschbecken läuft man einfach hinein (der Platsch gehört nur zum Ende
 * einer Fahrt); den Startplatz beantwortet die Fahr-Engine (dort ist ihr Halt)
 */
export function muschelFoot(_s: Pick<Rider, 'animals'>, world: World, x: number, y: number, events: RideEvents) {
  const path = muschelCells(world);
  const i = path.findIndex((p) => p[0] === x && p[1] === y);
  if (i < 1 || i >= path.length - 1) return false;
  events.push({ type: 'ride', what: 'nudge', id: MUSCHELRUTSCHE, x, y });
  return true;
}
