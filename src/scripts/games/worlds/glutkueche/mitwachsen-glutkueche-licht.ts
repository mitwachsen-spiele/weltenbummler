// Die Glutküche von innen – Licht je Zone (#255 X4e, Feinschliff): Hub-Seite „Heller und wärmer als der Krater, wie
// ein Bauernhaus am Abend. Honig, Cremekacheln, Terrakotta, Kupfer“. Über der Schulter lag bis Schritt d über jeder
// Zone ein dunkelbrauner Dunst: Die ferne Wand des Speisesaals und der Halle verschwand darin, und über den Wänden stand
// ein fast schwarzes Braun. Jetzt hat jede Zone ihr warmes Licht: Hintergrund und Dunst gleiten mit der Helligkeit der
// Zone (neutral `InsideLook3D.lift` und `open`, wie Garten oben und Eisgrotte, je Zone über das neutrale `zoneLift`)
// vom warmen Braun des Gangs zum Honig der Küchenhalle, in hellen Zonen kommt warmes Licht vom Terrakotta-Boden zurück
// (`light.bounce`), und der Dunst beginnt weiter weg (neutral `InsideLook3D.fog`): Saal und Halle sind über 40 Felder
// breit. Von oben (2D) ändert sich nichts: Die Glutküche hat kein Dunkel (`top` fehlt), `dark` bleibt.
import { zoneLift } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GLUTKUECHE_PLACE } from './mitwachsen-glutkueche';

/**
 * Wie hell jede Zone ist (0 … 1): der warme Gang am gedämpftesten (Lichtinseln), die Backstube mehlig hell, der
 * Speisesaal wie ein Abend am Tisch, die Küchenhalle am hellsten (der große Schlussraum)
 */
export const GLUTKUECHE_LIFT = { warmgang: 0.5, backstube: 0.62, speisesaal: 0.7, kuechenhalle: 0.88 } as const;

/** Ganz hell: warmer Honig wie Licht durch ein Fenster am Abend (kein Gold, kein Rot) */
export const GLUTKUECHE_OPEN = '#f6d6aa';

/** Licht von unten, wo es hell ist (`InsideLook3D.light.bounce`): vom Terrakotta-Boden warm zurückgeworfen */
export const GLUTKUECHE_BOUNCE = '#f2b888';

/** Dunst: beginnt 8 Felder hinter der Figur und deckt erst nach 24 (sonst 5 bis 13); Saal und Halle sind über 40 breit */
export const GLUTKUECHE_FOG = { from: 8, far: 24 } as const;

/** Wie hell es an einem Feld der Glutküche ist (`InsideLook3D.lift`); außerhalb der Zonen 0 */
export const glutkuecheLift: (world: World, x: number, y: number) => number = zoneLift(
  'glutkueche',
  GLUTKUECHE_PLACE,
  GLUTKUECHE_LIFT,
);
