// Zeichenteile der Lava-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Lava-Welt. Aufgabe 1
// (Grundriss, #96): der Krustensaum an der Lava. Die Lava selbst zeichnet seit #125 der Kern als Block-Lava
// (mitwachsen-glut-2d.ts), überall gleich. Aufgabe 2 (Zuhause): Kürbisse, Futterkrippe, Warmquelle, Steinschale, Säulendach und Pünktchens
// warmer Stein (mitwachsen-lava-home-look.ts), je ein weicher Fleck darunter (`foot`), und das Kachelofen-Bett
// (`bedFrame`, `LAVA_BED`). Aufgabe 5 (Pünktchen und das Ereignis, seit Aufgabe 14 mit dem Ballon zum Tor): die fünf Pünktchen
// in der Nacht neben dem Bett, seine Punkte am warmen Stein und die Plattenreihe am Vorfeld (`bodies`, in 2D und 3D
// gleich), Ton und Bild zu seinen Ereignissen (`heraldFx`), sein Umriss als fehlender Schritt am Lavator (`lacks`)
// und das Tor beim Erkalten der Glutkaskade (`ajar`, mitwachsen-puenktchen-look.ts, mitwachsen-glut.ts). Basalt, Moos
// und Sand zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8). Aufgabe 9
// (Wetter und Licht, mitwachsen-lava-wetter-look.ts): Geysirsteine, Glutbäume und Blubberschlamm; Dampfzeit mit
// Geysirwolken und kleinem Regenbogen, Kochtopfberg mit Lavafall und Dampfringen, Blasen in See und Schlamm, leuchtende
// Kronen am Abend (`bodies`, gleich in 2D und 3D) samt ihren Tönen (`ambient`, `score`); die Lava kühlt zur Bettzeit
// und nachts ab wie eine Herdplatte (`cool`), der Abend ist hier Bernstein (`dusk`). Aufgabe 6:
// der Glutballon mit Basaltkreisen, Pünktchens Stein und Pünktchen, seine Töne und sein „Gute Nacht“
// (mitwachsen-ballon-look.ts; Körper zeichnet auch die 3D-Ansicht). Aufgabe 7: das Topfboot mit Steg,
// Zahlensteinen, Tierinsel, Höhepunkten und Tönen (mitwachsen-topf-look.ts). Aufgabe 8: der Hebekran mit Mast, Kreisen, Arm,
// Topf und Spieluhr (mitwachsen-kran-look.ts). #125 Aufgabe 1 (Block-Lava): auf dem dunklen Krustensaum hier und da eine
// Glutfuge (`ground`, `crustBox`), einzelne Basaltbrocken an den Orten (`brocken`). #125 Aufgabe 2 (Krater): Dampfbank
// am Rand, hohe Wegzeichen auch über dem Nebel, die kleine Fontäne in der Glutpfütze am Bett
// (mitwachsen-lava-rand-look.ts); die Basaltbrücken fallen weg. #125 Aufgabe 5 (Tiere und Wesen): das warme Becken am See
// und der Schimmer über Wesen, die das Kind noch nicht getroffen hat (mitwachsen-lava-tiere-look.ts), Pünktchen als
// größerer Hüter am Bett mit Freudenhüpfer (`cheer`, mitwachsen-puenktchen-look.ts). #137 Aufgabe 2: Orte, die
// antworten, und die Plattenreihe, die unter den Füßen klingt (mitwachsen-lava-antwort-look.ts). #137 Aufgabe 3: Feuer,
// Funkenschauer am Glutstern und Glutfunken über der Lava (mitwachsen-lava-feuer-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { LAVA_BED, LAVA_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Deco } from '../../mitwachsen-cell';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { glutAjar } from './mitwachsen-glut';
import { brocken, crustBox } from './mitwachsen-lava-look';
import { fountainBodies, markBodies, randDeco } from './mitwachsen-lava-rand-look';
import { homeBoxes } from './mitwachsen-lava-home-look';
import { coolNow, wetterBodies, wetterDeco } from './mitwachsen-lava-wetter-look';
import { WetterSound, geyserEventScore } from './mitwachsen-lava-wetter-ton';
import { ballonBodies, ballonFx, ballonGoodNight, festBodies } from './mitwachsen-ballon-look';
import { cheer, dayBodies, dayScore, lacks, punktBodies, punktFx } from './mitwachsen-puenktchen-look';
import { eggBodies, poolBodies, shimmerBodies } from './mitwachsen-lava-tiere-look';
import { pferdBodies, wesenScore } from './mitwachsen-lava-schwimmer-look';
import { TopfFx, stoneScore, topfBodies, topfDeco, topfFx } from './mitwachsen-topf-look';
import { KranFx, kranBodies, kranDeco, kranFx } from './mitwachsen-kran-look';
import { meetScore } from './mitwachsen-lava-tiere';
import {
  KULLER_SCORE,
  cairnScore,
  numScore,
  obsidianFx,
  organScore,
  playBodies,
  playDeco,
} from './mitwachsen-lava-spielorte-look';
import { bedPotBodies, lavaNight, nightBodies } from './mitwachsen-lava-nacht-look';
import { glintBodies, herzBodies, hopBodies, orteDeco, threadBodies, ventBodies } from './mitwachsen-lava-orte-look';
import { answerBodies, answerScore, tritt } from './mitwachsen-lava-antwort-look';
import { feuerBodies } from './mitwachsen-lava-feuer-look';
import { ofenklappeBodies, platteBox } from './mitwachsen-glutkueche-tuer-look';

