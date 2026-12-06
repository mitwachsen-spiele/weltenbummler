// Modelle der acht Feuerwesen der Lava-Welt, nur im Welt-Paket der Lava-Welt (Teile wie in `front.ts`: vorn, rechts,
// unten, Länge, Breite, Höhe, Farbe, oben). Seit #137 Aufgabe 5 „Acht Feuerwesen“ (zweiter Spieltest des Vaters: „die
// tiere passen noch nicht. was wäre mit Phönix, Feuersalamander und ähnlichem?“; Auswahl in docs/games/lavawelt.md):
// Phönix (ein rundes Küken in Orange-Gold, Flügel mit roten Spitzen, Schopf aus drei Flämmchen und als einziger ein
// langer Flammenschweif), Feuersalamander (schlank und flach, glänzend schwarz mit zitronengelben Flecken, Bauch
// Orangerot, eine winzige Kerzenflamme am Schwanz; keine leuchtenden Punkte, die bleiben Pünktchens Zeichen), Lavawal
// (ein rundes Walkalb, Rücken Basalt mit glühenden Fugen, Bauch und Bäckchen Apricot, Blasloch für die Feuerfontäne),
// Glutseepferdchen (aufrecht mit Ringelschwanz, Bernstein-Orange, Mähne aus Flämmchen), Flämmchen (eine Kerzenflamme
// mit Gesicht, unten Rot, oben Gelb), Glutqualle (Schirm in Himbeerrot mit orangen Tupfen, fünf runde Fransen von Orange
// nach Gelb), Glutraupe (sechs Glieder abwechselnd Kohlegrau und Orangerot, gelber Kopf, Fühler mit Flämmchen) und
// Glutdino (ein Dino-Baby auf zwei dicken Beinen in hellem Aschgrau, vier Flammenbüschel statt Rückenplatten). Flammen
// sind gestufte Würfel von Rot über Orange nach Gelb; leuchten (weicher Schein, `halo`, kompakt) dürfen nur ihre
// gelben Spitzen. Alle rund, große Augen mit Glanzpunkt, nie leuchtend; keine Zähne, Krallen, Stacheln oder Zacken,
// kein Aktionsgold, nichts in Mint oder Türkis wie Glitzi, nichts schokobraun wie Pünktchen. Die Grundform
// `LAVA_MODELS` ist der Umriss von „Noch nicht“ und der Leiste (`WorldPack.outlines`); fein (Muster je Material und ein
// paar Zusatzquader in der Hülle) sind `LAVA_FINE_MODELS`. Der Kern kennt Name, Ton und Gangart (`LAVA_SPECIES` in
// src/data/games/mitwachsen-lava.ts); die Modelle trägt die Spielseite ein, wenn das Paket ankommt.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import type { LavaSpeciesId } from '../../mitwachsen-lava';

