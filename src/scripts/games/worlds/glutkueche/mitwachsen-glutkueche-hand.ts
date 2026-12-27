// Die Zutaten der Glutküche in der Hand (#255 X4d, `State.thing`; der Kern trägt sie ein, sobald das Paket ankommt:
// `WorldPack.things`, `addThings` in data/games/mitwachsen-dinge.ts). Hub-Seite „Die Glutküche“, Die Geschichte: „Jonas
// holt aus jeder Zone etwas: Beeren aus der Vorratskammer, einen Keks aus der Backstube, ein Glas aus der Gewürzstube
// oder der Teestube“; Was Jonas tut: „Jonas trägt immer eins, wie überall im Spiel“. Ein Schälchen aus Kupfer mit
// Beeren, ein leuchtender Keks, ein Gewürzglas, ein Teeglas, gleich für 2D und 3D.
// Wo: in der linken Hand, seitlich neben der Figur (die rechte Kante liegt an der Hand) und auf Höhe der Hand mit der
// Oberkante über der Hüfte. Review X4d: Vorn vor dem Bauch (wie die Kristall-Laterne) verdeckte der eigene Körper das
// Ding über der Schulter ganz, und unten schnitt das Bild es ab; so sieht man es links neben der Figur, auch von hinten
// und in 2D von oben. Kein Gold: In der Hand ist nichts eine Aktion.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { Part } from '../../../../lib/games/front';
import type { Thing } from '../../../../data/games/mitwachsen-dinge';
import { dress } from '../../../../data/games/mitwachsen-fine';

/** Farben der Zutaten: Kupfer, Beeren, Keks, Glas; kein Gold */
export const HAND_COLORS = {
  copper: '#c47a3a',
  copperTop: '#d88e4e',
  berry: '#c8406a',
  berry2: '#7a52b8',
  cookie: '#e8a860',
  cookieTop: '#ffd8a0',
  glow: '#fff0c8',
  jar: '#f7b6c8',
  jarTop: '#fff6ea',
  tea: '#9fd8c8',
  lid: '#8a5a34',
} as const;
const C = HAND_COLORS;

/** Ein Schälchen aus Kupfer mit roten und lila Beeren, am Griff in der Hand */
const BEEREN: Part[] = dress(
  [
    [0.0, -0.37, 0.38, 0.07, 0.1, 0.03, C.copper, C.copperTop], // Griff bis in die Hand
    [-0.07, -0.63, 0.36, 0.28, 0.28, 0.1, C.copper, C.copperTop],
    [-0.03, -0.59, 0.46, 0.1, 0.1, 0.08, C.berry, C.berry],
    [0.08, -0.5, 0.46, 0.1, 0.1, 0.07, C.berry2, C.berry2],
    [-0.01, -0.46, 0.46, 0.1, 0.1, 0.08, C.berry, C.berry],
    [0.09, -0.61, 0.46, 0.09, 0.09, 0.07, C.berry2, C.berry2],
  ],
  { [C.copper]: { skin: 'metall' } },
);

/** Ein runder Keks, der leise leuchtet (frisch aus dem Plätzchen-Ofen), hochkant in der Hand; die Mitte glüht vorn und hinten */
const KEKS: Part[] = dress(
  [
    [-0.02, -0.65, 0.32, 0.05, 0.35, 0.33, C.cookie, C.cookieTop],
    [-0.035, -0.57, 0.39, 0.08, 0.19, 0.19, C.cookieTop, C.glow],
  ],
  { [C.cookie]: { halo: true }, [C.cookieTop]: { halo: true } },
);

/** Ein Glas mit Deckel: rosa Gewürz (`gewuerz`) oder mintgrüner Tee (`tee`) */
const glas = (fill: string): Part[] => [
  [-0.06, -0.57, 0.33, 0.22, 0.25, 0.28, fill, C.jarTop],
  [-0.05, -0.56, 0.61, 0.2, 0.23, 0.05, C.lid, C.lid],
];

/** Alle Dinge der Glutküche je Kennung (`State.thing`, `thingOf` in mitwachsen-glutkueche-geschichte.ts) */
export const GLUTKUECHE_THINGS: Readonly<Record<string, Thing>> = {
  'glutkueche:beeren': { realm: 'glutkueche', parts: BEEREN },
  'glutkueche:keks': { realm: 'glutkueche', parts: KEKS },
  'glutkueche:gewuerz': { realm: 'glutkueche', parts: glas(C.jar) },
  'glutkueche:tee': { realm: 'glutkueche', parts: glas(C.tea) },
};
