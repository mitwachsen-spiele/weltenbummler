// Welt-Paket der Pyramide von innen (#234 „Pyramide innen“, P3b): einziger Einstieg (`import('./worlds/pyramide')`).
// Eine Gegend in einer Gegend (`Region.within`): Die Wüste meldet ihre freie Stelle (`Kessel.inside`), dieses Paket baut
// dort die Etagen (`inside`, mitwachsen-pyramide.ts), nur mit dem Schalter `PYRAMIDE_LIVE` (aus bis P11). Hinter dem
// Schalter holt das Spiel dieses Paket nie von selbst (die Gegend hat kein Tor); nur der Entwickler-Schalter
// `?entwickler=sand&innen=1` holt es samt dem Paket der Wüste, und die Figur wacht in der Bettkammer auf. Nichts
// außerhalb dieses Ordners importiert statisch von hier (`npm run arch`, `world-packs-load-lazily`), und es importiert
// nichts aus dem Paket der Wüste (`world-packs-stay-apart`); das Neutrale liegt in mitwachsen-inside.ts. Im Build
// `_astro/welt-pyramide.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts). Ansicht, Wesen, Töne und Tür kommen
// mit P5 bis P10.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramide innen: Gegend (#234 P3)“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { buildPyramide } from './mitwachsen-pyramide';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight> = {
  id: 'pyramide',
  inside: buildPyramide,
};
