// Bild der Tiere der Wald-Welt, das ihr Paket selbst zeichnet (Aufgabe 4 „Alle acht Tierarten“, #147, Entwurf
// Abschnitt A): die Eicheln im Futtertrog am Waldbett, sobald ein Eichelhäher auf der Wiese wohnt („Wohnt er am Bett,
// legt er jeden Morgen sichtbar Eicheln in den Futtertrog“). Ein Körper in 2D und 3D gleich, stumm, still. Die Tiere
// selbst zeichnet der Kern mit ihren Modellen aus dem Paket (die jungen Spechte an ihren Sitzplätzen vor den Löchern).
// Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Tiere)

import { EICHELN } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import type { RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { jayHome } from './mitwachsen-wald-tiere';

/** So hoch liegen die Eicheln über dem Boden des Trogs: auf einem kleinen Haufen in der Mulde, man sieht sie darin */
export const EICHEL_Z = 0.3;

/**
 * Die Eicheln im Futtertrog der Wald-Welt, solange ein Eichelhäher auf der Wiese am Waldbett wohnt (`jayHome`); sonst
 * keine. Ohne die Wald-Welt (kein Zuhause `wald`) leer
 */
export function acornBodies(state: Pick<State, 'animals'>, world: World): readonly RideBody[] {
  const food = world.worlds.includes('wald') ? world.homes.wald?.food : undefined;
  if (!food || !jayHome(state)) return [];
  const [x, y] = food;
  return [
    {
      id: 'wald:eicheln',
      key: 'wald:eicheln',
      x,
      y,
      z: world.cell(x, y).h + EICHEL_Z,
      dir: 's',
      parts: EICHELN,
      foot: 0, // liegen im Trog, kein Fleck
    },
  ];
}
