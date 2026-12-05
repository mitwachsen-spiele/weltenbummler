// 3D-Teil des Welt-Pakets der Lava-Welt: Was die 3D-Ansicht nur für die Lava-Welt baut. Aufgabe 1 (Grundriss, #96): die
// Lava wie Honig: glatt, oben je Feld fest wie in 2D (`glutTop`: meist Gelb, mal Orange, mal Vanille-Glanz), leuchtet in
// Orange, nie Rot (`ground`, nur auf Lava der Gegend `lava`; die Lava draußen bleibt). Aufgabe 2 (Zuhause): Kürbisse (mit
// oder ohne Kürbis; das Stück wird bei `pick`, `feed`, `pour` und `regrow` neu gebaut), Futterkrippe und Steinschale
// (leer oder voll), Warmquelle, Säulendach (das Vordach vor der Figur durchsichtig), Pünktchens warmer Stein
// (mitwachsen-lava-home-look.ts, wie in 2D) und das Kachelofen-Bett (`bedFrame`). Aufgabe 4 (Brücken): Knubbel mit
// Laternen und der Glutstein am Brückenkopf (Quader aus mitwachsen-lava-bruecken-look.ts, wie in 2D); geht eine Brücke
// an, baut 3D die Stücke neu (`stamp`). Seit Aufgabe 9 Geysirsteine, Glutbäume und Blubberschlamm (Quader wie in 2D)
// und die Herdplatten-Nacht (`cool`). Aufgabe 7: Basaltkreis und Zahlensteine des Stapftopfs (mitwachsen-topf-look.ts;
// den Topf selbst zeichnet die Ebene der Körper). Aufgabe 8: Mast und Basaltkreis des Drehkrans (mitwachsen-kran-look.ts). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht
// es will (`pack.view3d`, index.ts). Aufgabe 16 (Feinere Lava): die Lava als feine Fläche (`sheet`: Tönung je Ecke eines
// Gitters von 4 × 4 je Feld, zum Ufer weich Orange, runde Bögen aus Kruste in den inneren Ecken des Ufers) mit dem Honig
// als Bild, das langsam fließt (`flow`, mitwachsen-lava-honig.ts). Im Build
// `_astro/welt-lava-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { LAVA_BED, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Flow, Ground, Sheet, View3D } from '../../mitwachsen-view-3d';
import type { World } from '../../mitwachsen-world';
import { CRUST, OCHRE } from '../../mitwachsen-ground-2d';
import { HONEY_PER, flowAt, glutShore, honeyPixels, rimGrid } from './mitwachsen-lava-honig';
import type { DrawDeco } from '../../mitwachsen-view';
import { CRUST_SEAM, glutTop, isGlut } from './mitwachsen-lava-look';
import { bridgeDeco, lavaBridgeStamp } from './mitwachsen-lava-bruecken-look';
import { coolNow, wetterDeco } from './mitwachsen-lava-wetter-look';
import { topfDeco } from './mitwachsen-topf-look';
import { homeBoxes } from './mitwachsen-lava-home-look';
import { kranDeco } from './mitwachsen-kran-look';
import { cairnStamp, playDeco } from './mitwachsen-lava-spielorte-look';
import { fillDeco } from './mitwachsen-lava-fill-look';

const home: DrawDeco = (world, c, x, y, { picked }) => homeBoxes(world, c, x, y, `${x},${y}` in picked);

/**
 * Lava der Lava-Welt: glatte Kachel, leuchtet in Orange (statt Rost mit Rot-Orange wie die Lava draußen); oben Gelb, auf
 * dem Feld selbst die Farbe aus `glutTop` wie in 2D (`ground`)
 */
export const GLUT: Ground = { tiles: ['white', 'white', 'white'], top: C.glut.yellow, glow: C.glut.orange };

/**
 * Ockergras im Dampftal und auf der Wiese (Nachtrag zu #96): helle, fein gekörnte Kachel in den Farben der 2D-Ansicht
 * (`OCHRE`), oben Ocker oder das Oliv eines Moospolsters (`color`), Seiten warme Erde; nie das Lila der Pilzwelt
 */
export const ochreOf = (color: string | undefined): Ground => ({
  tiles: ['fur', 'fur', 'fur'],
  top: color ?? OCHRE.top,
  side: OCHRE.side,
});

/**
 * Luft der Lava-Welt (Nachtrag zu #96): ein warmer, heller Himmel und Nebel in Creme und Bernstein statt des Blaus der
 * Lichtung. Im blauen Nebel wurde das Leuchten des Glutsees in der Ferne lachsrosa; im warmen bleibt es Bernstein
 */
export const LAVA_AIR = { realm: 'lava', sky: '#f1e4cc', mist: '#eadbc0' } as const;