/** Töne von Geysiren, Blasen und Schlamm (je Wolke bzw. Blase einmal) */
const sound = new WetterSound();
/** Töne des Topfboots aus dem Fortschritt seiner Fahrt (nur an den Höhepunkten) */
const topfSound = new TopfFx();
/** Töne des Hebekrans aus dem Fortschritt seiner Fahrt (Glockenspiel oben über dem Berg) */
const kranSound = new KranFx();

/**
 * Dinge des Zuhauses: Krippe und Schale voll, seit die Figur sie gefüllt hat (`picked` merkt den Takt), bis die Tiere sie
 * leeren; Kürbis gepflückt, bis er nachwächst
 */
export const home: DrawDeco = (world, c, x, y, { picked }) => homeBoxes(world, c, x, y, `${x},${y}` in picked);

/** Dinge des Zuhauses mit weichem Fleck darunter in 2D (das Säulendach ist selbst Stein, der warme Stein liegt flach) */
const FOOTED: ReadonlySet<Deco | null> = new Set<Deco | null>(['basaltcrib', 'stonebowl', 'warmspring']);

/** Töne der Spielorte (Aufgabe 10): Zahlenstein, Säule der Orgel, Kullerglut, Steinmännchen; sonst undefined */
const playScore = (e: PackEvent) =>
  e.type === 'lavanum'
    ? numScore(e.n)
    : e.type === 'organ'
      ? organScore(e.n)
      : e.type === 'kuller'
        ? [...KULLER_SCORE]
        : e.type === 'cairn'
          ? cairnScore(e.stage, e.full)
          : undefined;

