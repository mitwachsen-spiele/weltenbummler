// Modelle der acht Tierarten der Wald-Welt „Der Baumwald“, nur im Welt-Paket der Wald-Welt (Teile wie in `front.ts`:
// vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben). Aufgabe 4 „Alle acht Tierarten“ (#147, Entwurf Abschnitt A,
// „Aussehen in Voxeln“): Rehkitz (hellbraun mit weißen Tupfen, lange dünne Beine, große Ohren, schwarze Nase), Specht
// (ein junger Specht: schwarz, weiße Brust und Wangen, kleine rote Kappe – das einzige Rot der Welt, Entscheidung 6),
// Frischling (rund wie eine kleine Melone, hellbraun mit drei cremefarbenen Längsstreifen, Rüsselscheibe in Pfirsich,
// ohne Hauer), Biber (rundlich, dunkelbraun, flacher Schwanz mit Gitterrillen, keine Zähne zu sehen), Eichelhäher
// (rosabraun mit leuchtend blauem Flügelfeld und schwarzem Bärtchen), Waldkauz-Küken (braun mit hellen Tupfen, ganz
// rund, sehr große dunkle Augen, keine Federohren), Waschbär (grau, dunkle Maske um die Augen, geringelter Schwanz,
// kleine Hände) und Zapfling (ein Tannenzapfen mit Schuppen in Stufen, Knopfaugen, kleine Füße, ein Moosbüschel als
// Hut). Alle rund, große Augen mit Glanzpunkt, nie leuchtend; keine Zähne, Krallen, Stacheln oder Zacken; kein
// Aktionsgold; kein Rot außer der Kappe des Spechts (Bäckchen und Rüsselscheibe in Pfirsich, nie Rosa-Rot), kein Lila.
// Die Grundform `WALD_MODELS` ist der Umriss von „Noch nicht“ und der Leiste (`WorldPack.outlines`); fein (Muster je
// Material und ein paar Zusatzquader in der Hülle) sind `WALD_FINE_MODELS`. Dazu der junge Specht, wie er aus seinem
// Loch im Riesenbaum schaut (`SPECHT_PEEK`, Ruhehaltung `Species.roost`), und die Eicheln, die der Eichelhäher in den
// Futtertrog legt (`EICHELN`). Der Kern kennt Name, Ton, Gangart und Trick (`WALD_SPECIES` in
// src/data/games/mitwachsen-wald.ts); die Modelle trägt die Spielseite ein, wenn das Paket ankommt.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Tiere)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import type { WaldSpeciesId } from '../../mitwachsen-wald';

