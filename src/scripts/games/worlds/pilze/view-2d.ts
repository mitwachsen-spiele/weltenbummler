// Zeichenteile des Pilzwalds für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket des Pilzwalds. PZ0 (#298): die
// Körper der Pilz-Probe (mitwachsen-pilze-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der
// Entwickler-Schalter sie verlangt. PZ1 (Grundriss): Moos, Erdpfad und Tauteich zeichnet der Kern wie überall. PZ5
// (Weltenpilz): Stiel, Hut, Kuppe und die acht matten Flecken je Feld des Huts (mitwachsen-weltenpilz-look.ts, am Haken
// `drawDeco` des Kerns; die Säule darunter nur bis zum Moos, `Cell.swell`), die Rampe ist Erdpfad im Gelände.
// PZ2 (Rand Pilzwall): Riesenpilze Stiel an Stiel mit der Moosbank davor (mitwachsen-pilzwall-look.ts), vor Figur und
// Tieren durchscheinend (`crowns`, wie Sandberge und Riff). PZ3 (Zuhause): der Schirmpilz über dem Pilzbett, die
// Erdbeerbüsche und die Tröge aus hohlen Pilzhüten (mitwachsen-pilze-home-look.ts, `decos`, mit weichem Fleck `foot`) und
// das Pilzbett (`bedFrame`). PZ4 (Pilze und Füllung): die Riesenpilze der Fläche, auf ihrem Feld der Stiel, der Hut als
// großes Ding über mehrere Reihen (`wide`), über Figur und Tieren durchscheinend (`crowns`); die kleinen Pilze auf dem Moos
// (mitwachsen-pilze-riesen-look.ts). PZ6 (Tiere): der leise Ruf einer Art, die noch niemand getroffen hat (`score`);
// die Tiere zeichnet der Kern aus ihren Modellen. PZ7 (Orte, die antworten): Stiel der Hüpfhüte und Krötenstein im
// Gelände, alles, was sich bewegt, als Körper, und ihre Töne (mitwachsen-pilze-orte-bild.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { PILZ_BED } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { HOME_DECOS, homeBoxes, homeFoot } from './mitwachsen-pilze-home-look';
import { probeBodies, type PilzProbe } from './mitwachsen-pilze-probe';
import { weltenpilzBoxes } from './mitwachsen-weltenpilz-look';
import { pilzwallDeco } from './mitwachsen-pilzwall-look';
import { RIESEN_WIDE, kleinBoxes, stielBoxes } from './mitwachsen-pilze-riesen-look';
import { meetScore } from './mitwachsen-pilze-tiere';
import { ORTE_DECOS, orteBodies, orteBoxes, orteScore } from './mitwachsen-pilze-orte-bild';

/** Der Weltenpilz (PZ5): Stiel, Hut, Kuppe und Flecken je Feld des Huts, Quader wie in 3D */
export const look: DrawDeco = (world, c, x, y) => weltenpilzBoxes(world, c, x, y);
/** Dinge des Zuhauses (PZ3): voll oder gepflückt, gefüllt oder leer, wie in 3D */
export const homeDeco: DrawDeco = (world, c, x, y, at) => homeBoxes(world, c, x, y, at);

/** Zeichenteile des Pilzwalds (Pilzwall, Zuhause, Pilze, Weltenpilz); mit `probe` die Körper der Pilz-Probe rund um die Figur */
export const viewWith = (probe: PilzProbe | null): View2D => ({
  decos: {
    weltenpilz: look, // der Weltenpilz in der Mitte: Stiel, Hut mit Kuppe und den acht Flecken (PZ5)
    pilzwall: pilzwallDeco, // der Pilzwall am Rand: Riesenpilze Stiel an Stiel, davor die Moosbank (PZ2)
    ...Object.fromEntries(HOME_DECOS.map((d) => [d, homeDeco])), // Schirmpilz, Erdbeerbüsche, Tröge (PZ3)
    riesenpilz: (_world, c, x, y) => stielBoxes(c, x, y), // Stiel eines Riesenpilzes; den Hut zeichnet `wide` (PZ4)
    pilzchen: (_world, c, x, y) => kleinBoxes(c, x, y), // kleine Pilze auf dem Moos (PZ4)
    // Stiel der Hüpfhüte und der Krötenstein; Hüte, Pustepilze und Glockenpilze sind Körper (PZ7)
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, (_world, c, x, y) => orteBoxes(c, x, y)])),
  },
  wide: RIESEN_WIDE, // die Hüte der Riesenpilze, sortiert in der Reihe ihrer Vorderkante (PZ4)
  crowns: true, // Pilze des Pilzwalls und Hüte der Riesenpilze vor Figur und Tieren scheinen durch (PZ2, PZ4)
  ground: () => null,
  foot: (_world, c, x, y) => homeFoot(c, x, y),
  bedFrame: (c) => (c.biome === 'pilze' ? PILZ_BED : null), // das Pilzbett unter dem Schirmpilz (PZ3)
  // eine Art, die noch niemand getroffen hat, ruft leise (PZ6); ein Ort antwortet (PZ7)
  score: (e) => (e.type === 'meet' ? meetScore(e.voice) : orteScore(e)),
  // Orte, die antworten (PZ7): Hüte, Pustepilze, Glockenpilze, Seerosen-Pilze, Glitzerspur, gesprossene Pilze
  bodies: (state, world, at) => [
    ...orteBodies(state, world, at),
    ...(probe ? probeBodies(probe, world, state.player.x, state.player.y) : []),
  ],
});
