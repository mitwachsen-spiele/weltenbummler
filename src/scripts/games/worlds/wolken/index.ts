// Welt-Paket der Wolkenwelt: einziger Einstieg (`import('./worlds/wolken')`). Alles, was nur die Wolkenwelt braucht,
// kommt von hier: die Wolkeninseln hinter dem Wolkentor (Lage, Himmel, Inseln mit Wolkenwulst, Regenbogenbrücken,
// Zuhause auf der Kuschelwolke mit Wolkenbett, Wolkentrog, Wolkenschale, Regenbogendach, Gieß-Wölkchen und dem
// Klangstein `wolkenbett`; Hüpfwolke und Blütenwolke mit den Brücken B und C, Regenbogenbüsche, Wohnorte der Tiere je
// Insel, freigehaltene Schleife der Glitzerblase; mitwachsen-wolken.ts), die Zeichenteile der 2D-Ansicht (view-2d.ts)
// und die Modelle der ersten vier Arten (Wolkenalpaka, Flamingo, Ara, Einhornfohlen). Lieferungen 1 und 2 des Plans
// docs/games/wolkenwelt.md (Grundriss, erster Teil der Welt); Drache, Tor, Spielgeräte und die übrigen Inseln kommen mit
// den nächsten Lieferungen. Hinter dem Schalter `WOLKEN_LIVE` (src/data/games/mitwachsen-live.ts):
// Solange er aus ist, holt das Spiel dieses Paket nie von selbst und baut es nicht ein; nur der Entwickler-Schalter
// holt es (`/?entwickler=wolken`, mitwachsen-dev.ts). Nichts außerhalb dieses Ordners importiert statisch von hier
// (geprüft durch `npm run arch`): im Build `_astro/welt-wolken.<hash>.js` (Name aus astro.config.mjs), gemessen mit
// eigener Grenze (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will
// (`view3d`): `_astro/welt-wolken-3d.<hash>.js`, ebenfalls mit eigener Grenze.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { buildWolken, placeWolken } from './mitwachsen-wolken';
import { view } from './view-2d';
import { WOLKEN_FINE_MODELS, WOLKEN_MODELS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken-models';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight> = {
  id: 'wolken',
  gate: 'wolken',
  build: buildWolken,
  place: placeWolken,
  view,
  view3d: () => import('./view-3d').then((m) => m.view3d),
  models: WOLKEN_FINE_MODELS, // fein (Fell, Federn, Mähne als Haar, leuchtendes Hörnchen)
  outlines: WOLKEN_MODELS, // Grundform ohne Feinteile: Umriss von „Noch nicht“ und der Leiste
};
