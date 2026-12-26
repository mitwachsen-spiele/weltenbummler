// Welt-Paket der Eisgrotte (#255 X3, der Geheimort der Eis-Welt; Plan docs/games/eisgrotte.md): einziger Einstieg
// (`import('./worlds/eisgrotte')`). Eine Gegend in einer Gegend an der Stelle weit weg (`Region.far`): Das Tal der
// Eis-Welt meldet nur die Tür (`Kessel.doors`, der Spalt im Eisfall hinter dem Eis-Portal), dieses Paket baut die Zonen
// in den Platz `FAR_SLOTS.eisgrotte` (`inside`, mitwachsen-eisgrotte-bau.ts), nur mit dem Schalter `EISGROTTE_LIVE`
// (aus). Das Bett steht drinnen: die Iglu-Bettkammer gleich hinter dem Spalt (wie die Bettkammer der Pyramide). Kein
// Bedarf holt dieses Paket (die Gegend hat kein Tor); nur der Entwickler-Schalter `?entwickler=eis&innen=1` holt es samt
// dem Paket der Eis-Welt und weckt die Tür. Nichts außerhalb dieses Ordners importiert statisch von hier
// (`world-packs-load-lazily`), und es importiert nichts aus anderen Paketen (`world-packs-stay-apart`); das Neutrale liegt
// in mitwachsen-inside*.ts wie für die Pyramide und den Garten oben. Im Build `_astro/welt-eisgrotte.<hash>.js` und
// `_astro/welt-eisgrotte-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Schritt b (Tür und Zone 1): der Eisgang mit seinem Aussehen (über der Schulter und von oben, ohne Dunkel), die Regeln
// drinnen (Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Schneebett der Iglu-Bettkammer; alles neutral) und das erste
// Wesen: die Eiskrümel-Familie in der Krümel-Kammer (antworten mit einem kleinen Kreis, rollen nie auf Jonas zu).
// Seit Schritt c (#255 X3c) die Klingende Halle und der Stille Eissee mit ihren Wesen: der Silberfisch hinter seinem Fenster,
// die Fische unter dem Eis, die kleinsten Krümel im Kinderzimmer; dazu die Eiszapfen, die beim Daruntergehen klingen.
// Seit Schritt d (#255 X3d) der Flockensaal mit der Geschichte (acht Fenster freipusten, dann leuchtet die große Flocke,
// ein Polarlicht zieht; `withEisgrotteGeschichte`, Bild und Ton in -geschichte-look.ts), dem Geheimweg (die
// Schmelzwand zurück in die Iglu-Bettkammer, mit dem Wegweiser) und dem Andenken draußen (neutral `markKeepsake`: Der
// Eisfall schimmert türkis, worlds/eis/mitwachsen-eisgrotte-tuer-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Eisgrotte: Tür und Zone 1 (#255 X3b)“, „Eisgrotte: Zonen 2
// und 3 (#255 X3c)“ und „Eisgrotte: Zone 4 und die Geschichte (#255 X3d)“)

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
import { buildEisgrotte } from './mitwachsen-eisgrotte-bau';
import { EISGROTTE_LOOK } from './mitwachsen-eisgrotte-look';
import { EISGROTTE_WESEN } from './mitwachsen-eisgrotte-wesen';
import { eisgrotteWesenBodies, eisgrotteWesenScore } from './mitwachsen-eisgrotte-wesen-look';
import { withEisgrotteGeschichte } from './mitwachsen-eisgrotte-geschichte';
import { geschichteBodies, geschichteScore } from './mitwachsen-eisgrotte-geschichte-look';

/**
 * Die Ansicht von oben drinnen ohne 3D: die Felder aus den Teilen der Eisgrotte mit feinen Mustern (ohne Dunkel, die
 * Wände leuchten von selbst, mitwachsen-inside-2d.ts); die Wesen und seit Schritt d die Geschichte als Körper (in 2D
 * und 3D dieselben) und ihre Töne
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(EISGROTTE_LOOK),
  bodies: (state, world, at) => [...eisgrotteWesenBodies(state, world, at), ...geschichteBodies(state, world, at)],
  score: (e) => eisgrotteWesenScore(e) ?? geschichteScore(e),
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'eisgrotte',
  inside: (seed, slot, map) => buildEisgrotte(seed, slot, map),
  // die Regeln drinnen (neutral): Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Schneebett; Tiere warten draußen;
  // dazu die Wesen (antworten beim Hineinlaufen, rollen nie auf Jonas zu), seit Schritt d die Geschichte und die Schmelzwand
  rules: { bump: () => false, inside: withEisgrotteGeschichte(withBeings(INSIDE_RULES, EISGROTTE_WESEN)) },
  view,
  // die eigene Ansicht drinnen über der Schulter, erst mit der 3D-Ansicht: `_astro/welt-eisgrotte-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
