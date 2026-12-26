// Welt-Paket des Gartens oben (#255 X1, der Geheimort der Grotte; Plan docs/games/garten-oben.md): einziger Einstieg
// (`import('./worlds/garten')`). Eine Gegend in einer Gegend an der Stelle weit weg (`Region.far`): Die Grotte meldet nur
// die Tür (`Kessel.doors`, die Wurzeltreppe am Höhlenbett), dieses Paket baut die Zonen in den Platz `FAR_SLOTS.garten`
// (`inside`, mitwachsen-garten-bau.ts), nur mit dem Schalter `GARTEN_LIVE` (aus). Kein Bett drinnen: Das Höhlenbett ist das
// Bett (#255 K1, `homeIn`). Kein Bedarf holt dieses Paket (die Gegend hat kein Tor); nur der Entwickler-Schalter
// `?entwickler=hoehle&innen=1` holt es samt dem Paket der Grotte und weckt die Tür. Nichts außerhalb dieses Ordners
// importiert statisch von hier (`world-packs-load-lazily`), und es importiert nichts aus anderen Paketen
// (`world-packs-stay-apart`); das Neutrale liegt in mitwachsen-inside*.ts wie für die Pyramide. Im Build
// `_astro/welt-garten.<hash>.js` und `_astro/welt-garten-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Schritt b (Tür und Zone 1): der Wurzeltunnel mit seinem Aussehen (über der Schulter, von oben, ohne 3D von oben mit
// dem Dunkel der Grotte), die Regeln drinnen (Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Höhlenbett; alles
// neutral) und das erste Wesen: die Tropfis an der Tropfquelle (antworten beim Hineinlaufen, hüpfen nie auf Jonas zu).
// Seit Schritt d (#255 X1d) Zone 4, der Garten im Lichtschacht, mit der Geschichte (Wasser holen, Knospis gießen,
// Lichtfänger drehen, die Sonnenblume geht auf; `withGartenGeschichte`, Bild und Ton mit den Wesen, Album `view.finds`),
// dem Geheimweg (Toks Korb-Aufzug hinab ans Höhlenbett) und dem Andenken draußen (neutral `markKeepsake`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Garten oben: Tür und Zone 1 (#255 X1b)“ und „Garten oben: Zone 4
// und die Geschichte (#255 X1d)“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { INSIDE_RULES } from '../../mitwachsen-inside-rules';
import { InsideTop } from '../../mitwachsen-inside-2d';
import { withBeings } from '../../mitwachsen-inside-wesen';
import { buildGarten } from './mitwachsen-garten-bau';
import { GARTEN_LOOK } from './mitwachsen-garten-look';
import { GARTEN_WESEN } from './mitwachsen-garten-wesen';
import { gartenWesenBodies, gartenWesenScore } from './mitwachsen-garten-wesen-look';
import { withGartenGeschichte } from './mitwachsen-garten-geschichte';
import { gartenFinds, geschichteBodies, geschichteScore } from './mitwachsen-garten-geschichte-look';

/**
 * Die Ansicht von oben drinnen ohne 3D: die Felder aus den Teilen des Gartens mit feinen Mustern, darüber das
 * gemeinsame Dunkel aus der Höhle (mitwachsen-inside-2d.ts); die Wesen und die Geschichte als Körper (in 2D und 3D
 * dieselben) und ihre Töne; seit Schritt d die gepressten Blumen im Album
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(GARTEN_LOOK),
  bodies: (state, world, at) => [...gartenWesenBodies(state, world, at), ...geschichteBodies(state, world, at)],
  score: (e) => gartenWesenScore(e) ?? geschichteScore(e),
  finds: gartenFinds,
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'garten',
  inside: (seed, slot, map) => buildGarten(seed, slot, map),
  // die Regeln drinnen (neutral): Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Bett draußen; Tiere warten draußen;
  // dazu die Wesen (antworten beim Hineinlaufen, hüpfen nie auf Jonas zu), seit Schritt d die Geschichte und der Korb
  rules: { bump: () => false, inside: withGartenGeschichte(withBeings(INSIDE_RULES, GARTEN_WESEN)) },
  view,
  // die eigene Ansicht drinnen über der Schulter, erst mit der 3D-Ansicht: `_astro/welt-garten-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
