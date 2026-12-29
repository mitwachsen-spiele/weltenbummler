// Modelle der acht Tierarten des Pilzwalds, nur im Welt-Paket des Pilzwalds (Teile wie in `front.ts`: vorn, rechts,
// unten, Länge, Breite, Höhe, Farbe, oben). PZ6 „Tiere“ (#298, Konzept „Tiere: 8 Arten zu je 4“): Kristallschnecke
// (kleiner, heller Fuß, Haus aus lila Kristall mit Facetten, zwei Fühler mit Knöpfchen), Spitzmaus (grau-braun, lange
// Nase mit pfirsichfarbener Spitze, runde Öhrchen, dünner Schwanz), Marienkäfer (groß wie ein Huhn, Fliegenpilzrot mit
// schwarzen Punkten, dunkler Kopf mit hellen Flecken), Rotkehlchen (rund und braun, orange Brust und Gesicht),
// Kröte (breit und flach in Braun-Oliv, Augenhöcker, helle Kehle), Hirschkäfer (dunkelbraun mit rötlichem Geweih und
// runden Enden: Er zwickt nie), Hütchen (ein Pilzkind auf zwei Beinchen, Stiel als Körper, roter Hut mit cremeweißen
// Tupfen) und Pustling (ein flauschiger, weißer Sporenball mit zwei Augen). Alle rund, große Augen mit Glanzpunkt,
// nie leuchtend; keine Zähne, Krallen, Stacheln oder Zacken; kein Aktionsgold; Rot nur beim Marienkäfer und auf dem
// Hut des Hütchens (Fliegenpilzrot, Konzept Teil G), Lila nur im Haus der Kristallschnecke. Die Grundform
// `PILZE_MODELS` ist der Umriss von „Noch nicht“ und der Leiste (`WorldPack.outlines`); fein (Muster je Material und
// ein paar Zusatzquader in der Hülle) sind `PILZE_FINE_MODELS`. Der Kern kennt Name, Ton, Gangart und Trick
// (`PILZE_SPECIES` in src/data/games/mitwachsen-pilze.ts); die Modelle trägt die Spielseite ein, wenn das Paket ankommt.
// Muster: die Modelle der Wasserwelt (src/data/games/worlds/wasser/mitwachsen-wasser-models.ts).
// Spec: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Tiere)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import type { PilzeSpeciesId } from '../../mitwachsen-pilze';

/** Farben der Tiere des Pilzwalds (eine Quelle für Modelle und Tests) */
export const PILZE_ANIMAL_COLORS = {
  eye: '#2b2420',
  smile: '#5a3a28',
  cheek: '#f0c0a4', // Bäckchen in Pfirsich (nie Rosa-Rot)
  white: '#f6f4ee',
  leg: '#c9a68a', // Beine und Füße der Vögel: helles Hautbraun, kein Gelb
  // Kristallschnecke: heller Fuß in Beige, Haus aus rosa-lila Kristall (heller und rosiger als das Moos, damit es sich
  // abhebt; nie leuchtend), dunklere Facetten
  snail: '#c9b49a',
  snailTop: '#d6c3aa',
  snailDeep: '#a8937a',
  crystal: '#c99ae6',
  crystalTop: '#dcbaf2',
  crystalDeep: '#a676cc',
  // Spitzmaus: grau-braun, Bauch heller, Nasenspitze und Öhrchen innen in Pfirsich (kein Rosa-Rot)
  shrew: '#7a6a64',
  shrewTop: '#8a7a72',
  shrewDeep: '#5e5050',
  shrewLight: '#bfb0a6',
  nose: '#ebb59c',
  // Marienkäfer: Fliegenpilzrot wie die Hüte (Konzept Teil G: „Hut rot #c8323a“), schwarze Punkte, dunkler Kopf
  ladybug: '#c8323a',
  ladybugTop: '#d4434a',
  black: '#2e2a2c',
  blackTop: '#3a3436',
  // Rotkehlchen: warmes Braun, Brust und Gesicht orange zum Rot hin (ΔE ≥ 15 vom Gold, Test), dunkler Schnabel
  robin: '#8a6a4e',
  robinTop: '#9a7a5c',
  robinDeep: '#6e5440',
  breast: '#e57a40',
  breastTop: '#ec8c55',
  robinBeak: '#5a4a3e',
  // Kröte: Braun-Oliv, Kehle und Bauch hell
  toad: '#8a7a52',
  toadTop: '#9a8a60',
  toadDeep: '#6e6040',
  toadLight: '#d8cca4',
  // Hirschkäfer: dunkelbraun, Geweih rötlich braun (kein Rot, Test)
  beetle: '#4a3428',
  beetleTop: '#5a4232',
  beetleDeep: '#36261e',
  antler: '#9a5a3a',
  antlerTop: '#a86a48',
  // Hütchen: Stiel cremeweiß wie die Stiele der Welt, Hut Fliegenpilzrot mit cremeweißen Tupfen, Lamellen darunter
  stalk: '#f3efe6',
  stalkTop: '#faf6ee',
  stalkDeep: '#d8cbb4',
  gill: '#e6dbc5',
  hat: '#c8323a',
  hatTop: '#d4434a',
  dot: '#f3efe6',
  // Pustling: flauschiges Weiß mit einem Hauch Lila, unten etwas dunkler
  puff: '#ecebf2',
  puffTop: '#f8f7fc',
  puffDeep: '#d6d3e2',
} as const;
const C = PILZE_ANIMAL_COLORS;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/**
 * So weit (Teile, vor `scale`) reicht ein Tier des Pilzwalds höchstens nach vorn und nach hinten: In der Leiste zählt
 * nur die Länge der Teile, nicht die Größe der Art (mitwachsen-album.ts, `slot`; wie `ICON_REACH` der Wasserwelt, Test)
 */
