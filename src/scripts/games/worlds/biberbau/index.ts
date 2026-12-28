// Welt-Paket des Biberbaus (#255 X6, der Geheimort der Wald-Welt; Plan docs/games/biberbau.md): einziger Einstieg
// (`import('./worlds/biberbau')`). Eine Gegend in einer Gegend an der Stelle weit weg (`Region.far`): Die Wald-Welt
// meldet nur die Tür (`Kessel.doors`, der runde Eingang aus Stöcken am Ufer vor der Biberburg), dieses Paket baut die
// Zonen in den Platz `FAR_SLOTS.biberbau` (`inside`, mitwachsen-biberbau-bau.ts), nur mit dem Schalter `BIBERBAU_LIVE`
// (aus). Das Bett steht drinnen: das Blätterbett in der warmen Nische gleich hinter dem Eingang (wie die Bettkammer der
// Pyramide). Kein Bedarf holt dieses Paket (die Gegend hat kein Tor); nur der Entwickler-Schalter `?entwickler=wald&innen=1`
// holt es samt dem Paket der Wald-Welt und weckt die Tür. Nichts außerhalb dieses Ordners importiert statisch von hier
// (`world-packs-load-lazily`), und es importiert nichts aus anderen Paketen (`world-packs-stay-apart`); das Neutrale
// liegt in mitwachsen-inside*.ts wie für Pyramide, Garten oben, Eisgrotte, Glutküche und Wolkenschloss. Im Build
// `_astro/welt-biberbau.<hash>.js` und `_astro/welt-biberbau-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Schritt b (Tür und Zone 1): der Dammtunnel mit seinem Aussehen (über der Schulter und von oben, warm und dämmrig), die
// Regeln drinnen (Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Blätterbett; alles neutral) und das erste Wesen: die
// Moospuschel in der warmen Nische beim Blätterbett (drehen sich um, wenn Jonas vorbeigeht, und plustern sich, wenn er
// hineinläuft; sie bleiben an ihrem Platz).
// Schritt c (Vorrat und Werkstatt, Teichfenster-Gang): Moospuschel auf den Regalen, der große Biber, die Teichfische.
// Schritt d (Zone 4 mit der Geschichte): der Wohnkessel mit Blätternest, Biberkindern, Spielecke und Lichterkette, Moos
// und Stöckchen zum Tragen (`State.thing`, `BIBERBAU_THINGS`), die drei Löcher zum Stopfen, die Hintertür als Geheimweg
// mit dem Wegweiser (`withBiberbauGeschichte`, Bild und Ton in -geschichte-look.ts) und das Andenken draußen (neutral
// `markKeepsake`: die Lichterkette über dem runden Eingang, worlds/wald/mitwachsen-biberbau-tuer-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Tür und Zone 1 (#255 X6b)“, „Biberbau: Zonen 2 und 3
// (#255 X6c)“ und „Biberbau: Zone 4 und die Geschichte (#255 X6d)“)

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
import { buildBiberbau } from './mitwachsen-biberbau-bau';
import { withBiberbauGeschichte } from './mitwachsen-biberbau-geschichte';
import { geschichteBodies, geschichteScore } from './mitwachsen-biberbau-geschichte-look';
import { BIBERBAU_THINGS } from './mitwachsen-biberbau-hand';
import { BIBERBAU_LOOK } from './mitwachsen-biberbau-look';
import { BIBERBAU_WESEN } from './mitwachsen-biberbau-wesen';
import { biberbauWesenBodies, biberbauWesenScore } from './mitwachsen-biberbau-wesen-look';

/**
 * Die Ansicht von oben drinnen ohne 3D: die Felder aus den Teilen des Biberbaus mit feinen Mustern und dem sanften Dunkel
 * (mitwachsen-inside-2d.ts); die Wesen als Körper (in 2D und 3D dieselben) und ihre Töne
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(BIBERBAU_LOOK),
  bodies: (state, world, at) => [...biberbauWesenBodies(state, world, at), ...geschichteBodies(state, world, at)],
  score: (e) => biberbauWesenScore(e) ?? geschichteScore(e),
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'biberbau',
  inside: (seed, slot, map) => buildBiberbau(seed, slot, map),
  // die Regeln drinnen (neutral): Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Blätterbett; Tiere warten draußen;
  // zuerst Hintertür und Löcher, dann die Wesen (antworten beim Hineinlaufen, drehen sich beim Vorbeigehen um, kommen
  // nie auf Jonas zu); im Takt zuletzt die Geschichte (Moos und Stöckchen nehmen)
  rules: { bump: () => false, inside: withBiberbauGeschichte(withBeings(INSIDE_RULES, BIBERBAU_WESEN)) },
  view,
  // Moos und Stöckchen in der Hand (`State.thing`); der Kern trägt sie beim Ankommen ein
  things: BIBERBAU_THINGS,
  // die eigene Ansicht drinnen über der Schulter, erst mit der 3D-Ansicht: `_astro/welt-biberbau-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
