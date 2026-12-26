// Welt-Paket der Wasserwelt: einziger Einstieg (`import('./worlds/wasser')`). Alles, was nur die Wasserwelt braucht,
// kommt von hier. W0 des Plans docs/games/wasserwelt.md (Platz und Schalter, #235): die Paketzeile im Bundle-Gate und
// die See-Probe für die Bildrate (mitwachsen-wasser-probe.ts, nur mit `?entwickler=wasser&probe=…`). W1 (Grundriss):
// Lage hinter dem Muscheltor, Sandweg vom Gang, Strand mit dem Bett am Pfahlhaus, See mit Bucht, Insel samt Sockel des
// Leuchtturms, Plankenbrücke, vier Stege und das Riff als Rand (mitwachsen-wasser.ts) samt Platzhaltern im Bild
// (view-2d.ts, view-3d.ts). W4 (Zuhause): Pfahlhaus, Tröge aus Treibholz, Kokospalmen und Seegras
// (mitwachsen-wasser-home-look.ts; Pflücken und Füttern im Kern, mitwachsen-chores.ts). Hinter dem Schalter
// `WASSER_LIVE` (src/data/games/mitwachsen-live.ts): Solange er aus ist, holt das Spiel dieses Paket nie von selbst (das
// Muscheltor hat keinen Schlüssel); nur der Entwickler-Schalter holt es (`/?entwickler=wasser`, mitwachsen-dev.ts).
// Nichts außerhalb dieses Ordners importiert statisch von hier (geprüft durch `npm run arch`): im Build
// `_astro/welt-wasser.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze (scripts/verify-bundles.ts).
// Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`): `_astro/welt-wasser-3d.<hash>.js`,
// ebenfalls mit eigener Grenze.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { probeOf } from './mitwachsen-wasser-probe';
import { viewWith } from './view-2d';
import { buildWasser, placeWasser } from './mitwachsen-wasser';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'wasser',
  gate: 'wasser',
  build: buildWasser,
  place: placeWasser,
  view: viewWith(probeOf(typeof location === 'undefined' ? '' : location.search)),
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
