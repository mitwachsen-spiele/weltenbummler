// Modelle der acht Tierarten der Wasserwelt, nur im Welt-Paket der Wasserwelt (Teile wie in `front.ts`: vorn, rechts,
// unten, Länge, Breite, Höhe, Farbe, oben). W5 „Tiere“ (#235, Konzept „Tiere: 8 Arten zu je 4“, Spalte „Macht“ und die
// Voxel-Skizzen der Konzeptseite): Reiher (grau mit weißem Hals, schwarzem Schopf, langen Beinen und langem Schnabel),
// Pelikan (weiß und rund, grauer Flügel, langer Schnabel mit Tasche in Pfirsich), Krabbe (flach und breit in Apricot,
// zwei runde Scheren wie Fäustlinge, nichts Spitzes), Seestern (flacher Stern mit fünf Armen in Pfirsich mit hellen
// Tupfen), Zwergflusspferd (rund, schiefergrau mit breiter Schnauze in Altrosa, kleine Ohren, nie ein offenes Maul),
// Möwe (weiß mit grauen Flügeln und dunklen Spitzen), Seekuh (rund und grau wie ein Kissen, Paddelschwanz, Schnurrbart-
// Schnauze) und Delfin (blaugrau mit hellem Bauch, Rückenflosse und Lächeln). Alle rund, große Augen mit Glanzpunkt,
// nie leuchtend; keine Zähne, Krallen, Stacheln oder Zacken; kein Aktionsgold, kein Rot (Bäckchen in Pfirsich), kein
// Lila. Die Grundform `WASSER_MODELS` ist der Umriss von „Noch nicht“ und der Leiste (`WorldPack.outlines`); fein (Muster
// je Material und ein paar Zusatzquader in der Hülle) sind `WASSER_FINE_MODELS`. Seekuh und Delfin stehen nie an Land:
// Ihre Modelle zeichnet das Paket schwimmend im See (worlds/wasser/mitwachsen-wasser-schwimmer-look.ts), Unterseite auf
// der Höhe 0 an der Wasserlinie. Der Kern kennt Name, Ton, Gangart und Trick (`WASSER_SPECIES` in
// src/data/games/mitwachsen-wasser.ts); die Modelle trägt die Spielseite ein, wenn das Paket ankommt.
// Muster: die Modelle der Wüste (src/data/games/worlds/sand/mitwachsen-sand-models.ts).
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Tiere)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import type { WasserSpeciesId } from '../../mitwachsen-wasser';

/** Farben der Tiere der Wasserwelt (eine Quelle für Modelle und Tests) */
export const WASSER_ANIMAL_COLORS = {
  eye: '#2b2420',
  smile: '#5a3a28',
  cheek: '#f0c0a4', // Bäckchen in Pfirsich (nie Rosa-Rot)
  white: '#f6f4ee',
  whiteTop: '#fdfcf8',
  leg: '#c9a68a', // Beine und Füße der Vögel: helles Hautbraun, kein Gelb
  // Reiher: graublau, Bauch und Hals weiß, schwarzer Schopf und Augenstreif, Schnabel hell ocker (weit weg vom Gold)
  heron: '#9eaab6',
  heronTop: '#b0bbc6',
  heronDeep: '#7a8694',
  crest: '#3a4048',
  heronBeak: '#c4b38e',
  // Pelikan: weiß, graue Flügel mit dunkleren Spitzen, Schnabel hell, Tasche in Pfirsich
  wing: '#a9b0b8',
  wingTop: '#bcc2c9',
  wingTip: '#5e646c',
  pelBeak: '#e4c7a4',
  pouch: '#efbe9a',
  // Krabbe: Apricot, Scheren und Beine etwas dunkler, Bauch hell
  crab: '#e3a27c',
  crabTop: '#ecb58f',
  crabDeep: '#c98a66',
  crabLight: '#f6dcc6',
  // Seestern: Pfirsich mit hellen Tupfen, die Mitte etwas dunkler
  star: '#f0ae86',
  starTop: '#f5c09e',
  starDeep: '#d9946c',
  starDot: '#fbe8d6',
  // Zwergflusspferd: schiefergrau, Schnauze und Bauch in Altrosa (wenig gesättigt, kein Rot)
  hippo: '#7d7070',
  hippoTop: '#8e8180',
  hippoDeep: '#625858',
  snout: '#c9a49c',
  snoutTop: '#d6b4ac',
  // Möwe: weiß, Flügel grau mit dunklen Spitzen, Schnabel blass
  gullBeak: '#e2d4a6',
  // Seekuh: grau wie ein Kissen, Schnauze hell, Flossen und Schwanz dunkler
  mana: '#8e9aa2',
  manaTop: '#a0abb2',
  manaDeep: '#717d86',
  manaLight: '#c3cbcf',
  // Delfin: blaugrau, Bauch hell, Flossen dunkler
  dol: '#6f93b5',
  dolTop: '#83a6c6',
  dolDeep: '#5a7b9b',
  dolBelly: '#e4edf4',
} as const;
const C = WASSER_ANIMAL_COLORS;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/**
 * In der Leiste zählt nur die Größe einer Art (`scale`), nicht ihre Länge (mitwachsen-album.ts, `slot`). Damit jedes Bild
 * in seinem Platz samt Rahmen bleibt und nie an den Rahmen des Nachbarn stößt (#235 W5 Review, Test), reicht kein Tier
 * der Wasserwelt weiter als `ICON_REACH` nach vorn oder hinten. Die Schwimmer, die längsten Modelle des Spiels, sind dazu
 * der Länge nach ein wenig gestaucht (`k`, Breite und Höhe bleiben, in 3D fällt es kaum auf) und um ihre Mitte gerückt
 * (`shift`), der Pelikan mit seinem langen Schnabel nur gerückt
 */
