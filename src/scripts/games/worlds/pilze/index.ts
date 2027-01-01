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
// Pilztor offen ist, vom ersten Besuch an; nur an Land. Sie lockt bis zur ersten Fahrt (`haltSight`). PZ11 (Öffnen):
// Schnirkel als Bote (`rules.herald`, mitwachsen-schnirkel-bote.ts: fällig beim Einschlafen nach allen Arten der
// Wasserwelt, nachts die kleine Schnecke auf der Decke, morgens Schnirkel mit dem Blattwägelchen am selben Bett); sie
// gleitet vom Bett bis vor das Pilztor (mitwachsen-schnirkel-tor.ts, mitwachsen-schnirkel-fahrt.ts), dort tritt das Kind
// auf den blauen Pilzhut, sie rollt mit den Fühlern die Ranken auf, und das Tor geht auf (`rules.ritual`,
// mitwachsen-pilz-ritual.ts); Glitzi führt zu ihr am Bett (`torSight`), am nächsten Spieltag kommt sie wieder aus dem
// Haus (`dawn`); ihr Umriss in „Noch nicht“ (`outlines`). PZ12 (Tag, Abend, Nacht): Dunst und Tau am Morgen, sanfter
// Nieselregen (die Wetterreihe im Kern; die Tiere laufen unter die großen Hüte), das Glimmen der Hüte am Abend, ihr
// Leuchten und die Sporen in der Nacht (mitwachsen-pilze-licht*.ts), die Hütchen klappen den Hut tief (`curls`). PZ13
// (Das Besondere): der Rückblick auf dem Weltenpilz, das Fest der Boten auf der Lichtung, die Wimpelkette über dem Bett
// und die Reise-Geschichte am Gute-Nacht-Stein (`rules.herald`, mitwachsen-pilze-fest*.ts). #352 F5 (Schneckenbahn):
// Schnirkel zieht das Blattwägelchen auf einer Moosbahn einmal rund mit vier Halten, Pilzbett, Weltenpilz, Tauteich und
// Tanzkreis (`rules.more`, mitwachsen-schneckenbahn*.ts; die Fahrart „Schleife mit Halten“ aus dem Paket der
// Fahrzeuge, Bild und Ton in mitwachsen-schneckenbahn-look.ts); sie lockt bis zur ersten Fahrt (`haltSight`). Hinter dem Schalter `PILZ_LIVE`
// (src/data/games/mitwachsen-live.ts, seit #298 PZ15 an): Solange er aus ist (oder die Welt keinen Platz hat), holt das Spiel dieses Paket nie von selbst (das Pilztor hat
// keinen Schlüssel); mit ihm, sobald Schnirkel kommen kann (`pilzeWanted`) oder das Pilztor eine Rolle spielt; der
// Entwickler-Schalter holt es immer (`/?entwickler=pilze`, mitwachsen-dev.ts). Nichts außerhalb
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
import {
  HUETCHEN_TIEF,
  PILZE_FINE_MODELS,
  PILZE_MODELS,
} from '../../../../data/games/worlds/pilze/mitwachsen-pilze-models';
import { probeOf } from './mitwachsen-pilze-probe';
import { MEET_SIGHTS } from './mitwachsen-pilze-tiere';
import { viewWith } from './view-2d';
import { buildPilze, placePilze } from './mitwachsen-pilze';
import { kanteBump } from './mitwachsen-weltenpilz';
import { ORTE_RULES, ORTE_SIGHTS, orteBump } from './mitwachsen-pilze-orte';
import { hutrutsche } from './mitwachsen-hutrutsche';
import { notDuringTor, schnirkel, torSight } from './mitwachsen-schnirkel-fahrt';
import { BOTE_RULES } from './mitwachsen-schnirkel-bote';
import { RITUAL } from './mitwachsen-pilz-ritual';
import { dawnPilze } from '../../mitwachsen-schnirkel-save';
import { SCHNIRKEL_UP } from '../../../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
import { einstiegSight, karussell } from './mitwachsen-karussell';
import { schirmchen } from './mitwachsen-schirmchen';
import { haltSight } from '../../mitwachsen-ride-kit';
import { FEST_RULES, RUECKBLICK_SIGHT } from './mitwachsen-pilze-fest';
import { schneckenbahn } from './mitwachsen-schneckenbahn';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'pilze',
  gate: 'pilze',
  build: buildPilze,
  place: placePilze,
  // am Rand des Huts und der Rampe des Weltenpilzes fällt niemand hinab: stehen bleiben, sanft anstoßen (PZ5);
  // Pustepilze und Glockenpilze antworten auf Dagegenlaufen und Antippen, alle anderen Orte nach jedem Schritt (PZ7);
  // die Hutrutsche vom Hut ins Moospolster (PZ8); Schnirkel, das Pendel zur Lichtung (PZ10); das Pilzkarussell im
  // Tanzkreis, das sich am Ort dreht (PZ9); Schnirkel als Bote und das Ritual am blauen Pilzhut (PZ11); das Besondere:
  // Rückblick auf dem Weltenpilz, Fest auf der Lichtung, Wimpelkette und Reise-Geschichte (PZ13); die Schneckenbahn
  // einmal rund durch den Pilzwald mit vier Halten (#352 F5); der Schirmchenflug vom großen Pustepilz auf den Hut des
  // Weltenpilzes und zurück (#352 F6)
  rules: {
    bump: (...a) => orteBump(...a) || kanteBump(...a),
    herald: {
      step: (...a) => {
        ORTE_RULES.step(...a);
        BOTE_RULES.step(...a);
        FEST_RULES.step(...a);
      },
      meet: (...a) => ORTE_RULES.meet(...a) || BOTE_RULES.meet(...a),
    },
    ritual: RITUAL,
    vehicle: schnirkel,
    more: [hutrutsche, karussell, schneckenbahn, schirmchen],
  },
  // Glitzi führt zu jeder Art, bis ein Tier von ihr getroffen ist (PZ6), zu den Orten, die antworten (PZ7), zum Blatt
  // der Hutrutsche (PZ8), zu Schnirkel (PZ10) und zum Einstieg des Karussells
  // (PZ9, seit #352 F2 auf den Trittpilz vor dem Sitz am Halt) und zum Schirmchen (#352 F6), je bis zur ersten Fahrt;
  // während der Öffnung zuerst zu Schnirkel am Bett (PZ11); an den Fuß der Rampe des Weltenpilzes bis zum Rückblick (PZ13);
  // zum Sitz der Schneckenbahn am Pilzbett bis zur ersten Fahrt (#352 F5). Die Reihe hier zählt nicht: Glitzi führt vom
  // Bett nach hinten (`goalsOf`), und der Sitz der Schneckenbahn liegt näher am Bett als Schnirkels Halt am Vorplatz
  sights: [
    torSight(schnirkel),
    ...MEET_SIGHTS,
    ...ORTE_SIGHTS,
    haltSight(hutrutsche),
    notDuringTor(haltSight(schnirkel)),
    einstiegSight,
    haltSight(schneckenbahn),
    haltSight(schirmchen),
    RUECKBLICK_SIGHT,
  ],
  view: viewWith(probeOf(typeof location === 'undefined' ? '' : location.search)),
  view3d: () => import('./view-3d').then((m) => m.view3d),
  dawn: dawnPilze, // am nächsten echten Spieltag kommt Schnirkel wieder aus dem Haus (PZ11)
  models: { ...PILZE_FINE_MODELS, schnirkel: SCHNIRKEL_UP }, // die acht Arten fein (PZ6), Schnirkel (PZ11)
  outlines: { ...PILZE_MODELS, schnirkel: SCHNIRKEL_UP }, // Grundform: Umriss von „Noch nicht“ und der Leiste
  curls: { huetchen: HUETCHEN_TIEF }, // am Abend und im Schlaf klappen die Hütchen den Hut tief (PZ12)
};
