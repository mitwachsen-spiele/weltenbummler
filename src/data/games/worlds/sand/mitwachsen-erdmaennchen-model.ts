// Modelle der Öffnung der Wüste (#217 Aufgabe 10, Entwurf „Wie kommen wir hin? Das Öffnen“ und „Der Bote: die
// Erdmännchen-Familie“; nachgezogen im Review nach Aufgabe 10), nur im Paket der Wüste (Teile wie in `front.ts`: vorn,
// rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): die drei Erdmännchen (groß, mittel,
// klein; sandfarben mit dunklen Augenflecken) in drei Haltungen, aufrecht im „Männchen“ (`ERD_UP`, auch ihr Umriss in
// „Noch nicht“), aufrecht gebeugt beim Buddeln (`ERD_DIG`) und eingerollt im Schlaf (`ERD_CURL`); die kleine Sandrose
// (der Fund der Buddelstelle) und die große rosa Sandrose der Nacht auf der Bettdecke (`SANDROSE_NACHT`); der runde
// Sandhügel, aus dem sie morgens ploppen, Sandwölkchen und Sandkörner der Fontänen beim Buddeln; am Sandsteinbogen die
// drei Sandlöcher, die große gelbe Gießkanne (goldener Rand und Bügel: Hier tut das Kind etwas) mit dem Wasserbogen, die
// trockene Mulde, die sich Guss für Guss füllt, und ihr goldener Rand, solange das Kind gießen kann. Kein Rot, Gold nur
// an Kanne und Mulde; alles rund, nichts Spitzes.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

/** Farben der Öffnung der Wüste (eine Quelle für Modelle und Tests) */
export const ERD_COLORS = {
  fur: '#d8b98a', // sandfarben
  furTop: '#e2c79c',
  deep: '#b8966a', // Pfoten, Ohren, Schwanzspitze
  light: '#f2e2c2', // heller Bauch und Schnauze
  patch: '#5a4636', // dunkle Augenflecken
  eye: '#2b2420',
  nose: '#3a2e28',
  rose: '#e4c49a', // Sandrose: sandfarben …
  roseTop: '#f4e2c2', // … mit hellem Glanz
  roseDeep: '#cfa877',
  roseShine: '#fff4dc', // der helle Glanz in der Mitte schimmert sanft (`halo`), so sieht man sie auch nachts
  mound: '#e8d3a0', // Sandhügel und Wölkchen: heller Sand
  moundTop: '#f2e2b8',
  moundDeep: '#d8bf88',
  hole: '#a8865a', // Sandloch: dunkler Sand
  holeDeep: '#7e6040',
  clay: '#c98a5a', // Kanne aus Ton
  clayTop: '#d89c6c',
  water: '#7fc8ff', // Wasser wie in der Mulde des Sandtors
  waterTop: '#b8e2ff',
  waterShine: '#eef8ff', // Glanz auf dem vollen Wasser
  pink: '#eeaac2', // die große Sandrose der Nacht (Review nach Aufgabe 10): rosa, nicht rot …
  pinkTop: '#f8cddb',
  pinkDeep: '#d98fac',
  pinkShine: '#fff0f5', // … mit hellem Glanz in der Mitte
  pinkGlow: '#ffc8dc', // die Knospe: hell rosa (so sieht man sie nachts rosa, nicht grau)
  can: '#f6cb3c', // die große Gießkanne: leuchtend gelb (Aktion), der Rand golden
  canTop: '#ffe27a',
  canDeep: '#d9a91e',
  crack: '#8f6a3e', // Risse im trockenen Boden der Mulde
} as const;
const C = ERD_COLORS;
const FELL = { skin: 'fell' } as const;
/** Feinheit: Fell auf den Erdmännchen; Sand, Ton und Wasser glatt; das Aktionsgold glatt */
const ERD_DRESS: Dress = { [C.fur]: FELL, [C.furTop]: FELL, [C.deep]: FELL };

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Kopf eines Erdmännchens, Unterkante `z`, Vorderkante bei `front`: Augenflecken, Augen, Schnauze, Nase, Ohren */
function head(back: number, z: number): Part[] {
  const L = 0.11;
  const front = back + L;
  return [
    [back, -0.055, z, L, 0.11, 0.11, C.fur, C.furTop],
    [front, -0.03, z + 0.015, 0.05, 0.06, 0.045, C.light, C.light], // Schnauze
    [front + 0.05, -0.015, z + 0.04, 0.006, 0.03, 0.02, C.nose], // Nase
    ...both([front, 0.008, z + 0.05, 0.004, 0.04, 0.045, C.patch]), // dunkle Augenflecken vorn …
    ...both([front - 0.05, 0.055, z + 0.05, 0.04, 0.004, 0.045, C.patch]), // … und an den Seiten
    ...eyes(front + 0.005, 0.06, z + 0.062, 0.022, 0.026, 0.016, C.eye),
    ...both([back + 0.02, 0.05, z + 0.09, 0.03, 0.02, 0.03, C.deep]), // kleine runde Ohren
  ];
}