export const ICON_FIT = {
  pelikan: { k: 1, shift: -0.09 },
  seekuh: { k: 0.93, shift: 0.017 },
  delfin: { k: 0.94, shift: 0.045 },
} as const;
/** So weit (Teile, vor `scale`) reicht ein Tier der Wasserwelt höchstens nach vorn und nach hinten (Test) */
export const ICON_REACH = 0.436;
/** Ein Modell der Länge nach gestaucht und gerückt (vorn und Länge; rechts, unten, Breite und Höhe bleiben) */
const along = (parts: readonly Part[], { k, shift }: { k: number; shift: number }): Part[] =>
  parts.map(([f, r, z, l, ...rest]): Part => [(f + shift) * k, r, z, l * k, ...rest]);

/** Grundform je Art (wie es stakst, watschelt, trippelt, robbt, flattert oder schwimmt; vorn ist +x) */
export const WASSER_MODELS: Record<WasserSpeciesId, readonly Part[]> = {
  reiher: [
    ...both([-0.03, -0.065, 0, 0.04, 0.04, 0.34, C.leg]), // lange, dünne Beine
    ...both([-0.03, -0.075, 0, 0.1, 0.06, 0.02, C.leg]), // Zehen nach vorn
    [-0.2, -0.09, 0.32, 0.32, 0.18, 0.14, C.heron, C.heronTop], // schlanker Körper
    [-0.16, -0.07, 0.31, 0.24, 0.14, 0.01, C.white], // heller Bauch
    ...both([-0.2, -0.095, 0.35, 0.28, 0.005, 0.09, C.heronDeep]), // dunklere Flügel an den Seiten
    [-0.3, -0.06, 0.34, 0.1, 0.12, 0.07, C.heronDeep, C.heron], // Schwanz
    [0.07, -0.035, 0.44, 0.07, 0.07, 0.2, C.white, C.whiteTop], // langer, weißer Hals
    [0.06, -0.06, 0.63, 0.15, 0.12, 0.1, C.white, C.whiteTop], // Kopf
    [-0.05, -0.02, 0.69, 0.11, 0.04, 0.03, C.crest, C.crest], // schwarzer Schopf nach hinten
    ...both([0.06, -0.065, 0.7, 0.08, 0.005, 0.02, C.crest]), // schwarzer Streif an der Seite des Kopfs
    [0.21, -0.02, 0.65, 0.17, 0.04, 0.035, C.heronBeak, C.heronBeak], // langer Schnabel (stumpf vorn)
    ...eyes(0.21, 0.06, 0.66, 0.035, 0.04, 0.025, C.eye), // große Augen
  ],
  pelikan: along(
    [
      ...both([0.0, -0.08, 0, 0.05, 0.05, 0.1, C.leg]), // kurze Beine
      ...both([0.0, -0.09, 0, 0.1, 0.07, 0.02, C.leg]), // breite Schwimmfüße
      [-0.18, -0.13, 0.08, 0.36, 0.26, 0.22, C.white, C.whiteTop], // runder Körper
      [-0.14, -0.1, 0.3, 0.28, 0.2, 0.04, C.white, C.whiteTop], // runder Rücken
      ...both([-0.2, -0.15, 0.14, 0.3, 0.02, 0.15, C.wing, C.wingTop]), // graue Flügel an den Seiten …
      ...both([-0.24, -0.15, 0.16, 0.06, 0.02, 0.1, C.wingTip, C.wing]), // … mit dunkleren Spitzen
      [-0.3, -0.07, 0.18, 0.12, 0.14, 0.08, C.wing, C.wingTop], // Schwanz
      [0.1, -0.05, 0.3, 0.08, 0.1, 0.14, C.white, C.whiteTop], // Hals
      [0.08, -0.08, 0.42, 0.16, 0.16, 0.12, C.white, C.whiteTop], // Kopf
      [0.04, -0.02, 0.54, 0.08, 0.04, 0.03, C.white, C.whiteTop], // kleiner Schopf
      [0.24, -0.04, 0.47, 0.24, 0.08, 0.03, C.pelBeak, C.pelBeak], // langer Schnabel …
      [0.24, -0.045, 0.37, 0.2, 0.09, 0.1, C.pouch, C.pouch], // … mit der Tasche darunter
      [0.46, -0.03, 0.44, 0.02, 0.06, 0.03, C.pelBeak, C.pelBeak], // stumpfe Spitze
      ...eyes(0.24, 0.08, 0.46, 0.035, 0.04, 0.045, C.eye), // große Augen
    ],
    ICON_FIT.pelikan,
  ),
  krabbe: [
    ...[-0.08, 0, 0.08].flatMap((f) => both([f, -0.21, 0, 0.04, 0.06, 0.06, C.crabDeep])), // drei Beinchen je Seite
    [-0.13, -0.15, 0.05, 0.24, 0.3, 0.1, C.crab, C.crabTop], // flacher, breiter Panzer
    [-0.1, -0.12, 0.15, 0.18, 0.24, 0.03, C.crab, C.crabTop], // runder Rücken
    ...both([0.11, -0.19, 0.08, 0.06, 0.04, 0.06, C.crabDeep]), // Arme nach vorn …
    ...both([0.15, -0.24, 0.1, 0.1, 0.09, 0.11, C.crab, C.crabTop]), // … mit runden Scheren wie Fäustlinge
    ...both([0.04, -0.06, 0.18, 0.03, 0.03, 0.05, C.crabDeep]), // kleine Fühler
    [0.11, -0.03, 0.08, 0.006, 0.06, 0.008, C.smile], // Lächeln
    ...eyes(0.13, 0.15, 0.1, 0.045, 0.05, 0.025, C.eye), // große Augen vorn am Panzer
  ],
  seestern: [
    [-0.08, -0.08, 0, 0.16, 0.16, 0.06, C.starDeep, C.star], // die Mitte
    [0.08, -0.05, 0, 0.12, 0.1, 0.05, C.star, C.starTop], // fünf Arme: nach vorn …
    [0.2, -0.03, 0, 0.08, 0.06, 0.035, C.star, C.starTop],
    ...both([-0.05, 0.08, 0, 0.1, 0.12, 0.05, C.star, C.starTop]), // … zu beiden Seiten …
    ...both([-0.03, 0.2, 0, 0.06, 0.08, 0.035, C.star, C.starTop]),
    ...both([-0.2, -0.16, 0, 0.12, 0.08, 0.04, C.star, C.starTop]), // … und schräg nach hinten
    ...both([-0.28, -0.22, 0, 0.08, 0.06, 0.03, C.star, C.starTop]),
    [-0.05, -0.07, 0.06, 0.12, 0.14, 0.04, C.star, C.starTop], // rundes Gesicht in der Mitte
    [0.07, -0.025, 0.07, 0.006, 0.05, 0.008, C.smile], // Lächeln
    ...eyes(0.09, 0.07, 0.075, 0.03, 0.025, 0.012, C.eye), // große Augen
  ],
  zwergflusspferd: [
    ...both([0.1, -0.12, 0, 0.07, 0.07, 0.1, C.hippoDeep, C.hippo]), // kurze, dicke Beine
    ...both([-0.18, -0.12, 0, 0.07, 0.07, 0.1, C.hippoDeep, C.hippo]),
    [-0.24, -0.15, 0.08, 0.42, 0.3, 0.22, C.hippo, C.hippoTop], // runder Körper
    [-0.2, -0.12, 0.3, 0.34, 0.24, 0.03, C.hippo, C.hippoTop], // runder Rücken
    [-0.2, -0.12, 0.075, 0.34, 0.24, 0.005, C.snout], // Bauch in Altrosa
    [-0.28, -0.02, 0.2, 0.04, 0.04, 0.06, C.hippoDeep], // kurzer Schwanz
    [0.16, -0.12, 0.14, 0.16, 0.24, 0.2, C.hippo, C.hippoTop], // großer Kopf
    [0.32, -0.13, 0.12, 0.1, 0.26, 0.13, C.snout, C.snoutTop], // breite Schnauze (Maul zu)
    ...both([0.4, -0.07, 0.25, 0.02, 0.03, 0.01, C.hippoDeep]), // Nasenlöcher obenauf
    [0.42, -0.05, 0.16, 0.006, 0.1, 0.008, C.smile], // Lächeln
    ...both([0.18, -0.12, 0.34, 0.05, 0.04, 0.05, C.hippoDeep, C.snout]), // kleine Ohren
    ...eyes(0.32, 0.12, 0.27, 0.04, 0.045, 0.035, C.eye), // große Augen über der Schnauze
  ],
  moewe: [
    ...both([0.0, -0.05, 0, 0.03, 0.03, 0.08, C.leg]), // Beinchen
    ...both([0.0, -0.06, 0, 0.07, 0.05, 0.015, C.leg]), // Schwimmfüße
    [-0.16, -0.1, 0.08, 0.3, 0.2, 0.16, C.white, C.whiteTop], // runder Körper
    [-0.12, -0.08, 0.24, 0.22, 0.16, 0.03, C.wing, C.wingTop], // runder, grauer Rücken (wie die Flügel)
    ...both([-0.22, -0.12, 0.14, 0.32, 0.02, 0.1, C.wing, C.wingTop]), // graue Flügel …
    ...both([-0.28, -0.12, 0.16, 0.06, 0.02, 0.07, C.wingTip, C.wing]), // … mit dunklen Spitzen
    [-0.3, -0.06, 0.2, 0.14, 0.12, 0.04, C.wing, C.wingTop], // Schwanz
    [0.06, -0.08, 0.24, 0.16, 0.16, 0.14, C.white, C.whiteTop], // runder Kopf
    [0.22, -0.025, 0.28, 0.1, 0.05, 0.035, C.gullBeak, C.gullBeak], // Schnabel
    ...eyes(0.22, 0.08, 0.31, 0.035, 0.04, 0.035, C.eye), // große Augen
  ],
  seekuh: along(
    [
      [-0.3, -0.16, 0, 0.5, 0.32, 0.2, C.mana, C.manaTop], // runder Körper wie ein Kissen
      [-0.26, -0.13, 0.2, 0.42, 0.26, 0.04, C.mana, C.manaTop], // runder Rücken
      [-0.48, -0.14, 0.06, 0.18, 0.28, 0.05, C.manaDeep, C.mana], // runder Paddelschwanz
      ...both([0.06, -0.21, 0.04, 0.12, 0.05, 0.04, C.manaDeep, C.mana]), // Flossen
      [0.2, -0.12, 0.08, 0.16, 0.24, 0.2, C.mana, C.manaTop], // Kopf, ein wenig aus dem Wasser gehoben
      [0.36, -0.1, 0.08, 0.08, 0.2, 0.11, C.manaLight, C.manaLight], // dicke Schnauze
      ...both([0.44, -0.07, 0.15, 0.006, 0.02, 0.02, C.manaDeep]), // Nasenlöcher
      [0.44, -0.04, 0.11, 0.006, 0.08, 0.008, C.smile], // Lächeln
      ...eyes(0.36, 0.12, 0.2, 0.035, 0.04, 0.04, C.eye), // große Augen
    ],
    ICON_FIT.seekuh,
  ),
  delfin: along(
    [
      [-0.3, -0.09, 0, 0.5, 0.18, 0.16, C.dol, C.dolTop], // schlanker Körper
      [-0.26, -0.07, 0.16, 0.4, 0.14, 0.04, C.dol, C.dolTop], // runder Rücken
      ...both([-0.2, -0.095, 0.01, 0.36, 0.005, 0.05, C.dolBelly]), // heller Bauch an den Seiten
      [-0.06, -0.02, 0.2, 0.1, 0.04, 0.09, C.dolDeep, C.dol], // Rückenflosse, rund
      [-0.42, -0.04, 0.04, 0.12, 0.08, 0.07, C.dol, C.dolTop], // Schwanzstiel
      [-0.5, -0.14, 0.05, 0.08, 0.28, 0.04, C.dolDeep, C.dol], // Fluke
      ...both([0.06, -0.15, 0.02, 0.1, 0.06, 0.03, C.dolDeep, C.dol]), // Brustflossen
      [0.2, -0.08, 0.02, 0.1, 0.16, 0.13, C.dol, C.dolTop], // Kopf
      [0.3, -0.04, 0.03, 0.1, 0.08, 0.055, C.dolBelly, C.dolBelly], // kurze, runde Schnauze
      [0.4, -0.03, 0.05, 0.006, 0.06, 0.008, C.smile], // Lächeln
      ...eyes(0.3, 0.08, 0.09, 0.035, 0.04, 0.03, C.eye), // große Augen
    ],
    ICON_FIT.delfin,
  ),
};

type WasserFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const LACK = { skin: 'lack' } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Art: Federn wie Fell (Reiher, Pelikan, Möwe), glatte, glänzende Haut (Lack) bei Krabbe, Seestern,
 * Zwergflusspferd, Seekuh und Delfin; nichts leuchtet. Dazu kleine Zusatzquader in der Hülle (Bäckchen, Tupfen), die
 * ihr Teil berühren und in nichts stecken
 */
export const WASSER_ANIMAL_FINE: Readonly<Record<WasserSpeciesId, WasserFine>> = {
  reiher: {
    by: all([C.heron, C.heronTop, C.heronDeep, C.white], FELL),
    extra: both([0.13, -0.065, 0.635, 0.04, 0.005, 0.02, C.cheek]), // Bäckchen
  },
  pelikan: {
    by: all([C.white, C.wing, C.wingTop], FELL),
    extra: along(both([0.14, -0.085, 0.42, 0.04, 0.005, 0.03, C.cheek]), ICON_FIT.pelikan), // Bäckchen
  },
  krabbe: {
    by: all([C.crab, C.crabTop, C.crabDeep], LACK),
    extra: [
      ...both([-0.06, -0.09, 0.18, 0.04, 0.04, 0.005, C.crabLight]), // helle Tupfen auf dem Rücken
      [0.02, -0.02, 0.18, 0.04, 0.04, 0.005, C.crabLight],
    ],
  },
  seestern: {
    by: all([C.star, C.starTop, C.starDeep], LACK),
    extra: [
      [0.13, -0.015, 0.05, 0.03, 0.03, 0.005, C.starDot], // helle Tupfen auf den Armen
      ...both([-0.015, 0.12, 0.05, 0.03, 0.03, 0.005, C.starDot]),
      ...both([-0.17, -0.135, 0.04, 0.03, 0.03, 0.005, C.starDot]),
    ],
  },
  zwergflusspferd: {
    by: all([C.hippo, C.hippoTop, C.hippoDeep], LACK),
    extra: both([0.26, -0.125, 0.15, 0.05, 0.005, 0.035, C.cheek]), // Bäckchen
  },
  moewe: {
    by: all([C.white, C.wing, C.wingTop], FELL),
    extra: both([0.12, -0.085, 0.26, 0.04, 0.005, 0.03, C.cheek]), // Bäckchen
  },
  seekuh: {
    by: all([C.mana, C.manaTop, C.manaDeep], LACK),
    extra: along(
      [
        ...both([0.4, -0.105, 0.1, 0.03, 0.005, 0.03, C.manaDeep]), // Schnurrhaare an der Schnauze
        ...both([0.26, -0.125, 0.12, 0.05, 0.005, 0.035, C.cheek]), // Bäckchen
      ],
      ICON_FIT.seekuh,
    ),
  },
  delfin: {
    by: all([C.dol, C.dolTop, C.dolDeep], LACK),
    extra: along(both([0.24, -0.085, 0.05, 0.04, 0.005, 0.03, C.cheek]), ICON_FIT.delfin), // Bäckchen
  },
};

/** Die Modelle der Tiere fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `WASSER_MODELS` */
export const WASSER_FINE_MODELS = {} as Record<WasserSpeciesId, readonly Part[]>;
for (const id of Object.keys(WASSER_MODELS) as WasserSpeciesId[]) {
  const { by, extra } = WASSER_ANIMAL_FINE[id];
  WASSER_FINE_MODELS[id] = dress([...WASSER_MODELS[id], ...extra], by);
}
