// Pyramide von innen – die Bettkammer (#234 P10; Konzeptseite „Müde werden und das Bett“, Skizze 8, „Hören: Spieluhr am
// Bett“): Schläft Jonas im Himmelbett der Bettkammer, spielt nach dem Schlaflied einmal leise eine kleine Spieluhr
// (`View2D.goodNight`, die Spielseite reiht sie wie das „Gute Nacht“ der Fahrzeuge; jede Taste beendet sie). Fünf Töne
// der Pentatonik, Dreieck, sehr leise, zusammen gut 2 s; nichts kehrt wieder. Das Himmelbett selbst zeichnet
// mitwachsen-pyramide-look.ts (`bedParts`), Mond-Knopf und Aufwachen sind neutral (mitwachsen-inside-rules.ts,
// mitwachsen-inside-begleiter.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Bettkammer, Mond-Knopf und Glitzi drinnen (#234 P10)“)

import type { GoodNight } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';

/** Die Spieluhr: E5 G5 A5 G5 E5 D5 C5, Dreieck, kurz und sehr leise, gleichmäßig wie eine Walze, einmal */
export const SPIELUHR: readonly Scored[] = [659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25].map(
  (hz, i): Scored => [hz, i === 6 ? 0.6 : 0.26, 'triangle', 0.035, 1, i * 0.32],
);

/** Gute Nacht im Himmelbett der Bettkammer: die Spieluhr (niemand macht ein Licht aus); sonst undefined */
export const pyramideNight = (state: State, world: World): GoodNight | undefined =>
  state.sleeping && world.realm(state.player.x, state.player.y) === 'pyramide' ? { score: SPIELUHR } : undefined;