/** Aufrecht im „Männchen“: auf den Hinterbeinen, die Vorderpfoten vor der Brust, der Schwanz stützt hinten */
const UP: readonly Part[] = [
  ...both([-0.01, 0.0, 0, 0.09, 0.05, 0.03, C.deep]), // Füße
  [-0.09, -0.08, 0.02, 0.16, 0.16, 0.12, C.fur, C.furTop], // Hinterteil
  [-0.065, -0.065, 0.14, 0.12, 0.13, 0.22, C.fur, C.furTop], // Körper
  [0.055, -0.045, 0.1, 0.006, 0.09, 0.24, C.light], // heller Bauch
  ...both([0.055, 0.0, 0.26, 0.04, 0.03, 0.06, C.deep]), // Vorderpfoten vor der Brust
  ...head(-0.06, 0.36),
  [-0.2, -0.015, 0, 0.12, 0.03, 0.03, C.fur, C.furTop], // Schwanz, flach nach hinten …
  [-0.22, -0.015, 0, 0.03, 0.03, 0.03, C.deep], // … mit dunkler Spitze
];

/**
 * Aufrecht beim Buddeln (Review nach Aufgabe 10: „drei große, aufrechte Erdmännchen buddeln mit Sandfontänen“): auf den
 * Hinterbeinen, nach vorn gebeugt, die Vorderpfoten unten im Sand, der Kopf schaut hinab; den Sand werfen die
 * Sandfontänen im Bild (mitwachsen-erdmaennchen-look.ts)
 */
const DIG: readonly Part[] = [
  ...both([-0.01, 0.0, 0, 0.09, 0.05, 0.03, C.deep]), // Füße
  [-0.1, -0.08, 0.02, 0.16, 0.16, 0.12, C.fur, C.furTop], // Hinterteil
  [-0.06, -0.065, 0.13, 0.13, 0.13, 0.12, C.fur, C.furTop], // Körper, nach vorn gebeugt …
  [-0.01, -0.06, 0.24, 0.12, 0.12, 0.08, C.fur, C.furTop],
  [0.07, -0.045, 0.12, 0.006, 0.09, 0.18, C.light], // heller Bauch
  ...both([0.07, 0.0, 0.0, 0.05, 0.03, 0.2, C.deep]), // Vorderpfoten unten im Sand
  ...head(0.0, 0.28),
  [-0.21, -0.015, 0, 0.12, 0.03, 0.03, C.fur, C.furTop], // Schwanz, flach nach hinten …
  [-0.23, -0.015, 0, 0.03, 0.03, 0.03, C.deep], // … mit dunkler Spitze
];

/** Eingerollt im Schlaf: ein runder Ball, der Kopf auf den Pfoten, der Schwanz drumherum */
const CURL: readonly Part[] = [
  [-0.12, -0.11, 0, 0.24, 0.22, 0.12, C.fur, C.furTop], // runder Rücken
  [-0.08, -0.08, 0.12, 0.16, 0.16, 0.03, C.fur, C.furTop],
  [0.1, -0.055, 0.0, 0.08, 0.11, 0.08, C.fur, C.furTop], // Kopf vorn auf den Pfoten
  ...both([0.18, 0.012, 0.03, 0.004, 0.035, 0.02, C.patch]), // geschlossene Augen
  [0.18, -0.015, 0.02, 0.03, 0.03, 0.025, C.nose],
  [-0.15, -0.13, 0, 0.26, 0.03, 0.03, C.fur, C.furTop], // Schwanz um den Körper
  [0.09, -0.13, 0, 0.03, 0.03, 0.03, C.deep],
];

