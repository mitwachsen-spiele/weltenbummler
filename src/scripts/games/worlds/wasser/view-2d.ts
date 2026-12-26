// Zeichenteile der Wasserwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wasserwelt. W0 (#235): die
// Körper der See-Probe (mitwachsen-wasser-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der Entwickler-Schalter
// sie verlangt. W1 (Grundriss): Platzhalter für Riff, Stege, Plankenbrücke und den Sockel des Leuchtturms (Quader aus
// mitwachsen-wasser-look.ts, am Haken `drawDeco` des Kerns); Strand, Wiese und Wasser zeichnet der Kern wie überall.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { probeBodies, type WasserProbe } from './mitwachsen-wasser-probe';
import { WASSER_DECOS, wasserBoxes } from './mitwachsen-wasser-look';

/** Dinge der Wasserwelt: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => wasserBoxes(c, x, y);

/** Zeichenteile der Wasserwelt (Platzhalter des Grundrisses); mit `probe` die Körper der See-Probe rund um die Figur */
export const viewWith = (probe: WasserProbe | null): View2D => ({
  decos: Object.fromEntries(WASSER_DECOS.map((d) => [d, look])),
  ground: () => null,
  ...(probe && { bodies: (state, _world, at) => probeBodies(probe, state.player.x, state.player.y, at) }),
});
