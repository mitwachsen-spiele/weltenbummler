// Welt-Paket des Pilzwalds: einziger Einstieg (`import('./worlds/pilze')`). Alles, was nur der Pilzwald braucht, kommt
// von hier. PZ0 des Plans docs/games/pilzwelt.md (Platz und Schalter, #298): die Paketzeile im Bundle-Gate und die
// Pilz-Probe für die Bildrate (mitwachsen-pilze-probe.ts, nur mit `?entwickler=pilze&probe=…`). PZ1 (Grundriss): Lage
// hinter dem Pilztor, Erdpfad vom Gang, Vorplatz mit dem Pilzbett, Hauptweg, Ringweg, Stiel des Weltenpilzes, Tauteich,
// die Plätze der späteren Lieferungen und der Pilzwall als Rand (mitwachsen-pilze.ts) samt Platzhaltern im Bild
// (view-2d.ts, view-3d.ts). PZ2 (Rand Pilzwall): Riesenpilze Stiel an Stiel mit der Moosbank davor, Höhe und Hutfarbe
// beim Bau (mitwachsen-pilzwall.ts), Bild in 2D und 3D (mitwachsen-pilzwall-look.ts). PZ3 (Zuhause): Schirmpilz über
// dem Pilzbett, Tröge aus hohlen Pilzhüten und Erdbeerbüsche (Bau in mitwachsen-pilze.ts, Bild in
// mitwachsen-pilze-home-look.ts; Pflücken und Füttern im Kern, mitwachsen-chores.ts). PZ4 (Pilze und Füllung): Riesenpilze
// in drei Farben und kleine Pilze auf dem Moos (mitwachsen-pilze-riesen.ts), die Hüte durchsichtig über der Figur
// (mitwachsen-pilze-riesen-look.ts). PZ6 (Tiere): die acht Arten, ihre Modelle (fein, die Grundform als Umriss,
// src/data/games/worlds/pilze/mitwachsen-pilze-models.ts), Lieblingsorte (`spawnsOf` im Bau) und ihre Begegnung
// (`MEET_SIGHTS`, mitwachsen-pilze-tiere.ts). PZ5 (Weltenpilz): Rampe aus Erdpfad und begehbarer Hut im Grundriss
// (`weltenpilzAt`, mitwachsen-pilze.ts), die Kante, an der man nicht hinabfällt (`rules.bump`, mitwachsen-weltenpilz.ts),
// und sein Bild mit den acht matten Flecken (mitwachsen-weltenpilz-look.ts). PZ7 (Orte, die antworten): Hüpfhüte,
// Pustepilze, Tanzkreis, Tauteich, Krötenstein, Glitzerspur und sprießende Pilze (mitwachsen-pilze-orte*.ts). PZ8
// (Hutrutsche): vom Hut des Weltenpilzes ins Moospolster (`rules.more`, mitwachsen-hutrutsche*.ts; Fahrregeln aus dem
// Paket der Fahrzeuge); das Blatt lockt bis zur ersten Fahrt (`haltSight`). PZ10 (Schnirkel und Blattwägelchen): das
// Pendel zwischen dem Halt neben dem Pilzbett und dem am Portalstein des Pilzwalds auf der Lichtung (`rules.vehicle`,
// mitwachsen-schnirkel.ts und mitwachsen-schnirkel-fahrt.ts; Bild und Ton in mitwachsen-schnirkel-look.ts), sobald das
// Pilztor offen ist, vom ersten Besuch an; nur an Land. Sie lockt bis zur ersten Fahrt (`haltSight`); ihre Fahrt der
// Öffnung von jedem Bett kommt mit PZ11. Hinter dem Schalter `PILZ_LIVE`
// (src/data/games/mitwachsen-live.ts): Solange er aus ist, holt das Spiel dieses Paket nie von selbst (das Pilztor hat
// keinen Schlüssel); nur der Entwickler-Schalter holt es (`/?entwickler=pilze`, mitwachsen-dev.ts). Nichts außerhalb
// dieses Ordners importiert statisch von hier (geprüft durch `npm run arch`): im Build `_astro/welt-pilze.<hash>.js`
// (Name aus astro.config.mjs), gemessen mit eigener Grenze (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt
// erst, wenn die 3D-Ansicht ihn will (`view3d`): `_astro/welt-pilze-3d.<hash>.js`, ebenfalls mit eigener Grenze.
// Muster: das Paket der Wasserwelt in W0 (#235).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { PILZE_FINE_MODELS, PILZE_MODELS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze-models';
import { probeOf } from './mitwachsen-pilze-probe';
import { MEET_SIGHTS } from './mitwachsen-pilze-tiere';
import { viewWith } from './view-2d';
import { buildPilze, placePilze } from './mitwachsen-pilze';
import { kanteBump } from './mitwachsen-weltenpilz';
import { ORTE_RULES, ORTE_SIGHTS, orteBump } from './mitwachsen-pilze-orte';
import { hutrutsche } from './mitwachsen-hutrutsche';
import { schnirkel } from './mitwachsen-schnirkel-fahrt';
import { karussell } from './mitwachsen-karussell';
import { haltSight } from '../../mitwachsen-ride-kit';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'pilze',
  gate: 'pilze',
  build: buildPilze,
  place: placePilze,
  // am Rand des Huts und der Rampe des Weltenpilzes fällt niemand hinab: stehen bleiben, sanft anstoßen (PZ5);
  // Pustepilze und Glockenpilze antworten auf Dagegenlaufen und Antippen, alle anderen Orte nach jedem Schritt (PZ7);
  // die Hutrutsche vom Hut ins Moospolster (PZ8); Schnirkel, das Pendel zur Lichtung (PZ10); das Pilzkarussell im
  // Tanzkreis, das sich am Ort dreht (PZ9)
  rules: {
    bump: (...a) => orteBump(...a) || kanteBump(...a),
    herald: ORTE_RULES,
    vehicle: schnirkel,
    more: [hutrutsche, karussell],
  },
  // Glitzi führt zu jeder Art, bis ein Tier von ihr getroffen ist (PZ6), zu den Orten, die antworten (PZ7), zum Blatt
  // der Hutrutsche (PZ8), zu Schnirkel (PZ10) und zum Sitz am Halt des Karussells (PZ9), je bis zur ersten Fahrt
  sights: [...MEET_SIGHTS, ...ORTE_SIGHTS, haltSight(hutrutsche), haltSight(schnirkel), haltSight(karussell)],
  view: viewWith(probeOf(typeof location === 'undefined' ? '' : location.search)),
  view3d: () => import('./view-3d').then((m) => m.view3d),
  models: PILZE_FINE_MODELS, // die acht Arten fein (PZ6)
  outlines: PILZE_MODELS, // Grundform: Umriss von „Noch nicht“ und der Leiste
};
