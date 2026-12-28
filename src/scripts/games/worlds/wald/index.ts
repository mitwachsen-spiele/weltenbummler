// Welt-Paket der Wald-Welt „Der Baumwald“: einziger Einstieg (`import('./worlds/wald')`). Alles, was nur die Wald-Welt
// braucht, kommt von hier. Aufgabe 1 des Plans docs/games/waldwelt.md (Gegend, Grundriss und Bäume, #147): Lage hinter
// dem Tor im Spechtbaum, Waldweg vom Gang, runder Waldkessel mit Riesenbaum auf dem Hügel, Wurzeln und Wurzelbogen,
// Ringweg, Bach mit Trittsteinen und Biberdamm, Biberteich, Baumgruppen, Tannendickicht als Rand und das Zuhause im
// hohlen Baumfuß (mitwachsen-wald.ts) samt Zeichenteilen (view-2d.ts). Hinter dem Schalter `WALD_LIVE`
// (src/data/games/mitwachsen-live.ts), seit Aufgabe 12 an: Das Spiel holt dieses Paket, sobald der alte Specht kommen
// kann (`waldWanted`) oder das Tor im Spechtbaum eine Rolle spielt; bis dahin holte es nur der Entwickler-Schalter
// (`/?entwickler=wald`, mitwachsen-dev.ts). Nichts außerhalb dieses Ordners importiert statisch von hier (geprüft durch
// `npm run arch`): im Build `_astro/welt-wald.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze
// (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`):
// `_astro/welt-wald-3d.<hash>.js`, ebenfalls mit eigener Grenze. Aufgabe 4: die acht Tierarten mit Modellen (`models`,
// `outlines`), Lieblingsorten (`spawnsOf` im Bau), den jungen Spechten in ihren Löchern im Riesenbaum (`roosts`,
// Sitzplätze `placeHoles`) und Begegnung (`MEET_SIGHTS`, mitwachsen-wald-tiere.ts); Biberburg und Weidenstumpf im
// Grundriss, Eicheln im Futtertrog, wenn ein Eichelhäher auf der Wiese wohnt. Aufgabe 5: die Orte, die antworten
// (mitwachsen-wald-orte.ts: Wurzelbogen, Rindenschiffchen, Laubhaufen, Klanghölzer, Zahlenpfad; `rules.bump`, die
// Schiffchen landen im Schritt `rules.herald`; Glitzi führt hin, `ORTE_SIGHTS`), Beerenhecken und Biberteich nach den
// gebauten Handgriffen; die Wurzeln des Riesenbaums sind begehbar, Stamm und Krone niedrig. Aufgabe 6: die
// Eichelgondel, die Rundfahrt über die Wipfel mit Baumscheiben (`rules.more`, mitwachsen-gondel.ts; Bild und Ton in
// mitwachsen-gondel-look.ts; ihre Fahrregeln bringt das Paket der Fahrzeuge), vom ersten Besuch an da, Station und
// Baumscheiben locken, bis sie gebraucht sind (`haltSight`, `STONES_SIGHT`). Aufgabe 7: der Traktor, das Pendel
// zwischen Waldbett und Lichtung (`rules.vehicle`, mitwachsen-traktor.ts; Bild und Ton in mitwachsen-traktor-look.ts),
// vom ersten Besuch an da, sein Halt lockt bis zur ersten Fahrt. Aufgabe 8: Wetter, Abend und Gute Nacht im Bild
// (mitwachsen-wald-wetter.ts, mitwachsen-wald-wetter-look.ts; die Wetterreihe steht im Kern), das Rehkitz liegt am Abend
// im Farn (`curls`), die Eichelgondel fährt zur Bettzeit nur ihre Runde zu Ende. Aufgabe 9 (Öffnung): der alte Specht
// als Bote (`rules.herald`, mitwachsen-specht.ts: fällig beim Einschlafen, wenn alle Arten samt Wolken und Lava
// getroffen sind; nachts das goldene Blatt), morgens wartet der Traktor mit ihm am Bett und fährt das Kind über die
// Baumscheibe bis ans Waldbett (mitwachsen-traktor-tor.ts), dort klopft er das Tor auf (`rules.ritual`,
// mitwachsen-ritual.ts); Glitzi führt zum Traktor am Bett (`torSight`), am nächsten Spieltag wacht der Specht auf
// (`dawn`); sein Umriss in „Noch nicht“ (`outlines`). Bild und Ton in mitwachsen-specht-look.ts. Das Spiel holt dieses
// Paket schon vor dem Tor, sobald der Specht kommen kann (`waldWanted`, nur mit dem Schalter). Aufgabe 10: der Klangstein
// an der Ankunft (`WALD.gateStone`, im Grundriss) erzählt die Geschichte „Am offenen Spechtbaum“. Alle Töne des Pakets
// stehen in einer Liste im Plan (Aufgabe 11, geprüft durch mitwachsen-wald-toene.test.ts). #161 Aufgabe B1: der
// Riesenbaum als flaches, breites, grünes Blätterdach (mitwachsen-wald-baum-look.ts), kein Zoom der Kamera mehr. #161
// Aufgabe B3: der Seilzug (`rules.more`, mitwachsen-seilzug.ts; Bild und Ton in mitwachsen-seilzug-look.ts), ein Korb am
// Seil vor dem Stamm hinauf auf die flache Krone, oben läuft man herum; vom ersten Besuch an da, sein Halt lockt bis zur
// ersten Fahrt. #168 Aufgabe C4: die Baumrutsche (`rules.more`, mitwachsen-rutsche.ts; Bild und Ton in
// mitwachsen-rutsche-look.ts), der zweite Weg von der Krone hinunter, vom ersten Besuch an da; sie steht vor dem Seilzug,
// damit oben ein Schritt auf ihr Startbrett ihr gehört.
// #255 X6e: die Damm-Aufgabe am Biberteich, die Bedingung für den Eingang zum Biberbau (mitwachsen-damm.ts; Bild und
// Ton in mitwachsen-damm-look.ts): Stöcke vom Haufen am Ufer in die vier Lücken des Damms, nur mit `BIBERBAU_LIVE`.
// Ihre Regeln brauchen den ganzen Zustand (das Bündel in der Hand, `State.thing`): Sie hängen am Haken
// `rules.inside` (nur der Takt), das Bündel kommt mit `things`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import {
  REH_LIES,
  SPECHT_PEEK,
  WALD_FINE_MODELS,
  WALD_MODELS,
} from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import { buildWald, placeWald } from './mitwachsen-wald';
import { MEET_SIGHTS } from './mitwachsen-wald-tiere';
import { ORTE_RULES, ORTE_SIGHTS, orteBump } from './mitwachsen-wald-orte';
import { view } from './view-2d';
import { haltSight } from '../../mitwachsen-ride-kit';
import { STONES_SIGHT, gondelBump, krone } from './mitwachsen-gondel';
import { traktor } from './mitwachsen-traktor';
import { seilzug } from './mitwachsen-seilzug';
import { baumrutsche } from './mitwachsen-rutsche';
import { notDuringTor, torSight } from './mitwachsen-traktor-tor';
import { SPECHT_RULES } from './mitwachsen-specht';
import { RITUAL } from './mitwachsen-ritual';
import { dawnWald } from '../../mitwachsen-specht-save';
import { DAMM_RULES, DAMM_SIGHT, DAMM_THINGS } from './mitwachsen-damm';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'wald',
  gate: 'wald',
  build: buildWald,
  place: placeWald,
  // Orte, die antworten (Aufgabe 5): Hineinlaufen, und die Rindenschiffchen landen, wenn das Kind am Biberteich ist;
  // die Baumscheiben der Eichelgondel und die Gondel selbst (Aufgabe 6)
  rules: {
    bump: (s, c, x, y, events, move) => orteBump(s, c, x, y, events, move) || gondelBump(s, c, x, y, events, move),
    // die Schiffchen der Orte (Aufgabe 5) und der alte Specht, der Bote (Aufgabe 9)
    herald: {
      step: (...a) => {
        ORTE_RULES.step(...a);
        SPECHT_RULES.step(...a);
      },
      meet: (...a) => ORTE_RULES.meet(...a) || SPECHT_RULES.meet(...a),
    },
    ritual: RITUAL, // der Specht klopft das Tor im Spechtbaum auf (Aufgabe 9)
    vehicle: traktor, // das Pendel zur Lichtung (Aufgabe 7), morgens die Fahrt der Öffnung vom Bett (Aufgabe 9)
    // die Eichelgondel (Aufgabe 6), die Baumrutsche von der Krone (#168 Aufgabe C4; vor dem Seilzug: Oben gehört ihr ein
    // Schritt auf ihr Startbrett, jeder andere dem Seilzug) und der Seilzug auf die Krone (#161 Aufgabe B3)
    more: [krone, baumrutsche, seilzug],
    // die Damm-Aufgabe am Biberteich (#255 X6e): je Takt Stöcke nehmen und Lücken schließen, nur mit `BIBERBAU_LIVE`
    inside: DAMM_RULES,
  },
  // das Bündel Stöcke in der Hand (#255 X6e, `State.thing`); der Kern trägt es beim Ankommen ein
  things: DAMM_THINGS,
  // Glitzi führt zu jeder der acht Arten, bis ein Tier von ihr getroffen ist (Aufgabe 4), zu jedem Ort (Aufgabe 5), zur
  // Station der Eichelgondel bis zur ersten Fahrt und zu ihren Baumscheiben (Aufgabe 6), zum Traktor bis zur ersten Fahrt
  // (Aufgabe 7)
  // (Aufgabe 7); beim Ereignis der Öffnung zuerst zum Traktor am Bett (Aufgabe 9)
  sights: [
    torSight(traktor),
    ...MEET_SIGHTS,
    ...ORTE_SIGHTS,
    haltSight(krone),
    STONES_SIGHT,
    haltSight(seilzug), // der Korb des Seilzugs bis zur ersten Fahrt (#161 Aufgabe B3)
    haltSight(baumrutsche), // die Matte auf dem Startbrett der Baumrutsche bis zur ersten Fahrt, nur oben (#168 Aufgabe C4)
    notDuringTor(haltSight(traktor)),
    DAMM_SIGHT, // zum Stöckehaufen und zu den offenen Lücken des Damms (#255 X6e), nur mit `BIBERBAU_LIVE`
  ],
  dawn: dawnWald, // am nächsten echten Spieltag wacht der alte Specht auf, wenn er zur Bettzeit schlafend kam
  view,
  view3d: () => import('./view-3d').then((m) => m.view3d),
  // die acht Arten fein (Fell, Federn, Holz), der alte Specht wie die jungen (seine Größe aus `Species.scale`)
  models: { ...WALD_FINE_MODELS, specht: WALD_FINE_MODELS.jungspecht },
  outlines: { ...WALD_MODELS, specht: WALD_MODELS.jungspecht }, // Grundform: Umriss von „Noch nicht“ und der Leiste
  roosts: { jungspecht: SPECHT_PEEK }, // die jungen Spechte schauen aus ihren Löchern im Riesenbaum
  curls: { rehkitz: REH_LIES }, // das Rehkitz liegt am Abend und im Schlaf im Farn (Aufgabe 8)
};