/** Ein Modell um `k` verkleinert, von der Mitte und vom Boden aus (die kleineren Erdmännchen) */
export const scaled = (parts: readonly Part[], k: number): Part[] =>
  parts.map(([f, r, z, l, w, h, ...rest]): Part => [f * k, r * k, z * k, l * k, w * k, h * k, ...rest]);

/**
 * Die drei Größen der Familie: groß, mittel, klein (das Modell ist für ein kleines Erdmännchen gebaut). Seit dem Review
 * nach Aufgabe 10 („klein und liegen flach“) gut 1,4-mal so groß wie vorher (1,45 / 1,22 / 1): das große reicht der
 * Figur bis über die Schulter
 */
export const ERD_SIZES = [2.05, 1.72, 1.42] as const;
/** Haltungen eines Erdmännchens */
export type ErdPose = 'up' | 'dig' | 'curl';
const fine = (p: readonly Part[]) => dress(p, ERD_DRESS);

/** Aufrecht (Grundform): ihr Umriss in „Noch nicht“ und ihr Modell unter den Wesen (`SPECIES.erdmaennchen`) */
export const ERD_UP: readonly Part[] = UP;
export const ERD_DIG: readonly Part[] = DIG;
export const ERD_CURL: readonly Part[] = CURL;
/** Fein, für die Arten des Kerns (`WorldPack.models`) */
export const ERD_FINE: readonly Part[] = fine(UP);
/** Je Haltung und Größe das feine Modell (Index wie `ERD_SIZES`) */
export const ERD_MODELS: Readonly<Record<ErdPose, readonly (readonly Part[])[]>> = {
  up: ERD_SIZES.map((k) => fine(scaled(UP, k))),
  dig: ERD_SIZES.map((k) => fine(scaled(DIG, k))),
  curl: ERD_SIZES.map((k) => fine(scaled(CURL, k))),
};

/** Die Sandrose auf der Bettdecke: drei Lagen runder Blättchen aus Sand (stumm, liegt flach); den Glanz trägt `SANDROSE_FINE` */
export const SANDROSE: readonly Part[] = [
  [-0.12, -0.12, 0, 0.24, 0.24, 0.03, C.roseDeep, C.rose],
  ...(
    [
      [0.06, 0],
      [0, 0.06],
      [-0.06, 0],
      [0, -0.06],
    ] as const
  ).map(([df, dr]): Part => [df - 0.07, dr - 0.07, 0.03, 0.14, 0.14, 0.04, C.rose, C.roseTop]),
  [-0.06, -0.06, 0.07, 0.12, 0.12, 0.04, C.rose, C.roseTop],
];
/** Die Sandrose, fein: in der Mitte ein heller Glanz, der sanft schimmert (`halo`, kompakt), sonst glatt */
export const SANDROSE_FINE: readonly Part[] = [
  ...SANDROSE,
  ...dress([[-0.03, -0.03, 0.11, 0.06, 0.06, 0.03, C.roseShine, C.roseShine]], { [C.roseShine]: { halo: true } }),
];

/**
 * Der runde Sandhügel neben dem Bett, `q` 1 ganz, kleiner beim Buddeln: drei Lagen, jede aus zwei gekreuzten Quadern
 * (acht Ecken, rund wie die Ballonräder des Seglers)
 */
export function moundParts(q: number): Part[] {
  const k = Math.max(0.15, q);
  const layer = (r: number, z: number, h: number, top: string): Part[] => [
    [-r * k, -0.72 * r * k, z * k, 2 * r * k, 1.44 * r * k, h * k, C.moundDeep, top],
    [-0.72 * r * k, -r * k, z * k, 1.44 * r * k, 2 * r * k, h * k, C.moundDeep, top],
  ];
  return [...layer(0.62, 0, 0.12, C.mound), ...layer(0.48, 0.12, 0.12, C.mound), ...layer(0.3, 0.24, 0.1, C.moundTop)];
}

