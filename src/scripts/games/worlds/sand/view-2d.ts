// Zeichenteile der Wüstenwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wüste. Aufgabe 2 (Grundriss,
// #217): Platzhalter für Pyramide, Feuerschalen und Sandsteinfelsen (Quader aus mitwachsen-sand-look.ts, am Haken
// `drawDeco` des Kerns); Sand, Wege, Pflaster und Wasser zeichnet der Kern wie überall. Aufgabe 2b (Rand Sandberge): die
// runden Dünen am Rand (mitwachsen-sand-berg-look.ts), durchscheinend, wo sie die Figur oder ein Tier verdecken
// (`crowns`, wie das Laub der Wald-Welt), und die Sandfahnen auf einigen Gipfeln als Körper (`bodies`, beide Ansichten).
// Aufgabe 0: mit dem Entwickler-Schalter dazu die Körper der Bildraten-Probe der Sturmglocke (mitwachsen-sand-probe.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { probeBodies, type SandProbe } from './mitwachsen-sand-probe';
import { plumeBodies } from './mitwachsen-sand-berg-look';
import { SAND_DECOS, sandBoxes } from './mitwachsen-sand-look';

/** Dinge der Wüste: Quader wie in 3D */
export const look: DrawDeco = (world, c, x, y) => sandBoxes(world, c, x, y);

/**
 * Zeichenteile der Wüste: Dinge, Dünen durchscheinend über Körpern, Sandfahnen um die Figur; mit `probe` dazu die Körper
 * der Bildraten-Probe
 */
export const viewWith = (probe: SandProbe | null): View2D => ({
  decos: Object.fromEntries(SAND_DECOS.map((d) => [d, look])),
  ground: () => null,
  crowns: true,
  bodies: (state, world, at) => [
    ...plumeBodies(world, state.player.x, state.player.y, at),
    ...probeBodies(probe, state.player.x, state.player.y, at),
  ],
});