/** Farben der Feuerwesen der Lava-Welt (eine Quelle für Modelle und Tests) */
export const LAVA_ANIMAL_COLORS = {
  eye: '#2b2420',
  smile: '#a8402a',
  pink: '#f3a39a',
  // Flammen: gestuft von Rot über Orange nach Gelb, die Spitze leuchtet weich
  red: '#e2402c',
  redTop: '#ee5838',
  flame: '#ff8a2a',
  flameTop: '#ffa040',
  flameTip: '#ffe46a',
  // Phönix: Orange-Gold, Bauch Goldgelb, Schnabel in Vanille, Beinchen Gelb
  phoenix: '#f2922e',
  phoenixTop: '#f8a84a',
  phoenixDeep: '#e07a26',
  belly: '#ffc85a',
  beak: '#fff0c4',
  leg: '#f6c24a',
  // Feuersalamander: glänzend schwarz mit Zitronengelb, Bauch Orangerot
  black: '#2a2628',
  blackTop: '#3a3436',
  lemon: '#ffe23a',
  salBelly: '#f2662e',
  // Lavawal: Rücken dunkler Basalt mit glühenden Fugen, Bauch Apricot bis Honiggelb
  basalt: '#4a3f44',
  basaltTop: '#5a4e52',
  seam: '#ff9a3a',
  apricot: '#ffbe86',
  blowhole: '#2e2629',
  // Glutseepferdchen: Bernstein-Orange, Bauch Hellgelb mit Querrillen
  amber: '#f29a3c',
  amberTop: '#f8b458',
  paleYellow: '#fff0a0',
  ridge: '#f5d878',
  // Flämmchen: Gesicht in Vanille, ein heller Glanz an den Seiten
  vanilla: '#fff3d0',
  glint: '#ffd9a0',
  // Glutqualle: Himbeerrot mit orangen Tupfen
  raspberry: '#d8325e',
  raspberryTop: '#e64c74',
  raspberryDeep: '#c02a52',
  dot: '#ffa04a',
  // Glutraupe: Kohlegrau und glühendes Orangerot im Wechsel, Kopf Gelb
  coal: '#4a4246',
  coalTop: '#5c5458',
  ember: '#ea5a2c',
  emberTop: '#f6743c',
  head: '#ffd04a',
  headTop: '#ffdc6e',
  // Glutdino: helles Aschgrau, Bauch Creme
  ash: '#b2aaa6',
  ashTop: '#c2bab6',
  ashDeep: '#968e8a',
  cream: '#f7ecd6',
  nostril: '#6a605c',
  // die Eierschale des Glutdinos: Obsidianschwarz mit glimmendem Rand
  shell: '#2c2430',
  shellTop: '#3a3040',
} as const;
const C = LAVA_ANIMAL_COLORS;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/**
 * Ein Flämmchen aus drei gestuften Würfeln (unten Rot, dann Orange, die Spitze Gelb), mittig über (f, r) ab der Höhe
 * z, unten `w` breit; die Spitze leuchtet in der feinen Fassung weich
 */
const flame = (f: number, r: number, z: number, w = 0.06): Part[] => [
  [f - w / 2, r - w / 2, z, w, w, w * 0.8, C.red, C.redTop],
  [f - w * 0.4, r - w * 0.4, z + w * 0.8, w * 0.8, w * 0.8, w * 0.8, C.flame, C.flameTop],
  [f - w * 0.3, r - w * 0.3, z + w * 1.6, w * 0.6, w * 0.6, w * 0.6, C.flameTip, C.flameTip],
];

/** Die sechs Glieder der Glutraupe (hinten zuerst): abwechselnd Kohle und Glut, etwas verschieden hoch */
const SEGMENTS = [0, 1, 2, 3, 4, 5] as const;

/** Die fünf Fransen der Glutqualle (Lage unter dem Schirm, vorn und rechts) */
const FRINGES = [
  [0.08, 0.08],
  [0.08, -0.12],
  [-0.12, 0.08],
  [-0.12, -0.12],
  [-0.02, -0.02],
] as const;

