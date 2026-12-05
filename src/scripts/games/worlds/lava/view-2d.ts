// Zeichenteile der Lava-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Lava-Welt. Aufgabe 1
// (Grundriss, #96): die Lava wie Honig in Orange und Gelb mit Vanille-Glanz, nie Rot (`ground`, für die Felder mit Lava
// der Gegend `lava`). Aufgabe 2 (Zuhause): Kürbisse, Futterkrippe, Warmquelle, Steinschale, Säulendach und Pünktchens
// warmer Stein (mitwachsen-lava-home-look.ts), je ein weicher Fleck darunter (`foot`), und das Kachelofen-Bett
// (`bedFrame`, `LAVA_BED`). Aufgabe 4 (Lavarand und Brücken): Knubbel am Geländer der Basaltbrücken mit Laternen (blass
// oder an) und der Glutstein am Brückenkopf (Quader aus mitwachsen-lava-bruecken-look.ts, am Haken `drawDeco` des Kerns),
// die Laternen, die nacheinander angehen (`bodies`), und die Töne: Tonleiter beim Anschalten, Steinxylophon auf den
// Platten (`score`). Aufgabe 5 (Pünktchen und das Ereignis, seit Aufgabe 14 mit dem Ballon zum Tor): die fünf Pünktchen
// in der Nacht neben dem Bett, seine Punkte am warmen Stein und die Plattenreihe am Vorfeld (`bodies`, in 2D und 3D
// gleich), Ton und Bild zu seinen Ereignissen (`heraldFx`), sein Umriss als fehlender Schritt am Lavator (`lacks`)
// und das Tor beim Erkalten der Glutkaskade (`ajar`, mitwachsen-puenktchen-look.ts, mitwachsen-glut.ts). Basalt, Moos
// und Sand zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8). Aufgabe 9
// (Wetter und Licht, mitwachsen-lava-wetter-look.ts): Geysirsteine, Glutbäume und Blubberschlamm; Dampfzeit mit
// Geysirwolken und kleinem Regenbogen, Kochtopfberg mit Lavafall und Dampfringen, Blasen in See und Schlamm, leuchtende
// Kronen am Abend (`bodies`, gleich in 2D und 3D) samt ihren Tönen (`ambient`, `score`); die Lava kühlt zur Bettzeit
// und nachts ab wie eine Herdplatte (`ground` mit Abend und Nacht), der Abend ist hier Bernstein (`dusk`). Aufgabe 6:
// der Glutballon mit Basaltkreisen, Pünktchens Stein und Pünktchen, seine Töne und sein „Gute Nacht“
// (mitwachsen-ballon-look.ts; Körper zeichnet auch die 3D-Ansicht). Aufgabe 7: der Stapftopf mit Basaltkreis,
// Zahlensteinen, Höhepunkten und Tönen (mitwachsen-topf-look.ts). Aufgabe 8: der Drehkran mit Mast, Basaltkreis, Arm,
// Topf und Spieluhr (mitwachsen-kran-look.ts). Aufgabe 16 (Feinere Lava): Die Lava malt das Paket selbst (`paint`,
// mitwachsen-lava-honig-2d.ts): Honig, der langsam fließt, weicher Rand in Orange, runde Ufer aus Kruste; `ground`
// bleibt für die Karte der Farben und als Rückfall.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { LAVA_BED, LAVA_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Deco } from '../../mitwachsen-cell';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { glutAjar } from './mitwachsen-glut';
import { crustBox, glutBox } from './mitwachsen-lava-look';
import { paintGlut } from './mitwachsen-lava-honig-2d';
import { bridgeDeco, glowScore, lanternBodies, xyloScore } from './mitwachsen-lava-bruecken-look';
import { homeBoxes } from './mitwachsen-lava-home-look';
import { coolNow, wetterBodies, wetterDeco } from './mitwachsen-lava-wetter-look';
import { WetterSound, geyserEventScore } from './mitwachsen-lava-wetter-ton';
import { ballonBodies, ballonFx, ballonGoodNight, festBodies } from './mitwachsen-ballon-look';
import { dayBodies, dayScore, lacks, punktBodies, punktFx } from './mitwachsen-puenktchen-look';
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
import { lavaNight, nightBodies } from './mitwachsen-lava-nacht-look';
import { fillDeco, ventBodies } from './mitwachsen-lava-fill-look';

