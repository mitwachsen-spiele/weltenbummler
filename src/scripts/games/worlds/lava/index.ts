// Welt-Paket der Lava-Welt: einziger Einstieg (`import('./worlds/lava')`). Alles, was nur die Lava-Welt braucht, kommt
// von hier. Aufgabe 1 des Plans docs/games/lavawelt.md (Grundriss, #96): Lage hinter dem Lavator, Bucht, Dampftal mit
// Zuhause (seit Aufgabe 2: Kachelofen-Bett, Kürbisbeet und Futterkrippe, Warmquelle und Steinschale, Säulendach,
// Klangstein am Bett, Pünktchens warmer Stein; Aussehen in mitwachsen-lava-home-look.ts), Glutsee mit Muschelinsel, Glutfluss mit Glutpfütze, Krustensaum, Terrassenberg,
// Säulenfeld, drei Basaltbrücken mit Geländer, freigehaltener Ring des Stapftopfs, Plätze für Drehkran und Glutballon
// (mitwachsen-lava.ts) und die Zeichenteile (view-2d.ts). Aufgabe 4 (Lavarand und Brücken): Glutsteine am Brückenkopf,
// die die Laternen des Geländers anschalten, Steinxylophon auf den Platten (`rules.bump`) und die Glutsteine als
// Sehenswürdigkeiten, zu denen Glitzi führt (mitwachsen-lava-bruecken.ts). Aufgabe 5: Pünktchen, der Salamander, als Bote
// (`rules.herald`, mitwachsen-puenktchen.ts: fällig beim Einschlafen, wenn alle Arten samt Wolken getroffen sind; seit
// Aufgabe 14 steht morgens der Glutballon neben dem Bett und fliegt zum Vorfeld, mitwachsen-ballon-tor.ts, dort wartet
// er, klopft, legt die Plattenreihe und hüpft voraus) samt der Glutkaskade am Lavator (`rules.ritual`,
// mitwachsen-glut.ts), Modell (`PUNKT_FINE`) und Spielstand (mitwachsen-lava-save.ts). Aufgabe 7: der Stapftopf, die
// Rundfahrt um den Glutsee, mit Zahlensteinen (`rules.more`, mitwachsen-topf.ts, Bild und Ton in
// mitwachsen-topf-look.ts). Hinter dem Schalter `LAVA_LIVE` (src/data/games/mitwachsen-live.ts), seit Aufgabe 12 an:
// Das Spiel holt dieses Paket, sobald Pünktchen kommen kann (`lavaWanted`) oder das Lavator eine Rolle spielt; bis dahin
// holte es nur der Entwickler-Schalter (`/?entwickler=lava`, mitwachsen-dev.ts). Seit Aufgabe 9 Wetter und Licht (mitwachsen-lava-wetter.ts: Geysirsteine pusten beim
// Hineinlaufen, `rules.bump`; Glitzi führt zu ihnen, `sights`). Nichts außerhalb dieses Ordners importiert statisch
// von hier (geprüft durch `npm run arch`): im Build `_astro/welt-lava.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze
// (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`):
// `_astro/welt-lava-3d.<hash>.js`, ebenfalls mit eigener Grenze. Aufgabe 6: der Glutballon, das Pendel zur Lichtung
// (`rules.vehicle`, mitwachsen-ballon.ts; seine Fahrregeln bringt das Paket der Fahrzeuge), vom ersten Besuch an da,
// sein Halt lockt bis zur ersten Fahrt (`haltSight`). Aufgabe 8: der Drehkran, die zweite Rundfahrt: ein Topf am Arm,
// einmal herum über dem See (`rules.more`, mitwachsen-kran.ts, Bild und Ton in mitwachsen-kran-look.ts).
// Aufgabe 3: die acht Tierarten mit Modellen (`models`, `outlines`, `dressed`), Lieblingsorten (`spawnsOf` im Bau) und
// Begegnung (`MEET_SIGHTS`, mitwachsen-lava-tiere.ts). Aufgabe 10: die Spielorte (mitwachsen-lava-spielorte.ts:
// Zahlenpfad, Säulenorgel, Obsidianrutsche als weiteres Fahrzeug in `rules.more`, Kullerglut, Steinmännchen; alle
// Sehenswürdigkeiten) und die gute Nacht am Kachelofen-Bett (mitwachsen-lava-nacht-look.ts, nur Bild und Ton).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { PUNKT_FINE, PUNKT_MODEL } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { haltSight } from '../../mitwachsen-ride-kit';
import { ballon } from './mitwachsen-ballon';
import { notDuringTor, torSight } from './mitwachsen-ballon-tor';
import { GLUT } from './mitwachsen-glut';
import { buildLava, placeLava } from './mitwachsen-lava';
import { LAVA_BRIDGE_SIGHTS, lavaBridgeBump } from './mitwachsen-lava-bruecken';
import { dawnLava } from './mitwachsen-lava-save';
import { PUNKT_RULES, punktBump } from './mitwachsen-puenktchen';
import { STONES_SIGHT, topf, topfBump } from './mitwachsen-topf';
import { kran } from './mitwachsen-kran';
import { view } from './view-2d';
import {
  LAVA_CURLED,
  LAVA_DRESSED,
  LAVA_FINE_MODELS,
  LAVA_MODELS,
} from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import { MEET_SIGHTS } from './mitwachsen-lava-tiere';
import { GEYSER_SIGHT, geyserBump } from './mitwachsen-lava-wetter';
import { PLAY_SIGHTS, kullerBump, obsidian, playBump } from './mitwachsen-lava-spielorte';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight> = {
  id: 'lava',
  gate: 'lava',
  build: buildLava,
  place: placeLava,
  // Hineinlaufen in einen Glutstein, Betreten einer Platte einer angeschalteten Brücke (mitwachsen-lava-bruecken.ts),
  // Hineinlaufen in einen Geysirstein (Aufgabe 9, mitwachsen-lava-wetter.ts), Betreten eines Zahlensteins des
  // Stapftopfs; Pünktchen, der Bote (mitwachsen-puenktchen.ts), und die Glutkaskade am Lavator (mitwachsen-glut.ts); der
  // Glutballon (mitwachsen-ballon.ts): Pendel zwischen der Bucht und dem Basaltkreis am Portalstein der Lichtung; der
  // Stapftopf, die Rundfahrt um den Glutsee (Aufgabe 7, mitwachsen-topf.ts), und der Drehkran, einmal herum über dem See
  // (Aufgabe 8, mitwachsen-kran.ts; Fahrregeln aus dem Paket der Fahrzeuge)
  rules: {
    bump: (s, c, x, y, events, move) =>
      geyserBump(s, c, x, y, events, move) ||
      lavaBridgeBump(s, c, x, y, events, move) ||
      topfBump(s, c, x, y, events, move) ||
      kullerBump(s, c, x, y, events, move) ||
      playBump(s, c, x, y, events, move) ||
      punktBump(s, c, x, y, events, move), // Pünktchen auf seinem warmen Stein antwortet (Nachtrag zu #96)
    herald: PUNKT_RULES,
    ritual: GLUT,
    vehicle: ballon,
    more: [topf, kran, obsidian],
  },
  // die Glutsteine, bis ihre Brücke an ist, und die Geysirsteine, bis einer angestoßen ist (zum nächsten vom Bett aus
  // führt Glitzi, sonst der Funkelfreund); die Halte des Glutballons, des Stapftopfs und des Drehkrans locken bis zur
  // ersten Fahrt, die Zahlensteine des Stapftopfs, bis einer betreten ist (alles vom ersten Besuch an), Glitzi führt hin
  // jede der acht Arten am Tagesplatz ihres ersten Tiers, bis ein Tier von ihr getroffen ist (Aufgabe 3, mitwachsen-lava-tiere.ts)
  sights: [
    ...LAVA_BRIDGE_SIGHTS,
    GEYSER_SIGHT,
    torSight(ballon), // beim Ereignis (Aufgabe 14): zum Ballon am Bett, er fliegt zum Lavator
    notDuringTor(haltSight(ballon)),
    haltSight(topf),
    STONES_SIGHT,
    haltSight(kran),
    ...MEET_SIGHTS,
    ...PLAY_SIGHTS,
    haltSight(obsidian),
  ],
  dawn: dawnLava, // am nächsten echten Spieltag wacht Pünktchen auf, wenn er am Abend schlafend kam
  view,
  view3d: () => import('./view-3d').then((m) => m.view3d),
  // die acht Arten (Aufgabe 3) und Pünktchen fein (Fell, Federn, glänzende Haut; Spirale der Schnecke und Pünktchens Punkte
  // leuchten weich)
  models: { ...LAVA_FINE_MODELS, salamander: PUNKT_FINE },
  outlines: { ...LAVA_MODELS, salamander: PUNKT_MODEL }, // Grundform: Umriss von „Noch nicht“ und der Leiste
  dressed: LAVA_DRESSED, // die Orange auf dem Kopf des zweiten Wasserschweins
  curls: LAVA_CURLED, // eingerollt zur guten Nacht auf dem warmen Stein (Aufgabe 10)
};