/** Grundform je Feuerwesen (wie es fliegt, huscht, schwimmt, hüpft, schwebt, kriecht oder stapft; vorn ist +x) */
export const LAVA_MODELS: Record<LavaSpeciesId, readonly Part[]> = {
  phoenix: [
    ...both([0.0, -0.08, 0, 0.04, 0.04, 0.08, C.leg]), // zwei kurze Beinchen, keine Krallen
    [-0.15, -0.14, 0.08, 0.3, 0.28, 0.24, C.phoenix, C.phoenixTop], // runder Körper wie ein Küken
    [0.15, -0.09, 0.1, 0.02, 0.18, 0.16, C.belly], // Bauch in Goldgelb
    [0.02, -0.11, 0.32, 0.2, 0.22, 0.18, C.phoenix, C.phoenixTop], // Kopf
    [0.22, -0.035, 0.36, 0.06, 0.07, 0.05, C.beak], // kurzer stumpfer Schnabel
    ...both([-0.12, -0.19, 0.12, 0.22, 0.05, 0.14, C.phoenixDeep, C.phoenix]), // kurze runde Flügel
    ...both([-0.2, -0.19, 0.12, 0.08, 0.05, 0.1, C.red, C.redTop]), // mit kräftig roten Spitzen
    ...flame(0.1, 0, 0.5), // Schopf aus Flämmchen
    ...flame(0.02, -0.06, 0.5, 0.05),
    ...flame(0.02, 0.06, 0.5, 0.05),
    [-0.29, -0.04, 0.16, 0.14, 0.08, 0.08, C.red, C.redTop], // langer Flammenschweif: Rot …
    [-0.4, -0.035, 0.22, 0.11, 0.07, 0.07, C.flame, C.flameTop], // … Orangerot …
    [-0.49, -0.03, 0.28, 0.09, 0.06, 0.06, C.flameTip, C.flameTip], // … Gelb, geschwungen nach oben
    ...both([-0.36, -0.1, 0.18, 0.1, 0.05, 0.05, C.red, C.redTop]), // zwei Bänder seitlich
    ...eyes(0.22, 0.11, 0.39, 0.045, 0.05, 0.04, C.eye), // große Knopfaugen
  ],
  feuersalamander: [
    ...both([0.1, -0.14, 0, 0.06, 0.05, 0.05, C.black]), // vier kurze runde Beinchen
    ...both([-0.16, -0.14, 0, 0.06, 0.05, 0.05, C.black]),
    [-0.24, -0.09, 0.03, 0.44, 0.18, 0.03, C.salBelly], // Bauch Orangerot
    [-0.24, -0.1, 0.06, 0.44, 0.2, 0.1, C.black, C.blackTop], // schlank und flach
    [0.2, -0.12, 0.04, 0.16, 0.24, 0.12, C.black, C.blackTop], // breiter runder Kopf
    [-0.4, -0.04, 0.06, 0.16, 0.08, 0.06, C.black, C.blackTop], // dünner Schwanz
    [-0.5, -0.025, 0.07, 0.1, 0.05, 0.04, C.black, C.blackTop],
    ...flame(-0.47, 0, 0.11, 0.05), // eine winzige Kerzenflamme am Schwanzende
    [0.02, -0.08, 0.16, 0.1, 0.07, 0.01, C.lemon], // große zitronengelbe Flecken
    [-0.14, 0.01, 0.16, 0.09, 0.08, 0.01, C.lemon],
    [0.24, -0.04, 0.16, 0.07, 0.08, 0.01, C.lemon],
    [-0.38, -0.03, 0.12, 0.05, 0.06, 0.01, C.lemon],
    [0.36, -0.03, 0.065, 0.008, 0.06, 0.012, C.smile], // Lächeln, keine Zähne
    ...eyes(0.36, 0.12, 0.11, 0.04, 0.04, 0.05, C.eye), // kleine runde Augen
  ],
  lavawal: [
    [-0.24, -0.18, 0, 0.46, 0.36, 0.26, C.basalt, C.basaltTop], // runder Körper (unten in der Lava)
    [0.22, -0.14, 0.02, 0.03, 0.28, 0.1, C.apricot], // Bauch und Kinn in Apricot
    ...both([0.04, -0.24, 0.04, 0.12, 0.06, 0.04, C.basalt, C.basaltTop]), // kurze runde Brustflossen
    [-0.36, -0.05, 0.08, 0.12, 0.1, 0.08, C.basalt, C.basaltTop], // Schwanz
    [-0.44, -0.15, 0.1, 0.08, 0.3, 0.05, C.basalt, C.basaltTop], // breite Schwanzflosse
    [-0.08, -0.03, 0.26, 0.1, 0.06, 0.06, C.basalt, C.basaltTop], // kleine runde Rückenflosse
    [0.02, -0.03, 0.26, 0.06, 0.06, 0.005, C.blowhole], // Blasloch
    ...both([0.22, -0.16, 0.06, 0.006, 0.05, 0.04, C.pink]), // Bäckchen
    [0.22, -0.04, 0.09, 0.006, 0.08, 0.012, C.smile], // Lächeln, kein Maul mit Zähnen
    ...eyes(0.22, 0.18, 0.15, 0.05, 0.05, 0.09, C.eye), // freundliche Knopfaugen
  ],
  glutseepferdchen: [
    [-0.06, -0.04, 0, 0.12, 0.08, 0.05, C.amber, C.amberTop], // eingerollter Ringelschwanz
    [0.06, -0.04, 0.02, 0.05, 0.08, 0.06, C.amber, C.amberTop],
    [-0.08, -0.04, 0.05, 0.05, 0.08, 0.07, C.amber, C.amberTop],
    [-0.08, -0.07, 0.12, 0.14, 0.14, 0.22, C.amber, C.amberTop], // aufrechter Körper
    [0.06, -0.05, 0.14, 0.02, 0.1, 0.18, C.paleYellow], // Bauch Hellgelb
    [-0.06, -0.07, 0.34, 0.16, 0.14, 0.12, C.amber, C.amberTop], // Kopf
    [0.1, -0.03, 0.36, 0.08, 0.06, 0.05, C.amber, C.amberTop], // kurze runde Schnauze
    ...flame(-0.1, 0, 0.18, 0.05), // Mähne aus kleinen Flammen über Rücken und Kopf
    ...flame(-0.1, 0, 0.28, 0.05),
    ...flame(-0.02, 0, 0.46, 0.06),
    ...both([0.1, -0.075, 0.35, 0.005, 0.03, 0.025, C.pink]), // Bäckchen
    ...eyes(0.1, 0.07, 0.39, 0.035, 0.04, 0.025, C.eye), // große Augen
  ],
  flaemmchen: [
    ...both([0.0, -0.08, 0, 0.06, 0.05, 0.03, C.red]), // zwei winzige Stummelfüßchen
    [-0.17, -0.17, 0.03, 0.34, 0.34, 0.14, C.red, C.redTop], // unten breit und rund in Rot
    [-0.14, -0.14, 0.17, 0.28, 0.28, 0.12, C.flame, C.flameTop], // in der Mitte Orange
    [-0.1, -0.1, 0.29, 0.18, 0.18, 0.1, C.flameTop, C.flameTip], // oben schmaler
    [-0.08, -0.04, 0.39, 0.08, 0.08, 0.08, C.flameTip, C.flameTip], // geschwungene Spitze in Gelb …
    [-0.12, -0.025, 0.47, 0.05, 0.05, 0.05, C.flameTip, C.flameTip], // … die sich nach hinten wiegt
    [0.17, -0.1, 0.05, 0.008, 0.2, 0.11, C.vanilla], // ovales Gesicht in Vanille
    [0.178, -0.03, 0.07, 0.006, 0.06, 0.012, C.smile], // Lächeln
    ...both([0.178, -0.09, 0.08, 0.005, 0.03, 0.02, C.pink]), // rosa Bäckchen
    ...eyes(0.18, 0.17, 0.1, 0.045, 0.05, 0.035, C.eye), // Knopfaugen
  ],
  glutqualle: [
    ...FRINGES.flatMap(([f, r]): Part[] => [
      [f, r, 0.1, 0.04, 0.04, 0.05, C.flameTip, C.flameTip], // runde Fransen, die stumpf enden: unten Gelb …
      [f, r, 0.15, 0.04, 0.04, 0.05, C.flame, C.flameTop], // … oben Orange
    ]),
    [-0.18, -0.18, 0.2, 0.36, 0.36, 0.06, C.raspberryDeep, C.raspberry], // Rand des Schirms
    [-0.16, -0.16, 0.26, 0.32, 0.32, 0.12, C.raspberry, C.raspberryTop], // runde Schirmkappe in Himbeerrot
    [-0.1, -0.1, 0.38, 0.2, 0.2, 0.05, C.raspberryTop, C.raspberryTop],
    [0.16, -0.03, 0.27, 0.008, 0.06, 0.012, C.smile], // kleines Lächeln
    ...eyes(0.16, 0.16, 0.3, 0.045, 0.05, 0.035, C.eye), // zwei Knopfaugen
  ],
  glutraupe: [
    ...SEGMENTS.map((i): Part => {
      const coal = i % 2 === 0;
      const [side, top] = coal ? [C.coal, C.coalTop] : [C.ember, C.emberTop];
      return [-0.4 + i * 0.11, -0.08, 0.02, 0.1, 0.16, coal ? 0.13 : 0.15, side, top];
    }), // sechs runde Glieder wie Glutkohlen
    ...[0, 2, 4].flatMap((i) => both([-0.37 + i * 0.11, -0.08, 0, 0.04, 0.03, 0.02, C.coal])), // Stummelbeinchen
    [0.26, -0.09, 0.02, 0.14, 0.18, 0.18, C.head, C.headTop], // runder Kopf in Gelb
    ...both([0.31, -0.06, 0.2, 0.02, 0.02, 0.05, C.coal]), // zwei kurze Fühler …
    ...flame(0.32, -0.05, 0.25, 0.04), // … mit je einem winzigen Flämmchen
    ...flame(0.32, 0.05, 0.25, 0.04),
    [0.4, -0.03, 0.06, 0.006, 0.06, 0.012, C.smile], // Lächeln mit Pausbacken
    ...eyes(0.4, 0.09, 0.1, 0.045, 0.05, 0.03, C.eye), // große Augen
  ],
  glutdino: [
    ...both([-0.06, -0.12, 0, 0.1, 0.08, 0.12, C.ashDeep, C.ash]), // zwei dicke Beine
    [-0.16, -0.15, 0.12, 0.28, 0.3, 0.24, C.ash, C.ashTop], // rundlicher Körper, aufrecht
    [0.12, -0.1, 0.14, 0.015, 0.2, 0.18, C.cream], // Bauch Creme
    [0.0, -0.12, 0.36, 0.24, 0.24, 0.16, C.ash, C.ashTop], // Kopf auf kurzem Hals
    [0.24, -0.08, 0.38, 0.06, 0.16, 0.08, C.ash, C.ashTop], // runde Schnauze
    ...both([0.12, -0.19, 0.24, 0.06, 0.04, 0.04, C.ash, C.ashTop]), // Stummelärmchen
    [-0.28, -0.05, 0.12, 0.12, 0.1, 0.1, C.ash, C.ashTop], // kurzer Schwanz
    [-0.36, -0.035, 0.12, 0.08, 0.07, 0.06, C.ash, C.ashTop],
    ...flame(0.1, 0, 0.52, 0.06), // vier runde Flammenbüschel vom Kopf bis zum Schwanz
    ...flame(-0.04, 0, 0.36, 0.06),
    ...flame(-0.14, 0, 0.36, 0.06),
    ...flame(-0.3, 0, 0.22, 0.05),
    [0.3, -0.04, 0.4, 0.006, 0.08, 0.012, C.smile], // Lächeln ohne Zähne
    ...eyes(0.24, 0.12, 0.465, 0.05, 0.05, 0.04, C.eye), // große Augen
  ],
};

type LavaFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const LACK = { skin: 'lack' } as const;
const GLOW = { halo: true } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Feuerwesen: Federn wie Fell (Phönix), glänzende Haut wie Lack (Feuersalamander, Lavawal,
 * Glutseepferdchen, Glutqualle, die Glieder der Glutraupe, der Glutdino), die Flammen glänzen; leuchten (weicher
 * Schein, kompakt) dürfen nur die gelben Spitzen der Flammen. Dazu kleine Zusatzquader in der Hülle (Bäckchen, Fugen,
 * Querrillen, Tupfen, Glanz, Nasenlöcher), die ihr Teil berühren und in nichts stecken
 */
export const LAVA_ANIMAL_FINE: Readonly<Record<LavaSpeciesId, LavaFine>> = {
  phoenix: {
    by: { ...all([C.phoenix, C.phoenixTop, C.phoenixDeep, C.belly], FELL), [C.flameTip]: GLOW },
    extra: both([0.22, -0.1, 0.33, 0.005, 0.03, 0.025, C.pink]), // Bäckchen
  },
  feuersalamander: {
    by: { ...all([C.black, C.blackTop], LACK), [C.flameTip]: GLOW },
    extra: both([0.36, -0.11, 0.065, 0.005, 0.03, 0.025, C.lemon]), // gelbe Bäckchen
  },
  lavawal: {
    by: all([C.basalt, C.basaltTop], LACK),
    extra: [
      [-0.12, -0.17, 0.26, 0.02, 0.34, 0.005, C.seam], // feine glühende Fugen auf dem Rücken
      [0.1, -0.17, 0.26, 0.02, 0.34, 0.005, C.seam],
    ],
  },
  glutseepferdchen: {
    by: { ...all([C.amber, C.amberTop], LACK), [C.flameTip]: GLOW },
    extra: [0.18, 0.24, 0.29].map((z): Part => [0.08, -0.05, z, 0.005, 0.1, 0.015, C.ridge]), // runde Querrillen
  },
  flaemmchen: {
    by: { ...all([C.red, C.redTop, C.flame, C.flameTop], LACK), [C.flameTip]: GLOW },
    extra: both([-0.02, -0.145, 0.21, 0.06, 0.005, 0.04, C.glint]), // heller Glanz an den Seiten
  },
  glutqualle: {
    by: { ...all([C.raspberry, C.raspberryTop, C.raspberryDeep], LACK), [C.flameTip]: GLOW },
    extra: [
      ...both([0.04, -0.185, 0.21, 0.05, 0.005, 0.03, C.dot]), // helle orange Tupfen am Rand
      ...both([-0.12, -0.185, 0.21, 0.05, 0.005, 0.03, C.dot]),
    ],
  },
  glutraupe: {
    by: { ...all([C.coal, C.coalTop, C.ember, C.emberTop, C.head, C.headTop], LACK), [C.flameTip]: GLOW },
    extra: both([0.4, -0.085, 0.06, 0.005, 0.03, 0.025, C.pink]), // Pausbacken
  },
  glutdino: {
    by: { ...all([C.ash, C.ashTop, C.ashDeep], LACK), [C.flameTip]: GLOW },
    extra: both([0.3, -0.05, 0.44, 0.005, 0.02, 0.015, C.nostril]), // runde Nüstern
  },
};

