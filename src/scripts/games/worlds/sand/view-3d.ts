// 3D-Teil des Welt-Pakets der Wüstenwelt: Was die 3D-Ansicht nur für die Wüste baut. Aufgabe 0 (#217): die Körper der
// Bildraten-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. Aufgabe 2 (Grundriss): die Platzhalter
// für Pyramide, Feuerschalen und Sandsteinfelsen wie in 2D (mitwachsen-sand-look.ts); Sand, Wege, Pflaster und Wasser
// wie im Atlas. Aufgabe 2b: die runden Dünen am Rand wie in 2D (ohne die Säulen innen im Wall, die nur 2D braucht), als
// Laub (`see`): Vor der Figur und, mit `crowns` wie in
// 2D, vor Tieren und Fahrzeugen lässt der Durchblick des Shaders sie durchscheinen; die Sandfahnen kommen halb
// durchsichtig aus `View2D.bodies` (je Stufe ein Modell). Braucht
// Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-sand-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { SAND_DECOS, sandBoxes } from './mitwachsen-sand-look';

const look: DrawDeco = (world, c, x, y) => sandBoxes(world, c, x, y, '3d'); // ohne die Säulen innen im Wall (Füllrate)

export const view3d: View3D = {
  gate: 'sand',
  decos: Object.fromEntries(SAND_DECOS.map((d) => [d, look])),
  ground: () => null,
  crowns: true, // die Dünen vorn scheinen auch vor Tieren und Fahrzeugen durch, wie in 2D (`View2D.crowns`)
};
