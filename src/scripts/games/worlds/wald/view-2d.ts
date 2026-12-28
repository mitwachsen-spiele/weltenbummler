// Zeichenteile der Wald-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wald-Welt. Aufgabe 1
// (Grundriss, #147): Stamm, Wurzeln und Wurzelbogen des Riesenbaums, Rinde des hohlen Baumfußes, Trittsteine und
// Biberdamm (Quader aus mitwachsen-wald-look.ts, am Haken `drawDeco` des Kerns). Aufgabe 2 (Rand): das Tannendickicht
// mit Dachplatte, Moospolstern und Nebel und das Blatt auf dem Ringweg (mitwachsen-wald-rand-look.ts). Aufgabe 3 (Feine
// Bäume): Spechtlöcher am Stamm, Krone des Riesenbaums und der hohle Baum mit Baumhaus und Laterne über dem Waldbett als
// große Dinge über mehrere Reihen (`wide`), die Blätterdecke auf dem Bett (`bedFrame`), und Laub wird durchscheinend, wo
// es Figur, Tiere oder Fahrzeuge verdeckt (`crowns`, mitwachsen-wald-baum-look.ts und mitwachsen-crowns.ts). Waldboden, Weg,
// Ringweg (Laub und Sand, `WALD_RING` im Kern), Wasser und die Bäume zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8,
// feine Baummodelle). Aufgabe 4 (Tiere): Biberburg und Weidenstumpf (Quader aus mitwachsen-wald-look.ts), die Eicheln
// im Futtertrog, wenn ein Eichelhäher auf der Wiese wohnt (`bodies`, gleich in 2D und 3D, mitwachsen-wald-tiere-look.ts),
// und der leise Ruf einer Art, die noch niemand getroffen hat (`score`, Ereignis `meet`). Die Tiere selbst zeichnet der
// Kern mit den Modellen aus dem Paket. Aufgabe 5 (Orte): Stapel Rindenschiffchen, Landeplatz, Laubhaufen,
// Klanghölzer und Baumscheiben des Zahlenpfads (`decos`), die Schiffchen, Hölzer und Antworten als Körper und ihre Töne
// (mitwachsen-wald-orte-look.ts). Aufgabe 6 (Eichelgondel): Station und Baumscheiben (`decos`), die Gondel auf der
// Station und unterwegs mit Seil, Ziffern und Bildern der Höhepunkte (`bodies`, gleich in 2D und 3D), ihre Töne an den
// Höhepunkten (`ambient`), zu ihren Ereignissen (`rideFx`) und der Baumscheiben (`score`, mitwachsen-gondel-look.ts).
// Aufgabe 7 (Traktor): Strohflecken, Strohballen, Anhänger und Traktor, die Beeren im Futtertrog (`bodies`, gleich in 2D
// und 3D), seine Töne (`rideFx`) und sein „Gute Nacht“ (`goodNight`, mitwachsen-traktor-look.ts). Aufgabe 8 (Wetter,
// Abend, Gute Nacht): Sonnenflecken, Blätterwind mit wachsendem Laubhaufen, Herbstregen und Pfützen, Licht im Baumhaus
// am Abend, das Blatt der guten Nacht (`bodies`), die jungen Spechte ducken sich am Abend in ihre Löcher (`away`), und
// im Waldbett ruft einmal der Waldkauz „hu-hu“ (`goodNight`, mitwachsen-wald-wetter-look.ts). Alles Wetter ist stumm.
// Aufgabe 9 (Öffnung): das goldene Blatt in der Nacht auf der Decke (`bodies`), der Specht auf dem Traktor und sein
// Flug ins Spechtloch (im Bild des Traktors), seine Töne (`heraldFx`), wie weit das Tor im Ritual offen ist (`ajar`) und
// was ihm fehlt (`lacks`, „Noch nicht“ an der Baumscheibe; mitwachsen-specht-look.ts, mitwachsen-ritual.ts).
// #161 Aufgabe B1: Die Krone des Riesenbaums ist ein flaches Blätterdach aus Kacheln (`wide`), die Kamera zoomt nicht
// mehr (kein Blickrahmen). Aufgabe B3: der Korb des Seilzugs mit Seil (`bodies`, gleich in 2D und 3D) und seine Töne
// (`rideFx`, mitwachsen-seilzug-look.ts); Loch und Galgen gehören zur Krone. Aufgabe B4: die Apfelnester oben auf der
// Krone (`bodies`, gleich in 2D und 3D, mitwachsen-wald-aepfel-look.ts), voll oder gesammelt. #168 Aufgabe C2: die Masten
// (`decos`) und das durchgehende Seil der Gondel in Stücken je Reihe (`wide`, mitwachsen-gondel-seil-look.ts). Aufgabe
// C4: die Baumrutsche, je Feld ihr Stück (`decos`), die Matte mit Kind und Glitzi (`bodies`, gleich in 2D und 3D) und ihr
// einziger Ton (`rideFx`, mitwachsen-rutsche-look.ts). #255 X6b: der runde Eingang zum Biberbau am Ufer vor der
// Biberburg (`bodies`, gleich in 2D und 3D, mitwachsen-biberbau-tuer-look.ts), nur mit `BIBERBAU_LIVE`. #255 X6e: die
// Damm-Aufgabe am Biberteich (Haufen, Lücken, Wasser, Seerosen, abends die Biberfamilie; mitwachsen-damm-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { WALD_DECOS, waldBoxes } from './mitwachsen-wald-look';
import { WALD_BED, WALD_WIDE, crownDeck, waldLandmarks } from './mitwachsen-wald-baum-look';
import { leafBox, thicketDeco } from './mitwachsen-wald-rand-look';
import { meetScore } from './mitwachsen-wald-tiere';
import { acornBodies } from './mitwachsen-wald-tiere-look';
import { ORTE_DECOS, orteBodies, orteDeco, orteScore } from './mitwachsen-wald-orte-look';
import { GONDEL_DECOS, KroneFx, gondelBodies, gondelDeco, gondelScore, kroneFx } from './mitwachsen-gondel-look';
import { SEIL_WIDE, mastDeco } from './mitwachsen-gondel-seil-look';
import { traktorBodies, traktorFx, traktorGoodNight } from './mitwachsen-traktor-look';
import { seilzugBodies, seilzugFx } from './mitwachsen-seilzug-look';
import { RUTSCHE_DECOS, rutscheBodies, rutscheDeco, rutscheFx } from './mitwachsen-rutsche-look';
import { appleBodies } from './mitwachsen-wald-aepfel-look';
import { waldNight, wetterBodies } from './mitwachsen-wald-wetter-look';
import { duckedAt } from './mitwachsen-wald-wetter';
import type { World } from '../../mitwachsen-world';
import { lacks, spechtBodies, spechtFx } from './mitwachsen-specht-look';
import { waldAjar } from './mitwachsen-ritual';
import { eingangBodies } from './mitwachsen-biberbau-tuer-look';
import { dammBodies, dammScore } from './mitwachsen-damm-look';

