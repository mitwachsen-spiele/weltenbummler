// Welt-Paket der Wald-Welt „Der Baumwald“: einziger Einstieg (`import('./worlds/wald')`). Alles, was nur die Wald-Welt
// braucht, kommt von hier. Aufgabe 1 des Plans docs/games/waldwelt.md (Gegend, Grundriss und Bäume, #147): Lage hinter
// dem Tor im Spechtbaum, Waldweg vom Gang, runder Waldkessel mit Riesenbaum auf dem Hügel, Wurzeln und Wurzelbogen,
// Ringweg, Bach mit Trittsteinen und Biberdamm, Biberteich, Baumgruppen, Tannendickicht als Rand und das Zuhause im
// hohlen Baumfuß (mitwachsen-wald.ts) samt Zeichenteilen (view-2d.ts). Hinter dem Schalter `WALD_LIVE`
// (src/data/games/mitwachsen-live.ts): Solange er aus ist, holt das Spiel dieses Paket nie von selbst (das Tor im
// Spechtbaum hat noch keinen Schlüssel) und baut es nicht ein; nur der Entwickler-Schalter holt es
// (`/?entwickler=wald`, mitwachsen-dev.ts). Nichts außerhalb dieses Ordners importiert statisch von hier (geprüft durch
// `npm run arch`): im Build `_astro/welt-wald.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze
// (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`):
// `_astro/welt-wald-3d.<hash>.js`, ebenfalls mit eigener Grenze. Aufgabe 4: die acht Tierarten mit Modellen (`models`,
// `outlines`), Lieblingsorten (`spawnsOf` im Bau), den jungen Spechten in ihren Löchern im Riesenbaum (`roosts`,
// Sitzplätze `placeHoles`) und Begegnung (`MEET_SIGHTS`, mitwachsen-wald-tiere.ts); Biberburg und Weidenstumpf im
// Grundriss, Eicheln im Futtertrog, wenn ein Eichelhäher auf der Wiese wohnt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { SPECHT_PEEK, WALD_FINE_MODELS, WALD_MODELS } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import { buildWald, placeWald } from './mitwachsen-wald';
import { MEET_SIGHTS } from './mitwachsen-wald-tiere';
import { view } from './view-2d';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight> = {
  id: 'wald',
  gate: 'wald',
  build: buildWald,
  place: placeWald,
  // Glitzi führt zu jeder der acht Arten, bis ein Tier von ihr getroffen ist (Aufgabe 4)
  sights: [...MEET_SIGHTS],
  view,
  view3d: () => import('./view-3d').then((m) => m.view3d),
  models: WALD_FINE_MODELS, // die acht Arten fein (Fell, Federn, Holz)
  outlines: WALD_MODELS, // Grundform: Umriss von „Noch nicht“ und der Leiste
  roosts: { jungspecht: SPECHT_PEEK }, // die jungen Spechte schauen aus ihren Löchern im Riesenbaum
};
