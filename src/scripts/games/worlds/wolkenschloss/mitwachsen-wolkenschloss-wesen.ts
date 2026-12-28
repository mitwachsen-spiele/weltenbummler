// Das Wolkenschloss von innen – die Wesen (#255 X5, Schritt b; Hub-Seite „Das Wolkenschloss“, Wesen: „die Pusteln auf den
// Simsen, die Aufzug-Wölkchen mit Gesicht und das Federvögelchen“) – rein, ohne DOM. Die neutralen Regeln der Wesen
// (mitwachsen-inside-wesen.ts) tun den Rest: Sie kommen nie auf Jonas zu, melden sich einmal je Besuch, gesammelt wird
// keins.
// Seit Schritt b das erste Wesen: das große Aufzug-Wölkchen an der Tür (`T`). Es hat Jonas eben abgesetzt und wartet
// hinter der Tür im Wulst (ein Feld weiter als `T`, so steht es nie im Weg), mit dem Gesicht zu den Wegen. Kommt Jonas
// nah, lächelt es einmal (`near`); wer auf `T` tritt, steigt auf und fährt hinab (die neutrale Tür hinaus). Dazu tragen
// die Pendel-Wölkchen an den Lücken (mitwachsen-wolkenschloss-sprung.ts); die Pusteln und das Federvögelchen kommen mit
// den Zonen, in denen sie wohnen (Schritte c und d).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { WOLKENSCHLOSS_DOOR, WOLKENSCHLOSS_PLACE } from './mitwachsen-wolkenschloss';
import { WOLKENSCHLOSS_BUILT } from './mitwachsen-wolkenschloss-bau';

/** Die Arten der Wesen im Wolkenschloss (seit Schritt b das Aufzug-Wölkchen) */
export type WolkenschlossArt = 'aufzug';

/**
 * Was jede Art tut (Takte zu 100 ms): Das Aufzug-Wölkchen lächelt 2,5 s lang, wenn Jonas auf 3 Schritte nah kommt
 * (einmal je Besuch); es rollt nicht
 */
export const WOLKENSCHLOSS_ARTEN: Readonly<Record<WolkenschlossArt, BeingKind>> = {
  aufzug: { answer: 25, near: 3 },
};

/** Ein Wesen des Wolkenschlosses im Plan (neutral `BeingOnPlan`) */
export type WolkenschlossWesenPlan = BeingOnPlan & { readonly kind: WolkenschlossArt };

/** Die Tür `T` im Plan (zwei Felder nebeneinander, Zeile wie im Text), links zuerst */
const DOOR = planCells(WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_DOOR.floor, WOLKENSCHLOSS_DOOR.ch).sort(
  (a, b) => a[0] - b[0],
);

/**
 * Das große Aufzug-Wölkchen: im Wulst gleich hinter der Tür (eine Zeile unter dem linken Feld von `T`, das zweite Feld
 * daneben), Blick zu den Wegen (nach Norden im Plan)
 */
export const WOLKENSCHLOSS_WESEN_PLAN: readonly WolkenschlossWesenPlan[] = DOOR.length
  ? [
      {
        id: 'aufzug-tuer',
        kind: 'aufzug',
        floor: WOLKENSCHLOSS_DOOR.floor,
        at: [DOOR[0]![0], DOOR[0]![1] + 1],
        look: [0, -1],
        more: [[DOOR[0]![0] + 1, DOOR[0]![1] + 1]],
      },
    ]
  : [];

/** Die Wesen der gebauten Wolkenwege auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const wolkenschlossWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_BUILT, WOLKENSCHLOSS_WESEN_PLAN);

/** Die Wesen des Wolkenschlosses für die neutralen Regeln (`withBeings`) und das Bild */
export const WOLKENSCHLOSS_WESEN: Beings = {
  pack: 'wolkenschloss',
  realm: 'wolkenschloss',
  kinds: WOLKENSCHLOSS_ARTEN,
  of: wolkenschlossWesenOf,
};