/** Die Modelle der Feuerwesen fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `LAVA_MODELS` */
export const LAVA_FINE_MODELS = {} as Record<LavaSpeciesId, readonly Part[]>;
for (const id of Object.keys(LAVA_MODELS) as LavaSpeciesId[]) {
  const { by, extra } = LAVA_ANIMAL_FINE[id];
  LAVA_FINE_MODELS[id] = dress([...LAVA_MODELS[id], ...extra], by);
}

/**
 * Die Eierschale des Glutdinos, aus der er geschlüpft ist (#137 Aufgabe 5): eine aufgebrochene Schale in
 * Obsidianschwarz mit glimmendem Rand (die Zacken der Bruchkante sind runde Stufen, nichts Spitzes), daneben ein
 * Schalenstück
 */
export const EGGSHELL: readonly Part[] = [
  [-0.12, -0.12, 0, 0.24, 0.24, 0.1, C.shell, C.shellTop],
  [-0.12, -0.12, 0.1, 0.06, 0.24, 0.06, C.shell, C.shellTop],
  [0.06, -0.12, 0.1, 0.06, 0.24, 0.04, C.shell, C.shellTop],
  [-0.06, -0.12, 0.1, 0.12, 0.05, 0.05, C.shell, C.shellTop],
  [-0.06, 0.07, 0.1, 0.12, 0.05, 0.03, C.shell, C.shellTop],
  [-0.12, -0.12, 0.16, 0.06, 0.24, 0.01, C.seam, C.seam], // glimmender Rand
  [0.18, 0.06, 0, 0.1, 0.08, 0.04, C.shell, C.shellTop], // ein Schalenstück daneben
];