/** Farben der Tiere der Wald-Welt (eine Quelle für Modelle und Tests) */
export const WALD_ANIMAL_COLORS = {
  eye: '#2b2420',
  smile: '#5a3a28',
  cheek: '#f0b99e', // Bäckchen in Pfirsich (nie Rosa-Rot)
  black: '#2b2b2b',
  blackTop: '#3a3a3a',
  // Rehkitz: hellbraun, Tupfen und Bauch in Creme, dunkle Hufe und Nase
  fawn: '#b07a4a',
  fawnTop: '#c08a58',
  fawnLight: '#d2a678',
  spot: '#f5e6c8',
  hoof: '#5a4030',
  // Specht: schwarz, weiße Brust, rote Kappe (die einzige rote Ausnahme), Schnabel grau
  white: '#f2efe6',
  cap: '#c8323a',
  beak: '#8a8478',
  // Frischling: hellbraun mit Streifen in Creme, Rüsselscheibe in Pfirsich
  boar: '#a87a52',
  boarTop: '#b88a60',
  boarDeep: '#7a5638',
  stripe: '#ecd8b0',
  snout: '#e9b48e',
  // Biber: dunkelbraun, heller Bauch und heller Mund, Schwanz dunkel mit Gitterrillen
  beaver: '#6b4a2b',
  beaverTop: '#7a5636',
  beaverLight: '#a07a52',
  tail: '#4f3a2a',
  tailTop: '#5d4636',
  groove: '#3a2a1e',
  // Eichelhäher: rosabraun, blaues Flügelfeld mit dunklen Bändern, weißer Bürzel
  jay: '#c9a08a',
  jayTop: '#d8b29c',
  jayDeep: '#a88068',
  blue: '#3a7bd5',
  blueBar: '#22508f',
  // Waldkauz-Küken: braun mit hellen Tupfen, helles Gesicht
  owl: '#8a6a45',
  owlTop: '#9a7a52',
  owlDeep: '#755838',
  owlFace: '#c9ad86',
  owlDot: '#e2d2b2',
  owlBeak: '#a8946e',
  owlFoot: '#a08a6a',
  // Waschbär: grau, dunkle Maske, heller Mund und Augenbrauen, Ringe im Schwanz
  coon: '#8f8f8a',
  coonTop: '#a0a09a',
  coonDeep: '#6e6e6a',
  mask: '#3a3634',
  muzzle: '#e8e4dc',
  // Zapfling: Schuppen in Holzbraun, heller Schuppenrand, Moos als Hut, kleine dunkle Füße
  cone: '#8a6a45',
  coneTop: '#a07a50',
  scaleRim: '#c09a6a',
  moss: '#6f9a3a',
  mossTop: '#8fbf5a',
  feet: '#5d3e21',
  // Eicheln im Futtertrog: Nuss in Haselbraun, Hütchen dunkel
  nut: '#b8894a',
  nutTop: '#c99a5a',
  hat: '#6b4a2b',
} as const;
const C = WALD_ANIMAL_COLORS;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Der Kopf des jungen Spechts (vorn ist +x), aus dem `SPECHT_PEEK` den Blick aus dem Loch macht */
const SPECHT_HEAD: Part[] = [
  [-0.04, -0.09, 0.3, 0.18, 0.18, 0.15, C.black, C.blackTop], // Kopf
  ...both([-0.0, -0.095, 0.32, 0.12, 0.005, 0.07, C.white]), // weiße Wangen
  [-0.02, -0.06, 0.45, 0.12, 0.12, 0.03, C.cap, C.cap], // kleine rote Kappe
  [0.14, -0.025, 0.35, 0.07, 0.05, 0.04, C.beak], // kurzer stumpfer Schnabel
  ...eyes(0.14, 0.09, 0.38, 0.035, 0.04, 0.03, C.eye), // Knopfaugen
];

