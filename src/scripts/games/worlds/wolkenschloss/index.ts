// Welt-Paket des Wolkenschlosses (#255 X5, der Geheimort der Wolkenwelt; Plan docs/games/wolkenschloss.md): einziger
// Einstieg (`import('./worlds/wolkenschloss')`). Eine Gegend in einer Gegend an der Stelle weit weg (`Region.far`): Die
// Wolkenwelt meldet nur die Tür (`Kessel.doors`, das Aufzug-Wölkchen am Rand der Kuschelwolke), dieses Paket baut die
// Zonen in den Platz `FAR_SLOTS.wolkenschloss` (`inside`, mitwachsen-wolkenschloss-bau.ts), nur mit dem Schalter
// `WOLKENSCHLOSS_LIVE` (aus). Kein Bedarf holt dieses Paket (die Gegend hat kein Tor); nur der Entwickler-Schalter
// `?entwickler=wolken&innen=1` holt es samt dem Paket der Wolkenwelt und weckt die Tür. Nichts außerhalb dieses Ordners
// importiert statisch von hier (`world-packs-load-lazily`), und es importiert nichts aus anderen Paketen
// (`world-packs-stay-apart`); das Neutrale liegt in mitwachsen-inside*.ts. Im Build `_astro/welt-wolkenschloss.<hash>.js`
// und `_astro/welt-wolkenschloss-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Schritt b (Tür und Zone 1): die Wolkenwege mit ihrem Aussehen (über der Schulter und von oben, hell, ohne Dunkel), die
// Regeln drinnen (Tür hinein und hinaus, Raus-Knopf, Mond-Knopf; alles neutral; bis Schritt c ohne Bett drinnen, der
// Mond-Knopf führt ins Wolkenbett draußen), der Sprung geradeaus über die zwei Lücken und die Pendel-Wölkchen für alle,
// die nicht springen mögen (`withSprung`), und das erste Wesen: das große Aufzug-Wölkchen an der Tür.
// Schritt c (Zonen 2 und 3): der Schlosshof mit dem Himmelbett im Gästezimmer (Mond-Knopf, Schlaf und Neustart dort) und
// die zwei Türme, Tor und Wendeltreppe offen; die Pusteln auf den Simsen (sie pusten sich in eine Form, wenn Jonas
// stehen bleibt, `withPusteln`), das kleine Aufzug-Wölkchen in der Torhalle, die Windharfe und das Sternbild.
// Schritt d (Zone 4 mit der Geschichte): der Glockensaal mit den vier Glocken, die Federn zum Tragen (`State.thing`,
// `WOLKENSCHLOSS_THINGS`), das Wolkenlied mit dem Regenbogen, das Federvögelchen, der Geheimweg durch die Kuschelwand
// mit dem Wegweiser (`withWolkenschlossGeschichte`, Bild und Ton in -geschichte-look.ts) und das Andenken draußen
// (neutral `markKeepsake`: der Regenbogen an der Kuschelwolke, worlds/wolken/mitwachsen-wolkenschloss-tuer-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Wolkenschloss: Tür und Zone 1 (#255 X5b)“, „Wolkenschloss:
// Zonen 2 und 3 (#255 X5c)“ und „Wolkenschloss: Zone 4 und die Geschichte (#255 X5d)“)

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
import { buildWolkenschloss } from './mitwachsen-wolkenschloss-bau';
import { withWolkenschlossGeschichte } from './mitwachsen-wolkenschloss-geschichte';
import { geschichteBodies, geschichteScore } from './mitwachsen-wolkenschloss-geschichte-look';
import { WOLKENSCHLOSS_THINGS } from './mitwachsen-wolkenschloss-hand';
import { WOLKENSCHLOSS_LOOK } from './mitwachsen-wolkenschloss-look';
import { withSprung } from './mitwachsen-wolkenschloss-sprung';
import { sprungBodies, sprungScore } from './mitwachsen-wolkenschloss-sprung-look';
import { WOLKENSCHLOSS_WESEN, withPusteln } from './mitwachsen-wolkenschloss-wesen';
import { wolkenschlossWesenBodies, wolkenschlossWesenScore } from './mitwachsen-wolkenschloss-wesen-look';

/**
 * Die Ansicht von oben drinnen ohne 3D: die Felder aus den Teilen des Wolkenschlosses mit feinen Mustern (ohne Dunkel,
 * mitwachsen-inside-2d.ts); die Wesen, der Sprung, die Pendel-Wölkchen und seit Schritt d die Geschichte als Körper (in
 * 2D und 3D dieselben) und ihre Töne
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(WOLKENSCHLOSS_LOOK),
  bodies: (state, world, at) => [
    ...wolkenschlossWesenBodies(state, world, at),
    ...sprungBodies(state, world, at),
    ...geschichteBodies(state, world, at),
  ],
  score: (e) => sprungScore(e) ?? wolkenschlossWesenScore(e) ?? geschichteScore(e),
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'wolkenschloss',
  inside: (seed, slot, map) => buildWolkenschloss(seed, slot, map),
  // die Regeln drinnen (neutral): Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Himmelbett; Tiere warten draußen;
  // zuerst der Sprung und das Pendel-Wölkchen, dann die Kuschelwand, dann die Wesen (antworten, kommen nie auf Jonas
  // zu), dazu die Pusteln; im Takt zuletzt die Geschichte
  rules: {
    bump: () => false,
    inside: withSprung(withWolkenschlossGeschichte(withPusteln(withBeings(INSIDE_RULES, WOLKENSCHLOSS_WESEN)))),
  },
  view,
  // die Federn in der Hand (`State.thing`); der Kern trägt sie beim Ankommen ein
  things: WOLKENSCHLOSS_THINGS,
  // die eigene Ansicht drinnen über der Schulter, erst mit der 3D-Ansicht: `_astro/welt-wolkenschloss-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
