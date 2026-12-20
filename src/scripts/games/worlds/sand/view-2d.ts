// Zeichenteile der Wüstenwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wüste. Aufgabe 0 (#217):
// noch keine eigenen Dinge, nur die Körper der Bildraten-Probe (mitwachsen-sand-probe.ts), die beide Ansichten zeichnen
// (`bodies`), wenn der Entwickler-Schalter sie verlangt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { View2D } from '../../mitwachsen-view';
import { probeBodies, type SandProbe } from './mitwachsen-sand-probe';

/** Zeichenteile der Wüste; mit `probe` die Körper der Bildraten-Probe rund um die Figur */
export const viewWith = (probe: SandProbe | null): View2D => ({
  decos: {},
  ground: () => null,
  ...(probe && { bodies: (state, _world, at) => probeBodies(probe, state.player.x, state.player.y, at) }),
});