/** Grundform je Art (wie es springt, flattert, trippelt, watschelt oder hüpft; vorn ist +x) */
export const WALD_MODELS: Record<WaldSpeciesId, readonly Part[]> = {
  rehkitz: [
    ...both([0.12, -0.1, 0, 0.05, 0.05, 0.22, C.fawn, C.fawnTop]), // lange dünne Beine
    ...both([-0.16, -0.1, 0, 0.05, 0.05, 0.22, C.fawn, C.fawnTop]),
    ...both([0.12, -0.1, 0, 0.05, 0.05, 0.03, C.hoof]), // dunkle Hufe
    ...both([-0.16, -0.1, 0, 0.05, 0.05, 0.03, C.hoof]),
    [-0.22, -0.12, 0.2, 0.44, 0.24, 0.18, C.fawn, C.fawnTop], // schlanker Körper
    [-0.18, -0.09, 0.19, 0.34, 0.18, 0.01, C.spot], // heller Bauch
    [0.14, -0.06, 0.34, 0.1, 0.12, 0.12, C.fawn, C.fawnTop], // Hals
    [0.16, -0.1, 0.44, 0.18, 0.2, 0.16, C.fawn, C.fawnTop], // Kopf
    [0.34, -0.05, 0.45, 0.07, 0.1, 0.08, C.fawnLight, C.fawnLight], // Schnauze
    [0.41, -0.025, 0.49, 0.012, 0.05, 0.035, C.black], // schwarze Nase
    ...both([0.2, -0.19, 0.56, 0.05, 0.09, 0.12, C.fawn, C.fawnTop]), // große Ohren
    [-0.27, -0.03, 0.32, 0.05, 0.06, 0.06, C.spot], // Stummelschwanz
    [-0.12, -0.08, 0.38, 0.07, 0.05, 0.008, C.spot], // weiße Tupfen zum Zählen
    [0.0, 0.02, 0.38, 0.06, 0.05, 0.008, C.spot],
    [-0.04, -0.06, 0.38, 0.05, 0.04, 0.008, C.spot],
    [-0.17, 0.03, 0.38, 0.06, 0.05, 0.008, C.spot],
    ...eyes(0.34, 0.1, 0.5, 0.045, 0.05, 0.035, C.eye), // große Augen
  ],
  jungspecht: [
    ...both([0.0, -0.06, 0, 0.03, 0.03, 0.06, C.beak]), // kurze Beinchen
    [-0.24, -0.05, 0.06, 0.12, 0.1, 0.14, C.black, C.blackTop], // steifer Stützschwanz
    [-0.12, -0.1, 0.06, 0.22, 0.2, 0.24, C.black, C.blackTop], // runder Körper
    [0.1, -0.07, 0.08, 0.01, 0.14, 0.18, C.white], // weiße Brust
    ...both([-0.1, -0.12, 0.12, 0.18, 0.02, 0.14, C.black, C.blackTop]), // Flügel
    ...SPECHT_HEAD,
  ],
  frischling: [
    ...both([0.1, -0.1, 0, 0.05, 0.05, 0.07, C.boarDeep]), // vier kurze Beinchen
    ...both([-0.14, -0.1, 0, 0.05, 0.05, 0.07, C.boarDeep]),
    [-0.2, -0.14, 0.06, 0.42, 0.28, 0.24, C.boar, C.boarTop], // rund wie eine kleine Melone
    [-0.18, -0.09, 0.3, 0.38, 0.03, 0.006, C.stripe], // drei Längsstreifen
    [-0.18, -0.015, 0.3, 0.38, 0.03, 0.006, C.stripe],
    [-0.18, 0.06, 0.3, 0.38, 0.03, 0.006, C.stripe],
    [0.2, -0.11, 0.1, 0.14, 0.22, 0.18, C.boar, C.boarTop], // Kopf
    [0.34, -0.05, 0.12, 0.04, 0.1, 0.08, C.snout], // runde Rüsselscheibe, ohne Hauer
    ...both([0.24, -0.13, 0.28, 0.04, 0.05, 0.06, C.boarDeep]), // Öhrchen
    [-0.24, -0.015, 0.22, 0.04, 0.03, 0.03, C.boarDeep], // Ringelschwänzchen
    [0.38, -0.03, 0.13, 0.006, 0.06, 0.012, C.smile], // Lächeln unter der Rüsselscheibe
    ...eyes(0.34, 0.11, 0.21, 0.035, 0.04, 0.035, C.eye),
  ],
  biber: [
    ...both([0.1, -0.12, 0, 0.07, 0.06, 0.04, C.beaver]), // Pfoten
    ...both([-0.14, -0.13, 0, 0.08, 0.07, 0.05, C.beaver]),
    [-0.2, -0.15, 0.04, 0.38, 0.3, 0.26, C.beaver, C.beaverTop], // rundlicher Körper
    [0.18, -0.1, 0.06, 0.01, 0.2, 0.16, C.beaverLight], // heller Bauch
    [0.12, -0.11, 0.14, 0.18, 0.22, 0.18, C.beaver, C.beaverTop], // Kopf
    [0.3, -0.07, 0.15, 0.06, 0.14, 0.08, C.beaverLight, C.beaverLight], // runder Mund, keine Zähne
    [0.36, -0.03, 0.2, 0.012, 0.06, 0.03, C.black], // Nase
    ...both([0.16, -0.13, 0.32, 0.04, 0.04, 0.04, C.beaver, C.beaverTop]), // kleine runde Ohren
    [-0.5, -0.1, 0.02, 0.3, 0.2, 0.04, C.tail, C.tailTop], // flacher Schwanz …
    [-0.44, -0.1, 0.06, 0.01, 0.2, 0.004, C.groove], // … mit Gitterrillen
    [-0.36, -0.1, 0.06, 0.01, 0.2, 0.004, C.groove],
    [-0.28, -0.1, 0.06, 0.01, 0.2, 0.004, C.groove],
    [-0.5, -0.04, 0.06, 0.3, 0.01, 0.004, C.groove],
    [-0.5, 0.03, 0.06, 0.3, 0.01, 0.004, C.groove],
    ...eyes(0.3, 0.11, 0.24, 0.035, 0.04, 0.035, C.eye),
  ],
  eichelhaeher: [
    ...both([0.0, -0.05, 0, 0.03, 0.03, 0.06, C.beak]), // Beinchen
    [-0.14, -0.1, 0.06, 0.26, 0.2, 0.2, C.jay, C.jayTop], // runder Körper
    [-0.32, -0.05, 0.12, 0.18, 0.1, 0.06, C.black, C.blackTop], // dunkler Schwanz
    [-0.18, -0.06, 0.12, 0.04, 0.12, 0.08, C.white], // weißer Bürzel
    ...both([-0.12, -0.12, 0.1, 0.2, 0.02, 0.14, C.jayDeep, C.jay]), // Flügel
    ...both([0.0, -0.125, 0.15, 0.07, 0.005, 0.07, C.blue]), // leuchtend blaues Flügelfeld
    [0.04, -0.09, 0.24, 0.16, 0.18, 0.15, C.jay, C.jayTop], // Kopf
    [0.04, -0.04, 0.39, 0.08, 0.08, 0.03, C.jayTop, C.white], // kleine helle Haube
    [0.2, -0.025, 0.3, 0.06, 0.05, 0.035, C.black], // kurzer Schnabel
    ...both([0.16, -0.095, 0.26, 0.04, 0.005, 0.04, C.black]), // schwarzes Bärtchen
    ...eyes(0.2, 0.09, 0.32, 0.035, 0.04, 0.03, C.eye),
  ],
  waldkauz: [
    ...both([0.04, -0.06, 0, 0.04, 0.04, 0.04, C.owlFoot]), // kleine Füße
    [-0.14, -0.14, 0.04, 0.28, 0.28, 0.3, C.owl, C.owlTop], // ganz rund
    [-0.12, -0.12, 0.34, 0.24, 0.24, 0.08, C.owl, C.owlTop], // runder Kopf ohne Federohren
    [0.14, -0.11, 0.18, 0.01, 0.22, 0.18, C.owlFace], // helles Gesicht
    ...both([-0.06, -0.16, 0.1, 0.14, 0.02, 0.18, C.owlDeep, C.owl]), // Flügelchen
    [0.15, -0.02, 0.22, 0.03, 0.04, 0.04, C.owlBeak], // kleiner runder Schnabel
    [0.0, -0.06, 0.42, 0.05, 0.04, 0.005, C.owlDot], // helle Tupfen
    [-0.08, 0.02, 0.42, 0.05, 0.04, 0.005, C.owlDot],
    ...eyes(0.155, 0.14, 0.26, 0.065, 0.075, 0.015, C.eye), // sehr große dunkle Augen
  ],
  waschbaer: [
    ...both([0.1, -0.1, 0, 0.05, 0.05, 0.08, C.coonDeep]), // Beine
    ...both([-0.14, -0.1, 0, 0.05, 0.05, 0.08, C.coonDeep]),
    [-0.2, -0.13, 0.07, 0.38, 0.26, 0.22, C.coon, C.coonTop], // Körper
    [-0.28, -0.04, 0.12, 0.08, 0.08, 0.08, C.coon, C.coonTop], // geringelter Schwanz
    [-0.36, -0.04, 0.12, 0.08, 0.08, 0.08, C.mask, C.mask],
    [-0.44, -0.04, 0.13, 0.08, 0.08, 0.07, C.coon, C.coonTop],
    [-0.5, -0.035, 0.14, 0.06, 0.07, 0.06, C.mask, C.mask],
    [0.14, -0.11, 0.16, 0.18, 0.22, 0.17, C.coon, C.coonTop], // Kopf
    [0.32, -0.05, 0.17, 0.06, 0.1, 0.06, C.muzzle], // heller Mund
    [0.38, -0.02, 0.21, 0.012, 0.04, 0.025, C.black], // Nase
    [0.32, -0.1, 0.24, 0.006, 0.2, 0.055, C.mask], // dunkle Maske um die Augen
    [0.32, -0.08, 0.295, 0.006, 0.16, 0.015, C.muzzle], // helle Brauen darüber
    ...both([0.16, -0.12, 0.33, 0.05, 0.05, 0.05, C.coon, C.coonTop]), // Ohren
    ...both([0.3, -0.12, 0.02, 0.05, 0.04, 0.04, C.mask]), // kleine Hände
    ...eyes(0.335, 0.11, 0.25, 0.04, 0.04, 0.035, C.eye),
  ],
  zapfling: [
    ...both([0.02, -0.08, 0, 0.06, 0.05, 0.03, C.feet]), // kleine Füße
    [-0.13, -0.13, 0.03, 0.26, 0.26, 0.08, C.cone, C.coneTop], // Schuppen in Stufen, unten schmal …
    [-0.15, -0.15, 0.11, 0.3, 0.3, 0.1, C.cone, C.coneTop], // … in der Mitte am breitesten …
    [-0.13, -0.13, 0.21, 0.26, 0.26, 0.1, C.cone, C.coneTop],
    [-0.1, -0.1, 0.31, 0.2, 0.2, 0.08, C.cone, C.coneTop],
    [-0.06, -0.06, 0.39, 0.12, 0.12, 0.05, C.cone, C.coneTop], // … oben spitz zulaufend, rund
    [-0.07, -0.07, 0.44, 0.14, 0.14, 0.04, C.moss, C.mossTop], // Moosbüschel als Hut
    [-0.02, -0.02, 0.48, 0.04, 0.04, 0.03, C.moss, C.mossTop],
    [0.15, -0.03, 0.14, 0.006, 0.06, 0.012, C.smile], // Lächeln
    ...eyes(0.15, 0.15, 0.19, 0.04, 0.045, 0.03, C.eye), // Knopfaugen
  ],
};

type WaldFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const HOLZ = { skin: 'holz' } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Art: Fell (Rehkitz, Frischling, Biber, Waschbär) und Federn wie Fell (Specht, Eichelhäher, Waldkauz), der
 * Zapfling aus Holz; nichts leuchtet. Dazu kleine Zusatzquader in der Hülle (Bäckchen, Tupfen an der Seite, Nasenlöcher,
 * Schuppenränder, Flügelbänder), die ihr Teil berühren und in nichts stecken
 */
export const WALD_ANIMAL_FINE: Readonly<Record<WaldSpeciesId, WaldFine>> = {
  rehkitz: {
    by: all([C.fawn, C.fawnTop], FELL),
    extra: [
      ...both([-0.1, -0.125, 0.28, 0.06, 0.005, 0.04, C.spot]), // Tupfen an den Seiten
      ...both([0.06, -0.125, 0.3, 0.05, 0.005, 0.04, C.spot]),
    ],
  },
  jungspecht: {
    by: all([C.black, C.blackTop], FELL),
    extra: both([-0.06, -0.125, 0.2, 0.08, 0.005, 0.02, C.white]), // weiße Flügelbänder
  },
  frischling: {
    by: all([C.boar, C.boarTop, C.boarDeep], FELL),
    extra: both([0.38, -0.035, 0.15, 0.004, 0.02, 0.02, C.boarDeep]), // Nasenlöcher in der Rüsselscheibe
  },
  biber: {
    by: all([C.beaver, C.beaverTop], FELL),
    extra: both([0.3, -0.105, 0.2, 0.005, 0.025, 0.02, C.cheek]), // Bäckchen
  },
  eichelhaeher: {
    by: all([C.jay, C.jayTop, C.jayDeep], FELL),
    extra: both([0.02, -0.13, 0.17, 0.01, 0.005, 0.05, C.blueBar]), // dunkles Band im blauen Feld
  },
  waldkauz: {
    by: all([C.owl, C.owlTop, C.owlDeep], FELL),
    extra: [
      ...both([0.14, -0.09, 0.07, 0.005, 0.04, 0.04, C.owlDot]), // helle Tupfen auf der Brust
      [0.14, -0.02, 0.11, 0.005, 0.04, 0.04, C.owlDot],
    ],
  },
  waschbaer: {
    by: all([C.coon, C.coonTop, C.coonDeep], FELL),
    extra: both([0.16, -0.125, 0.34, 0.05, 0.005, 0.03, C.muzzle]), // helle Ohrränder
  },
  zapfling: {
    by: all([C.cone, C.coneTop], HOLZ),
    extra: [
      [-0.15, -0.155, 0.12, 0.3, 0.005, 0.01, C.scaleRim], // helle Schuppenränder an den Seiten
      [-0.15, 0.15, 0.12, 0.3, 0.005, 0.01, C.scaleRim],
    ],
  },
};