export const ICON_REACH = 0.436;

/** Grundform je Art (wie es kriecht, wuselt, trippelt, hüpft, watschelt, stapft oder rollt; vorn ist +x) */
export const PILZE_MODELS: Record<PilzeSpeciesId, readonly Part[]> = {
  kristallschnecke: [
    [-0.22, -0.07, 0, 0.42, 0.14, 0.05, C.snail, C.snailTop], // langer, flacher Fuß
    [0.1, -0.06, 0.05, 0.1, 0.12, 0.11, C.snail, C.snailTop], // Kopf vorn
    ...both([0.16, -0.045, 0.16, 0.02, 0.02, 0.07, C.snailDeep]), // zwei Fühler …
    ...both([0.155, -0.05, 0.23, 0.03, 0.03, 0.03, C.snailDeep, C.snailTop]), // … mit runden Knöpfchen
    [-0.2, -0.1, 0.05, 0.26, 0.2, 0.2, C.crystal, C.crystalTop], // Haus aus lila Kristall
    [-0.16, -0.075, 0.25, 0.18, 0.15, 0.06, C.crystal, C.crystalTop], // seine Kuppe
    ...both([-0.15, -0.105, 0.1, 0.16, 0.005, 0.1, C.crystalDeep]), // Facetten an den Seiten
    [-0.205, -0.06, 0.1, 0.005, 0.12, 0.12, C.crystalDeep], // Facette hinten
    [0.2, -0.025, 0.07, 0.006, 0.05, 0.008, C.smile], // Lächeln
    ...eyes(0.2, 0.06, 0.1, 0.03, 0.035, 0.02, C.eye), // große Augen
  ],
  spitzmaus: [
    ...both([0.06, -0.07, 0, 0.04, 0.04, 0.04, C.shrewDeep]), // Pfötchen vorn …
    ...both([-0.1, -0.07, 0, 0.04, 0.04, 0.04, C.shrewDeep]), // … und hinten
    [-0.16, -0.08, 0.03, 0.28, 0.16, 0.13, C.shrew, C.shrewTop], // runder Körper
    [-0.13, -0.06, 0.16, 0.22, 0.12, 0.025, C.shrew, C.shrewTop], // runder Rücken
    [-0.12, -0.06, 0.025, 0.2, 0.12, 0.005, C.shrewLight], // heller Bauch
    [-0.3, -0.015, 0.06, 0.14, 0.03, 0.03, C.shrewDeep], // dünner Schwanz
    [0.1, -0.07, 0.05, 0.12, 0.14, 0.11, C.shrew, C.shrewTop], // Kopf
    [0.22, -0.035, 0.06, 0.08, 0.07, 0.05, C.shrew, C.shrewTop], // lange Nase …
    [0.3, -0.02, 0.07, 0.03, 0.04, 0.035, C.nose, C.nose], // … mit runder Spitze
    ...both([0.12, -0.075, 0.16, 0.04, 0.03, 0.04, C.shrewDeep, C.nose]), // runde Öhrchen
    ...eyes(0.22, 0.07, 0.11, 0.03, 0.035, 0.035, C.eye), // große Augen
  ],
  marienkaefer: [
    ...[-0.08, 0, 0.08].flatMap((f) => both([f, -0.17, 0, 0.04, 0.04, 0.05, C.black])), // drei Beinchen je Seite
    [-0.16, -0.15, 0.04, 0.3, 0.3, 0.12, C.ladybug, C.ladybugTop], // runde Flügeldecken
    [-0.12, -0.11, 0.16, 0.22, 0.22, 0.04, C.ladybug, C.ladybugTop], // gewölbter Rücken
    [-0.12, -0.005, 0.2, 0.22, 0.01, 0.005, C.black], // Naht zwischen den Flügeldecken
    ...both([-0.07, -0.08, 0.2, 0.05, 0.05, 0.005, C.black]), // schwarze Punkte oben …
    ...both([0.03, -0.06, 0.2, 0.04, 0.04, 0.005, C.black]),
    ...both([-0.05, -0.155, 0.08, 0.06, 0.005, 0.05, C.black]), // … und an den Seiten
    [0.14, -0.09, 0.05, 0.1, 0.18, 0.1, C.black, C.blackTop], // dunkler Kopf
    ...both([0.24, -0.08, 0.08, 0.006, 0.05, 0.06, C.white]), // helle Flecken als Augengrund
    ...both([0.2, -0.06, 0.15, 0.04, 0.015, 0.015, C.black]), // kurze Fühler
    ...eyes(0.25, 0.09, 0.09, 0.03, 0.035, 0.035, C.eye), // große Augen
  ],
  rotkehlchen: [
    ...both([0.0, -0.04, 0, 0.03, 0.03, 0.07, C.leg]), // dünne Beinchen
    ...both([0.0, -0.05, 0, 0.06, 0.04, 0.015, C.leg]), // Zehen nach vorn
    [-0.14, -0.1, 0.07, 0.22, 0.2, 0.17, C.robin, C.robinTop], // runder Körper
    [0.08, -0.09, 0.08, 0.06, 0.18, 0.15, C.breast, C.breastTop], // orange Brust
    [-0.1, -0.08, 0.24, 0.18, 0.16, 0.03, C.robin, C.robinTop], // runder Rücken
    ...both([-0.15, -0.11, 0.12, 0.2, 0.02, 0.1, C.robinDeep, C.robin]), // Flügel an den Seiten
    [-0.26, -0.04, 0.16, 0.12, 0.08, 0.04, C.robinDeep, C.robin], // Schwanz, keck nach oben
    [0.04, -0.08, 0.24, 0.14, 0.16, 0.13, C.robin, C.robinTop], // runder Kopf
    [0.17, -0.065, 0.24, 0.015, 0.13, 0.08, C.breast, C.breastTop], // orange Gesicht
    [0.185, -0.015, 0.3, 0.05, 0.03, 0.025, C.robinBeak, C.robinBeak], // kurzer Schnabel
    ...eyes(0.185, 0.08, 0.3, 0.03, 0.035, 0.03, C.eye), // große Augen
  ],
  kroete: [
    ...both([0.08, -0.15, 0, 0.08, 0.06, 0.05, C.toadDeep, C.toad]), // Vorderbeine
    ...both([-0.17, -0.16, 0, 0.1, 0.07, 0.05, C.toadDeep, C.toad]), // breite Hinterbeine
    [-0.18, -0.14, 0.03, 0.3, 0.28, 0.14, C.toad, C.toadTop], // breiter, flacher Körper
    [-0.14, -0.11, 0.17, 0.22, 0.22, 0.03, C.toad, C.toadTop], // runder Rücken
    [-0.14, -0.11, 0.025, 0.22, 0.22, 0.005, C.toadLight], // heller Bauch
    [0.12, -0.13, 0.04, 0.1, 0.26, 0.12, C.toad, C.toadTop], // breiter Kopf
    [0.215, -0.08, 0.05, 0.006, 0.16, 0.04, C.toadLight], // helle Kehle
    ...both([0.14, -0.11, 0.16, 0.07, 0.06, 0.05, C.toad, C.toadTop]), // Augenhöcker
    [0.222, -0.06, 0.1, 0.006, 0.12, 0.008, C.smile], // breites Lächeln
    ...eyes(0.21, 0.11, 0.17, 0.035, 0.035, 0.05, C.eye), // große Augen obenauf
  ],
  hirschkaefer: [
    ...[-0.1, -0.02, 0.06].flatMap((f) => both([f, -0.15, 0, 0.04, 0.035, 0.05, C.beetleDeep])), // sechs Beinchen
    [-0.2, -0.11, 0.04, 0.24, 0.22, 0.1, C.beetle, C.beetleTop], // Flügeldecken
    [-0.2, -0.005, 0.14, 0.24, 0.01, 0.004, C.beetleDeep], // Naht
    [0.04, -0.09, 0.05, 0.08, 0.18, 0.08, C.beetle, C.beetleTop], // Halsschild
    [0.12, -0.08, 0.05, 0.08, 0.16, 0.08, C.beetleDeep, C.beetle], // Kopf
    ...both([0.2, -0.075, 0.055, 0.08, 0.03, 0.035, C.antler, C.antlerTop]), // rötliches Geweih nach vorn …
    ...both([0.24, -0.1, 0.075, 0.03, 0.025, 0.03, C.antler, C.antlerTop]), // … mit einer kleinen Zacke zur Seite …
    ...both([0.28, -0.07, 0.07, 0.04, 0.03, 0.05, C.antler, C.antlerTop]), // … und runden Enden, die nie zwicken
    ...eyes(0.2, 0.08, 0.095, 0.03, 0.03, 0.02, C.eye), // große Augen
  ],
  huetchen: [
    ...both([0.0, -0.065, 0, 0.07, 0.05, 0.03, C.stalkDeep, C.stalk]), // Füßchen
    ...both([-0.01, -0.055, 0.03, 0.04, 0.04, 0.06, C.stalk, C.stalkTop]), // Beinchen
    [-0.07, -0.08, 0.09, 0.14, 0.16, 0.18, C.stalk, C.stalkTop], // Stiel als Körper
    ...both([-0.02, -0.11, 0.14, 0.05, 0.03, 0.08, C.stalk, C.stalkTop]), // Ärmchen
    [-0.14, -0.15, 0.27, 0.28, 0.3, 0.03, C.gill, C.gill], // Lamellen unter dem Hut
    [-0.15, -0.16, 0.3, 0.3, 0.32, 0.07, C.hat, C.hatTop], // roter Hut …
    [-0.1, -0.11, 0.37, 0.2, 0.22, 0.04, C.hat, C.hatTop], // … rund gewölbt
    ...both([-0.06, -0.08, 0.41, 0.05, 0.05, 0.005, C.dot]), // cremeweiße Tupfen oben …
    [0.02, -0.025, 0.41, 0.05, 0.05, 0.005, C.dot],
    ...both([-0.04, -0.165, 0.32, 0.06, 0.005, 0.04, C.dot]), // … und am Rand
    [0.07, -0.025, 0.14, 0.006, 0.05, 0.008, C.smile], // Lächeln
    ...eyes(0.07, 0.08, 0.17, 0.03, 0.035, 0.02, C.eye), // große Augen unter dem Hut
  ],
  pustling: [
    [-0.1, -0.1, 0, 0.2, 0.2, 0.02, C.puffDeep, C.puff], // rund unten
    [-0.13, -0.13, 0.02, 0.26, 0.26, 0.24, C.puff, C.puffTop], // flauschiger Ball
    [-0.1, -0.1, 0.26, 0.2, 0.2, 0.04, C.puff, C.puffTop], // rund oben
    ...both([-0.1, -0.155, 0.06, 0.2, 0.025, 0.16, C.puff, C.puffTop]), // rund an den Seiten
    [0.13, -0.1, 0.06, 0.025, 0.2, 0.16, C.puff, C.puffTop], // rund vorn
    [-0.155, -0.1, 0.06, 0.025, 0.2, 0.16, C.puff, C.puffTop], // rund hinten
    [0.155, -0.025, 0.1, 0.006, 0.05, 0.008, C.smile], // Lächeln
    ...eyes(0.155, 0.155, 0.14, 0.035, 0.045, 0.03, C.eye), // große Augen
  ],
};

type PilzFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const LACK = { skin: 'lack' } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Art: Fell bei Spitzmaus und Pustling, Federn wie Fell beim Rotkehlchen, glatter Glanz (Lack) beim
 * Kristallhaus der Schnecke, bei Marienkäfer, Hirschkäfer und Kröte, beim Hut des Hütchens; nichts leuchtet. Dazu kleine
 * Zusatzquader in der Hülle (Bäckchen, Warzen, Flaum), die ihr Teil berühren und in nichts stecken
 */
export const PILZE_ANIMAL_FINE: Readonly<Record<PilzeSpeciesId, PilzFine>> = {
  kristallschnecke: {
    by: all([C.crystal, C.crystalTop], LACK),
    extra: both([0.16, -0.065, 0.08, 0.03, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  spitzmaus: {
    by: all([C.shrew, C.shrewTop], FELL),
    extra: both([0.16, -0.075, 0.08, 0.04, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  marienkaefer: {
    by: all([C.ladybug, C.ladybugTop], LACK),
    extra: both([0.06, -0.13, 0.2, 0.04, 0.04, 0.005, C.black]), // zwei Punkte mehr hinten am Rücken
  },
  rotkehlchen: {
    by: all([C.robin, C.robinTop, C.robinDeep], FELL),
    extra: both([0.12, -0.085, 0.27, 0.04, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  kroete: {
    by: all([C.toad, C.toadTop], LACK),
    extra: [
      ...both([-0.08, -0.08, 0.2, 0.04, 0.04, 0.008, C.toadDeep]), // runde Warzen auf dem Rücken
      [0.0, -0.02, 0.2, 0.04, 0.04, 0.008, C.toadDeep],
    ],
  },
  hirschkaefer: {
    by: all([C.beetle, C.beetleTop, C.antler, C.antlerTop], LACK),
    extra: both([0.14, -0.085, 0.07, 0.04, 0.005, 0.03, C.beetleTop]), // heller Schimmer an den Wangen
  },
  huetchen: {
    by: all([C.hat, C.hatTop], LACK),
    extra: both([0.03, -0.085, 0.13, 0.04, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  pustling: {
    by: all([C.puff, C.puffTop], FELL),
    extra: [
      [-0.03, -0.03, 0.3, 0.06, 0.06, 0.04, C.puffTop, C.puffTop], // Flaum obenauf
      ...both([-0.06, -0.18, 0.12, 0.05, 0.025, 0.05, C.puffTop, C.puffTop]), // Flaum an den Seiten
    ],
  },
};

/** Die Modelle der Tiere fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `PILZE_MODELS` */
export const PILZE_FINE_MODELS = {} as Record<PilzeSpeciesId, readonly Part[]>;
for (const id of Object.keys(PILZE_MODELS) as PilzeSpeciesId[]) {
  const { by, extra } = PILZE_ANIMAL_FINE[id];
  PILZE_FINE_MODELS[id] = dress([...PILZE_MODELS[id], ...extra], by);
}

/** So tief klappt ein Hütchen am Abend seinen Hut (Blöcke im Modell, #298 PZ12); der Hut beginnt mit den Lamellen bei `HUT_AB` */
export const HUT_TIEF = 0.11;
const HUT_AB = 0.27;

/**
 * Das Hütchen am Abend (#298 PZ12, Konzept Teil F: „Hütchen klappen die Hüte tief“, Teil D: „Abends klappt es den Hut tief
 * und schläft im Stehen“): der Hut samt Lamellen und Tupfen um `HUT_TIEF` tiefer über dem Stiel, Augen, Lächeln und
 * Bäckchen darunter verschwinden; Füßchen, Beinchen, Stiel und Ärmchen bleiben. Die Ansichten zeigen es ab dem Abend
 * und im Schlaf (`Species.lies`, `curled`; eingetragen vom Paket als `WorldPack.curls`)
 */
export const HUETCHEN_TIEF: readonly Part[] = PILZE_FINE_MODELS.huetchen
  .filter(
    ([, , z, , , , color]) => z >= HUT_AB || ([C.stalk, C.stalkTop, C.stalkDeep] as readonly string[]).includes(color),
  )
  .map(([f, r, z, ...rest]): Part => [f, r, z >= HUT_AB ? z - HUT_TIEF : z, ...rest]);
