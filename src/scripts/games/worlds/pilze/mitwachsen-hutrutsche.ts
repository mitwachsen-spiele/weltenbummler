// Die Hutrutsche vom Weltenpilz ins Moospolster (#298 PZ8, Plan docs/games/pilzwelt.md, Konzept „Pilzwelt öffnen“, „Die
// Hutrutsche“) – rein, ohne DOM: was die Fahr-Engine über sie wissen muss (`hutrutsche`, `WorldRules.more`). Vom ersten
// Besuch an da: Oben am Ostrand des Huts des Weltenpilzes liegt auf einem kleinen Moospolster ein großes Blatt. Wer auf
// es geht oder es antippt, setzt sich hinein (Glitzi vorn ins Blatt, `RideSpec.perch`) und gleitet auf einer breiten,
// orangen Rinne gerade über die Rampe (eine Brücke, darunter geht man weiter die Rampe hinauf) und in einem weiten Bogen
// hinunter ins weiche Moospolster: ein weiches „pluff“, Moosflocken stieben auf, das Kind steht im Moospolster. Das Blatt
// liegt wieder oben. Nur bergab (`RideSpec.slide`); in der ersten Sekunde steigt ein Pfeil weg wieder aus. Aussteigen
// unterwegs per Antippen gibt es nicht: Rutschen halten nur an ihren Halten. Bahn, Höhe, Strecke und Plätze zum
// Aussteigen kommen aus dem gemeinsamen Weg der Rutschen (mitwachsen-ride-slide.ts, wie Dünen- und Muschelrutsche): die
// Strecke zählt die Länge der Rinne samt Höhe als Weg (`RideRoute.seen`), sanft an- und auslaufen (`RideRoute.ease`),
// Tempo wie die Dünenrutsche, keine feste Dauer. Unten antwortet sie still: gegen den Moosrücken der Rinne ein Hüpfer
// und ein Herz; unter der Brücke und auf dem Moospolster geht man einfach weiter.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Hutrutsche)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { slideRun } from '../../mitwachsen-ride-slide';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideEvents, RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { pilzField } from './mitwachsen-pilze-orte';
import { slideLaid } from './mitwachsen-hutrutsche-place';

/** Kennung der Hutrutsche in `RIDES` */
export const HUTRUTSCHE = 'hutrutsche';
/** Ihr Eintrag in `RIDES` */
export const HUT_SPEC = RIDES.find((r) => r.id === HUTRUTSCHE)!;
/** Über so viele Felder läuft sie sanft an und aus: wie Dünen- und Muschelrutsche */
export const EASE = 2;
/** So viele Takte nach dem Einsteigen geht es los (`RideRoute.depart`): 1 s wie Dünen- und Muschelrutsche */
export const DEPART_SLIDE = 10;

/**
 * Die Fahrt der Hutrutsche auf dem gemeinsamen Weg der Rutschen: die Bahn unter dem Bogen (`slideLaid`), oben das Feld
 * am Rand des Huts mit dem Moospolster des Startplatzes (`PILZE.rutsche.seat`), unten das Moospolster
 * (`PILZE.rutsche.cushion`); aussteigen im Moospolster oder daneben
 */
export const HUT_RUN = slideRun({
  id: HUTRUTSCHE,
  realm: 'pilze',
  laid: (world) => {
    const at = pilzField(world);
    return at ? slideLaid(at) : undefined;
  },
  holds: (c, i, last) =>
    i === 0
      ? c.deco === 'weltenpilz' && c.h === PILZE.weltenpilz.hut.top && c.note === undefined
      : i < last
        ? c.deco === 'hutrutsche' && c.note === i
        : c.deco === 'moospolster',
  top: PILZE.rutsche.seat,
  foot: PILZE.rutsche.cushion,
  seat: (c) => !c.deco || c.deco === 'moospolster',
  ease: EASE,
  depart: DEPART_SLIDE,
});

/** Die Felder der Bahn in dieser Welt (unter ihrem Bogen), oben zuerst; leer ohne Pilzwald oder Rutsche */
export const hutCells = (world: World): readonly Point[] => HUT_RUN.cells(world);

/** Strecke der Hutrutsche (je Welt einmal): vom Startplatz auf dem Hut (`home`) bis ins Moospolster (`out`); undefined ohne */
export const hutRoute = (world: World): RideRoute | undefined => HUT_RUN.route(world);

/** Die Hutrutsche für die Fahr-Engine (`pack.rules.more`): nach der ersten Fahrt gemerkt (`offen`, gespeichert) */
export const hutrutsche: Vehicle = {
  spec: HUT_SPEC,
  route: hutRoute,
  exit: (_, world, end) => (end === 'out' ? HUT_RUN.seats(world) : []),
  landed(s) {
    if (!stageOf(s.packs, HUTRUTSCHE)) s.packs = withRide(s.packs, HUTRUTSCHE, 'offen');
  },
  foot: hutFoot,
};

/**
 * Unten antwortet sie sanft, ohne Fahrt (`Vehicle.foot`): Wer gegen den Moosrücken der Rinne läuft, stupst sie an
 * (`nudge`: ein Hüpfer und ein Herz, still) und bleibt stehen. Unter der Brücke über der Rampe und ins Moospolster geht
 * man einfach weiter (das „pluff“ gehört nur zum Ende einer Fahrt). Den Startplatz beantwortet die Fahr-Engine (dort ist
 * ihr Halt), aber nur vom Hut aus: Von der Rampe unter ihm (zwei Stufen tiefer) stößt die Figur an die Kante des Huts wie
 * überall dort (`bump`) und steigt nicht ins Blatt; antippen geht wie bei jeder Rutsche
 */
export function hutFoot(s: Pick<Rider, 'player'>, world: World, x: number, y: number, events: RideEvents) {
  const path = hutCells(world);
  const i = path.findIndex((p) => p[0] === x && p[1] === y);
  if (i === 0 && world.cell(x, y).h - world.cell(s.player.x, s.player.y).h > 1) {
    events.push({ type: 'bump' });
    return true;
  }
  if (i < 1 || i >= path.length - 1 || !world.cell(x, y).solid) return false;
  events.push({ type: 'ride', what: 'nudge', id: HUTRUTSCHE, x, y });
  return true;
}
