// Welt-Paket der Wasserwelt: einziger Einstieg (`import('./worlds/wasser')`). Alles, was nur die Wasserwelt braucht,
// kommt von hier. W0 des Plans docs/games/wasserwelt.md (Platz und Schalter, #235): die Paketzeile im Bundle-Gate und
// die See-Probe für die Bildrate (mitwachsen-wasser-probe.ts, nur mit `?entwickler=wasser&probe=…`). W1 (Grundriss):
// Lage hinter dem Muscheltor, Sandweg vom Gang, Strand mit dem Bett am Pfahlhaus, See mit Bucht, Insel samt Sockel des
// Leuchtturms, Plankenbrücke, vier Stege und das Riff als Rand (mitwachsen-wasser.ts) samt Platzhaltern im Bild
// (view-2d.ts, view-3d.ts). W4 (Zuhause): Pfahlhaus, Tröge aus Treibholz, Kokospalmen und Seegras
// (mitwachsen-wasser-home-look.ts; Pflücken und Füttern im Kern, mitwachsen-chores.ts). W5 (Tiere): die acht Arten,
// ihre Modelle (fein, die Grundform als Umriss), Lieblingsorte der sechs Arten an Land (`spawnsOf` im Bau) und ihre
// Begegnung (`MEET_SIGHTS`, mitwachsen-wasser-tiere.ts), die Schwimmer an festen Stellen im See, getroffen vom Ufer, von
// Steg und Brücke (`SWIM_RULES`, `SWIM_SIGHTS`, mitwachsen-wasser-schwimmer.ts; vom Boot über `swimPass`, vorbereitet für
// das Glasbodenboot). W7 (Muschelrutsche): eine rosa Muschelschale gleitet auf einer Spirale aus Muschelplatten um den
// Rutschfelsen ins begehbare Planschbecken (`rules.more`, mitwachsen-wasser-rutsche.ts; Fahrregeln aus dem Paket der
// Fahrzeuge, Bild und Ton in mitwachsen-wasser-rutsche-look.ts); die Schale lockt bis zur ersten Fahrt (`haltSight`).
// W8 (Glasbodenboot): eine Schleife mit drei Halten an den Stegenden um den Möwenfelsen (`rules.more`,
// mitwachsen-wasser-boot.ts; Fahrart „Schleife mit Halten“ aus dem Paket der Fahrzeuge), mit dem Fenster unter Wasser
// (Bild und Ton in mitwachsen-wasser-boot-look.ts); es lockt bis zur ersten Fahrt (`haltSight`).
// W10b (Muschelboot): das Pendel zwischen dem Halt am Strand neben dem Pfahlhaus und dem am Portalstein der Wasserwelt
// auf der Lichtung (`rules.vehicle`, mitwachsen-muschelboot.ts und mitwachsen-muschelboot-fahrt.ts; Bild und Ton in
// mitwachsen-muschelboot-look.ts), sobald das Muscheltor offen ist, vom ersten Besuch an; nur an Land. Es lockt bis zur
// ersten Fahrt (`haltSight`). Seine Fahrt der Öffnung von jedem Bett (mitwachsen-muschelboot-tor.ts) baut W11 ein.
// W6 (Orte, die antworten): Leuchtturm (Antippen, `rules.bump`), Wasserfall mit dem Weg hinter dem Vorhang,
// Fischschwarm am Ende des langen Stegs, Gezeitenbecken, Schilf mit Lagune und die Flaschenpost (nach jedem Schritt,
// `rules.herald`, mitwachsen-wasser-orte.ts; Bau mitwachsen-wasser-orte-place.ts; Bild und Ton
// mitwachsen-wasser-orte-look.ts und mitwachsen-wasser-orte-bild.ts); Glitzi führt hin (`ORTE_SIGHTS`), auch zu
// Kokospalmen und Seegras.
// W11 (Öffnen): die Otter als Bote (`rules.herald`, mitwachsen-otter.ts: fällig beim Einschlafen nach allen Arten der
// Wüste, nachts die rosa Muschel auf der Decke, morgens das Muschelboot mit drei Ottern am selben Bett); das Muschelboot
// fährt vom Bett bis vor das Muscheltor (mitwachsen-muschelboot-fahrt.ts), dort tritt das Kind auf vier Wellensteine,
// die Wasserwand sinkt, und das Tor geht auf (`rules.ritual`, mitwachsen-wasser-ritual.ts); Glitzi führt zum Boot am
// Bett (`torSight`), am nächsten Spieltag wachen die Otter auf (`dawn`); ihr Umriss in „Noch nicht“ (`outlines`).
// #336 R3a (Tretboot „Plitsch“): die erste Ausnahme von „gelenkt wird nie“, das Kind lenkt es selbst auf dem Westteil des
// Sees (`rules.herald`, mitwachsen-tretboot.ts; Bild mitwachsen-tretboot-look.ts); Glitzi führt hin bis zur ersten
// Fahrt (`TRET_SIGHT`). Seit R3b mit Pelikankopf, Glitzi auf dem Kopf, Seerosenfeld, Klippe, Seekühen und Delfinen aus
// der Nähe (mitwachsen-tretboot-see.ts); die Seerosen schließen am Abend und sind am Morgen eines neuen Spieltags
// wieder Knospen (`dawn`).
// Hinter dem Schalter
// `WASSER_LIVE` (src/data/games/mitwachsen-live.ts), seit W12 an: Das Spiel holt dieses Paket, sobald die Otter kommen
// können (`wasserWanted`) oder das Muscheltor eine Rolle spielt; bis W11 holte es nur der Entwickler-Schalter
// (`/?entwickler=wasser`, mitwachsen-dev.ts).
// Nichts außerhalb dieses Ordners importiert statisch von hier (geprüft durch `npm run arch`): im Build
// `_astro/welt-wasser.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze (scripts/verify-bundles.ts).
// Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`): `_astro/welt-wasser-3d.<hash>.js`,
// ebenfalls mit eigener Grenze.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { WASSER_FINE_MODELS, WASSER_MODELS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser-models';
import { probeOf } from './mitwachsen-wasser-probe';
import { SWIM_RULES, SWIM_SIGHTS } from './mitwachsen-wasser-schwimmer';
import { MEET_SIGHTS } from './mitwachsen-wasser-tiere';
import { viewWith } from './view-2d';
import { buildWasser, placeWasser } from './mitwachsen-wasser';
import { muschelrutsche } from './mitwachsen-wasser-rutsche';
import { glasboot } from './mitwachsen-wasser-boot';
import { haltSight } from '../../mitwachsen-ride-kit';
import { muschelboot, notDuringTor, torSight } from './mitwachsen-muschelboot-fahrt';
import { OTTER_RULES } from './mitwachsen-otter';
import { RITUAL } from './mitwachsen-wasser-ritual';
import { dawnWasser } from '../../mitwachsen-otter-save';
import { OTTER_FINE, OTTER_UP } from '../../../../data/games/worlds/wasser/mitwachsen-otter-model';
import { ORTE_RULES, ORTE_SIGHTS, orteBump } from './mitwachsen-wasser-orte';
import { TRET_SIGHT, tretMeet, tretStep } from './mitwachsen-tretboot';
import { dawnRoses } from './mitwachsen-tretboot-see';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'wasser',
  gate: 'wasser',
  build: buildWasser,
  place: placeWasser,
  // der Leuchtturm antwortet auf Antippen und Dagegenlaufen (W6); nach jedem Schritt die Schwimmer im See, getroffen
  // vom Ufer, von Steg und Brücke (W5; sie brauchen die Welt, die `bump` nicht kennt), und die Orte, die antworten (W6);
  // die Muschelrutsche (W7) und das Glasbodenboot (W8); das Muschelboot, das Pendel zur Lichtung (W10b); die Otter und
  // die vier Wellensteine am Muscheltor (W11)
  rules: {
    bump: orteBump,
    herald: {
      step: (...a) => {
        tretStep(a[0], a[1], a[2], a[3]); // das Tretboot fährt (#336 R3a), vor den Treffen am Ufer
        SWIM_RULES.step(...a);
        ORTE_RULES.step(...a);
        OTTER_RULES.step(...a);
      },
      // im Tretboot gehört jeder Pfeil dem Boot (#336 R3a), deshalb zuerst
      meet: (...a) => tretMeet(...a) || SWIM_RULES.meet(...a) || ORTE_RULES.meet(...a) || OTTER_RULES.meet(...a),
    },
    ritual: RITUAL,
    vehicle: muschelboot,
    more: [muschelrutsche, glasboot],
  },
  // Glitzi führt zu jeder Art an Land, bis ein Tier von ihr getroffen ist, und zu den Schwimmern ans Ufer (W5), zu den
  // Orten, die antworten (W6), zur Schale der Muschelrutsche (W7), zum Glasbodenboot (W8) und zum Muschelboot (W10b), je
  // bis zur ersten Fahrt; während der Öffnung zuerst zum Muschelboot am Bett (W11)
  sights: [
    torSight(muschelboot),
    ...MEET_SIGHTS,
    ...SWIM_SIGHTS,
    ...ORTE_SIGHTS,
    haltSight(muschelrutsche),
    haltSight(glasboot),
    notDuringTor(haltSight(muschelboot)),
    TRET_SIGHT, // zum Tretboot am Steg, bis es einmal gefahren ist (#336 R3a)
  ],
  view: viewWith(probeOf(typeof location === 'undefined' ? '' : location.search)),
  view3d: () => import('./view-3d').then((m) => m.view3d),
  // am nächsten echten Spieltag wachen die Otter im Muschelboot auf (W11), die Seerosen sind wieder Knospen (#336 R3b)
  dawn: (packs) => dawnRoses(dawnWasser(packs)),
  models: { ...WASSER_FINE_MODELS, otter: OTTER_FINE }, // die acht Arten fein (W5), die Otter (W11)
  outlines: { ...WASSER_MODELS, otter: OTTER_UP }, // Grundform: Umriss von „Noch nicht“ und der Leiste
};