/** Ein Sandwölkchen beim Buddeln, Größe `k` */
export const puffParts = (k: number): Part[] => [
  [-0.1 * k, -0.1 * k, 0, 0.2 * k, 0.2 * k, 0.16 * k, C.mound, C.moundTop],
  [-0.06 * k, -0.06 * k, 0.16 * k, 0.12 * k, 0.12 * k, 0.07 * k, C.moundTop, C.moundTop],
];

/** Ein Sandloch am Sandsteinbogen: ein flacher Ring aus dunklem Sand um ein Loch */
export const HOLE: readonly Part[] = [
  [-0.2, -0.2, 0, 0.4, 0.4, 0.03, C.hole, C.mound],
  [-0.12, -0.12, 0.03, 0.24, 0.24, 0.004, C.holeDeep, C.holeDeep],
];

/**
 * Die große Gießkanne (Review nach Aufgabe 10: „Kanne groß und leuchtend gelb“; vorher klein aus Ton, im Bild etwa
 * 15 px): leuchtend gelb mit goldenem Rand und Bügel (Aktion: Hier gießt das Kind), lange Tülle nach vorn mit Brause.
 * Das Kind trägt sie vor sich; `pour`: gekippt, die Tülle zeigt hinab in die Mulde
 */
export function kanneParts(pour: boolean): Part[] {
  const dz = pour ? -0.1 : 0; // gekippt: Tülle und Brause tiefer, der Bauch hinten etwas höher
  const lift = pour ? 0.05 : 0;
  return [
    [-0.15, -0.13, lift, 0.3, 0.26, 0.24, C.canDeep, C.can], // runder Bauch …
    [-0.12, -0.15, lift + 0.03, 0.24, 0.3, 0.18, C.canDeep, C.can],
    [-0.16, -0.14, lift + 0.24, 0.32, 0.28, 0.03, GOLD.side, GOLD.top], // … mit goldenem Rand
    [-0.04, -0.025, lift + 0.27, 0.08, 0.05, 0.12, GOLD.side, GOLD.top], // Bügel oben
    [-0.12, -0.025, lift + 0.37, 0.24, 0.05, 0.04, GOLD.side, GOLD.top],
    [0.15, -0.03, lift + 0.12 + dz / 2, 0.14, 0.06, 0.06, C.canDeep, C.can], // lange Tülle …
    [0.28, -0.03, 0.18 + dz, 0.1, 0.06, 0.05, C.canDeep, C.can],
    [0.37, -0.06, 0.16 + dz, 0.04, 0.12, 0.1, C.canDeep, C.canTop], // … mit Brause
  ];
}
/** Die Kanne aufrecht (getragen) und gekippt (gießt) */
export const KANNE: readonly Part[] = kanneParts(false);
export const KANNE_GIESST: readonly Part[] = kanneParts(true);

/** Ein Tropfen Wasser im Bogen von der Tülle in die Mulde */
export const DROP: readonly Part[] = [[-0.035, -0.035, 0, 0.07, 0.07, 0.07, C.water, C.waterTop]];

/** Goldener Rand vor der trockenen Mulde, solange das Kind gießen kann (Aktion), flach auf dem Boden */
export const MULDE_GOLD: readonly Part[] = [
  [-0.32, -0.32, 0, 0.64, 0.06, 0.02, GOLD.side, GOLD.top],
  [-0.32, 0.26, 0, 0.64, 0.06, 0.02, GOLD.side, GOLD.top],
  [-0.32, -0.26, 0, 0.06, 0.52, 0.02, GOLD.side, GOLD.top],
  [0.26, -0.26, 0, 0.06, 0.52, 0.02, GOLD.side, GOLD.top],
];

/** Wie voll die Mulde neben dem Halt ist: 0 trocken, 1 bis 3 nach jedem Guss etwas mehr Wasser, 3 voll mit Glanz */
export type MuldeLevel = 0 | 1 | 2 | 3;

/**
 * Die trockene Mulde neben dem Halt des Seglers (Review nach Aufgabe 10: neben den Halt gerückt, im Bild): ein flacher
 * Wall aus dunklerem Sand um eine runde Grube mit rissigem Boden; mit jedem Guss steigt blaues Wasser (`level`), voll
 * glänzt es. Rund wie die Buddelstellen (zwei gekreuzte Quader je Lage)
 */
