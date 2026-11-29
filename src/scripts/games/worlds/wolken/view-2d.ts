// Zeichenteile der Wolkenwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wolkenwelt: Wolkentrog und
// Wolkenschale (leer oder voll), Gieß-Wölkchen, Regenbogendach, Wolkenklee und Regenbogenbüsche (Quader aus mitwachsen-wolken-look.ts, je
// Deko-Art an den Haken `drawDeco` des Kerns gehängt), der helle Himmel hinter der Welt (`heaven`, zwischen den Inseln
// scheint er durch) und ein weicher Fleck unter Trog, Schale und Busch; Glitzi, der Bote: Bild und Ton zu seinen
// Ereignissen (`heraldFx`), sein Umriss als fehlender Schritt am Wolkentor (`lacks`) und das Tor im Glitzerfeuer
// (`ajar`, mitwachsen-drache-look.ts); Glitzi als Fahrzeug mit Sattel am Halt und im Flug samt Tönen (`bodies`,
// `rideFx`, mitwachsen-flight-look.ts); die Trage-Wölkchen (mitwachsen-ferry-look.ts) und der Ruf der neuen Freunde
// (`score`, mitwachsen-freunde.ts); Brückenschalter, Schleier der blassen Brücken, der laufende Regenbogen und die Töne
// der Brücken (mitwachsen-bruecken-look.ts). Wetter, Sonnenregen und Regenbogen kommen später
// (Plan docs/games/wolkenwelt.md, Lieferung 8).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { wolkenBoxes } from './mitwachsen-wolken-look';
import { dracheFx, glitterAjar, lacks } from './mitwachsen-drache-look';
import { flightBodies, flightFx } from './mitwachsen-flight-look';
import { ferryBodies, ferryFx } from './mitwachsen-ferry-look';
import { friendsScore } from './mitwachsen-freunde';
import { scaleScore, stripeScore, sweepBodies, switchDeco, veilBoxes } from './mitwachsen-bruecken-look';

/** Dinge der Wolkenwelt: Quader wie in 3D */
export const look: DrawDeco = (world, c, x, y) => wolkenBoxes(world, c, x, y);
/**
 * Wolkentrog und Wolkenschale: voll, seit die Figur sie gefüllt hat (`picked` merkt den Takt), bis die Tiere sie leeren;
 * Regenbogenbusch: ohne Beeren, seit sie gepflückt sind, bis sie nachwachsen
 */
export const bowl: DrawDeco = (world, c, x, y, { picked }) => wolkenBoxes(world, c, x, y, `${x},${y}` in picked);

/** Zeichenteile der Wolkenwelt */
export const view: View2D = {
  decos: {
    cloudtrough: bowl,
    cloudbowl: bowl,
    raincloud: look,
    rainbowroof: look,
    cloudclover: look,
    rainbowbush: bowl,
    rainbowswitch: switchDeco,
  },
  ground: () => null,
  rails: veilBoxes, // Schleier der blassen Brücken
  // weicher Fleck unter Trog und Schale (das Gieß-Wölkchen schwebt, die Rückwand ist selbst Wolke)
  foot: (_world, c, x, y) =>
    c.deco === 'cloudtrough' || c.deco === 'cloudbowl' || c.deco === 'rainbowbush'
      ? [x + 0.5, y + 0.5, c.h, 0.42, 0.32]
      : null,
  heaven: WOLKEN_COLORS.sky,
  heraldFx: (e) => dracheFx(e),
  // Glitzi als Fahrzeug: mit Sattel am Halt und im Flug (mitwachsen-flight-look.ts); die Trage-Wölkchen
  // (mitwachsen-ferry-look.ts)
  // der Regenbogen, der über eine Brücke läuft (mitwachsen-bruecken-look.ts)
  bodies: (state, world, at) => [
    ...flightBodies(state, world, at),
    ...ferryBodies(state, world, at),
    ...sweepBodies(state, world, at),
  ],
  rideFx: (e) => flightFx(e) ?? ferryFx(e),
  // Ruf der neuen Freunde, Tonleiter einer Brücke, die angeht, Glockenton eines Farbstreifens
  score: (e) =>
    e.type === 'friends'
      ? friendsScore()
      : e.type === 'bridge'
        ? scaleScore()
        : e.type === 'stripe'
          ? stripeScore(e.band)
          : undefined,
  lacks,
  ajar: (state, reduced) => glitterAjar(state, reduced),
};
