// Die Apfelnester oben auf der Krone des Riesenbaums im Bild (#161 Aufgabe B4, mitwachsen-wald-aepfel.ts), gleich für 2D
// und 3D – rein, ohne DOM und Three.js. Je Nest ein Körper auf der Oberseite der Krone (Modell in
// src/data/games/worlds/wald/mitwachsen-apfel-model.ts): voll mit drei Äpfeln, nach dem Sammeln leer, bis die Äpfel
// nachgewachsen sind (`packs.wald.aepfel`, mitwachsen-apfel-zeit.ts). Die Körper liegen oben auf der Ebene (`RideBody.deck`): 2D zeichnet sie in
// der Reihe der Krone wie die Figur dort oben (`deckOrder`), Laub wird für sie nicht durchscheinend, in 3D zählen sie
// nicht für den Durchblick. Still: Sammeln klingt mit dem Pflück-Ton des Kerns, Nachwachsen ist stumm.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Äpfel auf der Krone)

import { nestParts } from '../../../../data/games/worlds/wald/mitwachsen-apfel-model';
import type { Part } from '../../../../lib/games/front';
import type { RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { appleNests, hasApples } from './mitwachsen-wald-aepfel';
import { crownDeck } from './mitwachsen-wald-baum-look';

/** Kennung eines Nests unter den Körpern */
export const nestId = (x: number, y: number) => `wald:apfel:${x},${y}`;

const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, full: boolean, red: boolean) =>
  memo.get(k) ?? (memo.set(k, nestParts(full, red)), memo.get(k)!);

/** Die Apfelnester auf der Krone, solange die Figur in der Wald-Welt ist; ohne Riesenbaum keine */
export function appleBodies(state: Pick<State, 'packs' | 'player'>, world: World): readonly RideBody[] {
  const deck = crownDeck(world);
  if (!deck || world.realm(state.player.x, state.player.y) !== 'wald') return [];
  return appleNests(world).map(({ at: [x, y], red }) => {
    const full = hasApples(state, world, x, y);
    const key = `wald:apfelnest:${+full}${+red}`;
    return { id: nestId(x, y), key, x, y, z: deck.z, dir: 's', parts: model(key, full, red), foot: 0, deck: true };
  });
}
