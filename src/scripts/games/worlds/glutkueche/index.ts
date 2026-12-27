// Welt-Paket der Glutküche (#255 X4, der Geheimort der Lava-Welt; Plan docs/games/glutkueche.md): einziger Einstieg
// (`import('./worlds/glutkueche')`). Eine Gegend in einer Gegend an der Stelle weit weg (`Region.far`): Die Lava-Welt
// meldet nur die Tür (`Kessel.doors`, die Ofenklappe am Fuß des Kochtopfbergs mit den Platten über die Lava), dieses
// Paket baut die Zonen in den Platz `FAR_SLOTS.glutkueche` (`inside`, mitwachsen-glutkueche-bau.ts), nur mit dem
// Schalter `GLUTKUECHE_LIVE` (aus). Das Bett steht drinnen: Oma Glimms Ofenbett in der Gästestube gleich hinter der
// Ofenklappe (wie die Bettkammer der Pyramide). Kein Bedarf holt dieses Paket (die Gegend hat kein Tor); nur der
// Entwickler-Schalter `?entwickler=lava&innen=1` holt es samt dem Paket der Lava-Welt und weckt die Tür. Nichts außerhalb
// dieses Ordners importiert statisch von hier (`world-packs-load-lazily`), und es importiert nichts aus anderen Paketen
// (`world-packs-stay-apart`); das Neutrale liegt in mitwachsen-inside*.ts wie für Pyramide, Garten oben und Eisgrotte. Im
// Build `_astro/welt-glutkueche.<hash>.js` und `_astro/welt-glutkueche-3d.<hash>.js` mit eigener Grenze
// (scripts/verify-bundles.ts).
// Schritt b (Tür und Zone 1): der warme Gang mit seinem Aussehen (über der Schulter und von oben, ohne Dunkel), die Regeln
// drinnen (Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Ofenbett der Gästestube; alles neutral), das erste Wesen:
// die Fünkchen in der Gästestube (blinzeln und leuchten kurz heller, bleiben an ihrem Platz), und die Töpfe der
// Topf-Orgel, die klingen, wenn Jonas darunter geht.
// Seit Schritt c (#255 X4c) Backstube und Speisesaal mit ihren Wesen. Seit Schritt d (#255 X4d) die Küchenhalle mit der
// Geschichte (Zutaten holen und tragen, Kekse backen, kochen am goldenen Kochplatz, am Ende der große bunte Ring und die
// Lampen im Saal; `withGlutkuecheGeschichte`, Bild und Ton in -geschichte-look.ts), Oma Glimm und dem Blasebalg, dem
// Geheimweg (die Durchreiche zurück in den warmen Gang, mit dem Wegweiser) und dem Andenken draußen (neutral
// `markKeepsake`: der bunte Ring um den Kochtopfberg, worlds/lava/mitwachsen-glutkueche-tuer-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Glutküche: Tür und Zone 1 (#255 X4b)“, „Glutküche: Zonen 2 und 3
// (#255 X4c)“ und „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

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
import { buildGlutkueche } from './mitwachsen-glutkueche-bau';
import { GLUTKUECHE_LOOK } from './mitwachsen-glutkueche-look';
import { GLUTKUECHE_WESEN } from './mitwachsen-glutkueche-wesen';
import { glutkuecheWesenBodies, glutkuecheWesenScore } from './mitwachsen-glutkueche-wesen-look';
import { withGlutkuecheGeschichte } from './mitwachsen-glutkueche-geschichte';
import { GLUTKUECHE_THINGS } from './mitwachsen-glutkueche-hand';
import { geschichteBodies, geschichteScore, glutkuecheFinds } from './mitwachsen-glutkueche-geschichte-look';

/**
 * Die Ansicht von oben drinnen ohne 3D: die Felder aus den Teilen der Glutküche mit feinen Mustern (ohne Dunkel, es ist
 * warm erleuchtet, mitwachsen-inside-2d.ts); die Wesen und seit Schritt d die Geschichte als Körper (in 2D und 3D
 * dieselben), ihre Töne und die Kekse im Album
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(GLUTKUECHE_LOOK),
  bodies: (state, world, at) => [...glutkuecheWesenBodies(state, world, at), ...geschichteBodies(state, world, at)],
  score: (e) => glutkuecheWesenScore(e) ?? geschichteScore(e),
  finds: glutkuecheFinds,
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'glutkueche',
  inside: (seed, slot, map) => buildGlutkueche(seed, slot, map),
  // die Regeln drinnen (neutral): Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Ofenbett; Tiere warten draußen;
  // dazu die Wesen (antworten beim Hineinlaufen oder Darunter-Gehen, kommen nie auf Jonas zu), seit Schritt d die
  // Geschichte und die Durchreiche
  rules: { bump: () => false, inside: withGlutkuecheGeschichte(withBeings(INSIDE_RULES, GLUTKUECHE_WESEN)) },
  view,
  // die Zutaten in der Hand (`State.thing`); der Kern trägt sie beim Ankommen ein
  things: GLUTKUECHE_THINGS,
  // die eigene Ansicht drinnen über der Schulter, erst mit der 3D-Ansicht: `_astro/welt-glutkueche-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
