// Zeichenteile der Wolkenwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wolkenwelt: Wolkentrog und
// Wolkenschale (leer oder voll), Gieß-Wölkchen, Regenbogendach, Wolkenklee und Regenbogenbüsche (Quader aus mitwachsen-wolken-look.ts, je
// Deko-Art an den Haken `drawDeco` des Kerns gehängt), der helle Himmel hinter der Welt (`heaven`, zwischen den Inseln
// scheint er durch) und ein weicher Fleck unter Trog, Schale und Busch; Glitzi, der Bote: Bild und Ton zu seinen
// Ereignissen (`heraldFx`), sein Umriss als fehlender Schritt am Wolkentor (`lacks`) und das Tor im Glitzerfeuer
// (`ajar`, mitwachsen-drache-look.ts); Glitzi als Fahrzeug mit Sattel am Halt und im Flug samt Tönen (`bodies`,
// `rideFx`, mitwachsen-flight-look.ts); die Trage-Wölkchen (mitwachsen-ferry-look.ts) und der Ruf der neuen Freunde
// (`score`, mitwachsen-freunde.ts); Brückenschalter, Schleier der blassen Brücken, der laufende Regenbogen und die Töne
// der Brücken (mitwachsen-bruecken-look.ts); Wolkenhaufen und Wolkenschafe, Sternchen samt Ziffer über der Figur und ihre
// Töne (mitwachsen-schafe-look.ts); Trampolin, Rutsche, Glitzerbrunnen, Sternenteich und Pusteblumen samt Tönen
// (mitwachsen-spielorte-look.ts), die Festfahrt mit großem Regenbogen und erstem Stern (mitwachsen-fest-look.ts), seit U7
// (#51) Wolkentürmchen und treibende Wölkchen über dem Himmel (mitwachsen-himmel.ts), seit #27 die Glitzerblase mit
// Blasenring, Zahlensteinen und Regenbogenring (mitwachsen-blase-look.ts), seit #28 Sonnenregen, kleiner Regenbogen samt
// Niesen des Gieß-Wölkchens und die Sterne am Regenbogendach mit „Gute Nacht, Sterne“ (mitwachsen-regen-look.ts), seit
// #71 der Papierdrache am Pfahl (mitwachsen-himmel.ts) und das Rad des Pfaus (mitwachsen-spielorte-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { wolkenBoxes } from './mitwachsen-wolken-look';
import { dracheFx, glitterAjar, lacks, wingBodies } from './mitwachsen-drache-look';
import { flightBodies, flightFx } from './mitwachsen-flight-look';
import { ferryBodies, ferryFx } from './mitwachsen-ferry-look';
import { friendsScore } from './mitwachsen-freunde';
import { scaleScore, stripeScore, sweepBodies, switchDeco, veilBoxes } from './mitwachsen-bruecken-look';
import { BLEAT, bleatAmbient, heapDeco, sheepScore, starBodies, starDeco, starScore } from './mitwachsen-schafe-look';
import {
  DANDELION,
  FOUNTAIN,
  bounceScore,
  fanAmbient,
  fanBodies,
  playDeco,
  pondScore,
  slideBodies,
  slideFx,
  slideRails,
} from './mitwachsen-spielorte-look';
import { feastBodies, feastFx } from './mitwachsen-fest-look';
import { driftBodies, kiteBodies, kitePole } from './mitwachsen-himmel';
import { blaseBodies, blaseDeco, blaseFx, stoneScore } from './mitwachsen-blase-look';
import { ShowerSound, regenBodies, starsNight } from './mitwachsen-regen-look';
import { aufzugBodies } from './mitwachsen-wolkenschloss-tuer-look';

