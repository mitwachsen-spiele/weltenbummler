// Welt-Paket des Lichternetzes (#255 X7, der Geheimort der Pilzwelt; Plan docs/games/lichternetz.md): einziger Einstieg
// (`import('./worlds/lichternetz')`). Eine Gegend in einer Gegend an der Stelle weit weg (`Region.far`): Die Pilzwelt
// meldet nur die Tür (`Kessel.doors`, die Hutklappe am Fuß des Weltenpilzes), dieses Paket baut die Zonen in den Platz
// `FAR_SLOTS.lichternetz` (`inside`, mitwachsen-lichternetz-bau.ts), nur mit dem Schalter `LICHTERNETZ_LIVE` (aus). Das
// Bett steht drinnen: das Moosnest in der Nische gleich hinter der Klappe (wie die Bettkammer der Pyramide). Kein Bedarf
// holt dieses Paket (die Gegend hat kein Tor); nur der Entwickler-Schalter `?entwickler=pilze&innen=1` holt es samt dem
// Paket der Pilzwelt und weckt die Tür. Nichts außerhalb dieses Ordners importiert statisch von hier
// (`world-packs-load-lazily`), und es importiert nichts aus anderen Paketen (`world-packs-stay-apart`); das Neutrale
// liegt in mitwachsen-inside*.ts wie für Pyramide, Garten oben, Eisgrotte, Glutküche, Wolkenschloss und Biberbau. Im
// Build `_astro/welt-lichternetz.<hash>.js` und `_astro/welt-lichternetz-3d.<hash>.js` mit eigener Grenze
// (scripts/verify-bundles.ts).
// Schritt b (Tür und Zone 1): die Fadengänge mit ihrem Aussehen (über der Schulter und von oben, dämmrig, nie dunkel um
// Jonas), die Regeln drinnen (Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Moosnest; alles neutral) und das erste
// Wesen: Glimmer, die Lichtperle, die vorausgeht (neutral `BeingKind.lead`) und wartet.
// Schritt c (Knollenkeller und Lamellensaal): je Zone ein Glimmer, die Knollos.
// Schritt d (Zone 4 mit der Geschichte): das Herz des Netzes mit dem großen Fadenknoten, der Schleierdame und der
// Sporenkammer; die drei Knoten wachen auf, wenn Jonas hineinläuft, ihre Fäden leuchten bis ins Herz, und mit dem
// dritten wacht das Herz (`withLichternetzGeschichte`, Bild und Ton in -geschichte-look.ts); der Fadenvorhang als
// Geheimweg mit dem Wegweiser; das Andenken draußen (neutral `markKeepsake`: der Ring aus Fäden um den Fuß des
// Weltenpilzes, worlds/pilze/mitwachsen-lichternetz-tuer-look.ts).
// Schritt e (Feinschliff): jede Zone ihr Licht (mitwachsen-lichternetz-licht.ts), von oben die leuchtenden Fäden mit
// Schein nur wie Perlen (die Figur bleibt auf ihnen zu sehen), die Liste aller Töne.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Lichternetz: Tür und Zone 1 (#255 X7b)“, „Lichternetz:
// Zonen 2 und 3 (#255 X7c)“, „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“ und „Lichternetz: Feinschliff
// (#255 X7e)“)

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
import { buildLichternetz } from './mitwachsen-lichternetz-bau';
import { withLichternetzGeschichte } from './mitwachsen-lichternetz-geschichte';
import { geschichteBodies, geschichteScore } from './mitwachsen-lichternetz-geschichte-look';
import { LICHTERNETZ_LOOK } from './mitwachsen-lichternetz-look';
import { LICHTERNETZ_WESEN } from './mitwachsen-lichternetz-wesen';
import { lichternetzWesenBodies, lichternetzWesenScore } from './mitwachsen-lichternetz-wesen-look';

/**
 * Die Ansicht von oben drinnen ohne 3D: die Felder aus den Teilen des Lichternetzes mit feinen Mustern und dem sanften
 * Dunkel (mitwachsen-inside-2d.ts); die Wesen als Körper (in 2D und 3D dieselben) und ihre Töne
 */
export const view: View2D = {
  decos: {},
  ground: () => null,
  inside: new InsideTop(LICHTERNETZ_LOOK),
  bodies: (state, world, at) => [...lichternetzWesenBodies(state, world, at), ...geschichteBodies(state, world, at)],
  score: (e) => lichternetzWesenScore(e) ?? geschichteScore(e),
};

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'lichternetz',
  inside: (seed, slot, map) => buildLichternetz(seed, slot, map),
  // die Regeln drinnen (neutral): Tür hinein und hinaus, Raus-Knopf, Mond-Knopf ins Moosnest; Tiere warten draußen;
  // zuerst der Fadenvorhang, dann die Wesen (Glimmer antwortet beim Hineinlaufen und geht voraus, kommt nie auf Jonas
  // zu); im Takt zuletzt die Geschichte (Knoten wecken, das Herz)
  rules: { bump: () => false, inside: withLichternetzGeschichte(withBeings(INSIDE_RULES, LICHTERNETZ_WESEN)) },
  view,
  // die eigene Ansicht drinnen über der Schulter, erst mit der 3D-Ansicht: `_astro/welt-lichternetz-3d.<hash>.js`
  view3d: () => import('./view-3d').then((m) => m.view3d),
};
