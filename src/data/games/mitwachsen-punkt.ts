// Pünktchen, der Salamander der Lava-Welt (Plan docs/games/lavawelt.md, Aufgabe 5, #96): was der Kern über ihn wissen
// muss, Name, Ton und Gangart, ohne Modell. Er ist Bote und Schlüssel des Lavators (`GATES.lava.opens`, nur mit dem
// Schalter `LAVA_LIVE`), kein Tier der Leiste, wie Glitzi in der Wolkenwelt und Tok in der Höhlenwelt. Sein Modell
// bringt das Welt-Paket der Lava-Welt mit (worlds/lava/, `PUNKT_FINE`), seine Regeln ebenso (mitwachsen-puenktchen.ts).
// Eigene Datei, damit die Tiere der Lava-Welt (Aufgabe 3) ihre eigene bekommen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import type { SpeciesOf } from './mitwachsen-species';

/** Pünktchen, der Salamander: Bote der Lava-Welt */
export type LavaBeingId = 'salamander';

/**
 * Pünktchen (Plan Teil E): Name, Ton („tschipp“: E5 kurz hinauf, dann G5) und Gangart; rund wie eine Bohne,
 * schokobraun mit fünf orange leuchtenden Punkten (Modell im Paket)
 */
export const LAVA_BEINGS: { [K in LavaBeingId]: SpeciesOf<K> } = {
  salamander: {
    id: 'salamander',
    name: 'Pünktchen',
    scale: 1, // das Modell hat schon seine Größe (etwas kleiner als die Figur)
    gait: 'watscheln',
    tone: { notes: [659.25, 783.99], wave: 'triangle', len: 0.07, gap: 0.03, slide: 1.06, gain: 0.08 },
    parts: [], // Modell aus dem Welt-Paket der Lava-Welt (PUNKT_FINE)
  },
};
