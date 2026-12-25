// Welt-Paket der Wolkenwelt: einziger Einstieg (`import('./worlds/wolken')`). Alles, was nur die Wolkenwelt braucht,
// kommt von hier: die Wolkeninseln hinter dem Wolkentor (Lage, Himmel, Inseln mit Wolkenwulst, Regenbogenbrücken,
// Zuhause auf der Kuschelwolke mit Wolkenbett, Wolkentrog, Wolkenschale, Regenbogendach, Gieß-Wölkchen und dem
// Klangstein `wolkenbett`; Hüpfwolke und Blütenwolke mit den Brücken B und C, Regenbogenbüsche, Wohnorte der Tiere je
// Insel, freigehaltene Schleife der Glitzerblase; mitwachsen-wolken.ts), die Zeichenteile der 2D-Ansicht (view-2d.ts)
// und die Modelle der ersten vier Arten (Wolkenalpaka, Flamingo, Ara, Einhornfohlen). Lieferungen 1 und 2 des Plans
// docs/games/wolkenwelt.md (Grundriss, erster Teil der Welt); dazu seit Lieferung 3 Glitzi, der Glitzerdrache, als Bote
// (`rules.herald`, mitwachsen-drache.ts: kommt nach dem Schlafen, wenn alle Arten getroffen sind, folgt zu Fuß) samt
// Glitzerfeuer am Wolkentor (`rules.ritual`, mitwachsen-glitzer.ts) und Modell (`DRACHE_MODEL`); seit Lieferung 4 Glitzi
// als Fahrzeug (`rules.vehicle`, mitwachsen-flight.ts: erster Flug vom Bett zum Wolkentor, danach das Pendel zur
// Ankunftswolke), der Klangstein des Tors und das Portal der Wolkenwelt; seit #33 bleibt Glitzi nach dem Glitzerfeuer als
// Begleiter in allen Welten (`solos`: ohne Sattel); seit Lieferung 5 (#25) der zweite Teil der Welt: Regenbogenberg und
// Sternwolke mit den Brücken D und E (seit dem Umbau U5 #49 nur D), die Trage-Wölkchen (`rules.more`, mitwachsen-ferry.ts) und die vier neuen Arten
// samt „Neue Freunde sind da“ (mitwachsen-freunde.ts); seit #34 die Brückenschalter: blasse Brücken, die ihr Schalter
// anschaltet, danach klingt jeder Farbstreifen (`rules.bump`, mitwachsen-bruecken.ts); seit #35 Wolkenschafe bauen und
// Sternchen 1–9 (mitwachsen-schafe.ts); seit #26 die Spielorte: Trampolin, Regenbogenrutsche (`rules.more`),
// Glitzerbrunnen, Sternenteich und Pusteblumen (mitwachsen-spielorte.ts) und die Festfahrt (mitwachsen-flight.ts); seit #27
// die Glitzerblase, die Rundfahrt der Wolkenwelt, mit Zahlensteinen (`rules.more`, mitwachsen-blase.ts). Hinter dem Schalter `WOLKEN_LIVE` (src/data/games/mitwachsen-live.ts):
// Solange er aus ist, holt das Spiel dieses Paket nie von selbst und baut es nicht ein; nur der Entwickler-Schalter
// holt es (`/?entwickler=wolken`, mitwachsen-dev.ts). Nichts außerhalb dieses Ordners importiert statisch von hier
// (geprüft durch `npm run arch`): im Build `_astro/welt-wolken.<hash>.js` (Name aus astro.config.mjs), gemessen mit
// eigener Grenze (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will
// (`view3d`): `_astro/welt-wolken-3d.<hash>.js`, ebenfalls mit eigener Grenze.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { buildWolken, placeWolken } from './mitwachsen-wolken';
import { BRIDGE_SIGHTS, bridgeBump } from './mitwachsen-bruecken';
import { FLOCK_SIGHTS, flockBump } from './mitwachsen-schafe';
import { PLAY_SIGHTS, playBump, slide } from './mitwachsen-spielorte';
import { STONES_SIGHT, blase, blaseBump } from './mitwachsen-blase';
import { DRACHE_RULES, GLITZI_SIGHT } from './mitwachsen-drache';
import { drache } from './mitwachsen-flight';
import { haltSight } from '../../mitwachsen-ride-kit';
import { FERRIES } from './mitwachsen-ferry';
import { FRIENDS_SIGHT } from './mitwachsen-freunde';
import { GLITTER } from './mitwachsen-glitzer';
import { wakeRides } from '../../mitwachsen-ride-save';
import {
  DRACHE_BARE,
  DRACHE_FINE,
  DRACHE_MODEL,
  FLAP,
  dracheFly,
} from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import { view } from './view-2d';
import { WOLKEN_FINE_MODELS, WOLKEN_MODELS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken-models';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'wolken',
  gate: 'wolken',
  build: buildWolken,
  place: placeWolken,
  // Glitzi, der Bote (mitwachsen-drache.ts), sein Glitzerfeuer am Wolkentor (mitwachsen-glitzer.ts) und Glitzi als
  // Fahrzeug: erster Flug vom Bett zum Wolkentor, danach das Pendel (mitwachsen-flight.ts; Fahrregeln aus dem Paket der
  // Fahrzeuge), dazu die zwei Trage-Wölkchen auf die Sternwolke (mitwachsen-ferry.ts); Hineinlaufen in einen
  // Brückenschalter, Betreten einer angeschalteten Brücke (mitwachsen-bruecken.ts), Hineinlaufen in einen Wolkenhaufen,
  // Betreten eines Sternchens (mitwachsen-schafe.ts), Trampolin, Glitzerbrunnen, Sternenteich, Pusteblume und die
  // Regenbogenrutsche (mitwachsen-spielorte.ts); die Glitzerblase und ihre Zahlensteine (mitwachsen-blase.ts)
  rules: {
    // zuerst wählt `blaseBump` am Zahlenstein die Runden (nie ein Halt)
    bump: (...a) => blaseBump(...a) || bridgeBump(...a) || flockBump(...a) || playBump(...a),
    herald: DRACHE_RULES,
    ritual: GLITTER,
    vehicle: drache,
    more: [...FERRIES, slide, blase],
  },
  // Glitzi lockt, solange er fällig am Bett schläft (bis er geweckt ist), sein Sattel bis zum ersten Flug, die Halte der
  // Trage-Wölkchen bis zur ersten Fahrt, die neuen Freunde am Brückenkopf von D, bis eines von ihnen getroffen ist; die
  // Brückenschalter (B, C, D), bis ihre Brücke an ist (B zuerst); die Wolkenhaufen, bis einer wächst, die Sternchen, bis eines
  // klingt (auf der Sternwolke); die Rutsche bis zur ersten Fahrt, Trampolin, Pusteblumen, Brunnen und Teich (auf der
  // Sternwolke) bis zum ersten Mal; die Glitzerblase bis zur ersten Fahrt, danach ihre Zahlensteine, bis einer betreten ist
  sights: [
    GLITZI_SIGHT,
    haltSight(drache),
    ...FERRIES.map(haltSight),
    FRIENDS_SIGHT,
    ...BRIDGE_SIGHTS,
    ...FLOCK_SIGHTS,
    haltSight(slide),
    ...PLAY_SIGHTS,
    haltSight(blase),
    STONES_SIGHT,
  ],
  dawn: wakeRides, // am nächsten echten Spieltag wacht Glitzi auf, wenn er am Abend schlafend kam
  view,
  view3d: () => import('./view-3d').then((m) => m.view3d),
  models: { ...WOLKEN_FINE_MODELS, drache: DRACHE_FINE }, // fein (Fell, Federn, Mähne als Haar, leuchtendes Hörnchen)
  outlines: { ...WOLKEN_MODELS, drache: DRACHE_MODEL }, // Grundform ohne Feinteile: Umriss von „Noch nicht“ und der Leiste
  solos: { drache: DRACHE_BARE }, // Glitzi als Begleiter ohne Sattel (#33)
  flaps: { drache: FLAP.map(dracheFly) }, // sein Flügelschlag: Drinnen fliegt er so vor der Figur her (#234 P10)
};