export function muldeParts(level: MuldeLevel): Part[] {
  const ring = (r: number, z: number, h: number, side: string, top: string): Part[] => [
    [-r, -0.7 * r, z, 2 * r, 1.4 * r, h, side, top],
    [-0.7 * r, -r, z, 1.4 * r, 2 * r, h, side, top],
  ];
  const out: Part[] = [
    ...ring(0.36, 0, 0.05, C.holeDeep, C.hole), // Wall
    ...ring(0.27, 0.05, 0.004, C.holeDeep, C.holeDeep), // Grube
  ];
  if (level === 0)
    out.push(
      [-0.16, -0.01, 0.054, 0.32, 0.02, 0.003, C.crack], // Risse im trockenen Boden
      [-0.01, -0.15, 0.054, 0.02, 0.22, 0.003, C.crack],
    );
  else {
    const h = 0.012 * level; // das Wasser steigt mit jedem Guss
    out.push(...ring(0.25, 0.054, h, C.water, C.waterTop));
    if (level === 3) out.push([-0.07, 0.02, 0.054 + h, 0.1, 0.06, 0.003, C.waterShine, C.waterShine]);
  }
  return out;
}

/** Ein Sandkorn der Sandfontäne beim Buddeln am Morgen (heller Sand, rund genug) */
export const KORN: readonly Part[] = [[-0.05, -0.05, 0, 0.1, 0.1, 0.09, C.moundDeep, C.moundTop]];

/**
 * Die große rosa Sandrose der Nacht auf der Bettdecke (Review nach Aufgabe 10: „Sandrose groß und rosa auf dem Kissen,
 * leise glitzernd“; vorher sandfarben, im Bild ein winziger Punkt): drei Kränze aufrechter Blättchen wie bei einer
 * echten Sandrose, außen flach und weit, innen höher, in der Mitte eine Knospe mit hellem Glanz, der sanft schimmert
 * (`halo`). Rosa, nicht rot; der Fund der Buddelstelle bleibt die kleine sandfarbene (`SANDROSE_FINE`)
 */
export const SANDROSE_NACHT: readonly Part[] = [
  [-0.2, -0.2, 0, 0.4, 0.4, 0.03, C.pinkDeep, C.pink], // Teller
  ...(
    [
      [0.13, -0.11, 0.05, 0.22],
      [-0.18, -0.11, 0.05, 0.22],
    ] as const
  ).map(([f, r, l, w]): Part => [f, r, 0.03, l, w, 0.1, C.pinkDeep, C.pinkTop]), // äußerer Kranz vorn, hinten …
  ...(
    [
      [-0.11, 0.13, 0.22, 0.05],
      [-0.11, -0.18, 0.22, 0.05],
    ] as const
  ).map(([f, r, l, w]): Part => [f, r, 0.03, l, w, 0.1, C.pinkDeep, C.pinkTop]), // … rechts, links
  ...(
    [
      [0.09, 0.09],
      [0.09, -0.17],
      [-0.17, 0.09],
      [-0.17, -0.17],
    ] as const
  ).map(([f, r]): Part => [f, r, 0.03, 0.08, 0.08, 0.08, C.pinkDeep, C.pink]), // schräg dazwischen
  [0.05, -0.08, 0.03, 0.04, 0.16, 0.16, C.pink, C.pinkTop], // mittlerer Kranz, höher
  [-0.09, -0.08, 0.03, 0.04, 0.16, 0.16, C.pink, C.pinkTop],
  [-0.06, 0.05, 0.03, 0.12, 0.04, 0.16, C.pink, C.pinkTop],
  [-0.06, -0.09, 0.03, 0.12, 0.04, 0.16, C.pink, C.pinkTop],
  [-0.045, -0.045, 0.03, 0.09, 0.09, 0.19, C.pinkGlow, C.pinkGlow], // Knospe, hell rosa …
  // … nur ihr kleiner Glanz oben schimmert (`halo`): Seit dem Review C leuchtet nicht mehr die ganze Knospe, ihr Schein
  // lag sonst nachts über allen drei Kränzen, und man sah ein rosa Licht statt einer Sandrose
  ...dress([[-0.02, -0.02, 0.22, 0.04, 0.04, 0.025, C.pinkShine, C.pinkShine]], { [C.pinkShine]: { halo: true } }),
];