const SHINE = '#ffffff';
/**
 * Ein Wesen eingerollt im Schlaf (Aufgabe 10, `Species.curled`): flach und rund geduckt, der Kopf nah am Bauch (halb so
 * hoch, vorn eingezogen), die Augen zu (schmale Striche, kein Glanzpunkt). Aus dem feinen Modell der Art
 */
export const curl = (parts: readonly Part[]): Part[] =>
  parts
    .filter((p) => !(p[6] === SHINE && p[8] && p[3] * p[4] * p[5] < 0.001)) // kein Glanzpunkt in geschlossenen Augen
    .map(([f, r, z, w, d, h, ...rest]): Part => {
      const eye = rest[0] === C.eye && !!rest[2];
      return [f * 0.7, r, z * 0.5 + (eye ? h * 0.25 : 0), w * 0.8, d, eye ? Math.min(h, 0.015) : h * 0.6, ...rest];
    });

/** Die Feuerwesen eingerollt im Schlaf (zur guten Nacht auf dem warmen Stein, mitwachsen-lava-nacht-look.ts) */
export const LAVA_CURLED = {} as Record<LavaSpeciesId, readonly Part[]>;
for (const id of Object.keys(LAVA_FINE_MODELS) as LavaSpeciesId[]) LAVA_CURLED[id] = curl(LAVA_FINE_MODELS[id]);
