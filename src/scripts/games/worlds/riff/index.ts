// Welt-Paket Riff (#255 X2, Schritt b „Tür und Zone 1“): der geheime Ort der Wasserwelt, tief unter dem See. Hinein geht
// es über den Tauchsteg am Pfahlhaus (die Tür draußen baut das Paket der Wasserwelt, worlds/wasser/mitwachsen-riff-tuer.ts),
// drinnen liegt das Riff an der Stelle weit weg (`FAR_SLOTS.riff`). Seit Schritt b: das Flachriff (Zone 1) mit seinem
// Aussehen und den Lichterfischen, Raus-Knopf und Mond-Knopf ins Pfahlhaus draußen (kein Bett drinnen). Tiere gibt es
// drinnen nicht (`herd` 0), der Begleiter Glitzi leuchtet mit (neutral). Alles hinter dem Schalter `RIFF_LIVE` (aus),
// der Entwickler-Schalter `?entwickler=wasser&innen=1` zeigt es vorab.
// Plan: docs/games/riff.md. Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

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
import { buildRiff } from './mitwachsen-riff-bau';
import { RIFF_LOOK } from './mitwachsen-riff-look';
import { RIFF_WESEN } from './mitwachsen-riff-wesen';
import { riffWesenBodies, riffWesenScore } from './mitwachsen-riff-wesen-look';

/**
 * Die Ansicht von oben drinnen ohne 3D: die Felder aus den Teilen des Riffs mit feinen Mustern und dem schwachen, blauen
 * Dunkel (mitwachsen-inside-2d.ts); die Wesen als Körper (in 2D und 3D dieselben) und ihre Töne
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(RIFF_LOOK),
  bodies: (state, world, at) => riffWesenBodies(state, world, at),
  score: (e) => riffWesenScore(e),
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'riff',
  inside: (seed, slot, map) => buildRiff(seed, slot, map),
  // die Regeln drinnen (neutral): Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Pfahlhaus draußen; Tiere warten
  // draußen; dazu die Wesen (die Lichterfische leuchten heller, wenn Jonas bei ihnen stillsteht, kommen nie zu ihm)
  rules: { bump: () => false, inside: withBeings(INSIDE_RULES, RIFF_WESEN) },
  view,
  // die eigene Ansicht drinnen über der Schulter, erst mit der 3D-Ansicht: `_astro/welt-riff-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
