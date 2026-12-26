// Zeichenteile der Wasserwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wasserwelt. W0 (#235):
// noch keine eigenen Dinge, nur die Körper der See-Probe (mitwachsen-wasser-probe.ts), die beide Ansichten zeichnen
// (`bodies`), wenn der Entwickler-Schalter sie verlangt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { View2D } from '../../mitwachsen-view';
import { probeBodies, type WasserProbe } from './mitwachsen-wasser-probe';

/** Zeichenteile der Wasserwelt; mit `probe` die Körper der See-Probe rund um die Figur */
export const viewWith = (probe: WasserProbe | null): View2D => ({
  decos: {},
  ground: () => null,
  ...(probe && { bodies: (state, _world, at) => probeBodies(probe, state.player.x, state.player.y, at) }),
});