/** Töne des Sonnenregens: „tipp-tipp“ beim Beginn, „Hatschi!“ und Regenbogen am Ende (je Schauer einmal) */
const shower = new ShowerSound();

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
    cloudflower: look, // Füllung (U5 #49)
    stardust: look,
    starlantern: look,
    cloudtower: look, // Wolkentürmchen (U7 #51)
    kitepole: kitePole, // Pfahl des Papierdrachen (#71)
    rainbowbush: bowl,
    rainbowswitch: switchDeco,
    cloudheap: heapDeco,
    numstar: starDeco,
    trampoline: playDeco,
    fountain: playDeco,
    starpond: playDeco,
    dandelion: playDeco,
    bubblering: blaseDeco, // Glitzerblase (#27): Blasenring und Zahlensteine
    cloudstone: blaseDeco,
  },
  ground: () => null,
  // Schleier der blassen Brücken; Rinne der Regenbogenrutsche längs ihres Bogens (#175 Aufgabe D5)
  rails: (c, x, y, at, world) => veilBoxes(c, x, y, at, world) ?? slideRails(c, x, y, at, world),
  // weicher Fleck unter Trog und Schale (das Gieß-Wölkchen schwebt, die Rückwand ist selbst Wolke)
  foot: (_world, c, x, y) =>
    c.deco === 'cloudtrough' || c.deco === 'cloudbowl' || c.deco === 'rainbowbush' || c.deco === 'cloudtower'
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
    ...starBodies(state, world),
    ...slideBodies(state, world, at),
    ...feastBodies(state, world, at),
    ...driftBodies(state, world, at), // treibende Wölkchen über dem Himmel (U7 #51)
    ...kiteBodies(state, world, at), // Papierdrache am Pfahl (#71)
    ...fanBodies(state, world, at), // Rad des Pfaus (#71)
    ...blaseBodies(state, world, at), // die Glitzerblase und ihr Regenbogenring (#27)
    ...regenBodies(state, world, at), // Sonnenregen, kleiner Regenbogen, Sterne am Regenbogendach (#28)
    ...wingBodies(state, world), // im Kachelofen-Bett der Lava-Welt deckt er sich mit einem Flügel zu (#96, Aufgabe 10)
    ...aufzugBodies(state, world, at), // das Aufzug-Wölkchen zum Wolkenschloss (#255 X5b), nur mit `WOLKENSCHLOSS_LIVE`
  ],
  // die Festfahrt ist Glitzis Fest: vor seinen gewohnten Tönen
  rideFx: (e, state) => feastFx(e, state) ?? flightFx(e) ?? ferryFx(e) ?? slideFx(e) ?? blaseFx(e, state),
  // Ruf der neuen Freunde, Tonleiter einer Brücke, die angeht, Glockenton eines Farbstreifens; ein Wolkenhaufen wächst,
  // ein Wolkenschaf blökt, ein Sternchen klingt
  score: (e) => {
    if (e.type === 'friends') return friendsScore();
    if (e.type === 'bridge') return scaleScore();
    if (e.type === 'stripe') return stripeScore(e.band);
    if (e.type === 'sheep') return sheepScore(e.stage);
    if (e.type === 'bleat') return [...BLEAT];
    if (e.type === 'bounce') return bounceScore(e.n);
    if (e.type === 'fountain') return [...FOUNTAIN];
    if (e.type === 'pond') return pondScore(e.n);
    if (e.type === 'dandelion') return [...DANDELION];
    if (e.type === 'cloudstone') return stoneScore(e.n);
    return e.type === 'numstar' ? starScore(e.n) : undefined;
  },
  // ein fertiges Wolkenschaf blökt ab und zu, wenn die Figur nah ist; Töne des Sonnenregens (#28)
  ambient: (world, state, now, explored) => [
    ...bleatAmbient(world, state, now, explored),
    ...shower.take(world, state, explored),
    ...fanAmbient(state), // das Rad des Pfaus geht auf (#71)
  ],
  goodNight: starsNight, // im Wolkenbett: „Gute Nacht, Sterne“ (#28)
  lacks,
  ajar: (state, reduced) => glitterAjar(state, reduced),
};
