// 3D-Teil des Welt-Pakets der Wolkenwelt: Was die 3D-Ansicht nur für die Wolkenwelt baut. Wolkentrog und Wolkenschale
// (leer oder voll; das Stück wird bei `feed`, `pour`, `pick` und `regrow` neu gebaut), Gieß-Wölkchen, Regenbogendach (vor der
// Figur durchsichtig), Wolkenklee und Regenbogenbüsche (mit oder ohne Beeren) (Quader aus mitwachsen-wolken-look.ts, wie in 2D), das Wolkenbett aus Wolkenbausch
// und der helle Himmel; seit #34 die Brückenschalter und der Schleier der blassen Brücken; seit #35 Wolkenhaufen und
// Wolkenschafe und die Sternchen; seit #26 Trampolin, Glitzerbrunnen, Sternenteich und Pusteblumen; seit #27 Blasenring und Zahlensteine. Die Inseln schweben: Unter ihnen liegt Himmel, ihre Seiten reichen bis −4 (`sky` in der
// 3D-Ansicht). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`,
// index.ts): im Build `_astro/welt-wolken-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { CLOUD_BED } from '../../../../data/games/mitwachsen-wolken';
import { WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { DrawDeco } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { wolkenBoxes } from './mitwachsen-wolken-look';
import { bridgeStamp, switchDeco, veilBoxes } from './mitwachsen-bruecken-look';
import { heapDeco, heapStamp, starDeco } from './mitwachsen-schafe-look';
import { playDeco, slideRails } from './mitwachsen-spielorte-look';
import { blaseDeco } from './mitwachsen-blase-look';
import { kitePole } from './mitwachsen-himmel';

const look: DrawDeco = (world, c, x, y) => wolkenBoxes(world, c, x, y);
const bowl: DrawDeco = (world, c, x, y, { picked }) => wolkenBoxes(world, c, x, y, `${x},${y}` in picked);

export const view3d: View3D = {
  gate: 'wolken',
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
    rainbowswitch: switchDeco, // Brückenschalter: an oder aus (#34)
    cloudheap: heapDeco, // Wolkenhaufen bis zum Wolkenschaf (#35)
    numstar: starDeco, // Sternchen mit Ziffer (#35)
    trampoline: playDeco, // Spielorte (#26): Trampolin, Glitzerbrunnen, Sternenteich, Pusteblume
    fountain: playDeco,
    starpond: playDeco,
    dandelion: playDeco,
    bubblering: blaseDeco, // Glitzerblase (#27): Blasenring und Zahlensteine
    cloudstone: blaseDeco,
  },
  ground: () => null, // Wolke und Regenbogen wie im Atlas (mitwachsen-geo.ts)
  // Schleier der blassen Brücken; Rinne der Regenbogenrutsche längs ihres Bogens (#175 Aufgabe D5)
  rails: (c, x, y, at, world) => veilBoxes(c, x, y, at, world) ?? slideRails(c, x, y, at, world),
  // geht eine Brücke an oder wächst ein Wolkenhaufen, baut 3D die Stücke neu (Schleier und goldener Rand fort, Schaf)
  stamp: (packs) => `${bridgeStamp(packs)}|${heapStamp(packs)}`,
  bedFrame: (c) => (c.biome === 'wolken' ? CLOUD_BED : null),
  air: { realm: 'wolken', sky: WOLKEN_COLORS.sky[0], mist: WOLKEN_COLORS.mist },
};