/** Die Modelle der Tiere fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `WALD_MODELS` */
export const WALD_FINE_MODELS = {} as Record<WaldSpeciesId, readonly Part[]>;
for (const id of Object.keys(WALD_MODELS) as WaldSpeciesId[]) {
  const { by, extra } = WALD_ANIMAL_FINE[id];
  WALD_FINE_MODELS[id] = dress([...WALD_MODELS[id], ...extra], by);
}

/**
 * Der junge Specht, wie er aus seinem Loch im Riesenbaum schaut (Ruhehaltung `Species.roost`, Sitzplatz `Cell.perch`
 * auf dem Feld vor dem Loch, Blick `Cell.perchDir` vom Stamm weg): nur Kopf mit Kappe, Wangen und Schnabel und ein
 * Streifen weißer Brust, nach hinten bis an den Stamm gerückt, unten auf Höhe 0 (die Ansicht hängt ihn an die Höhe des
 * Lochs). So sitzt er im Loch, der Körper steckt im Stamm. Etwas größer (`PEEK`), damit man ihn im Loch gut sieht
 */
const PEEK = 1.4;
export const SPECHT_PEEK: readonly Part[] = dress(
  (
    [
      [0.1, -0.06, 0.24, 0.01, 0.12, 0.06, C.white], // ein Streifen weißer Brust unter dem Kopf
      ...SPECHT_HEAD,
    ] as Part[]
  ).map(([f, r, z, w, d, h, ...rest]): Part => [
    f * PEEK - 0.41, // knapp vor den Plättchen des Lochs
    r * PEEK,
    (z - 0.24) * PEEK,
    w * PEEK,
    d * PEEK,
    h * PEEK,
    ...rest,
  ]),
  all([C.black, C.blackTop], FELL),
);

