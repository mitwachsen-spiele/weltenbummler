// Zeichenteile der Wasserwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wasserwelt. W0 (#235): die
// Körper der See-Probe (mitwachsen-wasser-probe.ts), die beide Ansichten zeichnen (`bodies`), wenn der Entwickler-Schalter
// sie verlangt. W1 (Grundriss): Platzhalter für Riff, Stege, Plankenbrücke und den Sockel des Leuchtturms (Quader aus
// mitwachsen-wasser-look.ts, am Haken `drawDeco` des Kerns); Strand, Wiese und Wasser zeichnet der Kern wie überall.
// W4 (Zuhause): das Pfahlhaus mit Dielen, Schilfdach, Pfählen und Stufen, Kokospalmen, Seegras am Ufer und die Tröge aus
// Treibholz (mitwachsen-wasser-home-look.ts, `decos`, mit weichem Fleck `foot`; auf Dielen und Rückwand zuerst das Brett
// des Bodens) und das Bett aus Treibholz (`bedFrame`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { WASSER_BED } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { probeBodies, type WasserProbe } from './mitwachsen-wasser-probe';
import { WASSER_DECOS, wasserBoxes } from './mitwachsen-wasser-look';
import { HOME_DECOS, deckPlate, homeBoxes, homeFoot } from './mitwachsen-wasser-home-look';

/** Dinge der Wasserwelt: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => wasserBoxes(c, x, y);
/** Dinge des Zuhauses (W4): voll oder gepflückt, gefüllt oder leer, wie in 3D */
export const homeDeco: DrawDeco = (world, c, x, y, at) => homeBoxes(world, c, x, y, at);
/**
 * Dielen und Rückwand des Pfahlhauses (W4): zuerst das Brett des Bodens (`deckPlate`; 2D zeichnet den Haken `ground` nur
 * auf Böden der Welten ohne Textur, Sand gehört nicht dazu), darauf wie in 3D
 */
export const floored: DrawDeco = (world, c, x, y, at) => [deckPlate(c, x, y), ...(homeBoxes(world, c, x, y, at) ?? [])];

/** Zeichenteile der Wasserwelt; mit `probe` die Körper der See-Probe rund um die Figur */
export const viewWith = (probe: WasserProbe | null): View2D => ({
  decos: {
    ...Object.fromEntries(WASSER_DECOS.map((d) => [d, look])),
    ...Object.fromEntries(HOME_DECOS.map((d) => [d, homeDeco])),
    diele: floored,
    pfahlhaus: floored,
  },
  ground: () => null,
  foot: (_world, c, x, y) => homeFoot(c, x, y),
  bedFrame: (c) => (c.biome === 'wasser' ? WASSER_BED : null), // Bett aus Treibholz im Pfahlhaus (W4)
  ...(probe && { bodies: (state, _world, at) => probeBodies(probe, state.player.x, state.player.y, at) }),
});
