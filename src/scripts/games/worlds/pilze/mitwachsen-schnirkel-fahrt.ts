// Schnecke Schnirkel mit dem Blattwägelchen für die Fahr-Engine (#298 PZ10) – rein, ohne DOM: das Pendel zwischen dem
// Vorplatz am Pilzbett und der Lichtung (Strecke `schnirkelRoute` in mitwachsen-schnirkel.ts), nach dem Muster des
// Muschelboots der Wasserwelt (worlds/wasser/mitwachsen-muschelboot-fahrt.ts). Sie pendelt, sobald das Pilztor offen
// ist, vom ersten Besuch an (`RideSpec.always`); nach der ersten Fahrt merkt der Spielstand `gefahren`
// (`withRiddenAlways`), der goldene Saum am Blatt lockt nicht mehr. Aussteigen seitlich neben dem Blattwägelchen, quer
// zur Fahrtrichtung, lieber nach Osten oder Westen (`besideOf`): So verdeckt die Figur Schnirkel nicht (die Kamera schaut
// aus Süden). Verbunden (`links`) ist der Pilzwald bei offenem Tor. Die Fahrt der Öffnung von jedem Bett (Nachtschnecke,
// Schnirkel am Bett, Ritual am Pilztor) kommt mit PZ11.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel)

import { bendFor, pointAt } from '../../../../lib/games/bend';
import type { Point } from '../../../../data/games/mitwachsen';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { Rider, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { SCHNIRKEL, SCHNIRKEL_SPEC, schnirkelRoute } from './mitwachsen-schnirkel';
import { GATE } from './mitwachsen-schnirkel-weg';

/**
 * Wo die Figur am Halt `end` am liebsten aussteigt (`Vehicle.exit`, die besten zuerst; die Engine nimmt das erste freie,
 * sonst das nächste freie Feld): quer zur Richtung, in der Schnirkel am Halt steht (die der nächsten Fahrt), neben dem
 * Blattwägelchen (ein Feld hinter der Mitte, dort sitzt das Kind), auf der Seite mehr nach Osten oder Westen in der Karte
 * (bei Gleichstand Osten), dann daneben vorn und weiter hinten; erst dann die andere Seite
 */
export function besideOf(s: Pick<Rider, 'packs' | 'openGates'>, world: World, end: 'home' | 'out'): Point[] {
  const r = schnirkel.route(world, s);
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
    out.push([x + sx - ahead[0], y + sy - ahead[1]], [x + sx, y + sy], [x + sx - 2 * ahead[0], y + sy - 2 * ahead[1]]);
  }
  return out;
}

/** Schnirkel für die Fahr-Engine (`pack.rules.vehicle`): Pendel nur bei offenem Pilztor, vom ersten Besuch an da */
export const schnirkel: Vehicle = {
  spec: SCHNIRKEL_SPEC,
  // verbunden (#187 E2): bei offenem Pilztor (die Öffnung mit der Nachtschnecke kommt mit PZ11)
  links: (s) => s.openGates.includes(GATE),
  route: (world, s) => (s.openGates.includes(GATE) ? schnirkelRoute(world) : undefined),
  exit: (s, world, end) => besideOf(s, world, end),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, SCHNIRKEL);
  },
};
