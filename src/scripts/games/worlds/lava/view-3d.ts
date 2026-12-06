// 3D-Teil des Welt-Pakets der Lava-Welt: Was die 3D-Ansicht nur für die Lava-Welt baut. Aufgabe 1 (Grundriss, #96): die
// Krustensaum und Dampftal in ihren Farben wie in 2D (`ground`; die Lava zeichnet seit #125 der Kern als Block-Lava,
// mitwachsen-glut-3d.ts). Aufgabe 2 (Zuhause): Kürbisse (mit
// oder ohne Kürbis; das Stück wird bei `pick`, `feed`, `pour` und `regrow` neu gebaut), Futterkrippe und Steinschale
// (leer oder voll), Warmquelle, Säulendach (das Vordach vor der Figur durchsichtig), Pünktchens warmer Stein
// (mitwachsen-lava-home-look.ts, wie in 2D) und das Kachelofen-Bett (`bedFrame`). Seit Aufgabe 9 Geysirsteine, Glutbäume und Blubberschlamm (Quader wie in 2D)
// und die Herdplatten-Nacht (`cool`). Aufgabe 7: Steg, Zahlensteine und Tierinsel des Topfboots (mitwachsen-topf-look.ts;
// den Topf selbst zeichnet die Ebene der Körper). Aufgabe 8: Mast und Basaltkreise des Hebekrans (mitwachsen-kran-look.ts). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht
// es will (`pack.view3d`, index.ts). #125 Aufgabe 1: dunkle Kruste mit Glutfugen (`crustOf`), Basaltbrocken an den Orten
// (`brocken`). #125 Aufgabe 2: Rundweg aus hellen Platten (`TRAIL_3D`), Dampfbank und Sockel der Wegzeichen
// (mitwachsen-lava-rand-look.ts). Im Build
// `_astro/welt-lava-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { LAVA_BED } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Ground, View3D } from '../../mitwachsen-view-3d';
import { CRUST, OCHRE, TRAIL } from '../../mitwachsen-ground-2d';
import type { DrawDeco } from '../../mitwachsen-view';
import { DOT, brocken, crustDot } from './mitwachsen-lava-look';
import { randDeco } from './mitwachsen-lava-rand-look';
import { coolNow, wetterDeco } from './mitwachsen-lava-wetter-look';
import { topfDeco } from './mitwachsen-topf-look';
import { homeBoxes } from './mitwachsen-lava-home-look';
import { kranDeco } from './mitwachsen-kran-look';
import { cairnStamp, playDeco } from './mitwachsen-lava-spielorte-look';
import { orteDeco } from './mitwachsen-lava-orte-look';

const home: DrawDeco = (world, c, x, y, { picked }) => homeBoxes(world, c, x, y, `${x},${y}` in picked);

/**
 * Dampftal und Wiese (#125: dunkles Bernstein ohne grüne Polster): fein gekörnte Kachel in den Farben der 2D-Ansicht
 * (`OCHRE`), Seiten warme Erde; nie das Lila der Pilzwelt
 */
export const OCHRE_3D: Ground = { tiles: ['fur', 'fur', 'fur'], top: OCHRE.top, side: OCHRE.side };

/**
 * Luft der Lava-Welt (Nachtrag zu #96): ein warmer, heller Himmel und Nebel in Creme und Bernstein statt des Blaus der
 * Lichtung. Im blauen Nebel wurde das Leuchten des Glutsees in der Ferne lachsrosa; im warmen bleibt es Bernstein
 */
export const LAVA_AIR = { realm: 'lava', sky: '#f1e4cc', mist: '#eadbc0' } as const;

/** Rundweg um den Glutsee (#125 Aufgabe 2): helle Basaltplatten in den Farben der 2D-Ansicht (`TRAIL`), fein gekörnt */
export const TRAIL_3D: Ground = { tiles: ['fur', 'fur', 'fur'], top: TRAIL.top, side: TRAIL.side };

/**
 * Krustensaum (#125 Aufgabe 1, Ufer A): fein gekörnte Kachel in den Farben der 2D-Ansicht (`CRUST`), fast schwarzbraun,
 * auf gut jedem dritten Feld eine Glutfuge an derselben Stelle wie in 2D (`crustDot`); leuchtet nie
 */
export function crustOf(x: number, y: number): Ground {
  const dot = crustDot(x, y);
  const ground: Ground = { tiles: ['fur', 'fur', 'fur'], top: CRUST.top, side: CRUST.side };
  return dot ? { ...ground, inlay: { color: CRUST.fuge, rect: [dot[0], dot[1], DOT, DOT] } } : ground;
}

export const view3d: View3D = {
  gate: 'lava',
  air: LAVA_AIR,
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
    cranemast: kranDeco, // Hebekran (#125 Aufgabe 3): Mast und Kreise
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
  // Krustensaum, Rundweg und Dampftal in ihren Farben wie in 2D; Basalt wie im Atlas (mitwachsen-geo.ts)
  ground: (c, _open, x, y) => (c.crust ? crustOf(x, y) : c.trail ? TRAIL_3D : c.ground === 'ochre' ? OCHRE_3D : null),
  bedFrame: (c) => (c.biome === 'lava' ? LAVA_BED : null), // Kachelofen-Bett
  stamp: (packs) => cairnStamp(packs), // Steinmännchen gewachsen
  cool: coolNow, // Herdplatten-Nacht: Die Block-Lava kühlt zur Bettzeit und nachts zu tiefem Bernstein ab (Aufgabe 9)
};
