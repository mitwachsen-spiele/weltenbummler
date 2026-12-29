// 3D-Teil des Welt-Pakets der Wüstenwelt: Was die 3D-Ansicht nur für die Wüste baut. Aufgabe 0 (#217): die Körper der
// Bildraten-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. Aufgabe 2 (Grundriss): die Platzhalter
// für Pyramide, Feuerschalen und Sandsteinfelsen wie in 2D (mitwachsen-sand-look.ts); Sand, Wege, Pflaster und Wasser
// wie im Atlas. Aufgabe 2b: die runden Dünen am Rand wie in 2D (ohne die Säulen innen im Wall, die nur 2D braucht), als
// Laub (`see`): Vor der Figur und, mit `crowns` wie in
// 2D, vor Tieren und Fahrzeugen lässt der Durchblick des Shaders sie durchscheinen; die Sandfahnen kommen halb
// durchsichtig aus `View2D.bodies` (je Stufe ein Modell). Braucht
// Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-sand-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Aufgabe 3 (Zuhause): die Oase ums Zeltbett wie in 2D (mitwachsen-sand-oase-look.ts) und das niedrige Zeltbett.
// Aufgabe 5 (Orte, die antworten): Klangkrüge, Sandburg, Kakteen, Erdmännchenbau und Halte wie in 2D
// (mitwachsen-sand-orte-look.ts); was sich bewegt, kommt als Körper aus `View2D.bodies`. Die Fußspuren im Sand wie in 2D
// (mitwachsen-sand-spuren.ts) als Mesh (`layer`, mitwachsen-footprints-3d.ts). Aufgabe 6: die Dünenrutsche, je Feld ihr
// Stück wie in 2D (mitwachsen-sand-rutsche-look.ts); die Schale kommt als Körper aus `View2D.bodies`. Aufgabe 8: das
// Bohlengleis der Dattelbahn wie in 2D (`rails`, mitwachsen-dattelbahn-look.ts); die Bahn kommt aus `View2D.bodies`.
// Aufgabe 11: die große Pyramide je Feld als Säule bis zu ihrer Stufe, durchscheinend vor der Figur (`see`; 2D zeichnet
// sie je Reihe), und die Feuerschalen (mitwachsen-sand-pyramide-look.ts, mitwachsen-sand-feuer-look.ts); Feuer,
// Sturmglocke und Tür als Körper aus `View2D.bodies`. Aufgabe 11b: die Buddelstellen ganz als Körper aus
// `View2D.bodies` (sie ändern sich mit dem Spielstand), keine festen Quader. Review B: die weichen Dünen wie in 2D
// (`swell`, ohne die Säule unter der Düne), der helle Pfad mit Kamel-Hufen (`ground`), der Felsen rund und geschichtet.
// #336 R2: Windrippeln, Tonpfanne und Kies als flache Zeichen (`ground`, mitwachsen-sand-boden.ts) und die festen Gruppen
// wie in 2D (`decos`, mitwachsen-sand-gruppen-look.ts); Gras, Steppenläufer und Sandrose aus `View2D.bodies`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import { footLayer } from '../../mitwachsen-footprints-3d';
import type { View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { SAND_BED } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { SAND_DECOS, sandBoxes } from './mitwachsen-sand-look';
import { OASE_DECOS, oaseBoxes } from './mitwachsen-sand-oase-look';
import { ORTE_DECOS, orteDeco } from './mitwachsen-sand-orte-look';
import { SPUR_RGB, sandPrints } from './mitwachsen-sand-spuren';
import { DUENEN_DECOS, duenenDeco } from './mitwachsen-sand-rutsche-look';
import { bahnRails } from './mitwachsen-dattelbahn-look';
import { BUDDEL_DECOS, buddelDeco } from './mitwachsen-sand-buddel-look';
import { swellBoxes } from './mitwachsen-sand-duene-look';
import { onPfad, pfadOf } from './mitwachsen-sand-pfad';
import { bodenGround } from './mitwachsen-sand-boden';
import { GRUPPEN_DECOS, gruppenDeco } from './mitwachsen-sand-gruppen-look';

const look: DrawDeco = (world, c, x, y) => sandBoxes(world, c, x, y, '3d'); // ohne die Säulen innen im Wall (Füllrate)
/** Dinge der Oase (Aufgabe 3) wie in 2D; das Rad des Brunnens kommt als Körper aus `View2D.bodies` */
const oase: DrawDeco = (world, c, x, y, at) => oaseBoxes(world, c, x, y, at);

export const view3d: View3D = {
  gate: 'sand',
  decos: {
    ...Object.fromEntries(SAND_DECOS.map((d) => [d, look])),
    ...Object.fromEntries(OASE_DECOS.map((d) => [d, oase])),
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, orteDeco])),
    ...Object.fromEntries(DUENEN_DECOS.map((d) => [d, duenenDeco])), // Dünenrutsche (Aufgabe 6)
    ...Object.fromEntries(BUDDEL_DECOS.map((d) => [d, buddelDeco])), // Buddelstellen (Aufgabe 11b): als Körper
    ...Object.fromEntries(GRUPPEN_DECOS.map((d) => [d, gruppenDeco])), // feste Gruppen (#336 R2)
  },
  // der helle Pfad mit Kamel-Hufen (#217 Review B); Windrippeln, Tonpfanne, Kies (#336 R2)
  ground: (c, _open, x, y) => (onPfad(c) ? pfadOf(x, y) : bodenGround(c, x, y)),
  swell: (world, c, x, y) => swellBoxes(world, c, x, y, '3d'), // die weichen Dünen im Inneren (#217 Review B)
  rails: bahnRails, // das Bohlengleis der Dattelbahn (Aufgabe 8), wie in 2D
  bedFrame: (c) => (c.biome === 'sand' ? SAND_BED : null), // niedriges Zeltbett (Aufgabe 3)
  layer: footLayer(sandPrints, SPUR_RGB), // Fußspuren im Sand, je Bild nachgeführt (Aufgabe 5, Spurenfeld)
  crowns: true, // die Dünen vorn scheinen auch vor Tieren und Fahrzeugen durch, wie in 2D (`View2D.crowns`)
};
