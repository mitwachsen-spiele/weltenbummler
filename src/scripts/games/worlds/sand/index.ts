// Welt-Paket der Wüstenwelt „Sandwelt“: einziger Einstieg (`import('./worlds/sand')`). Alles, was nur die Wüste braucht,
// kommt von hier. Aufgabe 0 des Plans docs/games/wuestenwelt.md (Schalter, Raum und Messung, #217): noch ohne eigene
// Welt (Grundriss ab Aufgabe 2; bis dahin steht hinter dem Sandtor, was ohne Paket dort steht), nur die Paketzeile im
// Bundle-Gate und die Bildraten-Probe der Sandfahnen und der Sturmglocke (mitwachsen-sand-probe.ts, nur mit
// `?entwickler=sand&probe=…`). Hinter dem Schalter `SAND_LIVE` (src/data/games/mitwachsen-live.ts): Solange er aus ist,
// holt das Spiel dieses Paket nie von selbst (das Sandtor hat keinen Schlüssel); nur der Entwickler-Schalter holt es
// (`/?entwickler=sand`, mitwachsen-dev.ts). Nichts außerhalb dieses Ordners importiert statisch von hier (geprüft durch
// `npm run arch`): im Build `_astro/welt-sand.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze
// (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`):
// `_astro/welt-sand-3d.<hash>.js`, ebenfalls mit eigener Grenze.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { probeOf } from './mitwachsen-sand-probe';
import { viewWith } from './view-2d';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight> = {
  id: 'sand',
  gate: 'sand',
  view: viewWith(probeOf(typeof location === 'undefined' ? '' : location.search)),
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
