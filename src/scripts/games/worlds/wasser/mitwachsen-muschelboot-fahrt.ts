// Das Muschelboot für die Fahr-Engine (#235 W10b) – rein, ohne DOM: das Pendel zwischen dem Strand am Pfahlhaus und der
// Lichtung (Strecke `muschelbootRoute` in mitwachsen-muschelboot.ts), nach dem Muster des Sandseglers
// (worlds/sand/mitwachsen-segler-fahrt.ts). Es pendelt, sobald das Muscheltor offen ist, vom ersten Besuch an
// (`RideSpec.always`); nach der ersten Fahrt merkt der Spielstand `gefahren` (`withRiddenAlways`), der goldene Rand am
// Tritt lockt nicht mehr. Aussteigen seitlich neben der Schale, quer zur Fahrtrichtung, lieber nach Osten oder Westen
// (`besideOf`): So verdeckt die Figur das Boot nicht (die Kamera schaut aus Süden). Die Fahrt der Öffnung von jedem
// Bett (`muschelTor` in mitwachsen-muschelboot-tor.ts) baut W11 mit den Ottern ein (Ereignis, Halt vor dem Muscheltor,
// Wellensteine); bis dahin fährt das Muschelboot nur sein Pendel. Verbunden (`links`) ist die Wasserwelt bei offenem Tor.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot)

import { bendFor, pointAt } from '../../../../lib/games/bend';
import type { Point } from '../../../../data/games/mitwachsen';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { Rider, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { MUSCHELBOOT, MUSCHELBOOT_SPEC, muschelbootRoute } from './mitwachsen-muschelboot';
import { GATE } from './mitwachsen-muschelboot-weg';

/**
 * Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`, die besten zuerst; die Engine nimmt das erste freie,
 * sonst das nächste freie Feld): quer zur Richtung, in der das Boot am Halt steht (die der nächsten Fahrt), auf der Seite
 * mehr nach Osten oder Westen in der Karte (bei Gleichstand Osten), dann schräg dahinter und davor; erst dann die andere
 * Seite
 */
export function besideOf(s: Pick<Rider, 'packs' | 'openGates'>, world: World, end: 'home' | 'out'): Point[] {
  const r = muschelboot.route(world, s);
  const b = r && bendFor(r);
  if (!r || !b) return [];
  const [x, y] = r.stops[end];
  const yaw = pointAt(b.curve, end === 'home' ? 0 : b.curve.length).yaw;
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

/** Das Muschelboot für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Muscheltor, vom ersten Besuch an da */
export const muschelboot: Vehicle = {
  spec: MUSCHELBOOT_SPEC,
  // verbunden (#187 E2): bei offenem Muscheltor (die Öffnung mit den Ottern kommt mit W11)
  links: (s) => s.openGates.includes(GATE),
  route: (world, s) => (s.openGates.includes(GATE) ? muschelbootRoute(world) : undefined),
  exit: (s, world, end) => besideOf(s, world, end),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, MUSCHELBOOT);
  },
};