/** Töne von Geysiren, Blasen und Schlamm (je Wolke bzw. Blase einmal) */
const sound = new WetterSound();
/** Töne des Stapftopfs aus dem Fortschritt seiner Fahrt („tapp“, Höhepunkte) */
const topfSound = new TopfFx();
/** Töne des Drehkrans aus dem Fortschritt seiner Fahrt (Spieluhr, über dem See) */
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
    lavaknob: bridgeDeco,
    lavaswitch: bridgeDeco,
    geysir: wetterDeco,
    glutbaum: wetterDeco,
    lavamud: wetterDeco,
    potstop: topfDeco, // Stapftopf (Aufgabe 7): Basaltkreis am Halt und Zahlensteine
    potstone: topfDeco,
    pumpkin: home,
    basaltcrib: home,
    warmspring: home,
    stonebowl: home,
    pillarroof: home,
    warmstone: home,
    cranemast: kranDeco, // Drehkran (Aufgabe 8): Mast und Basaltkreis am Halt
    cranestop: kranDeco,
    lavanum: playDeco, // Spielorte (Aufgabe 10)
    lavaorgan: playDeco,
    lavapipe: playDeco,
    obsidian: playDeco,
    kullerglut: playDeco,
    cairn: playDeco,
    glutblume: fillDeco, // Fülle am Boden (Aufgabe 18)
    bernstein: fillDeco,
    dampfloch: fillDeco,
    lavafarn: fillDeco,
    lavamoos: fillDeco,
    lavakiesel: fillDeco,
  },
  // Lava wie Honig, zur Bettzeit und nachts dunkler wie eine Herdplatte; auf dem Krustensaum der helle Stein (Aufgabe 18)
  ground: (c, x, y, _open, evening, night) => crustBox(c, x, y) ?? glutBox(c, x, y, coolNow({ evening, night })),
  paint: paintGlut, // fein: Honig, der fließt, weicher Rand, runde Ufer (Aufgabe 16)
  dusk: LAVA_COLORS.amber, // Bernsteinabend
  foot: (_world, c, x, y) => (FOOTED.has(c.deco) ? [x + 0.5, y + 0.5, c.h, 0.42, 0.32] : null),
  bedFrame: (c) => (c.biome === 'lava' ? LAVA_BED : null), // Kachelofen-Bett
  // Laternen gehen nacheinander an; Pünktchen, sein Stein und die Plattenreihe; Wetter und Licht (Aufgabe 9); der
  // Glutballon (Aufgabe 6); der Stapftopf am Kreis und unterwegs (Aufgabe 7); Topf und Arm des Drehkrans (Aufgabe 8)
  bodies: (state, world, at) => [
    ...lanternBodies(state, world, at),
    ...punktBodies(state, world, at),
    ...dayBodies(state, world, at), // tagsüber nach dem Öffnen: Pünktchen auf seinem warmen Stein am Kachelofen-Bett
    ...wetterBodies(state, world, at),
    ...ballonBodies(state, world, at),
    ...topfBodies(state, world, at),
    ...kranBodies(state, world, at),
    ...playBodies(state, world, at), // Spielorte (Aufgabe 10): Kullerglut, Ziffern, Obsidianrutsche
    ...nightBodies(state, world, at), // Gute Nacht am Kachelofen-Bett (Aufgabe 10)
    ...festBodies(state, world, at), // nach der Festfahrt des Glutballons fünf Dampfwölkchen (Aufgabe 10)
    ...ventBodies(state, world, at), // Wölkchen über den Dampflöchern (Aufgabe 18)
  ],
  // Wetter und Licht; „tapp“ und die Höhepunkte des Stapftopfs unterwegs, die Spieluhr des Drehkrans
  ambient: (world, state, now, explored, still) => [
    ...sound.take(world, state, now, explored, still),
    ...topfSound.ambient(world, state),
    ...kranSound.ambient(state),
  ],
  // Laternen einer Brücke gehen an, eine Platte klingt, ein Geysirstein pustet, ein Zahlenstein klingt, eine Art, die
  // noch niemand getroffen hat, ruft an ihrem Lieblingsort (Aufgabe 3), Pünktchen antwortet am warmen Stein
  score: (e) =>
    e.type === 'glutbridge'
      ? glowScore()
      : e.type === 'xylo'
        ? xyloScore(e.n)
        : e.type === 'geysir'
          ? geyserEventScore(e)
          : e.type === 'potstone'
            ? stoneScore(e.n)
            : e.type === 'meet'
              ? meetScore(e.voice)
              : e.type === 'punkt'
                ? dayScore()
                : playScore(e),
  rideFx: (e, state) => ballonFx(e, state) ?? topfFx(e) ?? kranFx(e) ?? obsidianFx(e),
  // im Kachelofen-Bett „Gute Nacht, Lava-Welt“ (Aufgabe 10), im Bett der Lichtung der Glutballon
  goodNight: (state, world) => lavaNight(state, world) ?? ballonGoodNight(state, world),
  heraldFx: (e) => punktFx(e),
  lacks,
  ajar: (state, reduced) => glutAjar(state, reduced),
};
