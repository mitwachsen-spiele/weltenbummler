// Zeichenteile des Pilzwalds für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket des Pilzwalds. PZ0 (#298): die
// Körper der Pilz-Probe (mitwachsen-pilze-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der
// Entwickler-Schalter sie verlangt. PZ1 (Grundriss): Platzhalter für den Stiel des Weltenpilzes (Quader aus
// mitwachsen-pilze-look.ts, am Haken `drawDeco` des Kerns); Moos, Erdpfad und Tauteich zeichnet der Kern wie überall.
// PZ2 (Rand Pilzwall): Riesenpilze Stiel an Stiel mit der Moosbank davor (mitwachsen-pilzwall-look.ts), vor Figur und
// Tieren durchscheinend (`crowns`, wie Sandberge und Riff).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { probeBodies, type PilzProbe } from './mitwachsen-pilze-probe';
import { PILZE_DECOS, pilzBoxes } from './mitwachsen-pilze-look';
import { pilzwallDeco } from './mitwachsen-pilzwall-look';

/** Dinge des Pilzwalds: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => pilzBoxes(c, x, y);

/** Zeichenteile des Pilzwalds (Pilzwall, Platzhalter des Grundrisses); mit `probe` die Körper der Pilz-Probe rund um die Figur */
export const viewWith = (probe: PilzProbe | null): View2D => ({
  decos: {
    ...Object.fromEntries(PILZE_DECOS.map((d) => [d, look])),
    pilzwall: pilzwallDeco, // der Pilzwall am Rand: Riesenpilze Stiel an Stiel, davor die Moosbank (PZ2)
  },
  crowns: true, // Pilze des Pilzwalls vor Figur und Tieren scheinen durch (PZ2, wie Sandberge und Riff)
  ground: () => null,
  ...(probe && { bodies: (state, world) => probeBodies(probe, world, state.player.x, state.player.y) }),
});