/** Zeichenteile der Lava-Welt */
export const view: View2D = {
  decos: {
    dampfbank: randDeco, // Rand und Wege (#125 Aufgabe 2)
    wegzeichen: randDeco,
    geysir: wetterDeco,
    glutbaum: wetterDeco,
    lavamud: wetterDeco,
    potstop: topfDeco, // Topfboot (#125 Aufgabe 3): Steg und Zahlensteine
    potstone: topfDeco,
    potisle: topfDeco, // Tierinsel im Glutsee (#125 Aufgabe 3)
    pumpkin: home,
    basaltcrib: home,
    warmspring: home,
    stonebowl: home,
    pillarroof: home,
    warmstone: home,
    cranemast: kranDeco, // Hebekran (#125 Aufgabe 3): Mast und Basaltkreise der Halte
    cranestop: kranDeco,
    lavanum: playDeco, // Spielorte (Aufgabe 10)
    lavaorgan: playDeco,
    lavapipe: playDeco,
    obsidian: playDeco,
    kullerglut: playDeco,
    cairn: playDeco,
    glutblume: orteDeco, // Orte statt Streu (#125 Aufgabe 4)
    dampfloch: orteDeco,
    lavafarn: orteDeco,
    saeule: orteDeco,
    splitter: orteDeco,
    glutstern: orteDeco,
    brocken, // Basaltbrocken an den Orten (#125)
  },
  // Glutfuge im dunklen Krustensaum (#125); die Platten zur Ofenklappe der Glutküche (#255 X4b, nur mit `GLUTKUECHE_LIVE`)
  ground: (c, x, y) => crustBox(c, x, y) ?? platteBox(c, x, y),
  cool: coolNow, // Herdplatten-Nacht: Die Block-Lava kühlt zur Bettzeit und nachts zu tiefem Bernstein ab
  dusk: LAVA_COLORS.amber, // Bernsteinabend
  foot: (_world, c, x, y) => (FOOTED.has(c.deco) ? [x + 0.5, y + 0.5, c.h, 0.42, 0.32] : null),
  bedFrame: (c) => (c.biome === 'lava' ? LAVA_BED : null), // Kachelofen-Bett
  // Pünktchen, sein Stein und die Plattenreihe; Wetter und Licht (Aufgabe 9); der Glutballon (Aufgabe 6); das Topfboot
  // am Steg und unterwegs mit dem Lavawal, der um die Insel schwimmt (#125 Aufgabe 3, #137 Aufgabe 5); Topf und Arm des
  // Hebekrans; Wegzeichen und Fontäne (#125)
  bodies: (state, world, at) => [
    ...markBodies(state, world), // hohe Wegzeichen, auch über dem Nebel (#125 Aufgabe 2)
    ...fountainBodies(state, world, at), // die kleine Fontäne in der Glutpfütze am Bett, stumm,
    ...pferdBodies(state, world, at), // darin das Glutseepferdchen (#137 Aufgabe 5)
    ...punktBodies(state, world, at),
    ...dayBodies(state, world, at), // tagsüber nach dem Öffnen: Pünktchen auf seinem warmen Stein am Kachelofen-Bett
    ...wetterBodies(state, world, at),
    ...ballonBodies(state, world, at),
    ...topfBodies(state, world, at),
    ...kranBodies(state, world, at),
    ...playBodies(state, world, at), // Spielorte (Aufgabe 10): Kullerglut, Ziffern, Obsidianrutsche
    ...bedPotBodies(state, world, at), // der kleine Topf oben auf dem Kachelofen-Bett (#125 Aufgabe 6)
    ...nightBodies(state, world, at), // Gute Nacht am Kachelofen-Bett (Aufgabe 10)
    ...festBodies(state, world, at), // nach der Festfahrt des Glutballons fünf Dampfwölkchen (Aufgabe 10)
    ...ventBodies(state, world, at), // Lava-Leben (#125 Aufgabe 4), stumm: Wölkchen reihum im Dampfgarten,
    ...glintBodies(state, world, at), // Glitzern im Obsidianfeld
    ...hopBodies(state, world, at), // kleine Fontänen am Ufer des Glutsees
    ...threadBodies(state, world, at), // Dampffäden über dem See
    ...herzBodies(state, world, at), // und die große Fontäne im Herz des Glutsees
    ...poolBodies(state, world, at), // Tiere und Wesen (#125 Aufgabe 5): das warme Becken am See,
    ...shimmerBodies(state, world, at), // der Schimmer über jedem Wesen, das das Kind noch nicht getroffen hat
    ...eggBodies(state, world), // die Eierschale des Glutdinos im Obsidianfeld (#137 Aufgabe 5)
    ...answerBodies(state, world, at), // kein stummer Platz (#137 Aufgabe 2): Orte, die antworten,
    ...tritt.bodies(world, at), // und die Plattenreihe vor dem Lavator
    ...feuerBodies(state, world, at), // Feuer (#137 Aufgabe 3): Funkenschauer am Glutstern, Glutfunken über der Lava
    ...ofenklappeBodies(state, world, at), // die Ofenklappe zur Glutküche am Kochtopfberg (#255 X4b), nur mit `GLUTKUECHE_LIVE`
  ],
  // Wetter und Licht; die Höhepunkte des Topfboots unterwegs, das Glockenspiel des Hebekrans oben
  ambient: (world, state, now, explored, still) => [
    ...sound.take(world, state, now, explored, still),
    ...topfSound.ambient(world, state),
    ...kranSound.ambient(state, world),
    ...cheer.step(state, world, now), // Pünktchen freut sich am Bett über ein neues Wesen (#125 Aufgabe 5)
    ...tritt.step(state, world, now), // die Plattenreihe vor dem Lavator klingt unter den Füßen (#137 Aufgabe 2)
  ],
  // ein Geysirstein pustet, ein Zahlenstein klingt, eine Art, die noch niemand getroffen hat, ruft an ihrem
  // Lieblingsort (Aufgabe 3), Pünktchen antwortet am warmen Stein
  score: (e) =>
    e.type === 'geysir'
      ? geyserEventScore(e)
      : e.type === 'potstone'
        ? stoneScore(e.n)
        : e.type === 'meet'
          ? meetScore(e.voice)
          : e.type === 'punkt'
            ? dayScore()
            : (answerScore(e) ?? wesenScore(e) ?? playScore(e)),
  rideFx: (e, state) => ballonFx(e, state) ?? topfFx(e) ?? kranFx(e) ?? obsidianFx(e),
  // im Kachelofen-Bett „Gute Nacht, Lava-Welt“ (Aufgabe 10), im Bett der Lichtung der Glutballon
  goodNight: (state, world) => lavaNight(state, world) ?? ballonGoodNight(state, world),
  heraldFx: (e) => punktFx(e),
  lacks,
  ajar: (state, reduced) => glutAjar(state, reduced),
};