/**
 * Krustensaum (Aufgabe 18): fein gekörnte Kachel in den Farben der 2D-Ansicht (`CRUST`), ein dunkler Block aus Basalt,
 * obenauf etwas kleiner der helle abgetretene Stein (`inlay`): Ringsum bleibt wie in 2D eine feine dunkle Fuge
 * (`CRUST_SEAM`), so stößt nie der helle Stein an die Lava, sondern die Fuge und die dunklen Seiten zur Lava (eine Stufe
 * tiefer), wie eine Bordsteinkante; leuchtet nie
 */
export const CRUST_3D: Ground = {
  tiles: ['fur', 'fur', 'fur'],
  top: CRUST.side,
  side: CRUST.side,
  inlay: { color: CRUST.top, seam: CRUST_SEAM },
};

/** So viele Vierecke je Feld und Richtung hat die feine Fläche der Lava */
export const SHEET_N = 4;
/** Höhe der Lava: eine Stufe unter dem Saum (wie in 2D) */
const GLUT_Z = 0.6;

/**
 * Feine Fläche der Lava auf dem Feld (x, y): je Ecke die Tönung zum Ufer (Weiß mitten in der Lava, weich Bernstein-Orange
 * am Ufer), runde Ecken; den Honig trägt das fließende Bild (`GLUT_FLOW`), Abkühlen macht das Material (`cool`). Sonst
 * null
 */
export function glutSheet(world: Pick<World, 'cell'>, x: number, y: number): Sheet | null {
  const shore = glutShore(world, x, y);
  if (!shore) return null;
  return { n: SHEET_N, z: GLUT_Z, colors: rimGrid(shore, x, y, SHEET_N), fillets: shore.fillets };
}

/** Womit die Lava ganz abgekühlt multipliziert wird (linear): wie in 2D zu C.cool, Blau und Grün mehr als Rot */
export const COOL_TINT = [0.72, 0.56, 0.38] as const;

/** Bildpunkte des fließenden Honigs je Feld (wie fein Adern und Wellen in 3D sind) */
const FLOW_PX = 32;
/**
 * Honig über der Lava, der langsam fließt: dasselbe Muster in den Farben des Tags wie in 2D (Adern in Orange, Glanz in
 * Vanille), so fließen in 2D und 3D dieselben Adern (gebaut, wenn die 3D-Ansicht das Material der Lava baut)
 */
export const GLUT_FLOW: Flow = {
  get pixels() {
    return new Uint8Array(honeyPixels(C.glut, FLOW_PX).buffer);
  },
  size: HONEY_PER * FLOW_PX,
  per: HONEY_PER,
  at: flowAt,
};

export const view3d: View3D = {
  gate: 'lava',
  air: LAVA_AIR,
  decos: {
    lavaknob: bridgeDeco,
    lavaswitch: bridgeDeco,
    geysir: wetterDeco,
    glutbaum: wetterDeco,
    lavamud: wetterDeco,
    potstop: topfDeco, // Stapftopf (Aufgabe 7): Kreis und Zahlensteine
    potstone: topfDeco,
    pumpkin: home,
    basaltcrib: home,
    warmspring: home,
    stonebowl: home,
    pillarroof: home,
    warmstone: home,
    cranemast: kranDeco, // Drehkran (Aufgabe 8): Mast und Kreis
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
  // Lava wie Honig, der Krustensaum und das Ockergras in ihren Farben wie in 2D; Basalt und Sand wie im Atlas (mitwachsen-geo.ts)
  ground: (c, _open, x, y) =>
    isGlut(c) ? { ...GLUT, top: glutTop(x, y) } : c.crust ? CRUST_3D : c.ground === 'ochre' ? ochreOf(c.color) : null,
  sheet: (world, _c, x, y) => glutSheet(world, x, y), // Lava fein wie Honig, runde Ufer (Aufgabe 16)
  flow: GLUT_FLOW,
  bedFrame: (c) => (c.biome === 'lava' ? LAVA_BED : null), // Kachelofen-Bett
  stamp: (packs) => `${lavaBridgeStamp(packs)}|${cairnStamp(packs)}`, // Brücke an, Steinmännchen gewachsen
  cool: coolNow, // Herdplatten-Nacht: Die Lava kühlt zur Bettzeit und nachts zu tiefem Bernstein ab (Aufgabe 9)
  // tiefer Bernstein auch im Glanz des fließenden Honigs (Aufgabe 16): Blau und Grün sinken mehr als Rot, so bleibt die
  // abgekühlte Lava deutlich anders als der helle Stein des Krustensaums (Aufgabe 18); Grün bleibt über Blau, nie Rot
  coolTint: COOL_TINT,
};
