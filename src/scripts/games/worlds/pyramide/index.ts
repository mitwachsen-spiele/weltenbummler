// Welt-Paket der Pyramide von innen (#234 „Pyramide innen“, P3b): einziger Einstieg (`import('./worlds/pyramide')`).
// Eine Gegend in einer Gegend (`Region.within`): Die Wüste meldet ihre freie Stelle (`Kessel.inside`), dieses Paket baut
// dort die Etagen (`inside`, mitwachsen-pyramide.ts), nur mit dem Schalter `PYRAMIDE_LIVE` (aus bis P11). Hinter dem
// Schalter holt das Spiel dieses Paket nie von selbst (die Gegend hat kein Tor); nur der Entwickler-Schalter
// `?entwickler=sand&innen=1` holt es samt dem Paket der Wüste, und die Figur wacht in der Bettkammer auf. Nichts
// außerhalb dieses Ordners importiert statisch von hier (`npm run arch`, `world-packs-load-lazily`), und es importiert
// nichts aus dem Paket der Wüste (`world-packs-stay-apart`); das Neutrale liegt in mitwachsen-inside.ts. Im Build
// `_astro/welt-pyramide.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts). Seit P5 die Regeln drinnen
// (`rules.inside`: Tür hinein und hinaus, Treppen, Raus), seit P6 die eigene Ansicht drinnen (`view3d`, view-3d.ts),
// seit P8 die Ansicht von oben ohne 3D (`view.inside`, mit dem gemeinsamen Dunkel aus der Höhle), seit P9 die Wesen
// (Mumien, Skarabäen, der müde Pharao, der Krug: Regeln neutral mit `withBeings`, Bild als Körper `view.bodies`, Töne
// `view.score`), seit P10 die Bettkammer (Himmelbett, Mond-Knopf über die neutralen Regeln, Spieluhr `view.goodNight`)
// und Glitzi als Licht und Wegweiser (`sights`: zu den Wesen auf der Etage der Figur), seit P11 der Geheimgang mit der
// Käferwand und die Geschichte des Pharaos (Sonnenkugel, drei Spiegel, die Sonne, der Lichtschacht; `withGeschichte`,
// Bild und Ton mit den Wesen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramide innen: Gegend (#234 P3)“)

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
import { PYRAMIDE_WESEN } from './mitwachsen-pyramide-wesen';
import { wesenBodies, wesenScore } from './mitwachsen-pyramide-wesen-look';
import { withGeschichte } from './mitwachsen-pyramide-sonne';
import { sonneBodies, sonneScore } from './mitwachsen-pyramide-sonne-look';
import { buildPyramide } from './mitwachsen-pyramide';
import { pyramideNight } from './mitwachsen-pyramide-bett';
import { PYRAMIDE_SIGHTS } from './mitwachsen-pyramide-glitzi';
import { PYRAMIDE_LOOK } from './mitwachsen-pyramide-look';

/**
 * Die Ansicht von oben drinnen (P8): ohne 3D die Felder aus den Teilen der Pyramide mit feinen Mustern, darüber das
 * gemeinsame Dunkel aus der Höhle (mitwachsen-inside-2d.ts); keine eigenen Dinge draußen. Seit P9 die Wesen als Körper
 * (in 2D und 3D dieselben) und ihre Töne
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(PYRAMIDE_LOOK),
  bodies: (state, world, at) => [...wesenBodies(state, world, at), ...sonneBodies(state, world, at)],
  score: (e) => wesenScore(e) ?? sonneScore(e),
  goodNight: pyramideNight, // P10: die Spieluhr am Himmelbett
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'pyramide',
  inside: buildPyramide,
  // die Regeln drinnen (P5, neutral): Tür hinein und hinaus, Treppen mit kurzem Abblenden, Raus-Knopf; Tiere warten
  // draußen; seit P9 die Wesen (antworten beim Hineinlaufen, rollen nie auf Jonas zu), seit P11 Geheimgang und Geschichte
  rules: { bump: () => false, inside: withGeschichte(withBeings(INSIDE_RULES, PYRAMIDE_WESEN)) },
  // Glitzi zeigt den Weg (P10): zu den Wesen auf der Etage der Figur, wie beim Hinführen draußen
  sights: PYRAMIDE_SIGHTS,
  // die Ansicht von oben drinnen ohne 3D (P8); mit 3D zeichnet auch von oben die Szene aus `view3d`
  view,
  // die eigene Ansicht drinnen über die Schulter (P6), erst mit der 3D-Ansicht: `_astro/welt-pyramide-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
