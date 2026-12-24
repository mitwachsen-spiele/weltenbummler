// Welt-Paket der Lava-Welt: einziger Einstieg (`import('./worlds/lava')`). Alles, was nur die Lava-Welt braucht, kommt
// von hier. Aufgabe 1 des Plans docs/games/lavawelt.md (Grundriss, #96): Lage hinter dem Lavator, Bucht, Dampftal mit
// Zuhause (seit Aufgabe 2: Kachelofen-Bett, Glutpfütze, Kürbisse und Futterkrippe, Warmquelle und Steinschale,
// Säulendach, Klangstein am Bett, Pünktchens warmer Stein; Aussehen in mitwachsen-lava-home-look.ts), seit #125 Aufgabe
// 2 ein runder Krater: Glutsee mit der Insel des Kochtopfbergs, Rundweg aus hellen Platten (zugleich der freigehaltene
// Ring, auf dem bis #125 Aufgabe 3 der Stapftopf fuhr), Rand aus Lava und Dampfbank, Lava-Damm vom Gang, Krustensaum, Terrassenberg, Säulenfeld,
// Farnhain, hohe Wegzeichen, Plätze für Hebekran und Glutballon (mitwachsen-lava.ts) und die Zeichenteile (view-2d.ts,
// mitwachsen-lava-rand-look.ts). Die Basaltbrücken aus Aufgabe 4 fallen mit dem Krater weg. Aufgabe 5: Pünktchen, der Salamander, als Bote
// (`rules.herald`, mitwachsen-puenktchen.ts: fällig beim Einschlafen, wenn alle Arten samt Wolken getroffen sind; seit
// Aufgabe 14 steht morgens der Glutballon neben dem Bett und fliegt zum Vorfeld, mitwachsen-ballon-tor.ts, dort wartet
// er, klopft, legt die Plattenreihe und hüpft voraus) samt der Glutkaskade am Lavator (`rules.ritual`,
// mitwachsen-glut.ts), Modell (`PUNKT_FINE`) und Spielstand (mitwachsen-lava-save.ts). Aufgabe 7 (seit #125 Aufgabe 3 das
// Topfboot): die Rundfahrt auf dem Glutsee um die Insel, mit Zahlensteinen (`rules.more`, mitwachsen-topf.ts, Bild und
// Ton in mitwachsen-topf-look.ts). Hinter dem Schalter `LAVA_LIVE` (src/data/games/mitwachsen-live.ts), seit Aufgabe 12 an:
// Das Spiel holt dieses Paket, sobald Pünktchen kommen kann (`lavaWanted`) oder das Lavator eine Rolle spielt; bis dahin
// holte es nur der Entwickler-Schalter (`/?entwickler=lava`, mitwachsen-dev.ts). Seit Aufgabe 9 Wetter und Licht (mitwachsen-lava-wetter.ts: Geysirsteine pusten beim
// Hineinlaufen, `rules.bump`; Glitzi führt zu ihnen, `sights`). Nichts außerhalb dieses Ordners importiert statisch
// von hier (geprüft durch `npm run arch`): im Build `_astro/welt-lava.<hash>.js` (Name aus astro.config.mjs), gemessen mit eigener Grenze
// (scripts/verify-bundles.ts). Sein 3D-Teil (view-3d.ts) kommt erst, wenn die 3D-Ansicht ihn will (`view3d`):
// `_astro/welt-lava-3d.<hash>.js`, ebenfalls mit eigener Grenze. Aufgabe 6: der Glutballon, das Pendel zur Lichtung
// (`rules.vehicle`, mitwachsen-ballon.ts; seine Fahrregeln bringt das Paket der Fahrzeuge), vom ersten Besuch an da,
// sein Halt lockt bis zur ersten Fahrt (`haltSight`). Aufgabe 8 (seit #125 Aufgabe 3 der Hebekran): hebt den Topf am Arm
// auf den Terrassenberg und wieder hinunter (`rules.more`, mitwachsen-kran.ts, Bild und Ton in mitwachsen-kran-look.ts).
// Jedes Fahrzeug hat seine Aufgabe (#125, Ballon A): der Ballon bringt in die Welt und hinaus, das Topfboot fährt über
// den See, der Kran bringt auf den Berg, die Obsidianrutsche hinunter.
// Aufgabe 3: die acht Tierarten mit Modellen (`models`, `outlines`), Lieblingsorten (`spawnsOf` im Bau) und Begegnung
// (`MEET_SIGHTS`, mitwachsen-lava-tiere.ts); seit #137 Aufgabe 5 die acht Feuerwesen, jedes an seinem Ort, die beiden
// Lavaschwimmer in der Lava (mitwachsen-lava-schwimmer.ts: `seepferdchenStep`, `walShore`, `SWIM_SIGHTS`); die Wesen zeigen sich
// statt zu rufen. Aufgabe 10: die Spielorte (mitwachsen-lava-spielorte.ts:
// Zahlenpfad, Säulenorgel, Obsidianrutsche als weiteres Fahrzeug in `rules.more`, Kullerglut, Steinmännchen; alle
// Sehenswürdigkeiten) und die gute Nacht am Kachelofen-Bett (mitwachsen-lava-nacht-look.ts, nur Bild und Ton). #137
// Aufgabe 2: kein stummer Platz, Glutstern, Dampfgarten, Becken, Blubberschlamm und Plattenreihe antworten
// (mitwachsen-lava-antwort.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { GuideRules } from '../../mitwachsen-guide';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldPack } from '../../mitwachsen-pack-types';
import type { RideEngine, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { InsideRules } from '../../mitwachsen-state';
import type { View2D } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { PUNKT_FINE, PUNKT_MODEL } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { haltSight } from '../../mitwachsen-ride-kit';
import { ballon } from './mitwachsen-ballon';
import { notDuringTor, torSight } from './mitwachsen-ballon-tor';
import { GLUT } from './mitwachsen-glut';
import { buildLava, placeLava } from './mitwachsen-lava';
import { dawnLava } from './mitwachsen-lava-save';
import { PUNKT_RULES, punktBump } from './mitwachsen-puenktchen';
import { STONES_SIGHT, WAL_SIGHT, topf, topfBump } from './mitwachsen-topf';
import { kran } from './mitwachsen-kran';
import { view } from './view-2d';
import { LAVA_CURLED, LAVA_FINE_MODELS, LAVA_MODELS } from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import { MEET_SIGHTS } from './mitwachsen-lava-tiere';
import { SWIM_SIGHTS, seepferdchenStep, walShore } from './mitwachsen-lava-schwimmer';
import { GEYSER_SIGHT, geyserBump } from './mitwachsen-lava-wetter';
import { PLAY_SIGHTS, kullerBump, obsidian, playBump } from './mitwachsen-lava-spielorte';
import { answerBump, wakeBump } from './mitwachsen-lava-antwort';

export const pack: WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules> = {
  id: 'lava',
  gate: 'lava',
  build: buildLava,
  place: placeLava,
  // Hineinlaufen in einen Geysirstein (Aufgabe 9, mitwachsen-lava-wetter.ts), Betreten eines Zahlensteins des
  // Topfboots; Pünktchen, der Bote (mitwachsen-puenktchen.ts), und die Glutkaskade am Lavator (mitwachsen-glut.ts); der
  // Glutballon (mitwachsen-ballon.ts): Pendel zwischen der Bucht und dem Basaltkreis am Portalstein der Lichtung; das
  // Topfboot, die Rundfahrt auf dem Glutsee (mitwachsen-topf.ts), und der Hebekran auf den Terrassenberg
  // (mitwachsen-kran.ts; Fahrregeln aus dem Paket der Fahrzeuge)
  rules: {
    bump: (s, c, x, y, events, move) =>
      geyserBump(s, c, x, y, events, move) ||
      topfBump(s, c, x, y, events, move) ||
      kullerBump(s, c, x, y, events, move) ||
      playBump(s, c, x, y, events, move) ||
      answerBump(s, c, x, y, events, move) || // kein stummer Platz (#137 Aufgabe 2, mitwachsen-lava-antwort.ts)
      wakeBump(s, c, x, y, events, move) || // der Feuersalamander wacht auf dem Glutstern auf (#137 Aufgabe 5)
      punktBump(s, c, x, y, events, move), // Pünktchen auf seinem warmen Stein antwortet (Nachtrag zu #96)
    // Pünktchen, der Bote; dazu die Lavaschwimmer (#137 Aufgabe 5; sie brauchen die Welt, die `bump` nicht kennt): nach
    // jedem Schritt das Glutseepferdchen an seiner Pfütze, bei jedem Schritt und Takt der Lavawal, getroffen vom Ufer
    herald: {
      ...PUNKT_RULES,
      step: (s, world, cmd, events, explored) => {
        PUNKT_RULES.step(s, world, cmd, events, explored);
        if (cmd === 'move') seepferdchenStep(s, world, events);
        walShore(s, world, events);
      },
    },
    ritual: GLUT,
    vehicle: ballon,
    more: [topf, kran, obsidian],
  },
  // die Geysirsteine, bis einer angestoßen ist (zum nächsten vom Bett aus
  // führt Glitzi, sonst der Funkelfreund); die Halte des Glutballons, des Topfboots und des Hebekrans locken bis zur
  // ersten Fahrt, die Zahlensteine des Topfboots, bis einer betreten ist (alles vom ersten Besuch an), Glitzi führt hin
  // jede der sechs Arten an Land am Tagesplatz ihres ersten Tiers, bis ein Tier von ihr getroffen ist (Aufgabe 3,
  // mitwachsen-lava-tiere.ts), die beiden Lavaschwimmer an ihrer Pfütze bzw. am Steg des Topfboots (#137 Aufgabe 5)
  sights: [
    GEYSER_SIGHT,
    torSight(ballon), // beim Ereignis (Aufgabe 14): zum Ballon am Bett, er fliegt zum Lavator
    notDuringTor(haltSight(ballon)),
    haltSight(topf),
    STONES_SIGHT,
    haltSight(kran),
    ...MEET_SIGHTS,
    ...SWIM_SIGHTS,
    WAL_SIGHT,
    ...PLAY_SIGHTS,
    haltSight(obsidian),
  ],
  dawn: dawnLava, // am nächsten echten Spieltag wacht Pünktchen auf, wenn er am Abend schlafend kam
  view,
  view3d: () => import('./view-3d').then((m) => m.view3d),
  // die acht Feuerwesen (seit #137 Aufgabe 5) und Pünktchen fein (Federn, Lack; die gelben Spitzen der Flammen und
  // Pünktchens Punkte leuchten weich)
  models: { ...LAVA_FINE_MODELS, salamander: PUNKT_FINE },
  outlines: { ...LAVA_MODELS, salamander: PUNKT_MODEL }, // Grundform: Umriss von „Noch nicht“ und der Leiste
  curls: LAVA_CURLED, // eingerollt zur guten Nacht auf dem warmen Stein (Aufgabe 10)
  // der erste Feuersalamander liegt eingerollt auf dem Glutstern, bis man ihn trifft (#137 Aufgabe 5)
  roosts: { feuersalamander: LAVA_CURLED.feuersalamander },
};
