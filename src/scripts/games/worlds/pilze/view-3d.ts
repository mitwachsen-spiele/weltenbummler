// 3D-Teil des Welt-Pakets des Pilzwalds: Was die 3D-Ansicht nur für den Pilzwald baut. PZ0 (#298): Die Körper der
// Pilz-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. PZ1 (Grundriss): Moos, Erdpfad und Tauteich
// wie im Atlas. PZ5: der Weltenpilz wie in 2D (mitwachsen-weltenpilz-look.ts), die Säule seiner Felder nur bis zum Moos. PZ2: der
// Pilzwall wie in 2D (mitwachsen-pilzwall-look.ts), vor Figur und Tieren durchscheinend (`crowns`). PZ3: das Zuhause am
// Pilzbett wie in 2D (mitwachsen-pilze-home-look.ts), der Hut des Schirmpilzes durchscheinend, solange die Figur zu Hause
// ist (`see`, `openRoof`), und das Pilzbett (`bedFrame`). PZ4: Riesenpilze mit Stiel und Hut (wie in 2D, dort der Hut als
// großes Ding), Hüte und Stiele vor Figur und Tieren durchscheinend (`see`; für Tiere zählt die Hülle der Hüte, `canopy`),
// und die kleinen Pilze. PZ8: die Hutrutsche wie in 2D (mitwachsen-hutrutsche-look.ts). #352 F5: die Moosbahn der Schneckenbahn wie in 2D
// (`rails`, mitwachsen-schneckenbahn-look.ts). #352 F6: der große Pustepilz des Schirmchenflugs wie in 2D (mitwachsen-schirmchen-look.ts). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`,
// index.ts): im Build `_astro/welt-pilze-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { DrawDeco } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { PILZ_BED } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { HOME_DECOS, homeBoxes } from './mitwachsen-pilze-home-look';
import { weltenpilzBoxes } from './mitwachsen-weltenpilz-look';
import { pilzwallDeco } from './mitwachsen-pilzwall-look';
import { kleinBoxes, riesenBoxes, riesenCanopy } from './mitwachsen-pilze-riesen-look';
import { ORTE_DECOS, orteBoxes } from './mitwachsen-pilze-orte-bild';
import { HUTRUTSCHE_DECOS, hutrutscheBoxes, startBoxes } from './mitwachsen-hutrutsche-look';
import { KARUSSELL_DECOS, karussellBoxes } from './mitwachsen-karussell-look';
import { schneckeRails } from './mitwachsen-schneckenbahn-look';
import { SCHIRMCHEN_DECOS, schirmchenBoxes } from './mitwachsen-schirmchen-look';

/** Der Weltenpilz (PZ5) wie in 2D, auf dem Startplatz der Hutrutsche ihr Moospolster (PZ8) */
const look: DrawDeco = (world, c, x, y) => [...weltenpilzBoxes(world, c, x, y), ...startBoxes(world, c, x, y)];
/** Die Hutrutsche (PZ8) wie in 2D */
const rutsche: DrawDeco = (world, c, x, y) => hutrutscheBoxes(world, c, x, y);
/** Dinge des Zuhauses (PZ3) wie in 2D */
const home: DrawDeco = (world, c, x, y, at) => homeBoxes(world, c, x, y, at);

export const view3d: View3D = {
  gate: 'pilze',
  decos: {
    weltenpilz: look, // der Weltenpilz in der Mitte wie in 2D (PZ5), auf dem Startplatz der Hutrutsche ihr Moospolster (PZ8)
    pilzwall: pilzwallDeco, // der Pilzwall am Rand wie in 2D (PZ2), vor der Figur durchscheinend (`see`)
    ...Object.fromEntries(HOME_DECOS.map((d) => [d, home])), // Schirmpilz, Erdbeerbüsche, Tröge (PZ3)
    riesenpilz: (_world, c, x, y) => riesenBoxes(c, x, y), // Riesenpilz mit Stiel und Hut (PZ4)
    pilzchen: (_world, c, x, y) => kleinBoxes(c, x, y), // kleine Pilze auf dem Moos (PZ4)
    // Stiel der Hüpfhüte und der Krötenstein wie in 2D; die Körper kommen aus `View2D.bodies` (PZ7)
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, (_world, c, x, y) => orteBoxes(c, x, y)])),
    ...Object.fromEntries(HUTRUTSCHE_DECOS.map((d) => [d, rutsche])), // Hutrutsche und Moospolster wie in 2D (PZ8)
    // das Karussell (PZ9): die Felder zeichnen nichts, Hut, Sitze und Spitze sind Körper aus `View2D.bodies`
    ...Object.fromEntries(KARUSSELL_DECOS.map((d) => [d, karussellBoxes])),
    // der große Pustepilz des Schirmchenflugs wie in 2D (#352 F6); das Schirmchen ist ein Körper aus `View2D.bodies`
    ...Object.fromEntries(SCHIRMCHEN_DECOS.map((d) => [d, schirmchenBoxes])),
  },
  rails: schneckeRails, // die Moosbahn der Schneckenbahn wie in 2D (#352 F5); die Bahn kommt aus `View2D.bodies`
  canopy: riesenCanopy, // Hüte der Riesenpilze: ein Tier dahinter bekommt den Durchblick zuerst (PZ4)
  ground: () => null,
  bedFrame: (c) => (c.biome === 'pilze' ? PILZ_BED : null), // das Pilzbett unter dem Schirmpilz (PZ3)
  crowns: true, // die Pilze vorn scheinen auch vor Tieren durch, wie in 2D (`View2D.crowns`)
};
