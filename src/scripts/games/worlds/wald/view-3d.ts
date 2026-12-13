// 3D-Teil des Welt-Pakets der Wald-Welt: Was die 3D-Ansicht nur für die Wald-Welt baut. Aufgabe 1 (Grundriss, #147):
// Stamm, Wurzeln und Wurzelbogen des Riesenbaums, Rinde des hohlen Baumfußes, Trittsteine und Biberdamm (Quader aus
// mitwachsen-wald-look.ts, wie in 2D). Aufgabe 2 (Rand): das Tannendickicht aus einfachen Quadern mit Dachplatte,
// Moospolstern und Nebel, der Ringweg aus Laub und Sand mit seinen Blättern und die Luft der Wald-Welt (Waldnebel,
// mitwachsen-wald-rand-look.ts). Aufgabe 3 (Feine Bäume): Spechtlöcher, Krone des Riesenbaums, hohler Baum mit Baumhaus
// und Laterne (mitwachsen-wald-baum-look.ts, im Stück ihres Felds), Blätterdecke auf dem Bett, und das Laub wird auch vor
// den nächsten Tieren und Fahrzeugen durchsichtig (`crowns`). Braucht Three.js (wie die 3D-Ansicht) und kommt darum
// erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build `_astro/welt-wald-3d.<hash>.js` mit eigener
// Grenze (scripts/verify-bundles.ts). Aufgabe 5: die Dinge der Orte (mitwachsen-wald-orte-look.ts, wie in 2D). Aufgabe 6:
// Station und Baumscheiben der Eichelgondel (mitwachsen-gondel-look.ts; die Gondel selbst zeichnet die Ebene der Körper).
// #168 Aufgabe C2: Masten und das durchgehende Seil, je Stück am nächsten Mast oder an der Station gebaut
// (mitwachsen-gondel-seil-look.ts). #168 Aufgabe C4: die Baumrutsche, je Feld ihr Stück wie in 2D
// (mitwachsen-rutsche-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { WALD_DECOS, waldBoxes } from './mitwachsen-wald-look';
import { WALD_BED, crownDeck, waldCanopy, waldWide } from './mitwachsen-wald-baum-look';
import { WALD_AIR, ringOf, thicketDeco } from './mitwachsen-wald-rand-look';
import { ORTE_DECOS, orteDeco } from './mitwachsen-wald-orte-look';
import { GONDEL_DECOS } from './mitwachsen-gondel-look';
import { seilDeco3d } from './mitwachsen-gondel-seil-look';
import { RUTSCHE_DECOS, rutscheDeco } from './mitwachsen-rutsche-look';

/** Dinge der Wald-Welt wie in 2D, dazu am selben Feld ihr großes Ding (Krone, Baumhaus): In 3D gibt es keine Reihen */
const look: DrawDeco = (world, c, x, y) => {
  const own = waldBoxes(world, c, x, y);
  const wide = waldWide(world, c, x, y);
  return wide ? [...(own ?? []), ...wide] : own;
};

export const view3d: View3D = {
  gate: 'wald',
  air: WALD_AIR,
  decos: {
    ...Object.fromEntries(WALD_DECOS.map((d) => [d, look])),
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, orteDeco])), // Orte, die antworten (Aufgabe 5)
    ...Object.fromEntries(GONDEL_DECOS.map((d) => [d, seilDeco3d])), // Station und Baumscheiben (Aufgabe 6)
    gondelmast: seilDeco3d, // Masten, an ihnen und an der Station die Stücke des Seils (#168 Aufgabe C2)
    ...Object.fromEntries(RUTSCHE_DECOS.map((d) => [d, rutscheDeco])), // Baumrutsche (#168 Aufgabe C4)
    dickicht: thicketDeco,
  },
  // Ringweg in Laub und Sand wie in 2D; Waldboden, Waldweg und Wasser wie im Atlas (mitwachsen-geo.ts)
  ground: (c, _open, x, y) => (c.trail && c.biome === 'wald' ? ringOf(x, y) : null),
  bedFrame: (c) => (c.biome === 'wald' ? WALD_BED : null), // Blätterdecke
  crowns: true,
  canopy: waldCanopy, // Riesenbaum und hohler Baum: Laub vor einem Tier zählt für den Durchblick zuerst
  deck: crownDeck, // oben auf der Krone: Höhencheck des Durchblicks (#168 Aufgabe C1)
};
