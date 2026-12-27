// Dinge eines Geheimorts in der Hand (#255 X4d, `State.thing`): Was die Figur drinnen aufhebt und trägt, gleich für 2D
// und 3D, in der linken Hand vor sich (dort, wo sie die Kristall-Laterne und die Sonnenkugel hält). Wie die Laterne
// bleibt ein Ding in seiner Gegend (`realm`): Wer sie verlässt, hat es nicht mehr, über Nacht ist es weg (der Kern,
// mitwachsen-state.ts). Welches Ding wann in die Hand kommt, regelt das Paket des Orts.
// Glutküche (Hub-Seite „Die Glutküche“, Die Geschichte: „Jonas holt aus jeder Zone etwas: Beeren aus der Vorratskammer,
// einen Keks aus der Backstube, ein Glas aus der Gewürzstube oder der Teestube“; Was Jonas tut: „Jonas trägt immer
// eins, wie überall im Spiel“): ein Schälchen aus Kupfer mit Beeren, ein leuchtender Keks, ein Gewürzglas, ein Teeglas.
// Kein Gold: In der Hand ist nichts eine Aktion.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { Part } from '../../lib/games/front';
import type { RegionId } from './mitwachsen';
import { dress } from './mitwachsen-fine';

/** Ein Ding in der Hand: in welcher Gegend es bleibt und wie es aussieht (Teile wie das, was die Figur sonst trägt) */
export type Thing = { readonly realm: RegionId; readonly parts: readonly Part[] };

/** Farben der Zutaten: Kupfer, Beeren, Keks, Glas; kein Gold */
export const THING_COLORS = {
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
const C = THING_COLORS;

/** Ein Schälchen aus Kupfer mit roten und lila Beeren */
const BEEREN: Part[] = dress(
  [
    [0.08, -0.47, 0.1, 0.26, 0.24, 0.08, C.copper, C.copperTop],
    [0.11, -0.44, 0.18, 0.08, 0.08, 0.07, C.berry, C.berry],
    [0.2, -0.4, 0.18, 0.08, 0.08, 0.06, C.berry2, C.berry2],
    [0.13, -0.34, 0.17, 0.08, 0.08, 0.07, C.berry, C.berry],
  ],
  { [C.copper]: { skin: 'metall' } },
);

/** Ein runder Keks, der leise leuchtet (frisch aus dem Plätzchen-Ofen), hochkant in der Hand */
const KEKS: Part[] = dress(
  [
    [0.12, -0.5, 0.08, 0.05, 0.3, 0.3, C.cookie, C.cookieTop],
    [0.11, -0.45, 0.14, 0.04, 0.2, 0.18, C.cookieTop, C.glow],
  ],
  { [C.cookie]: { halo: true }, [C.cookieTop]: { halo: true } },
);

/** Ein Glas mit Deckel: rosa Gewürz (`gewuerz`) oder mintgrüner Tee (`tee`) */
const glas = (fill: string): Part[] => [
  [0.1, -0.47, 0.08, 0.18, 0.18, 0.24, fill, C.jarTop],
  [0.11, -0.46, 0.32, 0.16, 0.16, 0.04, C.lid, C.lid],
];

/** Alle Dinge, die eine Figur drinnen tragen kann, je Kennung (`State.thing`) */
export const THINGS: Readonly<Record<string, Thing>> = {
  'glutkueche:beeren': { realm: 'glutkueche', parts: BEEREN },
  'glutkueche:keks': { realm: 'glutkueche', parts: KEKS },
  'glutkueche:gewuerz': { realm: 'glutkueche', parts: glas(C.jar) },
  'glutkueche:tee': { realm: 'glutkueche', parts: glas(C.tea) },
};