/**
 * Eicheln im Futtertrog am Waldbett: Wohnt ein Eichelhäher auf der Wiese, liegen sie am Morgen darin (Entwurf
 * Abschnitt A, „legt er jeden Morgen sichtbar Eicheln in den Futtertrog“). Fünf runde Eicheln mit dunklem Hütchen,
 * nebeneinander, unten auf Höhe 0 (die Ansicht legt sie in die Mulde des Trogs)
 */
export const EICHELN: readonly Part[] = [
  [-0.24, -0.06, 0, 0.1, 0.1],
  [-0.1, 0.02, 0, 0.1, 0.1],
  [0.04, -0.08, 0, 0.1, 0.1],
  [0.18, 0.0, 0, 0.1, 0.1],
  [-0.02, 0.1, 0, 0.1, 0.1],
].flatMap(([f, r, z, w, d]): Part[] => [
  [f!, r!, z!, w!, d!, 0.09, C.nut, C.nutTop, undefined, HOLZ],
  [f! + 0.01, r! + 0.01, z! + 0.09, w! - 0.02, d! - 0.02, 0.03, C.hat, C.hat, undefined, HOLZ],
]);

/**
 * Das Rehkitz liegt im Farn (#147 Aufgabe 8, `Species.curled` mit `lies`): am Abend und im Schlaf. Die langen Beine
 * sind untergeschlagen (sie fallen weg, zwei kurze Polster liegen seitlich am Bauch), alles andere sinkt um ihre Länge;
 * Kopf und große Augen bleiben wach. Aus dem feinen Modell
 */
const LEGS = 0.2;
export const REH_LIES: readonly Part[] = [
  ...WALD_FINE_MODELS.rehkitz
    .filter(([, , z, , , h]) => !(z < 0.05 && z + h <= 0.23)) // Beine und Hufe
    .map(([f, r, z, ...rest]): Part => [f, r, Math.max(0, z - LEGS), ...rest]),
  ...both([-0.12, -0.15, 0, 0.3, 0.05, 0.05, C.fawn, C.fawnTop]), // untergeschlagene Beine
];
