// Zeichenteile des Pilzwalds für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket des Pilzwalds. PZ0 (#298): die
// Körper der Pilz-Probe (mitwachsen-pilze-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der
// Entwickler-Schalter sie verlangt. PZ1 (Grundriss): Platzhalter für den Stiel des Weltenpilzes (Quader aus
// mitwachsen-pilze-look.ts, am Haken `drawDeco` des Kerns); Moos, Erdpfad und Tauteich zeichnet der Kern wie überall.
// PZ2 (Rand Pilzwall): Riesenpilze Stiel an Stiel mit der Moosbank davor (mitwachsen-pilzwall-look.ts), vor Figur und
// Tieren durchscheinend (`crowns`, wie Sandberge und Riff). PZ3 (Zuhause): der Schirmpilz über dem Pilzbett, die
// Erdbeerbüsche und die Tröge aus hohlen Pilzhüten (mitwachsen-pilze-home-look.ts, `decos`, mit weichem Fleck `foot`) und
// das Pilzbett (`bedFrame`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { PILZ_BED } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { HOME_DECOS, homeBoxes, homeFoot } from './mitwachsen-pilze-home-look';
import { probeBodies, type PilzProbe } from './mitwachsen-pilze-probe';
import { PILZE_DECOS, pilzBoxes } from './mitwachsen-pilze-look';
import { pilzwallDeco } from './mitwachsen-pilzwall-look';

/** Dinge des Pilzwalds: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => pilzBoxes(c, x, y);
/** Dinge des Zuhauses (PZ3): voll oder gepflückt, gefüllt oder leer, wie in 3D */
export const homeDeco: DrawDeco = (world, c, x, y, at) => homeBoxes(world, c, x, y, at);

/** Zeichenteile des Pilzwalds (Pilzwall, Platzhalter des Grundrisses); mit `probe` die Körper der Pilz-Probe rund um die Figur */
export const viewWith = (probe: PilzProbe | null): View2D => ({
  decos: {
    ...Object.fromEntries(PILZE_DECOS.map((d) => [d, look])),
    pilzwall: pilzwallDeco, // der Pilzwall am Rand: Riesenpilze Stiel an Stiel, davor die Moosbank (PZ2)
    ...Object.fromEntries(HOME_DECOS.map((d) => [d, homeDeco])), // Schirmpilz, Erdbeerbüsche, Tröge (PZ3)
  },
  crowns: true, // Pilze des Pilzwalls vor Figur und Tieren scheinen durch (PZ2, wie Sandberge und Riff)
  ground: () => null,
  foot: (_world, c, x, y) => homeFoot(c, x, y),
  bedFrame: (c) => (c.biome === 'pilze' ? PILZ_BED : null), // das Pilzbett unter dem Schirmpilz (PZ3)
  ...(probe && { bodies: (state, world) => probeBodies(probe, world, state.player.x, state.player.y) }),
});
