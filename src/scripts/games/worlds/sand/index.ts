// Welt-Paket der Wüstenwelt „Sandwelt“: einziger Einstieg (`import('./worlds/sand')`). Alles, was nur die Wüste braucht,
// kommt von hier. Aufgabe 0 des Plans docs/games/wuestenwelt.md (Schalter, Raum und Messung, #217): die Paketzeile im
// Bundle-Gate und die Bildraten-Probe der Sturmglocke (mitwachsen-sand-probe.ts, nur mit `?entwickler=sand&probe=sturm`).
// Aufgabe 2 (Grundriss): Lage hinter dem Sandtor, Sandspur vom Gang, die Wüste mit Oase, Ringweg, Dünen, Orten,
// Pyramiden-Vorplatz und Pyramide (Fußfelder fest, Türnische frei), Sandberge als Rand und das Zeltbett als Platzhalter
// des Zuhauses (mitwachsen-sand.ts) samt Platzhaltern im Bild (view-2d.ts). Aufgabe 2b: die Sandberge als runde Dünen
// mit Sandfahnen (mitwachsen-sand-berg.ts, mitwachsen-sand-berg-look.ts). Hinter dem Schalter `SAND_LIVE`
// (src/data/games/mitwachsen-live.ts): Solange er aus ist,
// holt das Spiel dieses Paket nie von selbst (das Sandtor hat keinen Schlüssel); nur der Entwickler-Schalter holt es
// (`/?entwickler=sand`, mitwachsen-dev.ts). Nichts außerhalb dieses Ordners importiert statisch von hier (geprüft durch
// `npm run arch`): im Build `_astro/welt-sand.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze
// (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`):
// `_astro/welt-sand-3d.<hash>.js`, ebenfalls mit eigener Grenze. Aufgabe 3 (Zuhause): die Oase ums Zeltbett. Aufgabe 4
// (Tiere): die acht Arten mit Modellen (`models`, `outlines`; das Chamäleon in seinen Farbtönen, `tints`),
// Lieblingsorten (`spawnsOf` im Bau) und Begegnung (`MEET_SIGHTS`, mitwachsen-sand-tiere.ts); ihr leiser Ruf in view-2d.ts.
// Aufgabe 5 (Orte, die antworten): Klangkrüge, singende Düne, Kakteengarten, Sandsteinfelsen, Sandburg, Erdmännchenbau,
// Dünen, Feuerschalen, schlafende Tür, Halte der Dattelbahn und die Oase antworten beim Hineinlaufen oder Antippen
// (`rules.bump`, mitwachsen-sand-orte.ts), der Bau, wenn die Figur nah kommt (`rules.herald`); Glitzi führt hin
// (`ORTE_SIGHTS`, auch zu Brunnen, Palmen und Kakteen der Oase). Bild und Ton in mitwachsen-sand-orte-look.ts und
// mitwachsen-sand-orte-bild.ts.
// Aufgabe 6 (Dünenrutsche): eine Palmblatt-Schale gleitet vom Gipfel der großen Düne in zwei weiten Bögen ins Sandkissen
// (`rules.more`, mitwachsen-sand-rutsche.ts; Fahrregeln aus dem Paket der Fahrzeuge, Bild und Ton in
// mitwachsen-sand-rutsche-look.ts); die Schale lockt bis zur ersten Fahrt (`haltSight`).
// Aufgabe 8 (Dattelbahn): die Rundfahrt mit drei Halten auf dem Bohlengleis (`rules.more`, mitwachsen-dattelbahn.ts; die
// Fahrart „Schleife mit Halten“ aus dem Paket der Fahrzeuge, Bild, Gleis und Ton in mitwachsen-dattelbahn-look.ts); ihr
// Halt lockt bis zur ersten Fahrt (`haltSight`).
// Aufgabe 9 (Sandsegler): das Pendel zwischen dem Halt in der Oase und dem am Portalstein der Wüste auf der Lichtung
// (`rules.vehicle`, mitwachsen-segler.ts; Bild und Ton in mitwachsen-segler-look.ts), sobald das Sandtor offen ist, vom
// ersten Besuch an; sein Halt lockt bis zur ersten Fahrt (`haltSight`).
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
import { buildSand, placeSand } from './mitwachsen-sand';
import { MEET_SIGHTS } from './mitwachsen-sand-tiere';
import { ORTE_RULES, ORTE_SIGHTS, orteBump } from './mitwachsen-sand-orte';
import { duenenrutsche } from './mitwachsen-sand-rutsche';
import { dattelbahn } from './mitwachsen-dattelbahn';
import { segler } from './mitwachsen-segler';
import { haltSight } from '../../mitwachsen-ride-kit';
import {
  CHAMAELEON_TINTS,
  SAND_FINE_MODELS,
  SAND_MODELS,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-models';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight> = {
  id: 'sand',
  gate: 'sand',
  build: buildSand,
  place: placeSand,
  // Orte, die antworten (Aufgabe 5): Hineinlaufen und Antippen, der Erdmännchenbau, wenn die Figur nah kommt; die
  // Dünenrutsche (Aufgabe 6) und die Dattelbahn (Aufgabe 8); der Sandsegler, das Pendel zur Lichtung (Aufgabe 9)
  rules: { bump: orteBump, herald: ORTE_RULES, vehicle: segler, more: [duenenrutsche, dattelbahn] },
  // Glitzi führt zu jeder der acht Arten, bis ein Tier von ihr getroffen ist (Aufgabe 4), zu den Orten (Aufgabe 5) und
  // zur Schale der Dünenrutsche (Aufgabe 6), zur Dattelbahn (Aufgabe 8) und zum Sandsegler (Aufgabe 9), je bis zur
  // ersten Fahrt
  sights: [...MEET_SIGHTS, ...ORTE_SIGHTS, haltSight(duenenrutsche), haltSight(dattelbahn), haltSight(segler)],
  view: viewWith(probeOf(typeof location === 'undefined' ? '' : location.search)),
  view3d: () => import('./view-3d').then((m) => m.view3d),
  models: SAND_FINE_MODELS, // die acht Arten fein (Fell, Federn, glatte Haut)
  outlines: SAND_MODELS, // Grundform: Umriss von „Noch nicht“ und der Leiste
  tints: { chamaeleon: CHAMAELEON_TINTS }, // das Chamäleon wechselt langsam die Farbe
};
