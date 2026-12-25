// Welt-Paket der Wüstenwelt „Sandwelt“: einziger Einstieg (`import('./worlds/sand')`). Alles, was nur die Wüste braucht,
// kommt von hier. Aufgabe 0 des Plans docs/games/wuestenwelt.md (Schalter, Raum und Messung, #217): die Paketzeile im
// Bundle-Gate (die Bildraten-Probe der Sturmglocke ersetzt seit Aufgabe 11 die echte Glocke).
// Aufgabe 2 (Grundriss): Lage hinter dem Sandtor, Sandspur vom Gang, die Wüste mit Oase, Ringweg, Dünen, Orten,
// Pyramiden-Vorplatz und Pyramide (Fußfelder fest, Türnische frei), Sandberge als Rand und das Zeltbett als Platzhalter
// des Zuhauses (mitwachsen-sand.ts) samt Platzhaltern im Bild (view-2d.ts). Aufgabe 2b: die Sandberge als runde Dünen
// mit Sandfahnen (mitwachsen-sand-berg.ts, mitwachsen-sand-berg-look.ts). Schalter `SAND_LIVE`
// (src/data/games/mitwachsen-live.ts), seit Aufgabe 14 an: Das Spiel holt dieses Paket, sobald die Erdmännchen kommen
// können (`sandWanted`) oder das Sandtor eine Rolle spielt; bis dahin holte es nur der Entwickler-Schalter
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
// Aufgabe 10 (Öffnen): die Erdmännchen als Bote (`rules.herald`, mitwachsen-erdmaennchen.ts: fällig beim Einschlafen,
// wenn alle Arten samt Wald getroffen sind; nachts die Sandrose), morgens graben sie neben dem Bett den Sandsegler aus,
// er fährt das Kind bis vor den Sandsteinbogen (mitwachsen-segler-fahrt.ts, Weg `seglerTor`), dort gießt es Wasser für
// das Kamel in die Mulde, und das Tor geht auf (`rules.ritual`, mitwachsen-sand-ritual.ts); Glitzi führt zum Segler am
// Bett (`torSight`), am nächsten Spieltag wachen die Erdmännchen auf (`dawn`); ihr Umriss in „Noch nicht“ (`outlines`).
// Bild und Ton in mitwachsen-erdmaennchen-look.ts. Das Spiel holt dieses Paket schon vor dem Tor, sobald die Erdmännchen
// kommen können (`sandWanted`, nur mit dem Schalter).
// Aufgabe 11 (Pyramide außen, Stufe 1): die große Pyramide, sechs Feuerschalen, die Glitzi anpustet (`rules.bump`,
// mitwachsen-sand-fackeln.ts, gespeichert in `packs.sand.fackeln`), die Sturmglocke, die mit der sechsten Flamme für
// immer abzieht, und die schlafende Tür; Glitzi führt zur nächsten kalten Schale (`FACKEL_SIGHT`). Bild und Ton in
// mitwachsen-sand-pyramide-look.ts, mitwachsen-sand-feuer-look.ts und mitwachsen-sand-sturm-look.ts.
// Aufgabe 11b (Buddelstellen, Wunsch von Jonas): Läuft die Figur auf eine der sechs Stellen mit weichem, gewelltem
// Sand, buddelt sie mit den Händen, und ein Fund kommt heraus ins Album (`rules.bump`, `rules.herald`,
// mitwachsen-sand-buddel.ts, gespeichert in `packs.sand.buddel` und `packs.sand.funde`); am nächsten Spieltag wieder.
// Glitzi führt zur nächsten Stelle, deren Fund noch fehlt (`BUDDEL_SIGHT`). Bild und Ton in mitwachsen-sand-buddel-look.ts.
// Aufgabe 12 (Wetter, Abend, Sternenhimmel, Gute Nacht): der sanfte Sandwind (Reihe `sand` im Kern, stumm, kein
// Schutzsuchen), Abendrot, das leuchtende Zelt, der klare Sternenhimmel, die gute Nacht im Zeltbett mit dem Windhauch;
// der Fennek rollt sich im Schlaf ein (`curls`). Bild und Ton in mitwachsen-sand-wetter-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { view } from './view-2d';
import { buildSand, placeSand } from './mitwachsen-sand';
import { MEET_SIGHTS } from './mitwachsen-sand-tiere';
import { ORTE_RULES, ORTE_SIGHTS, orteBump } from './mitwachsen-sand-orte';
import { duenenrutsche } from './mitwachsen-sand-rutsche';
import { dattelbahn } from './mitwachsen-dattelbahn';
import { notDuringTor, segler, torSight } from './mitwachsen-segler-fahrt';
import { ERD_RULES } from './mitwachsen-erdmaennchen';
import { RITUAL } from './mitwachsen-sand-ritual';
import { FACKEL_SIGHT, doorStage, fackelBump } from './mitwachsen-sand-fackeln';
import { BUDDEL_RULES, BUDDEL_SIGHT, buddelBump, buddelHold } from './mitwachsen-sand-buddel';
import { dawnSand } from '../../mitwachsen-erdmaennchen-save';
import { ERD_FINE, ERD_UP } from '../../../../data/games/worlds/sand/mitwachsen-erdmaennchen-model';
import { haltSight } from '../../mitwachsen-ride-kit';
import {
  CHAMAELEON_TINTS,
  FENNEK_CURLED,
  SAND_FINE_MODELS,
  SAND_MODELS,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-models';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'sand',
  gate: 'sand',
  // die Tür der Pyramide ist wach, wenn `doorStage` es sagt (#234 P5: hinein nur dann, Stufe und Schalter inklusive)
  build: (...a) => {
    const k = buildSand(...a);
    return k.inside ? { ...k, inside: { ...k.inside, open: (p, age) => doorStage(p, age) === 'wach' } } : k;
  },
  place: placeSand,
  // Orte, die antworten (Aufgabe 5): Hineinlaufen und Antippen, der Erdmännchenbau, wenn die Figur nah kommt; die
  // Dünenrutsche (Aufgabe 6) und die Dattelbahn (Aufgabe 8); der Sandsegler, das Pendel zur Lichtung (Aufgabe 9)
  // der Erdmännchenbau und die Erdmännchen, der Bote (Aufgabe 10); das Ritual am Sandsteinbogen (Aufgabe 10)
  rules: {
    // erst Feuerschalen, Sturm und Tür (Aufgabe 11), dann die Buddelstellen (Aufgabe 11b), dann die Orte
    bump: (...a) => fackelBump(...a) || buddelBump(...a) || orteBump(...a),
    herald: {
      step: (...a) => {
        ORTE_RULES.step(...a);
        ERD_RULES.step(...a);
        BUDDEL_RULES.step(...a); // der Fund kommt aus dem Loch (Aufgabe 11b)
      },
      meet: (...a) => ORTE_RULES.meet(...a) || ERD_RULES.meet(...a),
      hold: buddelHold, // beim Buddeln bleibt die Figur stehen (Aufgabe 11b)
    },
    ritual: RITUAL,
    vehicle: segler,
    more: [duenenrutsche, dattelbahn],
  },
  // Glitzi führt zu jeder der acht Arten, bis ein Tier von ihr getroffen ist (Aufgabe 4), zu den Orten (Aufgabe 5) und
  // zur Schale der Dünenrutsche (Aufgabe 6), zur Dattelbahn (Aufgabe 8) und zum Sandsegler (Aufgabe 9), je bis zur
  // ersten Fahrt; beim Ereignis der Öffnung zuerst zum Segler am Bett (Aufgabe 10)
  sights: [
    torSight(segler),
    ...MEET_SIGHTS,
    ...ORTE_SIGHTS,
    FACKEL_SIGHT, // die nächste kalte Feuerschale, bis alle sechs brennen (Aufgabe 11)
    BUDDEL_SIGHT, // die nächste Buddelstelle, deren Fund noch nicht im Album ist (Aufgabe 11b)
    haltSight(duenenrutsche),
    haltSight(dattelbahn),
    notDuringTor(haltSight(segler)),
  ],
  dawn: dawnSand, // am nächsten echten Spieltag wachen die Erdmännchen auf, das Kamel liegt nicht mehr am Wasserloch
  view,
  view3d: () => import('./view-3d').then((m) => m.view3d),
  // die acht Arten fein (Fell, Federn, glatte Haut), die Erdmännchen aufrecht (Aufgabe 10)
  models: { ...SAND_FINE_MODELS, erdmaennchen: ERD_FINE },
  outlines: { ...SAND_MODELS, erdmaennchen: ERD_UP }, // Grundform: Umriss von „Noch nicht“ und der Leiste
  tints: { chamaeleon: CHAMAELEON_TINTS }, // das Chamäleon wechselt langsam die Farbe
  curls: { fennek: FENNEK_CURLED }, // der Fennek rollt sich zur guten Nacht ein (Aufgabe 12)
};
