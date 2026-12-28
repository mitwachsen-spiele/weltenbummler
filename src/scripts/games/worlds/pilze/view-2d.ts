// Zeichenteile des Pilzwalds für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket des Pilzwalds. PZ0 (#298): noch
// keine eigenen Dinge, nur die Körper der Pilz-Probe (mitwachsen-pilze-probe.ts), die beide Ansichten zeichnen
// (`bodies`), wenn der Entwickler-Schalter sie verlangt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { View2D } from '../../mitwachsen-view';
import { probeBodies, type PilzProbe } from './mitwachsen-pilze-probe';

/** Zeichenteile des Pilzwalds; mit `probe` die Körper der Pilz-Probe rund um die Figur */
export const viewWith = (probe: PilzProbe | null): View2D => ({
  decos: {},
  ground: () => null,
  ...(probe && { bodies: (state, world) => probeBodies(probe, world, state.player.x, state.player.y) }),
});
