// Moos und Stöckchen des Biberbaus in der Hand (#255 X6d, `State.thing`; der Kern trägt sie ein, sobald das Paket ankommt:
// `WorldPack.things`, `addThings` in data/games/mitwachsen-dinge.ts, wie die Zutaten der Glutküche und die Federn des
// Wolkenschlosses). Hub-Seite „Der Biberbau“, Die Geschichte: „Jonas holt Moos aus der Vorratskammer und Stöckchen aus
// der Werkstatt und stopft die Löcher“. Ein weiches Büschel Moos, ein Bündel abgenagter Stöckchen oder beides zusammen
// (die Stöckchen hinten, das Moos davor), gleich für 2D und 3D.
// Wo: in der linken Hand seitlich neben der Figur (wie die Dinge der Glutküche: vorn vor dem Bauch verdeckte der eigene
// Körper sie über der Schulter). Kein Gold: In der Hand ist nichts eine Aktion.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Zone 4 und die Geschichte (#255 X6d)“)

import type { Part } from '../../../../lib/games/front';
import type { Thing } from '../../../../data/games/mitwachsen-dinge';
import { thingOf, type Fund } from './mitwachsen-biberbau-geschichte';
import { C, MOOS, WOOD } from './mitwachsen-biberbau-teile';

/** Ein Büschel Moos in der Hand: drei weiche Hügel übereinander, zwei Grüntöne, unten an der Hand */
const MOOS_HAND: Part[] = [
  [-0.1, -0.62, 0.32, 0.26, 0.26, 0.12, C.moss, C.mossTop, undefined, MOOS],
  [-0.06, -0.58, 0.44, 0.2, 0.2, 0.08, C.mossTop, C.mossTop, undefined, MOOS],
  [0.0, -0.4, 0.36, 0.06, 0.06, 0.06, C.moss, C.mossTop], // ein Zipfel bis in die Hand
];

/** Ein Bündel Stöckchen in der Hand: drei abgenagte Stöckchen schräg hinauf, hell an den Enden */
const STOCK_HAND: Part[] = [
  [-0.04, -0.46, 0.3, 0.06, 0.06, 0.46, C.stick, C.stickTop, undefined, WOOD],
  [-0.02, -0.56, 0.32, 0.06, 0.06, 0.4, C.stickDark, C.stickTop, undefined, WOOD],
  [-0.06, -0.64, 0.3, 0.06, 0.06, 0.44, C.stickLight, C.stickTop, undefined, WOOD],
  [-0.05, -0.62, 0.74, 0.08, 0.2, 0.04, C.chips, C.chips], // die genagten Enden oben
];

/** Beides zusammen: die Stöckchen hinten, das Moos vorn davor (etwas tiefer, so sieht man beide) */
const BEIDES_HAND: Part[] = [
  ...STOCK_HAND.map((p): Part => {
    const m = [...p] as unknown[];
    m[0] = p[0] - 0.08;
    return m as unknown as Part;
  }),
  ...MOOS_HAND.slice(0, 2).map((p): Part => {
    const m = [...p] as unknown[];
    m[0] = p[0] + 0.08;
    m[2] = p[2] - 0.04;
    return m as unknown as Part;
  }),
];

/** Die Teile je Ding */
export const HAND_PARTS: Readonly<Record<Fund, readonly Part[]>> = {
  moos: MOOS_HAND,
  stoeckchen: STOCK_HAND,
  beides: BEIDES_HAND,
};

/** Alle Dinge des Biberbaus je Kennung (`State.thing`, `thingOf` in mitwachsen-biberbau-geschichte.ts) */
export const BIBERBAU_THINGS: Readonly<Record<string, Thing>> = Object.fromEntries(
  (Object.keys(HAND_PARTS) as Fund[]).map((f) => [thingOf(f), { realm: 'biberbau', parts: HAND_PARTS[f] }]),
);
