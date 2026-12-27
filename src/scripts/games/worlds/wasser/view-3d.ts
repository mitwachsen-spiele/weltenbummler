// 3D-Teil des Welt-Pakets der Wasserwelt: Was die 3D-Ansicht nur für die Wasserwelt baut. W0 (#235): Die Körper der
// See-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. W1 (Grundriss): die Platzhalter für
// Stege, Plankenbrücke und den Sockel des Leuchtturms wie in 2D (mitwachsen-wasser-look.ts); Strand, Wiese und Wasser wie
// im Atlas. W4 (Zuhause): Pfahlhaus, Kokospalmen, Seegras und Tröge wie in 2D (mitwachsen-wasser-home-look.ts) und das
// Bett aus Treibholz. W2: das Riff am Rand wie in 2D (mitwachsen-wasser-riff-look.ts), vor der Figur
// durchscheinend (`see`). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will
// (`pack.view3d`, index.ts): im Build `_astro/welt-wasser-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// W7: Rutschfelsen, Treppe, Startplatz, Rinne und Planschbecken wie in 2D (mitwachsen-wasser-rutsche-look.ts); die
// Schale kommt als Körper aus `View2D.bodies`. W8: der Möwenfelsen wie in 2D (mitwachsen-wasser-boot-look.ts); Boot und
// Fenster unter Wasser kommen als Körper aus `View2D.bodies`. W3 (Wasserbild): Das Wasser des Sees schimmert langsam im
// Shader, am Ufer liegt ein heller Schaumstreifen (`shimmer`, mitwachsen-wasser-bild.ts). W6: Gezeitenbecken, Lagune
// und Schilf unten wie in 2D (mitwachsen-wasser-orte-look.ts); Leuchtturm, Wasserfall, obere Halme und Flaschenpost kommen
// als Körper aus `View2D.bodies`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { Ground, View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { WASSER_BED } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { WASSER_DECOS, wasserBoxes } from './mitwachsen-wasser-look';
import { HOME_DECOS, deckFloor, homeBoxes } from './mitwachsen-wasser-home-look';
import { riffDeco } from './mitwachsen-wasser-riff-look';
import { MUSCHEL_DECOS, muschelDeco } from './mitwachsen-wasser-rutsche-look';
import { rockDeco } from './mitwachsen-wasser-boot-look';
import { shimmerMarks } from './mitwachsen-wasser-bild';
import { ORTE_DECOS, orteDeco } from './mitwachsen-wasser-orte-look';

const look: DrawDeco = (_world, c, x, y) => wasserBoxes(c, x, y);
/** Boden des Pfahlhauses (W4): Kachel aus Brettern statt eines Quaders über dem Boden (Füllrate, gemessen im Plan) */
const DECK: Ground = { tiles: ['planks', 'planks', 'planks'] };
/** Dinge des Zuhauses (W4) wie in 2D */
const home: DrawDeco = (world, c, x, y, at) => homeBoxes(world, c, x, y, at);

export const view3d: View3D = {
  gate: 'wasser',
  decos: {
    ...Object.fromEntries(WASSER_DECOS.map((d) => [d, look])),
    ...Object.fromEntries(HOME_DECOS.map((d) => [d, home])),
    riff: riffDeco, // das Riff am Rand wie in 2D (W2), vor der Figur durchscheinend (`see`)
    ...Object.fromEntries(MUSCHEL_DECOS.map((d) => [d, muschelDeco])), // Muschelrutsche (W7)
    moewenfels: rockDeco, // der Möwenfelsen (W8), wie in 2D
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, orteDeco])), // Gezeitenbecken, Lagune, Schilf (W6), wie in 2D
  },
  ground: (c) => (deckFloor(c) ? DECK : null),
  bedFrame: (c) => (c.biome === 'wasser' ? WASSER_BED : null), // Bett aus Treibholz im Pfahlhaus (W4)
  shimmer: shimmerMarks, // das Wasser schimmert, Schaum am Ufer (W3)
  crowns: true, // die Felsen vorn scheinen auch vor Tieren und Booten durch, wie in 2D (`View2D.crowns`)
};