/** Die Welt, die das Bild zuletzt zeichnete: `away` fragt nur nach dem Feld (die Spechte ducken sich am Abend) */
let shown: World | undefined;

/** Töne der Eichelgondel aus dem Fortschritt ihrer Fahrt (nur an den Höhepunkten) */
const kroneSound = new KroneFx();

const wideAnchors = new WeakMap<World, readonly (readonly [number, number])[]>();
/**
 * Felder der großen Dinge in 2D (`View2D.wide.at`, fragt jedes Bild): Krone und Baumhaus, dahinter die Stücke des Seils;
 * je Welt einmal zusammengesetzt. Die Felder des Seils weichen denen des Walds aus (`ropeAnchors`), keins doppelt
 */
function wideAt(world: World): readonly (readonly [number, number])[] {
  let out = wideAnchors.get(world);
  if (!out) wideAnchors.set(world, (out = [...WALD_WIDE.at(world), ...SEIL_WIDE.at(world)]));
  return out;
}

/** Dinge der Wald-Welt: Quader wie in 3D */
export const look: DrawDeco = (world, c, x, y) => waldBoxes(world, c, x, y);

/** Zeichenteile der Wald-Welt */
export const view: View2D = {
  decos: {
    ...Object.fromEntries(WALD_DECOS.map((d) => [d, look])),
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, orteDeco])), // Orte, die antworten (Aufgabe 5)
    ...Object.fromEntries(GONDEL_DECOS.map((d) => [d, gondelDeco])), // Station und Baumscheiben (Aufgabe 6)
    gondelmast: mastDeco, // Masten des Seils (#168 Aufgabe C2)
    ...Object.fromEntries(RUTSCHE_DECOS.map((d) => [d, rutscheDeco])), // Baumrutsche (#168 Aufgabe C4)
    dickicht: thicketDeco,
  },
  ground: (c, x, y) => leafBox(c, x, y), // ein Blatt auf dem Ringweg
  bedFrame: (c) => (c.biome === 'wald' ? WALD_BED : null), // Blätterdecke
  // Krone des Riesenbaums, Baumhaus; das Seil der Gondel in Stücken je Reihe (#168 Aufgabe C2)
  wide: {
    at: wideAt,
    draw: (world, x, y) => WALD_WIDE.draw(world, x, y) ?? SEIL_WIDE.draw(world, x, y),
  },
  landmarks: waldLandmarks, // das Blätterdach kommt als Ganzes aus dem Nebel (2D wie 3D)
  crowns: true,
  deck: crownDeck, // oben auf der Krone: Höhencheck des Durchscheinens (#168 Aufgabe C1)
  // Eicheln im Futtertrog (Aufgabe 4); Klanghölzer, Rindenschiffchen und die Antworten der Orte (Aufgabe 5); die
  // Eichelgondel (Aufgabe 6); der Traktor mit Strohflecken, Strohballen und Beeren im Futtertrog (Aufgabe 7); Wetter,
  // Licht im Baumhaus und das Blatt der guten Nacht (Aufgabe 8); das goldene Blatt, wenn der Specht fällig wird (Aufgabe 9)
  bodies: (state, world, at) => {
    shown = world;
    return [
      ...wetterBodies(state, world, at),
      ...acornBodies(state, world),
      ...orteBodies(state, world, at),
      ...gondelBodies(state, world, at),
      ...traktorBodies(state, world, at),
      ...spechtBodies(state, world, at),
      ...seilzugBodies(state, world, at), // der Korb des Seilzugs (#161 Aufgabe B3)
      ...rutscheBodies(state, world, at), // die Matte der Baumrutsche (#168 Aufgabe C4)
      ...appleBodies(state, world), // die Apfelnester auf der Krone (#161 Aufgabe B4)
      ...eingangBodies(state, world, at), // der runde Eingang zum Biberbau (#255 X6b), nur mit `BIBERBAU_LIVE`
      ...dammBodies(state, world, at), // die Damm-Aufgabe am Biberteich (#255 X6e), nur mit `BIBERBAU_LIVE`
    ];
  },
  ambient: (world, state) => kroneSound.ambient(world, state), // die Höhepunkte der Gondel unterwegs
  // eine Art, die noch niemand getroffen hat, ruft leise mit ihrer Stimme (Aufgabe 4); die Orte (Aufgabe 5); die
  // Baumscheiben der Gondel (Aufgabe 6)
  score: (e) => (e.type === 'meet' ? meetScore(e.voice) : (orteScore(e) ?? gondelScore(e) ?? dammScore(e))),
  rideFx: (e, state) => kroneFx(e, state) ?? traktorFx(e) ?? seilzugFx(e) ?? rutscheFx(e),
  // im Waldbett der Waldkauz (Aufgabe 8), sonst der Traktor in Sichtweite des Lichtungsbetts (Aufgabe 7)
  goodNight: (state, world) => waldNight(state, world) ?? traktorGoodNight(state, world),
  // am Abend ducken sich die jungen Spechte in ihre Löcher im Riesenbaum (Aufgabe 8)
  away: (x, y) => !!shown && duckedAt(shown, x, y),
  heraldFx: (e) => spechtFx(e), // der alte Specht (Aufgabe 9)
  ajar: (state, reduced) => waldAjar(state, reduced), // das Tor im Spechtbaum im Ritual (Aufgabe 9)
  lacks, // „Noch nicht“ an der Baumscheibe: eine Art, sonst der alte Specht (Aufgabe 9)
};
