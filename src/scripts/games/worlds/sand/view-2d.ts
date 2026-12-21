// Zeichenteile der Wüstenwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wüste. Aufgabe 0 (#217):
// die Körper der Bildraten-Probe (mitwachsen-sand-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der
// Entwickler-Schalter sie verlangt. Aufgabe 2 (Grundriss): Platzhalter für Sandberge, Pyramide, Feuerschalen und
// Sandsteinfelsen (Quader aus mitwachsen-sand-look.ts, am Haken `drawDeco` des Kerns); Sand, Wege, Pflaster und Wasser
// zeichnet der Kern wie überall.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { probeBodies, type SandProbe } from './mitwachsen-sand-probe';
import { SAND_DECOS, sandBoxes } from './mitwachsen-sand-look';

/** Dinge der Wüste: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => sandBoxes(c, x, y);

/** Zeichenteile der Wüste (Platzhalter des Grundrisses); mit `probe` die Körper der Bildraten-Probe rund um die Figur */
export const viewWith = (probe: SandProbe | null): View2D => ({
  decos: Object.fromEntries(SAND_DECOS.map((d) => [d, look])),
  ground: () => null,
  ...(probe && { bodies: (state, _world, at) => probeBodies(probe, state.player.x, state.player.y, at) }),
});
